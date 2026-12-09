/**
 * Video Browser — MAIN world hook (runs at document_start).
 *
 * Captures unencrypted HTML5/MSE media streams directly from the browser's
 * playback pipeline (single source, zero duplicate network requests).
 *
 * Explicit boundary:
 * - Never circumvents DRM (EME / Widevine / PlayReady / FairPlay).
 * - Automatically detects `encrypted` events or `mediaKeys` and excludes
 *   DRM-protected streams from capture.
 */
(function initVideoBrowserHook() {
  'use strict';

  if (window.__VIDEO_BROWSER_HOOKED__) return;
  window.__VIDEO_BROWSER_HOOKED__ = true;

  const FMP4 = window.__VB_FMP4__;
  const MSG_FROM_MAIN = 'video-browser-main';
  const MSG_FROM_BRIDGE = 'video-browser-bridge';

  const settings = {
    autoSave: true,
    autoMuxFmp4: true,
    minSizeBytes: 512 * 1024, // 512 KB minimum to ignore tiny ads/thumbnails/beeps
  };

  let sessionSeq = 0;
  // Map<MediaSource, Session>
  const msToSession = new WeakMap();
  // Map<blobUrl, Session>
  const blobUrlToSession = new Map();
  // Map<sessionId, Session>
  const sessions = new Map();
  // WeakMap<HTMLMediaElement, Session> for direct (non-MSE) <video src="...">
  const directVideoToSession = new WeakMap();
  // WeakSet<HTMLMediaElement> already bound with listeners
  const boundVideos = new WeakSet();

  function nowMs() {
    return Date.now();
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

  function classifyTrackKind(mimeType) {
    const m = (mimeType || '').toLowerCase();
    if (m.startsWith('audio/')) return 'audio';
    if (m.startsWith('video/')) return 'video';
    return 'unknown';
  }

  function createTrack(mimeType, sourceBuffer) {
    return {
      mimeType: mimeType || 'video/mp4',
      kind: classifyTrackKind(mimeType),
      sourceBuffer,
      isFmp4: (mimeType || '').toLowerCase().includes('mp4'),
      initBytes: null,
      timescale: 1,
      // For fMP4 deduplication by decodeTime
      fragmentMap: new Map(),
      // Ordered list of { decodeTime, bytes }
      fragments: [],
      // Raw fallback chunks for WebM or non-fMP4 containers
      rawChunks: [],
      totalBytes: 0,
      chunkCount: 0,
    };
  }

  function createMseSession(mediaSource) {
    const id = `mse_${nowMs()}_${++sessionSeq}`;
    const session = {
      id,
      type: 'mse',
      mediaSource,
      blobUrl: null,
      videoEl: null,
      title: getPageTitle(),
      pageUrl: location.href,
      createdAt: nowMs(),
      updatedAt: nowMs(),
      tracks: [],
      drmProtected: false,
      ended: false,
      endOfStreamCalled: false,
      duration: 0,
      bufferedRatio: 0,
      saved: false,
      saving: false,
      savedFiles: [],
    };
    msToSession.set(mediaSource, session);
    sessions.set(id, session);
    scheduleStateBroadcast();
    return session;
  }

  function createDirectSession(videoEl, srcUrl) {
    const id = `direct_${nowMs()}_${++sessionSeq}`;
    const session = {
      id,
      type: 'direct',
      srcUrl,
      videoEl: null,
      title: getPageTitle(),
      pageUrl: location.href,
      createdAt: nowMs(),
      updatedAt: nowMs(),
      tracks: [],
      drmProtected: false,
      ended: false,
      endOfStreamCalled: false,
      duration: Number.isFinite(videoEl.duration) ? videoEl.duration : 0,
      bufferedRatio: 0,
      saved: false,
      saving: false,
      savedFiles: [],
    };
    directVideoToSession.set(videoEl, session);
    sessions.set(id, session);
    scheduleStateBroadcast();
    return session;
  }

  function getSessionTotalBytes(session) {
    let total = 0;
    for (const t of session.tracks) total += t.totalBytes;
    return total;
  }

  function markDrmProtected(session, reason) {
    if (!session || session.drmProtected) return;
    session.drmProtected = true;
    session.drmReason = reason || 'EME/DRM';
    // Immediately release any buffered bytes for DRM streams
    for (const t of session.tracks) {
      t.initBytes = null;
      t.fragmentMap.clear();
      t.fragments = [];
      t.rawChunks = [];
      t.totalBytes = 0;
    }
    session.updatedAt = nowMs();
    scheduleStateBroadcast();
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
    if (session.drmProtected) return;
    const bytes = toUint8Array(rawData);
    if (!bytes || bytes.length === 0) return;

    session.updatedAt = nowMs();
    if (!session.title || session.title === location.hostname) {
      session.title = getPageTitle();
    }

    if (track.isFmp4 && FMP4 && FMP4.isIsoBmff(bytes)) {
      const inspected = FMP4.inspectChunk(bytes);
      if (inspected.initBytes) {
        // Keep latest init segment (or update timescale)
        if (!track.initBytes) {
          track.totalBytes += inspected.initBytes.length;
        } else {
          track.totalBytes += inspected.initBytes.length - track.initBytes.length;
        }
        track.initBytes = inspected.initBytes;
        if (inspected.timescale) {
          track.timescale = inspected.timescale;
        }
      }
      for (const frag of inspected.fragments) {
        if (frag.decodeTime != null) {
          const existing = track.fragmentMap.get(frag.decodeTime);
          if (existing) {
            // Skip duplicate fragment from seek / re-buffer
            continue;
          }
          track.fragmentMap.set(frag.decodeTime, frag);
          track.fragments.push(frag);
          track.totalBytes += frag.bytes.length;
          track.chunkCount += 1;
        } else {
          track.fragments.push(frag);
          track.totalBytes += frag.bytes.length;
          track.chunkCount += 1;
        }
      }
      // Fallback if box structure had no recognized init/moof
      if (!inspected.initBytes && inspected.fragments.length === 0) {
        track.rawChunks.push(bytes);
        track.totalBytes += bytes.length;
        track.chunkCount += 1;
      }
    } else {
      track.isFmp4 = false;
      track.rawChunks.push(bytes);
      track.totalBytes += bytes.length;
      track.chunkCount += 1;
    }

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
    const coversFull =
      ratio >= 0.985 && minStart <= 1.5 && maxEnd >= duration - 1.5;
    return { duration, ratio, coversFull };
  }

  function updateVideoProgress(session) {
    if (!session || session.drmProtected) return;

    // Try to locate matching <video> element if not linked yet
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
      if (settings.autoSave && !session.saved && !session.saving) {
        if (session.ended || cov.coversFull) {
          maybeAutoSave(session, session.ended ? 'ended' : 'buffered');
        }
      }
    }
  }

  function maybeAutoSave(session, trigger) {
    if (!settings.autoSave || session.drmProtected || session.saved || session.saving) {
      return;
    }
    if (session.type === 'mse') {
      const totalBytes = getSessionTotalBytes(session);
      if (totalBytes < settings.minSizeBytes) return;
      // Ensure we have at least one video track (avoid saving audio-only previews automatically)
      const hasVideo = session.tracks.some(
        (t) => t.kind === 'video' && t.totalBytes > 0
      );
      if (!hasVideo) return;
    }
    exportSession(session, { trigger });
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 30_000);
  }

  function buildTrackBlobParts(track) {
    if (track.isFmp4 && track.initBytes && track.fragments.length > 0) {
      const sorted = track.fragments.slice().sort((a, b) => {
        if (a.decodeTime == null || b.decodeTime == null) return 0;
        return a.decodeTime - b.decodeTime;
      });
      return [track.initBytes, ...sorted.map((f) => f.bytes)];
    }
    if (track.rawChunks.length > 0) {
      return track.rawChunks;
    }
    const parts = [];
    if (track.initBytes) parts.push(track.initBytes);
    for (const f of track.fragments) parts.push(f.bytes);
    return parts;
  }

  async function exportSession(session, opts = {}) {
    if (!session || session.drmProtected || session.saving) return;
    session.saving = true;
    scheduleStateBroadcast();

    const baseName = sanitizeFilename(session.title || getPageTitle());
    const savedFiles = [];

    try {
      if (session.type === 'direct') {
        // Direct progressive <video src="...">: try force-cache fetch first to reuse browser cache
        const ext = getExtensionFromMime('', 'video');
        const filename = `${baseName}.${ext}`;
        let downloadedViaBlob = false;
        try {
          const resp = await fetch(session.srcUrl, {
            cache: 'force-cache',
            credentials: 'include',
          });
          if (resp.ok) {
            const blob = await resp.blob();
            if (blob.size >= 1024) {
              const ct = resp.headers.get('content-type') || blob.type || 'video/mp4';
              const realExt = getExtensionFromMime(ct, 'video');
              const realName = `${baseName}.${realExt}`;
              triggerBlobDownload(blob, realName);
              savedFiles.push(realName);
              downloadedViaBlob = true;
            }
          }
        } catch (_err) {
          // CORS-restricted direct media: fall back to chrome.downloads in background
        }

        if (!downloadedViaBlob) {
          window.postMessage(
            {
              source: MSG_FROM_MAIN,
              type: 'DOWNLOAD_URL',
              payload: {
                url: session.srcUrl,
                filename,
                sessionId: session.id,
              },
            },
            '*'
          );
          savedFiles.push(filename);
        }
      } else {
        // MSE session
        const activeTracks = session.tracks.filter((t) => t.totalBytes > 0);
        const videoTracks = activeTracks.filter((t) => t.kind === 'video');
        const audioTracks = activeTracks.filter((t) => t.kind === 'audio');

        // Pick largest video & audio tracks (in case of multiple quality switches)
        videoTracks.sort((a, b) => b.totalBytes - a.totalBytes);
        audioTracks.sort((a, b) => b.totalBytes - a.totalBytes);

        const primaryVideo = videoTracks[0] || null;
        const primaryAudio = audioTracks[0] || null;

        let muxed = false;
        if (
          settings.autoMuxFmp4 &&
          FMP4 &&
          primaryVideo &&
          primaryAudio &&
          primaryVideo.isFmp4 &&
          primaryAudio.isFmp4 &&
          primaryVideo.initBytes &&
          primaryAudio.initBytes &&
          primaryVideo.fragments.length > 0 &&
          primaryAudio.fragments.length > 0
        ) {
          try {
            const muxedParts = FMP4.muxFmp4Tracks(primaryVideo, primaryAudio);
            const blob = new Blob(muxedParts, { type: 'video/mp4' });
            const filename = `${baseName}.mp4`;
            triggerBlobDownload(blob, filename);
            savedFiles.push(filename);
            muxed = true;
          } catch (muxErr) {
            console.warn('[Video Browser] fMP4 mux fallback to separate tracks:', muxErr);
          }
        }

        if (!muxed) {
          if (primaryVideo && primaryAudio) {
            const vExt = getExtensionFromMime(primaryVideo.mimeType, 'video');
            const aExt = getExtensionFromMime(primaryAudio.mimeType, 'audio');
            const vBlob = new Blob(buildTrackBlobParts(primaryVideo), {
              type: primaryVideo.mimeType.split(';')[0] || 'video/mp4',
            });
            const aBlob = new Blob(buildTrackBlobParts(primaryAudio), {
              type: primaryAudio.mimeType.split(';')[0] || 'audio/mp4',
            });
            const vName = `${baseName}_video.${vExt}`;
            const aName = `${baseName}_audio.${aExt}`;
            triggerBlobDownload(vBlob, vName);
            setTimeout(() => triggerBlobDownload(aBlob, aName), 400);
            savedFiles.push(vName, aName);
          } else {
            const single = primaryVideo || primaryAudio || activeTracks[0];
            if (single) {
              const ext = getExtensionFromMime(single.mimeType, single.kind);
              const blob = new Blob(buildTrackBlobParts(single), {
                type: single.mimeType.split(';')[0] || 'video/mp4',
              });
              const filename = `${baseName}.${ext}`;
              triggerBlobDownload(blob, filename);
              savedFiles.push(filename);
            }
          }
        }
      }

      session.saved = savedFiles.length > 0;
      session.savedFiles = savedFiles;
      session.savedTrigger = opts.trigger || 'manual';
      session.savedAt = nowMs();
    } finally {
      session.saving = false;
      scheduleStateBroadcast();
    }
  }

  function attachVideoElement(session, videoEl) {
    if (!videoEl || session.videoEl === videoEl) return;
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
      maybeAutoSave(session, 'ended');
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

  // --- Hook 1: URL.createObjectURL (map MediaSource -> blob URL) ---
  const origCreateObjectURL = URL.createObjectURL;
  if (typeof origCreateObjectURL === 'function') {
    URL.createObjectURL = function hookedCreateObjectURL(obj) {
      const url = origCreateObjectURL.apply(this, arguments);
      try {
        if (typeof MediaSource !== 'undefined' && obj instanceof MediaSource) {
          const session = msToSession.get(obj) || createMseSession(obj);
          session.blobUrl = url;
          blobUrlToSession.set(url, session);
        }
      } catch (_err) {
        // Ignore non-MediaSource objects
      }
      return url;
    };
  }

  // --- Hook 2: MediaSource.prototype.addSourceBuffer & endOfStream ---
  if (typeof MediaSource !== 'undefined' && MediaSource.prototype) {
    const origAddSourceBuffer = MediaSource.prototype.addSourceBuffer;
    MediaSource.prototype.addSourceBuffer = function hookedAddSourceBuffer(mimeType) {
      const sb = origAddSourceBuffer.apply(this, arguments);
      try {
        const session = msToSession.get(this) || createMseSession(this);
        const track = createTrack(mimeType, sb);
        session.tracks.push(track);

        const origAppend = sb.appendBuffer;
        sb.appendBuffer = function hookedAppendBuffer(data) {
          try {
            appendChunkToTrack(session, track, data);
          } catch (err) {
            console.warn('[Video Browser] capture chunk error:', err);
          }
          return origAppend.apply(this, arguments);
        };
      } catch (err) {
        console.warn('[Video Browser] addSourceBuffer hook error:', err);
      }
      return sb;
    };

    const origEndOfStream = MediaSource.prototype.endOfStream;
    MediaSource.prototype.endOfStream = function hookedEndOfStream() {
      try {
        const session = msToSession.get(this);
        if (session) {
          session.endOfStreamCalled = true;
          updateVideoProgress(session);
          if (session.bufferedRatio >= 0.95) {
            maybeAutoSave(session, 'endOfStream');
          }
          scheduleStateBroadcast();
        }
      } catch (_err) {
        // Ignore
      }
      return origEndOfStream.apply(this, arguments);
    };
  }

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

  // --- Observe <video> elements dynamically ---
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

  // --- Bridge state serialization ---
  let broadcastTimer = null;
  function scheduleStateBroadcast() {
    if (broadcastTimer) return;
    broadcastTimer = setTimeout(() => {
      broadcastTimer = null;
      broadcastState();
    }, 350);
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
        duration: s.duration,
        bufferedRatio: s.bufferedRatio,
        ended: s.ended,
        endOfStreamCalled: s.endOfStreamCalled,
        drmProtected: s.drmProtected,
        saved: s.saved,
        saving: s.saving,
        savedFiles: s.savedFiles,
        tracks: s.tracks.map((t) => ({
          kind: t.kind,
          mimeType: t.mimeType,
          isFmp4: t.isFmp4,
          totalBytes: t.totalBytes,
          chunkCount: t.chunkCount,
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
        payload: {
          sessions: serializeSessions(),
        },
      },
      '*'
    );
  }

  // --- Handle commands from ISOLATED bridge ---
  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_BRIDGE) return;

    const { type, payload } = event.data;
    if (type === 'SETTINGS_UPDATE' && payload) {
      if (typeof payload.autoSave === 'boolean') settings.autoSave = payload.autoSave;
      if (typeof payload.autoMuxFmp4 === 'boolean') settings.autoMuxFmp4 = payload.autoMuxFmp4;
      if (typeof payload.minSizeBytes === 'number') settings.minSizeBytes = payload.minSizeBytes;
    } else if (type === 'REQUEST_STATE') {
      scanVideos();
      broadcastState();
    } else if (type === 'SAVE_SESSION' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s) exportSession(s, { trigger: 'manual' });
    } else if (type === 'CLEAR_SESSIONS') {
      sessions.clear();
      blobUrlToSession.clear();
      broadcastState();
    }
  });
})();
