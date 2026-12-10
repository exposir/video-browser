/**
 * Production pure-JS ISO BMFF (fMP4) inspector & single-file muxer.
 *
 * Responsibilities:
 * 1. Parse top-level & nested MP4 boxes (ftyp, moov, moof, mdat, sidx, styp, etc.).
 * 2. Distinguish initialization segments (ftyp/moov) from media fragments (moof+mdat).
 * 3. Extract Track Fragment Decode Time (tfdt) & timescale for seek/re-buffer deduplication.
 * 4. Detect initialization segment changes (ABR quality switches) via byte comparison.
 * 5. Merge separate fMP4 video + audio tracks into one standards-compliant fragmented MP4:
 *    - Rewrites track_ID in tkhd, trex, and tfhd (video=1, audio=2)
 *    - Updates mvhd.next_track_ID = 3
 *    - Interleaves moof+mdat fragments by decode timestamp
 *    - Renumbers mfhd sequence_number monotonically (1..N) for strict players (QuickTime/Safari)
 */
(function initFmp4Muxer(globalScope) {
  'use strict';

  const CONTAINER_BOXES = new Set(['moov', 'trak', 'mvex', 'moof', 'traf']);

  function readUint32(bytes, offset) {
    return (
      ((bytes[offset] << 24) >>> 0) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]
    ) >>> 0;
  }

  function writeUint32(bytes, offset, value) {
    bytes[offset] = (value >>> 24) & 0xff;
    bytes[offset + 1] = (value >>> 16) & 0xff;
    bytes[offset + 2] = (value >>> 8) & 0xff;
    bytes[offset + 3] = value & 0xff;
  }

  function readUint64AsNumber(bytes, offset) {
    const hi = readUint32(bytes, offset);
    const lo = readUint32(bytes, offset + 4);
    return hi * 4294967296 + lo;
  }

  function readBoxType(bytes, offset) {
    return String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
  }

  function bytesEqual(a, b) {
    if (a === b) return true;
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function parseBoxes(bytes, start = 0, end = bytes.length) {
    const boxes = [];
    let offset = start;
    while (offset + 8 <= end) {
      let size = readUint32(bytes, offset);
      const type = readBoxType(bytes, offset + 4);
      let headerSize = 8;

      if (size === 1) {
        if (offset + 16 > end) break;
        size = readUint64AsNumber(bytes, offset + 8);
        headerSize = 16;
      } else if (size === 0) {
        size = end - offset;
      }

      if (size < headerSize || offset + size > end) {
        break;
      }

      boxes.push({
        type,
        start: offset,
        end: offset + size,
        headerSize,
        size,
      });
      offset += size;
    }
    return boxes;
  }

  function findChildBox(bytes, parentBox, targetType) {
    const children = parseBoxes(
      bytes,
      parentBox.start + parentBox.headerSize,
      parentBox.end
    );
    return children.find((b) => b.type === targetType) || null;
  }

  function findChildBoxes(bytes, parentBox, targetType) {
    const children = parseBoxes(
      bytes,
      parentBox.start + parentBox.headerSize,
      parentBox.end
    );
    return children.filter((b) => b.type === targetType);
  }

  function extractMoofDecodeTime(bytes, moofBox) {
    const traf = findChildBox(bytes, moofBox, 'traf');
    if (!traf) return null;
    const tfdt = findChildBox(bytes, traf, 'tfdt');
    if (!tfdt) return null;

    const payloadStart = tfdt.start + tfdt.headerSize;
    if (payloadStart + 8 > tfdt.end) return null;

    const version = bytes[payloadStart];
    if (version === 1) {
      if (payloadStart + 12 > tfdt.end) return null;
      return readUint64AsNumber(bytes, payloadStart + 4);
    }
    return readUint32(bytes, payloadStart + 4);
  }

  function extractTimescale(bytes, moovBox) {
    const trak = findChildBox(bytes, moovBox, 'trak');
    if (!trak) return 1;
    const mdia = findChildBox(bytes, trak, 'mdia');
    if (!mdia) return 1;
    const mdhd = findChildBox(bytes, mdia, 'mdhd');
    if (!mdhd) return 1;

    const p = mdhd.start + mdhd.headerSize;
    if (p + 20 > mdhd.end) return 1;
    const version = bytes[p];
    const timescaleOffset = version === 1 ? p + 20 : p + 12;
    if (timescaleOffset + 4 > mdhd.end) return 1;
    const ts = readUint32(bytes, timescaleOffset);
    return ts > 0 ? ts : 1;
  }

  function isIsoBmff(bytes) {
    if (!bytes || bytes.length < 8) return false;
    const boxes = parseBoxes(bytes);
    if (boxes.length === 0) return false;
    const known = new Set(['ftyp', 'styp', 'moov', 'moof', 'mdat', 'sidx', 'free', 'emsg']);
    return boxes.some((b) => known.has(b.type));
  }

  function inspectChunk(bytes) {
    const boxes = parseBoxes(bytes);
    const initParts = [];
    const fragments = [];
    let timescale = null;

    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.type === 'ftyp' || box.type === 'moov') {
        initParts.push(bytes.slice(box.start, box.end));
        if (box.type === 'moov') {
          timescale = extractTimescale(bytes, box);
        }
      } else if (box.type === 'moof') {
        const decodeTime = extractMoofDecodeTime(bytes, box);
        let end = box.end;
        let j = i + 1;
        while (j < boxes.length && (boxes[j].type === 'free' || boxes[j].type === 'emsg')) {
          end = boxes[j].end;
          j++;
        }
        if (j < boxes.length && boxes[j].type === 'mdat') {
          end = boxes[j].end;
          i = j;
        }
        fragments.push({
          decodeTime,
          bytes: bytes.slice(box.start, end),
        });
      }
    }

    return {
      isFmp4: initParts.length > 0 || fragments.length > 0,
      initBytes: initParts.length > 0 ? concatBytes(initParts) : null,
      timescale,
      fragments,
    };
  }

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

  function wrapBox(type, payload) {
    const out = new Uint8Array(8 + payload.length);
    writeUint32(out, 0, out.length);
    out[4] = type.charCodeAt(0);
    out[5] = type.charCodeAt(1);
    out[6] = type.charCodeAt(2);
    out[7] = type.charCodeAt(3);
    out.set(payload, 8);
    return out;
  }

  function rewriteTrakTrackId(trakBytes, newTrackId) {
    const copy = trakBytes.slice();
    const boxes = parseBoxes(copy);
    if (boxes.length !== 1 || boxes[0].type !== 'trak') return copy;
    const tkhd = findChildBox(copy, boxes[0], 'tkhd');
    if (tkhd) {
      const p = tkhd.start + tkhd.headerSize;
      const version = copy[p];
      const trackIdOffset = version === 1 ? p + 4 + 16 : p + 4 + 8;
      if (trackIdOffset + 4 <= tkhd.end) {
        writeUint32(copy, trackIdOffset, newTrackId);
      }
    }
    return copy;
  }

  function rewriteTrexTrackId(trexBytes, newTrackId) {
    const copy = trexBytes.slice();
    const boxes = parseBoxes(copy);
    if (boxes.length !== 1 || boxes[0].type !== 'trex') return copy;
    const p = boxes[0].start + boxes[0].headerSize;
    if (p + 8 <= boxes[0].end) {
      writeUint32(copy, p + 4, newTrackId);
    }
    return copy;
  }

  /**
   * Rewrite track_ID in all traf->tfhd boxes and optionally sequence_number in mfhd.
   */
  function rewriteFragmentHeaders(fragmentBytes, newTrackId, sequenceNumber) {
    const copy = fragmentBytes.slice();
    const boxes = parseBoxes(copy);
    for (const box of boxes) {
      if (box.type !== 'moof') continue;
      if (typeof sequenceNumber === 'number') {
        const mfhd = findChildBox(copy, box, 'mfhd');
        if (mfhd) {
          const p = mfhd.start + mfhd.headerSize;
          // FullBox header (4) + sequence_number (4)
          if (p + 8 <= mfhd.end) {
            writeUint32(copy, p + 4, sequenceNumber);
          }
        }
      }
      if (typeof newTrackId === 'number') {
        const trafs = findChildBoxes(copy, box, 'traf');
        for (const traf of trafs) {
          const tfhd = findChildBox(copy, traf, 'tfhd');
          if (tfhd) {
            const p = tfhd.start + tfhd.headerSize;
            if (p + 8 <= tfhd.end) {
              writeUint32(copy, p + 4, newTrackId);
            }
          }
        }
      }
    }
    return copy;
  }

  function mergeInitSegments(videoInitBytes, audioInitBytes) {
    const vBoxes = parseBoxes(videoInitBytes);
    const aBoxes = parseBoxes(audioInitBytes);

    const vFtyp = vBoxes.find((b) => b.type === 'ftyp');
    const vMoov = vBoxes.find((b) => b.type === 'moov');
    const aMoov = aBoxes.find((b) => b.type === 'moov');

    if (!vMoov || !aMoov) {
      throw new Error('Missing moov box in video or audio init segment');
    }

    const vMvhd = findChildBox(videoInitBytes, vMoov, 'mvhd');
    const vTrak = findChildBox(videoInitBytes, vMoov, 'trak');
    const aTrak = findChildBox(audioInitBytes, aMoov, 'trak');
    if (!vMvhd || !vTrak || !aTrak) {
      throw new Error('Missing mvhd or trak box in init segment');
    }

    const mvhdBytes = videoInitBytes.slice(vMvhd.start, vMvhd.end);
    const mvhdPayloadStart = vMvhd.headerSize;
    const mvhdVersion = mvhdBytes[mvhdPayloadStart];
    if (mvhdBytes.length >= mvhdPayloadStart + (mvhdVersion === 1 ? 112 : 100)) {
      writeUint32(mvhdBytes, mvhdBytes.length - 4, 3);
    }

    const vTrakRewritten = rewriteTrakTrackId(
      videoInitBytes.slice(vTrak.start, vTrak.end),
      1
    );
    const aTrakRewritten = rewriteTrakTrackId(
      audioInitBytes.slice(aTrak.start, aTrak.end),
      2
    );

    const vMvex = findChildBox(videoInitBytes, vMoov, 'mvex');
    const aMvex = findChildBox(audioInitBytes, aMoov, 'mvex');
    const mvexChildren = [];

    if (vMvex) {
      const mehd = findChildBox(videoInitBytes, vMvex, 'mehd');
      if (mehd) mvexChildren.push(videoInitBytes.slice(mehd.start, mehd.end));
      const vTrex = findChildBox(videoInitBytes, vMvex, 'trex');
      if (vTrex) {
        mvexChildren.push(
          rewriteTrexTrackId(videoInitBytes.slice(vTrex.start, vTrex.end), 1)
        );
      }
    }
    if (aMvex) {
      const aTrex = findChildBox(audioInitBytes, aMvex, 'trex');
      if (aTrex) {
        mvexChildren.push(
          rewriteTrexTrackId(audioInitBytes.slice(aTrex.start, aTrex.end), 2)
        );
      }
    }

    const moovChildren = [mvhdBytes, vTrakRewritten, aTrakRewritten];
    if (mvexChildren.length > 0) {
      moovChildren.push(wrapBox('mvex', concatBytes(mvexChildren)));
    }
    const mergedMoov = wrapBox('moov', concatBytes(moovChildren));

    const parts = [];
    if (vFtyp) {
      parts.push(videoInitBytes.slice(vFtyp.start, vFtyp.end));
    }
    parts.push(mergedMoov);
    return concatBytes(parts);
  }

  function muxFmp4Tracks(videoTrack, audioTrack) {
    const mergedInit = mergeInitSegments(videoTrack.initBytes, audioTrack.initBytes);
    const vTs = videoTrack.timescale || 1;
    const aTs = audioTrack.timescale || 1;

    const timeline = [];
    videoTrack.fragments.forEach((frag, idx) => {
      timeline.push({
        timeSec: frag.decodeTime != null ? frag.decodeTime / vTs : idx,
        order: 0,
        idx,
        trackId: 1,
        bytes: frag.bytes,
      });
    });
    audioTrack.fragments.forEach((frag, idx) => {
      timeline.push({
        timeSec: frag.decodeTime != null ? frag.decodeTime / aTs : idx,
        order: 1,
        idx,
        trackId: 2,
        bytes: frag.bytes,
      });
    });

    timeline.sort((a, b) => {
      if (a.timeSec !== b.timeSec) return a.timeSec - b.timeSec;
      if (a.order !== b.order) return a.order - b.order;
      return a.idx - b.idx;
    });

    const out = [mergedInit];
    for (let i = 0; i < timeline.length; i++) {
      const item = timeline[i];
      out.push(rewriteFragmentHeaders(item.bytes, item.trackId, i + 1));
    }
    return out;
  }


  function isValidFourCC(b0, b1, b2, b3) {
    return (
      b0 >= 0x20 && b0 <= 0x7e &&
      b1 >= 0x20 && b1 <= 0x7e &&
      b2 >= 0x20 && b2 <= 0x7e &&
      b3 >= 0x20 && b3 <= 0x7e
    );
  }

  /**
   * Stateful streaming ISO BMFF box reassembler.
   * Handles arbitrary sub-box chunking (e.g., YouTube/SABR splitting moov/moof/mdat
   * across multiple SourceBuffer.appendBuffer() calls) with ZERO dropped bytes.
   */
  function createBoxStreamParser() {
    let queue = [];
    let queuedBytes = 0;
    let pendingFtyp = null;
    let pendingMoof = null;
    let pendingBetween = [];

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
      const all = concatBytes(queue);
      queue = [];
      queuedBytes = 0;
      return all;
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

      while (queuedBytes >= 8) {
        const hdr = peekBytes(8);
        if (!hdr) break;
        if (!isValidFourCC(hdr[4], hdr[5], hdr[6], hdr[7])) {
          // Not a valid ISO BMFF box boundary (e.g., WebM EBML) -> hand back raw bytes
          res.fallbackRaw = true;
          res.rawBytes = drainAll();
          return res;
        }

        let boxSize = readUint32(hdr, 0);
        const type = String.fromCharCode(hdr[4], hdr[5], hdr[6], hdr[7]);
        let headerLen = 8;

        if (boxSize === 1) {
          if (queuedBytes < 16) break; // wait for 64-bit largesize
          const hdr16 = peekBytes(16);
          boxSize = readUint64AsNumber(hdr16, 8);
          headerLen = 16;
        }

        if (boxSize < headerLen || !Number.isFinite(boxSize)) {
          res.fallbackRaw = true;
          res.rawBytes = drainAll();
          return res;
        }

        // Wait until the FULL box has arrived across appendBuffer() calls!
        if (queuedBytes < boxSize) {
          break;
        }

        const boxBytes = consumeBytes(boxSize);
        if (type === 'ftyp') {
          pendingFtyp = boxBytes;
          pendingMoof = null;
          pendingBetween = [];
        } else if (type === 'moov') {
          const initBytes = pendingFtyp ? concatBytes([pendingFtyp, boxBytes]) : boxBytes;
          pendingFtyp = null;
          pendingMoof = null;
          pendingBetween = [];
          res.initSegments.push({
            initBytes,
            timescale: extractTimescale(boxBytes, { start: 0, headerSize: headerLen, end: boxBytes.length }) || 1,
          });
        } else if (type === 'moof') {
          pendingMoof = boxBytes;
          pendingBetween = [];
        } else if (type === 'mdat') {
          if (pendingMoof) {
            const moof = pendingMoof;
            const between = pendingBetween;
            pendingMoof = null;
            pendingBetween = [];
            const parts = between.length > 0 ? [moof, ...between, boxBytes] : [moof, boxBytes];
            res.fragments.push({
              bytes: concatBytes(parts),
              decodeTime: extractMoofDecodeTime(moof, parseBoxes(moof)[0]),
            });
          }
        } else if (pendingMoof) {
          // Preserve intervening boxes (free/emsg/uuid/skip) between moof and mdat
          // so default-base-is-moof trun.data_offset stays byte-accurate!
          pendingBetween.push(boxBytes);
        }
        // Ignore top-level styp, sidx, free, skip, emsg, prft, mfra outside moof..mdat
      }

      return res;
    }

    function reset() {
      queue = [];
      queuedBytes = 0;
      pendingFtyp = null;
      pendingMoof = null;
      pendingBetween = [];
    }

    return {
      push,
      reset,
      getPendingBytes: () => {
        let extra = queuedBytes;
        if (pendingFtyp) extra += pendingFtyp.length;
        if (pendingMoof) extra += pendingMoof.length;
        for (const b of pendingBetween) extra += b.length;
        return extra;
      },
    };
  }

  const api = {
    createBoxStreamParser,
    parseBoxes,
    bytesEqual,
    isIsoBmff,
    inspectChunk,
    mergeInitSegments,
    muxFmp4Tracks,
    rewriteFragmentHeaders,
    concatBytes,
    CONTAINER_BOXES,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_FMP4__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
