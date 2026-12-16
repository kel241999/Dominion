# Dominion

A mobile strategy game that runs entirely in one HTML page. Eve writes the design brief, Claude builds it.

## Play
Open `index.html` in a browser (phone or desktop). No install, no server.

## How it is built
- `new/*.js` are the game modules (core, data, geo, sim, econ, pol, dip, war, me, more, action, battle, stand, art, face, audio, mapview, battleview, store, ui, ui2, ui3, ui4). `new/extra.css` holds the extra styles and `new/meta.txt` the page description.
- `python3 build.py` puts the modules back together into `index.html`. `orig.html` is the base page it takes its head from.
- `old/dominion-before-2026-12-16.html` is the version from before the 2026-12-16 update.

## Tests (Node, plus Playwright for screenshots)
`test/` has the headless engine checks (`more.js`, `worlds.js`, `stand.js`, `exile.js`, `playtest.js`), battle balance (`bat.js`, `calib.js`, `fit.py`), crash tests (`monkey.js`) and screenshot tours (`tour*.js`). A few scripts expect a personal save file, `test/mysave.jsonl`, which is left out of this repo on purpose. `more.js` compares with `src/`, the modules split out of `orig.html`.

## Update of 2026-12-16
Make it yours, Last stand, history replay, life's work and hall of leaders, weather and seasons, 20 new decisions, 8 god powers, an advisor, honest battle odds, and autosave about every 20 seconds.

## Later on 2026-12-16
- Straits and blockades, naval clashes, covert ops, riots and battlefield mistakes (`action.js`, `ui4.js`).
- Watch the battle starts the fight on its own instead of waiting for a hidden Start button.
- Playtest pass, checked by `test/playtest.js`:
  - Voters: pride fades in peacetime and rarely tops their concerns. Each recent war makes the next victory count for less. A war you start no longer rallies voters to a hawkish government. Annexed land no longer reads as a pay rise. Voters weigh the whole term, and a new government starts fresh.
  - Promises: trade and alliance promises count the pacts you already hold (ordinary trade is not a pact). Growth promises leave out annexed land. Kept promises are remembered for years, unfinished ones count in campaign season, and one met in a term's last month is no longer lost. Countries without elections get new promises every four years.
  - Money: recruits and building sites count in the monthly figure. The Budget tab shows how long the cash lasts, what moved the deficit, and when the treasury borrows on its own. Laws, bills and the army slider show their cost before you commit. Conscription is now charged, as the law screen always said.
  - Peace: ceasefires hold. After a war, confidence gets a lift, rebuilding is faster, weariness eases, a signed peace starts mending relations, and new land settles in over about six years. Each year at peace adds influence and legacy.
  - Parliament: with a majority, a bill against the ruling party's own beliefs passes about half the time, not almost always.
  - Fixed a crash when an AI ultimatum pointed at a strait.
