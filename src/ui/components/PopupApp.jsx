import { h } from 'preact';
import { PlayIcon, TrashIcon } from './Icons.jsx';
import { VideoCard } from './VideoCard.jsx';

export function PopupApp({ store, actions, needsReload }) {
  const settings = store.settings.value;
  const sessions = store.sessions.value;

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
            value={String(settings.maxMemoryMB || 512)}
            onChange={(e) =>
              actions.onToggleSetting('maxMemoryMB', Number(e.currentTarget.value) || 512)
            }
          >
            <option value="256">256 MB</option>
            <option value="512">512 MB</option>
            <option value="1024">1024 MB</option>
          </select>
        </label>
      </section>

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
            当前页面暂未检测到正在播放的视频流。开始播放后将自动单源缓冲并在右下角弹出悬浮面板。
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
