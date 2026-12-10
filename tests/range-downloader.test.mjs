import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rd = require('../src/injected/range-downloader.js');

test('RangeBuffer deduplicates overlapping inserts, computes missing gaps, and serves exact slices', () => {
  const buf = new rd.RangeBuffer();
  const full = new Uint8Array(100);
  for (let i = 0; i < 100; i++) full[i] = i;

  // Insert [0..29], then overlapping [20..49] -> should only add 20 new bytes
  assert.equal(buf.add(0, full.subarray(0, 30)), 30);
  assert.equal(buf.add(20, full.subarray(20, 50)), 20);
  assert.equal(buf.getCoveredBytes(), 50);

  // Insert [70..99] -> leaves gap [50..69]
  assert.equal(buf.add(70, full.subarray(70, 100)), 30);
  assert.equal(buf.getCoveredBytes(), 80);

  const missing = buf.getMissingRanges(100, 1000);
  assert.deepEqual(missing, [{ start: 50, end: 69 }]);

  // Serving a covered range [10..44] succeeds with exact bytes
  const hit = buf.readRange(10, 44);
  assert.ok(hit);
  assert.equal(hit.length, 35);
  assert.equal(hit[0], 10);
  assert.equal(hit[34], 44);

  // Serving across gap [40..60] returns null
  assert.equal(buf.readRange(40, 60), null);

  // Fill gap -> complete
  assert.equal(buf.add(50, full.subarray(50, 70)), 20);
  assert.equal(buf.isComplete(100), true);
  assert.deepEqual(buf.toUint8Array(100), full);
});

test('parseQueryRange normalizes volatile YouTube params into a stable streamKey', () => {
  const u1 = 'https://rr1.googlevideo.com/videoplayback?itag=248&clen=5000000&mime=video%2Fwebm&range=0-131071&rn=1&rbuf=0&id=abc';
  const u2 = 'https://rr1.googlevideo.com/videoplayback?id=abc&mime=video%2Fwebm&itag=248&clen=5000000&range=131072-262143&rn=2&rbuf=5000';
  const p1 = rd.parseQueryRange(u1);
  const p2 = rd.parseQueryRange(u2);
  assert.equal(p1.streamKey, p2.streamKey);
  assert.deepEqual(p1.range, { start: 0, end: 131071 });
  assert.deepEqual(p2.range, { start: 131072, end: 262143 });
  assert.equal(p1.clen, 5000000);
});

test('downloadStreamComplete fetches ONLY missing byte ranges (query-range & header-range)', async () => {
  const fullData = new Uint8Array(200 * 1024);
  for (let i = 0; i < fullData.length; i++) fullData[i] = i & 0xff;

  const requestedRanges = [];
  const mockFetch = async (url, opts) => {
    const u = new URL(url);
    const qRange = u.searchParams.get('range');
    let s, e;
    if (qRange) {
      [s, e] = qRange.split('-').map(Number);
    } else {
      const m = opts.headers.Range.match(/bytes=(\d+)-(\d+)/);
      s = Number(m[1]);
      e = Number(m[2]);
    }
    requestedRanges.push([s, e]);
    const slice = fullData.subarray(s, e + 1);
    return {
      ok: true,
      status: qRange ? 200 : 206,
      arrayBuffer: async () => slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength),
    };
  };

  // Pre-seed first 50KB (as if player already buffered it)
  const buf = new rd.RangeBuffer();
  buf.add(0, fullData.subarray(0, 50 * 1024));

  const stream = {
    templateUrl: 'https://cdn.example.test/videoplayback?itag=137&clen=' + fullData.length + '&range=0-51199',
    mode: 'query-range',
    totalLength: fullData.length,
    buffer: buf,
    requestHeaders: {},
    credentials: 'include',
  };

  await rd.downloadStreamComplete(stream, {
    fetchImpl: mockFetch,
    chunkSize: 64 * 1024,
    concurrency: 2,
  });

  // Must never re-request [0..51199]
  assert.ok(requestedRanges.every(([s]) => s >= 50 * 1024));
  assert.equal(buf.isComplete(fullData.length), true);
  assert.deepEqual(buf.toUint8Array(fullData.length), fullData);
});
