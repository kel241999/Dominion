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
python3 build.py /tmp/page.html
node tests/airborne2030.mjs /tmp/page.html
node tests/maps2030.mjs /tmp/page.html
node tests/sea2030.mjs /tmp/page.html
for f in tests/*.mjs; do node $f; done
```

`test/conduct.js`, `test/tactics.js` and `test/relief.js` already failed before this work. They are not regressions.

## Status

See "Done" and "Left" below. They are updated with every save.

### Done

- Rules for everything above, with passing tests
- Odds on the battle card corrected for the six new maps
- Campaign landings for the player and for hostile fleets

### Left, in this order

1. Finish and check the look of the new things in the browser (files `*view2030.*` and `night2030.*`)
2. Play every mission once on a phone-size screen, and set the enemy strength per level (`hq:[recruit,veteran,elite]` in `new/missions2030.js`)
3. Campaign link for terror groups: raid button in Military, Intel, and a decision when a plot is found
4. Run all suites, build and test the 2100 edition (`python3 2100/build2100.py`)
5. Rebuild `index.html`, add a section to `README.md`, merge to `main` and `dev/modern-immersion`
6. Copy the 2030 files to `dominion-engine/eras/2030-2100/` and run `node tools/check-all.cjs` there
