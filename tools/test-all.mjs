// test-all.mjs – kör alla tester i alla appar (E86). Körs från mappen där apparna ligger bredvid varandra:
//   node template/tools/test-all.mjs [--ui] [--shots] [--perf] [--update-budget] [app ...]
// Alltid: gemensamma filer lika (sync --check), enhet, node:test, i18n, säkerhet, lint, ASSETS och storleksbudget.
// --ui: UI-testerna, samma tester utan glas (hög kontrast + minskad genomskinlighet) och kontrasttest.
// --shots: skärmbilder mot sparade (tools/tests/.shots/, inte i git). --perf: tid till första ritningen mot budget.
// --update-budget: sparar nuvarande storlek (och tid med --perf) som ny budget i template/tools/budget.json.
// Budget (D80): fel om single-HTML växer mer än 5 % eller första ritningen blir mer än 20 % långsammare.
// Exit 1 om något fel. Testerna använder aldrig nätet.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APPS } from './apps.mjs';

const base = process.cwd(), T = resolve(base, 'template/tools');
const args = process.argv.slice(2), has = (f) => args.includes(f);
const ui = has('--ui'), shots = has('--shots'), perf = has('--perf'), upd = has('--update-budget');
const pick = args.filter((a) => !a.startsWith('--'));
const budgetFile = join(T, 'budget.json');
const budget = existsSync(budgetFile) ? JSON.parse(readFileSync(budgetFile, 'utf8')) : {};
let failed = 0; const table = [];
function run(app, label, cmd, cmdArgs, env) {
  const r = spawnSync(cmd, cmdArgs, { cwd: join(base, app), encoding: 'utf8', timeout: 600000, env: { ...process.env, ...env } });
  const ok = r.status === 0;
  console.log(`${ok ? 'OK  ' : 'FEL '} ${app}: ${label}`);
  if (!ok) { failed++; console.log(((r.stdout || '') + (r.stderr || '')).split('\n').slice(-25).join('\n')); }
  return { ok, out: r.stdout || '' };
}
const sync = spawnSync('node', [join(T, 'sync.mjs'), '--check', ...pick], { cwd: base, encoding: 'utf8' });
console.log(`${sync.status === 0 ? 'OK  ' : 'FEL '} gemensamma filer lika i alla appar`);
if (sync.status !== 0) { failed++; console.log(sync.stdout); }
for (const [app, c] of Object.entries(APPS)) {
  if (pick.length && !pick.includes(app)) continue;
  if (!existsSync(join(base, app))) { console.log(`--   ${app}: finns inte här`); continue; }
  const row = { app }, mark = (k, r) => { row[k] = r.ok ? 'ok' : 'FEL'; return r; };
  const unit = c.unit[0] === 'module' ? ['tools/node-unit.mjs', 'tools/tests/unit.test.js']
    : [join(T, 'unit-plain.mjs'), 'tools/tests/unit.test.js', ...c.unit.slice(1)];
  if (existsSync(join(base, app, 'tools/tests/unit.test.js'))) mark('enhet', run(app, 'enhetstester', 'node', unit));
  const nodeTests = readdirSync(join(base, app, 'tools/tests')).filter((f) => f.endsWith('.node.mjs')).map((f) => 'tools/tests/' + f);
  if (nodeTests.length) mark('node', run(app, 'node:test', 'node', ['--test', ...nodeTests]));
  mark('i18n', run(app, 'i18n', 'node', [join(T, 'i18n-check.mjs')]));
  mark('säk', run(app, 'säkerhet', 'node', [join(T, 'security.mjs')]));
  mark('lint', run(app, 'lint', 'node', [join(T, 'lint.mjs'), '.']));
  mark('assets', run(app, 'ASSETS', 'node', [join(T, 'assets.mjs'), '.']));
  const html = join(base, app, c.html), b = budget[app] || {};
  if (existsSync(html)) {
    const kb = Math.round(statSync(html).size / 1024);
    if (upd) b.kb = kb;
    const over = b.kb && kb > b.kb * 1.05;
    row.kB = `${kb}${b.kb ? (over ? ` (>${b.kb})` : '') : ''}`;
    console.log(`${over ? 'FEL ' : 'OK  '} ${app}: storlek ${kb} kB${b.kb ? ` (budget ${b.kb} kB + 5 %)` : ' (ingen budget än)'}`);
    if (over) failed++;
  }
  if (ui) {
    mark('UI', run(app, 'UI', 'node', [join(T, 'ui-run.js'), join(base, app), c.html]));
    mark('utan glas', run(app, 'UI utan glas', 'node', [join(T, 'ui-run.js'), join(base, app), c.html], { UIMEDIA: 'prefers-contrast=more,prefers-reduced-transparency=reduce' }));
    mark('kontrast', run(app, 'kontrast', 'node', [join(T, 'visual.js'), join(base, app), c.html, '--contrast']));
  }
  if (shots) mark('bilder', run(app, 'skärmbilder', 'node', [join(T, 'visual.js'), join(base, app), c.html, '--shots']));
  if (perf) {
    const r = run(app, 'första ritningen', 'node', [join(T, 'perf.js'), join(base, app), c.html]);
    const ms = parseInt(r.out.trim().split('\n').pop(), 10);
    if (r.ok && ms) {
      if (upd) b.fcp = ms;
      const slow = b.fcp && ms > b.fcp * 1.2;
      row.ms = `${ms}${slow ? ` (>${b.fcp})` : ''}`;
      console.log(`${slow ? 'FEL ' : 'OK  '} ${app}: första ritningen ${ms} ms med 4× strypt CPU${b.fcp ? ` (budget ${b.fcp} ms + 20 %)` : ''}`);
      if (slow) failed++;
    }
  }
  budget[app] = b; table.push(row);
}
if (upd) { writeFileSync(budgetFile, JSON.stringify(budget, null, 2) + '\n'); console.log('Budget sparad i template/tools/budget.json.'); }
const cols = [...new Set(table.flatMap((r) => Object.keys(r)))];
const w = cols.map((k) => Math.max(k.length, ...table.map((r) => String(r[k] ?? '–').length)));
console.log('\n' + cols.map((k, i) => k.padEnd(w[i])).join('  '));
for (const r of table) console.log(cols.map((k, i) => String(r[k] ?? '–').padEnd(w[i])).join('  '));
console.log(failed ? `\n${failed} fel.` : '\nAlla tester gröna.');
process.exit(failed ? 1 : 0);
