// perf.js (D79, 2026-12-16) – tid till första ritningen (FCP) för single-HTML-bygget med 4× strypt CPU (mellannivåtelefon).
// Median av 3 starter. Skriver bara talet (ms) sist. Körs: node perf.js <appmapp> <app>.html
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [dir, file] = process.argv.slice(2), t = dir + '/tools/tests/';
  const seed = fs.existsSync(t + 'ui-seed.json') ? fs.readFileSync(t + 'ui-seed.json', 'utf8') : '{}';
  const before = fs.existsSync(t + 'ui-before.js') ? fs.readFileSync(t + 'ui-before.js', 'utf8') : '';
  const b = await chromium.launch(), ms = [];
  for (let i = 0; i < 4; i++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route(/^https?:/, (r) => r.abort());
    await ctx.addInitScript((seed) => { localStorage.clear(); for (const [k, v] of Object.entries(JSON.parse(seed))) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, seed);
    if (before) await ctx.addInitScript(before);
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto('file://' + dir + '/' + file, { waitUntil: 'load' });
    const fcp = await p.evaluate(() => new Promise((ok) => { const f = () => { const e = performance.getEntriesByName('first-contentful-paint')[0]; if (e) ok(e.startTime); else setTimeout(f, 50); }; f(); }));
    if (i) ms.push(fcp);   // första starten värmer upp
    await ctx.close();
  }
  await b.close();
  ms.sort((a, c) => a - c); console.log(Math.round(ms[1]));
})();
