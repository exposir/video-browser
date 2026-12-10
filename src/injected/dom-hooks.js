/**
 * [INPUT]: 依赖浏览器 DOM/MSE/EME 原生原型与 mse-hook 注入的会话回调（createMseSession、createDirectSession、appendChunkToTrack 等）
 * [OUTPUT]: 向 window.__VB_DOM_HOOKS__（及 CommonJS）导出 installDomHooks，统一注册 URL/MSE/SourceBuffer/EME 钩子与 video 元素观察器
 * [POS]: src/injected 的浏览器原生 API 挂钩层；被 mse-hook.js 初始化调用，隔离一切原型补丁与 DOM 监听
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
(function initDomHooks(globalScope) {
  'use strict';

  function installDomHooks(ctx) {
    const {
      msToSession,
      sbToMeta,
      blobUrlToSession,
      sessions,
      directVideoToSession,
      videoToActiveSession,
      createTrack,
      createMseSession,
      createDirectSession,
      getSessionTotalBytes,
      releaseSessionBuffers,
      markDrmProtected,
      appendChunkToTrack,
      updateVideoProgress,
      maybeAutoSave,
      exporter,
      scheduleStateBroadcast,
    } = ctx;

    const boundVideos = new WeakSet();

    function attachVideoElement(session, videoEl) {
      if (!videoEl || session.videoEl === videoEl) return;

      const prev = videoToActiveSession.get(videoEl);
      if (
        prev &&
        prev !== session &&
        !prev.saved &&
        !prev.downloading &&
        prev.bufferedRatio < 0.05 &&
        getSessionTotalBytes(prev) < 512 * 1024
      ) {
        releaseSessionBuffers(prev);
        sessions.delete(prev.id);
        if (prev.blobUrl) blobUrlToSession.delete(prev.blobUrl);
      }
      videoToActiveSession.set(videoEl, session);
      session.videoEl = videoEl;

      if (videoEl.mediaKeys) {
        markDrmProtected(session, 'mediaKeys');
        return;
      }

      const onEncrypted = () => markDrmProtected(session, 'encrypted-event');
      const onProgress = () => updateVideoProgress(session);
      const onEnded = () => {
        session.ended = true;
        session.bufferedRatio = 1;
        updateVideoProgress(session);
        scheduleStateBroadcast();
      };

      videoEl.addEventListener('encrypted', onEncrypted);
      videoEl.addEventListener('progress', onProgress);
      videoEl.addEventListener('timeupdate', onProgress);
      videoEl.addEventListener('loadedmetadata', onProgress);
      videoEl.addEventListener('ended', onEnded);
    }

    function inspectVideoElement(videoEl) {
      if (!videoEl || videoEl.tagName !== 'VIDEO') return;

      if (!boundVideos.has(videoEl)) {
        boundVideos.add(videoEl);
        videoEl.addEventListener('encrypted', () => {
          const s =
            blobUrlToSession.get(videoEl.src) ||
            blobUrlToSession.get(videoEl.currentSrc) ||
            directVideoToSession.get(videoEl);
          if (s) markDrmProtected(s, 'encrypted-event');
        });
        videoEl.addEventListener('loadedmetadata', () => inspectVideoElement(videoEl));
        videoEl.addEventListener('play', () => inspectVideoElement(videoEl));
      }

      const src = videoEl.currentSrc || videoEl.src;
      if (!src) return;

      if (src.startsWith('blob:')) {
        const mseSession = blobUrlToSession.get(src);
        if (mseSession) {
          attachVideoElement(mseSession, videoEl);
          updateVideoProgress(mseSession);
        }
        return;
      }

      if (/^https?:\/\//i.test(src)) {
        let directSession = directVideoToSession.get(videoEl);
        if (!directSession || directSession.srcUrl !== src) {
          directSession = createDirectSession(videoEl, src);
          attachVideoElement(directSession, videoEl);
        }
        updateVideoProgress(directSession);
      }
    }

    // Hook 1: URL.createObjectURL
    const origCreateObjectURL = URL.createObjectURL;
    if (typeof origCreateObjectURL === 'function') {
      URL.createObjectURL = function hookedCreateObjectURL(obj) {
        const url = origCreateObjectURL.apply(this, arguments);
        try {
          if (
            (typeof MediaSource !== 'undefined' && obj instanceof MediaSource) ||
            (typeof ManagedMediaSource !== 'undefined' && obj instanceof ManagedMediaSource)
          ) {
            const session = msToSession.get(obj) || createMseSession(obj);
            session.blobUrl = url;
            blobUrlToSession.set(url, session);
          }
        } catch (_err) {
          // Ignore
        }
        return url;
      };
    }

    // Hook 2: SourceBuffer.prototype.appendBuffer
    if (
      typeof SourceBuffer !== 'undefined' &&
      SourceBuffer.prototype &&
      typeof SourceBuffer.prototype.appendBuffer === 'function'
    ) {
      const origProtoAppend = SourceBuffer.prototype.appendBuffer;
      SourceBuffer.prototype.appendBuffer = function hookedProtoAppendBuffer(data) {
        try {
          let meta = sbToMeta.get(this);
          if (!meta) {
            const latestMse = [...sessions.values()].reverse().find((s) => s.type === 'mse');
            const session = latestMse || createMseSession({});
            const track = createTrack('video/mp4', this);
            session.tracks.push(track);
            meta = { session, track };
            sbToMeta.set(this, meta);
          }
          appendChunkToTrack(meta.session, meta.track, data);
        } catch (err) {
          console.warn('[Video Browser] capture chunk error:', err);
        }
        return origProtoAppend.apply(this, arguments);
      };
    }

    // Hook 2b: MediaSource & ManagedMediaSource prototypes
    function hookMediaSourceClass(MSClass) {
      if (!MSClass || !MSClass.prototype) return;
      const origAddSourceBuffer = MSClass.prototype.addSourceBuffer;
      if (typeof origAddSourceBuffer === 'function') {
        MSClass.prototype.addSourceBuffer = function hookedAddSourceBuffer(mimeType) {
          const sb = origAddSourceBuffer.apply(this, arguments);
          try {
            const session = msToSession.get(this) || createMseSession(this);
            const track = createTrack(mimeType, sb);
            session.tracks.push(track);
            sbToMeta.set(sb, { session, track });

            if (typeof SourceBuffer === 'undefined' && sb && typeof sb.appendBuffer === 'function') {
              const origAppend = sb.appendBuffer;
              sb.appendBuffer = function hookedAppendBuffer(data) {
                try {
                  appendChunkToTrack(session, track, data);
                } catch (err) {
                  console.warn('[Video Browser] capture chunk error:', err);
                }
                return origAppend.apply(this, arguments);
              };
            }
          } catch (err) {
            console.warn('[Video Browser] addSourceBuffer hook error:', err);
          }
          return sb;
        };
      }

      const origEndOfStream = MSClass.prototype.endOfStream;
      if (typeof origEndOfStream === 'function') {
        MSClass.prototype.endOfStream = function hookedEndOfStream() {
          try {
            const session = msToSession.get(this);
            if (session) {
              session.endOfStreamCalled = true;
              updateVideoProgress(session);
              if (session.bufferedRatio >= 0.95) {
                if (session.queuedForSave && !session.savedComplete && !session.saving && !session.downloading) {
                  const fname = session.queuedFilename || undefined;
                  session.queuedForSave = false;
                  exporter.exportSession(session, {
                    trigger: 'queued-endOfStream',
                    customFilename: fname,
                    complete: true,
                  });
                } else {
                  maybeAutoSave(session, 'endOfStream');
                }
              }
              scheduleStateBroadcast();
            }
          } catch (_err) {
            // Ignore
          }
          return origEndOfStream.apply(this, arguments);
        };
      }
    }

    if (typeof MediaSource !== 'undefined') hookMediaSourceClass(MediaSource);
    if (typeof ManagedMediaSource !== 'undefined') hookMediaSourceClass(ManagedMediaSource);

    // Hook 3: HTMLMediaElement.prototype.setMediaKeys (DRM detection)
    if (
      typeof HTMLMediaElement !== 'undefined' &&
      HTMLMediaElement.prototype &&
      typeof HTMLMediaElement.prototype.setMediaKeys === 'function'
    ) {
      const origSetMediaKeys = HTMLMediaElement.prototype.setMediaKeys;
      HTMLMediaElement.prototype.setMediaKeys = function hookedSetMediaKeys(mediaKeys) {
        if (mediaKeys) {
          const s =
            blobUrlToSession.get(this.src) ||
            blobUrlToSession.get(this.currentSrc) ||
            directVideoToSession.get(this);
          if (s) markDrmProtected(s, 'setMediaKeys');
        }
        return origSetMediaKeys.apply(this, arguments);
      };
    }

    function scanVideos() {
      const videos = document.querySelectorAll('video');
      for (const v of videos) inspectVideoElement(v);
    }

    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => scanVideos());
      const startObserver = () => {
        if (document.documentElement) {
          observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['src'],
          });
          scanVideos();
        }
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserver, { once: true });
      } else {
        startObserver();
      }
    }

    return { attachVideoElement, inspectVideoElement, scanVideos };
  }

  const api = { installDomHooks };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_DOM_HOOKS__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
