/**
 * Video Browser — Production MAIN world hook (runs at document_start).
 *
 * First-principles single-source capture:
 * - Hooks SourceBuffer.prototype.appendBuffer, MediaSource / ManagedMediaSource, URL.createObjectURL.
 * - Supports per-video "Queue Save" (arm while buffering -> auto-save the complete video once
 *   buffered/ended) as well as explicit partial-clip export or immediate complete save.
 * - Uses chrome.downloads.download via bridge/service-worker (confirmed downloadId, never blocked
 *   by Chrome's automatic-downloads popup) with <a download> fallback when bridge is absent.
 * - ABR representation isolation, streamed sub-box fallback, memory cap guard, and strict DRM skip.
 */
(function initVideoBrowserHook() {
  'use strict';

  if (window.__VIDEO_BROWSER_HOOKED__) return;
  window.__VIDEO_BROWSER_HOOKED__ = true;

  const FMP4 = window.__VB_FMP4__;
  const MSG_FROM_MAIN = 'video-browser-main';
  const MSG_FROM_BRIDGE = 'video-browser-bridge';

  const settings = {
    autoSave: false,
    autoMuxFmp4: true,
    minSizeBytes: 32 * 1024,
    maxMemoryMB: 512,
  };

  let sessionSeq = 0;
  let downloadReqSeq = 0;
  const msToSession = new WeakMap();
  const sbToMeta = new WeakMap();
  const blobUrlToSession = new Map();
  const sessions = new Map();
  const directVideoToSession = new WeakMap();
  const videoToActiveSession = new WeakMap();
  const boundVideos = new WeakSet();
  const pendingDownloads = new Map();

  function nowMs() {
    return Date.now();
  }

  function getMaxMemoryBytes() {
    const mb = Number(settings.maxMemoryMB) || 512;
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

  function classifyTrackKind(mimeType) {
    const m = (mimeType || '').toLowerCase();
    if (m.startsWith('audio/')) return 'audio';
    if (m.startsWith('video/')) return 'video';
    return 'unknown';
  }

  function isSessionReady(session) {
    return Boolean(session.ended || session.bufferedRatio >= 0.985);
  }

  function createRepresentation(initBytes, timescale) {
    return {
      initBytes: initBytes || null,
      timescale: timescale || 1,
      fragmentMap: new Map(),
      fragments: [],
      totalBytes: initBytes ? initBytes.length : 0,
      chunkCount: 0,
    };
  }

  function createTrack(mimeType, sourceBuffer) {
    return {
      mimeType: mimeType || 'video/mp4',
      kind: classifyTrackKind(mimeType),
      sourceBuffer,
      isFmp4: (mimeType || '').toLowerCase().includes('mp4'),
      representations: [],
      activeRep: null,
      rawChunks: [],
      rawBytes: 0,
      rawCount: 0,
    };
  }

  function getBestRepresentation(track) {
    if (!track.representations || track.representations.length === 0) return null;
    let best = track.representations[0];
    for (let i = 1; i < track.representations.length; i++) {
      if (track.representations[i].totalBytes > best.totalBytes) {
        best = track.representations[i];
      }
    }
    return best;
  }

  function getTrackTotalBytes(track) {
    let total = track.rawBytes;
    for (const rep of track.representations) total += rep.totalBytes;
    return total;
  }

  function getTrackChunkCount(track) {
    let count = track.rawCount;
    for (const rep of track.representations) count += rep.chunkCount;
    return count;
  }

  function getSessionTotalBytes(session) {
    let total = 0;
    for (const t of session.tracks) total += getTrackTotalBytes(t);
    return total;
  }

  function getAllSessionsTotalBytes() {
    let total = 0;
    for (const s of sessions.values()) total += getSessionTotalBytes(s);
    return total;
  }

  function releaseSessionBuffers(session) {
    for (const t of session.tracks) {
      t.representations = [];
      t.activeRep = null;
      t.rawChunks = [];
      t.rawBytes = 0;
      t.rawCount = 0;
    }
  }

  function enforceMemoryBudget(activeSession) {
    const limit = getMaxMemoryBytes();
    if (getAllSessionsTotalBytes() <= limit) return true;

    const candidates = [...sessions.values()]
      .filter((s) => s !== activeSession && getSessionTotalBytes(s) > 0)
      .sort((a, b) => a.updatedAt - b.updatedAt);

    for (const victim of candidates) {
      releaseSessionBuffers(victim);
      sessions.delete(victim.id);
      if (victim.blobUrl) blobUrlToSession.delete(victim.blobUrl);
      if (getAllSessionsTotalBytes() <= limit) return true;
    }

    if (getAllSessionsTotalBytes() > limit) {
      activeSession.memoryCapped = true;
      return false;
    }
    return true;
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
      memoryCapped: false,
      ended: false,
      endOfStreamCalled: false,
      duration: 0,
      bufferedRatio: 0,
      queuedForSave: false,
      queuedFilename: null,
      saved: false,
      savedComplete: false,
      saving: false,
      savedFiles: [],
      lastError: null,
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
      memoryCapped: false,
      ended: false,
      endOfStreamCalled: false,
      duration: Number.isFinite(videoEl.duration) ? videoEl.duration : 0,
      bufferedRatio: 0,
      queuedForSave: false,
      queuedFilename: null,
      saved: false,
      savedComplete: false,
      saving: false,
      savedFiles: [],
      lastError: null,
    };
    directVideoToSession.set(videoEl, session);
    sessions.set(id, session);
    scheduleStateBroadcast();
    return session;
  }

  function markDrmProtected(session, reason) {
    if (!session || session.drmProtected) return;
    session.drmProtected = true;
    session.drmReason = reason || 'EME/DRM';
    session.queuedForSave = false;
    releaseSessionBuffers(session);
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
    if (session.drmProtected || session.memoryCapped) return;
    const bytes = toUint8Array(rawData);
    if (!bytes || bytes.length === 0) return;

    if (!enforceMemoryBudget(session)) {
      scheduleStateBroadcast();
      return;
    }

    session.updatedAt = nowMs();
    // Only update title if this session is still active on the page (avoid overwriting old SPA sessions)
    const isActiveOnVideo = !session.videoEl || videoToActiveSession.get(session.videoEl) === session;
    if (isActiveOnVideo && !session.saved) {
      const liveTitle = getPageTitle();
      if (liveTitle && liveTitle !== location.hostname) {
        session.title = liveTitle;
      }
    }

    if (track.isFmp4 && FMP4 && FMP4.isIsoBmff(bytes)) {
      const inspected = FMP4.inspectChunk(bytes);

      if (inspected.initBytes) {
        let matched = null;
        for (const rep of track.representations) {
          if (FMP4.bytesEqual(rep.initBytes, inspected.initBytes)) {
            matched = rep;
            break;
          }
        }
        if (matched) {
          track.activeRep = matched;
        } else {
          const rep = createRepresentation(inspected.initBytes, inspected.timescale || 1);
          track.representations.push(rep);
          track.activeRep = rep;
        }
      }

      if (inspected.fragments.length > 0) {
        if (!track.activeRep) {
          const rep = createRepresentation(null, inspected.timescale || 1);
          track.representations.push(rep);
          track.activeRep = rep;
        }
        const rep = track.activeRep;
        for (const frag of inspected.fragments) {
          if (frag.decodeTime != null) {
            if (rep.fragmentMap.has(frag.decodeTime)) continue;
            rep.fragmentMap.set(frag.decodeTime, frag);
            rep.fragments.push(frag);
            rep.totalBytes += frag.bytes.length;
            rep.chunkCount += 1;
          } else {
            rep.fragments.push(frag);
            rep.totalBytes += frag.bytes.length;
            rep.chunkCount += 1;
          }
        }
      }

      if (!inspected.initBytes && inspected.fragments.length === 0) {
        track.rawChunks.push(bytes);
        track.rawBytes += bytes.length;
        track.rawCount += 1;
      }
    } else {
      if (track.isFmp4) {
        const bestRep = getBestRepresentation(track);
        if (bestRep) {
          if (bestRep.initBytes) {
            track.rawChunks.push(bestRep.initBytes);
            track.rawBytes += bestRep.initBytes.length;
          }
          for (const f of bestRep.fragments) {
            track.rawChunks.push(f.bytes);
            track.rawBytes += f.bytes.length;
          }
          track.representations = [];
          track.activeRep = null;
        }
        track.isFmp4 = false;
      }
      track.rawChunks.push(bytes);
      track.rawBytes += bytes.length;
      track.rawCount += 1;
    }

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
    const coversFull =
      ratio >= 0.985 && minStart <= 1.5 && maxEnd >= duration - 1.5;
    return { duration, ratio, coversFull };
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
      if (readyNow && !session.savedComplete && !session.saving) {
        if (session.queuedForSave) {
          const fname = session.queuedFilename || undefined;
          session.queuedForSave = false;
          exportSession(session, {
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

  function maybeAutoSave(session, trigger) {
    if (!settings.autoSave || session.drmProtected || session.savedComplete || session.saving) {
      return;
    }
    if (session.type === 'mse') {
      const totalBytes = getSessionTotalBytes(session);
      if (totalBytes < settings.minSizeBytes) return;
      const hasVideo = session.tracks.some(
        (t) => t.kind === 'video' && getTrackTotalBytes(t) > 0
      );
      if (!hasVideo) return;
    }
    exportSession(session, { trigger, complete: true });
  }

  function fallbackAnchorDownload(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
  }

  /**
   * Download a Blob reliably via chrome.downloads.download (through bridge -> service-worker)
   * so Chrome never silently blocks popup-triggered or multi-file downloads.
   * Falls back to <a download> only if bridge doesn't respond (e.g. standalone unit-test VM).
   */
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const requestId = `dl_${nowMs()}_${++downloadReqSeq}`;

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (pendingDownloads.has(requestId)) {
          pendingDownloads.delete(requestId);
          // Fallback to <a download> when no extension bridge responded
          fallbackAnchorDownload(url, filename);
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
          resolve({ ok: true, method: 'anchor' });
        }
      }, 350);

      pendingDownloads.set(requestId, (result) => {
        clearTimeout(timer);
        if (!result || !result.ok) {
          // If chrome.downloads rejected, try anchor fallback once
          fallbackAnchorDownload(url, filename);
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        resolve(result || { ok: true });
      });

      window.postMessage(
        {
          source: MSG_FROM_MAIN,
          type: 'DOWNLOAD_BLOB_URL',
          payload: { url, filename, requestId },
        },
        '*'
      );
    });
  }

  function buildTrackBlobParts(track) {
    const bestRep = getBestRepresentation(track);
    if (track.isFmp4 && bestRep && bestRep.initBytes && bestRep.fragments.length > 0) {
      const sorted = bestRep.fragments.slice().sort((a, b) => {
        if (a.decodeTime == null || b.decodeTime == null) return 0;
        return a.decodeTime - b.decodeTime;
      });
      return [bestRep.initBytes, ...sorted.map((f) => f.bytes)];
    }
    if (track.rawChunks.length > 0) {
      return track.rawChunks;
    }
    if (bestRep) {
      const parts = [];
      if (bestRep.initBytes) parts.push(bestRep.initBytes);
      for (const f of bestRep.fragments) parts.push(f.bytes);
      return parts;
    }
    return [];
  }

  async function exportSession(session, opts = {}) {
    if (!session || session.drmProtected || session.saving) return;
    session.saving = true;
    session.lastError = null;
    scheduleStateBroadcast();

    const baseName = sanitizeFilename(opts.customFilename || session.title || getPageTitle());
    const savedFiles = [];
    const completeNow = Boolean(opts.complete || isSessionReady(session));

    try {
      if (session.type === 'direct') {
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
              await triggerBlobDownload(blob, realName);
              savedFiles.push(realName);
              downloadedViaBlob = true;
            }
          }
        } catch (_err) {
          // CORS-restricted direct media -> background chrome.downloads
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
        const activeTracks = session.tracks.filter((t) => getTrackTotalBytes(t) > 0);
        const videoTracks = activeTracks.filter((t) => t.kind === 'video');
        const audioTracks = activeTracks.filter((t) => t.kind === 'audio');

        videoTracks.sort((a, b) => getTrackTotalBytes(b) - getTrackTotalBytes(a));
        audioTracks.sort((a, b) => getTrackTotalBytes(b) - getTrackTotalBytes(a));

        const primaryVideo = videoTracks[0] || null;
        const primaryAudio = audioTracks[0] || null;
        const vRep = primaryVideo ? getBestRepresentation(primaryVideo) : null;
        const aRep = primaryAudio ? getBestRepresentation(primaryAudio) : null;

        let muxed = false;
        if (
          settings.autoMuxFmp4 &&
          FMP4 &&
          primaryVideo &&
          primaryAudio &&
          primaryVideo.isFmp4 &&
          primaryAudio.isFmp4 &&
          vRep &&
          aRep &&
          vRep.initBytes &&
          aRep.initBytes &&
          vRep.fragments.length > 0 &&
          aRep.fragments.length > 0
        ) {
          try {
            const muxedParts = FMP4.muxFmp4Tracks(vRep, aRep);
            const blob = new Blob(muxedParts, { type: 'video/mp4' });
            const filename = `${baseName}.mp4`;
            await triggerBlobDownload(blob, filename);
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
            await triggerBlobDownload(vBlob, vName);
            await triggerBlobDownload(aBlob, aName);
            savedFiles.push(vName, aName);
          } else {
            const single = primaryVideo || primaryAudio || activeTracks[0];
            if (single) {
              const ext = getExtensionFromMime(single.mimeType, single.kind);
              const blob = new Blob(buildTrackBlobParts(single), {
                type: single.mimeType.split(';')[0] || 'video/mp4',
              });
              const filename = `${baseName}.${ext}`;
              await triggerBlobDownload(blob, filename);
              savedFiles.push(filename);
            }
          }
        }
      }

      if (savedFiles.length > 0) {
        session.saved = true;
        if (completeNow) {
          session.savedComplete = true;
          session.queuedForSave = false;
        }
        session.savedFiles = savedFiles;
        session.savedTrigger = opts.trigger || 'manual';
        session.savedAt = nowMs();
      }
    } catch (err) {
      session.lastError = String(err && err.message ? err.message : err);
    } finally {
      session.saving = false;
      broadcastState();
    }
  }

  function attachVideoElement(session, videoEl) {
    if (!videoEl || session.videoEl === videoEl) return;

    // If this <video> previously held an unbuffered/ghost SPA session, prune it cleanly
    const prev = videoToActiveSession.get(videoEl);
    if (prev && prev !== session && !prev.saved && prev.bufferedRatio < 0.05 && getSessionTotalBytes(prev) < 512 * 1024) {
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
        // Ignore non-MediaSource objects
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
              if (session.queuedForSave && !session.savedComplete && !session.saving) {
                const fname = session.queuedFilename || undefined;
                session.queuedForSave = false;
                exportSession(session, { trigger: 'queued-endOfStream', customFilename: fname, complete: true });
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

  let broadcastTimer = null;
  function scheduleStateBroadcast() {
    if (broadcastTimer) return;
    broadcastTimer = setTimeout(() => {
      broadcastTimer = null;
      broadcastState();
    }, 300);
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
        memoryCapped: s.memoryCapped,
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
        payload: {
          sessions: serializeSessions(),
        },
      },
      '*'
    );
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== MSG_FROM_BRIDGE) return;

    const { type, payload } = event.data;
    if (type === 'SETTINGS_UPDATE' && payload) {
      if (typeof payload.autoSave === 'boolean') settings.autoSave = payload.autoSave;
      if (typeof payload.autoMuxFmp4 === 'boolean') settings.autoMuxFmp4 = payload.autoMuxFmp4;
      if (typeof payload.minSizeBytes === 'number') settings.minSizeBytes = payload.minSizeBytes;
      if (typeof payload.maxMemoryMB === 'number') settings.maxMemoryMB = payload.maxMemoryMB;
    } else if (type === 'REQUEST_STATE') {
      scanVideos();
      broadcastState();
    } else if (type === 'QUEUE_SAVE' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s && !s.drmProtected) {
        if (isSessionReady(s)) {
          exportSession(s, {
            trigger: 'manual-complete',
            customFilename: payload.customFilename || undefined,
            complete: true,
          });
        } else {
          s.queuedForSave = true;
          s.queuedFilename = payload.customFilename || null;
          broadcastState();
        }
      }
    } else if (type === 'CANCEL_QUEUE' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s) {
        s.queuedForSave = false;
        s.queuedFilename = null;
        broadcastState();
      }
    } else if (type === 'SAVE_SESSION' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s) {
        exportSession(s, {
          trigger: payload.partial ? 'manual-partial' : 'manual',
          customFilename: payload.customFilename || undefined,
          complete: !payload.partial && isSessionReady(s),
        });
      }
    } else if (type === 'DOWNLOAD_RESULT' && payload && payload.requestId) {
      const cb = pendingDownloads.get(payload.requestId);
      if (cb) {
        pendingDownloads.delete(payload.requestId);
        cb(payload);
      }
    } else if (type === 'CLEAR_SESSIONS') {
      for (const s of sessions.values()) releaseSessionBuffers(s);
      sessions.clear();
      blobUrlToSession.clear();
      broadcastState();
    }
  });
})();
