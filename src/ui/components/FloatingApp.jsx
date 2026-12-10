/**
 * [INPUT]: 依赖 preact、preact/hooks、../utils/format.js、./Icons.jsx、./ProgressRing.jsx 与 ./VideoCard.jsx
 * [OUTPUT]: 导出 FloatingApp 组件，渲染可拖拽悬浮胶囊、展开列表、快捷键收起与 Toast 反馈
 * [POS]: src/ui/components 的页内悬浮顶层视图；由 floating-panel-entry.jsx 挂载于 Shadow DOM
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h } from 'preact';
import { useRef } from 'preact/hooks';
import { formatBytes } from '../utils/format.js';
import {
  PlayIcon,
  DownloadIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  TrashIcon,
  ChevronDownIcon,
} from './Icons.jsx';
import { ProgressRing } from './ProgressRing.jsx';
import { VideoCard } from './VideoCard.jsx';

export function FloatingApp({ store, actions, onDragEnd }) {
  const pillRef = useRef(null);
  const dragStateRef = useRef({
    dragging: false,
    moved: false,
    justDragged: false,
    startX: 0,
    startY: 0,
    startRight: 20,
    startBottom: 20,
  });

  if (!store.shouldShowFloating.value) return null;

  const capturable = store.capturableSessions.value;
  const primary = store.primarySession.value;
  if (!primary) return null;

  const isExpanded = store.expanded.value;
  const toastMsg = store.toast.value;
  const settings = store.settings.value;

  const ratio = primary.bufferedRatio || 0;
  const pct = Math.min(100, Math.round(ratio * 100));
  const isDownloading = Boolean(primary.downloading);
  const dlPct = Math.min(100, Math.round((primary.downloadRatio || 0) * 100));
  const isReady = Boolean(
    primary.type === 'direct' || primary.ended || ratio >= 0.985 || primary.memoryCapped
  );
  const canFast = Boolean(primary.canFastDownload && !primary.memoryCapped);
  const isQueued = Boolean(primary.queuedForSave && !isReady && !isDownloading);
  const isSavedComplete = Boolean(primary.savedComplete);
  const displayBytes = primary.knownTotalBytes || primary.totalBytes || 0;
  const sizeStr = displayBytes > 0 ? formatBytes(displayBytes) : '直链视频';

  const handleSaveWithToast = (sessionId, opts = {}) => {
    const target = store.sessions.value.find((s) => s.id === sessionId);
    const name = opts.customFilename || (target ? store.getEffectiveName(target) : '视频');
    actions.onSave(sessionId, opts);
    store.showToast(opts.partial ? `已导出片段：${name}` : `已触发保存：${name}`);
  };

  const handleFastDownloadWithToast = (sessionId, opts = {}) => {
    actions.onFastDownload(sessionId, opts);
    store.showToast('正在全速下载并加速播放缓冲...');
  };

  const handleCancelDownloadWithToast = (sessionId) => {
    actions.onCancelDownload(sessionId);
    store.showToast('已取消下载（已下数据继续加速播放）');
  };

  const handleOfflineSaveWithToast = (sessionId, opts = {}) => {
    actions.onOfflineSave(sessionId, opts);
    store.showToast(
      opts.canFast
        ? '已提交后台离线下载，可随时关闭页面'
        : '已开启后台静音离线保存，可关闭当前页'
    );
  };

  const handleQueueWithToast = (sessionId, opts = {}) => {
    actions.onQueueSave(sessionId, opts);
    store.showToast('已预约：缓存完将自动保存到本地');
  };

  const handleCancelQueueWithToast = (sessionId) => {
    actions.onCancelQueue(sessionId);
    store.showToast('已取消预约保存');
  };

  const onPointerDown = (e) => {
    if (e.target.closest('button')) return;
    const host = pillRef.current?.getRootNode()?.host;
    if (!host) return;
    const st = dragStateRef.current;
    st.dragging = true;
    st.moved = false;
    st.startX = e.clientX;
    st.startY = e.clientY;
    st.startRight = parseInt(host.style.right || '20', 10) || 20;
    st.startBottom = parseInt(host.style.bottom || '20', 10) || 20;
    try {
      pillRef.current.setPointerCapture(e.pointerId);
    } catch (_err) {
      // Ignore synthetic events without active pointer
    }
  };

  const onPointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.dragging) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) st.moved = true;
    if (!st.moved) return;
    const host = pillRef.current?.getRootNode()?.host;
    if (!host) return;
    const maxR = Math.max(16, window.innerWidth - 220);
    const maxB = Math.max(16, window.innerHeight - 64);
    const right = Math.min(Math.max(12, Math.round(st.startRight - dx)), maxR);
    const bottom = Math.min(Math.max(12, Math.round(st.startBottom - dy)), maxB);
    host.style.right = `${right}px`;
    host.style.bottom = `${bottom}px`;
  };

  const onPointerUp = (e) => {
    const st = dragStateRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    try {
      pillRef.current?.releasePointerCapture(e.pointerId);
    } catch (_err) {
      // Ignore
    }
    if (st.moved) {
      const host = pillRef.current?.getRootNode()?.host;
      if (host) {
        const right = parseInt(host.style.right || '20', 10) || 20;
        const bottom = parseInt(host.style.bottom || '20', 10) || 20;
        onDragEnd({ right, bottom });
      }
      st.justDragged = true;
      setTimeout(() => {
        st.justDragged = false;
      }, 90);
    }
  };

  const handleToggle = () => {
    if (dragStateRef.current.justDragged) return;
    store.toggleExpanded();
  };

  return (
    <div class="vb-wrap">
      {toastMsg && (
        <div class="vb-toast" role="status">
          <CheckIcon size={13} />
          <span>{toastMsg}</span>
        </div>
      )}

      {isExpanded && (
        <div class="vb-panel" role="dialog" aria-label="Video Browser">
          <div class="vb-panel-header">
            <div class="vb-brand">
              <span class="vb-brand-icon">
                <PlayIcon size={11} />
              </span>
              <span class="vb-brand-title">Video Browser</span>
              <span class="vb-count-badge">{capturable.length}</span>
            </div>
            <div class="vb-header-actions">
              <button
                type="button"
                class="vb-icon-btn"
                title="清空当前页记录"
                onClick={(e) => {
                  e.stopPropagation();
                  store.clearDrafts();
                  actions.onClear();
                }}
              >
                <TrashIcon size={13} />
                <span>清空</span>
              </button>
              <button
                type="button"
                class="vb-icon-btn"
                title="收起面板 (Esc)"
                onClick={(e) => {
                  e.stopPropagation();
                  store.collapse();
                }}
              >
                <ChevronDownIcon size={14} />
              </button>
            </div>
          </div>

          <div class="vb-list">
            {store.sessions.value.map((s) => (
              <VideoCard
                key={s.id}
                session={s}
                filenameValue={store.getEffectiveName(s)}
                onFilenameChange={(id, val) => store.setDraftName(id, val)}
                onSave={handleSaveWithToast}
                onFastDownload={handleFastDownloadWithToast}
                onCancelDownload={handleCancelDownloadWithToast}
                onOfflineSave={handleOfflineSaveWithToast}
                onQueueSave={handleQueueWithToast}
                onCancelQueue={handleCancelQueueWithToast}
                editable
              />
            ))}
          </div>

          <div class="vb-panel-footer">
            <label class="vb-switch-row">
              <input
                type="checkbox"
                class="vb-switch-input"
                checked={Boolean(settings.autoSave)}
                onChange={(e) => actions.onToggleSetting('autoSave', e.currentTarget.checked)}
              />
              <span class="vb-switch-track" />
              <span>新视频默认缓存完保存</span>
            </label>
            <span class="vb-foot-hint">单源零重复 · 拖拽胶囊</span>
          </div>
        </div>
      )}

      <div
        ref={pillRef}
        class={`vb-pill ${isExpanded ? 'is-open' : ''}`}
        data-action="toggle-panel"
        onClick={handleToggle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <ProgressRing
          percent={isDownloading ? dlPct : primary.type === 'direct' ? 100 : pct}
          ready={isReady}
          saved={isSavedComplete}
          queued={isQueued}
          size={28}
        />

        <div class="vb-pill-text">
          <span class="vb-pill-main">
            {isDownloading
              ? `全速下载 ${dlPct}%`
              : isSavedComplete
                ? '已完整保存'
                : isQueued
                  ? `已预约 · 缓冲 ${pct}%`
                  : isReady
                    ? '视频已就绪'
                    : `正在缓冲 ${pct}%`}
          </span>
          <span class="vb-pill-sub">
            {primary.cacheHits > 0
              ? `⚡ 加速 ×${primary.cacheHits} · ${sizeStr}`
              : capturable.length > 1
                ? `${sizeStr} · 共 ${capturable.length} 个`
                : sizeStr}
          </span>
        </div>

        <button
          type="button"
          class={`vb-pill-dl ${isDownloading ? 'is-downloading' : isSavedComplete ? 'is-saved' : isQueued ? 'is-queued' : ''}`}
          data-action="quick-save"
          disabled={Boolean(primary.saving)}
          onClick={(e) => {
            e.stopPropagation();
            const customFilename = (store.draftNames.value[primary.id] || '').trim() || undefined;
            if (isDownloading) {
              handleCancelDownloadWithToast(primary.id);
            } else if (isReady) {
              handleSaveWithToast(primary.id, { customFilename });
            } else if (canFast) {
              handleFastDownloadWithToast(primary.id, { customFilename });
            } else {
              handleOfflineSaveWithToast(primary.id, { customFilename, canFast: false });
            }
          }}
        >
          {isDownloading ? (
            <CloseIcon size={11} />
          ) : isReady || canFast ? (
            isSavedComplete ? <CheckIcon size={12} /> : <DownloadIcon size={12} />
          ) : (
            <ClockIcon size={12} />
          )}
          <span>
            {primary.saving
              ? '保存中'
              : isDownloading
                ? '取消'
                : isReady
                  ? isSavedComplete
                    ? '已保存'
                    : '保存'
                  : canFast
                    ? '加速保存'
                    : '离线保存'}
          </span>
        </button>

        <button
          type="button"
          class="vb-pill-close"
          title="本次隐藏悬浮条"
          aria-label="隐藏"
          onClick={(e) => {
            e.stopPropagation();
            store.dismiss();
          }}
        >
          <CloseIcon size={12} />
        </button>
      </div>
    </div>
  );
}
