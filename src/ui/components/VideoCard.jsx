import { h, Fragment } from 'preact';
import { useRef } from 'preact/hooks';
import { formatBytes, formatDuration, inferFileExt, summarizeTracks } from '../utils/format.js';
import { DownloadIcon, CheckIcon, ShieldIcon } from './Icons.jsx';

export function VideoCard({
  session,
  filenameValue,
  onFilenameChange,
  onSave,
  editable = true,
}) {
  const inputRef = useRef(null);
  const pct = Math.min(100, Math.round((session.bufferedRatio || 0) * 100));
  const isReady = Boolean(session.ended || pct >= 98);
  const ext = inferFileExt(session);
  const trackSummary = summarizeTracks(session);

  const handleSave = (e) => {
    if (e) e.stopPropagation();
    const liveVal = inputRef.current ? inputRef.current.value : filenameValue;
    const customFilename = (liveVal || session.title || '').trim();
    onSave(session.id, { customFilename });
  };

  const handleKeyDown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !session.drmProtected) {
      handleSave();
    } else if (e.key === 'Escape') {
      e.target.blur();
    }
  };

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
        {!session.drmProtected && session.saved && (
          <span class="vb-tag is-ready">已保存</span>
        )}
      </div>

      {!session.drmProtected && (
        <>
          <div class="vb-bar-track">
            <div
              class={`vb-bar-fill ${isReady || session.saved ? 'is-done' : ''}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div class="vb-card-foot">
            <span class="vb-status">
              {session.memoryCapped
                ? '已停止继续缓冲 · 可保存当前片段'
                : session.ended
                  ? '播放完成 · 可保存'
                  : pct >= 98
                    ? '已完整缓存'
                    : `已缓冲 ${pct}%`}
            </span>

            <button
              type="button"
              class={`vb-primary-btn ${session.saved ? 'is-saved' : ''}`}
              data-action="save-session"
              data-session-id={session.id}
              disabled={Boolean(session.saving)}
              onClick={handleSave}
            >
              {session.saved ? <CheckIcon size={13} /> : <DownloadIcon size={13} />}
              <span>
                {session.saving
                  ? '保存中...'
                  : session.saved
                    ? '已保存 · 再存一份'
                    : '保存到本地'}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
