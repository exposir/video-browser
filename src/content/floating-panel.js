/**
 * Video Browser — In-Page Floating Interactive Panel (Shadow DOM, top frame only).
 *
 * Shows a sleek, non-intrusive frosted-glass pill when video streams are captured,
 * letting the user inspect buffered progress and trigger downloads on demand
 * instead of blindly auto-downloading.
 */
(function initFloatingPanel() {
  'use strict';

  if (window !== window.top) return;
  if (window.__VB_PANEL__) return;

  const HOST_ID = 'video-browser-floating-root';
  let hostEl = null;
  let shadow = null;
  let expanded = false;
  let dismissed = false;
  let currentSessions = [];
  let currentSettings = {
    autoSave: false,
    autoMuxFmp4: true,
    showFloatingPanel: true,
  };
  let callbacks = {
    onSave: () => {},
    onClear: () => {},
    onToggleSetting: () => {},
  };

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

  const STYLES = `
    :host {
      all: initial;
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      color: #f8fafc;
      user-select: none;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    .wrap {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
    }

    .panel {
      width: 348px;
      max-height: 440px;
      display: flex;
      flex-direction: column;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(18px) saturate(160%);
      -webkit-backdrop-filter: blur(18px) saturate(160%);
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 16px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.05) inset;
      overflow: hidden;
      animation: vbFadeUp 0.18s ease-out;
    }

    @keyframes vbFadeUp {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.15);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }

    .brand-icon {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: linear-gradient(135deg, #3b82f6, #1d4ed8);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .icon-btn {
      background: rgba(148, 163, 184, 0.12);
      color: #cbd5e1;
      border: none;
      border-radius: 7px;
      height: 26px;
      padding: 0 8px;
      font-size: 11px;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
    }

    .icon-btn:hover {
      background: rgba(148, 163, 184, 0.24);
      color: #fff;
    }

    .list {
      padding: 10px 12px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .card {
      background: rgba(30, 41, 59, 0.72);
      border: 1px solid rgba(148, 163, 184, 0.16);
      border-radius: 12px;
      padding: 11px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .card-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .card-title {
      font-size: 13px;
      font-weight: 600;
      color: #f8fafc;
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: break-word;
    }

    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      font-size: 11px;
      color: #94a3b8;
    }

    .tag {
      background: rgba(148, 163, 184, 0.14);
      padding: 2px 7px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
    }

    .tag.ready {
      background: rgba(34, 197, 94, 0.16);
      color: #4ade80;
    }

    .tag.drm {
      background: rgba(245, 158, 11, 0.18);
      color: #fbbf24;
    }

    .bar-track {
      height: 5px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.18);
      overflow: hidden;
    }

    .bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #3b82f6, #60a5fa);
      transition: width 0.25s ease;
    }

    .bar-fill.done {
      background: linear-gradient(90deg, #16a34a, #4ade80);
    }

    .card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 1px;
    }

    .status {
      font-size: 11px;
      color: #94a3b8;
      font-variant-numeric: tabular-nums;
    }

    .primary-btn {
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 6px 13px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 2px 10px rgba(37, 99, 235, 0.35);
      transition: transform 0.12s, filter 0.15s;
    }

    .primary-btn:hover:not(:disabled) {
      filter: brightness(1.08);
      transform: translateY(-0.5px);
    }

    .primary-btn:active:not(:disabled) {
      transform: translateY(0);
    }

    .primary-btn.saved {
      background: linear-gradient(135deg, #16a34a, #15803d);
      box-shadow: 0 2px 10px rgba(22, 163, 74, 0.3);
    }

    .primary-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .panel-footer {
      padding: 9px 14px;
      border-top: 1px solid rgba(148, 163, 184, 0.15);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      color: #94a3b8;
      background: rgba(15, 23, 42, 0.45);
    }

    .switch-label {
      display: flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      color: #cbd5e1;
    }

    .switch-label input {
      accent-color: #3b82f6;
      cursor: pointer;
    }

    /* Compact floating pill */
    .pill {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 10px 7px 11px;
      background: rgba(15, 23, 42, 0.86);
      backdrop-filter: blur(16px) saturate(160%);
      -webkit-backdrop-filter: blur(16px) saturate(160%);
      border: 1px solid rgba(148, 163, 184, 0.24);
      border-radius: 999px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.38);
      cursor: pointer;
      transition: transform 0.15s ease, border-color 0.15s ease;
    }

    .pill:hover {
      transform: translateY(-1px);
      border-color: rgba(96, 165, 250, 0.55);
    }

    .pill-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.25);
      flex-shrink: 0;
    }

    .pill-dot.ready {
      background: #22c55e;
      box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.25);
    }

    .pill-text {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
    }

    .pill-main {
      font-size: 12px;
      font-weight: 600;
      color: #f8fafc;
    }

    .pill-sub {
      font-size: 10px;
      color: #94a3b8;
    }

    .pill-dl {
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 999px;
      padding: 5px 11px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .pill-dl:hover {
      background: #3b82f6;
    }

    .pill-dl.saved {
      background: #16a34a;
    }

    .pill-close {
      background: transparent;
      border: none;
      color: #64748b;
      font-size: 14px;
      line-height: 1;
      padding: 2px 4px;
      cursor: pointer;
    }

    .pill-close:hover {
      color: #e2e8f0;
    }
  `;

  function ensureHost() {
    if (hostEl && document.documentElement.contains(hostEl)) return true;
    if (!document.documentElement) return false;
    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    shadow = hostEl.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = STYLES;
    const wrap = document.createElement('div');
    wrap.className = 'wrap';
    shadow.appendChild(style);
    shadow.appendChild(wrap);
    document.documentElement.appendChild(hostEl);
    return true;
  }

  function removeHost() {
    if (hostEl && hostEl.parentNode) {
      hostEl.parentNode.removeChild(hostEl);
    }
    hostEl = null;
    shadow = null;
  }

  function render() {
    const capturable = currentSessions.filter((s) => !s.drmProtected);
    const shouldShow =
      currentSettings.showFloatingPanel &&
      !dismissed &&
      capturable.length > 0;

    if (!shouldShow) {
      removeHost();
      return;
    }

    if (!ensureHost()) return;
    const wrap = shadow.querySelector('.wrap');
    wrap.textContent = '';

    const primary = capturable[0];
    const pct = Math.min(100, Math.round((primary.bufferedRatio || 0) * 100));
    const isReady = primary.ended || pct >= 98;

    // Expanded interactive panel
    if (expanded) {
      const panel = document.createElement('div');
      panel.className = 'panel';

      const header = document.createElement('div');
      header.className = 'panel-header';

      const brand = document.createElement('div');
      brand.className = 'brand';
      const icon = document.createElement('span');
      icon.className = 'brand-icon';
      icon.innerHTML =
        '<svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M3 2L10 6L3 10V2Z" fill="#fff"/></svg>';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = `Video Browser (${capturable.length})`;
      brand.appendChild(icon);
      brand.appendChild(titleSpan);
      header.appendChild(brand);

      const headerActions = document.createElement('div');
      headerActions.className = 'header-actions';

      const clearBtn = document.createElement('button');
      clearBtn.className = 'icon-btn';
      clearBtn.textContent = '清空';
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        callbacks.onClear();
      });

      const collapseBtn = document.createElement('button');
      collapseBtn.className = 'icon-btn';
      collapseBtn.textContent = '收起';
      collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        expanded = false;
        render();
      });

      headerActions.appendChild(clearBtn);
      headerActions.appendChild(collapseBtn);
      header.appendChild(headerActions);
      panel.appendChild(header);

      const list = document.createElement('div');
      list.className = 'list';

      for (const s of currentSessions) {
        const card = document.createElement('div');
        card.className = 'card';

        const cardTop = document.createElement('div');
        cardTop.className = 'card-top';
        const cTitle = document.createElement('div');
        cTitle.className = 'card-title';
        cTitle.textContent = s.title || '未命名视频';
        cTitle.title = s.title || '';
        cardTop.appendChild(cTitle);
        card.appendChild(cardTop);

        const meta = document.createElement('div');
        meta.className = 'meta';

        const addTag = (text, cls = '') => {
          const t = document.createElement('span');
          t.className = `tag${cls ? ' ' + cls : ''}`;
          t.textContent = text;
          meta.appendChild(t);
        };

        addTag(s.type === 'mse' ? 'MSE 单源' : '直链视频');
        if (s.totalBytes > 0) addTag(formatBytes(s.totalBytes));
        if (s.duration > 0) addTag(formatDuration(s.duration));
        if (s.tracks && s.tracks.length > 0) {
          const kinds = [...new Set(s.tracks.filter((t) => t.totalBytes > 0).map((t) => t.kind))];
          if (kinds.length > 0) addTag(kinds.join(' + '));
        }
        if (s.drmProtected) {
          addTag('DRM 受保护 · 跳过', 'drm');
        } else if (s.saved) {
          addTag('已保存', 'ready');
        }
        card.appendChild(meta);

        if (!s.drmProtected) {
          const spct = Math.min(100, Math.round((s.bufferedRatio || 0) * 100));
          const track = document.createElement('div');
          track.className = 'bar-track';
          const fill = document.createElement('div');
          fill.className = `bar-fill${spct >= 98 || s.ended || s.saved ? ' done' : ''}`;
          fill.style.width = `${spct}%`;
          track.appendChild(fill);
          card.appendChild(track);

          const foot = document.createElement('div');
          foot.className = 'card-foot';

          const status = document.createElement('span');
          status.className = 'status';
          status.textContent = s.ended
            ? '播放完成 · 可保存'
            : spct >= 98
              ? '已完整缓存'
              : `已缓冲 ${spct}%`;
          foot.appendChild(status);

          const saveBtn = document.createElement('button');
          saveBtn.className = `primary-btn${s.saved ? ' saved' : ''}`;
          saveBtn.setAttribute('data-action', 'save-session');
          saveBtn.setAttribute('data-session-id', s.id);
          saveBtn.disabled = Boolean(s.saving);
          saveBtn.textContent = s.saving
            ? '保存中...'
            : s.saved
              ? '已保存 · 再存一份'
              : '保存到本地';
          saveBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            callbacks.onSave(s.id);
          });
          foot.appendChild(saveBtn);
          card.appendChild(foot);
        }

        list.appendChild(card);
      }

      panel.appendChild(list);

      const footer = document.createElement('div');
      footer.className = 'panel-footer';

      const autoLabel = document.createElement('label');
      autoLabel.className = 'switch-label';
      const autoCb = document.createElement('input');
      autoCb.type = 'checkbox';
      autoCb.checked = Boolean(currentSettings.autoSave);
      autoCb.addEventListener('change', () => {
        callbacks.onToggleSetting('autoSave', autoCb.checked);
      });
      autoLabel.appendChild(autoCb);
      const autoText = document.createElement('span');
      autoText.textContent = '缓存完自动下载';
      autoLabel.appendChild(autoText);

      const hint = document.createElement('span');
      hint.textContent = '单源零重复请求';

      footer.appendChild(autoLabel);
      footer.appendChild(hint);
      panel.appendChild(footer);

      wrap.appendChild(panel);
    }

    // Compact floating pill (always visible at bottom-right)
    const pill = document.createElement('div');
    pill.className = 'pill';
    pill.setAttribute('data-action', 'toggle-panel');
    pill.addEventListener('click', () => {
      expanded = !expanded;
      render();
    });

    const dot = document.createElement('span');
    dot.className = `pill-dot${isReady || primary.saved ? ' ready' : ''}`;
    pill.appendChild(dot);

    const textCol = document.createElement('div');
    textCol.className = 'pill-text';

    const mainLine = document.createElement('span');
    mainLine.className = 'pill-main';
    mainLine.textContent = primary.saved
      ? '已保存到本地'
      : isReady
        ? '视频已就绪'
        : `已缓冲 ${pct}%`;

    const subLine = document.createElement('span');
    subLine.className = 'pill-sub';
    const sizeStr = primary.totalBytes > 0 ? formatBytes(primary.totalBytes) : '直链视频';
    subLine.textContent =
      capturable.length > 1
        ? `${sizeStr} · 共 ${capturable.length} 个视频`
        : sizeStr;

    textCol.appendChild(mainLine);
    textCol.appendChild(subLine);
    pill.appendChild(textCol);

    const quickBtn = document.createElement('button');
    quickBtn.className = `pill-dl${primary.saved ? ' saved' : ''}`;
    quickBtn.setAttribute('data-action', 'quick-save');
    quickBtn.textContent = primary.saving ? '保存中' : primary.saved ? '已保存' : '下载';
    quickBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onSave(primary.id);
    });
    pill.appendChild(quickBtn);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'pill-close';
    closeBtn.title = '本次隐藏悬浮条';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissed = true;
      expanded = false;
      render();
    });
    pill.appendChild(closeBtn);

    wrap.appendChild(pill);
  }

  window.__VB_PANEL__ = {
    configure(cbs) {
      callbacks = { ...callbacks, ...cbs };
    },
    update(sessions, settings) {
      if (Array.isArray(sessions)) {
        // Re-appear if a brand new video session arrives after dismissal
        if (dismissed && sessions.length > currentSessions.length) {
          dismissed = false;
        }
        currentSessions = sessions;
      }
      if (settings) {
        currentSettings = { ...currentSettings, ...settings };
      }
      render();
    },
    expand() {
      dismissed = false;
      expanded = true;
      render();
    },
  };
})();
