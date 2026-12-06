// Template: an app that shows what every app gets from the template, and why. No data, no network, no HTML strings.
const CONFIG = { prefix: 'tp' }; // localStorage-prefix och cacheprefix i en riktig app

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
}

// ---------- Content: what (vad) and why (varför) ----------
const SECURITY = [
  ['🌐', 'Helt lokalt', 'Inga nätverksanrop',
    "CSP-regeln connect-src 'none' gör att sidan inte kan skicka något någonstans. Inga externa skript, typsnitt eller bilder.",
    'Det som aldrig skickas kan aldrig läcka. Ingen server att hacka, ingen spårning, och appen fungerar utan nät.'],
  ['🧱', 'Strikt CSP', 'Bara egna skript och stilar',
    'Content Security Policy tillåter bara appens egna filer. Inga inbäddade skript, inga on*- eller style-attribut, ingen eval.',
    'Även om något elakt skulle hamna i datan kan det inte köras. Det stoppar hela klassen av XSS-attacker.'],
  ['🔏', 'Trusted Types', 'Webbläsaren vägrar osäker HTML',
    "require-trusted-types-for 'script' gör att webbläsaren stoppar innerHTML och liknande.",
    'Ett andra skyddsnät: även ett misstag i koden kan inte öppna för inskjuten kod.'],
  ['✍️', 'Säker rendering', 'textContent och el(), aldrig HTML',
    'Allt ritas som text via textContent eller el(). Länkar sätts aldrig från användarens data.',
    'Text är alltid bara text. En listpost som heter <script> visas som just det, inget mer.'],
  ['✅', 'Validering', 'Allt som läses in kontrolleras',
    'localStorage, import och backup går genom validate() innan något används. Ogiltigt hoppas över.',
    'En trasig eller manipulerad fil kan inte krascha appen eller förstöra din data.'],
  ['📍', 'Data bara på enheten', 'localStorage, inget annat',
    'All data sparas i localStorage under appens prefix. Inga cookies, ingen IndexedDB, inget konto, ingen synk.',
    'Ingen annan har en kopia. Appen vet inget om dig som den kan förlora eller sälja.'],
  ['🔐', 'Krypterad backup', 'AES-GCM 256, ett tryck',
    'Backup-filen krypteras med AES-GCM 256 och PBKDF2-SHA256 (600 000 iterationer), nytt salt och IV per fil. Lösenordet skapas automatiskt; egen kod går att välja.',
    'Datan finns bara på telefonen. En krypterad fil kan sparas i molnet eller mejlas utan att någon annan kan läsa den.'],
  ['↩️', 'Säker import med Ångra', 'Kontroll, bekräftelse, Ångra',
    'Filen kontrolleras, du ser en sammanfattning och bekräftar. Fel ändrar ingenting, och allt kan ångras.',
    'Man ska aldrig kunna förlora data på ett feltryck.'],
  ['🗑️', 'Papperskorg och Radera allt', 'Inget försvinner av misstag',
    'Borttaget hamnar i papperskorgen. Radera all data tar bara appens egna nycklar.',
    'Trygghet att städa, och full kontroll när man vill börja om.'],
  ['⚙️', 'Service worker bara för egna filer', 'Rör aldrig andra sidor',
    'Service workern svarar bara på GET från appens egen origin och raderar bara appens egna cacher.',
    'Apparna delar adress på GitHub Pages. Ingen app kan störa en annan.'],
  ['🔑', 'Inga hemligheter', 'Inga nycklar i koden',
    'Inga API-nycklar, lösenord eller tokens i repot. Säkerhetskontrollen letar efter dem.',
    'Koden är öppen på GitHub. Det som inte finns där kan inte stjälas.'],
  ['🔍', 'Säkerhetskontroll', 'Körs före varje commit',
    'tools/security.mjs kontrollerar CSP, farliga mönster, externa adresser, hemligheter, service worker och gemensamma filer. Agenten sakerhet granskar på djupet.',
    'Regler som kontrolleras automatiskt glöms inte bort, inte heller om ett år.'],
];
const FEATURES = [
  ['📱', 'Installeras som app', 'PWA, fungerar offline',
    'Service worker och manifest gör att appen kan läggas på hemskärmen och startar utan nät.',
    'Känns som en riktig app, utan App Store och utan konto.'],
  ['🎨', 'Material 3', 'Ljust och mörkt tema',
    'Samma komponenter, former och färgroller i alla appar. Bara nyckelfärgen skiljer.',
    'Den som kan en app kan alla, och det ser genomtänkt ut.'],
  ['🌍', 'Svenska och engelska', 'i18n.js översätter allt',
    'Källtexten är svenska; i18n.js översätter allt som ritas med appens ordlista.',
    'En kodbas, två språk, utan att koden blir rörig.'],
  ['⬅️', 'Bakåt som fungerar', 'Varje lager är ett steg',
    'Flikar och öppna rutor blir steg i historiken, så telefonens Bakåt gör det man väntar sig.',
    'Det vanligaste felet i webbappar. Här är det löst en gång för alla.'],
  ['📄', 'Hela appen i en fil', 'Ladda ner (HTML)',
    'build-single.mjs bygger en enda HTML-fil med allt inbäddat.',
    'Kan sparas, delas och öppnas utan nät och utan installation.'],
  ['📦', 'Inga beroenden', 'Inget byggsteg',
    'Ren JavaScript med ES-moduler. Inga npm-paket.',
    'Inget som ruttnar eller får säkerhetshål via någon annans kod. Fungerar om tio år.'],
  ['🧪', 'Tester utan nät', 'Node och Chromium',
    'Enhetstester i Node och UI-tester i Chromium med låst datum och testdata.',
    'Ändringar kan göras utan rädsla för att något annat går sönder.'],
  ['🛟', 'Aldrig blank skärm', 'Felruta med väg vidare',
    'Vid fel visas en ruta med backup eller radera, aldrig en vit sida.',
    'Användaren kommer alltid åt sin data, även när något gått fel.'],
];
const FILES = [
  ['💾', 'backup.js', 'Krypterad backup-fil',
    'Sparar och läser krypterade backup-filer. Delas av alla appar.',
    'Kryptering ska skrivas en gång och granskas noga, inte sex gånger.'],
  ['🌍', 'i18n.js', 'Svenska → engelska',
    'Översätter allt som ritas. Appen har sin egen ordlista i i18n-en.js.',
    'Samma motor överallt, bara orden skiljer.'],
  ['📲', 'install.js', 'Installera som app',
    'Knappen Installera och instruktion för Android och iPhone.',
    'Samma flöde i alla appar.'],
  ['🔍', 'tools/security.mjs', 'Säkerhetskontroll',
    'Körs i appens mapp före commit. Fel stoppar.',
    'Säkerhetsreglerna kontrolleras av en maskin, inte av minnet.'],
  ['📄', 'tools/build-single.mjs', 'Appen i en fil',
    'Bygger <app>.html med allt inbäddat.',
    'Ger länken Ladda ner (HTML) i varje app.'],
  ['🧪', 'tools/ui-run.js', 'UI-tester',
    'Kör ui.test.js i Chromium med låst datum och utan nät.',
    'Samma testverktyg för alla appar.'],
];
const APPS = ['Fitness buddy', 'Task buddy', 'Budget buddy', 'Football, not soccer', 'Shopping buddy', 'Power buddy'];

// ---------- Sheet (one layer = one Back step) ----------
const sheet = document.getElementById('sheet');
function openSheet([icon, title, , what, why]) {
  sheet.replaceChildren(
    el('div', { class: 'sheet-head' }, el('span', { class: 'sheet-icon', 'aria-hidden': 'true', text: icon }), el('h2', { id: 'sheet-title', text: title })),
    el('h3', { text: 'Vad' }), el('p', { text: what }),
    el('h3', { text: 'Varför' }), el('p', { class: 'why', text: why }),
    el('div', { class: 'sheet-actions' }, el('button', { class: 'btn text', type: 'button', text: 'Stäng', onclick: () => history.back() })));
  history.pushState({ sheet: true }, '');
  sheet.showModal();
}
sheet.addEventListener('cancel', (e) => { e.preventDefault(); history.back(); });
sheet.addEventListener('click', (e) => { if (e.target === sheet) history.back(); });

const list = (items) => el('ul', { class: 'list' }, items.map((it) =>
  el('li', {}, el('button', { class: 'row', type: 'button', onclick: () => openSheet(it) },
    el('span', { class: 'row-icon', 'aria-hidden': 'true', text: it[0] }),
    el('span', { class: 'row-text' }, el('b', { text: it[1] }), el('span', { text: it[2] })),
    el('span', { class: 'chev', 'aria-hidden': 'true', text: '›' })))));

// ---------- Views ----------
function viewStart() {
  return [
    el('section', { class: 'hero' },
      el('h1', { text: 'Grunden för alla mina appar' }),
      el('p', { text: 'Varje ny app börjar härifrån och får säkerhet, backup och offline från första raden.' })),
    el('div', { class: 'stats' },
      [['0', 'anrop'], ['0', 'beroenden'], [String(SECURITY.length), 'skydd'], [String(APPS.length), 'appar']].map(([n, t]) =>
        el('div', { class: 'stat' }, el('b', { text: n }), el('span', { text: t })))),
    el('h2', { class: 'sub', text: 'Varför utgå från mallen?' }),
    el('ul', { class: 'reasons' }, [
      ['🛡️', 'Säkerheten är redan gjord och granskad.'],
      ['🔒', 'Datan stannar hos användaren.'],
      ['⚡', 'Du bygger bara det som gör appen unik.'],
      ['🔁', 'En fix i mallen blir en fix i alla appar.'],
    ].map(([i, t]) => el('li', {}, el('span', { 'aria-hidden': 'true', text: i }), el('span', { text: t })))),
    el('h2', { class: 'sub', text: 'Byggda från mallen' }),
    el('div', { class: 'apps' }, APPS.map((a) => el('span', { class: 'app-chip', 'data-no-tr': '', text: a }))),
  ];
}

function viewSecurity() {
  const out = el('ul', { class: 'checks', role: 'status', 'aria-live': 'polite' });
  const run = () => {
    const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '';
    const has = (re) => re.test(csp);
    const rows = [
      ['Nätanrop stoppade', has(/connect-src 'none'/)],
      ['Bara egna skript', has(/script-src 'self'/) && !has(/unsafe-/)],
      ['Trusted Types krävs', has(/require-trusted-types-for 'script'/)],
      ['Formulär kan inte skicka data', has(/form-action 'none'/)],
      ['Ingen referer skickas', document.querySelector('meta[name="referrer"]')?.content === 'no-referrer'],
      ['Kryptering finns (crypto.subtle)', !!(self.crypto && self.crypto.subtle)],
    ];
    out.replaceChildren(...rows.map(([t, ok]) => el('li', { class: ok ? 'ok' : 'bad' }, el('span', { 'aria-hidden': 'true', text: ok ? '✓ ' : '✗ ' }), el('span', { text: t }))));
    if (!rows[1][1]) out.append(el('li', { class: 'note', text: 'Den nedladdade HTML-filen måste ha skripten inbäddade. På webbsidan gäller regeln fullt ut.' }));
  };
  return [
    el('p', { class: 'intro', text: 'Skydden som varje app har. Tryck på ett för att se varför.' }),
    el('div', { class: 'check-card' },
      el('button', { class: 'btn filled', type: 'button', text: 'Kontrollera den här sidan', onclick: run }), out),
    list(SECURITY),
  ];
}

const viewFeatures = () => [el('p', { class: 'intro', text: 'Det varje app får utan extra arbete. Tryck för att se varför.' }), list(FEATURES)];
const viewFiles = () => [
  el('p', { class: 'intro', text: 'Gemensamma filer. Ändras bara här och kopieras oförändrade till alla appar.' }),
  list(FILES),
  el('a', { class: 'btn tonal wide', href: 'https://github.com/FlyingGooner/Template', target: '_blank', rel: 'noopener', text: 'Se koden på GitHub' }),
];

const VIEWS = { start: viewStart, security: viewSecurity, features: viewFeatures, files: viewFiles };
const TITLES = { start: 'Template', security: 'Säkerhet', features: 'Funktioner', files: 'Filer' };

let current = null;
function render() {
  if (sheet.open && !history.state?.sheet) sheet.close();
  const v = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'start';
  if (v === current) return;   // only a sheet closed: keep the view as it is
  current = v;
  try {
    document.getElementById('app').replaceChildren(...VIEWS[v]());
  } catch (e) {
    document.getElementById('app').replaceChildren(el('p', { class: 'intro', text: 'Något gick fel. Ladda om sidan.' }));
  }
  document.getElementById('title').textContent = TITLES[v];
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.view === v));
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', (e) => {
  e.preventDefault();
  if (location.hash !== '#' + t.dataset.view) { history.pushState(null, '', '#' + t.dataset.view); render(); window.scrollTo(0, 0); }
}));
addEventListener('popstate', render);

document.getElementById('version').textContent = 'v' + self.APP_VERSION;
const langBtn = document.getElementById('lang');
langBtn.textContent = self.I18N.lang() === 'en' ? 'SV' : 'EN';
langBtn.addEventListener('click', () => self.I18N.setLang(self.I18N.lang() === 'en' ? 'sv' : 'en'));
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register(window.trustedTypes ? trustedTypes.createPolicy('sw', { createScriptURL: (u) => (u === 'sw.js' ? u : '') }).createScriptURL('sw.js') : 'sw.js', { updateViaCache: 'none' }).catch(() => { /* page still works */ });
}
void CONFIG;
