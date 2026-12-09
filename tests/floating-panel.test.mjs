import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Lightweight DOM + ShadowRoot mock to exercise floating-panel.js in Node vm.
 */
function createPanelEnv() {
  const docListeners = new Map();
  const winListeners = new Map();

  class MockNode {
    constructor(tag) {
      this.tagName = tag ? tag.toUpperCase() : '#SHADOW';
      this.id = '';
      this.className = '';
      this.style = {};
      this.dataset = {};
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this._textContent = '';
      this._listeners = new Map();
      this.value = '';
      this.checked = false;
      this.disabled = false;
      this.type = '';
      this.shadowRoot = null;
      this.activeElement = null;
    }
    get classList() {
      return { contains: (c) => this.className.split(/\s+/).includes(c) };
    }
    get textContent() {
      if (this.children.length === 0) return this._textContent;
      return this.children.map((c) => c.textContent).join('');
    }
    set textContent(val) {
      this._textContent = String(val);
      this.children = [];
    }
    set innerHTML(val) {
      this._textContent = String(val);
    }
    setAttribute(k, v) {
      this.attributes.set(k, String(v));
    }
    getAttribute(k) {
      return this.attributes.get(k) ?? null;
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx >= 0) {
        this.children.splice(idx, 1);
        child.parentNode = null;
      }
    }
    contains(node) {
      if (node === this) return true;
      return this.children.some((c) => c.contains(node));
    }
    attachShadow() {
      this.shadowRoot = new MockNode(null);
      return this.shadowRoot;
    }
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    }
    dispatch(type, eventObj = {}) {
      const ev = {
        type,
        target: this,
        stopPropagation() {},
        ...eventObj,
      };
      for (const fn of this._listeners.get(type) || []) fn(ev);
    }
    click() {
      this.dispatch('click');
    }
    closest() {
      return null;
    }
    blur() {}
    querySelector(sel) {
      const all = this.querySelectorAll(sel);
      return all[0] || null;
    }
    querySelectorAll(sel) {
      const out = [];
      const match = (node) => {
        if (sel.startsWith('.')) {
          return node.className.split(/\s+/).includes(sel.slice(1));
        }
        const attrM = sel.match(/^\[([^=]+)="([^"]+)"\]$/);
        if (attrM) {
          return node.getAttribute(attrM[1]) === attrM[2];
        }
        return node.tagName === sel.toUpperCase();
      };
      const walk = (n) => {
        for (const c of n.children) {
          if (match(c)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  }

  const documentElement = new MockNode('html');
  const mockDocument = {
    documentElement,
    fullscreenElement: null,
    webkitFullscreenElement: null,
    createElement: (tag) => new MockNode(tag),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
  };

  const mockWindow = {
    innerWidth: 1280,
    innerHeight: 800,
    document: mockDocument,
    console,
    setTimeout: (fn, ms) => {
      const t = setTimeout(fn, ms);
      if (t && typeof t.unref === 'function') t.unref();
      return t;
    },
    clearTimeout,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
  };
  mockWindow.window = mockWindow;
  mockWindow.top = mockWindow;

  const ctx = vm.createContext(mockWindow);
  const code = fs.readFileSync(
    path.join(rootDir, 'src/content/floating-panel.js'),
    'utf8'
  );
  vm.runInContext(code, ctx, { filename: 'floating-panel.js' });

  return {
    panel: ctx.__VB_PANEL__,
    documentElement,
    mockDocument,
    fireDoc(type) {
      for (const fn of docListeners.get(type) || []) fn({ type });
    },
    fireWin(type, ev = {}) {
      for (const fn of winListeners.get(type) || []) fn({ type, ...ev });
    },
    getHost() {
      return documentElement.children.find((c) => c.id === 'video-browser-floating-root') || null;
    },
  };
}

test('floating panel hides for empty/DRM streams, renders for capturable stream, and auto-hides in fullscreen', () => {
  const env = createPanelEnv();

  // Empty -> hidden
  env.panel.update([], { showFloatingPanel: true });
  assert.equal(env.getHost(), null);

  // DRM-only -> hidden
  env.panel.update(
    [{ id: 's_drm', title: 'DRM', drmProtected: true, totalBytes: 0, bufferedRatio: 0 }],
    { showFloatingPanel: true }
  );
  assert.equal(env.getHost(), null);

  // Capturable video -> mounts Shadow DOM pill
  const session = {
    id: 's1',
    type: 'mse',
    title: 'Sample Video',
    drmProtected: false,
    memoryCapped: false,
    totalBytes: 1024 * 1024,
    duration: 60,
    bufferedRatio: 1,
    ended: true,
    saved: false,
    saving: false,
    tracks: [{ kind: 'video', totalBytes: 1024 * 1024 }],
  };
  env.panel.update([session], { showFloatingPanel: true });
  const host = env.getHost();
  assert.ok(host && host.shadowRoot, 'Shadow DOM host mounted');
  assert.ok(host.shadowRoot.textContent.includes('视频已就绪'));

  // Enter fullscreen -> auto-hides!
  env.mockDocument.fullscreenElement = {};
  env.fireDoc('fullscreenchange');
  assert.equal(env.getHost(), null);

  // Exit fullscreen -> restores!
  env.mockDocument.fullscreenElement = null;
  env.fireDoc('fullscreenchange');
  assert.ok(env.getHost(), 'Panel restored after exiting fullscreen');
});

test('floating panel supports expand, inline rename + Enter save, Escape collapse, and dismiss/reappear', () => {
  const env = createPanelEnv();
  const savedCalls = [];
  env.panel.configure({
    onSave: (id, opts) => savedCalls.push({ id, opts }),
  });

  const s1 = {
    id: 's1',
    type: 'mse',
    title: 'Original Title',
    drmProtected: false,
    memoryCapped: true,
    totalBytes: 2 * 1024 * 1024,
    duration: 120,
    bufferedRatio: 0.5,
    ended: false,
    saved: false,
    saving: false,
    tracks: [{ kind: 'video', totalBytes: 2 * 1024 * 1024 }],
  };
  env.panel.update([s1], { showFloatingPanel: true, autoSave: false });

  // Expand pill
  let shadow = env.getHost().shadowRoot;
  shadow.querySelector('[data-action="toggle-panel"]').click();

  // Verify memoryCapped warning & filename input
  assert.ok(shadow.textContent.includes('已达内存上限'));
  const input = shadow.querySelector('[data-role="filename-input"]');
  assert.equal(input.value, 'Original Title');

  // Edit filename & press Enter
  input.value = 'Edited_By_User';
  input.dispatch('input');
  input.dispatch('keydown', { key: 'Enter' });

  assert.equal(savedCalls.length, 1);
  assert.equal(savedCalls[0].id, 's1');
  assert.equal(savedCalls[0].opts.customFilename, 'Edited_By_User');

  // Press Escape -> collapses panel (only pill remains, no .panel)
  env.fireWin('keydown', { key: 'Escape' });
  shadow = env.getHost().shadowRoot;
  assert.equal(shadow.querySelector('.panel'), null);
  assert.ok(shadow.querySelector('.pill'));

  // Click dismiss (×) -> hides panel
  shadow.querySelector('.pill-close').click();
  assert.equal(env.getHost(), null);

  // New session arrives -> re-appears automatically
  env.panel.update([s1, { ...s1, id: 's2', title: 'Second Video' }], { showFloatingPanel: true });
  assert.ok(env.getHost(), 'Panel re-appears when a new video session arrives');
});
