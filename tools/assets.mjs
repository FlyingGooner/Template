// assets.mjs (C49, 2026-12-16) – kontrollerar att sw.js ASSETS innehåller allt appen behöver offline:
// alla lokala filer som index.html pekar på (skript, stilar, ikoner, manifest), alla ES-moduler de importerar och
// manifestets ikoner. Varnar också för poster i ASSETS som inte finns. Körs: node assets.mjs <appmapp>. Exit 1 vid fel.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, relative, dirname } from 'node:path';

const root = resolve(process.argv[2] || '.');
const read = (f) => readFileSync(join(root, f), 'utf8');
const clean = (u) => u.split(/[?#]/)[0].replace(/^\.\//, '');
const local = (u) => u && !/^([a-z]+:|\/\/|#)/i.test(u);
if (!existsSync(join(root, 'sw.js'))) { console.log('assets: ingen sw.js'); process.exit(0); }
const sw = read('sw.js').replace(/\/\/[^\n]*/g, '');
const m = /const\s+ASSETS\s*=\s*\[([\s\S]*?)\]/.exec(sw);
if (!m) { console.log('assets: hittar inte ASSETS i sw.js'); process.exit(1); }
const assets = new Set([...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => clean(x[1])));
const need = new Set(), errs = [], warns = [];
const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<template[\s\S]*?<\/template>/gi, '');
for (const t of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
  const s = /\b(src|href)\s*=\s*["']([^"']+)["']/i.exec(t[0]); if (!s || !local(s[2])) continue;
  if (/rel\s*=\s*["'](canonical|alternate)/i.test(t[0])) continue;
  need.add(clean(s[2]));
}
for (const t of html.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)) if (local(t[1])) need.add(clean(t[1]));
const seen = new Set();
function imports(f) {
  if (seen.has(f) || !/\.m?js$/.test(f) || !existsSync(join(root, f))) return; seen.add(f);
  const code = read(f);
  for (const x of code.matchAll(/^\s*import\s+(?:[^'"]*?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm)) {
    const dep = relative(root, resolve(dirname(join(root, f)), x[1])).replace(/\\/g, '/'); need.add(dep); imports(dep);
  }
}
for (const f of [...need]) imports(f);
if (need.has('manifest.webmanifest') && existsSync(join(root, 'manifest.webmanifest'))) {
  try { for (const i of JSON.parse(read('manifest.webmanifest')).icons || []) if (local(i.src)) need.add(clean(i.src)); } catch { errs.push('manifest.webmanifest går inte att tolka'); }
}
for (const f of need) if (!assets.has(f)) errs.push(`${f} används men saknas i ASSETS (sw.js)`);
for (const f of need) if (!existsSync(join(root, f))) errs.push(`${f} används men finns inte`);
for (const f of assets) if (f && !existsSync(join(root, f))) errs.push(`ASSETS: ${f} finns inte`);
for (const f of assets) if (f && /\.(m?js|css)$/.test(f) && !need.has(f) && f !== 'version.js') warns.push(`ASSETS: ${f} används inte av index.html`);
for (const e of errs) console.log('  ✗ ' + e);
for (const w of warns) console.log('  ! ' + w);
console.log(errs.length ? `assets: ${errs.length} fel.` : `assets: ${need.size} filer, alla i ASSETS${warns.length ? ` (${warns.length} varningar)` : ''}.`);
process.exit(errs.length ? 1 : 0);
