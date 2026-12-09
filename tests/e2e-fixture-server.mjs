import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export function startFixtureServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vb-e2e-'));
  const vPath = path.join(tmpDir, 'video.m4s');
  const aPath = path.join(tmpDir, 'audio.m4s');
  const directPath = path.join(tmpDir, 'direct.mp4');

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f', 'lavfi',
      '-i', 'testsrc=duration=3:size=640x360:rate=25',
      '-c:v', 'libx264',
      '-profile:v', 'baseline',
      '-level', '3.0',
      '-pix_fmt', 'yuv420p',
      '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
      '-f', 'mp4',
      vPath,
    ],
    { stdio: 'ignore' }
  );

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f', 'lavfi',
      '-i', 'sine=frequency=440:duration=3:sample_rate=48000',
      '-c:a', 'aac',
      '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
      '-f', 'mp4',
      aPath,
    ],
    { stdio: 'ignore' }
  );

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f', 'lavfi',
      '-i', 'testsrc=duration=3:size=640x360:rate=25',
      '-f', 'lavfi',
      '-i', 'sine=frequency=440:duration=3:sample_rate=48000',
      '-c:v', 'libx264',
      '-profile:v', 'baseline',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-movflags', '+faststart',
      '-f', 'mp4',
      directPath,
    ],
    { stdio: 'ignore' }
  );

  const vBytes = fs.readFileSync(vPath);
  const aBytes = fs.readFileSync(aPath);
  const directBytes = fs.readFileSync(directPath);

  const counts = {
    '/video.m4s': 0,
    '/audio.m4s': 0,
    '/direct.mp4': 0,
  };

  const mseHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>VB_E2E_MSE_SYNTHETIC</title></head>
<body>
  <h1>Synthetic Dual-Track fMP4 MSE Fixture</h1>
  <video id="player" controls muted playsinline width="320" height="240"></video>
  <pre id="log"></pre>
  <script>
    const logEl = document.getElementById('log');
    function log(msg) { logEl.textContent += msg + '\\n'; }

    
    const video = document.getElementById('player');
    const ms = new MediaSource();
    video.src = URL.createObjectURL(ms);

    ms.addEventListener('sourceopen', async () => {
      try {
        const vBuf = ms.addSourceBuffer('video/mp4; codecs="avc1.42E01E"');
        const aBuf = ms.addSourceBuffer('audio/mp4; codecs="mp4a.40.2"');

        const [vResp, aResp] = await Promise.all([
          fetch('/video.m4s'),
          fetch('/audio.m4s'),
        ]);
        const [vArr, aArr] = await Promise.all([
          vResp.arrayBuffer(),
          aResp.arrayBuffer(),
        ]);

        await new Promise((resolve) => {
          vBuf.addEventListener('updateend', resolve, { once: true });
          vBuf.appendBuffer(vArr);
        });
        await new Promise((resolve) => {
          aBuf.addEventListener('updateend', resolve, { once: true });
          aBuf.appendBuffer(aArr);
        });

        ms.endOfStream();
        log('APPEND_DONE');
        await video.play();
        log('PLAYING');
      } catch (err) {
        log('ERROR: ' + err.message);
      }
    });

    video.addEventListener('ended', () => {
      log('ENDED');
      window.__VB_E2E_ENDED__ = true;
    });
  </script>
</body>
</html>`;

  const directHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>VB_E2E_DIRECT_SYNTHETIC</title></head>
<body>
  <h1>Synthetic Direct MP4 Fixture</h1>
  <video id="player" controls muted playsinline width="320" height="240" src="/direct.mp4"></video>
  <pre id="log"></pre>
  <script>
    const video = document.getElementById('player');
    video.addEventListener('ended', () => { window.__VB_E2E_ENDED__ = true; });
    video.play().catch(() => {});
  </script>
</body>
</html>`;

  const iframeHostHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>VB_E2E_IFRAME_HOST</title></head>
<body>
  <h1>Top Frame Hosting Embedded MSE Video Iframe</h1>
  <iframe id="embed" src="/mse.html" width="400" height="320"></iframe>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/iframe-host.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(iframeHostHtml);
    } else if (urlPath === '/mse.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(mseHtml);
    } else if (urlPath === '/direct.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(directHtml);
    } else if (urlPath === '/video.m4s') {
      counts['/video.m4s']++;
      res.writeHead(200, {
        'Content-Type': 'video/mp4',
        'Content-Length': vBytes.length,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(vBytes);
    } else if (urlPath === '/audio.m4s') {
      counts['/audio.m4s']++;
      res.writeHead(200, {
        'Content-Type': 'audio/mp4',
        'Content-Length': aBytes.length,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(aBytes);
    } else if (urlPath === '/direct.mp4') {
      counts['/direct.mp4']++;
      res.writeHead(200, {
        'Content-Type': 'video/mp4',
        'Content-Length': directBytes.length,
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(directBytes);
    } else if (urlPath === '/stats') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(counts));
    } else {
      res.writeHead(404);
      res.end('Not Found');
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        port: addr.port,
        baseUrl: `http://127.0.0.1:${addr.port}`,
        counts,
        close: () =>
          new Promise((done) => {
            server.close(() => {
              fs.rmSync(tmpDir, { recursive: true, force: true });
              done();
            });
          }),
      });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const srv = await startFixtureServer();
  console.log(JSON.stringify({ port: srv.port, baseUrl: srv.baseUrl }));
}
