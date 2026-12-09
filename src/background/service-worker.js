/**
 * Video Browser — Background Service Worker (MV3).
 * Tracks per-tab video capture sessions across frames, updates the toolbar badge,
 * and handles direct-URL downloads via chrome.downloads.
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
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'GET_TAB_SESSIONS') {
    const tabId = msg.tabId;
    sendResponse({ sessions: getMergedTabSessions(tabId) });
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
    return true; // async response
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
