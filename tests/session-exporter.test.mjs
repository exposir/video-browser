import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const FMP4 = require('../src/injected/fmp4-muxer.js');
const RANGE = require('../src/injected/range-downloader.js');
const TRACK = require('../src/injected/track-buffer.js');
const { createSessionExporter } = require('../src/injected/session-exporter.js');

function makeBox(type, payload) {
  const out = new Uint8Array(8 + payload.length);
  new DataView(out.buffer).setUint32(0, out.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(payload, 8);
  return out;
}

function makeFragWithMfhd(seqNum, decodeTime) {
  const mfhdP = new Uint8Array(8);
  new DataView(mfhdP.buffer).setUint32(4, seqNum, false);
  const tfhdP = new Uint8Array(8);
  new DataView(tfhdP.buffer).setUint32(4, 1, false);
  const tfdtP = new Uint8Array(8);
  new DataView(tfdtP.buffer).setUint32(4, decodeTime, false);
  const traf = makeBox('traf', FMP4.concatBytes([makeBox('tfhd', tfhdP), makeBox('tfdt', tfdtP)]));
  const moof = makeBox('moof', FMP4.concatBytes([makeBox('mfhd', mfhdP), traf]));
  return FMP4.concatBytes([moof, makeBox('mdat', new Uint8Array([1, 2, 3, 4]))]);
}

test('session-exporter buildTrackBlobParts sorts by decodeTime and monotonically renumbers single-track fMP4 mfhd', () => {
  const exporter = createSessionExporter({
    FMP4,
    RANGE,
    MSG_FROM_MAIN: 'video-browser-main',
    origFetch: null,
    settings: { autoMuxFmp4: true },
    nowMs: () => 1000,
    sanitizeFilename: (s) => s,
    getPageTitle: () => 'demo',
    getExtensionFromMime: () => 'mp4',
    isSessionReady: () => true,
    getBestRepresentation: TRACK.getBestRepresentation,
    getTrackTotalBytes: TRACK.getTrackTotalBytes,
    getMatchedRangeStreams: () => ({ video: null, audio: null }),
    broadcastState: () => {},
    scheduleStateBroadcast: () => {},
  });

  const initBytes = makeBox('ftyp', new Uint8Array(8));
  const track = {
    isFmp4: true,
    isWebm: false,
    rawChunks: [],
    representations: [
      {
        initBytes,
        totalBytes: 500,
        fragments: [
          { decodeTime: 180000, bytes: makeFragWithMfhd(99, 180000) },
          { decodeTime: 0, bytes: makeFragWithMfhd(42, 0) },
          { decodeTime: 90000, bytes: makeFragWithMfhd(77, 90000) },
        ],
      },
    ],
  };

  const parts = exporter.buildTrackBlobParts(track);
  assert.equal(parts.length, 4);
  const seqs = parts.slice(1).map((b) => {
    const moof = FMP4.parseBoxes(b)[0];
    const mfhd = FMP4.parseBoxes(b, moof.start + 8, moof.end).find((x) => x.type === 'mfhd');
    return new DataView(b.buffer, b.byteOffset + mfhd.start + 12, 4).getUint32(0, false);
  });
  assert.deepEqual(seqs, [1, 2, 3]);
});

test('session-exporter offlineSaveSession routes direct, range, and server-pushed MSE streams cleanly', () => {
  const posted = [];
  const origWindow = globalThis.window;
  const origLocation = globalThis.location;
  globalThis.window = { postMessage: (msg) => posted.push(msg) };
  globalThis.location = { href: 'https://example.test/v' };

  try {
    let matchedStreams = { video: null, audio: null };
    const exporter = createSessionExporter({
      FMP4,
      RANGE,
      MSG_FROM_MAIN: 'video-browser-main',
      origFetch: null,
      settings: { autoMuxFmp4: true },
      nowMs: () => 1000,
      sanitizeFilename: (s) => s,
      getPageTitle: () => 'demo',
      getExtensionFromMime: (m, k) => (m.includes('webm') ? 'webm' : k === 'audio' ? 'm4a' : 'mp4'),
      isSessionReady: () => false,
      getBestRepresentation: TRACK.getBestRepresentation,
      getTrackTotalBytes: TRACK.getTrackTotalBytes,
      getMatchedRangeStreams: () => matchedStreams,
      broadcastState: () => {},
      scheduleStateBroadcast: () => {},
    });

    // 1. Direct stream -> OFFLINE_DOWNLOAD_URLS
    const directSess = { id: 'd1', type: 'direct', srcUrl: 'https://cdn.test/a.mp4', title: 'ClipA', drmProtected: false };
    exporter.offlineSaveSession(directSess);
    assert.equal(posted[0].type, 'OFFLINE_DOWNLOAD_URLS');
    assert.equal(posted[0].payload.items[0].url, 'https://cdn.test/a.mp4');

    // 2. Range MSE stream -> OFFLINE_DOWNLOAD_URLS with full query-range URL
    matchedStreams = {
      video: { mode: 'query-range', templateUrl: 'https://cdn.test/seg?range=0-99', totalLength: 5000, mimeType: 'video/mp4' },
      audio: null,
    };
    const rangeSess = { id: 'm1', type: 'mse', title: 'ClipB', drmProtected: false };
    exporter.offlineSaveSession(rangeSess);
    assert.equal(posted[1].type, 'OFFLINE_DOWNLOAD_URLS');
    assert.ok(posted[1].payload.items[0].url.includes('range=0-4999'));

    // 3. Server-pushed MSE stream -> START_OFFLINE_TAB
    matchedStreams = { video: null, audio: null };
    const sabrSess = { id: 'm2', type: 'mse', pageUrl: 'https://example.test/watch', title: 'ClipC', drmProtected: false };
    exporter.offlineSaveSession(sabrSess);
    assert.equal(posted[2].type, 'START_OFFLINE_TAB');
    assert.equal(posted[2].payload.pageUrl, 'https://example.test/watch');
  } finally {
    if (origWindow === undefined) delete globalThis.window;
    else globalThis.window = origWindow;
    if (origLocation === undefined) delete globalThis.location;
    else globalThis.location = origLocation;
  }
});
