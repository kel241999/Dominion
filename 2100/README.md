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
