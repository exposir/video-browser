/**
 * Video Browser — Production MV3 Service Worker.
 * - Aggregates multi-frame sessions per tab and pushes merged state to top frame.
 * - Routes cross-frame actions (SAVE, FAST_DOWNLOAD, CANCEL_DOWNLOAD, QUEUE_SAVE, CANCEL_QUEUE, OFFLINE_SAVE).
 * - Manages background Offline Save jobs:
 *   a) Direct / Range streams -> Chrome native background chrome.downloads.download (tab-independent).
 *   b) Server-pushed MSE streams (e.g. SABR) -> managed muted background tab that buffers, saves, and auto-closes.
 */

const tabFrames = new Map();
const offlineJobs = new Map(); // tabId -> job
const completedOfflineJobs = []; // recent finished jobs (max 5)
let offlineJobSeq = 0;

function getMergedSessions(tabId) {
  const frames = tabFrames.get(tabId);
  if (!frames) return [];
  const merged = [];
  for (const [frameId, list] of frames.entries()) {
    for (const s of list) {
      merged.push({ ...s, frameId });
    }
  }
  merged.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return merged;
}

function getAllOfflineJobs() {
  return [...offlineJobs.values(), ...completedOfflineJobs].sort(
    (a, b) => (b.startedAt || 0) - (a.startedAt || 0)
  );
}

function pushMergedToTopFrame(tabId, merged) {
  chrome.tabs.sendMessage(
    tabId,
    { type: 'MERGED_SESSIONS_PUSH', sessions: merged },
    { frameId: 0 },
    () => void chrome.runtime.lastError
  );
}

function updateBadge(tabId) {
  const sessions = getMergedSessions(tabId);
  const capturable = sessions.filter((s) => !s.drmProtected);
  if (capturable.length === 0) {
    chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }

  const anyDownloading = capturable.some((s) => s.downloading);
  const anyComplete = capturable.some((s) => s.savedComplete);
  const anyQueued = capturable.some((s) => s.queuedForSave);

  if (anyDownloading) {
    chrome.action.setBadgeText({ tabId, text: '⬇' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#0284c7' });
  } else if (anyComplete) {
    chrome.action.setBadgeText({ tabId, text: '✓' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#16a34a' });
  } else if (anyQueued) {
    chrome.action.setBadgeText({ tabId, text: '⏳' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#d97706' });
  } else {
    chrome.action.setBadgeText({ tabId, text: String(capturable.length) });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#2563eb' });
  }
}

function finishOfflineJob(tabId, status, extra = {}) {
  const job = offlineJobs.get(tabId);
  if (!job) return;
  offlineJobs.delete(tabId);
  const doneJob = {
    ...job,
    ...extra,
    status,
    finishedAt: Date.now(),
  };
  completedOfflineJobs.unshift(doneJob);
  if (completedOfflineJobs.length > 5) completedOfflineJobs.length = 5;
}

function handleOfflineWorkerProgress(tabId, sessions) {
  const job = offlineJobs.get(tabId);
  if (!job) return;

  const active = sessions.find((s) => !s.drmProtected) || sessions[0];
  if (!active) return;

  if (active.drmProtected) {
    finishOfflineJob(tabId, 'error', { error: 'DRM 受保护流，已自动取消' });
    if (chrome.tabs && typeof chrome.tabs.remove === 'function') {
      chrome.tabs.remove(tabId, () => void chrome.runtime.lastError);
    }
    return;
  }

  job.bufferedRatio = Math.max(job.bufferedRatio || 0, active.bufferedRatio || 0);
  job.totalBytes = Math.max(job.totalBytes || 0, active.totalBytes || 0);
  job.updatedAt = Date.now();

  if (!job.armed) {
    job.armed = true;
    chrome.tabs.sendMessage(
      tabId,
      {
        type: 'START_OFFLINE_WORKER',
        customFilename: job.title,
      },
      { frameId: 0 },
      () => void chrome.runtime.lastError
    );
  }

  if (active.savedComplete && !job.closing) {
    job.closing = true;
    job.bufferedRatio = 1;
    finishOfflineJob(tabId, 'done');
    // Delay closing briefly so chrome.downloads.download finishes handoff cleanly
    setTimeout(() => {
      if (chrome.tabs && typeof chrome.tabs.remove === 'function') {
        chrome.tabs.remove(tabId, () => void chrome.runtime.lastError);
      }
    }, 1500);
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return false;

  if (msg.type === 'TAB_SESSIONS_UPDATE' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof sender.frameId === 'number' ? sender.frameId : 0;
    if (!tabFrames.has(tabId)) tabFrames.set(tabId, new Map());
    tabFrames.get(tabId).set(frameId, Array.isArray(msg.sessions) ? msg.sessions : []);

    const merged = getMergedSessions(tabId);
    updateBadge(tabId);
    if (frameId !== 0 || tabFrames.get(tabId).size > 1) {
      pushMergedToTopFrame(tabId, merged);
    }
    if (offlineJobs.has(tabId)) {
      handleOfflineWorkerProgress(tabId, merged);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'GET_TAB_SESSIONS') {
    const tabId = msg.tabId;
    sendResponse({
      sessions: tabId != null ? getMergedSessions(tabId) : [],
      offlineJobs: getAllOfflineJobs(),
    });
    return false;
  }

  if (msg.type === 'CLEAR_COMPLETED_OFFLINE_JOBS') {
    completedOfflineJobs.length = 0;
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'START_OFFLINE_TAB' && msg.pageUrl) {
    const title = msg.title || '离线视频';
    if (!chrome.tabs || typeof chrome.tabs.create !== 'function') {
      sendResponse({ ok: false, error: 'tabs.create unavailable' });
      return false;
    }
    chrome.tabs.create({ url: msg.pageUrl, active: false }, (tab) => {
      if (chrome.runtime.lastError || !tab || tab.id == null) {
        sendResponse({
          ok: false,
          error: chrome.runtime.lastError ? chrome.runtime.lastError.message : 'failed to create tab',
        });
        return;
      }
      if (typeof chrome.tabs.update === 'function') {
        chrome.tabs.update(tab.id, { muted: true }, () => void chrome.runtime.lastError);
      }
      const job = {
        jobId: `off_${Date.now()}_${++offlineJobSeq}`,
        tabId: tab.id,
        pageUrl: msg.pageUrl,
        title,
        mode: 'bg-tab',
        status: 'buffering',
        bufferedRatio: 0,
        totalBytes: 0,
        armed: false,
        closing: false,
        startedAt: Date.now(),
        updatedAt: Date.now(),
      };
      offlineJobs.set(tab.id, job);
      sendResponse({ ok: true, job });
    });
    return true;
  }

  if (msg.type === 'CANCEL_OFFLINE_JOB' && msg.tabId != null) {
    const tabId = msg.tabId;
    if (offlineJobs.has(tabId)) {
      offlineJobs.delete(tabId);
      if (chrome.tabs && typeof chrome.tabs.remove === 'function') {
        chrome.tabs.remove(tabId, () => void chrome.runtime.lastError);
      }
    }
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'OFFLINE_DOWNLOAD_URLS' && Array.isArray(msg.items)) {
    const results = [];
    let remaining = msg.items.length;
    if (remaining === 0) {
      sendResponse({ ok: false, error: 'no urls' });
      return false;
    }
    for (const item of msg.items) {
      chrome.downloads.download(
        {
          url: item.url,
          filename: item.filename || 'video.mp4',
          conflictAction: 'uniquify',
          saveAs: false,
        },
        (downloadId) => {
          results.push({
            ok: !chrome.runtime.lastError && downloadId != null,
            downloadId,
            error: chrome.runtime.lastError ? chrome.runtime.lastError.message : null,
          });
          remaining -= 1;
          if (remaining === 0) {
            const anyOk = results.some((r) => r.ok);
            if (anyOk) {
              completedOfflineJobs.unshift({
                jobId: `off_${Date.now()}_${++offlineJobSeq}`,
                tabId: null,
                title: msg.title || msg.items[0].filename || '离线视频',
                mode: 'native-download',
                status: 'done',
                bufferedRatio: 1,
                startedAt: Date.now(),
                finishedAt: Date.now(),
              });
              if (completedOfflineJobs.length > 5) completedOfflineJobs.length = 5;
            }
            sendResponse({ ok: anyOk, results });
          }
        }
      );
    }
    return true;
  }

  if (msg.type === 'ROUTE_OFFLINE_SAVE' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof msg.frameId === 'number' ? msg.frameId : 0;
    chrome.tabs.sendMessage(
      tabId,
      { type: 'OFFLINE_SAVE', sessionId: msg.sessionId, customFilename: msg.customFilename },
      { frameId },
      () => void chrome.runtime.lastError
    );
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'ROUTE_FAST_DOWNLOAD' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof msg.frameId === 'number' ? msg.frameId : 0;
    chrome.tabs.sendMessage(
      tabId,
      { type: 'FAST_DOWNLOAD', sessionId: msg.sessionId, customFilename: msg.customFilename },
      { frameId },
      () => void chrome.runtime.lastError
    );
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'ROUTE_CANCEL_DOWNLOAD' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof msg.frameId === 'number' ? msg.frameId : 0;
    chrome.tabs.sendMessage(
      tabId,
      { type: 'CANCEL_DOWNLOAD', sessionId: msg.sessionId },
      { frameId },
      () => void chrome.runtime.lastError
    );
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'ROUTE_QUEUE_SAVE' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof msg.frameId === 'number' ? msg.frameId : 0;
    chrome.tabs.sendMessage(
      tabId,
      { type: 'QUEUE_SAVE', sessionId: msg.sessionId, customFilename: msg.customFilename },
      { frameId },
      () => void chrome.runtime.lastError
    );
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'ROUTE_CANCEL_QUEUE' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof msg.frameId === 'number' ? msg.frameId : 0;
    chrome.tabs.sendMessage(
      tabId,
      { type: 'CANCEL_QUEUE', sessionId: msg.sessionId },
      { frameId },
      () => void chrome.runtime.lastError
    );
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'ROUTE_SAVE_SESSION' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = typeof msg.frameId === 'number' ? msg.frameId : 0;
    chrome.tabs.sendMessage(
      tabId,
      {
        type: 'SAVE_SESSION',
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
        partial: Boolean(msg.partial),
      },
      { frameId },
      () => void chrome.runtime.lastError
    );
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'ROUTE_CLEAR_SESSIONS' && sender && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frames = tabFrames.get(tabId);
    if (frames) {
      for (const frameId of frames.keys()) {
        chrome.tabs.sendMessage(tabId, { type: 'CLEAR_SESSIONS' }, { frameId }, () => {
          void chrome.runtime.lastError;
        });
      }
      frames.clear();
    }
    updateBadge(tabId);
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'DOWNLOAD_URL' && msg.url) {
    chrome.downloads.download(
      {
        url: msg.url,
        filename: msg.filename || 'video.mp4',
        conflictAction: 'uniquify',
        saveAs: false,
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ ok: true, downloadId });
        }
      }
    );
    return true;
  }

  return false;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabFrames.delete(tabId);
  if (offlineJobs.has(tabId)) {
    offlineJobs.delete(tabId);
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    tabFrames.delete(tabId);
    chrome.action.setBadgeText({ tabId, text: '' });
  } else if (changeInfo.status === 'complete' && offlineJobs.has(tabId)) {
    const job = offlineJobs.get(tabId);
    if (job && !job.armed) {
      job.armed = true;
      chrome.tabs.sendMessage(
        tabId,
        { type: 'START_OFFLINE_WORKER', customFilename: job.title },
        { frameId: 0 },
        () => void chrome.runtime.lastError
      );
    }
  }
});
