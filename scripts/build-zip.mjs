/**
 * [INPUT]: 依赖 node:child_process、node:fs、node:path 与根目录 manifest.json
 * [OUTPUT]: 将 manifest.json、icons 与 src 打包为 dist/video-browser-v{version}.zip
 * [POS]: scripts 的扩展商店发布包构建脚本；由 npm run build 调用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const zipName = `video-browser-v${manifest.version}.zip`;
const outZip = path.join(distDir, zipName);
if (fs.existsSync(outZip)) fs.rmSync(outZip);

execFileSync('zip', ['-r', '-q', outZip, 'manifest.json', 'icons', 'src'], {
  cwd: root,
  stdio: 'inherit',
});

const stat = fs.statSync(outZip);
console.log(`Built ${path.relative(root, outZip)} (${stat.size} bytes)`);
