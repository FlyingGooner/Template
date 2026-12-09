# Template

Mallen som alla mina appar utgår från. Sidan (GitHub Pages) visar vad apparna har gemensamt: integritet och säkerhet, krypterad backup och gemensamma funktioner.

- Gemensamma filer: `backup.js`, `i18n.js`, `install.js`, `motion.js` + `motion.css` (Material 3-rörelser, 2026-12-09), `tools/` (`security.mjs`, `build-single.mjs`, testverktyg). Ändra dem bara här och kopiera ut oförändrade till alla appar.
- Regler: `STANDARD.md` och `STIL.md` i repot FlyingGooner.
- `template.html` = sidan i en fil: `node tools/build-single.mjs --out template.html`.
