'use strict';

const DEFAULT_SETTINGS = {
  autoSave: false,
  autoMuxFmp4: true,
  showFloatingPanel: true,
  maxMemoryMB: 512,
};

const floatingPanelToggle = document.getElementById('floatingPanelToggle');
const autoSaveToggle = document.getElementById('autoSaveToggle');
const autoMuxToggle = document.getElementById('autoMuxToggle');
const maxMemorySelect = document.getElementById('maxMemorySelect');
const clearBtn = document.getElementById('clearBtn');
const sessionListEl = document.getElementById('sessionList');

let activeTabId = null;

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 || idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatDuration(sec) {
  if (!sec || !Number.isFinite(sec)) return '--:--';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function renderSessions(sessions) {
  sessionListEl.textContent = '';

  if (!sessions || sessions.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = '当前页面暂未检测到正在播放的视频流。播放视频后将自动缓冲并显示右下角悬浮面板。';
    sessionListEl.appendChild(empty);
    return;
  }

  for (const s of sessions) {
    const card = document.createElement('div');
    card.className = 'card';

    const title = document.createElement('div');
    title.className = 'card-title';
    title.textContent = s.title || '未命名视频';
    title.title = s.title || '';
    card.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'meta';

    const addPill = (text, cls = '') => {
      const p = document.createElement('span');
      p.className = `pill${cls ? ' ' + cls : ''}`;
      p.textContent = text;
      meta.appendChild(p);
    };

    addPill(s.type === 'mse' ? 'MSE 单源' : '直链视频');
    if (s.totalBytes > 0) addPill(formatBytes(s.totalBytes));
    if (s.duration > 0) addPill(formatDuration(s.duration));
    if (s.tracks && s.tracks.length > 0) {
      const kinds = [...new Set(s.tracks.filter((t) => t.totalBytes > 0).map((t) => t.kind))];
      if (kinds.length > 0) addPill(kinds.join(' + '));
    }

    if (s.drmProtected) {
      addPill('DRM 受保护 · 跳过', 'drm');
    } else if (s.memoryCapped) {
      addPill('已达内存上限', 'drm');
    } else if (s.saved) {
      addPill('已保存', 'saved');
    }

    card.appendChild(meta);

    if (!s.drmProtected) {
      const pct = Math.min(100, Math.round((s.bufferedRatio || 0) * 100));
      const bar = document.createElement('div');
      bar.className = 'progress-bar';
      const fill = document.createElement('div');
      fill.className = `progress-fill${pct >= 98 || s.saved ? ' done' : ''}`;
      fill.style.width = `${pct}%`;
      bar.appendChild(fill);
      card.appendChild(bar);

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const statusText = document.createElement('span');
      statusText.style.fontSize = '11px';
      statusText.style.color = '#94a3b8';
      statusText.textContent = s.ended ? '已播放完成' : `已缓冲 ${pct}%`;
      actions.appendChild(statusText);

      const btn = document.createElement('button');
      btn.className = 'save-btn';
      btn.textContent = s.saving ? '保存中...' : s.saved ? '再次保存' : '保存到本地';
      btn.disabled = Boolean(s.saving);
      btn.addEventListener('click', () => {
        if (activeTabId == null) return;
        chrome.tabs.sendMessage(
          activeTabId,
          { type: 'SAVE_SESSION', sessionId: s.id },
          { frameId: s.frameId ?? 0 },
          () => void chrome.runtime.lastError
        );
      });
      actions.appendChild(btn);
      card.appendChild(actions);
    }

    sessionListEl.appendChild(card);
  }
}

function loadSettings() {
  chrome.storage.local.get(DEFAULT_SETTINGS, (items) => {
    floatingPanelToggle.checked = Boolean(items.showFloatingPanel);
    autoSaveToggle.checked = Boolean(items.autoSave);
    autoMuxToggle.checked = Boolean(items.autoMuxFmp4);
    maxMemorySelect.value = String(items.maxMemoryMB || 512);
  });
}

floatingPanelToggle.addEventListener('change', () => {
  chrome.storage.local.set({ showFloatingPanel: floatingPanelToggle.checked });
});

autoSaveToggle.addEventListener('change', () => {
  chrome.storage.local.set({ autoSave: autoSaveToggle.checked });
});

autoMuxToggle.addEventListener('change', () => {
  chrome.storage.local.set({ autoMuxFmp4: autoMuxToggle.checked });
});

maxMemorySelect.addEventListener('change', () => {
  chrome.storage.local.set({ maxMemoryMB: Number(maxMemorySelect.value) || 512 });
});

clearBtn.addEventListener('click', () => {
  if (activeTabId == null) return;
  chrome.tabs.sendMessage(activeTabId, { type: 'CLEAR_SESSIONS' }, () => {
    void chrome.runtime.lastError;
    refreshSessions();
  });
});

function refreshSessions() {
  if (activeTabId == null) return;
  chrome.runtime.sendMessage(
    { type: 'GET_TAB_SESSIONS', tabId: activeTabId },
    (resp) => {
      if (chrome.runtime.lastError) return;
      renderSessions((resp && resp.sessions) || []);
    }
  );
}

loadSettings();

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs && tabs[0];
  if (!tab || tab.id == null) return;
  activeTabId = tab.id;
  chrome.tabs.sendMessage(activeTabId, { type: 'REQUEST_STATE' }, () => {
    void chrome.runtime.lastError;
  });
  refreshSessions();
  setInterval(refreshSessions, 1000);
});
