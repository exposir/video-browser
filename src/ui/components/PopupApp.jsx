/**
 * [INPUT]: 依赖 preact、../utils/format.js、./Icons.jsx 与 ./VideoCard.jsx
 * [OUTPUT]: 导出 PopupApp 组件，渲染全局配置项、后台离线任务队列与当前标签页视频列表
 * [POS]: src/ui/components 的工具栏弹窗顶层视图；由 popup-entry.jsx 挂载至 #app
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { h, Fragment } from 'preact';
import { formatBytes } from '../utils/format.js';
import { PlayIcon, TrashIcon, CheckIcon, CloseIcon } from './Icons.jsx';
import { VideoCard } from './VideoCard.jsx';

export function PopupApp({ store, actions, needsReload, offlineJobs }) {
  const settings = store.settings.value;
  const sessions = store.sessions.value;
  const jobs = offlineJobs ? offlineJobs.value : [];

  return (
    <div class="vb-popup-root">
      <header class="vb-popup-header">
        <div class="vb-brand">
          <span class="vb-brand-icon">
            <PlayIcon size={11} />
          </span>
          <span class="vb-brand-title">Video Browser</span>
          <span class="vb-ver">v1.0</span>
        </div>
        <button
          type="button"
          class="vb-icon-btn"
          title="清空当前页记录"
          onClick={() => {
            store.clearDrafts();
            actions.onClear();
          }}
        >
          <TrashIcon size={13} />
          <span>清空</span>
        </button>
      </header>

      <section class="vb-settings">
        <label class="vb-setting-row">
          <span>页面悬浮交互面板</span>
          <span class="vb-switch-wrap">
            <input
              type="checkbox"
              class="vb-switch-input"
              checked={Boolean(settings.showFloatingPanel)}
              onChange={(e) => actions.onToggleSetting('showFloatingPanel', e.currentTarget.checked)}
            />
            <span class="vb-switch-track" />
          </span>
        </label>

        <label class="vb-setting-row">
          <span>新视频默认缓存完保存</span>
          <span class="vb-switch-wrap">
            <input
              type="checkbox"
              class="vb-switch-input"
              checked={Boolean(settings.autoSave)}
              onChange={(e) => actions.onToggleSetting('autoSave', e.currentTarget.checked)}
            />
            <span class="vb-switch-track" />
          </span>
        </label>

        <label class="vb-setting-row">
          <span>fMP4 音视频自动合并</span>
          <span class="vb-switch-wrap">
            <input
              type="checkbox"
              class="vb-switch-input"
              checked={Boolean(settings.autoMuxFmp4)}
              onChange={(e) => actions.onToggleSetting('autoMuxFmp4', e.currentTarget.checked)}
            />
            <span class="vb-switch-track" />
          </span>
        </label>

        <label class="vb-setting-row">
          <span>单标签页缓冲内存上限</span>
          <select
            class="vb-select"
            value={String(settings.maxMemoryMB ?? 0)}
            onChange={(e) =>
              actions.onToggleSetting('maxMemoryMB', Number(e.currentTarget.value))
            }
          >
            <option value="0">无限制</option>
            <option value="512">512 MB</option>
            <option value="1024">1 GB</option>
            <option value="2048">2 GB</option>
            <option value="4096">4 GB</option>
          </select>
        </label>
      </section>

      {jobs.length > 0 && (
        <section class="vb-offline-section">
          <div class="vb-offline-head">
            <span>后台离线任务 ({jobs.length})</span>
            {jobs.some((j) => j.status === 'done' || j.status === 'error') && (
              <button
                type="button"
                class="vb-link-btn"
                onClick={() => actions.onClearOfflineJobs()}
              >
                清除已完成
              </button>
            )}
          </div>
          {jobs.map((job) => {
            const jPct = Math.min(100, Math.round((job.bufferedRatio || 0) * 100));
            return (
              <div key={job.jobId} class="vb-offline-item">
                <div class="vb-offline-row">
                  <span class="vb-offline-title" title={job.title}>
                    {job.title}
                  </span>
                  {job.status === 'buffering' ? (
                    <button
                      type="button"
                      class="vb-offline-cancel"
                      title="取消后台离线任务并关闭后台标签页"
                      onClick={() => actions.onCancelOfflineJob(job.tabId)}
                    >
                      <CloseIcon size={11} />
                      <span>取消</span>
                    </button>
                  ) : job.status === 'done' ? (
                    <span class="vb-tag is-ready">
                      <CheckIcon size={10} /> 已保存
                    </span>
                  ) : (
                    <span class="vb-tag is-warn">{job.error || '已中止'}</span>
                  )}
                </div>
                {job.status === 'buffering' && (
                  <>
                    <div class="vb-bar-track">
                      <div class="vb-bar-fill is-downloading" style={{ width: `${jPct}%` }} />
                    </div>
                    <div class="vb-offline-sub">
                      后台静音缓存 {jPct}%
                      {job.totalBytes > 0 ? ` · ${formatBytes(job.totalBytes)}` : ''} · 存完自动关闭
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </section>
      )}

      <main class="vb-list">
        {needsReload && needsReload.value ? (
          <div class="vb-empty">
            <div style="margin-bottom: 10px; color: #fbbf24;">
              当前标签页是在安装或更新扩展前打开的，请刷新页面以启用单源视频捕获。
            </div>
            <button type="button" class="vb-primary-btn" onClick={() => actions.onReloadTab()}>
              刷新当前页面
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div class="vb-empty">
            当前页面暂未检测到正在播放的视频流。开始播放后将自动单源缓冲，点击工具栏图标即可查看或保存。
          </div>
        ) : (
          sessions.map((s) => (
            <VideoCard
              key={s.id}
              session={s}
              filenameValue={store.getEffectiveName(s)}
              onFilenameChange={(id, val) => store.setDraftName(id, val)}
              onSave={(id, opts) => actions.onSave(id, opts)}
              onFastDownload={(id, opts) => actions.onFastDownload(id, opts)}
              onCancelDownload={(id) => actions.onCancelDownload(id)}
              onOfflineSave={(id, opts) => actions.onOfflineSave(id, opts)}
              onQueueSave={(id, opts) => actions.onQueueSave(id, opts)}
              onCancelQueue={(id) => actions.onCancelQueue(id)}
              editable
            />
          ))
        )}
      </main>

      <footer class="vb-popup-footer">
        <span>单源零重复请求 · 自动跳过 DRM 加密流</span>
      </footer>
    </div>
  );
}
