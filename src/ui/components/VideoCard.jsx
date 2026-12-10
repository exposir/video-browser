/**
 * [INPUT]: 依赖 preact、preact/hooks、../utils/format.js 与 ./Icons.jsx
 * [OUTPUT]: 导出 VideoCard 组件，渲染单条媒体会话的可编辑文件名、轨道标签、进度条与保存/加速/离线操作按钮
 * [POS]: src/ui/components 的核心会话卡片；同时被 FloatingApp.jsx 与 PopupApp.jsx 复用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h, Fragment } from 'preact';
import { useRef } from 'preact/hooks';
import { formatBytes, formatDuration, inferFileExt, summarizeTracks } from '../utils/format.js';
import { DownloadIcon, CheckIcon, ShieldIcon, ClockIcon, CloseIcon } from './Icons.jsx';

export function VideoCard({
  session,
  filenameValue,
  onFilenameChange,
  onSave,
  onFastDownload,
  onCancelDownload,
  onOfflineSave,
  onQueueSave,
  onCancelQueue,
  editable = true,
}) {
  const inputRef = useRef(null);
  const ratio = session.bufferedRatio || 0;
  const pct = Math.min(100, Math.round(ratio * 100));
  const isDownloading = Boolean(session.downloading);
  const dlPct = Math.min(100, Math.round((session.downloadRatio || 0) * 100));
  const isReady = Boolean(
    session.type === 'direct' || session.ended || ratio >= 0.985 || session.memoryCapped
  );
  const canFast = Boolean(session.canFastDownload && !session.memoryCapped);
  const isQueued = Boolean(session.queuedForSave && !isReady && !isDownloading);
  const isSavedComplete = Boolean(session.savedComplete);
  const ext = inferFileExt(session);
  const trackSummary = summarizeTracks(session);
  const displayBytes = session.knownTotalBytes || session.totalBytes || 0;
  const speedText =
    session.downloadSpeedBps > 0 ? ` · ${formatBytes(session.downloadSpeedBps)}/s` : '';

  const getFilename = () => {
    const liveVal = inputRef.current ? inputRef.current.value : filenameValue;
    return (liveVal || session.title || '').trim();
  };

  const handleReadySave = (e) => {
    if (e) e.stopPropagation();
    onSave(session.id, {
      customFilename: getFilename(),
      partial: Boolean(session.memoryCapped && !session.ended && ratio < 0.985),
    });
  };

  const handleFastDownload = (e) => {
    if (e) e.stopPropagation();
    if (isDownloading) {
      if (onCancelDownload) onCancelDownload(session.id);
    } else if (canFast && onFastDownload) {
      onFastDownload(session.id, { customFilename: getFilename() });
    }
  };

  const handleOfflineSave = (e) => {
    if (e) e.stopPropagation();
    if (onOfflineSave) {
      onOfflineSave(session.id, { customFilename: getFilename(), canFast });
    }
  };

  const handleQueueToggle = (e) => {
    if (e) e.stopPropagation();
    if (isQueued) {
      if (onCancelQueue) onCancelQueue(session.id);
    } else if (onQueueSave) {
      onQueueSave(session.id, { customFilename: getFilename() });
    }
  };

  const handleKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !session.drmProtected) {
      if (isReady) handleReadySave();
      else if (canFast) handleFastDownload();
      else handleOfflineSave();
    } else if (e.key === 'Escape') {
      e.target.blur();
    }
  };

  const barPct = isDownloading ? dlPct : session.type === 'direct' ? 100 : pct;

  const statusText = isDownloading
    ? `加速下载 ${dlPct}%${speedText}`
    : session.memoryCapped
      ? '已达内存上限 · 可保存片段'
      : session.type === 'direct'
        ? '直链就绪'
        : isReady
          ? '已完整缓存'
          : isQueued
            ? `缓冲 ${pct}% · 完后自动存`
            : `缓冲 ${pct}%`;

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
        {displayBytes > 0 && <span class="vb-tag">{formatBytes(displayBytes)}</span>}
        {session.duration > 0 && <span class="vb-tag">{formatDuration(session.duration)}</span>}
        {session.drmProtected && (
          <span class="vb-tag is-warn">
            <ShieldIcon size={11} /> DRM 受保护 · 跳过
          </span>
        )}
        {!session.drmProtected && session.memoryCapped && (
          <span class="vb-tag is-warn">已达内存上限</span>
        )}
        {!session.drmProtected && session.cacheHits > 0 && (
          <span class="vb-tag is-boost">⚡ 已加速播放 ×{session.cacheHits}</span>
        )}
        {!session.drmProtected && isSavedComplete && (
          <span class="vb-tag is-ready">已保存</span>
        )}
      </div>

      {!session.drmProtected && (
        <>
          <div class="vb-bar-track">
            <div
              class={`vb-bar-fill ${isDownloading ? 'is-downloading' : isReady || isSavedComplete ? 'is-done' : isQueued ? 'is-queued' : ''}`}
              style={{ width: `${barPct}%` }}
            />
          </div>

          {session.lastError && (
            <div class="vb-error">下载未成功：{session.lastError}</div>
          )}

          <div class="vb-card-foot">
            <span class="vb-status">{statusText}</span>

            <div class="vb-card-actions">
              {isReady ? (
                <button
                  type="button"
                  class={`vb-primary-btn ${isSavedComplete ? 'is-saved' : ''}`}
                  data-action="save-session"
                  data-session-id={session.id}
                  disabled={Boolean(session.saving)}
                  onClick={handleReadySave}
                >
                  {isSavedComplete ? <CheckIcon size={13} /> : <DownloadIcon size={13} />}
                  <span>
                    {session.saving
                      ? '保存中...'
                      : isSavedComplete
                        ? '已保存 · 再存'
                        : '保存到本地'}
                  </span>
                </button>
              ) : isDownloading ? (
                <button
                  type="button"
                  class="vb-primary-btn is-downloading"
                  data-action="cancel-download"
                  data-session-id={session.id}
                  onClick={handleFastDownload}
                >
                  <CloseIcon size={12} />
                  <span>取消下载</span>
                </button>
              ) : canFast ? (
                <>
                  <button
                    type="button"
                    class="vb-ghost-btn"
                    data-action="offline-save"
                    data-session-id={session.id}
                    disabled={Boolean(session.saving)}
                    title="交给 Chrome 后台离线下载，可立刻关闭当前页面"
                    onClick={handleOfflineSave}
                  >
                    <span>离线保存</span>
                  </button>
                  <button
                    type="button"
                    class="vb-primary-btn"
                    data-action="fast-download"
                    data-session-id={session.id}
                    disabled={Boolean(session.saving)}
                    title="立刻全速拉取合并并保存，同时用本地内存加速当前播放"
                    onClick={handleFastDownload}
                  >
                    <DownloadIcon size={13} />
                    <span>加速保存</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    class={`vb-ghost-btn ${isQueued ? 'is-queued-ghost' : ''}`}
                    data-action={isQueued ? 'cancel-queue' : 'queue-save'}
                    data-session-id={session.id}
                    disabled={Boolean(session.saving)}
                    title="随当前页面观看进度缓存，加载完自动保存"
                    onClick={handleQueueToggle}
                  >
                    <ClockIcon size={12} />
                    <span>{isQueued ? '已预约' : '缓存完保存'}</span>
                  </button>
                  <button
                    type="button"
                    class="vb-primary-btn"
                    data-action="offline-save"
                    data-session-id={session.id}
                    disabled={Boolean(session.saving)}
                    title="在后台静音标签页托管缓存并保存，你可以直接关闭当前页面，存完自动关闭后台页"
                    onClick={handleOfflineSave}
                  >
                    <DownloadIcon size={13} />
                    <span>离线保存</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
