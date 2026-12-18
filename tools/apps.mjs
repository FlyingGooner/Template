// apps.mjs – appernas namn, single-HTML-fil och enhetstester, och listan över gemensamma filer (2026-12-16).
// Används av test-all.mjs, sync.mjs och release.mjs, så att listorna bara finns på ett ställe.
export const APPS = {
  'simple-nutrition': { html: 'simple-nutrition.html', unit: ['unit-plain', 'data/foods.js'], branch: 'master' },
  'Stress-control': { html: 'Stress-control.html', unit: ['module'] },
  'budget-buddy': { html: 'budget-buddy.html', unit: ['module'] },
  'Football-not-soccer': { html: 'Football-not-soccer.html', unit: ['unit-plain', 'version.js', 'store.js'] },
  'Shopping-buddy': { html: 'shopping-buddy.html', unit: ['module'] },
  'Power-buddy': { html: 'power-buddy.html', unit: ['module'] },
  'Airline-simulator': { html: 'airline-buddy.html', unit: ['module'] },
};
// Filer som ändras bara i template/ och kopieras oförändrade till alla appar (finns de i appen).
export const SHARED = ['apps.js', 'boot-guard.js', 'backup.js', 'i18n.js', 'install.js', 'motion.js', 'motion.css', 'glass.css', 'glass.js', 'tools/build-single.mjs', 'tools/minify.mjs'];
