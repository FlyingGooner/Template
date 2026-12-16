// visual.js (E81, E83, 2026-12-16) – kontrasttest och skärmbildstest i Chromium, utan beroenden utöver Playwright.
// Klickar igenom menyradens flikar i ljust och mörkt tema (390 px) med samma testdata som ui-run.js.
//   node visual.js <appmapp> <app>.html --contrast          text mot sin bakgrund: fel under 4,5:1 (3:1 för stor text).
//                                                           Glas (backdrop-filter) räknas mot sidans bakgrund och korten bakom.
//   node visual.js <appmapp> <app>.html --shots [--update]  jämför mot sparade bilder i tools/tests/.shots/ (inte i git);
//                                                           --update sparar nya. Fel om mer än 0,5 % av punkterna skiljer.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [dir, file] = process.argv.slice(2), A = process.argv.slice(4);
  const doC = A.includes('--contrast'), doS = A.includes('--shots'), upd = A.includes('--update');
  const t = dir + '/tools/tests/', shotDir = t + '.shots/';
  const today = fs.existsSync(t + 'today.txt') ? fs.readFileSync(t + 'today.txt', 'utf8').trim() : null;
  const seed = fs.existsSync(t + 'ui-seed.json') ? fs.readFileSync(t + 'ui-seed.json', 'utf8') : '{}';
  const before = fs.existsSync(t + 'ui-before.js') ? fs.readFileSync(t + 'ui-before.js', 'utf8') : '';
  if (doS) fs.mkdirSync(shotDir, { recursive: true });
  const b = await chromium.launch(); let fails = 0; const errs = [];
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, hasTouch: true, reducedMotion: 'reduce' });
    await ctx.route(/^https?:/, (r) => r.abort());
    await ctx.addInitScript(([today, seed]) => {
      if (today) { const D = Date, fixed = new D(today + 'T10:00:00').getTime(), off = fixed - D.now();
        class FD extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } self.Date = FD; }
      if (!sessionStorage.getItem('seeded')) { localStorage.clear(); for (const [k, v] of Object.entries(JSON.parse(seed))) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); sessionStorage.setItem('seeded', '1'); }
    }, [today, seed]);
    if (before) await ctx.addInitScript(before);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('file://' + dir + '/' + file); await p.waitForTimeout(900);
    const n = await p.evaluate(() => document.querySelectorAll('.tabbar .tab, .tabbar > a, .tabbar > button, #nav > button, #nav > a').length);
    for (let i = 0; i < n; i++) {
      await p.evaluate((i) => { const t = document.querySelectorAll('.tabbar .tab, .tabbar > a, .tabbar > button, #nav > button, #nav > a')[i]; if (t && !t.hidden) t.click(); scrollTo(0, 0); }, i);
      await p.waitForTimeout(400);
      const name = `${i}-${scheme}`;
      if (doC) {
        const bad = await p.evaluate(contrastCheck);
        for (const x of bad) { fails++; console.log(`  ✗ flik ${i} ${scheme}: ${x.r.toFixed(2)}:1 (krav ${x.need}) "${x.text}" ${x.sel}  ${x.fg} på ${x.bg}`); }
      }
      if (doS) {
        const png = await p.screenshot({ fullPage: false }), f = shotDir + name + '.png';
        if (upd || !fs.existsSync(f)) fs.writeFileSync(f, png);
        else {
          const d = await p.evaluate(diff, [fs.readFileSync(f).toString('base64'), png.toString('base64')]);
          if (d > 0.005) { fails++; fs.writeFileSync(shotDir + name + '.ny.png', png); console.log(`  ✗ skärmbild flik ${i} ${scheme}: ${(d * 100).toFixed(2)} % skiljer (ny bild: ${name}.ny.png)`); }
        }
      }
    }
    await ctx.close();
  }
  await b.close();
  if (errs.length) { console.log('pageerrors', errs.slice(0, 5)); fails++; }
  console.log(`${path.basename(dir)}: ${doC ? 'kontrast' : ''}${doC && doS ? ' + ' : ''}${doS ? (upd ? 'skärmbilder sparade' : 'skärmbilder') : ''} – ${fails ? fails + ' fel' : 'ok'}`);
  process.exitCode = fails ? 1 : 0;
})();

// Körs i sidan: synlig text vars kontrast mot den sammansatta bakgrunden är för låg.
function contrastCheck() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true }), cache = new Map();
  const rgba = (c) => { if (cache.has(c)) return cache.get(c); g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; const v = [d[0], d[1], d[2], d[3] / 255]; cache.set(c, v); return v; };
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const out = [], seen = new Set();
  // Bakom glaset (oskarpt): sidans bakgrund och korten – det som rullar under menyn och toppraden.
  const backs = [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.card') || document.body).backgroundColor].map(rgba).filter((c) => c[3] > 0.99);
  if (!backs.length) backs.push([255, 255, 255, 1]);
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, [aria-hidden="true"], [hidden], dialog:not([open]), template, script, style, .g-lens, .g-seg-plate')) continue;
    if (el.matches(':disabled, [aria-disabled="true"]') || el.closest(':disabled')) continue;
    const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!txt || !/[\p{L}\p{N}]/u.test(txt)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(el); if (cs.visibility !== 'visible' || +cs.opacity === 0 || parseFloat(cs.fontSize) < 6) continue;
    // Bakgrund: lager uppifrån och ned tills en helt täckande färg. Bild/gradient → hoppa över (kan inte räknas säkert).
    const layers = []; let op = 1, base = null, glass = false, img = false;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n); op *= +s.opacity;
      if (s.backgroundImage !== 'none' && !/^url\(/.test(s.backgroundImage) && n !== document.documentElement && n !== document.body) { img = true; break; }
      const lensC = s.backdropFilter && s.backdropFilter !== 'none' && n.querySelector(':scope > .g-lens');
      if (lensC && el.closest(':is(.on, .active, [aria-current="page"])')) { const lc = rgba(getComputedStyle(lensC).backgroundColor); if (lc[3] > 0) layers.push(lc); }
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 0.999) { base = c; break; } }
      if (s.backdropFilter && s.backdropFilter !== 'none') { glass = true; break; }
    }
    if (img) continue;
    const bases = base ? [null] : glass ? backs : [rgba(getComputedStyle(document.body).backgroundColor)[3] ? rgba(getComputedStyle(document.body).backgroundColor) : [255, 255, 255, 1]];
    const fg0 = rgba(cs.color); fg0[3] *= op;
    let worst = 99, wfg, wbg;
    for (const b0 of bases) {
      let bg = b0 || layers[layers.length - 1];
      for (let i = layers.length - (b0 ? 1 : 2); i >= 0; i--) bg = over(layers[i], bg);
      const fg = over(fg0, bg), q = ratio(fg, bg);
      if (q < worst) { worst = q; wfg = fg; wbg = bg; }
    }
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
    const need = big ? 3 : 4.5;
    if (worst + 0.005 < need) {
      const sel = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('');
      const k = sel + '|' + Math.round(worst * 10); if (seen.has(k)) continue; seen.add(k);
      out.push({ r: worst, need, text: txt.slice(0, 30), sel, fg: hex(wfg), bg: hex(wbg) + (glass ? ' (glas)' : '') });
    }
  }
  return out;
}
// Körs i sidan: andel punkter som skiljer (mer än 24 per kanal) mellan två PNG-bilder.
async function diff([a, b]) {
  const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + s; });
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  if (ia.width !== ib.width || ia.height !== ib.height) return 1;
  const px = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
  const da = px(ia), db = px(ib); let n = 0;
  for (let k = 0; k < da.length; k += 4) if (Math.abs(da[k] - db[k]) > 24 || Math.abs(da[k + 1] - db[k + 1]) > 24 || Math.abs(da[k + 2] - db[k + 2]) > 24) n++;
  return n / (da.length / 4);
}
