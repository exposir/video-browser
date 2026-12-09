import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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
  const payload = new Uint8Array(100);
  const view = new DataView(payload.buffer);
  view.setUint32(96, nextTrackId, false);
  return makeBox('mvhd', payload);
}

function makeTkhd(trackId) {
  const payload = new Uint8Array(84);
  const view = new DataView(payload.buffer);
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

function makeFragment(trackId, decodeTime, mdatPayload, { v1Tfdt = false } = {}) {
  const tfhdPayload = new Uint8Array(8);
  new DataView(tfhdPayload.buffer).setUint32(4, trackId, false);
  const tfhd = makeBox('tfhd', tfhdPayload);

  let tfdtPayload;
  if (v1Tfdt) {
    tfdtPayload = new Uint8Array(12);
    tfdtPayload[0] = 1; // version 1 (64-bit baseMediaDecodeTime)
    const view = new DataView(tfdtPayload.buffer);
    view.setUint32(4, Math.floor(decodeTime / 4294967296), false);
    view.setUint32(8, decodeTime >>> 0, false);
  } else {
    tfdtPayload = new Uint8Array(8);
    new DataView(tfdtPayload.buffer).setUint32(4, decodeTime, false);
  }
  const tfdt = makeBox('tfdt', tfdtPayload);

  const traf = makeBox('traf', fmp4.concatBytes([tfhd, tfdt]));
  const moof = makeBox('moof', traf);
  const mdat = makeBox('mdat', mdatPayload);
  return fmp4.concatBytes([moof, mdat]);
}

function hasBinary(name) {
  try {
    execFileSync('which', [name], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

test('isIsoBmff distinguishes fMP4 from WebM/EBML and garbage', () => {
  assert.equal(fmp4.isIsoBmff(makeInitSegment(1, 90000)), true);
  assert.equal(fmp4.isIsoBmff(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0])), false);
  assert.equal(fmp4.isIsoBmff(new Uint8Array([1, 2, 3])), false);
  assert.equal(fmp4.isIsoBmff(null), false);
});

test('inspectChunk separates init segment and v0/v1 tfdt moof+mdat fragments', () => {
  const init = makeInitSegment(1, 90000);
  const frag1 = makeFragment(1, 0, new Uint8Array([1, 2, 3, 4]));
  const bigTime = 5_000_000_000; // > 2^32, requires version 1 tfdt
  const frag2 = makeFragment(1, bigTime, new Uint8Array([5, 6, 7, 8]), { v1Tfdt: true });
  const combined = fmp4.concatBytes([init, frag1, frag2]);

  const res = fmp4.inspectChunk(combined);
  assert.equal(res.isFmp4, true);
  assert.equal(res.timescale, 90000);
  assert.ok(res.initBytes);
  assert.equal(res.fragments.length, 2);
  assert.equal(res.fragments[0].decodeTime, 0);
  assert.equal(res.fragments[1].decodeTime, bigTime);
});

test('muxFmp4Tracks merges video (track 1) and audio (track 2) interleaved by time', () => {
  const vInit = makeInitSegment(1, 90000);
  const aInit = makeInitSegment(1, 48000);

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
  assert.equal(parts.length, 5);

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

  const getFragTrackId = (bytes) => {
    const boxes = fmp4.parseBoxes(bytes);
    const moof = boxes[0];
    const traf = fmp4.parseBoxes(bytes, moof.start + 8, moof.end)[0];
    const tfhd = fmp4.parseBoxes(bytes, traf.start + 8, traf.end)[0];
    return new DataView(bytes.buffer, bytes.byteOffset + tfhd.start + 12, 4).getUint32(0, false);
  };

  assert.deepEqual(parts.slice(1).map(getFragTrackId), [1, 2, 2, 1]);
});

test(
  'real ffmpeg end-to-end: muxes separate H.264 fMP4 + AAC fMP4 into a valid playable MP4',
  { skip: !(hasBinary('ffmpeg') && hasBinary('ffprobe')) },
  () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-fmp4-'));
    try {
      const vPath = path.join(tmpDir, 'video.m4s');
      const aPath = path.join(tmpDir, 'audio.m4s');
      const outPath = path.join(tmpDir, 'muxed.mp4');

      // Generate synthetic 2-second fragmented H.264 video-only fMP4
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-f', 'lavfi',
          '-i', 'testsrc=duration=2:size=320x240:rate=25',
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
          '-f', 'mp4',
          vPath,
        ],
        { stdio: 'ignore' }
      );

      // Generate synthetic 2-second fragmented AAC audio-only fMP4
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-f', 'lavfi',
          '-i', 'sine=frequency=440:duration=2:sample_rate=48000',
          '-c:a', 'aac',
          '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
          '-f', 'mp4',
          aPath,
        ],
        { stdio: 'ignore' }
      );

      const vInspected = fmp4.inspectChunk(new Uint8Array(fs.readFileSync(vPath)));
      const aInspected = fmp4.inspectChunk(new Uint8Array(fs.readFileSync(aPath)));

      assert.ok(vInspected.initBytes, 'video init segment parsed');
      assert.ok(aInspected.initBytes, 'audio init segment parsed');
      assert.ok(vInspected.fragments.length > 0, 'video fragments parsed');
      assert.ok(aInspected.fragments.length > 0, 'audio fragments parsed');

      const muxedParts = fmp4.muxFmp4Tracks(vInspected, aInspected);
      fs.writeFileSync(outPath, fmp4.concatBytes(muxedParts));

      // Verify streams with ffprobe
      const probeJson = execFileSync(
        'ffprobe',
        ['-v', 'error', '-show_streams', '-show_format', '-print_format', 'json', outPath],
        { encoding: 'utf8' }
      );
      const probe = JSON.parse(probeJson);
      const videoStream = probe.streams.find((s) => s.codec_type === 'video');
      const audioStream = probe.streams.find((s) => s.codec_type === 'audio');

      assert.ok(videoStream, 'muxed MP4 contains a video stream');
      assert.ok(audioStream, 'muxed MP4 contains an audio stream');
      assert.equal(videoStream.codec_name, 'h264');
      assert.equal(audioStream.codec_name, 'aac');
      assert.equal(videoStream.width, 320);
      assert.equal(videoStream.height, 240);

      // Full decode check with ffmpeg (zero decode errors)
      execFileSync('ffmpeg', ['-v', 'error', '-i', outPath, '-f', 'null', '-'], {
        stdio: 'pipe',
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
);
