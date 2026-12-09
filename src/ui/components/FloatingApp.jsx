import { h } from 'preact';
import { useRef } from 'preact/hooks';
import { formatBytes } from '../utils/format.js';
import { PlayIcon, DownloadIcon, CheckIcon, CloseIcon, TrashIcon, ChevronDownIcon } from './Icons.jsx';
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

  const pct = Math.min(100, Math.round((primary.bufferedRatio || 0) * 100));
  const isReady = Boolean(primary.ended || pct >= 98);
  const sizeStr = primary.totalBytes > 0 ? formatBytes(primary.totalBytes) : '直链视频';

  const handleSaveWithToast = (sessionId, opts = {}) => {
    const target = store.sessions.value.find((s) => s.id === sessionId);
    const name = opts.customFilename || (target ? store.getEffectiveName(target) : '视频');
    actions.onSave(sessionId, opts);
    store.showToast(`已开始保存：${name}`);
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
              <span>缓存完自动下载</span>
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
        <ProgressRing percent={pct} ready={isReady} saved={Boolean(primary.saved)} size={28} />

        <div class="vb-pill-text">
          <span class="vb-pill-main">
            {primary.saved ? '已保存到本地' : isReady ? '视频已就绪' : `正在缓冲 ${pct}%`}
          </span>
          <span class="vb-pill-sub">
            {capturable.length > 1 ? `${sizeStr} · 共 ${capturable.length} 个` : sizeStr}
          </span>
        </div>

        <button
          type="button"
          class={`vb-pill-dl ${primary.saved ? 'is-saved' : ''}`}
          data-action="quick-save"
          disabled={Boolean(primary.saving)}
          onClick={(e) => {
            e.stopPropagation();
            const customFilename = (store.draftNames.value[primary.id] || '').trim();
            handleSaveWithToast(primary.id, {
              customFilename: customFilename || undefined,
            });
          }}
        >
          {primary.saved ? <CheckIcon size={12} /> : <DownloadIcon size={12} />}
          <span>{primary.saving ? '保存中' : primary.saved ? '已保存' : '下载'}</span>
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
