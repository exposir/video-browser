import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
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

function makeInitSegment(trackId, timescale) {
  const ftyp = makeBox('ftyp', new Uint8Array([0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 1]));
  const mdhdP = new Uint8Array(24);
  new DataView(mdhdP.buffer).setUint32(12, timescale, false);
  const mdia = makeBox('mdia', makeBox('mdhd', mdhdP));

  const tkhdP = new Uint8Array(84);
  new DataView(tkhdP.buffer).setUint32(12, trackId, false);
  const trak = makeBox('trak', fmp4.concatBytes([makeBox('tkhd', tkhdP), mdia]));

  const trexP = new Uint8Array(24);
  new DataView(trexP.buffer).setUint32(4, trackId, false);
  const mvex = makeBox('mvex', makeBox('trex', trexP));

  const mvhdP = new Uint8Array(100);
  new DataView(mvhdP.buffer).setUint32(96, trackId + 1, false);
  const moov = makeBox('moov', fmp4.concatBytes([makeBox('mvhd', mvhdP), trak, mvex]));
  return fmp4.concatBytes([ftyp, moov]);
}

function makeFragment(trackId, decodeTime, payloadSize = 64) {
  const tfhdP = new Uint8Array(8);
  new DataView(tfhdP.buffer).setUint32(4, trackId, false);
  const tfdtP = new Uint8Array(8);
  new DataView(tfdtP.buffer).setUint32(4, decodeTime, false);
  const traf = makeBox('traf', fmp4.concatBytes([makeBox('tfhd', tfhdP), makeBox('tfdt', tfdtP)]));
  const moof = makeBox('moof', traf);
  const mdat = makeBox('mdat', new Uint8Array(payloadSize).fill(0xab));
  return fmp4.concatBytes([moof, mdat]);
}

/**
 * Create an isolated browser-like VM sandbox and load fmp4-muxer.js + mse-hook.js.
 */
function createBrowserEnv({ title = 'Test Video: Demo/Clip', fetchImpl = null } = {}) {
  const messageListeners = [];
  const postedMessages = [];
  const downloadedBlobs = [];
  const videos = [];
  let blobSeq = 0;
  const blobRegistry = new Map();

  class MockEventTarget {
    constructor() {
      this._listeners = new Map();
    }
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    }
    dispatchEvent(type) {
      const list = this._listeners.get(type) || [];
      for (const fn of list) fn({ type, target: this });
    }
  }

  class MockHTMLMediaElement extends MockEventTarget {
    constructor() {
      super();
      this.tagName = 'VIDEO';
      this.src = '';
      this.currentSrc = '';
      this.duration = 0;
      this.mediaKeys = null;
      this._ranges = [];
      this.buffered = {
        get length() {
          return 0;
        },
        start: () => 0,
        end: () => 0,
      };
    }
    setBuffered(ranges) {
      this._ranges = ranges;
      this.buffered = {
        length: ranges.length,
        start: (i) => ranges[i][0],
        end: (i) => ranges[i][1],
      };
    }
    setMediaKeys(keys) {
      this.mediaKeys = keys;
      return Promise.resolve();
    }
  }

  class MockSourceBuffer {
    constructor(mimeType) {
      this.mimeType = mimeType;
      this.appended = [];
    }
    appendBuffer(buf) {
      this.appended.push(buf);
    }
  }

  class MockMediaSource {
    constructor() {
      this.sourceBuffers = [];
      this.ended = false;
    }
    addSourceBuffer(mimeType) {
      const sb = new MockSourceBuffer(mimeType);
      this.sourceBuffers.push(sb);
      return sb;
    }
    endOfStream() {
      this.ended = true;
    }
  }

  class MockURL extends URL {}
  MockURL.createObjectURL = function (obj) {
    const url = `blob:https://example.test/${++blobSeq}`;
    blobRegistry.set(url, obj);
    return url;
  };
  MockURL.revokeObjectURL = function (url) {
    blobRegistry.delete(url);
  };

  const anchorHost = {
    appendChild(el) {
      el._attached = true;
    },
  };

  const mockDocument = {
    title,
    readyState: 'complete',
    body: anchorHost,
    documentElement: anchorHost,
    querySelectorAll(sel) {
      return sel === 'video' ? videos : [];
    },
    createElement(tag) {
      if (tag === 'a') {
        const a = {
          href: '',
          download: '',
          style: {},
          click() {
            const blob = blobRegistry.get(this.href);
            downloadedBlobs.push({
              filename: this.download,
              href: this.href,
              size: blob ? blob.size : 0,
              type: blob ? blob.type : '',
              blob,
            });
          },
          remove() {
            this._attached = false;
          },
        };
        return a;
      }
      return {};
    },
    addEventListener() {},
  };

  const mockWindow = {
    location: { href: 'https://example.test/watch?v=123', hostname: 'example.test' },
    document: mockDocument,
    URL: MockURL,
    MediaSource: MockMediaSource,
    HTMLMediaElement: MockHTMLMediaElement,
    Blob,
    Uint8Array,
    ArrayBuffer,
    Headers,
    Response,
    AbortController,
    DOMException,
    console,
    setTimeout: (fn, ms) => {
      const t = setTimeout(fn, ms);
      if (t && typeof t.unref === 'function') t.unref();
      return t;
    },
    clearTimeout,
    fetch: fetchImpl || (() => Promise.reject(new Error('network disabled in test'))),
    addEventListener(type, fn) {
      if (type === 'message') messageListeners.push(fn);
    },
    postMessage(data) {
      postedMessages.push(data);
      if (data && data.source === 'video-browser-main' && data.type === 'DOWNLOAD_BLOB_URL') {
        const { url, filename, requestId } = data.payload || {};
        const blob = blobRegistry.get(url);
        downloadedBlobs.push({
          filename,
          href: url,
          size: blob ? blob.size : 0,
          type: blob ? blob.type : '',
          blob,
        });
        setTimeout(() => {
          sendBridgeMessage('DOWNLOAD_RESULT', { requestId, ok: true });
        }, 0);
      }
    },
  };
  mockWindow.window = mockWindow;
  mockWindow.globalThis = mockWindow;

  const ctx = vm.createContext(mockWindow);
  const muxerCode = fs.readFileSync(path.join(rootDir, 'src/injected/fmp4-muxer.js'), 'utf8');
  const webmCode = fs.readFileSync(path.join(rootDir, 'src/injected/webm-parser.js'), 'utf8');
  const trackCode = fs.readFileSync(path.join(rootDir, 'src/injected/track-buffer.js'), 'utf8');
  const rangeCode = fs.readFileSync(path.join(rootDir, 'src/injected/range-downloader.js'), 'utf8');
  const rangeHookCode = fs.readFileSync(path.join(rootDir, 'src/injected/range-interceptor.js'), 'utf8');
  const exporterCode = fs.readFileSync(path.join(rootDir, 'src/injected/session-exporter.js'), 'utf8');
  const domHooksCode = fs.readFileSync(path.join(rootDir, 'src/injected/dom-hooks.js'), 'utf8');
  const hookCode = fs.readFileSync(path.join(rootDir, 'src/injected/mse-hook.js'), 'utf8');
  vm.runInContext(muxerCode, ctx, { filename: 'fmp4-muxer.js' });
  vm.runInContext(webmCode, ctx, { filename: 'webm-parser.js' });
  vm.runInContext(trackCode, ctx, { filename: 'track-buffer.js' });
  vm.runInContext(rangeCode, ctx, { filename: 'range-downloader.js' });
  vm.runInContext(rangeHookCode, ctx, { filename: 'range-interceptor.js' });
  vm.runInContext(exporterCode, ctx, { filename: 'session-exporter.js' });
  vm.runInContext(domHooksCode, ctx, { filename: 'dom-hooks.js' });
  vm.runInContext(hookCode, ctx, { filename: 'mse-hook.js' });
  const vmWindow = vm.runInContext('window', ctx);

  function sendBridgeMessage(type, payload) {
    for (const fn of messageListeners) {
      fn({
        source: vmWindow,
        data: { source: 'video-browser-bridge', type, payload },
      });
    }
  }

  function getLatestSessions() {
    for (let i = postedMessages.length - 1; i >= 0; i--) {
      const m = postedMessages[i];
      if (m.source === 'video-browser-main' && m.type === 'SESSIONS_UPDATE') {
        return m.payload.sessions;
      }
    }
    return [];
  }

  return {
    window: mockWindow,
    videos,
    postedMessages,
    downloadedBlobs,
    sendBridgeMessage,
    getLatestSessions,
  };
}

test('MSE hook captures video+audio, deduplicates seek fragments, and auto-saves one muxed MP4 once buffered', async () => {
  const env = createBrowserEnv({ title: 'My Demo: Video / 1080p' });
  // Lower minSizeBytes for fast unit test
  env.sendBridgeMessage('SETTINGS_UPDATE', {
    autoSave: true,
    autoMuxFmp4: true,
    minSizeBytes: 256,
  });

  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 10;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  const aBuf = ms.addSourceBuffer('audio/mp4; codecs="mp4a.40.2"');

  vBuf.appendBuffer(makeInitSegment(1, 90000));
  aBuf.appendBuffer(makeInitSegment(1, 48000));

  const vFrag0 = makeFragment(1, 0, 200);
  const vFrag1 = makeFragment(1, 90000, 200);
  vBuf.appendBuffer(vFrag0);
  vBuf.appendBuffer(vFrag0); // duplicate from seek -> must be ignored
  vBuf.appendBuffer(vFrag1);

  const aFrag0 = makeFragment(1, 0, 120);
  aBuf.appendBuffer(aFrag0);
  aBuf.appendBuffer(aFrag0); // duplicate -> must be ignored

  // Partial buffer (50%) should NOT trigger auto-save yet
  video.setBuffered([[0, 5]]);
  video.dispatchEvent('progress');
  assert.equal(env.downloadedBlobs.length, 0);

  // Full buffer (100%) triggers auto-save once with muxed MP4
  video.setBuffered([[0, 10]]);
  video.dispatchEvent('progress');
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(env.downloadedBlobs.length, 1);
  assert.equal(env.downloadedBlobs[0].filename, 'My Demo Video 1080p.mp4');
  assert.equal(env.downloadedBlobs[0].type, 'video/mp4');
  assert.ok(env.downloadedBlobs[0].size > 500);

  // Subsequent 'ended' event should NOT trigger duplicate auto-save
  video.dispatchEvent('ended');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(env.downloadedBlobs.length, 1);

  // Verify deduplication: 2 unique video fragments + 1 unique audio fragment
  env.sendBridgeMessage('REQUEST_STATE');
  const sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].saved, true);
  assert.equal(sessions[0].tracks[0].chunkCount, 2);
  assert.equal(sessions[0].tracks[1].chunkCount, 1);
});

test('MSE hook immediately detects DRM (setMediaKeys / encrypted), wipes buffers, and refuses to save', async () => {
  const env = createBrowserEnv({ title: 'DRM Protected Movie' });
  env.sendBridgeMessage('SETTINGS_UPDATE', { autoSave: true, minSizeBytes: 100 });

  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 10;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  vBuf.appendBuffer(makeInitSegment(1, 90000));
  vBuf.appendBuffer(makeFragment(1, 0, 300));

  // Attach DRM keys
  video.setMediaKeys({ keySystem: 'com.widevine.alpha' });
  // Append more encrypted chunks after DRM detected -> must be ignored
  vBuf.appendBuffer(makeFragment(1, 90000, 300));

  video.setBuffered([[0, 10]]);
  video.dispatchEvent('ended');
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(env.downloadedBlobs.length, 0);

  env.sendBridgeMessage('REQUEST_STATE');
  const sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].drmProtected, true);
  assert.equal(sessions[0].totalBytes, 0);

  // Even manual save request must be ignored for DRM stream
  env.sendBridgeMessage('SAVE_SESSION', { sessionId: sessions[0].id });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(env.downloadedBlobs.length, 0);
});

test('WebM dual-track stream falls back to saving separate video and audio files', async () => {
  const env = createBrowserEnv({ title: 'WebM Clip' });
  env.sendBridgeMessage('SETTINGS_UPDATE', {
    autoSave: true,
    autoMuxFmp4: true,
    minSizeBytes: 100,
  });

  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 5;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/webm; codecs="vp9"');
  const aBuf = ms.addSourceBuffer('audio/webm; codecs="opus"');
  // EBML magic header 1A 45 DF A3
  const vChunk = new Uint8Array(200);
  vChunk.set([0x1a, 0x45, 0xdf, 0xa3], 0);
  const aChunk = new Uint8Array(120);
  aChunk.set([0x1a, 0x45, 0xdf, 0xa3], 0);

  vBuf.appendBuffer(vChunk);
  aBuf.appendBuffer(aChunk);

  video.setBuffered([[0, 5]]);
  video.dispatchEvent('ended');
  // Wait > 400ms for staggered audio download
  await new Promise((r) => setTimeout(r, 480));

  assert.equal(env.downloadedBlobs.length, 2);
  assert.equal(env.downloadedBlobs[0].filename, 'WebM Clip_video.webm');
  assert.equal(env.downloadedBlobs[1].filename, 'WebM Clip_audio.webm');
});


test('default settings (autoSave=false) do NOT blindly auto-download until user triggers SAVE_SESSION', async () => {
  const env = createBrowserEnv({ title: 'Manual Trigger Only' });
  env.sendBridgeMessage('SETTINGS_UPDATE', { minSizeBytes: 100 });

  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 6;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  vBuf.appendBuffer(makeInitSegment(1, 90000));
  vBuf.appendBuffer(makeFragment(1, 0, 300));

  video.setBuffered([[0, 6]]);
  video.dispatchEvent('progress');
  video.dispatchEvent('ended');
  await new Promise((r) => setTimeout(r, 30));

  // Must NOT blindly download!
  assert.equal(env.downloadedBlobs.length, 0);

  env.sendBridgeMessage('REQUEST_STATE');
  const sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].saved, false);

  // User clicks download -> saves cleanly
  env.sendBridgeMessage('SAVE_SESSION', { sessionId: sessions[0].id });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(env.downloadedBlobs.length, 1);
  assert.equal(env.downloadedBlobs[0].filename, 'Manual Trigger Only.mp4');
});

test('Direct <video src> reuses cache via force-cache fetch and falls back to DOWNLOAD_URL on CORS error', async () => {
  // Case 1: force-cache succeeds
  let fetchOpts = null;
  const env1 = createBrowserEnv({
    title: 'Direct MP4',
    fetchImpl: async (_url, opts) => {
      fetchOpts = opts;
      return {
        ok: true,
        headers: { get: () => 'video/mp4' },
        blob: async () => new Blob([new Uint8Array(2048)], { type: 'video/mp4' }),
      };
    },
  });
  const v1 = new env1.window.HTMLMediaElement();
  v1.src = 'https://cdn.example.test/clip.mp4';
  v1.currentSrc = v1.src;
  v1.duration = 8;
  env1.videos.push(v1);

  env1.sendBridgeMessage('SETTINGS_UPDATE', { autoSave: true });
  env1.sendBridgeMessage('REQUEST_STATE');
  v1.setBuffered([[0, 8]]);
  v1.dispatchEvent('ended');
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(fetchOpts.cache, 'force-cache');
  assert.equal(env1.downloadedBlobs.length, 1);
  assert.equal(env1.downloadedBlobs[0].filename, 'Direct MP4.mp4');

  // Case 2: CORS failure -> emits DOWNLOAD_URL to background
  const env2 = createBrowserEnv({
    title: 'CORS MP4',
    fetchImpl: async () => {
      throw new TypeError('Failed to fetch (CORS)');
    },
  });
  const v2 = new env2.window.HTMLMediaElement();
  v2.src = 'https://other-cdn.example.test/video.mp4';
  v2.currentSrc = v2.src;
  v2.duration = 8;
  env2.videos.push(v2);

  env2.sendBridgeMessage('SETTINGS_UPDATE', { autoSave: true });
  env2.sendBridgeMessage('REQUEST_STATE');
  v2.setBuffered([[0, 8]]);
  v2.dispatchEvent('ended');
  await new Promise((r) => setTimeout(r, 30));

  const dlMsg = env2.postedMessages.find(
    (m) => m.source === 'video-browser-main' && m.type === 'DOWNLOAD_URL'
  );
  assert.ok(dlMsg);
  assert.equal(dlMsg.payload.url, 'https://other-cdn.example.test/video.mp4');
  assert.equal(dlMsg.payload.filename, 'CORS MP4.mp4');
});

test('ABR quality switch isolates representations by init segment and exports customFilename cleanly', async () => {
  const env = createBrowserEnv({ title: 'ABR Video' });
  env.sendBridgeMessage('SETTINGS_UPDATE', { autoSave: false, autoMuxFmp4: true, minSizeBytes: 100 });

  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 10;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  // Representation A (e.g., 480p, timescale 30000): 1 small fragment
  vBuf.appendBuffer(makeInitSegment(1, 30000));
  vBuf.appendBuffer(makeFragment(1, 0, 120));

  // ABR switches to Representation B (e.g., 1080p, timescale 90000): 2 larger fragments
  vBuf.appendBuffer(makeInitSegment(1, 90000));
  vBuf.appendBuffer(makeFragment(1, 0, 400));
  vBuf.appendBuffer(makeFragment(1, 90000, 400));

  env.sendBridgeMessage('REQUEST_STATE');
  const sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].tracks[0].representations, 2);

  // User saves with a custom filename
  env.sendBridgeMessage('SAVE_SESSION', {
    sessionId: sessions[0].id,
    customFilename: 'My_Renamed_1080p_Clip',
  });
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(env.downloadedBlobs.length, 1);
  assert.equal(env.downloadedBlobs[0].filename, 'My_Renamed_1080p_Clip.mp4');
  // Exported size should match the 1080p representation only (not corrupted with 480p)
  assert.ok(env.downloadedBlobs[0].size > 800 && env.downloadedBlobs[0].size < 1300);
});

test('SPA async document.title update is captured before save and CLEAR_SESSIONS releases all sessions', async () => {
  const env = createBrowserEnv({ title: 'example.test' });
  const ms = new env.window.MediaSource();
  env.window.URL.createObjectURL(ms);
  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  vBuf.appendBuffer(makeInitSegment(1, 90000));

  // SPA updates document.title asynchronously after playback starts
  env.window.document.title = 'Async Loaded Episode 01';
  vBuf.appendBuffer(makeFragment(1, 0, 200));

  env.sendBridgeMessage('REQUEST_STATE');
  let sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].title, 'Async Loaded Episode 01');

  env.sendBridgeMessage('CLEAR_SESSIONS');
  sessions = env.getLatestSessions();
  assert.equal(sessions.length, 0);
});

test('QUEUE_SAVE arms auto-save while buffering, CANCEL_QUEUE disarms, and partial export keeps savedComplete=false', async () => {
  const env = createBrowserEnv({ title: 'Long YouTube Talk' });
  env.sendBridgeMessage('SETTINGS_UPDATE', {
    autoSave: false,
    autoMuxFmp4: true,
    minSizeBytes: 100,
  });

  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 100;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  vBuf.appendBuffer(makeInitSegment(1, 90000));
  vBuf.appendBuffer(makeFragment(1, 0, 300));
  video.setBuffered([[0, 10]]);
  video.dispatchEvent('progress');

  env.sendBridgeMessage('REQUEST_STATE');
  let sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  const sid = sessions[0].id;

  // Arm QUEUE_SAVE while at 10% -> must NOT download yet
  env.sendBridgeMessage('QUEUE_SAVE', { sessionId: sid, customFilename: 'Queued_Talk' });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(env.downloadedBlobs.length, 0);
  sessions = env.getLatestSessions();
  assert.equal(sessions[0].queuedForSave, true);

  // Cancel queue -> disarms cleanly
  env.sendBridgeMessage('CANCEL_QUEUE', { sessionId: sid });
  sessions = env.getLatestSessions();
  assert.equal(sessions[0].queuedForSave, false);

  // Explicit partial export at 10% -> downloads clip, marks saved=true but savedComplete=false
  env.sendBridgeMessage('SAVE_SESSION', { sessionId: sid, customFilename: 'Partial_Clip', partial: true });
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(env.downloadedBlobs.length, 1);
  assert.equal(env.downloadedBlobs[0].filename, 'Partial_Clip.mp4');
  sessions = env.getLatestSessions();
  assert.equal(sessions[0].saved, true);
  assert.equal(sessions[0].savedComplete, false);

  // Re-arm QUEUE_SAVE and finish buffering -> auto-saves complete file with savedComplete=true
  env.sendBridgeMessage('QUEUE_SAVE', { sessionId: sid, customFilename: 'Full_Talk' });
  vBuf.appendBuffer(makeFragment(1, 90000, 300));
  video.setBuffered([[0, 100]]);
  video.dispatchEvent('progress');
  await new Promise((r) => setTimeout(r, 25));

  assert.equal(env.downloadedBlobs.length, 2);
  assert.equal(env.downloadedBlobs[1].filename, 'Full_Talk.mp4');
  sessions = env.getLatestSessions();
  assert.equal(sessions[0].queuedForSave, false);
  assert.equal(sessions[0].savedComplete, true);
});

test('FAST_DOWNLOAD pulls remaining ranges immediately at 25% buffered and serves player future fetches from RAM (0 extra network calls)', async () => {
  const fullVideo = fmp4.concatBytes([
    makeInitSegment(1, 90000),
    makeFragment(1, 0, 1200),
    makeFragment(1, 90000, 1200),
    makeFragment(1, 180000, 1200),
  ]);
  const totalLen = fullVideo.length;
  const firstQuarterEnd = Math.floor(totalLen / 4) - 1;
  const networkCalls = [];

  const env = createBrowserEnv({
    title: 'Accelerated Stream',
    fetchImpl: async (url, opts = {}) => {
      const rangeHdr = opts.headers && (opts.headers.Range || opts.headers.range);
      const m = rangeHdr.match(/bytes=(\d+)-(\d+)/);
      const s = Number(m[1]);
      const e = Math.min(Number(m[2]), totalLen - 1);
      networkCalls.push([s, e]);
      const slice = fullVideo.subarray(s, e + 1);
      return new Response(slice, {
        status: 206,
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Range': `bytes ${s}-${e}/${totalLen}`,
          'Content-Length': String(slice.length),
        },
      });
    },
  });

  // 1. Player starts playing and fetches only the first 25%
  const ms = new env.window.MediaSource();
  const blobUrl = env.window.URL.createObjectURL(ms);
  const video = new env.window.HTMLMediaElement();
  video.src = blobUrl;
  video.currentSrc = blobUrl;
  video.duration = 60;
  env.videos.push(video);

  const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
  const firstResp = await env.window.fetch('https://cdn.example.test/stream.m4s', {
    headers: { Range: `bytes=0-${firstQuarterEnd}` },
  });
  const firstBytes = new Uint8Array(await firstResp.arrayBuffer());
  vBuf.appendBuffer(firstBytes);
  video.setBuffered([[0, 15]]);
  video.dispatchEvent('progress');
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(networkCalls.length, 1);

  env.sendBridgeMessage('REQUEST_STATE');
  let sessions = env.getLatestSessions();
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].canFastDownload, true);

  // 2. User clicks "立即下载" while only at 25% buffered!
  env.sendBridgeMessage('FAST_DOWNLOAD', {
    sessionId: sessions[0].id,
    customFilename: 'Instant_Full_Video',
  });
  await new Promise((r) => setTimeout(r, 50));

  // Complete file immediately saved to disk!
  assert.equal(env.downloadedBlobs.length, 1);
  assert.equal(env.downloadedBlobs[0].filename, 'Instant_Full_Video.mp4');
  assert.equal(env.downloadedBlobs[0].size, totalLen);

  // Network should ONLY have fetched [0..firstQuarterEnd] + [firstQuarterEnd+1..totalLen-1] (zero duplicate!)
  assert.equal(networkCalls.length, 2);
  assert.equal(networkCalls[1][0], firstQuarterEnd + 1);
  assert.equal(networkCalls[1][1], totalLen - 1);

  // 3. Player continues watching and requests the next chunk -> served from RAM at 0ms with ZERO extra network calls!
  const nextResp = await env.window.fetch('https://cdn.example.test/stream.m4s', {
    headers: { Range: `bytes=${firstQuarterEnd + 1}-${totalLen - 1}` },
  });
  assert.equal(nextResp.status, 206);
  const nextBytes = new Uint8Array(await nextResp.arrayBuffer());
  assert.deepEqual(nextBytes, fullVideo.subarray(firstQuarterEnd + 1));
  // Still only 2 total network calls!
  assert.equal(networkCalls.length, 2);

  env.sendBridgeMessage('REQUEST_STATE');
  sessions = env.getLatestSessions();
  assert.equal(sessions[0].savedComplete, true);
  assert.equal(sessions[0].cacheHits, 1);
});

test('YouTube-style hybrid fMP4 video + WebM Opus audio with misaligned chunks, seek dupes & truncated tails exports 100% ffmpeg-clean files', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-hybrid-mse-'));
  try {
    const vSrc = path.join(tmpDir, 'v.mp4');
    const aSrc = path.join(tmpDir, 'a.webm');
    const vOut = path.join(tmpDir, 'exported_video.mp4');
    const aOut = path.join(tmpDir, 'exported_audio.webm');

    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=2:size=320x240:rate=24',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
      vSrc,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2:sample_rate=48000',
      '-c:a', 'libopus', '-b:a', '64k',
      '-cluster_time_limit', '500',
      '-f', 'webm',
      aSrc,
    ]);

    const vRaw = new Uint8Array(fs.readFileSync(vSrc));
    const aRaw = new Uint8Array(fs.readFileSync(aSrc));

    const env = createBrowserEnv({ title: 'YouTube Hybrid AV1+Opus' });
    env.sendBridgeMessage('SETTINGS_UPDATE', { autoSave: false, autoMuxFmp4: true, minSizeBytes: 100 });

    const ms = new env.window.MediaSource();
    const blobUrl = env.window.URL.createObjectURL(ms);
    const video = new env.window.HTMLMediaElement();
    video.src = blobUrl;
    video.currentSrc = blobUrl;
    video.duration = 2;
    env.videos.push(video);

    const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.64001f"');
    const aBuf = ms.addSourceBuffer('audio/webm; codecs="opus"');

    // Feed misaligned prime-byte chunks + truncated trailing chunk on BOTH tracks!
    const vWithTruncTail = fmp4.concatBytes([vRaw, vRaw.subarray(0, 120)]);
    const aWithTruncTail = fmp4.concatBytes([aRaw, aRaw.subarray(0, 120)]);
    for (let off = 0; off < vWithTruncTail.length; off += 173) {
      vBuf.appendBuffer(vWithTruncTail.subarray(off, Math.min(off + 173, vWithTruncTail.length)));
    }
    for (let off = 0; off < aWithTruncTail.length; off += 139) {
      aBuf.appendBuffer(aWithTruncTail.subarray(off, Math.min(off + 139, aWithTruncTail.length)));
    }

    // Verify pendingBytes are included in reported totalBytes
    env.sendBridgeMessage('REQUEST_STATE');
    const sessions = env.getLatestSessions();
    assert.equal(sessions.length, 1);
    assert.ok(sessions[0].totalBytes >= vRaw.length + aRaw.length);

    // Export session -> produces separate _video.mp4 and _audio.webm
    env.sendBridgeMessage('SAVE_SESSION', { sessionId: sessions[0].id, customFilename: 'Hybrid_Export' });
    await new Promise((r) => setTimeout(r, 80));

    assert.equal(env.downloadedBlobs.length, 2);
    assert.equal(env.downloadedBlobs[0].filename, 'Hybrid_Export_video.mp4');
    assert.equal(env.downloadedBlobs[1].filename, 'Hybrid_Export_audio.webm');

    const vBytes = new Uint8Array(await env.downloadedBlobs[0].blob.arrayBuffer());
    const aBytes = new Uint8Array(await env.downloadedBlobs[1].blob.arrayBuffer());
    fs.writeFileSync(vOut, vBytes);
    fs.writeFileSync(aOut, aBytes);

    // Verify monotonic mfhd sequence numbering (1..N) in exported single-track fMP4!
    const moofs = fmp4.parseBoxes(vBytes).filter((b) => b.type === 'moof');
    assert.ok(moofs.length > 0);
    const seqs = moofs.map((moof) => {
      const children = fmp4.parseBoxes(vBytes, moof.start + 8, moof.end);
      const mfhd = children.find((b) => b.type === 'mfhd');
      return new DataView(vBytes.buffer, vBytes.byteOffset + mfhd.start + 12, 4).getUint32(0, false);
    });
    assert.deepEqual(seqs, seqs.map((_, i) => i + 1));

    // Both files must decode in ffmpeg with ZERO errors and ZERO premature EOF warnings!
    const vDec = spawnSync('ffmpeg', ['-v', 'error', '-i', vOut, '-f', 'null', '-'], { encoding: 'utf8' });
    assert.equal(vDec.status, 0, `video decode failed: ${vDec.stderr}`);
    const aDec = spawnSync('ffmpeg', ['-v', 'warning', '-i', aOut, '-f', 'null', '-'], { encoding: 'utf8' });
    assert.equal(aDec.status, 0, `audio decode failed: ${aDec.stderr}`);
    assert.equal(aDec.stderr.includes('File ended prematurely'), false, `unexpected warning: ${aDec.stderr}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
