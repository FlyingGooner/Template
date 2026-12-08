// i18n-check.mjs – varje fast svensk text i appens kod (text: '…', placeholder, aria-label, title) och i index.html
// finns i i18n-en.js (eller i den gemensamma ordlistan i i18n.js). Körs från appens mapp:
//   node ../template/tools/i18n-check.mjs        (fel = exit 1, listar texterna som saknas)
// Som Shopping buddys tools/tests/i18n.node.mjs, men för alla appar (moduler och vanliga skript).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const dict = new Map(), pats = [];
const ctx = { self: {}, I18N: { setKey() {}, add(m, p = []) { for (const [k, v] of Object.entries(m)) dict.set(k, v); pats.push(...p); } } };
ctx.self.I18N = ctx.I18N;
vm.runInNewContext(readFileSync(join(root, 'i18n-en.js'), 'utf8'), ctx);
const shared = readFileSync(join(root, 'i18n.js'), 'utf8');
const sv = /[åäöÅÄÖ]/;
const known = (s) => dict.has(s) || dict.has(s.trim()) || shared.includes(`'${s}'`) || pats.some(([re]) => re.test(s))
  || s.split(' · ').every((x) => dict.has(x));
const files = ['app.js', 'main.js', 'apps.js', 'boot-guard.js'].filter((f) => existsSync(join(root, f)));
if (existsSync(join(root, 'views'))) files.push(...readdirSync(join(root, 'views')).filter((f) => f.endsWith('.js')).map((f) => 'views/' + f));
const miss = [];
for (const f of files) {
  const src = readFileSync(join(root, f), 'utf8');
  for (const m of src.matchAll(/(?:\btext|placeholder|'aria-label'|\btitle):\s*'([^'\\$]*)'/g)) {
    const t = m[1].trim();
    if (t && sv.test(t) && !known(t)) miss.push(`${f}: ${t}`);
  }
}
// index.html: text mellan taggar (utanför data-no-tr-block, hjälptexten och <script>/<style>)
let html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
  .replace(/<!--\s*help(?:-en)?:start[\s\S]*?help(?:-en)?:end\s*-->/g, '')
  .replace(/<template\b[\s\S]*?<\/template>/gi, '');
// Ta bort element med data-no-tr eller lang="sv" (räknar nästlade taggar av samma sort).
for (let m; (m = /<(\w+)\b[^>]*\b(?:data-no-tr|lang="sv")\b[^>]*>/.exec(html));) {
  const tag = m[1], re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = m.index + m[0].length;
  let depth = 1, end = html.length;
  for (let t; depth && (t = re.exec(html));) { depth += t[1] ? -1 : 1; if (!depth) end = re.lastIndex; }
  html = html.slice(0, m.index) + html.slice(end);
}
for (const m of html.matchAll(/>([^<>]+)</g)) {
  const t = m[1].replace(/\s+/g, ' ').trim();
  if (t && sv.test(t) && !known(t)) miss.push(`index.html: ${t}`);
}
for (const m of html.matchAll(/\b(?:placeholder|aria-label|title)="([^"]*)"/g)) if (sv.test(m[1]) && !known(m[1].trim())) miss.push(`index.html: ${m[1]}`);
const uniq = [...new Set(miss)];
if (uniq.length) { console.log(`Saknar engelska (${uniq.length}):`); for (const x of uniq) console.log('  ' + x); process.exit(1); }
console.log('i18n: alla fasta texter har engelska.');
