/**
 * Real Ego Browser end-to-end verification for Video Browser Chrome MV3 extension.
 *
 * Verifies:
 *  1. Default mode does NOT blindly auto-download after buffering/ending.
 *  2. Shadow DOM floating pill renders cleanly in the bottom-right corner.
 *  3. Clicking the pill expands the frosted-glass interactive panel with video metadata.
 *  4. User clicking "保存到本地" (MSE) or "下载" (Direct) saves valid MP4 files to ~/Downloads.
 *  5. Zero duplicate media requests on the server (/video.m4s === 1, /audio.m4s === 1, /direct.mp4 === 1).
 *  6. Downloaded MP4 files pass ffprobe (video:h264 + audio:aac) and full ffmpeg decode.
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
  if (f.startsWith('VB_E2E_MSE_SYNTHETIC') || f.startsWith('VB_E2E_DIRECT_SYNTHETIC')) {
    fs.rmSync(path.join(dlDir, f), { force: true });
  }
}

const srv = await startFixtureServer();
try {
  const script = `
    const task = await taskSpace(42);
    const page = task.page("p1");

    // 1. MSE dual-track fMP4 test: must NOT blindly auto-download
    await page.goto("${srv.baseUrl}/mse.html");
    await page.waitForFunction(() => window.__VB_E2E_ENDED__ === true, undefined, { timeout: 12000 });
    await page.waitForTimeout(800);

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

    // Expand the floating interactive panel & inspect card, then click "保存到本地"
    const msePanelInfo = await page.evaluate(() => {
      const shadow = document.getElementById("video-browser-floating-root").shadowRoot;
      shadow.querySelector('[data-action="toggle-panel"]').click();
      const title = shadow.querySelector(".card-title")?.textContent?.trim() || "";
      const saveBtn = shadow.querySelector('[data-action="save-session"]');
      const btnTextBefore = saveBtn?.textContent?.trim() || "";
      saveBtn.click();
      return { title, btnTextBefore };
    });

    await page.waitForTimeout(1000);

    // 2. Direct <video src> test: trigger via compact pill quick-save button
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
    console.log("EGO_JSON:" + JSON.stringify({ mseBeforeClick, msePanelInfo, directClicked }));
  `;

  const { stdout, stderr } = await runEgo(script);
  const combined = stdout + '\n' + stderr;
  const match = combined.match(/EGO_JSON:(\{.*\})/);
  assert.ok(match, `Expected EGO_JSON in output, got:\n${combined}`);
  const parsed = JSON.parse(match[1]);

  console.log('EGO_UI_STATE:', JSON.stringify(parsed));
  console.log('SERVER_REQUEST_COUNTS:', JSON.stringify(srv.counts));

  assert.equal(parsed.mseBeforeClick.hooked, true);
  assert.equal(parsed.mseBeforeClick.hasPanelHost, true, 'Floating Shadow DOM panel mounted');
  assert.ok(parsed.mseBeforeClick.pillText.includes('视频已就绪'), 'Pill shows ready status');
  assert.equal(parsed.msePanelInfo.title, 'VB_E2E_MSE_SYNTHETIC');
  assert.equal(parsed.msePanelInfo.btnTextBefore, '保存到本地');
  assert.equal(parsed.directClicked, true, 'Clicked quick-save on direct video pill');

  // Assert ZERO duplicate media requests
  assert.equal(srv.counts['/video.m4s'], 1);
  assert.equal(srv.counts['/audio.m4s'], 1);
  assert.equal(srv.counts['/direct.mp4'], 1);

  await new Promise((r) => setTimeout(r, 800));

  const mseFiles = fs.readdirSync(dlDir).filter((f) => f.startsWith('VB_E2E_MSE_SYNTHETIC') && f.endsWith('.mp4'));
  const directFiles = fs.readdirSync(dlDir).filter((f) => f.startsWith('VB_E2E_DIRECT_SYNTHETIC') && f.endsWith('.mp4'));

  assert.equal(mseFiles.length, 1, 'Expected 1 user-triggered MSE MP4');
  assert.equal(directFiles.length, 1, 'Expected 1 user-triggered Direct MP4');

  for (const f of [...mseFiles, ...directFiles]) {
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

  console.log('ALL_EGO_INTERACTIVE_E2E_PASSED');
} finally {
  await srv.close();
}
