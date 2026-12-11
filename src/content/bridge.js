/**
 * [INPUT]: 依赖 window.__VB_PANEL__（顶层帧悬浮面板接口）、chrome.runtime 与 chrome.storage.local
 * [OUTPUT]: 在 ISOLATED 世界桥接 MAIN 世界 postMessage 与 Service Worker 消息，驱动顶层悬浮面板状态同步
 * [POS]: src/content 的隔离世界消息中枢；连接 src/injected/mse-hook.js、src/content/floating-panel.js 与 src/background/service-worker.js
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
(function initBridge() {
  'use strict';

  const MSG_FROM_MAIN = 'video-browser-main';
  const MSG_FROM_BRIDGE = 'video-browser-bridge';

  const DEFAULT_SETTINGS = {
    autoSave: false,
    autoMuxFmp4: true,
    showFloatingPanel: false,
    minSizeBytes: 32 * 1024,
    maxMemoryMB: 0,
    panelPosition: null,
  };

  let latestSettings = { ...DEFAULT_SETTINGS };
  let latestSessions = [];


  function isContextValid() {
    try {
      return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
    } catch (_err) {
      return false;
    }
  }

  function safeSendMessage(msg, cb) {
    if (!isContextValid()) return;
    try {
      chrome.runtime.sendMessage(msg, (resp) => {
        try {
          if (chrome.runtime && chrome.runtime.lastError) {
            if (cb) cb(null, chrome.runtime.lastError);
            return;
          }
          if (cb) cb(resp, null);
        } catch (_e) {
          // Ignore invalidated context
        }
      });
    } catch (_err) {
      // Extension was reloaded; old tab content script exits silently
    }
  }

  function postToMain(type, payload) {
    window.postMessage({ source: MSG_FROM_BRIDGE, type, payload }, '*');
  }

  function syncPanel() {
    if (window === window.top && window.__VB_PANEL__) {
      window.__VB_PANEL__.update(latestSessions, latestSettings);
    }
  }

  function routeSessionAction(type, sessionId, extra = {}) {
    const target = latestSessions.find((s) => s.id === sessionId);
    const frameId = target && typeof target.frameId === 'number' ? target.frameId : 0;
    if (frameId === 0) {
      postToMain(type, { sessionId, ...extra });
    } else {
      safeSendMessage({ type: `ROUTE_${type}`, sessionId, frameId, ...extra });
    }
  }

  if (window === window.top && window.__VB_PANEL__) {
    window.__VB_PANEL__.configure({
      onSave: (sessionId, opts = {}) =>
        routeSessionAction('SAVE_SESSION', sessionId, {
          customFilename: opts.customFilename,
          partial: Boolean(opts.partial),
        }),
      onFastDownload: (sessionId, opts = {}) =>
        routeSessionAction('FAST_DOWNLOAD', sessionId, {
          customFilename: opts.customFilename,
        }),
      onOfflineSave: (sessionId, opts = {}) =>
        routeSessionAction('OFFLINE_SAVE', sessionId, {
          customFilename: opts.customFilename,
        }),
      onCancelDownload: (sessionId) => routeSessionAction('CANCEL_DOWNLOAD', sessionId),
      onQueueSave: (sessionId, opts = {}) =>
        routeSessionAction('QUEUE_SAVE', sessionId, {
          customFilename: opts.customFilename,
        }),
      onCancelQueue: (sessionId) => routeSessionAction('CANCEL_QUEUE', sessionId),
      onClear: () => {
        safeSendMessage({ type: 'ROUTE_CLEAR_SESSIONS' });
        postToMain('CLEAR_SESSIONS');
      },
      onToggleSetting: (key, val) => {
        if (!isContextValid()) return;
        try { chrome.storage.local.set({ [key]: val }); } catch (_e) {}
      },
    });
  }

  function pushSettings() {
    if (!isContextValid()) return;
    try {
      chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
        if (!isContextValid() || chrome.runtime.lastError) return;
        latestSettings = { ...DEFAULT_SETTINGS, ...items };
        postToMain('SETTINGS_UPDATE', latestSettings);
        syncPanel();
      });
    } catch (_e) {}
  }

  pushSettings();

  if (isContextValid() && chrome.storage && chrome.storage.onChanged) {
    try {
      chrome.storage.onChanged.addListener((_changes, areaName) => {
        if (!isContextValid() || areaName !== 'local') return;
        pushSettings();
      });
    } catch (_e) {}
  }

  // Relay MAIN -> background & top-frame panel (auto-detaches if extension reloads)
  function onMainMessage(event) {
    if (!isContextValid()) {
      window.removeEventListener('message', onMainMessage);
      return;
    }
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_MAIN) return;

    const { type, payload } = event.data;
    if (type === 'SESSIONS_UPDATE') {
      const localSessions = Array.isArray(payload.sessions) ? payload.sessions : [];
      if (window === window.top) {
        const otherFrames = latestSessions.filter(
          (s) => typeof s.frameId === 'number' && s.frameId !== 0
        );
        latestSessions = [
          ...localSessions.map((s) => ({ ...s, frameId: 0 })),
          ...otherFrames,
        ].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        syncPanel();
      }
      safeSendMessage({
        type: 'TAB_SESSIONS_UPDATE',
        isTopFrame: window === window.top,
        frameUrl: location.href,
        sessions: localSessions,
      });
    } else if (type === 'DOWNLOAD_BLOB_URL') {
      safeSendMessage(
        {
          type: 'DOWNLOAD_URL',
          url: payload.url,
          filename: payload.filename,
        },
        (resp, err) => {
          postToMain('DOWNLOAD_RESULT', {
            requestId: payload.requestId,
            ok: !err && Boolean(resp && resp.ok),
            error: err ? err.message : resp && resp.error,
          });
        }
      );
    } else if (type === 'START_OFFLINE_TAB') {
      safeSendMessage({
        type: 'START_OFFLINE_TAB',
        pageUrl: payload.pageUrl,
        title: payload.title,
        sessionId: payload.sessionId,
      });
    } else if (type === 'OFFLINE_DOWNLOAD_URLS') {
      safeSendMessage({
        type: 'OFFLINE_DOWNLOAD_URLS',
        title: payload.title,
        items: payload.items,
      });
    } else if (type === 'DOWNLOAD_URL') {
      safeSendMessage({
        type: 'DOWNLOAD_URL',
        url: payload.url,
        filename: payload.filename,
      });
    }
  }
  window.addEventListener('message', onMainMessage);

  // Relay popup/background -> MAIN & top-frame panel
  if (isContextValid() && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!isContextValid()) return;
    if (!msg || !msg.type) return;
    if (msg.type === 'MERGED_SESSIONS_PUSH' && window === window.top) {
      latestSessions = Array.isArray(msg.sessions) ? msg.sessions : [];
      syncPanel();
      sendResponse({ ok: true });
    } else if (msg.type === 'SAVE_SESSION') {
      postToMain('SAVE_SESSION', {
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
        partial: Boolean(msg.partial),
      });
      sendResponse({ ok: true });
    } else if (msg.type === 'OFFLINE_SAVE') {
      postToMain('OFFLINE_SAVE', {
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
      });
      sendResponse({ ok: true });
    } else if (msg.type === 'START_OFFLINE_WORKER') {
      postToMain('START_OFFLINE_WORKER', {
        customFilename: msg.customFilename,
      });
      sendResponse({ ok: true });
    } else if (msg.type === 'FAST_DOWNLOAD') {
      postToMain('FAST_DOWNLOAD', {
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
      });
      sendResponse({ ok: true });
    } else if (msg.type === 'CANCEL_DOWNLOAD') {
      postToMain('CANCEL_DOWNLOAD', { sessionId: msg.sessionId });
      sendResponse({ ok: true });
    } else if (msg.type === 'QUEUE_SAVE') {
      postToMain('QUEUE_SAVE', {
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
      });
      sendResponse({ ok: true });
    } else if (msg.type === 'CANCEL_QUEUE') {
      postToMain('CANCEL_QUEUE', { sessionId: msg.sessionId });
      sendResponse({ ok: true });
    } else if (msg.type === 'CLEAR_SESSIONS') {
      postToMain('CLEAR_SESSIONS');
      sendResponse({ ok: true });
    } else if (msg.type === 'REQUEST_STATE') {
      postToMain('REQUEST_STATE');
      sendResponse({ ok: true });
    }
  });
  }
})();
