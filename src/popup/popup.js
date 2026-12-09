'use strict';

const DEFAULT_SETTINGS = {
  autoSave: false,
  autoMuxFmp4: true,
  showFloatingPanel: true,
};

const floatingPanelToggle = document.getElementById('floatingPanelToggle');
const autoSaveToggle = document.getElementById('autoSaveToggle');
const autoMuxToggle = document.getElementById('autoMuxToggle');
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
    empty.textContent = '当前页面暂未检测到正在播放的视频流。播放视频后将自动捕获缓冲数据。';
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

    const typePill = document.createElement('span');
    typePill.className = 'pill';
    typePill.textContent = s.type === 'mse' ? 'MSE 流' : '直链视频';
    meta.appendChild(typePill);

    if (s.totalBytes > 0) {
      const sizePill = document.createElement('span');
      sizePill.className = 'pill';
      sizePill.textContent = formatBytes(s.totalBytes);
      meta.appendChild(sizePill);
    }

    if (s.duration > 0) {
      const durPill = document.createElement('span');
      durPill.className = 'pill';
      durPill.textContent = formatDuration(s.duration);
      meta.appendChild(durPill);
    }

    if (s.tracks && s.tracks.length > 0) {
      const kinds = [...new Set(s.tracks.filter((t) => t.totalBytes > 0).map((t) => t.kind))];
      if (kinds.length > 0) {
        const trackPill = document.createElement('span');
        trackPill.className = 'pill';
        trackPill.textContent = kinds.join(' + ');
        meta.appendChild(trackPill);
      }
    }

    if (s.drmProtected) {
      const drmPill = document.createElement('span');
      drmPill.className = 'pill drm';
      drmPill.textContent = 'DRM 受保护 · 跳过';
      meta.appendChild(drmPill);
    } else if (s.saved) {
      const savedPill = document.createElement('span');
      savedPill.className = 'pill saved';
      savedPill.textContent = '已保存';
      meta.appendChild(savedPill);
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
      statusText.textContent = s.ended
        ? '已播放完成'
        : `已缓冲 ${pct}%`;
      actions.appendChild(statusText);

      const btn = document.createElement('button');
      btn.className = 'save-btn';
      btn.textContent = s.saving ? '保存中...' : s.saved ? '再次保存' : '立即保存';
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
