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
const offlineJobs = signal([]);
let activeTabId = null;

function refreshSessions() {
  chrome.runtime.sendMessage({ type: 'GET_TAB_SESSIONS', tabId: activeTabId }, (resp) => {
    if (chrome.runtime.lastError) return;
    store.setSessions((resp && resp.sessions) || []);
    offlineJobs.value = (resp && resp.offlineJobs) || [];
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
  if (tab && tab.id != null) {
    activeTabId = tab.id;
    chrome.tabs.sendMessage(activeTabId, { type: 'REQUEST_STATE' }, () => {
      if (chrome.runtime.lastError) {
        needsReload.value = true;
      } else {
        needsReload.value = false;
      }
    });
  }
  refreshSessions();
  setInterval(refreshSessions, 1000);
});

function sendToSessionFrame(sessionId, payload) {
  if (activeTabId == null) return;
  const s = store.sessions.value.find((item) => item.id === sessionId);
  const frameId = s && typeof s.frameId === 'number' ? s.frameId : 0;
  chrome.tabs.sendMessage(activeTabId, payload, { frameId }, () => {
    void chrome.runtime.lastError;
    setTimeout(refreshSessions, 150);
  });
}

const actions = {
  onSave(sessionId, opts = {}) {
    sendToSessionFrame(sessionId, {
      type: 'SAVE_SESSION',
      sessionId,
      customFilename: opts.customFilename,
      partial: Boolean(opts.partial),
    });
  },
  onFastDownload(sessionId, opts = {}) {
    sendToSessionFrame(sessionId, {
      type: 'FAST_DOWNLOAD',
      sessionId,
      customFilename: opts.customFilename,
    });
  },
  onCancelDownload(sessionId) {
    sendToSessionFrame(sessionId, {
      type: 'CANCEL_DOWNLOAD',
      sessionId,
    });
  },
  onOfflineSave(sessionId, opts = {}) {
    sendToSessionFrame(sessionId, {
      type: 'OFFLINE_SAVE',
      sessionId,
      customFilename: opts.customFilename,
    });
  },
  onCancelOfflineJob(tabId) {
    chrome.runtime.sendMessage({ type: 'CANCEL_OFFLINE_JOB', tabId }, () => {
      void chrome.runtime.lastError;
      refreshSessions();
    });
  },
  onClearOfflineJobs() {
    chrome.runtime.sendMessage({ type: 'CLEAR_COMPLETED_OFFLINE_JOBS' }, () => {
      void chrome.runtime.lastError;
      refreshSessions();
    });
  },
  onQueueSave(sessionId, opts = {}) {
    sendToSessionFrame(sessionId, {
      type: 'QUEUE_SAVE',
      sessionId,
      customFilename: opts.customFilename,
    });
  },
  onCancelQueue(sessionId) {
    sendToSessionFrame(sessionId, {
      type: 'CANCEL_QUEUE',
      sessionId,
    });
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
  onReloadTab() {
    if (activeTabId == null) return;
    chrome.tabs.reload(activeTabId, {}, () => window.close());
  },
};

render(
  <PopupApp store={store} actions={actions} needsReload={needsReload} offlineJobs={offlineJobs} />,
  document.getElementById('app')
);
