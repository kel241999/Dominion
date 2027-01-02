# Handoff: airborne troops, missions, new maps, night light and sea invasions

For Eve, or whoever continues. Branch: `claude/airborne-sea-missions`. `main` is still the old version until this is merged.

## What was asked for

More combat: missions, maps, towers, terror defense. More vivid color and light, better night fights with flares, shadows and blinking aircraft lights. Troops roping down from helicopters, paratroopers, a MOAB. Every invasion across water becomes a battle with water and land: the invader starts on the water, in boats or aircraft, with warships.

## How it is built

`python3 build.py` joins everything into `index.html`. All new code is 2030 only. Shared modules (no `2030` in the name) are also used by the 2100 edition and must not be edited: change them through wrappers, or through text hooks in a `*2030.py` file.

`new/assault2030.py` is the entry point. It holds the hooks, and the lists `RULES` and `VIEWS` say what is loaded and in which order.

| File | What it does |
|---|---|
| `new/airborne2030.js` | Paratroopers, rope drops, gunship, flares, gun and missile towers, MOAB (rules) |
| `new/maps2030.js` | Six battlegrounds: skyline, strip, port, plant, compound, caves (rules, odds) |
| `new/missions2030.js` | Ten missions, mission engine, civilians, bomb trucks, evacuation helicopter (rules) |
| `new/sea2030.js` | Battles from the sea: shore map, boats, gunboats, destroyers, coastal guns, naval guns (rules) |
| `new/crossing2030.js` | Campaign side: "Land from the sea" order, hostile fleets, no landing without a fight |
| `new/mapview2030.*` | 3D look of the six maps, LED, neon and facade materials |
| `new/airview2030.*` | 3D aircraft, ropes, canopies, MOAB, towers, sounds |
| `new/seaview2030.*` | 3D shore, water, boats, ships |
| `new/night2030.*` | Night light, flares, aircraft lights, color grade |
| `new/missionview2030.*`, `new/missions2030.css` | Mission screens, in-battle bar, markers, flare button, debrief |
| `tests/page2030.mjs`, `tests/airborne2030.mjs`, `tests/maps2030.mjs`, `tests/sea2030.mjs` | Rule tests in plain Node |

New rules use their own dice (`b.ar`), so old battles with the same seed end exactly as before.

## Checks

```
python3 build.py                 # writes index.html
for f in tests/*.mjs; do node $f; done
python3 tests/pbr2030.py
```

State on 2 January 2027, on the page in this branch:

- Every test in `tests/` passes. In `test/`, battlegrounds, squads, special-teams, seapower and aircraft pass.
- `test/conduct.js`, `test/tactics.js` and `test/relief.js` fail. They failed before this work too.
- 26 battles on the old maps end exactly as they do on `main`.
- Opened in Chrome at phone size (393 x 800): all ten missions, the neon strip at night, a sea invasion and the MOAB by day. No page errors and no graphics errors.
- The 2100 edition is untouched. Its `2100/index.html` was already one line behind its sources (`committedSeat` in the vote) before this work.

## Where to pick up

Everything in the table is in and runs together. `index.html` on this branch is built and up to date. Nothing is merged to `main` yet.

1. **Play it on a real phone.** Nobody has yet. Check speed first, above all on the neon strip and the high-rise map at night, then landscape, and Low and Auto quality. If it is slow, start with `new/mapview2030.js` (lamps, signs, skyline) and the light count in `new/night2030.js`.
2. **Go through the screens by hand:** title, Missions, briefing, placing squads, flare button, arsenal, build menu, debrief, next mission. In the campaign: the "Land from the sea" button on a hostile coast, its sheet, and a hostile fleet landing on your coast. The campaign part has only been tested in Node, not by clicking.
3. **Look at each effect close up,** by day and at night: parachutes, men on the ropes, the evacuation helicopter, gunship, MOAB cloud, towers, sinking boats and ships. They run without errors, but nobody has polished them.
4. **Check the color grade** in rain, snow, fog, dust and at golden hour. The last changes to it were only looked at on night, clear and golden scenes.
5. **Balance.** Enemy strength per level is `hq:[recruit,veteran,elite]` in `new/missions2030.js`. The numbers come from a simple test player that won about 100, 75 and 45 percent. First Wave and Harbor 9 are short for it (about 60 to 90 seconds).
6. **Still to build, if wanted:** raids on terror groups from Military, Intel (and a decision when a plot is found; the briefing screen in `new/missionview2030.js` already takes a `raid` option with an `end(won,stars,battle,result)` callback), and the entry in the "What is new" sheet (`ACT.whatsnew` in `new/ui3.js`).
7. **Merge:** add a section to `README.md`, merge this branch to `main` and `dev/modern-immersion`, and check the live page.
8. **Engine repo:** the same branch name in `dominion-engine` has these files under `eras/2030-2100/`. Run `node tools/check-all.cjs` there before merging it.

Good to know:

- The repository now answers as `kel241999/Dominion` (capital D). The old address still redirects.
- A mood's grade (`m.gr`) carries its settings in `m.gr.g`. Copy it with `Object.assign(m.gr.slice(),{g:m.gr.g})`, or the picture goes dark.
- Start any mission from the console: `D.ui.battle(new D.Battle(D.missionConfig('jump',1,'seed')),{leave:'x',quit(){D.ui.endBattle()},end(){}})`. Keys: line, roof, jump, tide, harbor, blackout, moab, shore, motorcade, last.
