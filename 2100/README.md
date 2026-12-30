# Dominion 2100 · First flight

[Official game](https://kel241999.github.io/Dominion/2100/)

A standalone scenario on the Dominion Modern engine. This build starts a fresh alternate future on January 1, 2100. Existing 2030 campaigns remain separate. The title tablet opens campaign setup, quick battles, saved games, and additional modes. Choose a nation and answer the call from OCV Meridian. Your first order controls the follow-up. The clock automatically starts at 1× after the call and waits for decisions. Find the ship's orders and mission log under Military → Orbital command.

From the repository root, run `python3 2100/build2100.py` then `node 2100/tests/meridian.mjs`. The builder reads the parent Modern sources, applies scenario changes only to the generated 2100 page, and leaves the parent game untouched. The original inputs are in Modern commit 7ba7565ebb20c76a7296290fed1ecfc41f87ef49. Keep bridge.webp beside this page. All saved slots, fallback keys, display settings and exports have their own namespace.

## Polar command

Military → Polar command installs field equipment, repairs services and assigns naval patrols. The Sea control lens marks three northern corridors as the ice retreats on days 60, 360 and 900. An uncontested holder with functioning ports receives $1B and two units of the displayed resource monthly. Contested corridors suspend benefits and raise tensions.

In a commanded campaign battle, use the support tray for Mach 8 interceptors and the Intergalactic laser. The latter needs the installed beam, national AI, sufficient operating supplies and a warfare satellite. Free battles provide a demonstration without campaign requirements. The four defensive systems activate automatically in commanded field battles. Energy weapons depend on the grid. Cable and power outages suspend national AI until repairs and resupply.

Run both node 2100/tests/meridian.mjs and node 2100/tests/polar.mjs after rebuilding.

## Deep space and combat

Military → Orbital command shows the lunar survey, Moon base, Mars and Europa expeditions. Each launch costs one chip plus the displayed budget. A surveillance satellite is required for contact. These expeditions are separate from lunar mining.

The battlefield support tray adds Vector jets, Helix missiles, Titan detachments and Arc cascade. Titan walkers repair nearby friendly swarms. Mars unlocks robot repair after four seconds without damage. High quality raises 3D render resolution on supported screens. Auto keeps adaptive rendering.

Run node 2100/tests/nova.mjs to check model geometry, mission persistence and combat simulation timing. The timing report excludes rendering.

## Meridian globe

Open the globe in the campaign header. Drag or use arrow keys to rotate, then tap a capital to visit it. Choose Settings & saves to access the original system controls. All sections opens a department directory. The orbital tracks display the player's active satellites. Flying traffic and launch animations are ambient scenery.

The northernmost 18 percent of land regions use snow and tundra in campaign field battles. During the last ten seconds of every forty-second cycle, a whiteout slows ground movement by another 22 percent. Walkers retain traction. Run node 2100/tests/aurora.mjs to test navigation, geometry and whiteout movement. The mock canvas timing excludes rasterization.

## Orbit and Pulse

Orbit opens the campaign globe, the fictional lunar survey map, a schematic Solar System and a galaxy chart. Select a marker or use the destination list, zoom and drag to inspect the chart. The Moon surface shows the existing Shackleton base status. Navigation does not spend campaign resources or assign territory. The terrain asset is embedded by the builder. To regenerate it, run node bake-moon.mjs from 2100 with @napi-rs/canvas installed.

Pulse contains a simulated social feed, AI election archive, news, standings and history. Posts and replies are visible only in this campaign and are part of its save. Following subscribes to a nation's posts. A new campaign runs opening elections with robot nominees in selected democracies. Older campaigns keep incumbents and introduce robot challengers at future elections. A national AI outage penalizes robotic candidates.

Run node 2100/tests/network.mjs for navigation, polar geometry, ballot results, network activity and migration.
