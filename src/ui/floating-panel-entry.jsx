/**
 * [INPUT]: 依赖 preact、@preact/signals、./store.js、./components/FloatingApp.jsx 与 ./styles/floating-panel.css
 * [OUTPUT]: 在顶层帧挂Shadow DOM 悬浮面板并向 window.__VB_PANEL__ 暴露 configure/update/expand 控制接口
 * [POS]: src/ui 的页面悬浮面板打包入口；经 esbuild 产出 src/content/floating-panel.js，供 bridge.js 驱动
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h, render } from 'preact';
import { effect } from '@preact/signals';
import { createVideoBrowserStore } from './store.js';
import { FloatingApp } from './components/FloatingApp.jsx';
import panelStyles from './styles/floating-panel.css';

(function initPreactFloatingPanel() {
  'use strict';

  if (window !== window.top) return;
  if (window.__VB_PANEL__) return;

  const HOST_ID = 'video-browser-floating-root';
  const store = createVideoBrowserStore();

  let actions = {
    onSave: () => {},
    onFastDownload: () => {},
    onOfflineSave: () => {},
    onCancelDownload: () => {},
    onQueueSave: () => {},
    onCancelQueue: () => {},
    onClear: () => {},
    onToggleSetting: () => {},
  };

  let hostEl = null;
  let mountEl = null;

  function clampPosition(pos) {
    const right = pos && typeof pos.right === 'number' ? pos.right : 20;
    const bottom = pos && typeof pos.bottom === 'number' ? pos.bottom : 20;
    const maxR = Math.max(16, window.innerWidth - 220);
    const maxB = Math.max(16, window.innerHeight - 64);
    return {
      right: Math.min(Math.max(12, Math.round(right)), maxR),
      bottom: Math.min(Math.max(12, Math.round(bottom)), maxB),
    };
  }

  function applyPosition() {
    if (!hostEl) return;
    const pos = clampPosition(store.settings.value.panelPosition);
    hostEl.style.right = `${pos.right}px`;
    hostEl.style.bottom = `${pos.bottom}px`;
  }

  function ensureMounted() {
    if (hostEl && document.documentElement.contains(hostEl)) {
      applyPosition();
      return;
    }
    if (!document.documentElement) return;
    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    const shadow = hostEl.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = panelStyles;
    mountEl = document.createElement('div');
    shadow.appendChild(style);
    shadow.appendChild(mountEl);
    document.documentElement.appendChild(hostEl);
    applyPosition();

    render(
      <FloatingApp
        store={store}
        actions={{
          onSave: (id, opts) => actions.onSave(id, opts),
          onFastDownload: (id, opts) => actions.onFastDownload(id, opts),
          onOfflineSave: (id, opts) => actions.onOfflineSave(id, opts),
          onCancelDownload: (id) => actions.onCancelDownload(id),
          onQueueSave: (id, opts) => actions.onQueueSave(id, opts),
          onCancelQueue: (id) => actions.onCancelQueue(id),
          onClear: () => actions.onClear(),
          onToggleSetting: (k, v) => actions.onToggleSetting(k, v),
        }}
        onDragEnd={(pos) => {
          store.setSettings({ panelPosition: pos });
          actions.onToggleSetting('panelPosition', pos);
        }}
      />,
      mountEl
    );
  }

  function unmount() {
    if (mountEl) render(null, mountEl);
    if (hostEl && hostEl.parentNode) hostEl.parentNode.removeChild(hostEl);
    hostEl = null;
    mountEl = null;
  }

  effect(() => {
    const visible = store.shouldShowFloating.value;
    if (visible) {
      ensureMounted();
    } else {
      unmount();
    }
  });

  effect(() => {
    void store.settings.value.panelPosition;
    applyPosition();
  });

  const onFullscreenChange = () => {
    store.setFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  window.addEventListener('resize', applyPosition);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && store.expanded.value) {
      store.collapse();
    }
  });

  window.__VB_PANEL__ = {
    configure(cbs) {
      actions = { ...actions, ...cbs };
    },
    update(sessions, settings) {
      if (Array.isArray(sessions)) store.setSessions(sessions);
      if (settings) store.setSettings(settings);
    },
    expand() {
      store.dismissed.value = false;
      store.expanded.value = true;
    },
  };
})();
