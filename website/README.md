# DOMINION private website

The original standalone build remains usable offline. The private hosted site adds account-scoped campaign history through the platform sign-in and an R2 bucket named BUCKET. The browser keeps device saves under the original storage keys. Offline uploads retry when the connection returns or the game reopens. The newest unsent version per local slot is queued. Cloud copies are separate and persist until deleted through Cloud saves.

## Releasing a game update

Run `python3 build.py` at the repository root and then run `cd website && node test.mjs`. Copy the rebuilt index.html to game.html in the existing private Site source checkout and copy the website JavaScript modules into the checkout root. Keep the existing hosting manifest, Worker scripts, project identity and storage binding. Run `node test.mjs`, `node build.mjs`, `bash scripts/build.sh` and `node scripts/validate-artifact.mjs` from the Site checkout before publishing. The tests simulate two devices, offline retry, access separation and save history using an in-memory bucket. Live storage requires an authenticated browser.

## Moving a campaign

Use Export from the old game's menu. On the website choose Saves → Import a save, then open the game menu and choose Cloud saves → Save to cloud now. On another device, sign in to the same ChatGPT account and choose Cloud saves → Open a copy. Import and recovery use independent slots.
