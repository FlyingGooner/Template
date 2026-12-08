// test-all.mjs – kör alla tester i alla appar i en körning (enhet, node:test, i18n, säkerhet och, med --ui, UI i Chromium).
// Körs från mappen där apparna ligger bredvid varandra:  node template/tools/test-all.mjs [--ui] [app ...]
// Exit 1 om något fel. Testerna använder aldrig nätet.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const base = process.cwd(), T = resolve(base, 'template/tools');
const args = process.argv.slice(2), ui = args.includes('--ui');
const APPS = {
  'simple-nutrition': { html: 'simple-nutrition.html', unit: ['unit-plain', 'data/foods.js'] },
  'Stress-control': { html: 'Stress-control.html', unit: ['module'] },
  'budget-buddy': { html: 'budget-buddy.html', unit: ['module'] },
  'Football-not-soccer': { html: 'Football-not-soccer.html', unit: ['unit-plain', 'version.js', 'store.js'] },
  'Shopping-buddy': { html: 'shopping-buddy.html', unit: ['module'] },
  'Power-buddy': { html: 'power-buddy.html', unit: ['module'] },
};
const pick = args.filter((a) => !a.startsWith('--'));
let failed = 0;
function run(app, label, cmd, cmdArgs) {
  const r = spawnSync(cmd, cmdArgs, { cwd: join(base, app), encoding: 'utf8', timeout: 600000 });
  const ok = r.status === 0;
  console.log(`${ok ? 'OK  ' : 'FEL '} ${app}: ${label}`);
  if (!ok) { failed++; console.log(((r.stdout || '') + (r.stderr || '')).split('\n').slice(-25).join('\n')); }
}
for (const [app, c] of Object.entries(APPS)) {
  if (pick.length && !pick.includes(app)) continue;
  if (!existsSync(join(base, app))) { console.log(`--   ${app}: finns inte här`); continue; }
  const unit = c.unit[0] === 'module' ? ['tools/node-unit.mjs', 'tools/tests/unit.test.js']
    : [join(T, 'unit-plain.mjs'), 'tools/tests/unit.test.js', ...c.unit.slice(1)];
  if (existsSync(join(base, app, 'tools/tests/unit.test.js'))) run(app, 'enhetstester', 'node', unit);
  const nodeTests = readdirSync(join(base, app, 'tools/tests')).filter((f) => f.endsWith('.node.mjs')).map((f) => 'tools/tests/' + f);
  if (nodeTests.length) run(app, 'node:test', 'node', ['--test', ...nodeTests]);
  run(app, 'i18n', 'node', [join(T, 'i18n-check.mjs')]);
  run(app, 'säkerhet', 'node', [join(T, 'security.mjs')]);
  if (ui) run(app, 'UI', 'node', [join(T, 'ui-run.js'), join(base, app), c.html]);
}
console.log(failed ? `\n${failed} fel.` : '\nAlla tester gröna.');
process.exit(failed ? 1 : 0);
