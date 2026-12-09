/**
 * Video Browser — Production ISOLATED world bridge.
 *
 * - Syncs settings (including maxMemoryMB, autoSave, showFloatingPanel, panelPosition)
 *   from chrome.storage.local to MAIN world and the top-frame floating panel.
 * - Relays cross-frame merged sessions from the service worker so embedded iframe
 *   videos appear seamlessly in the top-frame floating panel.
 */
(function initBridge() {
  'use strict';

  const MSG_FROM_MAIN = 'video-browser-main';
  const MSG_FROM_BRIDGE = 'video-browser-bridge';

  const DEFAULT_SETTINGS = {
    autoSave: false,
    autoMuxFmp4: true,
    showFloatingPanel: true,
    minSizeBytes: 32 * 1024,
    maxMemoryMB: 512,
    panelPosition: null,
  };

  let latestSettings = { ...DEFAULT_SETTINGS };
  let latestSessions = [];

  function postToMain(type, payload) {
    window.postMessage({ source: MSG_FROM_BRIDGE, type, payload }, '*');
  }

  function syncPanel() {
    if (window === window.top && window.__VB_PANEL__) {
      window.__VB_PANEL__.update(latestSessions, latestSettings);
    }
  }

  if (window === window.top && window.__VB_PANEL__) {
    window.__VB_PANEL__.configure({
      onSave: (sessionId, opts = {}) => {
        const target = latestSessions.find((s) => s.id === sessionId);
        const frameId = target && typeof target.frameId === 'number' ? target.frameId : 0;
        if (frameId === 0) {
          postToMain('SAVE_SESSION', {
            sessionId,
            customFilename: opts.customFilename,
          });
        } else {
          chrome.runtime.sendMessage(
            {
              type: 'ROUTE_SAVE_SESSION',
              sessionId,
              frameId,
              customFilename: opts.customFilename,
            },
            () => void chrome.runtime.lastError
          );
        }
      },
      onClear: () => {
        chrome.runtime.sendMessage({ type: 'ROUTE_CLEAR_SESSIONS' }, () => {
          void chrome.runtime.lastError;
        });
        postToMain('CLEAR_SESSIONS');
      },
      onToggleSetting: (key, val) => {
        chrome.storage.local.set({ [key]: val });
      },
    });
  }

  function pushSettings() {
    chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
      if (chrome.runtime.lastError) return;
      latestSettings = { ...DEFAULT_SETTINGS, ...items };
      postToMain('SETTINGS_UPDATE', latestSettings);
      syncPanel();
    });
  }

  pushSettings();

  chrome.storage.onChanged.addListener((_changes, areaName) => {
    if (areaName !== 'local') return;
    pushSettings();
  });

  // Relay MAIN -> background & top-frame panel
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_MAIN) return;

    const { type, payload } = event.data;
    if (type === 'SESSIONS_UPDATE') {
      const localSessions = Array.isArray(payload.sessions) ? payload.sessions : [];
      if (window === window.top) {
        // Optimistically update top-frame sessions before merged push arrives
        const otherFrames = latestSessions.filter(
          (s) => typeof s.frameId === 'number' && s.frameId !== 0
        );
        latestSessions = [
          ...localSessions.map((s) => ({ ...s, frameId: 0 })),
          ...otherFrames,
        ].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        syncPanel();
      }
      chrome.runtime.sendMessage(
        {
          type: 'TAB_SESSIONS_UPDATE',
          isTopFrame: window === window.top,
          frameUrl: location.href,
          sessions: localSessions,
        },
        () => void chrome.runtime.lastError
      );
    } else if (type === 'DOWNLOAD_URL') {
      chrome.runtime.sendMessage(
        {
          type: 'DOWNLOAD_URL',
          url: payload.url,
          filename: payload.filename,
        },
        () => void chrome.runtime.lastError
      );
    }
  });

  // Relay popup/background -> MAIN & top-frame panel
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.type) return;
    if (msg.type === 'MERGED_SESSIONS_PUSH' && window === window.top) {
      latestSessions = Array.isArray(msg.sessions) ? msg.sessions : [];
      syncPanel();
      sendResponse({ ok: true });
    } else if (msg.type === 'SAVE_SESSION') {
      postToMain('SAVE_SESSION', {
        sessionId: msg.sessionId,
        customFilename: msg.customFilename,
      });
      sendResponse({ ok: true });
    } else if (msg.type === 'CLEAR_SESSIONS') {
      postToMain('CLEAR_SESSIONS');
      sendResponse({ ok: true });
    } else if (msg.type === 'REQUEST_STATE') {
      postToMain('REQUEST_STATE');
      sendResponse({ ok: true });
    }
  });
})();
