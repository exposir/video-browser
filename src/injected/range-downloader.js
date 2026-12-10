/**
 * Video Browser — Byte-Range Stream Tracker, Active Parallel Downloader & Local Cache Serve-Back.
 *
 * First-principles design:
 * 1. Observes media range requests (both HTTP Range headers and query-param ?range=start-end&clen=total).
 * 2. When the user clicks "立即下载", fetches ONLY the missing byte ranges at full network speed
 *    (zero re-download of already-buffered bytes), muxes/assembles, and saves immediately.
 * 3. Serves already-downloaded byte ranges back to the page's player from RAM at 0ms latency,
 *    accelerating ongoing playback buffering with zero duplicate network requests.
 */
(function initRangeDownloader(globalScope) {
  'use strict';

  const VOLATILE_QUERY_PARAMS = new Set([
    'range',
    'rn',
    'rbuf',
    'ump',
    'srfvp',
    'alr',
    'sq',
  ]);

  function parseContentRange(header) {
    if (!header || typeof header !== 'string') return null;
    const m = header.match(/bytes\s+(\d+)-(\d+)\/(\d+|\*)/i);
    if (!m) return null;
    const start = Number(m[1]);
    const end = Number(m[2]);
    const total = m[3] === '*' ? null : Number(m[3]);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
    return {
      start,
      end,
      total: Number.isFinite(total) && total > 0 ? total : null,
    };
  }

  function parseRangeHeader(header) {
    if (!header || typeof header !== 'string') return null;
    const m = header.match(/bytes=(\d+)-(\d*)/i);
    if (!m) return null;
    const start = Number(m[1]);
    const end = m[2] !== '' ? Number(m[2]) : null;
    if (!Number.isFinite(start)) return null;
    if (end != null && (!Number.isFinite(end) || end < start)) return null;
    return { start, end };
  }

  function parseQueryRange(urlStr) {
    try {
      const u = new URL(urlStr, typeof location !== 'undefined' ? location.href : 'https://localhost/');
      const rangeParam = u.searchParams.get('range');
      const clenParam = u.searchParams.get('clen');
      const mimeParam = u.searchParams.get('mime');
      const itagParam = u.searchParams.get('itag');

      let range = null;
      if (rangeParam) {
        const m = rangeParam.match(/^(\d+)-(\d+)$/);
        if (m) {
          const start = Number(m[1]);
          const end = Number(m[2]);
          if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
            range = { start, end };
          }
        }
      }

      const clen = clenParam && /^\d+$/.test(clenParam) ? Number(clenParam) : null;

      // Build stable streamKey by removing volatile per-chunk query params
      const keyUrl = new URL(u.toString());
      for (const p of VOLATILE_QUERY_PARAMS) {
        keyUrl.searchParams.delete(p);
      }
      keyUrl.searchParams.sort();

      return {
        streamKey: keyUrl.toString(),
        range,
        clen: clen && clen > 0 ? clen : null,
        mime: mimeParam || null,
        itag: itagParam || null,
        hasQueryRange: Boolean(range),
      };
    } catch (_err) {
      return null;
    }
  }

  function buildQueryRangeUrl(templateUrl, start, end) {
    const u = new URL(templateUrl, typeof location !== 'undefined' ? location.href : 'https://localhost/');
    u.searchParams.set('range', `${start}-${end}`);
    u.searchParams.delete('rbuf');
    return u.toString();
  }

  /**
   * Non-overlapping sorted byte-range buffer.
   * Supports O(log N) / linear-small merge, missing-range calculation, and exact slice serve-back.
   */
  class RangeBuffer {
    constructor() {
      // Sorted, non-overlapping entries: { start, end, bytes } where end = start + bytes.length - 1
      this.chunks = [];
      this.coveredBytes = 0;
    }

    add(start, data) {
      if (!Number.isFinite(start) || start < 0 || !data || data.length === 0) return 0;
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
      const end = start + bytes.length - 1;

      // Fast path: strictly after last chunk
      if (this.chunks.length === 0 || start > this.chunks[this.chunks.length - 1].end) {
        this.chunks.push({ start, end, bytes });
        this.coveredBytes += bytes.length;
        return bytes.length;
      }

      // Compute non-overlapping sub-slices against existing chunks
      let cursor = start;
      const toInsert = [];
      for (let i = 0; i < this.chunks.length && cursor <= end; i++) {
        const c = this.chunks[i];
        if (c.end < cursor) continue;
        if (c.start > end) break;
        if (c.start > cursor) {
          const gapEnd = Math.min(c.start - 1, end);
          const slice = bytes.subarray(cursor - start, gapEnd - start + 1).slice();
          toInsert.push({ start: cursor, end: gapEnd, bytes: slice });
        }
        cursor = Math.max(cursor, c.end + 1);
      }
      if (cursor <= end) {
        const slice = bytes.subarray(cursor - start, end - start + 1).slice();
        toInsert.push({ start: cursor, end, bytes: slice });
      }

      if (toInsert.length === 0) return 0;

      let added = 0;
      for (const item of toInsert) {
        this.chunks.push(item);
        added += item.bytes.length;
      }
      this.chunks.sort((a, b) => a.start - b.start);
      this.coveredBytes += added;
      return added;
    }

    getCoveredBytes() {
      return this.coveredBytes;
    }

    getMissingRanges(totalLength, chunkSize = 2 * 1024 * 1024) {
      if (!Number.isFinite(totalLength) || totalLength <= 0) return [];
      const gaps = [];
      let cursor = 0;
      for (const c of this.chunks) {
        if (c.start > cursor) {
          gaps.push({ start: cursor, end: Math.min(c.start - 1, totalLength - 1) });
        }
        cursor = Math.max(cursor, c.end + 1);
        if (cursor >= totalLength) break;
      }
      if (cursor < totalLength) {
        gaps.push({ start: cursor, end: totalLength - 1 });
      }

      const split = [];
      const step = Math.max(64 * 1024, chunkSize);
      for (const g of gaps) {
        let s = g.start;
        while (s <= g.end) {
          const e = Math.min(s + step - 1, g.end);
          split.push({ start: s, end: e });
          s = e + 1;
        }
      }
      return split;
    }

    /**
     * If [start, end] is 100% covered in RAM, return a contiguous Uint8Array slice.
     * Otherwise return null.
     */
    readRange(start, end) {
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || this.chunks.length === 0) {
        return null;
      }
      const needed = end - start + 1;
      const parts = [];
      let cursor = start;

      for (let i = 0; i < this.chunks.length && cursor <= end; i++) {
        const c = this.chunks[i];
        if (c.end < cursor) continue;
        if (c.start > cursor) return null; // gap!
        const takeEnd = Math.min(c.end, end);
        const offset = cursor - c.start;
        const len = takeEnd - cursor + 1;
        parts.push(c.bytes.subarray(offset, offset + len));
        cursor = takeEnd + 1;
      }

      if (cursor <= end) return null;
      if (parts.length === 1) return parts[0].slice();

      const out = new Uint8Array(needed);
      let pos = 0;
      for (const p of parts) {
        out.set(p, pos);
        pos += p.length;
      }
      return out;
    }

    isComplete(totalLength) {
      if (!Number.isFinite(totalLength) || totalLength <= 0) return false;
      return this.getMissingRanges(totalLength).length === 0;
    }

    toBlobParts(totalLength) {
      if (!Number.isFinite(totalLength) || totalLength <= 0) {
        return this.chunks.map((c) => c.bytes);
      }
      const parts = [];
      for (const c of this.chunks) {
        if (c.start >= totalLength) break;
        if (c.end < totalLength) {
          parts.push(c.bytes);
        } else {
          parts.push(c.bytes.subarray(0, totalLength - c.start));
        }
      }
      return parts;
    }

    toUint8Array(totalLength) {
      const parts = this.toBlobParts(totalLength);
      let total = 0;
      for (const p of parts) total += p.length;
      const out = new Uint8Array(total);
      let offset = 0;
      for (const p of parts) {
        out.set(p, offset);
        offset += p.length;
      }
      return out;
    }

    clear() {
      this.chunks = [];
      this.coveredBytes = 0;
    }
  }

  /**
   * Actively fetch all missing byte ranges of a RangeStream in parallel.
   * Each downloaded chunk is immediately inserted into stream.buffer so the page player
   * can read it at 0ms latency via local serve-back.
   */
  async function downloadStreamComplete(stream, opts = {}) {
    const fetchImpl = opts.fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetchImpl) throw new Error('fetch unavailable');
    if (!stream || !stream.totalLength || stream.totalLength <= 0) {
      throw new Error('stream totalLength unknown');
    }

    const chunkSize = opts.chunkSize || 2 * 1024 * 1024;
    const concurrency = Math.max(1, Math.min(6, opts.concurrency || 3));
    const signal = opts.signal;
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;

    const missing = stream.buffer.getMissingRanges(stream.totalLength, chunkSize);
    if (missing.length === 0) {
      if (onProgress) {
        onProgress({
          loadedBytes: stream.buffer.getCoveredBytes(),
          totalBytes: stream.totalLength,
          speedBps: 0,
        });
      }
      return stream.buffer;
    }

    let nextIdx = 0;
    let sessionDownloaded = 0;
    const startedAt = Date.now();
    let lastReportAt = 0;

    function report(force) {
      if (!onProgress) return;
      const now = Date.now();
      if (!force && now - lastReportAt < 180) return;
      lastReportAt = now;
      const elapsedSec = Math.max(0.05, (now - startedAt) / 1000);
      onProgress({
        loadedBytes: stream.buffer.getCoveredBytes(),
        totalBytes: stream.totalLength,
        speedBps: Math.round(sessionDownloaded / elapsedSec),
      });
    }

    report(true);

    async function fetchOneRange(item) {
      const maxAttempts = 3;
      let lastErr = null;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (signal && signal.aborted) {
          throw new DOMException('Download cancelled', 'AbortError');
        }
        try {
          let url = stream.templateUrl;
          const headers = { ...(stream.requestHeaders || {}) };
          if (stream.mode === 'query-range') {
            url = buildQueryRangeUrl(stream.templateUrl, item.start, item.end);
            delete headers.Range;
            delete headers.range;
          } else {
            headers.Range = `bytes=${item.start}-${item.end}`;
          }

          const resp = await fetchImpl(url, {
            method: 'GET',
            headers,
            credentials: stream.credentials || 'include',
            signal,
          });
          if (!resp.ok && resp.status !== 206) {
            throw new Error(`HTTP ${resp.status}`);
          }
          const buf = await resp.arrayBuffer();
          const bytes = new Uint8Array(buf);
          if (bytes.length === 0) {
            throw new Error('empty range response');
          }
          stream.buffer.add(item.start, bytes);
          sessionDownloaded += bytes.length;
          report(false);
          return;
        } catch (err) {
          if (signal && signal.aborted) throw err;
          lastErr = err;
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 250 * attempt));
          }
        }
      }
      throw lastErr || new Error('range fetch failed');
    }

    async function worker() {
      while (true) {
        if (signal && signal.aborted) return;
        const idx = nextIdx++;
        if (idx >= missing.length) return;
        await fetchOneRange(missing[idx]);
      }
    }

    const workers = [];
    const count = Math.min(concurrency, missing.length);
    for (let i = 0; i < count; i++) workers.push(worker());
    await Promise.all(workers);

    if (signal && signal.aborted) {
      throw new DOMException('Download cancelled', 'AbortError');
    }

    report(true);
    return stream.buffer;
  }

  const api = {
    parseContentRange,
    parseRangeHeader,
    parseQueryRange,
    buildQueryRangeUrl,
    RangeBuffer,
    downloadStreamComplete,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.__VB_RANGE__ = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
