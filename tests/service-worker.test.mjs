import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadServiceWorker() {
  const listeners = {
    message: [],
    tabRemoved: [],
    tabUpdated: [],
  };
  const badgeState = new Map();
  const downloadCalls = [];

  const chrome = {
    runtime: {
      lastError: null,
      onMessage: {
        addListener: (fn) => listeners.message.push(fn),
      },
    },
    action: {
      setBadgeText: ({ tabId, text }) => {
        const cur = badgeState.get(tabId) || {};
        badgeState.set(tabId, { ...cur, text });
      },
      setBadgeBackgroundColor: ({ tabId, color }) => {
        const cur = badgeState.get(tabId) || {};
        badgeState.set(tabId, { ...cur, color });
      },
    },
    downloads: {
      download: (opts, cb) => {
        downloadCalls.push(opts);
        cb(42);
      },
    },
    tabs: {
      onRemoved: { addListener: (fn) => listeners.tabRemoved.push(fn) },
      onUpdated: { addListener: (fn) => listeners.tabUpdated.push(fn) },
    },
  };

  const ctx = vm.createContext({ chrome, Map, Array, String, console });
  const code = fs.readFileSync(
    path.join(rootDir, 'src/background/service-worker.js'),
    'utf8'
  );
  vm.runInContext(code, ctx, { filename: 'service-worker.js' });

  function dispatchMessage(msg, sender = {}) {
    return new Promise((resolve) => {
      for (const fn of listeners.message) {
        fn(msg, sender, resolve);
      }
    });
  }

  return { listeners, badgeState, downloadCalls, dispatchMessage };
}

test('service-worker merges multi-frame sessions, updates badge states, and cleans up on navigation', async () => {
  const sw = loadServiceWorker();

  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 's1', updatedAt: 100, drmProtected: false, saved: false }],
    },
    { tab: { id: 7 }, frameId: 0 }
  );
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [
        { id: 's2', updatedAt: 200, drmProtected: false, saved: false },
        { id: 's3_drm', updatedAt: 300, drmProtected: true, saved: false },
      ],
    },
    { tab: { id: 7 }, frameId: 1 }
  );

  // Badge counts only non-DRM capturable sessions (2)
  assert.deepEqual(sw.badgeState.get(7), { text: '2', color: '#2563eb' });

  const resp = await sw.dispatchMessage({ type: 'GET_TAB_SESSIONS', tabId: 7 });
  assert.equal(resp.sessions.length, 3);
  assert.equal(resp.sessions[0].id, 's3_drm');
  assert.equal(resp.sessions[0].frameId, 1);

  // Once saved -> green checkmark badge
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 's1', updatedAt: 400, drmProtected: false, saved: true }],
    },
    { tab: { id: 7 }, frameId: 0 }
  );
  assert.deepEqual(sw.badgeState.get(7), { text: '✓', color: '#16a34a' });

  // Navigation reset clears badge and sessions
  for (const fn of sw.listeners.tabUpdated) fn(7, { status: 'loading' });
  assert.equal(sw.badgeState.get(7).text, '');
  const afterNav = await sw.dispatchMessage({ type: 'GET_TAB_SESSIONS', tabId: 7 });
  assert.equal(afterNav.sessions.length, 0);
});

test('service-worker delegates DOWNLOAD_URL to chrome.downloads.download', async () => {
  const sw = loadServiceWorker();
  const res = await sw.dispatchMessage({
    type: 'DOWNLOAD_URL',
    url: 'https://cdn.example.test/sample.mp4',
    filename: 'Sample.mp4',
  });
  assert.equal(res.ok, true);
  assert.equal(res.downloadId, 42);
  assert.equal(sw.downloadCalls.length, 1);
  assert.equal(sw.downloadCalls[0].url, 'https://cdn.example.test/sample.mp4');
  assert.equal(sw.downloadCalls[0].filename, 'Sample.mp4');
});
