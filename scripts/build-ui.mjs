/**
 * [INPUT]: 依赖 esbuild、node:fs、node:path 与 src/ui 入口源码
 * [OUTPUT]: 打包生成 src/content/floating-panel.js、src/popup/popup.js 并同步 src/popup/popup.css
 * [POS]: scripts 的前端资源构建入口；由 npm run build:ui 调用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

await esbuild.build({
  entryPoints: [path.join(root, 'src/ui/floating-panel-entry.jsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome114'],
  jsx: 'automatic',
  jsxImportSource: 'preact',
  inject: [],
  loader: { '.css': 'text' },
  outfile: path.join(root, 'src/content/floating-panel.js'),
});

await esbuild.build({
  entryPoints: [path.join(root, 'src/ui/popup-entry.jsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome114'],
  jsx: 'automatic',
  jsxImportSource: 'preact',
  outfile: path.join(root, 'src/popup/popup.js'),
});

fs.copyFileSync(
  path.join(root, 'src/ui/styles/popup.css'),
  path.join(root, 'src/popup/popup.css')
);

const fpSize = fs.statSync(path.join(root, 'src/content/floating-panel.js')).size;
const popSize = fs.statSync(path.join(root, 'src/popup/popup.js')).size;
console.log(`Built UI bundles: floating-panel.js (${fpSize} B), popup.js (${popSize} B)`);
