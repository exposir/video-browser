import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fmp4 = require('../src/injected/fmp4-muxer.js');

function makeBox(type, payload) {
  const out = new Uint8Array(8 + payload.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, out.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(payload, 8);
  return out;
}

function makeMvhd(nextTrackId = 2) {
  // version 0 mvhd = 100 bytes payload (4 header + 96 body)
  const payload = new Uint8Array(100);
  const view = new DataView(payload.buffer);
  view.setUint32(96, nextTrackId, false);
  return makeBox('mvhd', payload);
}

function makeTkhd(trackId) {
  const payload = new Uint8Array(84);
  const view = new DataView(payload.buffer);
  // version 0: 4 (ver/flags) + 8 (times) + 4 (track_ID)
  view.setUint32(12, trackId, false);
  return makeBox('tkhd', payload);
}

function makeMdhd(timescale) {
  const payload = new Uint8Array(24);
  const view = new DataView(payload.buffer);
  view.setUint32(12, timescale, false);
  return makeBox('mdhd', payload);
}

function makeTrex(trackId) {
  const payload = new Uint8Array(24);
  const view = new DataView(payload.buffer);
  view.setUint32(4, trackId, false);
  return makeBox('trex', payload);
}

function makeInitSegment(trackId, timescale) {
  const ftyp = makeBox('ftyp', new Uint8Array([0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 1]));
  const mdia = makeBox('mdia', makeMdhd(timescale));
  const trak = makeBox('trak', fmp4.concatBytes([makeTkhd(trackId), mdia]));
  const mvex = makeBox('mvex', makeTrex(trackId));
  const moov = makeBox('moov', fmp4.concatBytes([makeMvhd(trackId + 1), trak, mvex]));
  return fmp4.concatBytes([ftyp, moov]);
}

function makeFragment(trackId, decodeTime, mdatPayload) {
  const tfhdPayload = new Uint8Array(8);
  new DataView(tfhdPayload.buffer).setUint32(4, trackId, false);
  const tfhd = makeBox('tfhd', tfhdPayload);

  const tfdtPayload = new Uint8Array(8);
  new DataView(tfdtPayload.buffer).setUint32(4, decodeTime, false);
  const tfdt = makeBox('tfdt', tfdtPayload);

  const traf = makeBox('traf', fmp4.concatBytes([tfhd, tfdt]));
  const moof = makeBox('moof', traf);
  const mdat = makeBox('mdat', mdatPayload);
  return fmp4.concatBytes([moof, mdat]);
}

test('inspectChunk separates init segment and moof+mdat fragments with decodeTime', () => {
  const init = makeInitSegment(1, 90000);
  const frag1 = makeFragment(1, 0, new Uint8Array([1, 2, 3, 4]));
  const frag2 = makeFragment(1, 90000, new Uint8Array([5, 6, 7, 8]));
  const combined = fmp4.concatBytes([init, frag1, frag2]);

  const res = fmp4.inspectChunk(combined);
  assert.equal(res.isFmp4, true);
  assert.equal(res.timescale, 90000);
  assert.ok(res.initBytes);
  assert.equal(res.fragments.length, 2);
  assert.equal(res.fragments[0].decodeTime, 0);
  assert.equal(res.fragments[1].decodeTime, 90000);
});

test('muxFmp4Tracks merges video (track 1) and audio (track 2) interleaved by time', () => {
  const vInit = makeInitSegment(1, 90000);
  const aInit = makeInitSegment(1, 48000); // Both tracks originally had track_ID = 1!

  const vTrack = {
    initBytes: vInit,
    timescale: 90000,
    fragments: [
      { decodeTime: 0, bytes: makeFragment(1, 0, new Uint8Array([0x11])) },
      { decodeTime: 90000, bytes: makeFragment(1, 90000, new Uint8Array([0x22])) },
    ],
  };

  const aTrack = {
    initBytes: aInit,
    timescale: 48000,
    fragments: [
      { decodeTime: 0, bytes: makeFragment(1, 0, new Uint8Array([0xaa])) },
      { decodeTime: 24000, bytes: makeFragment(1, 24000, new Uint8Array([0xbb])) },
    ],
  };

  const parts = fmp4.muxFmp4Tracks(vTrack, aTrack);
  assert.equal(parts.length, 5); // 1 merged init + 4 interleaved fragments

  const mergedInit = parts[0];
  const initBoxes = fmp4.parseBoxes(mergedInit);
  assert.deepEqual(
    initBoxes.map((b) => b.type),
    ['ftyp', 'moov']
  );

  const moovBox = initBoxes[1];
  const moovChildren = fmp4.parseBoxes(
    mergedInit,
    moovBox.start + moovBox.headerSize,
    moovBox.end
  );
  const traks = moovChildren.filter((b) => b.type === 'trak');
  assert.equal(traks.length, 2);

  // Verify rewritten track IDs in fragments:
  // t=0s video (1), t=0s audio (2), t=0.5s audio (2), t=1.0s video (1)
  const getFragTrackId = (bytes) => {
    const boxes = fmp4.parseBoxes(bytes);
    const moof = boxes[0];
    const traf = fmp4.parseBoxes(bytes, moof.start + 8, moof.end)[0];
    const tfhd = fmp4.parseBoxes(bytes, traf.start + 8, traf.end)[0];
    return new DataView(bytes.buffer, bytes.byteOffset + tfhd.start + 12, 4).getUint32(0, false);
  };

  assert.deepEqual(parts.slice(1).map(getFragTrackId), [1, 2, 2, 1]);
});
