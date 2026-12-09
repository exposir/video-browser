/**
 * Video Browser — ISOLATED world bridge.
 * Syncs settings from chrome.storage.local and relays video session state
 * and commands between the MAIN world hook and the background service worker.
 */
(function initBridge() {
  'use strict';

  const MSG_FROM_MAIN = 'video-browser-main';
  const MSG_FROM_BRIDGE = 'video-browser-bridge';

  const DEFAULT_SETTINGS = {
    autoSave: true,
    autoMuxFmp4: true,
    minSizeBytes: 512 * 1024,
  };

  function postToMain(type, payload) {
    window.postMessage({ source: MSG_FROM_BRIDGE, type, payload }, '*');
  }

  function pushSettings() {
    chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
      if (chrome.runtime.lastError) return;
      postToMain('SETTINGS_UPDATE', items);
    });
  }

  pushSettings();

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    pushSettings();
  });

  // Relay MAIN -> background
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_MAIN) return;

    const { type, payload } = event.data;
    if (type === 'SESSIONS_UPDATE') {
      chrome.runtime.sendMessage(
        {
          type: 'TAB_SESSIONS_UPDATE',
          isTopFrame: window === window.top,
          frameUrl: location.href,
          sessions: payload.sessions || [],
        },
        () => {
          // Suppress unchecked lastError when service worker restarts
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
