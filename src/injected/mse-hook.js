/**
 * Video Browser — Production MAIN world hook (runs at document_start).
 *
 * First-principles single-source capture + active acceleration:
 * - Hooks SourceBuffer.prototype.appendBuffer, MediaSource / ManagedMediaSource, URL.createObjectURL.
 * - Hooks window.fetch & XMLHttpRequest to track byte-range media streams (HTTP Range & ?range=&clen=).
 * - When the user clicks "立即下载", fetches ONLY missing byte ranges at full bandwidth, muxes & saves
 *   immediately (no waiting for playback to finish), AND serves downloaded bytes back to the player
 *   from RAM at 0ms latency — accelerating ongoing playback buffering with zero duplicate traffic.
 * - Strict DRM skip: detects mediaKeys / encrypted events, immediately aborts & wipes all buffers.
 */
(function initVideoBrowserHook() {
  'use strict';

  if (window.__VIDEO_BROWSER_HOOKED__) return;
  window.__VIDEO_BROWSER_HOOKED__ = true;

  const FMP4 = window.__VB_FMP4__;
  const WEBM = window.__VB_WEBM__;
  const RANGE = window.__VB_RANGE__;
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
  let downloadReqSeq = 0;
  const msToSession = new WeakMap();
  const sbToMeta = new WeakMap();
  const blobUrlToSession = new Map();
  const sessions = new Map();
  const directVideoToSession = new WeakMap();
  const videoToActiveSession = new WeakMap();
  const boundVideos = new WeakSet();
  const pendingDownloads = new Map();
  // Captured byte-range streams keyed by normalized streamKey
  const rangeStreams = new Map();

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

  function classifyTrackKind(mimeType) {
    const m = (mimeType || '').toLowerCase();
    if (m.startsWith('audio/')) return 'audio';
    if (m.startsWith('video/')) return 'video';
    return 'unknown';
  }

  function isSessionReady(session) {
    return Boolean(session.type === 'direct' || session.ended || session.bufferedRatio >= 0.985);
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
    const lower = (mimeType || '').toLowerCase();
    const isFmp4 = lower.includes('mp4');
    const isWebm = lower.includes('webm');
    let streamParser = null;
    if (isFmp4 && FMP4 && FMP4.createBoxStreamParser) {
      streamParser = FMP4.createBoxStreamParser();
    } else if (isWebm && WEBM && WEBM.createWebmStreamParser) {
      streamParser = WEBM.createWebmStreamParser();
    }
    return {
      mimeType: mimeType || 'video/mp4',
      kind: classifyTrackKind(mimeType),
      sourceBuffer,
      isFmp4,
      isWebm,
      streamParser,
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
    if (track.streamParser && typeof track.streamParser.getPendingBytes === 'function') {
      total += track.streamParser.getPendingBytes();
    }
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

  function getRangeStreamsTotalBytes() {
    let total = 0;
    for (const st of rangeStreams.values()) {
      total += st.buffer.getCoveredBytes();
    }
    return total;
  }

  function getAllSessionsTotalBytes() {
    let total = getRangeStreamsTotalBytes();
    for (const s of sessions.values()) total += getSessionTotalBytes(s);
    return total;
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
    for (const t of session.tracks) {
      if (t.streamParser) t.streamParser.reset();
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

    // Evict oldest inactive sessions first
    const candidates = [...sessions.values()]
      .filter((s) => s !== activeSession && !s.downloading && getSessionTotalBytes(s) > 0)
      .sort((a, b) => a.updatedAt - b.updatedAt);

    for (const victim of candidates) {
      releaseSessionBuffers(victim);
      sessions.delete(victim.id);
      if (victim.blobUrl) blobUrlToSession.delete(victim.blobUrl);
      if (getAllSessionsTotalBytes() <= limit) return true;
    }

    // Evict oldest rangeStreams if still over budget
    const oldStreams = [...rangeStreams.values()]
      .filter((st) => !st.activeDownloading)
      .sort((a, b) => a.updatedAt - b.updatedAt);
    for (const st of oldStreams) {
      st.buffer.clear();
      rangeStreams.delete(st.streamKey);
      if (getAllSessionsTotalBytes() <= limit) return true;
    }

    if (getAllSessionsTotalBytes() > limit && activeSession) {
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
    // Also wipe rangeStreams for this pageUrl to guarantee zero DRM retention
    for (const [k, st] of rangeStreams.entries()) {
      if (st.pageUrl === session.pageUrl) {
        st.buffer.clear();
        rangeStreams.delete(k);
      }
    }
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

    if (track.streamParser) {
      const parsed = track.streamParser.push(bytes);

      for (const initSeg of parsed.initSegments) {
        let matched = null;
        for (const rep of track.representations) {
          if (FMP4 && FMP4.bytesEqual(rep.initBytes, initSeg.initBytes)) {
            matched = rep;
            break;
          }
        }
        if (matched) {
          track.activeRep = matched;
        } else {
          const rep = createRepresentation(initSeg.initBytes, initSeg.timescale || 1);
          track.representations.push(rep);
          track.activeRep = rep;
        }
      }

      if (parsed.fragments.length > 0) {
        if (!track.activeRep) {
          const rep = createRepresentation(null, 1);
          track.representations.push(rep);
          track.activeRep = rep;
        }
        const rep = track.activeRep;
        for (const frag of parsed.fragments) {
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

      if (parsed.fallbackRaw) {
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
        track.isWebm = false;
        track.streamParser = null;
        if (parsed.rawBytes && parsed.rawBytes.length > 0) {
          track.rawChunks.push(parsed.rawBytes);
          track.rawBytes += parsed.rawBytes.length;
          track.rawCount += 1;
        }
      }
    } else {
      track.rawChunks.push(bytes);
      track.rawBytes += bytes.length;
      track.rawCount += 1;
    }

    enforceMemoryBudget(session);
    updateVideoProgress(session);
    scheduleStateBroadcast();
  }

  // --- Byte-Range Stream Matching & Local Cache Serve-Back ---
  function isLikelyMediaUrl(urlStr, contentType, bytes) {
    const ct = (contentType || '').toLowerCase();
    if (ct.includes('yt-ump') || ct.includes('protobuf') || ct.includes('json') || ct.includes('text/')) {
      return false;
    }
    if (ct.startsWith('video/') || ct.startsWith('audio/')) return true;
    const u = (urlStr || '').toLowerCase();
    if (u.includes('sabr=1') || u.includes('ump=1')) return false;
    if (u.includes('videoplayback')) return true;
    if (/\.(m4s|mp4|webm|m4a|m4v)(\?|$)/i.test(u)) return true;
    if (bytes && bytes.length >= 8) {
      if (FMP4 && FMP4.isIsoBmff(bytes)) return true;
      if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return true;
    }
    return false;
  }

  function inferRangeKind(mimeType, urlStr) {
    const k = classifyTrackKind(mimeType);
    if (k !== 'unknown') return k;
    const u = (urlStr || '').toLowerCase();
    if (u.includes('audio') || u.includes('mime=audio')) return 'audio';
    if (u.includes('video') || u.includes('mime=video')) return 'video';
    return 'unknown';
  }

  function getOrCreateRangeStream(parsed, opts) {
    let st = rangeStreams.get(parsed.streamKey);
    if (!st) {
      const mimeType = (opts.mimeType || parsed.mime || 'video/mp4').split(';')[0].trim();
      st = {
        streamKey: parsed.streamKey,
        templateUrl: opts.url,
        mode: parsed.hasQueryRange ? 'query-range' : 'header-range',
        mimeType,
        kind: inferRangeKind(mimeType, opts.url),
        totalLength: opts.totalLength || parsed.clen || 0,
        requestHeaders: opts.requestHeaders || {},
        credentials: opts.credentials || 'include',
        pageUrl: location.href,
        buffer: new RANGE.RangeBuffer(),
        cacheHits: 0,
        activeDownloading: false,
        createdAt: nowMs(),
        updatedAt: nowMs(),
      };
      rangeStreams.set(parsed.streamKey, st);
    } else {
      st.templateUrl = opts.url || st.templateUrl;
      if (opts.totalLength && opts.totalLength > st.totalLength) {
        st.totalLength = opts.totalLength;
      }
      if (parsed.clen && parsed.clen > st.totalLength) {
        st.totalLength = parsed.clen;
      }
      if (opts.mimeType) {
        const cleanMime = opts.mimeType.split(';')[0].trim();
        if (cleanMime.startsWith('video/') || cleanMime.startsWith('audio/')) {
          st.mimeType = cleanMime;
          st.kind = inferRangeKind(cleanMime, opts.url);
        }
      }
      st.updatedAt = nowMs();
    }
    return st;
  }

  function recordRangeChunk({ url, method, requestHeaders, credentials, contentType, contentRange, contentLength, bytes }) {
    if (!RANGE || !bytes || bytes.length === 0) return;
    if (method && method.toUpperCase() !== 'GET') return;
    // Skip if page currently has a DRM-protected session
    for (const s of sessions.values()) {
      if (s.drmProtected && s.pageUrl === location.href) return;
    }
    if (!isLikelyMediaUrl(url, contentType, bytes)) return;

    const parsed = RANGE.parseQueryRange(url);
    if (!parsed) return;

    const cr = RANGE.parseContentRange(contentRange);
    let start = null;
    let totalLength = parsed.clen || 0;

    if (cr) {
      start = cr.start;
      if (cr.total) totalLength = cr.total;
    } else if (parsed.range) {
      start = parsed.range.start;
    } else if (contentLength && Number(contentLength) === bytes.length) {
      // Full-file 200 response for an MSE media segment (e.g. single-file fMP4)
      start = 0;
      totalLength = bytes.length;
    } else {
      return;
    }

    if (start == null || !totalLength || totalLength < 1024) return;
    if (getAllSessionsTotalBytes() + bytes.length > getMaxMemoryBytes()) {
      enforceMemoryBudget(null);
      if (getAllSessionsTotalBytes() + bytes.length > getMaxMemoryBytes()) return;
    }

    const st = getOrCreateRangeStream(parsed, {
      url,
      mimeType: contentType || parsed.mime,
      totalLength,
      requestHeaders,
      credentials,
    });
    st.buffer.add(start, bytes);
    scheduleStateBroadcast();
  }

  function getMatchedRangeStreams(session) {
    if (!RANGE || !session || session.type !== 'mse' || session.drmProtected) {
      return { video: null, audio: null };
    }
    const candidates = [...rangeStreams.values()]
      .filter((st) => st.pageUrl === session.pageUrl && st.totalLength > 0)
      .sort((a, b) => b.updatedAt - a.updatedAt);

    let video = candidates.find((st) => st.kind === 'video') || null;
    let audio = candidates.find((st) => st.kind === 'audio') || null;

    // Fallback: if single unknown-kind range stream exists and session has a video track
    if (!video && candidates.length > 0 && !audio) {
      video = candidates[0];
    }
    return { video, audio };
  }

  function canSessionFastDownload(session) {
    if (!session || session.drmProtected) return false;
    if (session.type === 'direct') return true;
    const matched = getMatchedRangeStreams(session);
    return Boolean(matched.video && matched.video.totalLength > 0);
  }

  function getSessionCacheHits(session) {
    if (!session || session.type !== 'mse') return 0;
    const matched = getMatchedRangeStreams(session);
    return (matched.video ? matched.video.cacheHits : 0) + (matched.audio ? matched.audio.cacheHits : 0);
  }

  function getSessionKnownTotalBytes(session) {
    const mseBytes = getSessionTotalBytes(session);
    const matched = getMatchedRangeStreams(session);
    const rangeTotal =
      (matched.video ? matched.video.totalLength : 0) +
      (matched.audio ? matched.audio.totalLength : 0);
    return Math.max(mseBytes, rangeTotal);
  }

  // --- Hook 0: window.fetch (Observe Range Streams + 0ms Local Cache Serve-Back) ---
  if (RANGE && origFetch) {
    window.fetch = function hookedFetch(input, init) {
      try {
        const isReqObj = typeof Request !== 'undefined' && input instanceof Request;
        const url = isReqObj ? input.url : String(input || '');
        const method = ((init && init.method) || (isReqObj ? input.method : 'GET') || 'GET').toUpperCase();

        if (method === 'GET' && url && !url.startsWith('blob:') && !url.startsWith('data:')) {
          // Extract Range header if present
          let rangeHeader = null;
          const reqHeadersObj = {};
          const rawHeaders = (init && init.headers) || (isReqObj ? input.headers : null);
          if (rawHeaders) {
            if (typeof Headers !== 'undefined' && rawHeaders instanceof Headers) {
              rangeHeader = rawHeaders.get('range');
              rawHeaders.forEach((v, k) => {
                if (k.toLowerCase() !== 'range') reqHeadersObj[k] = v;
              });
            } else if (Array.isArray(rawHeaders)) {
              for (const [k, v] of rawHeaders) {
                if (String(k).toLowerCase() === 'range') rangeHeader = v;
                else reqHeadersObj[k] = v;
              }
            } else if (typeof rawHeaders === 'object') {
              for (const k of Object.keys(rawHeaders)) {
                if (k.toLowerCase() === 'range') rangeHeader = rawHeaders[k];
                else reqHeadersObj[k] = rawHeaders[k];
              }
            }
          }

          const parsed = RANGE.parseQueryRange(url);
          if (parsed) {
            // Fast Path: Check 0ms local RAM serve-back!
            const existing = rangeStreams.get(parsed.streamKey);
            if (existing && existing.totalLength > 0 && typeof Response !== 'undefined') {
              let reqStart = null;
              let reqEnd = null;
              if (parsed.range) {
                reqStart = parsed.range.start;
                reqEnd = Math.min(parsed.range.end, existing.totalLength - 1);
              } else if (rangeHeader) {
                const rh = RANGE.parseRangeHeader(rangeHeader);
                if (rh) {
                  reqStart = rh.start;
                  reqEnd = rh.end != null
                    ? Math.min(rh.end, existing.totalLength - 1)
                    : existing.totalLength - 1;
                }
              }

              if (reqStart != null && reqEnd != null && reqEnd >= reqStart) {
                const cachedSlice = existing.buffer.readRange(reqStart, reqEnd);
                if (cachedSlice) {
                  existing.cacheHits += 1;
                  existing.updatedAt = nowMs();
                  scheduleStateBroadcast();
                  const respHeaders = new Headers({
                    'Content-Type': existing.mimeType || 'application/octet-stream',
                    'Content-Length': String(cachedSlice.length),
                  });
                  const isPartial = existing.mode === 'header-range' || Boolean(rangeHeader);
                  if (isPartial) {
                    respHeaders.set(
                      'Content-Range',
                      `bytes ${reqStart}-${reqStart + cachedSlice.length - 1}/${existing.totalLength}`
                    );
                  }
                  return Promise.resolve(
                    new Response(cachedSlice, {
                      status: isPartial ? 206 : 200,
                      statusText: isPartial ? 'Partial Content' : 'OK',
                      headers: respHeaders,
                    })
                  );
                }
              }
            }

            // Normal Path: pass through to origFetch & passively observe
            const promise = origFetch(input, init);
            promise
              .then((resp) => {
                if (!resp || (!resp.ok && resp.status !== 206)) return;
                const ct = resp.headers ? resp.headers.get('content-type') || '' : '';
                const cr = resp.headers ? resp.headers.get('content-range') || '' : '';
                const cl = resp.headers ? resp.headers.get('content-length') || '' : '';
                if (!isLikelyMediaUrl(url, ct) && !cr) return;
                if (!cr && !parsed.range && !cl) return;
                if (typeof resp.clone !== 'function') return;
                resp
                  .clone()
                  .arrayBuffer()
                  .then((ab) => {
                    recordRangeChunk({
                      url,
                      method,
                      requestHeaders: reqHeadersObj,
                      credentials: (init && init.credentials) || 'include',
                      contentType: ct,
                      contentRange: cr,
                      contentLength: cl,
                      bytes: new Uint8Array(ab),
                    });
                  })
                  .catch(() => {});
              })
              .catch(() => {});
            return promise;
          }
        }
      } catch (_err) {
        // Never break page fetch
      }
      return origFetch(input, init);
    };
  }

  // --- Hook 0b: XMLHttpRequest (Observe Range Streams + arraybuffer Serve-Back) ---
  if (RANGE && typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
    const origOpen = XMLHttpRequest.prototype.open;
    const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
    const origSend = XMLHttpRequest.prototype.send;
    const xhrMeta = new WeakMap();

    XMLHttpRequest.prototype.open = function hookedXhrOpen(method, url) {
      xhrMeta.set(this, {
        method: String(method || 'GET').toUpperCase(),
        url: String(url || ''),
        headers: {},
      });
      return origOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.setRequestHeader = function hookedXhrHeader(k, v) {
      const m = xhrMeta.get(this);
      if (m) m.headers[String(k)] = String(v);
      return origSetHeader.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function hookedXhrSend() {
      const m = xhrMeta.get(this);
      if (m && m.method === 'GET' && m.url && !m.url.startsWith('blob:')) {
        const parsed = RANGE.parseQueryRange(m.url);
        if (parsed) {
          // Local 0ms serve-back for arraybuffer XHRs
          const existing = rangeStreams.get(parsed.streamKey);
          const rangeHdr = m.headers.Range || m.headers.range || null;
          if (existing && existing.totalLength > 0 && this.responseType === 'arraybuffer') {
            let reqStart = null;
            let reqEnd = null;
            if (parsed.range) {
              reqStart = parsed.range.start;
              reqEnd = Math.min(parsed.range.end, existing.totalLength - 1);
            } else if (rangeHdr) {
              const rh = RANGE.parseRangeHeader(rangeHdr);
              if (rh) {
                reqStart = rh.start;
                reqEnd = rh.end != null
                  ? Math.min(rh.end, existing.totalLength - 1)
                  : existing.totalLength - 1;
              }
            }
            if (reqStart != null && reqEnd != null && reqEnd >= reqStart) {
              const cachedSlice = existing.buffer.readRange(reqStart, reqEnd);
              if (cachedSlice) {
                try {
                  existing.cacheHits += 1;
                  existing.updatedAt = nowMs();
                  scheduleStateBroadcast();
                  const isPartial = existing.mode === 'header-range' || Boolean(rangeHdr);
                  const ab = cachedSlice.buffer.slice(
                    cachedSlice.byteOffset,
                    cachedSlice.byteOffset + cachedSlice.byteLength
                  );
                  const crVal = `bytes ${reqStart}-${reqStart + cachedSlice.length - 1}/${existing.totalLength}`;
                  Object.defineProperty(this, 'readyState', { configurable: true, value: 4 });
                  Object.defineProperty(this, 'status', { configurable: true, value: isPartial ? 206 : 200 });
                  Object.defineProperty(this, 'statusText', { configurable: true, value: isPartial ? 'Partial Content' : 'OK' });
                  Object.defineProperty(this, 'response', { configurable: true, value: ab });
                  this.getResponseHeader = (name) => {
                    const n = String(name || '').toLowerCase();
                    if (n === 'content-type') return existing.mimeType || 'application/octet-stream';
                    if (n === 'content-length') return String(cachedSlice.length);
                    if (n === 'content-range' && isPartial) return crVal;
                    return null;
                  };
                  setTimeout(() => {
                    try {
                      this.dispatchEvent(new Event('readystatechange'));
                      this.dispatchEvent(new ProgressEvent('progress', { loaded: cachedSlice.length, total: cachedSlice.length, lengthComputable: true }));
                      this.dispatchEvent(new ProgressEvent('load', { loaded: cachedSlice.length, total: cachedSlice.length, lengthComputable: true }));
                      this.dispatchEvent(new ProgressEvent('loadend', { loaded: cachedSlice.length, total: cachedSlice.length, lengthComputable: true }));
                    } catch (_e) {
                      // Ignore synthetic event errors
                    }
                  }, 0);
                  return;
                } catch (_err) {
                  // Fall back to real network request if defineProperty fails
                }
              }
            }
          }

          // Passive observation on load
          this.addEventListener('load', () => {
            try {
              if (this.status !== 200 && this.status !== 206) return;
              if (!(this.response instanceof ArrayBuffer)) return;
              const ct = this.getResponseHeader('content-type') || '';
              const cr = this.getResponseHeader('content-range') || '';
              const cl = this.getResponseHeader('content-length') || '';
              const cleanHeaders = { ...m.headers };
              delete cleanHeaders.Range;
              delete cleanHeaders.range;
              recordRangeChunk({
                url: m.url,
                method: m.method,
                requestHeaders: cleanHeaders,
                credentials: this.withCredentials ? 'include' : 'same-origin',
                contentType: ct,
                contentRange: cr,
                contentLength: cl,
                bytes: new Uint8Array(this.response),
              });
            } catch (_e) {
              // Ignore
            }
          });
        }
      }
      return origSend.apply(this, arguments);
    };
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
      if (readyNow && !session.savedComplete && !session.saving && !session.downloading) {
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
    if (!settings.autoSave || session.autoSaveOptOut || session.drmProtected || session.savedComplete || session.saving || session.downloading) {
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

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const requestId = `dl_${nowMs()}_${++downloadReqSeq}`;

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (pendingDownloads.has(requestId)) {
          pendingDownloads.delete(requestId);
          fallbackAnchorDownload(url, filename);
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
          resolve({ ok: true, method: 'anchor' });
        }
      }, 350);

      pendingDownloads.set(requestId, (result) => {
        clearTimeout(timer);
        if (!result || !result.ok) {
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
    if ((track.isFmp4 || track.isWebm) && bestRep && bestRep.initBytes && bestRep.fragments.length > 0) {
      const sorted = bestRep.fragments.slice().sort((a, b) => {
        if (a.decodeTime == null || b.decodeTime == null) return 0;
        return a.decodeTime - b.decodeTime;
      });
      if (track.isFmp4 && FMP4 && typeof FMP4.rewriteFragmentHeaders === 'function') {
        return [
          bestRep.initBytes,
          ...sorted.map((f, idx) => FMP4.rewriteFragmentHeaders(f.bytes, null, idx + 1)),
        ];
      }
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

  /**
   * Immediately download the remaining byte ranges at full network speed,
   * populate the local serve-back cache (accelerating ongoing playback!),
   * mux fMP4 tracks if applicable, and save the complete video to disk right now.
   */
  async function fastDownloadSession(session, opts = {}) {
    if (!session || session.drmProtected || session.downloading || session.saving) return;
    if (session.type === 'direct') {
      return exportSession(session, { ...opts, complete: true });
    }

    const matched = getMatchedRangeStreams(session);
    if (!RANGE || !origFetch || !matched.video || !matched.video.totalLength) {
      // Fallback to buffered export if range streams unavailable
      return exportSession(session, opts);
    }

    const streamsToFetch = [matched.video];
    if (matched.audio && matched.audio.totalLength > 0) {
      streamsToFetch.push(matched.audio);
    }

    const totalExpected = streamsToFetch.reduce((sum, st) => sum + st.totalLength, 0);
    const baseName = sanitizeFilename(opts.customFilename || session.title || getPageTitle());
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

    session.downloading = true;
    session.queuedForSave = false;
    session.lastError = null;
    session.abortController = controller;
    session.downloadSpeedBps = 0;
    const initialLoaded = streamsToFetch.reduce((sum, st) => sum + st.buffer.getCoveredBytes(), 0);
    session.downloadRatio = totalExpected > 0 ? Math.min(1, initialLoaded / totalExpected) : 0;
    for (const st of streamsToFetch) st.activeDownloading = true;
    broadcastState();

    const perStreamSpeed = new Map();
    const updateProgress = (st, info) => {
      perStreamSpeed.set(st.streamKey, info.speedBps || 0);
      const loaded = streamsToFetch.reduce((sum, s) => sum + s.buffer.getCoveredBytes(), 0);
      session.downloadRatio = totalExpected > 0 ? Math.min(1, loaded / totalExpected) : 0;
      let speedSum = 0;
      for (const v of perStreamSpeed.values()) speedSum += v;
      session.downloadSpeedBps = speedSum;
      scheduleStateBroadcast();
    };

    try {
      // Download video and audio missing byte ranges concurrently
      await Promise.all(
        streamsToFetch.map((st) =>
          RANGE.downloadStreamComplete(st, {
            fetchImpl: origFetch,
            chunkSize: 2 * 1024 * 1024,
            concurrency: 3,
            signal: controller ? controller.signal : undefined,
            onProgress: (info) => updateProgress(st, info),
          })
        )
      );

      if (session.drmProtected) return;

      session.downloadRatio = 1;
      session.saving = true;
      broadcastState();

      const savedFiles = [];
      const vStream = matched.video;
      const aStream = matched.audio && matched.audio.totalLength > 0 ? matched.audio : null;

      let muxed = false;
      if (
        settings.autoMuxFmp4 &&
        FMP4 &&
        vStream &&
        aStream &&
        vStream.mimeType.includes('mp4') &&
        aStream.mimeType.includes('mp4')
      ) {
        try {
          const vBytes = vStream.buffer.toUint8Array(vStream.totalLength);
          const aBytes = aStream.buffer.toUint8Array(aStream.totalLength);
          if (FMP4.isIsoBmff(vBytes) && FMP4.isIsoBmff(aBytes)) {
            const vIns = FMP4.inspectChunk(vBytes);
            const aIns = FMP4.inspectChunk(aBytes);
            if (
              vIns.initBytes &&
              aIns.initBytes &&
              vIns.fragments.length > 0 &&
              aIns.fragments.length > 0
            ) {
              const muxedParts = FMP4.muxFmp4Tracks(
                { initBytes: vIns.initBytes, timescale: vIns.timescale || 1, fragments: vIns.fragments },
                { initBytes: aIns.initBytes, timescale: aIns.timescale || 1, fragments: aIns.fragments }
              );
              const blob = new Blob(muxedParts, { type: 'video/mp4' });
              const filename = `${baseName}.mp4`;
              await triggerBlobDownload(blob, filename);
              savedFiles.push(filename);
              muxed = true;
            }
          }
        } catch (muxErr) {
          console.warn('[Video Browser] fast-download fMP4 mux fallback:', muxErr);
        }
      }

      if (!muxed) {
        if (vStream && aStream) {
          const vExt = getExtensionFromMime(vStream.mimeType, 'video');
          const aExt = getExtensionFromMime(aStream.mimeType, 'audio');
          const vBlob = new Blob(vStream.buffer.toBlobParts(vStream.totalLength), {
            type: vStream.mimeType || 'video/mp4',
          });
          const aBlob = new Blob(aStream.buffer.toBlobParts(aStream.totalLength), {
            type: aStream.mimeType || 'audio/mp4',
          });
          const vName = `${baseName}_video.${vExt}`;
          const aName = `${baseName}_audio.${aExt}`;
          await triggerBlobDownload(vBlob, vName);
          await triggerBlobDownload(aBlob, aName);
          savedFiles.push(vName, aName);
        } else if (vStream) {
          const vExt = getExtensionFromMime(vStream.mimeType, 'video');
          const vBlob = new Blob(vStream.buffer.toBlobParts(vStream.totalLength), {
            type: vStream.mimeType || 'video/mp4',
          });
          const vName = `${baseName}.${vExt}`;
          await triggerBlobDownload(vBlob, vName);
          savedFiles.push(vName);
        }
      }

      if (savedFiles.length > 0) {
        session.saved = true;
        session.savedComplete = true;
        session.savedFiles = savedFiles;
        session.savedTrigger = 'fast-download';
        session.savedAt = nowMs();
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        session.lastError = null;
      } else {
        session.lastError = String(err && err.message ? err.message : err);
      }
    } finally {
      for (const st of streamsToFetch) st.activeDownloading = false;
      session.downloading = false;
      session.saving = false;
      session.downloadSpeedBps = 0;
      session.abortController = null;
      broadcastState();
    }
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
        if (origFetch) {
          try {
            const resp = await origFetch(session.srcUrl, {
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
    }, 250);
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
        canFastDownload: canSessionFastDownload(s),
        downloading: s.downloading,
        downloadRatio: s.downloadRatio,
        downloadSpeedBps: s.downloadSpeedBps,
        cacheHits: getSessionCacheHits(s),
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


  function offlineSaveSession(session, opts = {}) {
    if (!session || session.drmProtected) return;
    const baseName = sanitizeFilename(opts.customFilename || session.title || getPageTitle());

    // Case 1: Direct <video src> -> hand off to Chrome native background download (close tab anytime)
    if (session.type === 'direct' && session.srcUrl) {
      const ext = getExtensionFromMime('', 'video');
      window.postMessage(
        {
          source: MSG_FROM_MAIN,
          type: 'OFFLINE_DOWNLOAD_URLS',
          payload: {
            title: baseName,
            items: [{ url: session.srcUrl, filename: `${baseName}.${ext}` }],
          },
        },
        '*'
      );
      session.saved = true;
      session.savedComplete = true;
      session.savedTrigger = 'offline-native';
      broadcastState();
      return;
    }

    // Case 2: Standard byte-range streams -> hand off full URLs to Chrome native background download
    const matched = getMatchedRangeStreams(session);
    if (RANGE && matched.video && matched.video.totalLength > 0) {
      const items = [];
      const buildFullUrl = (st) =>
        st.mode === 'query-range'
          ? RANGE.buildQueryRangeUrl(st.templateUrl, 0, st.totalLength - 1)
          : st.templateUrl;

      if (matched.audio && matched.audio.totalLength > 0) {
        const vExt = getExtensionFromMime(matched.video.mimeType, 'video');
        const aExt = getExtensionFromMime(matched.audio.mimeType, 'audio');
        items.push({ url: buildFullUrl(matched.video), filename: `${baseName}_video.${vExt}` });
        items.push({ url: buildFullUrl(matched.audio), filename: `${baseName}_audio.${aExt}` });
      } else {
        const vExt = getExtensionFromMime(matched.video.mimeType, 'video');
        items.push({ url: buildFullUrl(matched.video), filename: `${baseName}.${vExt}` });
      }

      window.postMessage(
        {
          source: MSG_FROM_MAIN,
          type: 'OFFLINE_DOWNLOAD_URLS',
          payload: { title: baseName, items },
        },
        '*'
      );
      session.saved = true;
      session.savedComplete = true;
      session.savedTrigger = 'offline-native';
      broadcastState();
      return;
    }

    // Case 3: Server-pushed / SABR MSE stream -> launch managed muted background tab
    window.postMessage(
      {
        source: MSG_FROM_MAIN,
        type: 'START_OFFLINE_TAB',
        payload: {
          pageUrl: session.pageUrl || location.href,
          title: baseName,
          sessionId: session.id,
        },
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
        offlineSaveSession(s, { customFilename: payload.customFilename || undefined });
      }
    } else if (type === 'START_OFFLINE_WORKER') {
      startOfflineWorker(payload && payload.customFilename);
    } else if (type === 'FAST_DOWNLOAD' && payload && payload.sessionId) {
      const s = sessions.get(payload.sessionId);
      if (s && !s.drmProtected) {
        fastDownloadSession(s, { customFilename: payload.customFilename || undefined });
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
          exportSession(s, {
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
        if (!payload.partial && !isSessionReady(s) && canSessionFastDownload(s)) {
          fastDownloadSession(s, { customFilename: payload.customFilename || undefined });
        } else {
          exportSession(s, {
            trigger: payload.partial ? 'manual-partial' : 'manual',
            customFilename: payload.customFilename || undefined,
            complete: !payload.partial && isSessionReady(s),
          });
        }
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
      for (const st of rangeStreams.values()) st.buffer.clear();
      rangeStreams.clear();
      broadcastState();
    }
  });
})();
