# Dominion 2100 · First flight

[Official game](https://kel241999.github.io/Dominion/2100/)

A standalone scenario on the Dominion Modern engine. This build starts a fresh alternate future on January 1, 2100. Existing 2030 campaigns remain separate. The title tablet opens campaign setup, quick battles, saved games, and additional modes. Choose a nation and answer the call from OCV Meridian. Your first order controls the follow-up. The clock automatically starts at 1× after the call and waits for decisions. Find the ship's orders and mission log under Military → Orbital command.

From the repository root, run `python3 2100/build2100.py` then `node 2100/tests/meridian.mjs`. The builder reads the parent Modern sources, applies scenario changes only to the generated 2100 page, and leaves the parent game untouched. The original inputs are in Modern commit 7ba7565ebb20c76a7296290fed1ecfc41f87ef49. Keep bridge.webp beside this page. All saved slots, fallback keys, display settings and exports have their own namespace.
