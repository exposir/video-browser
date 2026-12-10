import { h, Fragment } from 'preact';
import { useRef } from 'preact/hooks';
import { formatBytes, formatDuration, inferFileExt, summarizeTracks } from '../utils/format.js';
import { DownloadIcon, CheckIcon, ShieldIcon, ClockIcon } from './Icons.jsx';

export function VideoCard({
  session,
  filenameValue,
  onFilenameChange,
  onSave,
  onQueueSave,
  onCancelQueue,
  editable = true,
}) {
  const inputRef = useRef(null);
  const ratio = session.bufferedRatio || 0;
  const pct = Math.min(100, Math.round(ratio * 100));
  const isReady = Boolean(
    session.type === 'direct' || session.ended || ratio >= 0.985 || session.memoryCapped
  );
  const isQueued = Boolean(session.queuedForSave && !isReady);
  const isSavedComplete = Boolean(session.savedComplete);
  const isPartialExported = Boolean(session.saved && !session.savedComplete);
  const ext = inferFileExt(session);
  const trackSummary = summarizeTracks(session);

  const getFilename = () => {
    const liveVal = inputRef.current ? inputRef.current.value : filenameValue;
    return (liveVal || session.title || '').trim();
  };

  const handlePrimaryClick = (e) => {
    if (e) e.stopPropagation();
    const customFilename = getFilename();
    if (!isReady) {
      if (isQueued) {
        if (onCancelQueue) onCancelQueue(session.id);
      } else if (onQueueSave) {
        onQueueSave(session.id, { customFilename });
      }
      return;
    }
    onSave(session.id, {
      customFilename,
      partial: Boolean(session.memoryCapped && !session.ended && ratio < 0.985),
    });
  };

  const handlePartialExport = (e) => {
    if (e) e.stopPropagation();
    onSave(session.id, { customFilename: getFilename(), partial: true });
  };

  const handleKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !session.drmProtected) {
      handlePrimaryClick();
    } else if (e.key === 'Escape') {
      e.target.blur();
    }
  };

  const statusText = session.memoryCapped
    ? '已达内存上限 · 可导出当前片段'
    : session.type === 'direct'
      ? '直链就绪 · 可直接保存'
      : session.ended
        ? '播放完成 · 可完整保存'
        : ratio >= 0.985
          ? '已完整缓存 · 可保存'
          : isQueued
            ? `已预约 · 缓冲 ${pct}% 后自动保存`
            : `正在缓冲 ${pct}%`;

  return (
    <div class={`vb-card ${session.drmProtected ? 'is-drm' : ''}`}>
      {editable && !session.drmProtected ? (
        <div class="vb-input-wrap">
          <input
            ref={inputRef}
            class="vb-name-input"
            type="text"
            data-role="filename-input"
            data-session-id={session.id}
            value={filenameValue}
            placeholder="输入保存文件名"
            onInput={(e) => onFilenameChange(session.id, e.currentTarget.value)}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
          />
          <span class="vb-ext-badge">{ext}</span>
        </div>
      ) : (
        <div class="vb-card-title" title={session.title || ''}>
          {session.title || '未命名视频'}
        </div>
      )}

      <div class="vb-meta">
        <span class="vb-tag">{trackSummary}</span>
        {session.totalBytes > 0 && <span class="vb-tag">{formatBytes(session.totalBytes)}</span>}
        {session.duration > 0 && <span class="vb-tag">{formatDuration(session.duration)}</span>}
        {session.drmProtected && (
          <span class="vb-tag is-warn">
            <ShieldIcon size={11} /> DRM 受保护 · 跳过
          </span>
        )}
        {!session.drmProtected && session.memoryCapped && (
          <span class="vb-tag is-warn">已达内存上限</span>
        )}
        {!session.drmProtected && isQueued && (
          <span class="vb-tag is-warn">待缓存完自动保存</span>
        )}
        {!session.drmProtected && isSavedComplete && (
          <span class="vb-tag is-ready">已完整保存</span>
        )}
        {!session.drmProtected && isPartialExported && (
          <span class="vb-tag is-partial">已导出片段</span>
        )}
      </div>

      {!session.drmProtected && (
        <>
          <div class="vb-bar-track">
            <div
              class={`vb-bar-fill ${isReady || isSavedComplete ? 'is-done' : isQueued ? 'is-queued' : ''}`}
              style={{ width: `${session.type === 'direct' ? 100 : pct}%` }}
            />
          </div>

          {session.lastError && (
            <div class="vb-error">下载未成功：{session.lastError}</div>
          )}

          <div class="vb-card-foot">
            <span class="vb-status">{statusText}</span>

            <div class="vb-card-actions">
              {!isReady && session.totalBytes > 0 && (
                <button
                  type="button"
                  class="vb-ghost-btn"
                  data-action="save-partial"
                  data-session-id={session.id}
                  disabled={Boolean(session.saving)}
                  title="仅导出目前已缓冲的部分片段"
                  onClick={handlePartialExport}
                >
                  导出片段
                </button>
              )}

              <button
                type="button"
                class={`vb-primary-btn ${isSavedComplete ? 'is-saved' : isQueued ? 'is-queued' : ''}`}
                data-action={isReady ? 'save-session' : isQueued ? 'cancel-queue' : 'queue-save'}
                data-session-id={session.id}
                disabled={Boolean(session.saving)}
                onClick={handlePrimaryClick}
              >
                {session.saving ? (
                  <DownloadIcon size={13} />
                ) : isReady ? (
                  isSavedComplete ? <CheckIcon size={13} /> : <DownloadIcon size={13} />
                ) : (
                  <ClockIcon size={13} />
                )}
                <span>
                  {session.saving
                    ? '保存中...'
                    : isReady
                      ? isSavedComplete
                        ? '已完整保存 · 再存'
                        : session.memoryCapped
                          ? '导出已缓冲片段'
                          : '保存完整视频'
                      : isQueued
                        ? '已预约 · 取消'
                        : '缓存完自动保存'}
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
