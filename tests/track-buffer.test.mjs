import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const FMP4 = require('../src/injected/fmp4-muxer.js');
const WEBM = require('../src/injected/webm-parser.js');
const TRACK = require('../src/injected/track-buffer.js');

function makeBox(type, payload) {
  const out = new Uint8Array(8 + payload.length);
  new DataView(out.buffer).setUint32(0, out.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(payload, 8);
  return out;
}

function makeInit(trackId, timescale) {
  const ftyp = makeBox('ftyp', new Uint8Array([0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 1]));
  const mdhdP = new Uint8Array(24);
  new DataView(mdhdP.buffer).setUint32(12, timescale, false);
  const trak = makeBox('trak', makeBox('mdia', makeBox('mdhd', mdhdP)));
  const moov = makeBox('moov', trak);
  return FMP4.concatBytes([ftyp, moov]);
}

function makeFrag(trackId, decodeTime, size = 32) {
  const tfhdP = new Uint8Array(8);
  new DataView(tfhdP.buffer).setUint32(4, trackId, false);
  const tfdtP = new Uint8Array(8);
  new DataView(tfdtP.buffer).setUint32(4, decodeTime, false);
  const traf = makeBox('traf', FMP4.concatBytes([makeBox('tfhd', tfhdP), makeBox('tfdt', tfdtP)]));
  return FMP4.concatBytes([makeBox('moof', traf), makeBox('mdat', new Uint8Array(size).fill(0x11))]);
}

test('track-buffer classifies mime types, deduplicates fragments, and includes pendingBytes in total', () => {
  assert.equal(TRACK.classifyTrackKind('video/mp4; codecs="av01"'), 'video');
  assert.equal(TRACK.classifyTrackKind('audio/webm; codecs="opus"'), 'audio');
  assert.equal(TRACK.classifyTrackKind('application/octet-stream'), 'unknown');

  const track = TRACK.createTrack('video/mp4', {}, { FMP4, WEBM });
  const init = makeInit(1, 90000);
  const f0 = makeFrag(1, 0, 100);
  const f1 = makeFrag(1, 90000, 120);

  TRACK.pushTrackBytes(track, init, { FMP4 });
  TRACK.pushTrackBytes(track, f0, { FMP4 });
  TRACK.pushTrackBytes(track, f0, { FMP4 }); // duplicate -> ignored
  TRACK.pushTrackBytes(track, f1.subarray(0, 40), { FMP4 }); // partial pending!

  assert.equal(TRACK.getTrackChunkCount(track), 1);
  assert.equal(TRACK.getTrackTotalBytes(track), init.length + f0.length + 40);

  TRACK.pushTrackBytes(track, f1.subarray(40), { FMP4 });
  assert.equal(TRACK.getTrackChunkCount(track), 2);
  assert.equal(TRACK.getTrackTotalBytes(track), init.length + f0.length + f1.length);

  TRACK.resetTrack(track);
  assert.equal(TRACK.getTrackTotalBytes(track), 0);
  assert.equal(TRACK.getTrackChunkCount(track), 0);
});

test('track-buffer isolates ABR representations and falls back to rawChunks on non-container payload', () => {
  const track = TRACK.createTrack('video/mp4', {}, { FMP4, WEBM });
  TRACK.pushTrackBytes(track, makeInit(1, 30000), { FMP4 });
  TRACK.pushTrackBytes(track, makeFrag(1, 0, 40), { FMP4 });
  TRACK.pushTrackBytes(track, makeInit(1, 90000), { FMP4 });
  TRACK.pushTrackBytes(track, makeFrag(1, 0, 200), { FMP4 });

  assert.equal(track.representations.length, 2);
  assert.equal(TRACK.getBestRepresentation(track).timescale, 90000);

  // Non-ISO-BMFF garbage triggers clean raw fallback without losing prior data
  const garbage = new Uint8Array([0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0xff, 1, 2]);
  TRACK.pushTrackBytes(track, garbage, { FMP4 });
  assert.equal(track.isFmp4, false);
  assert.equal(track.streamParser, null);
  assert.ok(track.rawBytes > garbage.length);
});
