import { h, render } from 'preact';
import { signal } from '@preact/signals';
import { createVideoBrowserStore } from './store.js';
import { PopupApp } from './components/PopupApp.jsx';

const DEFAULT_SETTINGS = {
  autoSave: false,
  autoMuxFmp4: true,
  showFloatingPanel: true,
  maxMemoryMB: 512,
};

const store = createVideoBrowserStore(DEFAULT_SETTINGS);
const needsReload = signal(false);
let activeTabId = null;

function refreshSessions() {
  if (activeTabId == null) return;
  chrome.runtime.sendMessage({ type: 'GET_TAB_SESSIONS', tabId: activeTabId }, (resp) => {
    if (chrome.runtime.lastError) return;
    store.setSessions((resp && resp.sessions) || []);
  });
}

chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
  if (!chrome.runtime.lastError) store.setSettings(items);
});

chrome.storage.onChanged.addListener((_changes, area) => {
  if (area !== 'local') return;
  chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
    if (!chrome.runtime.lastError) store.setSettings(items);
  });
});

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs && tabs[0];
  if (!tab || tab.id == null) return;
  activeTabId = tab.id;
  chrome.tabs.sendMessage(activeTabId, { type: 'REQUEST_STATE' }, () => {
    if (chrome.runtime.lastError) {
      needsReload.value = true;
    } else {
      needsReload.value = false;
    }
  });
  refreshSessions();
  setInterval(refreshSessions, 1000);
});

const actions = {
  onSave(sessionId, opts = {}) {
    if (activeTabId == null) return;
    const s = store.sessions.value.find((item) => item.id === sessionId);
    const frameId = s && typeof s.frameId === 'number' ? s.frameId : 0;
    chrome.tabs.sendMessage(
      activeTabId,
      { type: 'SAVE_SESSION', sessionId, customFilename: opts.customFilename },
      { frameId },
      () => void chrome.runtime.lastError
    );
  },
  onClear() {
    if (activeTabId == null) return;
    chrome.tabs.sendMessage(activeTabId, { type: 'CLEAR_SESSIONS' }, () => {
      void chrome.runtime.lastError;
      refreshSessions();
    });
  },
  onToggleSetting(key, val) {
    store.setSettings({ [key]: val });
    chrome.storage.local.set({ [key]: val });
  },
};

actions.onReloadTab = () => {
  if (activeTabId == null) return;
  chrome.tabs.reload(activeTabId, {}, () => window.close());
};
render(<PopupApp store={store} actions={actions} needsReload={needsReload} />, document.getElementById('app'));
