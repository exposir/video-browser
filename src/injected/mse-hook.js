/**
 * [INPUT]: 依赖 window.__VB_FMP4__、__VB_WEBM__、__VB_TRACK__、__VB_RANGE__、__VB_RANGE_HOOK__、__VB_EXPORTER__ 与 __VB_DOM_HOOKS__
 * [OUTPUT]: 在 MAIN 世界协调媒体会话生命周期、内存配额、DRM 熔断与 bridge.js 双向消息路由
 * [POS]: src/injected 的极薄编排入口；所有解析、拦截、导出与 DOM 挂钩均委托至同级专职模块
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
  const DOM_HOOKS = window.__VB_DOM_HOOKS__;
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

  const origFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  const nowMs = () => Date.now();
  const classifyTrackKind = TRACK.classifyTrackKind;
  const createTrack = (mimeType, sb) => TRACK.createTrack(mimeType, sb, { FMP4, WEBM });
  const getBestRepresentation = TRACK.getBestRepresentation;
  const getTrackTotalBytes = TRACK.getTrackTotalBytes;
  const getTrackChunkCount = TRACK.getTrackChunkCount;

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
      if (liveTitle && liveTitle !== location.hostname) session.title = liveTitle;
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
    if (!ranges || ranges.length === 0) return { duration, ratio: 0, coversFull: false };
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
      if (getSessionTotalBytes(session) < settings.minSizeBytes) return;
      const hasVideo = session.tracks.some((t) => t.kind === 'video' && getTrackTotalBytes(t) > 0);
      if (!hasVideo) return;
    }
    exporter.exportSession(session, { trigger, complete: true });
  }

  let domHooks = null;

  function updateVideoProgress(session) {
    if (!session || session.drmProtected) return;
    if (!session.videoEl && session.blobUrl && domHooks) {
      for (const v of document.querySelectorAll('video')) {
        if (v.src === session.blobUrl || v.currentSrc === session.blobUrl) {
          domHooks.attachVideoElement(session, v);
          break;
        }
      }
    }
    if (!session.videoEl) return;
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
        exporter.exportSession(session, { trigger: 'queued-ready', customFilename: fname, complete: true });
      } else if (settings.autoSave) {
        maybeAutoSave(session, session.ended ? 'ended' : 'buffered');
      }
    }
  }

  domHooks = DOM_HOOKS.installDomHooks({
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
  });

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
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function broadcastState() {
    window.postMessage(
      { source: MSG_FROM_MAIN, type: 'SESSIONS_UPDATE', payload: { sessions: serializeSessions() } },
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
      for (const v of document.querySelectorAll('video')) {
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
    if (event.source !== window || !event.data || event.data.source !== MSG_FROM_BRIDGE) return;
    const { type, payload } = event.data;
    const s = payload && payload.sessionId ? sessions.get(payload.sessionId) : null;

    if (type === 'SETTINGS_UPDATE' && payload) {
      if (typeof payload.autoSave === 'boolean') {
        settings.autoSave = payload.autoSave;
        for (const sess of sessions.values()) {
          if (!sess.drmProtected && !sess.savedComplete && !sess.downloading) {
            if (settings.autoSave && !sess.autoSaveOptOut) sess.queuedForSave = true;
            if (!settings.autoSave && sess.queuedForSave && !sess.queuedFilename) sess.queuedForSave = false;
          }
        }
        scheduleStateBroadcast();
      }
      if (typeof payload.autoMuxFmp4 === 'boolean') settings.autoMuxFmp4 = payload.autoMuxFmp4;
      if (typeof payload.minSizeBytes === 'number') settings.minSizeBytes = payload.minSizeBytes;
      if (typeof payload.maxMemoryMB === 'number') settings.maxMemoryMB = payload.maxMemoryMB;
    } else if (type === 'REQUEST_STATE') {
      domHooks.scanVideos();
      broadcastState();
    } else if (type === 'OFFLINE_SAVE' && s && !s.drmProtected) {
      exporter.offlineSaveSession(s, { customFilename: payload.customFilename || undefined });
    } else if (type === 'START_OFFLINE_WORKER') {
      startOfflineWorker(payload && payload.customFilename);
    } else if (type === 'FAST_DOWNLOAD' && s && !s.drmProtected) {
      exporter.fastDownloadSession(s, { customFilename: payload.customFilename || undefined });
    } else if (type === 'CANCEL_DOWNLOAD' && s && s.abortController) {
      try { s.abortController.abort(); } catch (_e) {}
    } else if (type === 'QUEUE_SAVE' && s && !s.drmProtected) {
      if (isSessionReady(s)) {
        exporter.exportSession(s, { trigger: 'manual-complete', customFilename: payload.customFilename || undefined, complete: true });
      } else {
        s.queuedForSave = true;
        s.autoSaveOptOut = false;
        s.queuedFilename = payload.customFilename || null;
        broadcastState();
      }
    } else if (type === 'CANCEL_QUEUE' && s) {
      s.queuedForSave = false;
      s.autoSaveOptOut = true;
      s.queuedFilename = null;
      broadcastState();
    } else if (type === 'SAVE_SESSION' && s) {
      if (!payload.partial && !isSessionReady(s) && rangeInterceptor.canSessionFastDownload(s)) {
        exporter.fastDownloadSession(s, { customFilename: payload.customFilename || undefined });
      } else {
        exporter.exportSession(s, {
          trigger: payload.partial ? 'manual-partial' : 'manual',
          customFilename: payload.customFilename || undefined,
          complete: !payload.partial && isSessionReady(s),
        });
      }
    } else if (type === 'DOWNLOAD_RESULT' && payload) {
      exporter.resolveDownloadResult(payload);
    } else if (type === 'CLEAR_SESSIONS') {
      for (const sess of sessions.values()) releaseSessionBuffers(sess);
      sessions.clear();
      blobUrlToSession.clear();
      rangeInterceptor.clearAll();
      broadcastState();
    }
  });
})();
