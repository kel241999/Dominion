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

## Modern Warfare & Immersion · development build

Open the built index.html in a browser. The game still runs as one file. Modern campaigns begin in 2030. Existing campaigns retain their own start year and world. Export a backup from the original menu before switching browser or origin. Use Import when moving a campaign between devices.

- **World → Map views** opens the situation report and nine layers. Zoom in for roads, urban blocks, ports and bases. The satellite layer is generated terrain. Lighting follows a presentation cycle independent of the simulation clock.
- **Menu** controls graphics quality, reduced effects, the viewing camera and sound effects volume. Preferences are local to the browser.
- **Quick battle → Equipment trial** offers Combined, Autonomous, Frontier and Classic presets for both sides. Last Stand keeps its original roster. Trials and national equipment attach to ordinary cards. The battle report compares both sides. Automatic resolutions show strategic ratings instead of simulated field statistics.
- **Military → Research** lets you specialize campuses, then purchase equipment from the treasury. One upgrade can be active per formation type. Previously purchased upgrades can be switched for free. Intelligence and fleet programs stack. These are fictional ratings and visual effects. Nations research and procure independently. The existing strategic odds model has not been recalibrated for all equipment combinations.
- **Government → Elections** lists candidates and three optional debates in the final five months. Choose a rival and a policy. A winning party's pledges are reviewed after a year. The existing coalition and loss-of-office rules still apply.

### Build and checks

Run from the repository root. The app itself has no new runtime dependencies.

```sh
python3 build.py
node test/programs.js
node test/forum.js
node test/playtest.js 6
node test/worlds.js new 10 30
node test/bat.js new 4
node test/stand.js 4
# With @napi-rs/canvas installed, write offscreen images to shots/
node test/render.js
# With Playwright and Chromium installed, set CHROME_PATH if needed
node test/immersion.js
```

The engine modules are systems.js, programs.js and forum.js. Visuals and screens are in orbit.js, motion.js, programview.js and forumview.js. The render test exercises the bundled code with lightweight DOM stubs. Check touch input, scrolling, audio and frame pacing on a real phone before release.

## DOMINION 2030 · Meridian Ocean

- Modern campaigns start with 14 nations. The Meridian Ocean map adds two shores, island territory and shipping lanes. In an older campaign, **Menu → Expand world** adds two nations at a time up to 14, preserving old territories and treaties.
- **Military → Armory** funds campaign refits. Research Arms 1 and 2 for Mk II and III. Battle supply buys separate upgrades. Reach tier III on one path and tier I on the other.
- **Military → Branches** opens Special Operations, Marines, Navy and Coast Guard. Meet the listed research requirement or reach $500B GDP. Pay the establishment cost and recruit under Forces. Sea branches require coastal territory. Quick battle lets you try every unit.
- **Military → Officers** shows specialties, rank, service records and post-retirement appointments. **Intel → Field intelligence** shows the risk of false strength estimates. A $250M cross-check lasts until the next quarter.
- **Government** includes succession, seven-justice constitutional review and one speech per forum every six months. Use Summits to select the speaker, target and proposal. The topic and speaker determine the effects. The optional opening line appears in the transcript.
- Run `node test/meridian.js` for the new systems.
- **Government** tracks five distinct promises each new term. Ten new types cover housing, health care, public safety, pollution, food, stability, approval, construction, procurement and cash reserves. Each new promise carries a smaller share of the term's political rewards and penalties. Current three-promise terms finish under their original rules.
- **Arsenal** opens during a battle you command. It pauses combat while you choose between Airstrike, Rocket barrage, Lance missile, EMP pulse and Skyguard. Tap to fire or drag to aim. Strikes share a cooldown. Smoke and Rally have separate timers. Invalid targets do not consume the strike. Automated commanders retain their previous strike selection.
- Rebuild with `python3 build.py`. Run `node test/expansion.js` to check countries, save expansion, term goals, targeting and recharge. An optional path argument accepts a local unpacked six-nation save for compatibility testing.

### DOMINION 2030 · National landmarks

Zoom in or open **Economy → Build → National landmarks** and select a city. Each capital has a distinct seat of government. Nations start with one to three places of worship, usually outside the capital. Older campaigns gain landmarks on load without advancing the random sequence.

An attacking victory or a battle with at least 2,500 casualties advances local damage by one stage. Wartime occupation also advances damage, and a fallen capital or nuclear strike destroys local landmarks outright. The leader still dies when the capital falls in war. Building damage alone does not kill the leader.

| Site | Damaged (pride / approval) | Destroyed (total) | Normal repair time |
| --- | --- | --- | --- |
| Government | −24 / −12 | −48 / −25 | 12 / 24 months |
| Worship | −12 / −6 | −24 / −12 | 6 / 12 months |

These are landmark penalties in addition to ordinary battle outcomes, subject to the existing stat limits. Ruins cannot be penalized again. The approval penalty fades as repairs progress. National pride follows its regular recovery rules. Occupation pauses repairs. Heads of government can fund triple-speed restoration from Build or the region sheet.

Run `node test/landmarks.js` to check placement, old saves, penalties, repairs, territorial changes, capital defense and strikes.

## DOMINION 2030 · Leaders, voters, sports, currencies and civil wars

New modern campaigns open on "World of oceans": 20 nations, 186 regions, six continents and six oceans. Older campaigns keep their map and get everything else on load (`modernize` in `life.js`).

- **Leaders** (`life.js`, `officeview.js`). Everyone has an age and grows older. Government → Cabinet shows the chain of command: a vice president, deputy or heir, then the speaker and five secretaries. You choose them, and their skill changes the country every month. When your leader dies of age, illness, a plot, at the front or in a captured capital, the next in line takes the oath and you play on as them. You can also step down.
- **Voters** (`folk.js`, `folkview.js`). Men and women each split into seven personalities: three lean left, three lean right and Pragmatists decide elections. `pres` governments are unions of states with Democrats and Republicans, electoral votes by state, swing states and an election night. The player leads either party and casts a ballot that moves the count, most of all at home. Parliaments vote by seats, and your ballot counts there too. `D.EVEN` keeps the two big parties level over hundreds of computer-run elections.
- **Sports** (`sport.js`, `sportview.js`, `gameday.js`). Football in unions of states, soccer everywhere else, at high school, college and pro level. Fund a program, attend, give scholarships, invite a rival for a friendly, or play the final yourself: a last drive or a penalty shootout. Both are on the title screen under Game day. A cup comes every four years.
- **Currencies** (`coin.js`, `coinview.js`). Every nation has its own money, worth what its economy is worth. Two regional unions share a currency and one interest rate from day one. Join, start or leave one, defend your money or let it slide. Strong money makes imports cheap and exports hard. Treaties, alliances, sea lanes and shared money make trade cheaper, and everybody can trade unless there is a war or sanctions.
- **Civil wars** (`civil.js`, `coinview.js`). Government → People shows how divided a country is. Above 55 it can split into a government and rebels with their own land, army and leader. If it is your country, you choose a side. It ends with one side winning, or with two countries. God mode can start one.
- `resume.js` keeps an open campaign going when the page is updated.
- Fixed: "Retire officer" and the nuclear launch shared one action name, so retiring an officer did nothing.

Run `node test/society.js` for all of these, `node test/monkey.js index.html 6 1500 mk` for random taps, and the checks above.

## Sea zones

Every world's water is cut into 5 to 12 named seas (`seazones.js`, `seazoneview.js`). Tap open water for its card, or open Military → Navy → Sea zones, or the Sea control map view.

- **Patrols.** Warships are sent to a sea your coast touches, or one beside a sea you hold. They cost $10M each a month and still sail with the fleet in battle.
- **Holding.** Settled at the start of each month. The strongest patrol holds the sea. Taking it from someone needs 25% more strength than theirs. A coast there adds 15%. Allies do not count against each other. A close rival halves the income and raises tension.
- **Income.** 2% of the trade that sails through, up to 1% of the holder's monthly GDP for each sea. It shows in the budget as Sea zones, and the cost as Sea patrols.
- **Blockade.** Only the holder, and only against enemies in war with a coast there. It cuts their trade by up to 40%, depending on how much of their coast is behind it, and raises prices. Neutral neighbors resent it.
- **Battles.** The loser's patrol leaves the water where the battle was fought. From the card you can fight for one sea.
- **Computer nations** patrol, contest and blockade too. Each world keeps its own dice for this, so nothing else is rolled differently.
- **Saves.** Only patrols and holders are saved (`n.seaPat`, `S.seaZ`), so older campaigns load with every sea unclaimed.

Run `node test/seazones.js` and `node test/seazones-ui.js`.

## Strait tags

Every strait on screen keeps its name tag at any zoom, in 3D and flat. Before, an open strait hid its tag when the map was zoomed out, and the tag is the only way in. Tags stay whole at the edge of the screen and fold to a ship when two would overlap. A tap on a tag beats an army under it, except while an army is being given a place to go. Run `node test/straits.js`.

## Continents

Every world has two to seven named continents (`continents.js`, `continentview.js`). They are worked out from the land and the seed, so nothing is saved and old campaigns get them too. Big landmasses are cut into several, small islands join the nearest one. Names show in gold when the map is zoomed out. Map views has a Continents view and a page for each: who holds it and how much. Region and nation pages link to theirs. Run `node test/continents.js`.

## DOMINION 2030 · National AI and stock markets

- In **Economy → Build**, construct an AI data center for $10B over 18 months. Material shortages can slow construction. The head of government can then fund **Military → Command → National AI** for $50B and 30 months. Funding and activation require a top-two economy worth at least $1T. Training can finish while the nation is below the threshold. The program waits for eligibility and remains active once online. Rival nations can develop their own programs. CIA investigations can discover their status.
- National AI costs 0.12% of GDP per year. Education and its long-run target rise by 30 points, capped at 100. Core and specialist research receive a 50% multiplier, foreign intelligence adjusts twice as fast, and CIA missions take 30 days instead of 60. The existing AI equipment specialty remains separate.
- **Military → Forces → Army** recruits uncrewed combat robots for five weapons and a base five months of training. They count twice on capture points and are vulnerable to jamming. Army reserves cannot create robots. Try them in **Quick battle** or upgrade them with campaign refits and two tactical upgrade paths.
- **Economy → Budget → Stock markets** lists every living nation's simulated equity index. Each starts at 1,000. Prices settle monthly using growth, inflation, borrowing rates, confidence, war, AI and market events. Invest 5%, 10% or 25% of treasury cash above the automatic funding floor. Sell 25%, 50% or all of a holding at its current value. Purchases in hostile or sanctioned countries are blocked. Delisting writes off the investment. Dividends begin after a full month of ownership.
- **Budget** separates the monthly trend, settled books and actual cash movements. Principal and stock trades only affect cash. The finance minister's contribution and one-time orders are visible. Review bond amounts, interest and debt before confirming. Manual issues respect lender suspensions and a 210% debt-to-GDP ceiling. Repayments protect the cash floor.

Rebuild with `python3 build.py`. Run `node test/frontier.js` for the new systems. An optional argument accepts an unpacked pre-update campaign for a migration check.

## Cyber operations

Open **Military → Intel → Cyberattacks & defense** as head of government. Establish the CIA for $3B or equip Cyber command under Research. Choose an eligible rival, review cost, success and exposure odds, then confirm. Results arrive in 30 days, or 15 with National AI. The fee appears under Cyber operations in Budget.

- **Exchange shock** costs $1B and subtracts eight percentage points from the next monthly index return.
- **Research blackout** costs $1.5B and pauses core and specialist research for two monthly cycles.
- **Command disruption** costs $2B and reduces effective readiness by 15% for 60 days in tactical and automatic battles.

Each launch starts a 120-day cooldown. Only one order can target a nation at once, followed by 120 days of recovery. Alliances, defense compacts, neutrality, ceasefires and peace agreements block orders. A new agreement can cancel an order in progress without refunding its cost. A traced attack raises tension by 18 and costs 15 opinion even if it fails.

Rivals can launch orders at war or at 65+ tension. You can spend $500M on a 180-day shield when warned or from the Defense tab. FBI, security sweeps, Resilient network and National AI also help. Check Reports for the last eight results.

Run `node test/cyber.js` with an optional unpacked campaign save to check compatibility.

## Horizons · December 18, 2026

The current 2030 campaign adds Government → Society and Succession, Economy → Resources and Exchange, and coalition controls under Military → Wars. Existing campaigns keep their terrain and government. Legacy stockpiles are certified on migration. Existing funded national programs come with staff. New campaigns can roll two additional island maps.

- Each country has eight fictional population groups. Politics, housing, unemployment and arrivals affect the risk of a revolt. Wartime asylum moves people between nations. Mandatory work visas last six months after a population decline over 10% or a deficit with unemployment at least 10%. The Society panel also runs community talks, religious visits and operations against cartels.
- Endorsing a deputy or council-approved family member multiplies the party's vote weight by 1.42 for one election. Defeat follows the usual opposition rules. A one-party or military ruler can retire in favor of an adult child.
- Three participants make a regional war. Ten or more countries in the same conflict make a world war in 2030. A signed treaty, a binding Council ceasefire followed by 90 days of peacekeeping, or a nuclear strike on a country left without partners can end it. Control determines the default postwar border. The peace sheet can return individual states.
- Oil shortages reduce readiness by 35%. Metal supplies the armory. Semiconductor plants convert one unit each of silicon, copper and water into three chips. Resource loans last one year. Outstanding quantities settle in kind first, then in cash. Automatic borrowing is opt-in for the player.
- Hire three scientist teams and two cyber engineering teams for advanced programs. National AI suspends if water or chips run short. The arsenal holds up to twelve weapons. A first test uses one and causes five years of contamination. Eligible allies can host it.
- The exchange offers company shares, gold, diamonds and Orbit. Household crypto activity affects confidence. A foreign ally with businesses can take contracts from countries without local firms.

Build with `python3 build.py`. Run `node test/horizons.js` and optionally give it the path to an unpacked pre-update save. Additional checks are in `test/meridian.js`, `test/cyber.js`, `test/frontier.js`, `test/landmarks.js`, `test/expansion.js` and `test/forum.js`.

## Phase 1 · 3D atlas · December 18, 2026

The modern World map uses 3D by default. Drag to pan, pinch to zoom, or twist with two fingers to turn. A mouse wheel zooms and Shift-drag or right-drag turns and tilts. Open the compass to rotate in 30° steps, adjust tilt, face north, fit the world or return to 2D. Tap a state and select **View city in 3D** for its landmarks. The political, satellite and intelligence layers remain available.

- `new/camera.js` handles projection, inverse coordinates and gestures. `new/cameraview.js` owns the compass and city view.
- `new/landscape.js` generates solid terrain and cities from existing world data. `new/atlas.js` draws the ocean, regional surface textures, depth-tested geometry and labels. WebGL and the CPU path share the same triangles for picking.
- `new/mapview.js` projects routes, conflicts and news. `new/orbit.js` persists the display preference separately from the campaign. The existing 2D map remains available.
- Build with `python3 build.py`. Run `node test/atlas.js` and `node test/horizons.js`. No change to campaign saves, engine randomness or geography.

## Phase 2 · 3D combat · December 18, 2026

Open **Quick battle** to deploy the new models. Use **Pause → 3D battles** to switch styles during a fight. This preference is independent of the world map compass. Low quality uses fewer cached poses and shorter trails. Reduced effects limits camera motion and particles.

- `new/forces3d.js` builds the 19 tactical models, their equipment, strike aircraft, missiles and ships. It renders articulated parts into a shared depth buffer and caches poses for reuse. The unit cards and deployment previews use the same geometry.
- `new/combatfx.js` draws flight paths, impacts and damage. `new/battleview.js` keeps taps, targeting and health bars aligned with the tilted field in either orientation. `new/motion.js` attaches drones and support vehicles.
- On the 3D map, zoom in for cargo ships, patrols at closed straits and army transports. A manual blockade challenge shows the outcome of the existing naval calculation when cinematic effects are enabled.
- Run `node test/forces3d.js` to check geometry, rendering, tap positions, naval scenes and the results of a seeded battle in both styles. Run `node test/atlas.js` for the world view and `node test/meridian.js` for all six battle modes.

## Tracking updates

Start from the latest `dev/modern-immersion` revision. Edit the source modules and rebuild `index.html` with `python3 build.py`. Keep each update in its own commit with its tests and notes. Sync that revision to the branch and deploy the same page to the existing private play link.

The two source patches are incremental. Apply Atlas to revision `457898c`, then Combat to the Atlas result. Run `python3 build.py` after applying a patch to regenerate the standalone page. Each GitHub commit already includes its rebuilt page.

## Squad tactics · December 18, 2026

Choose **Quick battle → Rescue drill** for a prepared city defense. Start with the units in place to see two staged injuries. The regular battle engine handles both rescues. Normal battles use actual combat damage.

- Select **Trench** before the battle. Tap for a short section or drag to draw a line. Ends can join. Each section costs 30 supply, up to six per side. Undo refunds the most recent section. Either side can shelter in an intact trench. Heavy blasts can collapse it.
- Infantry seek nearby shelter and dodge dangerous areas. A mint mark indicates cover. Direct movement and retreat orders take priority. Wreckage offers temporary cover.
- An eligible nearby medic or teammate can rescue a fallen squad once. A medic team can carry a stretcher or drag a casualty when weakened. Troops can pull from a distance with a rope. The countdown lasts 13 battle seconds. Orders can interrupt the rescue. The field report shows results for each side.
- Rules live in `new/squads.js`, presentation in `new/squadview.js` and models in `new/forces3d.js`. Run `node test/squads.js`, `node test/forces3d.js` and `node test/meridian.js`. No campaign migration is needed.

## Statecraft and urban combat · December 18, 2026

- **Government → Security** (`camps.js`). Dictatorships, and prime ministers ruling by decree (Emergency powers at Broad decrees or higher), can open work camps and concentration camps. Camps raise output or stability and cost happiness, division and running money. Rogue prime ministers lose coalition cohesion and party support, and the high court can strike the decree down within 90 days. Camps stay secret until a leak, a CIA mission, a surveillance satellite or a liberating army exposes them; then democracies cut ties, sanction and the Council votes on human rights. Rival regimes open camps too, rarely.
- **Government → Private talks** (`backchannel.js`). One-on-one calls build a personal bond between leaders, separate from relations between the nations but still moving opinion, deals and the will to go to war. Agreements: no-strike understanding, quiet commerce, shared intelligence, a Council vote, coordination against a rival, peace feelers. Foreign leaders call you and talk among themselves. Only a top-tier counterintelligence directorate (Military → Intel: FBI, CIA and National AI or Signals level 4) sees channels between other leaders. Exposed channels become scandals.
- **Military → Space Force** (`orbital.js`). With an operational National AI: surveillance satellites sharpen estimates, cut false field reports, find hidden camps and survey a rival every quarter; warfare satellites add strength in battle, more the farther the fight is from the capital.
- **Stock markets** (`bourse.js`). Large companies, plus an AI company once a data center runs, list on their home exchange and on the exchanges of allies that share the same currency. Their moves feed the index. Trade them from Budget → Stock markets.
- **Combat** (`urban.js`). Armored carriers drop a rifle squad at first contact. RPG teams hit armor, gunships and drones, and can shoot down strike jets. Infantry throw grenades that reach into buildings and trenches. Every battle type has buildings; they take damage and collapse into rubble. National AI makes grenades, rockets and carrier turrets more accurate.
- Old campaigns load as they are. Run `node test/statecraft.js` (Chrome) plus the checks above.

- **Account saves** (`store.js`). Each save writes its pieces under its own name and switches the slot's label only after every piece has landed, then removes the old pieces. A page that closes or reloads mid-save keeps the last complete save. Old-format account saves still load. If a slot cannot be read, the game falls back to a backup of the same campaign stored as `<slot>~b`. Run `node test/cloudsave.js`.

## Conferences, Silk Roads and the aftermath of war · December 18, 2026

Open **Government → Overview** for shortcuts to all four screens. Existing campaigns pick up the calendar on the next scheduled date.

- **Government → Conferences** groups allies and defense pacts each July. Two distinct groups meet in April of odd years when available. Every living country is invited to the October G20 in 2030, 2034 and every fourth year thereafter. Choose trade, peace or a public boycott over war, sanctions or the arms race. The separate Economic Forum and World Assembly retain their six-month speeches.
- **Economy → Silk Roads** lists routes, stops and travel times. Gold lines on the map follow friendly territory and open sea lanes between allied capitals. Each leg takes about 40% less time. Trade access gains up to 10 points. A third transit country must be allied with both ends.
- **Military → Rearmament** gives a defeated country one year at peace to commit 6% of GDP annually. Arms output and training speed double and manpower replenishment increases 50% for up to three years. Metal, chips, service requirements and arms limits still apply. The first international war entered after rearming settles the risk, even after the boost expires. A loss automatically transfers another 8% of GDP equally to every surviving winner. Debt covers any shortfall. A draw or victory clears the risk. World wars without an explicit winner use isolation or net territory gained.
- **Government → Coups** lets a country with more military power or GDP back a takeover in an unstable foreign government. An attempt costs 0.6% of GDP, 15 player influence and 8 reputation. A successful sponsor can direct trade, military spending or Council votes. Control ends after four years, a change of leader, war with the sponsor or loss of the sponsor’s advantage.

Run `python3 build.py` and `node test/congress.js`. The new tests cover invitations, boycotts, coalition payouts, overlapping wars, save reloads, foreign control, roads and the new panel renderers.

## Battles rebuilt · December 21, 2026

Every battle, on land and at sea, now plays in full 3D, on thirteen kinds of ground, with troops that react to fire. Campaign rules, map geography and saves are unchanged. Old campaigns open as they are.

**For players**

- Pinch, double tap or use the round button to move the camera closer. Drag to look around. The pause menu still switches to the classic view, and the game falls back to it by itself when a phone has no WebGL 2 or takes the graphics memory away mid-battle.
- Thirteen battlegrounds: open country, crossroads village, river crossing, coast, mountain pass, airfield, rail yard, city blocks, hedgerow farms, delta, canyon, timber country and old trench lines. Terrain, coast, river and city on the world map decide which one you get. The card before a fight shows the ground, its strongpoints and your side orders. Quick battle has a battleground picker.
- Strongpoints change hands when squads stand in the ring. A supply depot adds supply, a radio mast shortens every recharge by a third, a field hospital heals infantry nearby and a gun battery shells the enemy.
- Two side orders per battle. If you win, each one you finished adds experience and a little strength to the formations that fought.
- Squads under heavy fire crawl and shoot less. Rally clears it. Walls, hills and thick woods block the view. Armor is strong in front and weak behind. Shots miss more at long range. Vehicles turn before they drive and turrets take time to come round.
- Fleet battles have modeled ships and aircraft, wakes, missiles, fires and sinking hulls. Orders and rules are the same as before.

**Where it lives**

| Module | Job |
| --- | --- |
| `ground.js` | Battleground layouts, strongpoints, side orders. Same seed, same map |
| `conduct.js` | Line of sight, suppression, armor facing, accuracy, vehicle movement |
| `gl3.js` | WebGL 2 core: meshes, shadows, light map, surfaces, final picture |
| `kit3.js`, `land3.js` | Models built from code. Land, painted ground, light of the hour |
| `field3.js`, `view3.js` | The land battle scene. Camera, touch and overlays |
| `sea3.js` | Fleet battle scene and view, on top of `maritime.js` rules |
| `icon3.js`, `groundview.js`, `din.js` | Unit portraits, ground cards, battlefield sound made from numbers |

All models, textures and sounds are generated at start. Nothing is downloaded. The 3D scene only reads the battle, so a fight ends the same way in either view.

Keeping it smooth: copies of a model are drawn together, shadows of things that stand still are drawn once, and the picture moves between the engine's thirty steps a second. On Auto quality a slow phone first gets fewer pixels, then lighter shadows.

**Honest odds.** The new ground and combat rules changed who wins, so `FIT` in `battle.js` was fitted again on 5,600 simulated battles, and `LIE` adds what each battleground is worth. `test/sample.js` had been collecting campaign fights with the odds already applied, which hid the true enemy strength. That is fixed. `node test/calib.js new 8 25` compares the odds on the card with the results.

**Checks**

```sh
python3 build.py
node test/battlegrounds.js   # 312 maps, strongpoints, side orders, odds
node test/conduct.js         # sight, armor, suppression, accuracy, repeatability
node test/squads.js
node test/combat-load.js
```

`test/meridian.js`, `test/frontier.js`, `test/forces3d.js` and `test/atlas.js` stop on `D.fieldMesh is not a function`, and `test/more.js` on a missing module. They did so before this update too: their loader does not include the module they need.


## Navy, governors and espionage · December 22, 2026

Three systems from a separate copy of the game that had never reached this repository, fitted to the current rules and the 3D fleet battles. Campaigns saved by either version open here.

**For players**

- **Military → Navy.** Warships, submarines and up to two named aircraft carriers. The first carrier unlocks at $1T of GDP, the second at $2T. This replaces the single Fleet carrier project. A campaign that had one keeps it as a ship with a name.
- **The war at sea.** Each month of a war, submarines raid shipping, the side that rules the sea blockades the other, and the fleets may meet. You take command, leave it to the admirals or stay in port. The card shows honest odds. You can also go looking for a fight, and breaking a closed strait uses the same card.
- **Submarines in battle.** They stay hidden until a destroyer or cutter hears them or they fire. Only those two can hit them. Their torpedoes go for the carrier first. Yours show as a shadow under the water.
- **Single-ship orders.** Tap your own ship, then the sea to send it, or a red ship to give it its own target. Line, Press or Air defense calls everyone back.
- **Carriers can be lost.** One that is knocked out spends 90 days in the yard. One that sails with less than 65% hull and is knocked out goes down. "Keep in port" holds it back. On land a carrier adds 7% to battles on a coast and shortens airstrike cooldowns there.
- **Government → Leaders.** In a union of states every state has a governor and a House delegation. Both wings buy them with two-year pacts. Governors move their state at election time and can refuse to enforce a law until the capital orders them to.
- **Military → Intel → Espionage desk.** Eight CIA missions, mole hunts and double agents for the FBI, and a log of every report. Rivals run the same missions against you. In battles on your own ground FBI teams and CIA officers fight beside the army for free.
- **Economy → Budget** keeps running costs, one-time spending and one-time income apart, and names all of it.

**Where it lives**

| Module | Job |
| --- | --- |
| `maritime.js` | Fleet battle rules, now with submarines, two carriers, single-ship orders and what a battle costs a navy |
| `navy.js`, `navyview.js` | Shipyards, carriers, odds, the monthly war at sea. The Navy screen and the call to battle |
| `sea3.js`, `seaview.js` | Submarines, torpedoes, sonar and depth charges in 3D and on the drawn chart |
| `statehouse.js`, `statehouseview.js` | Governors, House delegations, pacts, defiance |
| `spycraft.js`, `spyview.js` | Missions, moles, double agents. The espionage desk |
| `agents.js` | FBI and CIA teams in battles on home soil |
| `accounts.js` | Names for one-time money. `D.payIn` in `frontier.js` books income the way `D.payOnce` books spending |

`fleetPower(n)` counts everything in warships: a submarine is 1.35, a full carrier 7. The odds in `navy.js` were fitted to 6,500 battles between random fleets. Run `node test/seasample.js 6500 > file` to collect new ones after changing the battle rules.

Left out on purpose: the other copy also had its own rules for how a world war starts and ends. This version keeps the rules it already had.

**Checks**

```sh
python3 build.py
node test/navy.js         # submarines, orders, odds, carriers, blockades, old campaigns
node test/statehouse.js   # governors, pacts, votes, defiance
node test/spycraft.js     # missions, exposure, double agents, home-soil teams
```

## Fair fights and half speed · December 22, 2026

The other side now fights with the army it really has. Before this, an even conquest put about 45 enemy squads against 15 of yours, and an even attack on a city about 87, because waves and reinforcements were made out of nothing. Campaign saves are unchanged.

**For players**

- **No endless waves.** Everyone you face comes from the enemy's own formations, up to six reserves (the same rule as yours) and one relief column if they have an army next door. When they are gone, they are gone. A fort is won early if the attackers run out. Last stand is still endless, on purpose.
- **You can see how many are left.** The line under the title counts enemy squads during the fight, reserves included. Reserves are announced when they come up.
- **Conquest.** Defenders are dug in from the start, guards on strongpoints are part of the same army, and a lost sector's survivors pull back to the next one. A little more time per sector.
- **Open field.** Both sides start on Advance. A command post only loses morale to a force that outnumbers its guard, and troops on Hold go to a fight close to their post.
- **Odds.** Their squads are close to yours in strength. Taking command yourself is worth a bit more than the odds on the card.
- **Half speed.** ½x sits next to 1x on the world map, 2.5 days a second instead of 5. The speed button in a battle goes 1x, ½x, 2x, 3x.

**Where it lives**

`battle.js`: `waves` and `dug` build the enemy from the army on the card, `callUp` sends the reserves, `fallBack` moves survivors, `foes` counts who is left. `D.fair` sets how strong each enemy squad is so the odds on the card come true: `FAIR.you` for a player giving the orders, `FAIR.gen` for battles you only watch. Never outside 0.55 to 1.5 times your own squads when you command.

**Checks**

```sh
python3 build.py
node test/fair.js 6 40 40        # real enemy numbers, odds against results for every battle type
```

`test/casual.js` is the relaxed player all of this is measured with: a card every few seconds, no perfect timing. After changing battle rules, collect new battles and fit again:

```sh
node test/fairsample.js camp a 0 9 50 && node test/fairsample.js quick a 0 1500
python3 test/fairfit.py          # prints FAIR and LIE for battle.js
```

These replace `test/sample.js`, `test/sampq.js` and `test/fit2.py`.

## The lay of the land · December 23, 2026

The ground you fight on now looks like the region you fight in, there is more water, and the world map got new mountains, hills, lakes and sea. Saves are unchanged. Old campaigns open as they are and get their lakes too.

**For players**

- **Mountains and hills.** Mountain regions put snow-capped peaks along the sides of the field. Hill country has more high ground and it stands taller.
- **Water.** Brooks, ponds and lakes on most battlegrounds. Every road gets a bridge over a brook, and two shallow fords let vehicles cross elsewhere. Select a vehicle to see them marked.
- **Lakes on the map.** About a third of the regions hold a lake. A battle there is fought around it.
- **Focus fire.** Tap an enemy and everyone in reach shoots at it first. Tap it again to let go.
- **High ground** hits 10% harder on anyone who is not on a hill, on top of the longer reach it already had. **Wading** squads take 15% more and cannot lie down. Shells lose some of their blast in water.
- The unit card says when a squad has the high ground, is wading, or stands in the trees. The generals no longer park squads in deep water.
- **World map.** Ridged mountains with snow, rounded hills, shadows, and a sea floor that fades out from the coast without hard bands.

**Where it lives**

| Module | Job |
| --- | --- |
| `ground.js` | `relief` adds peaks, hills, brooks, fords, ponds and lakes after a layout is built, with its own dice, so roads and houses stay where they were. `c.relief=false` leaves it out |
| `geo.js` | `D.lakeOf(G, cell)`: which regions hold a lake, worked out from the seed and never saved |
| `land3.js`, `gl3.js`, `field3.js` | Peaks (`q.p`), fords, shade in the hollows, the snow line, livelier water |
| `conduct.js` | `focusOn`, `D.focusOf`, `D.footing`, high ground and wading |
| `landscape.js`, `atlas.js` | Mountain and hill meshes shaded per corner. `seabed` paints the shelf once per world, `D.paintLakes` serves both maps |

The Blender summit piece is no longer placed on the peaks, because the snow is now part of the mountain. The kit itself is unchanged.

**Odds.** 1,069 battles before and after: results stay as close to the card as they were, so `FAIR` and `LIE` were left alone. `test/fair.js` no longer counts a crew that climbs out of its wreck as a new squad.

**Checks**

```sh
python3 build.py
node test/relief.js          # ground by terrain, fords, lakes, high ground, wading, focus fire
node test/battlegrounds.js
```

## Bug hunt and speed · December 23, 2026

**Fixed**

- **Continue and Load** open the campaign again. Since December 18 they stopped at "Checking available saves".
- **Imported saves** get their own slot. They used to overwrite the autosave. Save says so when the device is full, instead of saying "Saved".
- **Peace anywhere no longer ends every siege.** Only the sieges and garrisons of the war that ends are lifted, and an army still fighting another war stays where it is.
- **Ceasefires hold** when two countries share more than one war (`M.cfire` checks every war between them).
- **Rangers and Pathfinders** now have a Mk III. The upgrade was paid for and did nothing.
- **A lost graphics context** no longer leaves the next battle nearly black. The 3D view comes back by itself.
- **Greyed-out cards** say why they are unavailable. A strait demand could be sent again while it was cooling down.
- Retired officers no longer open a debate with "undefined", and counts read "1 war", "1 ally", "1 unit".

**Faster** (this machine, processor slowed four times to stand in for a phone)

| What | Before | After |
| --- | --- | --- |
| World map, the frame when a month turns | 900 ms | 123 ms |
| Opening the first battle, screen frozen for | 2207 ms | 357 ms |
| Battle, average work a frame (full speed) | 2.4 ms | 0.8 ms |
| Autosave, screen frozen for (full speed) | 35 ms | 9 ms |
| Battles kept in memory after they end | all of them | none |

**Where it lives**

| Module | Job |
| --- | --- |
| `atlas.js`, `mapview.js` | Ground is repainted in slices between frames (`D.atlasWork`), and only when something on it changed (`D.atlasNews`) |
| `view3.js`, `sea3.js` | `pacing` picks picture quality from the real frame rate and remembers it for the next battle. `close()` lets go of everything |
| `gl3.js` | Shaders and kit are prepared in steps, starting when the battle card opens (`G3.warm`) |
| `store.js` | Saves are packed in a worker, with the old way as the fallback |
| `war.js`, `dip.js` | `peek` remembers army strength while a report is written. Twelve-year campaigns come out byte for byte the same |

`test/frontier.js` now counts one-time income in the monthly books.

## Congress, Wall Street and the chip countries · 2026-12-24

**What is new for the player**

- **Government → Congress.** Every democracy has a Senate. Each state or region sends two senators for six years, and a third of the seats is up every two years. A bill passes the House (or chamber) first and then the Senate. In a union of states both must agree, and two thirds of both override a veto. Elsewhere 60% of the chamber can overrule the Senate. The bill screen shows which senators are still in play and what moves them: a favor, roads at home, or a call from the billionaire who pays them. An opposition Senate can open hearings into corruption, and it votes on wars you start.
- **Economy → Wall Street.** Fourteen billionaires own shares in the listed companies, so their fortunes follow the market. They buy, sell, build at home, fund senators and leave when company tax is high. Invite them, ask for a factory, break up a company or raise a wealth levy. The four campaign donors (Mira Sol, Ari Venn, Dev Orin, Lena Kade) are on the list, and granting or refusing their favors moves their companies. Long booms can end in a crash.
- **Economy → Business.** Start up to five companies, one per trade. Grow them, keep the profit, list them, or sell them to a billionaire. Shares now pay dividends.
- **Economy → AI chips.** Chips come from two to four foundry regions only (chip icon on the map). Buy with a trade pact or alliance, sign a two-year contract, or take the ground. A captured foundry restarts after 90 days for its new owner, who sets the price and can ban buyers. Countries that are shut out have a new reason for war. A running national AI uses one chip a month.

**Fixed**

- A country that fell in one war stayed listed in its other wars, so the living stayed "at war" with it for up to two years. It now leaves every war that day, and a war with nobody left on one side ends.
- National stock indexes could grow sixtyfold in thirty years. Prices now drift back toward the economy behind them.
- `test/worlds.js` expected six oceans and seven map shapes. Worlds have had more of both for a while.

**Faster** (this machine, processor slowed four times to stand in for a phone, 5x speed)

| What | Before | After |
| --- | --- | --- |
| Average frame | 24 ms | 11 ms |
| Frames over a tenth of a second in 700 days | 33 | 9 |
| Stalls over 50 ms from the first of the month, 900 days | 22 | 0 |

**Where it lives**

| Module | Job |
| --- | --- |
| `sim.js` | A day is a list of pieces (`dayParts`, `monthParts`). `step()` plays them all, `slice(ms)` plays some, `finish()` plays the rest. Same order and same dice, so results do not change |
| `ui.js` | `U.frame` plays pieces for 8 ms a frame. `U.settle` completes the day before any tap, key or save |
| `atlas.js` | `D.atlasNews` redraws at once for borders, capitals, seasons and heavy damage, and once a quarter for the rest |
| `foundry.js`, `foundryview.js` | Foundry land, chip prices, contracts, bans, conquest, the chips desk |
| `street.js`, `streetview.js` | Billionaires, company values, your companies, the market month, both screens |
| `senate.js`, `senateview.js` | Senators, both houses on a bill, races, hearings, war votes, the Congress screen |
| `civil.js` | `buryWars` |

New state in a save: `S.foundry`, `S.street`, `n.sen`, `n.biz`. All of it is created on first use, so older campaigns load and get it on their next month.

```sh
node test/foundry.js
node test/street.js
node test/senate.js
node test/slices.js
node test/deadwar.js
```

**Room on the phone.** Held upright, the flag, the four numbers and the menu share one slim row (58 px, it was 118), so panels start higher. An orange ring around the flag means you are at war. The title screen and the menu have a Full screen button wherever the browser or app allows it (`fullscreen.js`).

## Modern combat and a map of real things

- **Battlefield** (`arsenal3.js`). Tanks with add-on armor and drone cages, an attack helicopter with missile racks and a rotor radar, radar-guided air defense guns behind blast walls, and a patrol vehicle with a sensor mast. Vehicles wear field camouflage. Rings, panels and flags still show the side.
- **Arsenal.** Two new weapons on the shared strike slot: **Cruise missile**, one point and the heaviest single hit, and **Attack drones**, six drones for six targets. The computer's choice of strikes is unchanged, so the odds on the card still hold.
- **Carriers in the channel** (`seapower.js`). Closing a strait sends a free carrier to lie across it, with destroyers, mines and waiting tankers. She stays there (`S.st[l].cv`) until she is sunk, called home or in dry dock. She turns back more trade than patrol boats do, and trade routes go around a closed strait. From the strait's card you can send one to a strait you already hold.
- **What a country has.** Air bases, naval yards, silos, radar, oil rigs, solar and wind appear where the campaign says they exist. Port blockades show the warships off the coast.
- **Ground.** Natural terrain colors with each nation's color along the inside of its border.

Run `node test/seapower.js` for the carrier rules, after `python3 build.py`.

## Field works, nerve and generals with a plan

- **Build.** The old trench button is now Build: trench 20, wire 10, tank traps 20, mines 30, gun nest 45, aid tent 40 and one forward base 80. Both sides start with 90 engineer points that only pay for building and are spent before supply (`S.pay`, `b.eng`). It works before and during a battle. Mid-fight it takes a few seconds, needs a squad nearby and no enemy close. The forward base gives supply and lets you bring troops in next to it, and it blows up on everyone near it.
- **Nerve.** Losses, heavy fire, flank attacks and tanks wear a squad down. It breaks, runs and rallies. A broken squad with nowhere to go surrenders.
- **Pull back.** A selected squad withdraws behind its own smoke.
- **Fire and movement.** Infantry works in pairs: one squad fires while the other moves.
- **Generals.** In open battles the enemy picks a plan: up the middle, one flank, both flanks, or dig in and counterattack. It buys units that beat yours, attacks in groups, helps a sector in trouble and uses smoke when stalled. In conquest it fortifies every sector, deeper when badly outgunned.
- Last stand and the training drill keep their old rules. Nothing is added to campaign saves.

Rules live in `new/tactics.js`, controls in `new/squadview.js`, models in `new/field3.js`. `FAIR` and `LIE` were fitted again on 4,286 battles. On fresh battles a 50% conquest card came out at 56%.

```sh
node test/tactics.js
node test/fair.js 6 40 40
```
- Waves with only aircraft left turn back after 15 seconds. Captured squads never come home. One squad mans one gun nest.
- The map repaint is cut into smaller steps (`plate` in `new/atlas.js`), so no step draws every border, river and coast at once.

## First families and the Sacred See

Government → Family and Sacred See (`new/house.js`). Spouses and children have personalities that move votes. Marry, divorce, or pursue the spouses of leaders, monarchs and generals, which leaves scars between nations. The See usually sits in the strongest nation. Run `node test/house.js` after `python3 build.py`.

## Special teams ride with regular squads

SEAL Teams, Delta Force, Rangers and Pathfinders now join an Army, Navy, Air Force or Marine squad instead of forming their own (never the Coast Guard). This applies to new recruits, the AI and old campaigns. A team goes alone only when it is sent on a stealth mission from the squad card, and rejoins when you say the mission is over. A stealth mission is a separate squad; it adds no hiding or combat effect. A team with no squad that can take it waits and joins when one is in reach. Run `node test/special-teams.js`.

## Orbit in DOMINION 2030

Open Orbit on the navigation bar or Military → Space Force. Drag Earth or use arrow keys, then tap a capital to visit it. The schematic shows your surveillance (S) and warfare (W) spacecraft. An offline national AI dims satellites without deleting them. Tap Space Force to manage launches and missions. The rocket program unlocks a simple Moon chart that tracks the existing lunar mining flight and mine. All status comes from the current campaign.

The modern builder loads new/tracking.js and new/tracking.css separately so the 2100 builder keeps its own navigation. Run node tests/tracking.mjs after python3 build.py.

## Space Force

In either campaign, open Military → Space Force or select the branch in Forces. Establishing it costs $5B once and requires Arms 2 or $500B GDP. Existing satellites keep their normal functions. Assign one mission at a time with National AI online. Orders pause when their satellite or equipment becomes unavailable and resume automatically.

- Reconnaissance uses a surveillance satellite to add 8 intelligence points, capped at 100.
- Combat communications uses a warfare satellite to improve your orbital support bonus by 25%.
- Missile warning uses a surveillance satellite and an equipped 2030 military base for 5 extra percentage points of strategic interception. In 2100 the same order raises kinetic mesh coverage from 75% to 85%.
- Laser coordination in 2100 requires the orbital laser and a warfare satellite. It shortens the shared support cooldown after a commanded laser strike by 25%.

Build both pages and run `node tests/space-force.mjs` to check both campaign rulesets.

## Modern graphics and Pulse

On the 2030 navigation bar, open Pulse → Social to follow nations, like posts and reply to citizens. Free text stays in this campaign. Public statements cost influence and can change voter support, pride and relations. Check Trending for rumors. The Wire, Standings and History remain in the same panel. Old campaigns create their network on first use.

Only the 2030 build loads the new Modern art and social modules. The terrain renderer simplifies distant cities and lowers detail temporarily during gestures in software mode. The 2100 builder keeps its own art direction and network. The campaigns still use separate save keys.

Run `python3 build.py` then `node tests/modern2030.mjs`. For a 393 × 760 software benchmark with @napi-rs/canvas installed, run `node test/modern-render.cjs` with an optional baseline HTML path. It measures CPU pan redraws, overlays, simulation steps, 2D draws and feed markup generation. GPU and device measurements require a browser.

## 2030 Arctic

Open **Military → Arctic** or use the shortcut in Map views or Orbit. Explore the Arctic centers the satellite map on the northern provinces. View route focuses the Sea control layer on a numbered passage. Patrols opens the normal sea zone orders.

- The northern 18% of provinces use Arctic battle conditions. Ground units other than walkers slow by an extra 22% for the last 10 seconds of every 40-second cycle. Aircraft are unaffected. Arctic is also a terrain option in Quick Battle and Last Stand.
- Summer freight runs on July 1, August 1 and September 1. Up to three sea zones with polar water and shore access qualify. Each uncontested holder gets $500M plus one unit of oil, metal or silicon. Ordinary patrols and sea trade continue year-round.
- The terrain overlay is derived from the original map. The optional campaign field `arcticPaid` prevents duplicate settlement on reload. Test the build with `node tests/arctic2030.mjs`.

## Dominion 2030 update

A new world war requires at least 10 distinct countries in one conflict. Separate wars and civil wars do not count toward the threshold. World wars already in progress keep their status when you load a save.

In **Pulse → Social**, switch between Feed, Following and My posts. Send a free post from the text field. Open Make a statement to see political actions and their influence costs.

Open **Military → Space Force → Orbital fleet** or select the fleet on the Earth chart. With Space Force and National AI online, spend funds, chips and metal to build interceptor drones, guard bots and combat spacecraft. Drones counter bots, bots counter spacecraft and spacecraft counter drones. Your fleet guards satellites automatically. During a war you can order an engagement or target a surveillance or warfare satellite. The game resolves up to three rounds, saves the last six reports and allows another attack after 30 days.

High detail adds weathering, reflected light, smoke and cascading structural failures. Low detail limits particle work. Road changes appear once the replacement terrain and road layers are complete.

Build with `python3 build.py`. Run `node tests/orbital2030.mjs`, `node test/living2030.cjs` and `python3 tests/pbr2030.py` to check the simulation, map and shaders.

## Dominion 2030 missions and sea landings

Open **Missions** on the [official title screen](https://kel241999.github.io/Dominion/) to play any of ten missions. Each has three objectives on Recruit, Veteran and Elite. Tap a flare in a night battle, then tap the ground to light it up. The briefing lists available air support and any limits on its use.

In a campaign, move a squad to a friendly port and select a hostile coast during a war. Choose **Land from the sea**, load the convoy and send it. You need at least two warships. Take command at the coast to launch the boats and fight inland. When a hostile fleet lands on your coast, take command to defend the beach.

Rebuild with `python3 build.py`. Run `node tests/missions2030.mjs`, `node tests/missionview2030.mjs`, `node tests/airborne2030.mjs`, `node tests/maps2030.mjs`, `node tests/sea2030.mjs` and `python3 tests/pbr2030.py`. The graphics test covers surf, wakes and the night lighting pass on both rendering paths.
