// lint.mjs (C60, 2026-12-16) – enkel lint utan beroenden. Fel: console.log/debugger i appens kod. Varning: exporter som
// ingen annan fil importerar (ES-modulapparna), och mer än 20 !important i styles.css (mål i SPEC-V6 punkt 41).
// Körs: node lint.mjs <appmapp>. Exit 1 vid fel. (innerHTML, style-attribut m.m. kontrolleras av security.mjs.)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

const root = resolve(process.argv[2] || '.');
const SKIP = new Set(['.git', 'node_modules', 'dist', 'docs', 'tools', 'data', 'icons']);
const files = [];
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(p); } else if (/\.m?js$/.test(e.name)) files.push(p); } })(root);
const rel = (p) => relative(root, p).replace(/\\/g, '/');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const errs = [], warns = [], src = new Map(files.map((f) => [f, strip(readFileSync(f, 'utf8'))]));
for (const [f, s] of src) {
  if (/(^|[^.\w])console\.log\s*\(/.test(s)) errs.push(`${rel(f)}: console.log`);
  if (/^\s*debugger\s*;?\s*$/m.test(s)) errs.push(`${rel(f)}: debugger`);
}
const all = [...src.values()].join('\n');
for (const [f, s] of src) for (const m of s.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/gm)) {
  const n = m[1], uses = all.match(new RegExp(`\\b${n.replace(/\$/g, '\\$')}\\b`, 'g')) || [];
  if (uses.length <= (s.match(new RegExp(`\\b${n.replace(/\$/g, '\\$')}\\b`, 'g')) || []).length && !/tools\//.test(rel(f))) {
    const tests = existsSync(join(root, 'tools/tests')) ? readdirSync(join(root, 'tools/tests')).map((t) => { try { return readFileSync(join(root, 'tools/tests', t), 'utf8'); } catch { return ''; } }).join('\n') : '';
    if (!new RegExp(`\\b${n}\\b`).test(tests) && !new RegExp(`\\b${n}\\b`).test(s.replace(m[0], ''))) warns.push(`${rel(f)}: export ${n} används inte`);
  }
}
if (existsSync(join(root, 'styles.css'))) { const n = (readFileSync(join(root, 'styles.css'), 'utf8').match(/!important/g) || []).length; if (n > 20) warns.push(`styles.css: ${n} !important (mål ≤ 20)`); }
for (const e of errs) console.log('  ✗ ' + e);
for (const w of warns) console.log('  ! ' + w);
console.log(errs.length ? `lint: ${errs.length} fel.` : `lint: inga fel${warns.length ? `, ${warns.length} varningar` : ''}.`);
process.exit(errs.length ? 1 : 0);
