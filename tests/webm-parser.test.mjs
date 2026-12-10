import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const webm = require('../src/injected/webm-parser.js');

function hasBinary(name) {
  try {
    execFileSync('which', [name], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

test('readVint parses 1-byte, 4-byte, 8-byte, unknown-size, partial, and invalid VINTs', () => {
  // 1-byte data size: 0x85 -> value 5
  const v1 = webm.readVint(new Uint8Array([0x85]), 0, false);
  assert.deepEqual(v1, { value: 5, length: 1, isUnknown: false });

  // 4-byte EBML ID: 1A 45 DF A3 (keepMarker = true)
  const id = webm.readVint(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]), 0, true);
  assert.deepEqual(id, { value: 0x1a45dfa3, length: 4, isUnknown: false });

  // 8-byte unknown size: 01 FF FF FF FF FF FF FF
  const unk = webm.readVint(new Uint8Array([0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]), 0, false);
  assert.equal(unk.length, 8);
  assert.equal(unk.isUnknown, true);

  // Truncated 4-byte VINT -> returns null (wait for more bytes)
  assert.equal(webm.readVint(new Uint8Array([0x1a, 0x45]), 0, true), null);

  // Invalid leading 0x00 -> invalid
  assert.deepEqual(webm.readVint(new Uint8Array([0x00, 0x01]), 0, false), { invalid: true });
});

test('patchSegmentSizeUnknown preserves byte width while marking Segment size unknown', () => {
  // 4-byte Segment ID + 4-byte fixed size (0x10 0x00 0x12 0x34)
  const segHdr = new Uint8Array([0x18, 0x53, 0x80, 0x67, 0x10, 0x00, 0x12, 0x34]);
  const patched = webm.patchSegmentSizeUnknown(segHdr, 4, 4);
  assert.equal(patched.length, segHdr.length);
  assert.deepEqual([...patched], [0x18, 0x53, 0x80, 0x67, 0x1f, 0xff, 0xff, 0xff]);
  assert.equal(webm.readVint(patched, 4, false).isUnknown, true);
});

test(
  'real ffmpeg WebM Opus audio: misaligned prime chunks + seek duplicates + truncated trailing Cluster decodes with ZERO warnings',
  { skip: !(hasBinary('ffmpeg') && hasBinary('ffprobe')) },
  () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-webm-opus-'));
    try {
      const srcPath = path.join(tmpDir, 'src_opus.webm');
      const outPath = path.join(tmpDir, 'reassembled_opus.webm');

      execFileSync(
        'ffmpeg',
        [
          '-y', '-v', 'error',
          '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3:sample_rate=48000',
          '-c:a', 'libopus', '-b:a', '64k',
          '-cluster_time_limit', '500',
          '-f', 'webm',
          srcPath,
        ],
        { stdio: 'pipe' }
      );

      const raw = new Uint8Array(fs.readFileSync(srcPath));
      assert.equal(webm.isWebm(raw), true);

      // First parse cleanly to grab init + clusters so we can simulate seek duplication & truncation
      const refParser = webm.createWebmStreamParser();
      const ref = refParser.push(raw);
      assert.equal(ref.fallbackRaw, false);
      assert.equal(ref.initSegments.length, 1);
      assert.ok(ref.fragments.length >= 4, `expected >= 4 clusters, got ${ref.fragments.length}`);

      // Build adversarial MSE stream:
      // [full stream] + [seek re-appends init + first cluster] + [truncated half of last cluster]
      const truncatedTail = ref.fragments[ref.fragments.length - 1].bytes.subarray(
        0,
        Math.floor(ref.fragments[ref.fragments.length - 1].bytes.length / 2)
      );
      const adversarial = webm.concatBytes([
        raw,
        ref.initSegments[0].initBytes,
        ref.fragments[0].bytes,
        truncatedTail,
      ]);

      // Feed in awkward prime-sized chunks (131 bytes)
      const parser = webm.createWebmStreamParser();
      let initBytes = null;
      const fragMap = new Map();
      const frags = [];
      for (let off = 0; off < adversarial.length; off += 131) {
        const res = parser.push(adversarial.subarray(off, Math.min(off + 131, adversarial.length)));
        assert.equal(res.fallbackRaw, false);
        for (const init of res.initSegments) {
          if (!initBytes) initBytes = init.initBytes;
        }
        for (const f of res.fragments) {
          if (f.decodeTime != null) {
            if (fragMap.has(f.decodeTime)) continue;
            fragMap.set(f.decodeTime, f);
          }
          frags.push(f);
        }
      }

      assert.ok(initBytes);
      assert.equal(frags.length, ref.fragments.length, 'seek duplicate cluster deduplicated & truncated tail discarded');
      assert.ok(parser.getPendingBytes() > 0, 'truncated trailing cluster stays pending, not emitted');

      frags.sort((a, b) => (a.decodeTime ?? 0) - (b.decodeTime ?? 0));
      fs.writeFileSync(outPath, webm.concatBytes([initBytes, ...frags.map((f) => f.bytes)]));

      // Decode with ffmpeg at warning level: must have ZERO errors and ZERO "File ended prematurely"!
      const dec = spawnSync('ffmpeg', ['-v', 'warning', '-i', outPath, '-f', 'null', '-'], {
        encoding: 'utf8',
      });
      assert.equal(dec.status, 0, `ffmpeg decode failed: ${dec.stderr}`);
      assert.equal(dec.stderr.includes('File ended prematurely'), false, `unexpected warning: ${dec.stderr}`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
);
