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

test('bytesEqual and parseBoxes handle edge cases (size=0 to EOF, 64-bit largesize, truncated buffer)', () => {
  const a = new Uint8Array([1, 2, 3]);
  const b = new Uint8Array([1, 2, 3]);
  const c = new Uint8Array([1, 2, 4]);
  assert.equal(fmp4.bytesEqual(a, a), true);
  assert.equal(fmp4.bytesEqual(a, b), true);
  assert.equal(fmp4.bytesEqual(a, c), false);
  assert.equal(fmp4.bytesEqual(a, new Uint8Array([1, 2])), false);
  assert.equal(fmp4.bytesEqual(a, null), false);

  // size === 0 means box extends to end of buffer
  const sizeZero = new Uint8Array(12);
  sizeZero.set([0, 0, 0, 0, 0x66, 0x72, 0x65, 0x65, 1, 2, 3, 4]); // 'free'
  const b0 = fmp4.parseBoxes(sizeZero);
  assert.equal(b0.length, 1);
  assert.equal(b0[0].type, 'free');
  assert.equal(b0[0].size, 12);

  // 64-bit largesize (size === 1)
  const large = new Uint8Array(20);
  const dv = new DataView(large.buffer);
  dv.setUint32(0, 1, false);
  large.set([0x6d, 0x64, 0x61, 0x74], 4); // 'mdat'
  dv.setUint32(8, 0, false);
  dv.setUint32(12, 20, false);
  const b1 = fmp4.parseBoxes(large);
  assert.equal(b1.length, 1);
  assert.equal(b1[0].type, 'mdat');
  assert.equal(b1[0].headerSize, 16);
  assert.equal(b1[0].size, 20);

  // Truncated/corrupt box claiming size 9999 must not throw or loop
  const corrupt = new Uint8Array([0, 0, 0x27, 0x0f, 0x6d, 0x6f, 0x6f, 0x76, 1, 2]);
  assert.deepEqual(fmp4.parseBoxes(corrupt), []);
});

test('muxFmp4Tracks monotonically renumbers mfhd sequence_number (1..N)', () => {
  function makeFragWithMfhd(trackId, seqNum, decodeTime) {
    const mfhdP = new Uint8Array(8);
    new DataView(mfhdP.buffer).setUint32(4, seqNum, false);
    const mfhd = makeBox('mfhd', mfhdP);

    const tfhdP = new Uint8Array(8);
    new DataView(tfhdP.buffer).setUint32(4, trackId, false);
    const tfdtP = new Uint8Array(8);
    new DataView(tfdtP.buffer).setUint32(4, decodeTime, false);
    const traf = makeBox('traf', fmp4.concatBytes([makeBox('tfhd', tfhdP), makeBox('tfdt', tfdtP)]));
    const moof = makeBox('moof', fmp4.concatBytes([mfhd, traf]));
    const mdat = makeBox('mdat', new Uint8Array([0x01, 0x02]));
    return fmp4.concatBytes([moof, mdat]);
  }

  const vTrack = {
    initBytes: makeInitSegment(1, 90000),
    timescale: 90000,
    fragments: [
      { decodeTime: 0, bytes: makeFragWithMfhd(1, 10, 0) },
      { decodeTime: 90000, bytes: makeFragWithMfhd(1, 11, 90000) },
    ],
  };
  const aTrack = {
    initBytes: makeInitSegment(1, 48000),
    timescale: 48000,
    fragments: [
      { decodeTime: 0, bytes: makeFragWithMfhd(1, 1, 0) },
      { decodeTime: 24000, bytes: makeFragWithMfhd(1, 2, 24000) },
    ],
  };

  const parts = fmp4.muxFmp4Tracks(vTrack, aTrack);
  const seqNums = parts.slice(1).map((bytes) => {
    const moof = fmp4.parseBoxes(bytes)[0];
    const children = fmp4.parseBoxes(bytes, moof.start + 8, moof.end);
    const mfhd = children.find((b) => b.type === 'mfhd');
    return new DataView(bytes.buffer, bytes.byteOffset + mfhd.start + 12, 4).getUint32(0, false);
  });
  assert.deepEqual(seqNums, [1, 2, 3, 4]);
});

test('createBoxStreamParser reassembles misaligned sub-box chunks (YouTube SABR/AV1 style) into 100% valid ffmpeg-decodable MP4', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-stream-box-'));
  try {
    const vFile = path.join(tmpDir, 'v.mp4');
    const aFile = path.join(tmpDir, 'a.mp4');
    const outFile = path.join(tmpDir, 'out.mp4');

    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=2:size=320x240:rate=24',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
      vFile,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
      '-c:a', 'aac', '-b:a', '64k',
      '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
      aFile,
    ]);

    const vRaw = new Uint8Array(fs.readFileSync(vFile));
    const aRaw = new Uint8Array(fs.readFileSync(aFile));

    function parseStreamInWeirdSlices(raw, sliceSize) {
      const parser = fmp4.createBoxStreamParser();
      let initBytes = null;
      let timescale = 1;
      const fragments = [];
      for (let off = 0; off < raw.length; off += sliceSize) {
        const res = parser.push(raw.subarray(off, Math.min(off + sliceSize, raw.length)));
        assert.equal(res.fallbackRaw, false, 'must never falsely fall back to raw on misaligned fMP4 slice');
        for (const init of res.initSegments) {
          initBytes = init.initBytes;
          timescale = init.timescale;
        }
        for (const frag of res.fragments) fragments.push(frag);
      }
      assert.equal(parser.getPendingBytes(), 0, 'all bytes consumed cleanly');
      return { initBytes, timescale, fragments };
    }

    // Slice right through moov, moof, and mdat at awkward prime sizes (137 B and 251 B)!
    const vRep = parseStreamInWeirdSlices(vRaw, 137);
    const aRep = parseStreamInWeirdSlices(aRaw, 251);
    assert.ok(vRep.initBytes && vRep.fragments.length > 0);
    assert.ok(aRep.initBytes && aRep.fragments.length > 0);

    const muxed = fmp4.concatBytes(fmp4.muxFmp4Tracks(vRep, aRep));
    fs.writeFileSync(outFile, muxed);

    // Must decode with ZERO errors in ffmpeg!
    execFileSync('ffmpeg', ['-v', 'error', '-i', outFile, '-f', 'null', '-'], { stdio: 'pipe' });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('createBoxStreamParser handles 64-bit largesize (size===1) boxes split across chunks without crashing', () => {
  const init = makeInitSegment(1, 90000);
  const tfhdP = new Uint8Array(8);
  new DataView(tfhdP.buffer).setUint32(4, 1, false);
  const tfdtP = new Uint8Array(8);
  new DataView(tfdtP.buffer).setUint32(4, 90000, false);
  const traf = makeBox('traf', fmp4.concatBytes([makeBox('tfhd', tfhdP), makeBox('tfdt', tfdtP)]));
  const moof = makeBox('moof', traf);

  // Build an mdat with 64-bit largesize header (size === 1, headerLen === 16)
  const payload = new Uint8Array(64).fill(0x5a);
  const mdatLarge = new Uint8Array(16 + payload.length);
  const dv = new DataView(mdatLarge.buffer);
  dv.setUint32(0, 1, false);
  mdatLarge.set([0x6d, 0x64, 0x61, 0x74], 4); // 'mdat'
  dv.setUint32(8, 0, false);
  dv.setUint32(12, mdatLarge.length, false);
  mdatLarge.set(payload, 16);

  const stream = fmp4.concatBytes([init, moof, mdatLarge]);
  const parser = fmp4.createBoxStreamParser();
  const inits = [];
  const frags = [];

  // Feed 7 bytes at a time so even the 16-byte largesize header is split across 3 pushes!
  for (let off = 0; off < stream.length; off += 7) {
    const res = parser.push(stream.subarray(off, Math.min(off + 7, stream.length)));
    assert.equal(res.fallbackRaw, false);
    inits.push(...res.initSegments);
    frags.push(...res.fragments);
  }

  assert.equal(inits.length, 1);
  assert.equal(frags.length, 1);
  assert.equal(frags[0].decodeTime, 90000);
  assert.equal(frags[0].bytes.length, moof.length + mdatLarge.length);
  assert.equal(parser.getPendingBytes(), 0);
});

test('createBoxStreamParser preserves intervening free/emsg boxes between moof and mdat', () => {
  const init = makeInitSegment(1, 90000);
  const tfhdP = new Uint8Array(8);
  new DataView(tfhdP.buffer).setUint32(4, 1, false);
  const tfdtP = new Uint8Array(8);
  new DataView(tfdtP.buffer).setUint32(4, 180000, false);
  const traf = makeBox('traf', fmp4.concatBytes([makeBox('tfhd', tfhdP), makeBox('tfdt', tfdtP)]));
  const moof = makeBox('moof', traf);
  const freeBox = makeBox('free', new Uint8Array(24).fill(0xee));
  const emsgBox = makeBox('emsg', new Uint8Array(16).fill(0xdd));
  const mdat = makeBox('mdat', new Uint8Array(40).fill(0xaa));

  const stream = fmp4.concatBytes([init, moof, freeBox, emsgBox, mdat]);
  const parser = fmp4.createBoxStreamParser();
  const frags = [];

  for (let off = 0; off < stream.length; off += 19) {
    const res = parser.push(stream.subarray(off, Math.min(off + 19, stream.length)));
    assert.equal(res.fallbackRaw, false);
    frags.push(...res.fragments);
  }

  assert.equal(frags.length, 1);
  const boxTypes = fmp4.parseBoxes(frags[0].bytes).map((b) => b.type);
  assert.deepEqual(boxTypes, ['moof', 'free', 'emsg', 'mdat']);
  assert.equal(frags[0].bytes.length, moof.length + freeBox.length + emsgBox.length + mdat.length);
});

test('rewriteFragmentHeaders with newTrackId=null renumbers mfhd without altering tfhd track_ID', () => {
  const mfhdP = new Uint8Array(8);
  new DataView(mfhdP.buffer).setUint32(4, 99, false);
  const tfhdP = new Uint8Array(8);
  new DataView(tfhdP.buffer).setUint32(4, 7, false);
  const traf = makeBox('traf', makeBox('tfhd', tfhdP));
  const moof = makeBox('moof', fmp4.concatBytes([makeBox('mfhd', mfhdP), traf]));
  const mdat = makeBox('mdat', new Uint8Array([1, 2, 3, 4]));
  const frag = fmp4.concatBytes([moof, mdat]);

  const rewritten = fmp4.rewriteFragmentHeaders(frag, null, 3);
  const parsedMoof = fmp4.parseBoxes(rewritten)[0];
  const children = fmp4.parseBoxes(rewritten, parsedMoof.start + 8, parsedMoof.end);
  const mfhd = children.find((b) => b.type === 'mfhd');
  const parsedTraf = children.find((b) => b.type === 'traf');
  const tfhd = fmp4.parseBoxes(rewritten, parsedTraf.start + 8, parsedTraf.end)[0];

  assert.equal(new DataView(rewritten.buffer, rewritten.byteOffset + mfhd.start + 12, 4).getUint32(0, false), 3);
  assert.equal(new DataView(rewritten.buffer, rewritten.byteOffset + tfhd.start + 12, 4).getUint32(0, false), 7);
});
