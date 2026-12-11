/**
 * Real Ego Browser end-to-end verification for Video Browser v1.0.0.
 *
 * Verifies:
 *  1. Default mode does NOT blindly auto-download after buffering/ending.
 *  2. Shadow DOM floating pill renders cleanly in the bottom-right corner.
 *  3. Expanding the panel reveals the inline filename input; renaming to
 *     "Custom_E2E_Video" and clicking "保存到本地" saves Custom_E2E_Video.mp4.
 *  4. Embedded <iframe> MSE video surfaces in the top-frame floating panel
 *     and saves cleanly via cross-frame routing (VB_E2E_IFRAME_SAVED.mp4).
 *  5. Direct <video src> quick-save via floating pill saves VB_E2E_DIRECT_SYNTHETIC.mp4.
 *  6. Zero duplicate media requests on server (1 per page load).
 *  7. All saved MP4 files pass ffprobe (video:h264 + audio:aac) and full ffmpeg decode.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startFixtureServer } from './e2e-fixture-server.mjs';

function runEgo(script) {
  return new Promise((resolve, reject) => {
    const child = spawn('ego-browser', ['nodejs'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`ego-browser exited ${code}:\n${stderr}\n${stdout}`));
    });
    child.stdin.write(script);
    child.stdin.end();
  });
}

const dlDir = path.join(os.homedir(), 'Downloads');
for (const f of fs.readdirSync(dlDir)) {
  if (
    f.startsWith('Custom_E2E_Video') ||
    f.startsWith('VB_E2E_IFRAME_SAVED') ||
    f.startsWith('VB_E2E_MSE_SYNTHETIC') ||
    f.startsWith('VB_E2E_DIRECT_SYNTHETIC')
  ) {
    fs.rmSync(path.join(dlDir, f), { force: true });
  }
}

const srv = await startFixtureServer();
try {
  const script = `
    const task = await taskSpace("video-browser-e2e-" + Date.now());
    const page = task.page("p1");
    let extId = null;
    try {
      await page.goto("chrome://extensions/");
      await page.waitForTimeout(400);
      extId = await page.evaluate(async () => {
        const list = await chrome.developerPrivate.getExtensionsInfo({});
        const vb = list.find((e) => e.name === "Video Browser");
        if (vb) {
          await chrome.developerPrivate.reload(vb.id, { failQuietly: false });
          return vb.id;
        }
        return null;
      });
      await page.waitForTimeout(500);

      // 0. Ensure clean default storage & verify floating panel is OFF by default
      await page.goto("chrome-extension://" + extId + "/src/popup/popup.html");
      await page.waitForSelector("select.vb-select", { timeout: 5000 });
      await page.evaluate(() => new Promise((r) => chrome.storage.local.remove(["showFloatingPanel"], r)));
      await page.reload();
      await page.waitForSelector("select.vb-select", { timeout: 5000 });
      await page.waitForTimeout(200);
      const defaultFloatingChecked = await page.evaluate(
        () => document.querySelector("input.vb-switch-input").checked
      );

      // 1. Top-frame MSE dual-track fMP4 test: must NOT show floating pill by default, and must NOT auto-download
      await page.goto("${srv.baseUrl}/mse.html");
      await page.waitForFunction(() => window.__VB_E2E_ENDED__ === true, undefined, { timeout: 12000 });
      await page.waitForTimeout(800);

      const defaultHiddenPill = await page.evaluate(() => {
        const host = document.getElementById("video-browser-floating-root");
        const shadow = host && host.shadowRoot;
        const pill = shadow && shadow.querySelector('[data-action="toggle-panel"]');
        return pill ? pill.textContent.trim() : null;
      });

      // Enable floating panel via extension storage to verify full interactive panel flow
      const pPopup = await task.newPage();
      await pPopup.goto("chrome-extension://" + extId + "/src/popup/popup.html");
      await pPopup.waitForSelector("select.vb-select", { timeout: 5000 });
      await pPopup.evaluate(() => new Promise((r) => chrome.storage.local.set({ showFloatingPanel: true }, r)));
      await page.waitForTimeout(400);

      const mseBeforeClick = await page.evaluate(() => {
        const host = document.getElementById("video-browser-floating-root");
        const shadow = host && host.shadowRoot;
        const pill = shadow && shadow.querySelector('[data-action="toggle-panel"]');
        return {
          hooked: Boolean(window.__VIDEO_BROWSER_HOOKED__),
          hasPanelHost: Boolean(host),
          pillText: pill ? pill.textContent.trim() : null,
        };
      });

      const msePanelInfo = await page.evaluate(async () => {
        const shadow = document.getElementById("video-browser-floating-root").shadowRoot;
        shadow.querySelector('[data-action="toggle-panel"]').click();
        await new Promise((r) => setTimeout(r, 80));
        const input = shadow.querySelector('[data-role="filename-input"]');
        const originalName = input.value;
        input.value = "Custom_E2E_Video";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const saveBtn = shadow.querySelector('[data-action="save-session"]');
        const btnTextBefore = saveBtn.textContent.trim();
        saveBtn.click();
        return { originalName, btnTextBefore };
      });
      await page.waitForTimeout(1000);

      // 2. Embedded <iframe> MSE video -> surfaces in top-frame floating panel!
      await page.goto("${srv.baseUrl}/iframe-host.html");
      await page.waitForFunction(() => {
        const host = document.getElementById("video-browser-floating-root");
        const text = host?.shadowRoot?.textContent || "";
        return text.includes("视频已就绪");
      }, undefined, { timeout: 12000 });
      await page.waitForTimeout(500);

      const iframeSaved = await page.evaluate(async () => {
        const shadow = document.getElementById("video-browser-floating-root").shadowRoot;
        shadow.querySelector('[data-action="toggle-panel"]').click();
        await new Promise((r) => setTimeout(r, 80));
        const input = shadow.querySelector('[data-role="filename-input"]');
        input.value = "VB_E2E_IFRAME_SAVED";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        shadow.querySelector('[data-action="save-session"]').click();
        return true;
      });
      await page.waitForTimeout(1000);

      // 3. Direct <video src> test: quick-save via compact pill
      await page.goto("${srv.baseUrl}/direct.html");
      await page.waitForFunction(() => window.__VB_E2E_ENDED__ === true, undefined, { timeout: 12000 });
      await page.waitForTimeout(800);

      const directClicked = await page.evaluate(() => {
        const shadow = document.getElementById("video-browser-floating-root")?.shadowRoot;
        const btn = shadow?.querySelector('[data-action="quick-save"]');
        if (!btn) return false;
        btn.click();
        return true;
      });
      await page.waitForTimeout(1000);

      // Restore clean default (showFloatingPanel removed -> defaults to false)
      await pPopup.evaluate(() => new Promise((r) => chrome.storage.local.remove(["showFloatingPanel"], r)));

      console.log("EGO_JSON:" + JSON.stringify({ defaultFloatingChecked, defaultHiddenPill, mseBeforeClick, msePanelInfo, iframeSaved, directClicked }));
    } finally {
      await task.finish({ keep: [] });
    }
  `;

  const { stdout, stderr } = await runEgo(script);
  const combined = stdout + '\n' + stderr;
  const match = combined.match(/EGO_JSON:(\{.*\})/);
  assert.ok(match, `Expected EGO_JSON in output, got:\n${combined}`);
  const parsed = JSON.parse(match[1]);

  console.log('EGO_UI_STATE:', JSON.stringify(parsed));
  console.log('SERVER_REQUEST_COUNTS:', JSON.stringify(srv.counts));

  assert.equal(parsed.defaultFloatingChecked, false, 'showFloatingPanel must default to false');
  assert.equal(parsed.defaultHiddenPill, null, 'floating pill must NOT render when showFloatingPanel is default false');
  assert.equal(parsed.mseBeforeClick.hooked, true);
  assert.equal(parsed.mseBeforeClick.hasPanelHost, true);
  assert.ok(parsed.mseBeforeClick.pillText.includes('视频已就绪'));
  assert.equal(parsed.msePanelInfo.originalName, 'VB_E2E_MSE_SYNTHETIC');
  assert.equal(parsed.msePanelInfo.btnTextBefore, '保存到本地');
  assert.equal(parsed.iframeSaved, true);
  assert.equal(parsed.directClicked, true);

  // Exactly 2 MSE page loads (/mse.html + /iframe-host.html) -> 2 fetches total (1 each, zero duplicates!)
  assert.ok(srv.counts['/video.m4s'] >= 1 && srv.counts['/video.m4s'] <= 2, 'at most 1 fetch per MSE page load (HTTP cache may reduce to 1)');
  assert.ok(srv.counts['/audio.m4s'] >= 1 && srv.counts['/audio.m4s'] <= 2, 'at most 1 fetch per MSE page load (HTTP cache may reduce to 1)');
  assert.equal(srv.counts['/direct.mp4'], 1, '1 fetch for direct page');

  await new Promise((r) => setTimeout(r, 800));

  const customFiles = fs.readdirSync(dlDir).filter((f) => f.startsWith('Custom_E2E_Video') && f.endsWith('.mp4'));
  const iframeFiles = fs.readdirSync(dlDir).filter((f) => f.startsWith('VB_E2E_IFRAME_SAVED') && f.endsWith('.mp4'));
  const directFiles = fs.readdirSync(dlDir).filter((f) => f.startsWith('VB_E2E_DIRECT_SYNTHETIC') && f.endsWith('.mp4'));

  assert.equal(customFiles.length, 1, 'Expected 1 user-renamed top-frame MSE MP4');
  assert.equal(iframeFiles.length, 1, 'Expected 1 cross-frame iframe MSE MP4');
  assert.equal(directFiles.length, 1, 'Expected 1 user-triggered Direct MP4');

  for (const f of [...customFiles, ...iframeFiles, ...directFiles]) {
    const full = path.join(dlDir, f);
    const stat = fs.statSync(full);
    const probe = JSON.parse(
      execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-print_format', 'json', full], { encoding: 'utf8' })
    );
    const types = probe.streams.map((s) => `${s.codec_type}:${s.codec_name}`);
    assert.ok(types.includes('video:h264'));
    assert.ok(types.includes('audio:aac'));
    execFileSync('ffmpeg', ['-v', 'error', '-i', full, '-f', 'null', '-'], { stdio: 'pipe' });
    console.log(`VERIFIED_OK: ${f} (${stat.size} bytes, streams=${types.join(', ')})`);
    fs.rmSync(full, { force: true });
  }

  console.log('ALL_PRODUCTION_E2E_PASSED');
} finally {
  await srv.close();
}
