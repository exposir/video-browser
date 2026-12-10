/**
 * [INPUT]: 依赖 window.__VB_FMP4__、__VB_WEBM__、__VB_TRACK__、__VB_RANGE__、__VB_RANGE_HOOK__ 与 __VB_EXPORTER__
 * [OUTPUT]: 在 MAIN 世界注入 MediaSource/SourceBuffer/URL/EME 钩子，管理媒体会话状态并通过 window.postMessage 与 bridge.js 双向通信
 * [POS]: src/injected 的薄入口编排器；汇总轨道缓冲、区间拦截、导出编排与 DRM 熔断，所有重逻辑下沉至同级专职模块
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
(function initVideoBrowserHook() {
  'use strict';

  if (window.__VIDEO_BROWSER_HOOKED__) return;
  window.__VIDEO_BROWSER_HOOKED__ = true;

  const FMP4 = window.__VB_FMP4__;
  const WEBM = window.__VB_WEBM__;
  const TRACK = window.__VB_TRACK__;
  const RANGE = window.__VB_RANGE__;
  const RANGE_HOOK = window.__VB_RANGE_HOOK__;
  const EXPORTER = window.__VB_EXPORTER__;
  const MSG_FROM_MAIN = 'video-browser-main';
  const MSG_FROM_BRIDGE = 'video-browser-bridge';

  const settings = {
    autoSave: false,
    autoMuxFmp4: true,
    minSizeBytes: 32 * 1024,
    maxMemoryMB: 0,
  };

  let sessionSeq = 0;
  let offlineWorkerFilename = null;
  const msToSession = new WeakMap();
  const sbToMeta = new WeakMap();
  const blobUrlToSession = new Map();
  const sessions = new Map();
  const directVideoToSession = new WeakMap();
  const videoToActiveSession = new WeakMap();
  const boundVideos = new WeakSet();

  const origFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;

  function nowMs() {
    return Date.now();
  }

  function getMaxMemoryBytes() {
    if (settings.maxMemoryMB === 0 || settings.maxMemoryMB == null) return Infinity;
    const mb = Number(settings.maxMemoryMB);
    if (!Number.isFinite(mb) || mb <= 0) return Infinity;
    return Math.max(64, mb) * 1024 * 1024;
  }

  function sanitizeFilename(name) {
    const cleaned = (name || 'video')
      .replace(/[\\/:*?"<>|\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
    return cleaned || 'video';
  }

  function getPageTitle() {
    return sanitizeFilename(document.title || location.hostname || 'video');
  }

  function getExtensionFromMime(mimeType, fallbackKind) {
    const m = (mimeType || '').toLowerCase();
    if (m.includes('mp4')) return fallbackKind === 'audio' ? 'm4a' : 'mp4';
    if (m.includes('webm')) return 'webm';
    if (m.includes('ogg')) return 'ogg';
    if (m.includes('mp2t') || m.includes('mpeg')) return 'ts';
    return fallbackKind === 'audio' ? 'm4a' : 'mp4';
  }

  function isSessionReady(session) {
    return Boolean(session.type === 'direct' || session.ended || session.bufferedRatio >= 0.985);
  }

  const classifyTrackKind = TRACK.classifyTrackKind;
  const createTrack = (mimeType, sb) => TRACK.createTrack(mimeType, sb, { FMP4, WEBM });
  const getBestRepresentation = TRACK.getBestRepresentation;
  const getTrackTotalBytes = TRACK.getTrackTotalBytes;
  const getTrackChunkCount = TRACK.getTrackChunkCount;

  function getSessionTotalBytes(session) {
    let total = 0;
    for (const t of session.tracks) total += getTrackTotalBytes(t);
    return total;
  }

  let broadcastTimer = null;
  function scheduleStateBroadcast() {
    if (broadcastTimer) return;
    broadcastTimer = setTimeout(() => {
      broadcastTimer = null;
      broadcastState();
    }, 250);
  }

  const rangeInterceptor = RANGE_HOOK && RANGE_HOOK.createRangeInterceptor
    ? RANGE_HOOK.createRangeInterceptor({
        RANGE,
        FMP4,
        origFetch,
        nowMs,
        classifyTrackKind,
        hasDrmSessionForPage: (pageUrl) => {
          for (const s of sessions.values()) {
            if (s.drmProtected && s.pageUrl === pageUrl) return true;
          }
          return false;
        },
        canAllocateBytes: (delta) => {
          if (getAllSessionsTotalBytes() + delta <= getMaxMemoryBytes()) return true;
          enforceMemoryBudget(null);
          return getAllSessionsTotalBytes() + delta <= getMaxMemoryBytes();
        },
        scheduleStateBroadcast,
      })
    : {
        installHooks: () => {},
        getMatchedRangeStreams: () => ({ video: null, audio: null }),
        canSessionFastDownload: (s) => Boolean(s && !s.drmProtected && s.type === 'direct'),
        getSessionCacheHits: () => 0,
        getTotalBytes: () => 0,
        evictUntilUnderLimit: () => true,
        wipeForPageUrl: () => {},
        clearAll: () => {},
      };

  rangeInterceptor.installHooks();

  const exporter = EXPORTER.createSessionExporter({
    FMP4,
    RANGE,
    MSG_FROM_MAIN,
    origFetch,
    settings,
    nowMs,
    sanitizeFilename,
    getPageTitle,
    getExtensionFromMime,
    isSessionReady,
    getBestRepresentation,
    getTrackTotalBytes,
    getMatchedRangeStreams: (s) => rangeInterceptor.getMatchedRangeStreams(s),
    broadcastState,
    scheduleStateBroadcast,
  });

  function getAllSessionsTotalBytes() {
    let total = rangeInterceptor.getTotalBytes();
    for (const s of sessions.values()) total += getSessionTotalBytes(s);
    return total;
  }

  function getSessionKnownTotalBytes(session) {
    const mseBytes = getSessionTotalBytes(session);
    const matched = rangeInterceptor.getMatchedRangeStreams(session);
    const rangeTotal =
      (matched.video ? matched.video.totalLength : 0) +
      (matched.audio ? matched.audio.totalLength : 0);
    return Math.max(mseBytes, rangeTotal);
  }

  function releaseSessionBuffers(session) {
    if (session.abortController) {
      try {
        session.abortController.abort();
      } catch (_err) {
        // Ignore
      }
      session.abortController = null;
    }
    session.downloading = false;
    for (const t of session.tracks) TRACK.resetTrack(t);
  }

  function enforceMemoryBudget(activeSession) {
    const limit = getMaxMemoryBytes();
    if (getAllSessionsTotalBytes() <= limit) return true;

    const candidates = [...sessions.values()]
      .filter((s) => s !== activeSession && !s.downloading && getSessionTotalBytes(s) > 0)
      .sort((a, b) => a.updatedAt - b.updatedAt);

    for (const victim of candidates) {
      releaseSessionBuffers(victim);
      sessions.delete(victim.id);
      if (victim.blobUrl) blobUrlToSession.delete(victim.blobUrl);
      if (getAllSessionsTotalBytes() <= limit) return true;
    }

    if (rangeInterceptor.evictUntilUnderLimit(() => getAllSessionsTotalBytes() <= limit)) {
      return true;
    }

    if (getAllSessionsTotalBytes() > limit && activeSession) {
      activeSession.memoryCapped = true;
      return false;
    }
    return true;
  }

  function createSessionBase(id, type, extra) {
    const session = {
      id,
      type,
      videoEl: null,
      title: getPageTitle(),
      pageUrl: location.href,
      createdAt: nowMs(),
      updatedAt: nowMs(),
      tracks: [],
      drmProtected: false,
      memoryCapped: false,
      ended: false,
      endOfStreamCalled: false,
      duration: 0,
      bufferedRatio: 0,
      queuedForSave: Boolean(settings.autoSave || offlineWorkerFilename),
      queuedFilename: offlineWorkerFilename || null,
      autoSaveOptOut: false,
      downloading: false,
      downloadRatio: 0,
      downloadSpeedBps: 0,
      abortController: null,
      saved: false,
      savedComplete: false,
      saving: false,
      savedFiles: [],
      lastError: null,
      ...extra,
    };
    sessions.set(id, session);
    scheduleStateBroadcast();
    return session;
  }

  function createMseSession(mediaSource) {
    const id = `mse_${nowMs()}_${++sessionSeq}`;
    const session = createSessionBase(id, 'mse', { mediaSource, blobUrl: null });
    msToSession.set(mediaSource, session);
    return session;
  }

  function createDirectSession(videoEl, srcUrl) {
    const id = `direct_${nowMs()}_${++sessionSeq}`;
    const session = createSessionBase(id, 'direct', {
      srcUrl,
      duration: Number.isFinite(videoEl.duration) ? videoEl.duration : 0,
    });
    directVideoToSession.set(videoEl, session);
    return session;
  }

  function markDrmProtected(session, reason) {
    if (!session || session.drmProtected) return;
    session.drmProtected = true;
    session.drmReason = reason || 'EME/DRM';
    session.queuedForSave = false;
    releaseSessionBuffers(session);
    rangeInterceptor.wipeForPageUrl(session.pageUrl);
    session.updatedAt = nowMs();
    broadcastState();
  }

  function toUint8Array(data) {
    if (data instanceof Uint8Array) return data.slice();
    if (data instanceof ArrayBuffer) return new Uint8Array(data.slice(0));
    if (ArrayBuffer.isView(data)) {
      return new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
    }
    return null;
  }

  function appendChunkToTrack(session, track, rawData) {
    if (session.drmProtected || session.memoryCapped) return;
    const bytes = toUint8Array(rawData);
    if (!bytes || bytes.length === 0) return;

    if (!enforceMemoryBudget(session)) {
      scheduleStateBroadcast();
      return;
    }

    session.updatedAt = nowMs();
    const isActiveOnVideo = !session.videoEl || videoToActiveSession.get(session.videoEl) === session;
    if (isActiveOnVideo && !session.saved) {
      const liveTitle = getPageTitle();
      if (liveTitle && liveTitle !== location.hostname) {
        session.title = liveTitle;
      }
    }

    TRACK.pushTrackBytes(track, bytes, { FMP4 });

    enforceMemoryBudget(session);
    updateVideoProgress(session);
    scheduleStateBroadcast();
  }

  function computeBufferedCoverage(videoEl) {
    if (!videoEl || !Number.isFinite(videoEl.duration) || videoEl.duration <= 0) {
      return { duration: 0, ratio: 0, coversFull: false };
    }
    const duration = videoEl.duration;
    const ranges = videoEl.buffered;
    if (!ranges || ranges.length === 0) {
      return { duration, ratio: 0, coversFull: false };
    }
    let covered = 0;
    let maxEnd = 0;
    let minStart = Infinity;
    for (let i = 0; i < ranges.length; i++) {
      const s = ranges.start(i);
      const e = ranges.end(i);
      covered += Math.max(0, e - s);
      if (s < minStart) minStart = s;
      if (e > maxEnd) maxEnd = e;
    }
    const ratio = Math.min(1, covered / duration);
    const coversFull = ratio >= 0.985 && minStart <= 1.5 && maxEnd >= duration - 1.5;
    return { duration, ratio, coversFull };
  }

  function maybeAutoSave(session, trigger) {
    if (!settings.autoSave || session.autoSaveOptOut || session.drmProtected || session.savedComplete || session.saving || session.downloading) {
      return;
    }
    if (session.type === 'mse') {
      const totalBytes = getSessionTotalBytes(session);
      if (totalBytes < settings.minSizeBytes) return;
      const hasVideo = session.tracks.some((t) => t.kind === 'video' && getTrackTotalBytes(t) > 0);
      if (!hasVideo) return;
    }
    exporter.exportSession(session, { trigger, complete: true });
  }

  function updateVideoProgress(session) {
    if (!session || session.drmProtected) return;

    if (!session.videoEl && session.blobUrl) {
      const videos = document.querySelectorAll('video');
      for (const v of videos) {
        if (v.src === session.blobUrl || v.currentSrc === session.blobUrl) {
          attachVideoElement(session, v);
          break;
        }
      }
    }

    if (session.videoEl) {
      if (session.videoEl.mediaKeys) {
        markDrmProtected(session, 'mediaKeys');
        return;
      }
      const cov = computeBufferedCoverage(session.videoEl);
      if (cov.duration > 0) {
        session.duration = cov.duration;
        session.bufferedRatio = Math.max(session.bufferedRatio, cov.ratio);
      }
      const readyNow = session.ended || cov.coversFull;
      if (readyNow && !session.savedComplete && !session.saving && !session.downloading) {
        if (session.queuedForSave) {
          const fname = session.queuedFilename || undefined;
          session.queuedForSave = false;
          exporter.exportSession(session, {
            trigger: 'queued-ready',
            customFilename: fname,
            complete: true,
          });
        } else if (settings.autoSave) {
          maybeAutoSave(session, session.ended ? 'ended' : 'buffered');
        }
      }
    }
  }

  function attachVideoElement(session, videoEl) {
    if (!videoEl || session.videoEl === videoEl) return;

    const prev = videoToActiveSession.get(videoEl);
    if (prev && prev !== session && !prev.saved && !prev.downloading && prev.bufferedRatio < 0.05 && getSessionTotalBytes(prev) < 512 * 1024) {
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

  // --- Hook 1: URL.createObjectURL ---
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

  // --- Hook 2: SourceBuffer.prototype.appendBuffer ---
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

  // --- Hook 2b: MediaSource & ManagedMediaSource prototypes ---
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
                exporter.exportSession(session, { trigger: 'queued-endOfStream', customFilename: fname, complete: true });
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

  // --- Hook 3: HTMLMediaElement.prototype.setMediaKeys (DRM detection) ---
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

  function serializeSessions() {
    const list = [];
    for (const s of sessions.values()) {
      const totalBytes = getSessionTotalBytes(s);
      if (s.type === 'mse' && totalBytes === 0 && !s.drmProtected) continue;
      list.push({
        id: s.id,
        type: s.type,
        title: s.title,
        pageUrl: s.pageUrl,
        totalBytes,
        knownTotalBytes: getSessionKnownTotalBytes(s),
        duration: s.duration,
        bufferedRatio: s.bufferedRatio,
        ended: s.ended,
        endOfStreamCalled: s.endOfStreamCalled,
        drmProtected: s.drmProtected,
        memoryCapped: s.memoryCapped,
        canFastDownload: rangeInterceptor.canSessionFastDownload(s),
        downloading: s.downloading,
        downloadRatio: s.downloadRatio,
        downloadSpeedBps: s.downloadSpeedBps,
        cacheHits: rangeInterceptor.getSessionCacheHits(s),
        queuedForSave: s.queuedForSave,
        saved: s.saved,
        savedComplete: s.savedComplete,
        saving: s.saving,
        savedFiles: s.savedFiles,
        lastError: s.lastError,
        tracks: s.tracks.map((t) => ({
          kind: t.kind,
          mimeType: t.mimeType,
          isFmp4: t.isFmp4,
          representations: t.representations.length,
          totalBytes: getTrackTotalBytes(t),
          chunkCount: getTrackChunkCount(t),
        })),
        updatedAt: s.updatedAt,
      });
    }
    list.sort((a, b) => b.updatedAt - a.updatedAt);
    return list;
  }

  function broadcastState() {
    window.postMessage(
      {
        source: MSG_FROM_MAIN,
        type: 'SESSIONS_UPDATE',
        payload: { sessions: serializeSessions() },
      },
      '*'
    );
  }

  function startOfflineWorker(customFilename) {
    offlineWorkerFilename = sanitizeFilename(customFilename || getPageTitle());
    for (const s of sessions.values()) {
      if (!s.drmProtected && !s.savedComplete) {
        s.queuedForSave = true;
        s.autoSaveOptOut = false;
        s.queuedFilename = offlineWorkerFilename;
      }
    }
    const kickVideos = () => {
      const videos = document.querySelectorAll('video');
      for (const v of videos) {
        try {
          v.muted = true;
          if (v.playbackRate < 2) v.playbackRate = 2;
          if (v.paused && !v.ended) {
            const p = v.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          }
        } catch (_e) {
          // Ignore autoplay restrictions
        }
      }
    };
    kickVideos();
    setTimeout(kickVideos, 1500);
    setTimeout(kickVideos, 4000);
    broadcastState();
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_BRIDGE) return;

    const { type, payload } = event.data;
    if (type === 'SETTINGS_UPDATE' && payload) {
      if (typeof payload.autoSave === 'boolean') {
        settings.autoSave = payload.autoSave;
        for (const s of sessions.values()) {
          if (!s.drmProtected && !s.savedComplete && !s.downloading) {
            if (settings.autoSave && !s.autoSaveOptOut) s.queuedForSave = true;
            if (!settings.autoSave && s.queuedForSave && !s.queuedFilename) s.queuedForSave = false;
          }
        }
        scheduleStateBroadcast();
      }
      if (typeof payload.autoMuxFmp4 === 'boolean') settings.autoMuxFmp4 = payload.autoMuxFmp4;
      if (typeof payload.minSizeBytes === 'number') settings.minSizeBytes = payload.minSizeBytes;
      if (typeof payload.maxMemoryMB === 'number') settings.maxMemoryMB = payload.maxMemoryMB;
    } else if (type === 'REQUEST_STATE') {
      scanVideos();
      broadcastState();
    } else if (type === 'OFFLINE_SAVE' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s && !s.drmProtected) {
        exporter.offlineSaveSession(s, { customFilename: payload.customFilename || undefined });
      }
    } else if (type === 'START_OFFLINE_WORKER') {
      startOfflineWorker(payload && payload.customFilename);
    } else if (type === 'FAST_DOWNLOAD' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s && !s.drmProtected) {
        exporter.fastDownloadSession(s, { customFilename: payload.customFilename || undefined });
      }
    } else if (type === 'CANCEL_DOWNLOAD' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s && s.abortController) {
        try {
          s.abortController.abort();
        } catch (_e) {
          // Ignore
        }
      }
    } else if (type === 'QUEUE_SAVE' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s && !s.drmProtected) {
        if (isSessionReady(s)) {
          exporter.exportSession(s, {
            trigger: 'manual-complete',
            customFilename: payload.customFilename || undefined,
            complete: true,
          });
        } else {
          s.queuedForSave = true;
          s.autoSaveOptOut = false;
          s.queuedFilename = payload.customFilename || null;
          broadcastState();
        }
      }
    } else if (type === 'CANCEL_QUEUE' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s) {
        s.queuedForSave = false;
        s.autoSaveOptOut = true;
        s.queuedFilename = null;
        broadcastState();
      }
    } else if (type === 'SAVE_SESSION' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s) {
        if (!payload.partial && !isSessionReady(s) && rangeInterceptor.canSessionFastDownload(s)) {
          exporter.fastDownloadSession(s, { customFilename: payload.customFilename || undefined });
        } else {
          exporter.exportSession(s, {
            trigger: payload.partial ? 'manual-partial' : 'manual',
            customFilename: payload.customFilename || undefined,
            complete: !payload.partial && isSessionReady(s),
          });
        }
      }
    } else if (type === 'DOWNLOAD_RESULT' && payload) {
      exporter.resolveDownloadResult(payload);
    } else if (type === 'CLEAR_SESSIONS') {
      for (const s of sessions.values()) releaseSessionBuffers(s);
      sessions.clear();
      blobUrlToSession.clear();
      rangeInterceptor.clearAll();
      broadcastState();
    }
  });
})();
