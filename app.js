// Template page: version, feature filter, live network-block demo and a start checklist. No network, no HTML strings.
const CONFIG = { prefix: 'tp' }; // localStorage-prefix och cacheprefix i en riktig app
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

$('#version').textContent = 'v' + self.APP_VERSION;

// Filter chips
$$('.chip').forEach((c) => c.addEventListener('click', () => {
  $$('.chip').forEach((x) => x.classList.toggle('on', x === c));
  const f = c.dataset.filter;
  $$('.feat').forEach((d) => { d.hidden = f !== 'all' && d.dataset.cat !== f; });
}));

// Protection check: reads the page's own CSP and browser features. Sends nothing.
$('#check').addEventListener('click', () => {
  const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
  const csp = meta ? meta.content : '';
  const has = (re) => re.test(csp);
  const rows = [
    ['Nätanrop stoppade (connect-src none)', has(/connect-src 'none'/)],
    ['Bara egna skript (script-src self)', has(/script-src 'self'/) && !has(/unsafe-/)],
    ['Inga inbäddade sidor eller plugin (object-src none)', has(/object-src 'none'/)],
    ['Formulär kan inte skicka iväg data (form-action none)', has(/form-action 'none'/)],
    ['Trusted Types krävs', has(/require-trusted-types-for 'script'/)],
    ['Ingen referer skickas', document.querySelector('meta[name="referrer"]')?.content === 'no-referrer'],
    ['Kryptering finns i webbläsaren (crypto.subtle)', !!(self.crypto && self.crypto.subtle)],
  ];
  const ul = $('#checks');
  ul.replaceChildren(...rows.map(([text, ok], i) => {
    const li = document.createElement('li');
    li.className = ok ? 'ok' : 'bad';
    li.textContent = (ok ? '✓ ' : '✗ ') + text;
    setTimeout(() => li.classList.add('in'), 80 * i);
    return li;
  }));
  if (!rows[1][1]) {
    const note = document.createElement('li');
    note.className = 'note in';
    note.textContent = 'Den nedladdade HTML-filen måste ha skripten inbäddade, så där är den regeln lösare. På webbsidan och i den installerade appen gäller den fullt ut.';
    ul.append(note);
  }
});

// Checklist with progress (remembered on this device only).
const KEY = CONFIG.prefix + '.steps';
const boxes = $$('.steps input');
let saved = [];
try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { saved = []; }
if (!Array.isArray(saved)) saved = [];
boxes.forEach((b, i) => { b.checked = saved[i] === true; });
const update = () => {
  const n = boxes.filter((b) => b.checked).length;
  $('#progress').value = n;
  $('#progress-text').textContent = `${n} av ${boxes.length} klara.`;
  try { localStorage.setItem(KEY, JSON.stringify(boxes.map((b) => b.checked))); } catch { /* ignore */ }
};
boxes.forEach((b) => b.addEventListener('change', update));
update();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register(window.trustedTypes ? trustedTypes.createPolicy('sw', { createScriptURL: (u) => (u === 'sw.js' ? u : '') }).createScriptURL('sw.js') : 'sw.js', { updateViaCache: 'none' }).catch(() => { /* page still works */ });
}
