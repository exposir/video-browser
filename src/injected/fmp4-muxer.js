/**
 * Lightweight pure-JS ISO BMFF (fMP4) inspector & single-file muxer.
 *
 * Responsibilities:
 * 1. Parse top-level MP4 boxes (ftyp, moov, moof, mdat, sidx, styp, etc.).
 * 2. Distinguish initialization segments (ftyp/moov) from media fragments (moof+mdat).
 * 3. Extract Track Fragment Decode Time (tfdt) for seek/re-buffer deduplication.
 * 4. Merge separate fMP4 video + audio tracks into one playable fragmented MP4
 *    without issuing any extra network requests or requiring ffmpeg/wasm.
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

  /**
   * Parse top-level boxes within [start, end).
   * Returns array of { type, start, end, headerSize, size }.
   */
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

  /**
   * Extract baseMediaDecodeTime from a moof box (returns null if absent).
   */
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

  /**
   * Extract timescale from a moov box (mdhd inside trak -> mdia -> mdhd).
   */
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

  /**
   * Check whether a byte buffer looks like ISO BMFF (fMP4).
   */
  function isIsoBmff(bytes) {
    if (!bytes || bytes.length < 8) return false;
    const boxes = parseBoxes(bytes);
    if (boxes.length === 0) return false;
    const known = new Set(['ftyp', 'styp', 'moov', 'moof', 'mdat', 'sidx', 'free', 'emsg']);
    return boxes.some((b) => known.has(b.type));
  }

  /**
   * Inspect an appended chunk and split out:
   * - initBytes (ftyp + moov if present)
   * - fragments: [{ decodeTime, bytes }] for each moof + mdat pair
   */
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
        // Pair with the immediately following mdat (allowing optional free/emsg between)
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

  /**
   * Rewrite track_ID inside a cloned trak box (tkhd).
   */
  function rewriteTrakTrackId(trakBytes, newTrackId) {
    const copy = trakBytes.slice();
    const boxes = parseBoxes(copy);
    if (boxes.length !== 1 || boxes[0].type !== 'trak') return copy;
    const tkhd = findChildBox(copy, boxes[0], 'tkhd');
    if (tkhd) {
      const p = tkhd.start + tkhd.headerSize;
      const version = copy[p];
      // FullBox header (4) + creation_time + modification_time
      const trackIdOffset = version === 1 ? p + 4 + 16 : p + 4 + 8;
      if (trackIdOffset + 4 <= tkhd.end) {
        writeUint32(copy, trackIdOffset, newTrackId);
      }
    }
    return copy;
  }

  /**
   * Rewrite track_ID inside a cloned trex box.
   */
  function rewriteTrexTrackId(trexBytes, newTrackId) {
    const copy = trexBytes.slice();
    const boxes = parseBoxes(copy);
    if (boxes.length !== 1 || boxes[0].type !== 'trex') return copy;
    const p = boxes[0].start + boxes[0].headerSize;
    // FullBox header (4) + track_ID (4)
    if (p + 8 <= boxes[0].end) {
      writeUint32(copy, p + 4, newTrackId);
    }
    return copy;
  }

  /**
   * Rewrite track_ID inside all traf -> tfhd boxes of a moof+mdat fragment.
   */
  function rewriteFragmentTrackId(fragmentBytes, newTrackId) {
    const copy = fragmentBytes.slice();
    const boxes = parseBoxes(copy);
    for (const box of boxes) {
      if (box.type !== 'moof') continue;
      const trafs = findChildBoxes(copy, box, 'traf');
      for (const traf of trafs) {
        const tfhd = findChildBox(copy, traf, 'tfhd');
        if (tfhd) {
          const p = tfhd.start + tfhd.headerSize;
          // FullBox header (4) + track_ID (4)
          if (p + 8 <= tfhd.end) {
            writeUint32(copy, p + 4, newTrackId);
          }
        }
      }
    }
    return copy;
  }

  /**
   * Build a merged ftyp + moov init segment from video init + audio init.
   * Assigns video track_ID = 1, audio track_ID = 2.
   */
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

    // Clone mvhd and set next_track_ID = 3
    const mvhdBytes = videoInitBytes.slice(vMvhd.start, vMvhd.end);
    const mvhdPayloadStart = vMvhd.headerSize;
    const mvhdVersion = mvhdBytes[mvhdPayloadStart];
    // next_track_ID is always the last 4 bytes of mvhd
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

    // Combine mvex (mehd optional + trex for both tracks)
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

  /**
   * Mux two fMP4 tracks into a single Uint8Array[].
   * Each track: { initBytes: Uint8Array, timescale: number, fragments: [{ decodeTime, bytes }] }
   * Returns an array of Uint8Array chunks suitable for `new Blob(parts, { type: 'video/mp4' })`.
   */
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
        bytes: rewriteFragmentTrackId(frag.bytes, 1),
      });
    });
    audioTrack.fragments.forEach((frag, idx) => {
      timeline.push({
        timeSec: frag.decodeTime != null ? frag.decodeTime / aTs : idx,
        order: 1,
        idx,
        bytes: rewriteFragmentTrackId(frag.bytes, 2),
      });
    });

    timeline.sort((a, b) => {
      if (a.timeSec !== b.timeSec) return a.timeSec - b.timeSec;
      if (a.order !== b.order) return a.order - b.order;
      return a.idx - b.idx;
    });

    return [mergedInit, ...timeline.map((item) => item.bytes)];
  }

  const api = {
    parseBoxes,
    isIsoBmff,
    inspectChunk,
    mergeInitSegments,
    muxFmp4Tracks,
    concatBytes,
    CONTAINER_BOXES,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_FMP4__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
