/**
 * [INPUT]: 依赖 node:fs、node:path、manifest.json 以及 src/ 与 scripts/ 目录源码和 AGENTS.md
 * [OUTPUT]: 执行自动化硬门禁校验（800 行红线、L3 契约头、L2 成员同构与父链、Manifest 脚本一致性），失败时非零退出
 * [POS]: scripts 的唯一架构与文档同构门禁探针；由 npm run lint 统一调用
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const MAX_LINES = 800;
const PROTOCOL_MARKER = '[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md';
const GENERATED_FILES = new Set([
  'src/content/floating-panel.js',
  'src/popup/popup.js',
  'src/popup/popup.css',
]);
const L3_EXTS = new Set(['.js', '.jsx', '.mjs']);

const errors = [];

function toRel(absPath) {
  return path.relative(root, absPath).split(path.sep).join('/');
}

function walkDirs(dirAbs) {
  const dirs = [dirAbs];
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('.')) {
      dirs.push(...walkDirs(path.join(dirAbs, entry.name)));
    }
  }
  return dirs;
}

// 1. Check hand-written source files: 800-line ceiling & L3 header completeness
for (const baseDir of ['src', 'scripts']) {
  const baseAbs = path.join(root, baseDir);
  for (const dirAbs of walkDirs(baseAbs)) {
    for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const abs = path.join(dirAbs, entry.name);
      const rel = toRel(abs);
      if (GENERATED_FILES.has(rel)) continue;
      const ext = path.extname(entry.name);
      if (!L3_EXTS.has(ext)) continue;

      const text = fs.readFileSync(abs, 'utf8');
      const lineCount = text.split('\n').length;
      if (lineCount > MAX_LINES) {
        errors.push(`[LINE-LIMIT] ${rel} has ${lineCount} lines (max ${MAX_LINES})`);
      }

      const head = text.slice(0, 1200);
      for (const token of ['[INPUT]:', '[OUTPUT]:', '[POS]:', PROTOCOL_MARKER]) {
        if (!head.includes(token)) {
          errors.push(`[L3-HEADER] ${rel} missing "${token}"`);
        }
      }
    }
  }
}

// 2. Check GEB L2 AGENTS.md completeness, member isomorphism, parent link & protocol marker
for (const baseDir of ['src', 'scripts']) {
  const baseAbs = path.join(root, baseDir);
  for (const dirAbs of walkDirs(baseAbs)) {
    const l2Path = path.join(dirAbs, 'AGENTS.md');
    const dirRel = toRel(dirAbs);
    if (!fs.existsSync(l2Path)) {
      errors.push(`[L2-MISSING] ${dirRel}/AGENTS.md not found`);
      continue;
    }

    const content = fs.readFileSync(l2Path, 'utf8');
    if (!content.includes(PROTOCOL_MARKER)) {
      errors.push(`[L2-PROTOCOL] ${dirRel}/AGENTS.md missing "${PROTOCOL_MARKER}"`);
    }

    const parentMatch = content.match(/^parent:\s*(.+)$/m);
    if (!parentMatch) {
      errors.push(`[L2-PARENT] ${dirRel}/AGENTS.md missing parent link`);
    } else {
      const parentAbs = path.resolve(dirAbs, parentMatch[1].trim());
      if (!fs.existsSync(parentAbs)) {
        errors.push(`[L2-PARENT-BROKEN] ${dirRel}/AGENTS.md -> ${parentMatch[1].trim()} does not exist`);
      }
    }

    const listed = new Set();
    let inMembers = false;
    for (const line of content.split('\n')) {
      if (/^members:\s*$/.test(line)) {
        inMembers = true;
        continue;
      }
      if (inMembers) {
        if (/^\S/.test(line) && line.trim() !== '') {
          inMembers = false;
          continue;
        }
        const m = line.match(/^\s{2}([^:\s]+):/);
        if (m) listed.add(m[1]);
      }
    }

    const actual = new Set();
    for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
      if (entry.name === 'AGENTS.md' || entry.name.startsWith('.')) continue;
      actual.add(entry.isDirectory() ? `${entry.name}/` : entry.name);
    }

    for (const name of actual) {
      if (!listed.has(name)) {
        errors.push(`[L2-UNLISTED] ${dirRel}/AGENTS.md missing member "${name}"`);
      }
    }
    for (const name of listed) {
      if (!actual.has(name)) {
        errors.push(`[L2-GHOST] ${dirRel}/AGENTS.md lists non-existent member "${name}"`);
      }
    }
  }
}

// 3. Check manifest.json script paths exist on disk
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const manifestPaths = [];
if (manifest.background?.service_worker) manifestPaths.push(manifest.background.service_worker);
if (manifest.action?.default_popup) manifestPaths.push(manifest.action.default_popup);
for (const cs of manifest.content_scripts || []) {
  for (const js of cs.js || []) manifestPaths.push(js);
}
for (const rel of manifestPaths) {
  if (!fs.existsSync(path.join(root, rel))) {
    errors.push(`[MANIFEST] missing file referenced by manifest.json: ${rel}`);
  }
}

if (errors.length > 0) {
  console.error(`Gate check failed (${errors.length} issue${errors.length > 1 ? 's' : ''}):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('ALL_GATES_PASSED (line-limit<=800, L3-headers, L2-isomorphism, manifest-integrity)');
