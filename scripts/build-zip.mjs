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
