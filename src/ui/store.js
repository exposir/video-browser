/**
 * [INPUT]: 依赖 @preact/signals 的 signal、computed 与 batch
 * [OUTPUT]: 导出 createVideoBrowserStore，提供响应式会话列表、设置、草稿文件名、折叠与提示状态
 * [POS]: src/ui 的唯一状态核心；被 floating-panel-entry.jsx 与 popup-entry.jsx 共同实例化
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { signal, computed, batch } from '@preact/signals';

export function createVideoBrowserStore(initialSettings = {}) {
  const sessions = signal([]);
  const settings = signal({
    autoSave: false,
    autoMuxFmp4: true,
    showFloatingPanel: false,
    maxMemoryMB: 0,
    panelPosition: null,
    ...initialSettings,
  });

  const expanded = signal(false);
  const dismissed = signal(false);
  const isFullscreen = signal(false);
  const toast = signal('');
  const draftNames = signal({});

  let toastTimer = null;

  const capturableSessions = computed(() =>
    sessions.value.filter((s) => !s.drmProtected)
  );

  const primarySession = computed(() => capturableSessions.value[0] || null);

  const shouldShowFloating = computed(
    () =>
      Boolean(settings.value.showFloatingPanel) &&
      !dismissed.value &&
      !isFullscreen.value &&
      capturableSessions.value.length > 0
  );

  function setSessions(nextSessions) {
    if (!Array.isArray(nextSessions)) return;
    const prevCount = sessions.value.length;
    batch(() => {
      if (dismissed.value && nextSessions.length > prevCount) {
        dismissed.value = false;
      }
      sessions.value = nextSessions;
    });
  }

  function setSettings(partial) {
    if (!partial) return;
    settings.value = { ...settings.value, ...partial };
  }

  function setDraftName(sessionId, name) {
    draftNames.value = { ...draftNames.value, [sessionId]: name };
  }

  function getEffectiveName(session) {
    const draft = draftNames.value[session.id];
    return typeof draft === 'string' ? draft : (session.title || '未命名视频');
  }

  function clearDrafts() {
    draftNames.value = {};
  }

  function showToast(msg, durationMs = 2600) {
    toast.value = msg;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.value = '';
      toastTimer = null;
    }, durationMs);
    if (toastTimer && typeof toastTimer.unref === 'function') {
      toastTimer.unref();
    }
  }

  function toggleExpanded() {
    expanded.value = !expanded.value;
  }

  function collapse() {
    expanded.value = false;
  }

  function dismiss() {
    batch(() => {
      dismissed.value = true;
      expanded.value = false;
    });
  }

  function setFullscreen(flag) {
    isFullscreen.value = Boolean(flag);
  }

  return {
    sessions,
    settings,
    expanded,
    dismissed,
    isFullscreen,
    toast,
    draftNames,
    capturableSessions,
    primarySession,
    shouldShowFloating,
    setSessions,
    setSettings,
    setDraftName,
    getEffectiveName,
    clearDrafts,
    showToast,
    toggleExpanded,
    collapse,
    dismiss,
    setFullscreen,
  };
}
