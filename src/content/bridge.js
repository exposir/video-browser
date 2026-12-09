/**
 * Video Browser — ISOLATED world bridge.
 * Syncs settings from chrome.storage.local, drives the in-page floating panel,
 * and relays video session state and commands between MAIN world and background.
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
      onSave: (sessionId) => postToMain('SAVE_SESSION', { sessionId }),
      onClear: () => postToMain('CLEAR_SESSIONS'),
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

  // Relay MAIN -> background & floating panel
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_MAIN) return;

    const { type, payload } = event.data;
    if (type === 'SESSIONS_UPDATE') {
      latestSessions = Array.isArray(payload.sessions) ? payload.sessions : [];
      syncPanel();
      chrome.runtime.sendMessage(
        {
          type: 'TAB_SESSIONS_UPDATE',
          isTopFrame: window === window.top,
          frameUrl: location.href,
          sessions: latestSessions,
        },
        () => {
          void chrome.runtime.lastError;
        }
      );
    } else if (type === 'DOWNLOAD_URL') {
      chrome.runtime.sendMessage(
        {
          type: 'DOWNLOAD_URL',
          url: payload.url,
          filename: payload.filename,
        },
        () => {
          void chrome.runtime.lastError;
        }
      );
    }
  });

  // Relay popup/background -> MAIN
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.type) return;
    if (msg.type === 'SAVE_SESSION') {
      postToMain('SAVE_SESSION', { sessionId: msg.sessionId });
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
