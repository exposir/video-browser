/**
 * [INPUT]: 依赖 preact、@preact/signals、./store.js、./components/PopupApp.jsx 及 Chrome tabs/storage/runtime API
 * [OUTPUT]: 渲染扩展弹窗根组件并轮询当前标签页捕获会话与后台离线任务队列
 * [POS]: src/ui 的工具栏弹窗打包入口；经 esbuild 产出 src/popup/popup.js，由 src/popup/popup.html 加载
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h, render } from 'preact';
import { signal } from '@preact/signals';
import { createVideoBrowserStore } from './store.js';
import { PopupApp } from './components/PopupApp.jsx';

const DEFAULT_SETTINGS = {
  autoSave: false,
  autoMuxFmp4: true,
  showFloatingPanel: false,
  maxMemoryMB: 0,
};

const store = createVideoBrowserStore(DEFAULT_SETTINGS);
const needsReload = signal(false);
const offlineJobs = signal([]);
let activeTabId = null;
let pollTimer = null;

function isContextValid() {
  try {
    return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
  } catch (_e) {
    return false;
  }
}

function refreshSessions() {
  if (!isContextValid()) {
    if (pollTimer) clearInterval(pollTimer);
    return;
  }
  try {
    chrome.runtime.sendMessage({ type: 'GET_TAB_SESSIONS', tabId: activeTabId }, (resp) => {
      if (!isContextValid() || chrome.runtime.lastError) return;
      store.setSessions((resp && resp.sessions) || []);
      offlineJobs.value = (resp && resp.offlineJobs) || [];
    });
  } catch (_e) {
    if (pollTimer) clearInterval(pollTimer);
  }
}

if (isContextValid()) {
  try {
    chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
      if (isContextValid() && !chrome.runtime.lastError) store.setSettings(items);
    });
    chrome.storage.onChanged.addListener((_changes, area) => {
      if (!isContextValid() || area !== 'local') return;
      try {
        chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
          if (isContextValid() && !chrome.runtime.lastError) store.setSettings(items);
        });
      } catch (_e) {}
    });
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!isContextValid() || chrome.runtime.lastError) return;
      const tab = tabs && tabs[0];
      if (tab && tab.id != null) {
        activeTabId = tab.id;
        const isWebPage = typeof tab.url === 'string' && /^https?:\/\//i.test(tab.url);
        if (isWebPage) {
          try {
            chrome.tabs.sendMessage(activeTabId, { type: 'REQUEST_STATE' }, () => {
              if (!isContextValid()) return;
              needsReload.value = Boolean(chrome.runtime.lastError);
            });
          } catch (_e) {
            needsReload.value = true;
          }
        }
      }
      refreshSessions();
      pollTimer = setInterval(refreshSessions, 1000);
    });
  } catch (_e) {}
}

window.addEventListener('unload', () => {
  if (pollTimer) clearInterval(pollTimer);
});

function sendToSessionFrame(sessionId, payload) {
  if (!isContextValid() || activeTabId == null) return;
  const s = store.sessions.value.find((item) => item.id === sessionId);
  const frameId = s && typeof s.frameId === 'number' ? s.frameId : 0;
  try {
    chrome.tabs.sendMessage(activeTabId, payload, { frameId }, () => {
      void chrome.runtime.lastError;
      setTimeout(refreshSessions, 150);
    });
  } catch (_e) {}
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
    if (!isContextValid()) return;
    try {
      chrome.runtime.sendMessage({ type: 'CANCEL_OFFLINE_JOB', tabId }, () => {
        void chrome.runtime.lastError;
        refreshSessions();
      });
    } catch (_e) {}
  },
  onClearOfflineJobs() {
    if (!isContextValid()) return;
    try {
      chrome.runtime.sendMessage({ type: 'CLEAR_COMPLETED_OFFLINE_JOBS' }, () => {
        void chrome.runtime.lastError;
        refreshSessions();
      });
    } catch (_e) {}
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
    if (!isContextValid() || activeTabId == null) return;
    try {
      chrome.tabs.sendMessage(activeTabId, { type: 'CLEAR_SESSIONS' }, () => {
        void chrome.runtime.lastError;
        refreshSessions();
      });
    } catch (_e) {}
  },
  onToggleSetting(key, val) {
    store.setSettings({ [key]: val });
    if (!isContextValid()) return;
    try {
      chrome.storage.local.set({ [key]: val });
    } catch (_e) {}
  },
  onReloadTab() {
    if (!isContextValid() || activeTabId == null) return;
    try {
      chrome.tabs.reload(activeTabId, {}, () => window.close());
    } catch (_e) {}
  },
};

render(
  <PopupApp store={store} actions={actions} needsReload={needsReload} offlineJobs={offlineJobs} />,
  document.getElementById('app')
);
