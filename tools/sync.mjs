// sync.mjs (E88, 2026-12-16) – kopierar de gemensamma filerna från template/ till alla appar, eller kontrollerar att de är lika.
// Körs från mappen där apparna ligger:  node template/tools/sync.mjs [--check] [app ...]
// --check ändrar inget och ger exit 1 om någon kopia skiljer sig. Filer som en app inte har rörs inte (t.ex. glass i en äldre app).
import { existsSync, readFileSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APPS, SHARED } from './apps.mjs';

const base = process.cwd(), T = resolve(base, 'template');
const args = process.argv.slice(2), check = args.includes('--check'), pick = args.filter((a) => !a.startsWith('--'));
let diff = 0, copied = 0;
for (const app of Object.keys(APPS)) {
  if (pick.length && !pick.includes(app)) continue;
  if (!existsSync(join(base, app))) continue;
  for (const f of SHARED) {
    const src = join(T, f), dst = join(base, app, f);
    if (!existsSync(src) || !existsSync(dst)) continue;
    if (readFileSync(src).equals(readFileSync(dst))) continue;
    if (check) { diff++; console.log(`SKILJER ${app}/${f}`); } else { copyFileSync(src, dst); copied++; console.log(`kopierad ${app}/${f}`); }
  }
}
if (check) { console.log(diff ? `${diff} kopior skiljer sig från template/ (kör utan --check för att kopiera).` : 'Alla gemensamma filer är lika.'); process.exit(diff ? 1 : 0); }
console.log(copied ? `${copied} filer kopierade.` : 'Inget att kopiera.');
