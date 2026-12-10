/**
 * [INPUT]: 依赖 window.__VB_FMP4__（ISO BMFF 解析器）与 window.__VB_WEBM__（EBML/WebM 解析器）
 * [OUTPUT]: 向 window.__VB_TRACK__（及 CommonJS）导出 createTrack、getBestRepresentation、getTrackTotalBytes、getTrackChunkCount、resetTrack 与 pushTrackBytes
 * [POS]: src/injected 的统一轨道缓冲与表示层隔离引擎；为 mse-hook.js 屏蔽 fMP4/WebM/Raw 差异并统一流式解析契约
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
(function initTrackBuffer(globalScope) {
  'use strict';

  function classifyTrackKind(mimeType) {
    const m = (mimeType || '').toLowerCase();
    if (m.startsWith('audio/')) return 'audio';
    if (m.startsWith('video/')) return 'video';
    return 'unknown';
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

  function createTrack(mimeType, sourceBuffer, { FMP4, WEBM } = {}) {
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

  function resetTrack(track) {
    if (track.streamParser) track.streamParser.reset();
    track.representations = [];
    track.activeRep = null;
    track.rawChunks = [];
    track.rawBytes = 0;
    track.rawCount = 0;
  }

  function pushTrackBytes(track, bytes, { FMP4 } = {}) {
    if (!track.streamParser) {
      track.rawChunks.push(bytes);
      track.rawBytes += bytes.length;
      track.rawCount += 1;
      return;
    }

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
        }
        rep.fragments.push(frag);
        rep.totalBytes += frag.bytes.length;
        rep.chunkCount += 1;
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
  }

  const api = {
    classifyTrackKind,
    createTrack,
    getBestRepresentation,
    getTrackTotalBytes,
    getTrackChunkCount,
    resetTrack,
    pushTrackBytes,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_TRACK__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
