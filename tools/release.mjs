// release.mjs (E87, 2026-12-16) – ersätter release.ps1 i molnet: höjer patch i version.js, bygger single-HTML och kör alla tester.
// Körs i appens mapp:  node ../template/tools/release.mjs [--no-bump] [--no-ui]
// Exit 1 om något test fallerar (versionen är då redan höjd – rätta och kör med --no-bump). Committar inget.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { APPS } from './apps.mjs';

const dir = process.cwd(), app = basename(dir), args = process.argv.slice(2);
const html = APPS[app]?.html || (app === 'template' ? 'template.html' : null);
if (!html) { console.error(`Okänd app "${app}" – kör i en apps mapp.`); process.exit(2); }
if (!args.includes('--no-bump')) {
  const buf = readFileSync('version.js'), bom = buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
  const s = buf.toString('utf8').replace(/^﻿/, '');
  const m = /APP_VERSION\s*=\s*'(\d+)\.(\d+)\.(\d+)'/.exec(s);
  if (!m) { console.error('Hittar ingen APP_VERSION i version.js'); process.exit(2); }
  const v = `${m[1]}.${m[2]}.${+m[3] + 1}`;
  writeFileSync('version.js', (bom ? '﻿' : '') + s.replace(m[0], `APP_VERSION = '${v}'`));
  console.log(`Version ${m[1]}.${m[2]}.${m[3]} → ${v}`);
}
const step = (label, cmd, a, opt = {}) => { const r = spawnSync(cmd, a, { stdio: 'inherit', ...opt }); if (r.status !== 0) { console.error(`FEL: ${label}`); process.exit(1); } };
step('bygg single-HTML', 'node', ['tools/build-single.mjs', '--out', html]);
if (existsSync('tools/build-help.mjs')) step('bygg Hjälp', 'node', ['tools/build-help.mjs']);
if (app !== 'template') step('tester', 'node', [join(resolve(dirname(new URL(import.meta.url).pathname)), 'test-all.mjs'), ...(args.includes('--no-ui') ? [] : ['--ui']), app], { cwd: resolve(dir, '..') });
else step('säkerhet', 'node', ['tools/security.mjs', '.']);
console.log(`Klart: ${app} v${/'([^']+)'/.exec(readFileSync('version.js', 'utf8'))[1]}. Committa och pusha.`);
