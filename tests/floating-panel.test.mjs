import test from 'node:test';
import assert from 'node:assert/strict';
import { createVideoBrowserStore } from '../src/ui/store.js';

test('Signals store computes visibility, excludes DRM-only streams, and auto-hides in fullscreen', () => {
  const store = createVideoBrowserStore();

  assert.equal(store.shouldShowFloating.value, false);

  // DRM-only -> stays hidden
  store.setSessions([
    { id: 's_drm', title: 'DRM', drmProtected: true, totalBytes: 0, bufferedRatio: 0 },
  ]);
  assert.equal(store.capturableSessions.value.length, 0);
  assert.equal(store.shouldShowFloating.value, false);

  // Capturable video arrives -> stays hidden by default (non-intrusive)
  const s1 = {
    id: 's1',
    type: 'mse',
    title: 'Sample Video',
    drmProtected: false,
    totalBytes: 1024 * 1024,
    bufferedRatio: 1,
    ended: true,
    saved: false,
  };
  store.setSessions([s1]);
  assert.equal(store.capturableSessions.value.length, 1);
  assert.equal(store.primarySession.value.id, 's1');
  assert.equal(store.shouldShowFloating.value, false);

  // User enables showFloatingPanel -> visible
  store.setSettings({ showFloatingPanel: true });
  assert.equal(store.shouldShowFloating.value, true);

  // Fullscreen -> auto-hides, exit fullscreen -> restores
  store.setFullscreen(true);
  assert.equal(store.shouldShowFloating.value, false);
  store.setFullscreen(false);
  assert.equal(store.shouldShowFloating.value, true);

  // User disables showFloatingPanel -> hides
  store.setSettings({ showFloatingPanel: false });
  assert.equal(store.shouldShowFloating.value, false);
});

test('Signals store manages draft filenames, expand/collapse, dismiss/reappear, and toast', () => {
  const store = createVideoBrowserStore({ showFloatingPanel: true });
  const s1 = { id: 's1', title: 'Original Title', drmProtected: false, totalBytes: 50000 };
  store.setSessions([s1]);

  assert.equal(store.getEffectiveName(s1), 'Original Title');
  store.setDraftName('s1', 'Edited_By_User');
  assert.equal(store.getEffectiveName(s1), 'Edited_By_User');

  store.toggleExpanded();
  assert.equal(store.expanded.value, true);
  store.collapse();
  assert.equal(store.expanded.value, false);

  // Dismiss hides panel, new session arriving re-opens visibility
  store.dismiss();
  assert.equal(store.shouldShowFloating.value, false);
  store.setSessions([s1, { id: 's2', title: 'Second Video', drmProtected: false, totalBytes: 60000 }]);
  assert.equal(store.shouldShowFloating.value, true);

  store.showToast('已开始保存：Edited_By_User', 50);
  assert.equal(store.toast.value, '已开始保存：Edited_By_User');

  store.clearDrafts();
  assert.equal(store.getEffectiveName(s1), 'Original Title');
});
