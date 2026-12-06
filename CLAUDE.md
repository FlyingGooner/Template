# Template

Mall för apparna. Regler: `../FlyingGooner/CLAUDE.md`, `../FlyingGooner/STANDARD.md`, `../FlyingGooner/STIL.md`.

- Arbeta direkt på `main` och pusha dit (GitHub Pages). Inga arbetsgrenar och inga `ccr-`-grenar.
- Gemensamma filer (`backup.js`, `i18n.js`, `install.js`, `tools/`) ändras här och kopieras oförändrade till alla appar i samma omgång.
- Höj patch i `version.js` i varje ändring och bygg om `template.html` (`node tools/build-single.mjs --out template.html`). Kör `node tools/security.mjs .`.
- Helt lokalt (`connect-src 'none'`), prefix `tp.`, cache `tp-`. Svaret slutar med versionen.
- Språk: källtexten svenska; ny text i UI → `i18n-en.js`. Valt språk i `tp.lang` (knappen EN/SV i toppraden).
