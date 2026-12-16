# Dominion

A mobile strategy game that runs entirely in one HTML page. Eve writes the design brief, Claude builds it.

## Play
Open `index.html` in a browser (phone or desktop). No install, no server.

## How it is built
- `new/*.js` are the game modules (core, data, geo, sim, econ, pol, dip, war, me, more, battle, stand, art, face, audio, mapview, battleview, store, ui, ui2, ui3). `new/extra.css` holds the extra styles and `new/meta.txt` the page description.
- `python3 build.py` puts the modules back together into `index.html`. `orig.html` is the base page it takes its head from.
- `old/dominion-before-2026-12-16.html` is the version from before the 2026-12-16 update.

## Tests (Node, plus Playwright for screenshots)
`test/` has the headless engine checks (`more.js`, `worlds.js`, `stand.js`, `exile.js`), battle balance (`bat.js`, `calib.js`, `fit.py`), crash tests (`monkey.js`) and screenshot tours (`tour*.js`). A few scripts expect a personal save file, `test/mysave.jsonl`, which is left out of this repo on purpose.

## Update of 2026-12-16
Make it yours, Last stand, history replay, life's work and hall of leaders, weather and seasons, 20 new decisions, 8 god powers, an advisor, honest battle odds, and autosave about every 20 seconds.
