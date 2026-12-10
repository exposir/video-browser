/**
 * Production pure-JS WebM / EBML streaming reassembler & Cluster deduplicator.
 *
 * Responsibilities:
 * 1. Reassemble EBML initialization segments (EBML + Segment header + Info/Tracks)
 *    and complete WebM Clusters (0x1F43B675) across arbitrary sub-cluster SourceBuffer.appendBuffer() calls.
 * 2. Rewrite fixed-size Segment headers to same-width Unknown-Size VINTs so exported
 *    WebM files (including partial or seek-deduplicated streams) never trigger
 *    "File ended prematurely" warnings in ffmpeg or players.
 * 3. Extract Cluster Timecode (0xE7) for seek/re-buffer deduplication and monotonic ordering.
 * 4. Discard incomplete trailing Cluster bytes on export while falling back cleanly
 *    to raw chunks if non-EBML or unknown-size Cluster streams are encountered.
 */
(function initWebmParser(globalScope) {
  'use strict';

  const ID_EBML = 0x1a45dfa3;
  const ID_SEGMENT = 0x18538067;
  const ID_CLUSTER = 0x1f43b675;
  const ID_TIMECODE = 0xe7;
  const ID_CUES = 0x1c53bb6b;

  function concatBytes(arrays) {
    let total = 0;
    for (const arr of arrays) total += arr.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const arr of arrays) {
      out.set(arr, offset);
      offset += arr.length;
    }
    return out;
  }

  /**
   * Read an EBML Variable-Size Integer (VINT) from bytes[offset..].
   * Returns null if more bytes are needed, or { invalid: true } if leading byte is 0x00.
   */
  function readVint(bytes, offset, keepMarker = false) {
    if (offset >= bytes.length) return null;
    const b0 = bytes[offset];
    if (b0 === 0) return { invalid: true };

    let len = 1;
    let mask = 0x80;
    while ((b0 & mask) === 0 && len < 8) {
      mask >>= 1;
      len += 1;
    }
    if (offset + len > bytes.length) return null;

    const dataMask = mask - 1;
    let value = keepMarker ? b0 : (b0 & dataMask);
    let isUnknown = (b0 & dataMask) === dataMask;

    for (let i = 1; i < len; i++) {
      const b = bytes[offset + i];
      value = value * 256 + b;
      if (b !== 0xff) isUnknown = false;
    }

    return { value, length: len, isUnknown };
  }

  function isWebm(bytes) {
    return Boolean(
      bytes &&
      bytes.length >= 4 &&
      bytes[0] === 0x1a &&
      bytes[1] === 0x45 &&
      bytes[2] === 0xdf &&
      bytes[3] === 0xa3
    );
  }

  /**
   * Patch a Segment header's size VINT to the same-width Unknown-Size VINT
   * (RFC 8794 Section 6.2) so relative byte offsets inside SeekHead remain intact
   * while decoders read cleanly until EOF without "File ended prematurely".
   */
  function patchSegmentSizeUnknown(segHeaderBytes, idLen, sizeLen) {
    const copy = segHeaderBytes.slice();
    if (sizeLen >= 1 && sizeLen <= 8 && idLen + sizeLen <= copy.length) {
      copy[idLen] = (1 << (9 - sizeLen)) - 1;
      for (let i = 1; i < sizeLen; i++) {
        copy[idLen + i] = 0xff;
      }
    }
    return copy;
  }

  /**
   * Extract Cluster Timecode (Element ID 0xE7) from a complete Cluster element.
   */
  function extractClusterTimecode(clusterBytes) {
    const id = readVint(clusterBytes, 0, true);
    if (!id || id.invalid || id.value !== ID_CLUSTER) return null;
    const size = readVint(clusterBytes, id.length, false);
    if (!size || size.invalid) return null;

    let off = id.length + size.length;
    const end = clusterBytes.length;

    while (off < end) {
      const childId = readVint(clusterBytes, off, true);
      if (!childId || childId.invalid) break;
      const childSize = readVint(clusterBytes, off + childId.length, false);
      if (!childSize || childSize.invalid || childSize.isUnknown) break;

      const dataStart = off + childId.length + childSize.length;
      const dataEnd = dataStart + childSize.value;
      if (dataEnd > end) break;

      if (childId.value === ID_TIMECODE) {
        let tc = 0;
        for (let i = dataStart; i < dataEnd; i++) {
          tc = tc * 256 + clusterBytes[i];
        }
        return tc;
      }
      off = dataEnd;
    }
    return null;
  }

  /**
   * Stateful streaming WebM / EBML reassembler.
   * Mirrors createBoxStreamParser() in fmp4-muxer.js.
   */
  function createWebmStreamParser() {
    let queue = [];
    let queuedBytes = 0;
    let inSegment = false;
    let collectingInit = false;
    let initParts = [];
    let initEmitted = false;

    function peekBytes(n) {
      if (queuedBytes < n) return null;
      if (queue.length > 0 && queue[0].length >= n) {
        return queue[0].subarray(0, n);
      }
      const out = new Uint8Array(n);
      let off = 0;
      for (let i = 0; i < queue.length && off < n; i++) {
        const take = Math.min(queue[i].length, n - off);
        out.set(queue[i].subarray(0, take), off);
        off += take;
      }
      return out;
    }

    function consumeBytes(n) {
      if (n <= 0 || queuedBytes < n) return new Uint8Array(0);
      if (queue.length > 0 && queue[0].length === n) {
        const exact = queue.shift();
        queuedBytes -= n;
        return exact;
      }
      if (queue.length > 0 && queue[0].length > n) {
        const head = queue[0];
        const out = head.subarray(0, n).slice();
        queue[0] = head.subarray(n);
        queuedBytes -= n;
        return out;
      }
      const out = new Uint8Array(n);
      let off = 0;
      while (off < n && queue.length > 0) {
        const head = queue[0];
        const need = n - off;
        if (head.length <= need) {
          out.set(head, off);
          off += head.length;
          queue.shift();
        } else {
          out.set(head.subarray(0, need), off);
          queue[0] = head.subarray(need);
          off += need;
        }
      }
      queuedBytes -= n;
      return out;
    }

    function drainAll() {
      const parts = [];
      if (collectingInit && !initEmitted && initParts.length > 0) {
        for (const p of initParts) parts.push(p);
      }
      for (const q of queue) parts.push(q);
      queue = [];
      queuedBytes = 0;
      initParts = [];
      collectingInit = false;
      return concatBytes(parts);
    }

    function push(chunk) {
      const res = {
        initSegments: [],
        fragments: [],
        fallbackRaw: false,
        rawBytes: null,
      };
      if (!chunk || chunk.length === 0) return res;
      queue.push(chunk);
      queuedBytes += chunk.length;

      while (queuedBytes >= 2) {
        const hdr = peekBytes(Math.min(queuedBytes, 16));
        if (!hdr) break;

        const id = readVint(hdr, 0, true);
        if (!id) break;
        if (id.invalid || id.length > 4) {
          res.fallbackRaw = true;
          res.rawBytes = drainAll();
          return res;
        }

        const size = readVint(hdr, id.length, false);
        if (!size) break; // wait for complete size VINT
        if (size.invalid) {
          res.fallbackRaw = true;
          res.rawBytes = drainAll();
          return res;
        }

        const headerLen = id.length + size.length;

        if (id.value === ID_EBML) {
          if (size.isUnknown) {
            res.fallbackRaw = true;
            res.rawBytes = drainAll();
            return res;
          }
          const totalLen = headerLen + size.value;
          if (queuedBytes < totalLen) break;
          const ebmlBytes = consumeBytes(totalLen);
          initParts = [ebmlBytes];
          collectingInit = true;
          initEmitted = false;
          inSegment = false;
          continue;
        }

        if (id.value === ID_SEGMENT) {
          const segHdr = consumeBytes(headerLen);
          const patched = patchSegmentSizeUnknown(segHdr, id.length, size.length);
          initParts.push(patched);
          inSegment = true;
          collectingInit = true;
          continue;
        }

        if (!inSegment) {
          res.fallbackRaw = true;
          res.rawBytes = drainAll();
          return res;
        }

        if (id.value === ID_CLUSTER) {
          if (collectingInit && !initEmitted && initParts.length > 0) {
            res.initSegments.push({
              initBytes: concatBytes(initParts),
              timescale: 1000,
            });
            initEmitted = true;
            collectingInit = false;
            initParts = [];
          }
          if (size.isUnknown) {
            res.fallbackRaw = true;
            res.rawBytes = drainAll();
            return res;
          }
          const totalLen = headerLen + size.value;
          if (queuedBytes < totalLen) break; // wait for full Cluster!
          const clusterBytes = consumeBytes(totalLen);
          res.fragments.push({
            bytes: clusterBytes,
            decodeTime: extractClusterTimecode(clusterBytes),
          });
          continue;
        }

        // Other Segment child elements (SeekHead, Info, Tracks, Void, Cues, Tags, etc.)
        if (size.isUnknown) {
          res.fallbackRaw = true;
          res.rawBytes = drainAll();
          return res;
        }
        const totalLen = headerLen + size.value;
        if (queuedBytes < totalLen) break;
        const elemBytes = consumeBytes(totalLen);
        if (collectingInit && !initEmitted && id.value !== ID_CUES) {
          initParts.push(elemBytes);
        }
      }

      return res;
    }

    function reset() {
      queue = [];
      queuedBytes = 0;
      inSegment = false;
      collectingInit = false;
      initParts = [];
      initEmitted = false;
    }

    return {
      push,
      reset,
      getPendingBytes: () => {
        let extra = queuedBytes;
        for (const p of initParts) extra += p.length;
        return extra;
      },
    };
  }

  const api = {
    createWebmStreamParser,
    readVint,
    isWebm,
    extractClusterTimecode,
    patchSegmentSizeUnknown,
    concatBytes,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_WEBM__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
