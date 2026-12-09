/**
 * Video Browser — Production Background Service Worker (MV3).
 *
 * - Aggregates captured video sessions across all frames (top frame + iframes) per tab.
 * - Pushes merged tab sessions back to frame 0 so the top-frame floating panel
 *   can display and save embedded iframe videos seamlessly.
 * - Routes SAVE_SESSION / CLEAR_SESSIONS to the exact target frameId.
 * - Manages toolbar badge state and chrome.downloads fallback for CORS direct URLs.
 */
'use strict';

// Map<tabId, Map<frameId, Session[]>>
const tabFrameSessions = new Map();

function getMergedTabSessions(tabId) {
  const frameMap = tabFrameSessions.get(tabId);
  if (!frameMap) return [];
  const merged = [];
  for (const [frameId, list] of frameMap.entries()) {
    for (const s of list) {
      merged.push({ ...s, frameId });
    }
  }
  merged.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return merged;
}

function updateBadge(tabId) {
  const sessions = getMergedTabSessions(tabId);
  const capturable = sessions.filter((s) => !s.drmProtected);

  if (capturable.length === 0) {
    chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }

  const anySaved = capturable.some((s) => s.saved);
  const text = anySaved ? '✓' : String(capturable.length);
  const color = anySaved ? '#16a34a' : '#2563eb';
  chrome.action.setBadgeText({ tabId, text });
  chrome.action.setBadgeBackgroundColor({ tabId, color });
}

function pushMergedToTopFrame(tabId) {
  if (!chrome.tabs || typeof chrome.tabs.sendMessage !== 'function') return;
  const merged = getMergedTabSessions(tabId);
  chrome.tabs.sendMessage(
    tabId,
    { type: 'MERGED_SESSIONS_PUSH', sessions: merged },
    { frameId: 0 },
    () => {
      void chrome.runtime.lastError;
    }
  );
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === 'TAB_SESSIONS_UPDATE' && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameId = sender.frameId ?? 0;
    let frameMap = tabFrameSessions.get(tabId);
    if (!frameMap) {
      frameMap = new Map();
      tabFrameSessions.set(tabId, frameMap);
    }
    frameMap.set(frameId, Array.isArray(msg.sessions) ? msg.sessions : []);
    updateBadge(tabId);
    pushMergedToTopFrame(tabId);
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'GET_TAB_SESSIONS') {
    const tabId = msg.tabId ?? (sender.tab && sender.tab.id);
    sendResponse({ sessions: tabId != null ? getMergedTabSessions(tabId) : [] });
    return;
  }

  if (msg.type === 'ROUTE_SAVE_SESSION' && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const targetFrameId = msg.frameId ?? 0;
    chrome.tabs.sendMessage(
      tabId,
      {
        type: 'SAVE_SESSION',
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
      },
      { frameId: targetFrameId },
      () => {
        void chrome.runtime.lastError;
      }
    );
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'ROUTE_CLEAR_SESSIONS' && sender.tab && sender.tab.id != null) {
    const tabId = sender.tab.id;
    const frameMap = tabFrameSessions.get(tabId);
    const frameIds = frameMap ? [...frameMap.keys()] : [0];
    for (const fid of frameIds) {
      chrome.tabs.sendMessage(tabId, { type: 'CLEAR_SESSIONS' }, { frameId: fid }, () => {
        void chrome.runtime.lastError;
      });
    }
    tabFrameSessions.delete(tabId);
    chrome.action.setBadgeText({ tabId, text: '' });
    pushMergedToTopFrame(tabId);
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'DOWNLOAD_URL' && msg.url) {
    chrome.downloads.download(
      {
        url: msg.url,
        filename: msg.filename || 'video.mp4',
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
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabFrameSessions.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    tabFrameSessions.delete(tabId);
    chrome.action.setBadgeText({ tabId, text: '' });
  }
});
