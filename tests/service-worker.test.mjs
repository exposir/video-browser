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
  const sentTabMessages = [];
  const createdTabs = [];
  const updatedTabs = [];
  const removedTabs = [];
  let nextTabId = 100;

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
      create: (opts, cb) => {
        const tab = { id: ++nextTabId, ...opts };
        createdTabs.push(tab);
        if (typeof cb === 'function') cb(tab);
      },
      update: (tabId, props, cb) => {
        updatedTabs.push({ tabId, props });
        if (typeof cb === 'function') cb({ id: tabId, ...props });
      },
      remove: (tabId, cb) => {
        removedTabs.push(tabId);
        if (typeof cb === 'function') cb();
      },
      sendMessage: (tabId, msg, opts, cb) => {
        sentTabMessages.push({ tabId, msg, opts });
        if (typeof cb === 'function') cb({ ok: true });
      },
      onRemoved: { addListener: (fn) => listeners.tabRemoved.push(fn) },
      onUpdated: { addListener: (fn) => listeners.tabUpdated.push(fn) },
    },
  };

  const ctx = vm.createContext({ chrome, Map, Array, String, Date, Math, setTimeout, console });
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

  return { listeners, badgeState, downloadCalls, sentTabMessages, createdTabs, updatedTabs, removedTabs, dispatchMessage };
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

  // Queued for auto-save -> amber hourglass badge
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 's1', updatedAt: 350, drmProtected: false, queuedForSave: true, savedComplete: false }],
    },
    { tab: { id: 7 }, frameId: 0 }
  );
  assert.deepEqual(sw.badgeState.get(7), { text: '⏳', color: '#d97706' });

  // Once savedComplete -> green checkmark badge
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 's1', updatedAt: 400, drmProtected: false, saved: true, savedComplete: true }],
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

test('service-worker pushes merged iframe sessions to top frame and routes ROUTE_SAVE_SESSION to target frameId', async () => {
  const sw = loadServiceWorker();
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 'iframe_s1', updatedAt: 500, drmProtected: false, saved: false }],
    },
    { tab: { id: 9 }, frameId: 3 }
  );

  const pushMsg = sw.sentTabMessages.find(
    (m) => m.tabId === 9 && m.opts.frameId === 0 && m.msg.type === 'MERGED_SESSIONS_PUSH'
  );
  assert.ok(pushMsg, 'merged sessions pushed to top frame');
  assert.equal(pushMsg.msg.sessions[0].frameId, 3);

  await sw.dispatchMessage(
    {
      type: 'ROUTE_SAVE_SESSION',
      sessionId: 'iframe_s1',
      frameId: 3,
      customFilename: 'From_Iframe',
    },
    { tab: { id: 9 }, frameId: 0 }
  );

  const routed = sw.sentTabMessages.find(
    (m) => m.tabId === 9 && m.opts.frameId === 3 && m.msg.type === 'SAVE_SESSION'
  );
  assert.ok(routed, 'SAVE_SESSION routed to iframe 3');
  assert.equal(routed.msg.customFilename, 'From_Iframe');
});

test('service-worker routes ROUTE_QUEUE_SAVE and ROUTE_CANCEL_QUEUE to target iframe', async () => {
  const sw = loadServiceWorker();
  await sw.dispatchMessage(
    {
      type: 'ROUTE_QUEUE_SAVE',
      sessionId: 'iframe_s2',
      frameId: 5,
      customFilename: 'Queued_Iframe',
    },
    { tab: { id: 11 }, frameId: 0 }
  );
  const queued = sw.sentTabMessages.find(
    (m) => m.tabId === 11 && m.opts.frameId === 5 && m.msg.type === 'QUEUE_SAVE'
  );
  assert.ok(queued, 'QUEUE_SAVE routed to iframe 5');
  assert.equal(queued.msg.customFilename, 'Queued_Iframe');

  await sw.dispatchMessage(
    { type: 'ROUTE_CANCEL_QUEUE', sessionId: 'iframe_s2', frameId: 5 },
    { tab: { id: 11 }, frameId: 0 }
  );
  const canceled = sw.sentTabMessages.find(
    (m) => m.tabId === 11 && m.opts.frameId === 5 && m.msg.type === 'CANCEL_QUEUE'
  );
  assert.ok(canceled, 'CANCEL_QUEUE routed to iframe 5');
});

test('START_OFFLINE_TAB opens muted background tab, arms START_OFFLINE_WORKER, and auto-closes on savedComplete', async () => {
  const sw = loadServiceWorker();
  const res = await sw.dispatchMessage({
    type: 'START_OFFLINE_TAB',
    pageUrl: 'https://www.youtube.com/watch?v=demo123',
    title: 'My Offline Talk',
  });
  assert.equal(res.ok, true);
  assert.equal(sw.createdTabs.length, 1);
  assert.equal(sw.createdTabs[0].active, false);
  const bgTabId = sw.createdTabs[0].id;
  assert.equal(sw.updatedTabs[0].tabId, bgTabId);
  assert.equal(sw.updatedTabs[0].props.muted, true);

  // Background tab reports buffering session -> service worker arms START_OFFLINE_WORKER
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 'bg_s1', updatedAt: 100, drmProtected: false, bufferedRatio: 0.25, totalBytes: 500000, savedComplete: false }],
    },
    { tab: { id: bgTabId }, frameId: 0 }
  );
  const armMsg = sw.sentTabMessages.find(
    (m) => m.tabId === bgTabId && m.msg.type === 'START_OFFLINE_WORKER'
  );
  assert.ok(armMsg, 'START_OFFLINE_WORKER sent to background tab');
  assert.equal(armMsg.msg.customFilename, 'My Offline Talk');

  // Popup queries GET_TAB_SESSIONS -> sees active offline job with 25% progress
  const state = await sw.dispatchMessage({ type: 'GET_TAB_SESSIONS', tabId: 1 });
  assert.equal(state.offlineJobs.length, 1);
  assert.equal(state.offlineJobs[0].status, 'buffering');
  assert.equal(state.offlineJobs[0].bufferedRatio, 0.25);

  // Background tab finishes saving -> job marked done and tab auto-closed
  await sw.dispatchMessage(
    {
      type: 'TAB_SESSIONS_UPDATE',
      sessions: [{ id: 'bg_s1', updatedAt: 200, drmProtected: false, bufferedRatio: 1, totalBytes: 2000000, savedComplete: true }],
    },
    { tab: { id: bgTabId }, frameId: 0 }
  );
  const afterDone = await sw.dispatchMessage({ type: 'GET_TAB_SESSIONS', tabId: 1 });
  assert.equal(afterDone.offlineJobs[0].status, 'done');
});

test('CANCEL_OFFLINE_JOB closes managed background tab and OFFLINE_DOWNLOAD_URLS delegates to chrome.downloads', async () => {
  const sw = loadServiceWorker();
  const res = await sw.dispatchMessage({
    type: 'START_OFFLINE_TAB',
    pageUrl: 'https://example.test/video',
    title: 'Cancel Me',
  });
  const bgTabId = res.job.tabId;
  await sw.dispatchMessage({ type: 'CANCEL_OFFLINE_JOB', tabId: bgTabId });
  assert.ok(sw.removedTabs.includes(bgTabId));

  const dlRes = await sw.dispatchMessage({
    type: 'OFFLINE_DOWNLOAD_URLS',
    title: 'Direct Offline',
    items: [{ url: 'https://cdn.example.test/full.mp4', filename: 'Direct Offline.mp4' }],
  });
  assert.equal(dlRes.ok, true);
  assert.equal(sw.downloadCalls.length, 1);
  assert.equal(sw.downloadCalls[0].url, 'https://cdn.example.test/full.mp4');
});
