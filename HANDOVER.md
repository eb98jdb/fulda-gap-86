# Fulda Gap '86 — handover for a new chat

Read this first. It replaces re-reading old conversations.

## Where things are
- Sources: `src/*.js` (concatenated in filename order). `./build.sh` produces `out/` (single HTML, iPad zip, voices folder and zip).
- Current build: see `GAME_BUILD` in `src/09_ui.js` (130 at time of writing, 19 Dec). Since build 126 the number is set by `release.yml`: each release is max(newest `build-N` release + 1, `GAME_BUILD`), written back to main as a "Build N" commit, so **don't bump it by hand** and pull before branching.
- GitHub: private repo `eb98jdb/fulda-gap-86`, branch `main`. **Push after every build** (James approved automatic pushes). Each push of game changes triggers `.github/workflows/release.yml`, which publishes a `build-N` release.
- Unraid (192.168.1.120, "BrownFlix3.0") runs User Script `fulda-gap-update` every 30 min: downloads the newest release into `/mnt/user/appdata/fulda-gap` (served by nginx at 192.168.1.86, also `https://fuldagap.cc`). Token lives in `/mnt/user/appdata/fulda-gap-private/github-token` (never inside the served folder).
- Claude artifact (private copy, voices version): slug `c92ea063-de9b-4a8d-92e2-a40ca231ba55`, publish with `publish_files` mode `patch`; send only `index.html` unless voice packs changed (then all 35 files). Never republish the original public artifact `3876d0d2`.
- Commits: author `James Brown <eb98jdb@users.noreply.github.com>`.

## Routine for a change
1. Edit `src/` on a branch and open a pull request; James says when to merge ("ship").
2. `./build.sh`, `npm run lint`, `python3 test/run_all.py --fast` (the CLAUDE.md gate, about 4 minutes; CI runs it on every push), and before a release the whole suite `python3 test/run_all.py` (PASS/FAIL/BLOCKED table, about 50 min; add words to run only matching scripts, e.g. `run_all.py heli civ`). Build 124 cleaned the suite: airsheet, balance, heli, nk and scene were retired (covered by spritesheet, soak4, heli119/m198, nuke and tools/review/screenshots); opalpha, sov and strike were repaired and now print PASS/FAIL; coverage, cuts and sim are skipped as soaks/tools; m198's threshold is 3 shots. 12 Dec run: 145 of 145 pass; navy failed once under full-suite load (battleship 0 shots) and passed 3 of 3 alone, so treat a single navy failure as flaky.
3. Gameplay/balance changes: `python3 test/soak4.py <missions> <skills> <seeds>` (e.g. `20,29 0.6,0.8 1,2,3,4`) and compare wins/lives.
4. Commit, push, publish to the artifact, send James the three files from `out/` only if he asks (Unraid updates itself).
- Voice lines: new spoken lines need the voice pipeline (`tools/voice/build_packs.py newlines`, need-script pattern in `/tmp/vox`). Briefings and hints are not voiced.
  Without the `/tmp/vox` caches (new container), record only the missing sentences into a small extra pack such as `voice/common5.js` (build 115 did this for MET: kokoro-onnx v1.0 int8 model from the kokoro-onnx GitHub release, same voice and render settings as build_packs.py).
- Weather text (MET call, weather tooltip, wave-panel forecast, field manual weather notes) is built in `07zo_wxtext.js` from the aircraft on call; wave titles come from each wave's contents (`waveSub` in `07_game.js`).
- The field manual card sits at the top of the right-hand column with NEW THREAT cards under it (`HINTS.box` in `07b_campaign.js`, `rightCol()` in `09_ui.js`).
- Builds 117-122 (7 Dec batch): Soviet fire control and one-aim turrets in `07zp_sovaim.js` (`sovPick`, `sovMark`, `aimAt`/`turretStep`/`onAim`; also the "taking fire" marker `drawUnderFire`); helicopter awareness in `07zq_heliaware.js` (`airAvoid` lanes for Hinds/Hips, `heliLookout`/`safeArmour` for Cobras/Gazelles, `heliRoute` for Chinooks/Hueys); civilians rewritten in `07j_civ.js` (collateral via a wrapper on `FX.explode`, crushing, a life per death, `CIV.near` for artillery hold-fire and the amber aim circle; they join the road west of the border); partisan groups in `07zr_partisans.js` (`PGROUP`, `pickPGroup`, `pgFight`, `pgRoadWork`); final waves capped at about 1.4x in `genWaves`; reduce-flashing option `CALM` (pause menu, `06h_quality.js`); voice packs `common5.js` (MET) and `common6.js` (partisans, civilians, helicopters, plus the FÖRSTER/STELLWERK/HEIMAT voices).
- Late labels: anything that must sit above menus and panels can push a draw function onto `UI.late` (drawn just before the pause screen). Text sweep: `test/overlap.py` records every T() and panel() box over a tour of the screens.
- Bot note: since build 123 the bot sends a Green Beret first from every other DZ, and soak lines carry `gb` (Green Berets sent), `pg` (most partisans alive at once) and `pgk` (groups). Difficulty soaks: pass `PROGRESS.diff='recruit'` (or 'veteran') as soak4's fourth argument. Partisan trials (build 124): `window.__GBEARLY=true` builds the DZ fourth and sends only Green Berets at once; `window.__NOGB=true` builds the DZ fourth and sends nobody; `window.__GBALL=true` puts the Green Beret first at every DZ. Smarter Soviet fire made the collapse missions harder (bot 22 -> 18 wins of 30 on missions 10/13/20/25/29); compensations were put to James, not applied.
- One-line code: use `/* */` comments, never `//` mid-line. Watch apostrophes inside single-quoted strings.

- Build 123 (10 Dec, ChatGPT build-122 review): heavy-tank bounties T-72 39, T-64 49, T-80 58 (+30%); m10 LVLHP 1.25 and lastK .88; m25 LVLHP 1.32 and `atgmCap: 3` (no more than three missile crews guiding at once, see `atgmCapped` in `07zp_sovaim.js`); m29 `waveK {15: .85}`; Hinds stop dodging AA over the last 300 px before the exit (`airAvoid`); HQ warns of three or more Hinds next wave (`hindWarn`, voiced in `voice/common7.js`); touchscreens detected at start-up (`UI.touch`); the canvas sentinel counts two failed reads in a row as lost (at most one rebuild a minute); stale Wolverines text and "Keys 1–6" fixed.

- Build 124 (12 Dec): special forces can call a UH-60 Black Hawk (SUPER 6-1) instead of the Fulton skyhook when that suits better (`extractBy`/`updSkyHelo` in 07w_skyhook.js): when the Talon can't fly (blizzard, storm), or when he is within 380 px of a non-DZ position or below 35% health and no Shilka/SAM covers the pickup. Under AA cover the Talon goes. A Black Hawk hit on the way in turns back and the next try is the Talon. It lands him back at his DZ. Voice in `voice/common8.js`; test `helox.py`. The REPLACED confirmation after a spec-op replace is drawn on the top layer (`drawOpMsgs`). Build 125: the hover/upgrade info panel always sits along the bottom between the call-in bar and the minimap, sliding right over the minimap only when the open menu's buttons are in that strip (drawInfo, approved from mock-up).

- Builds 126-130 (16-19 Dec, PRs #6-#17):
  - Ships and hovercraft keep apart at sea (`07zb_navy.js`: hull boxes, `seaSeparate`; an approaching LST has right of way; `hoverSpot` gives each hovercraft its own beach). An LST that makes no headway for 10 s picks a new beach clear of the battleships (#16). Tests `seaspace.py`, `lstland.py`.
  - **Soviet pontoon bridges work again** (`findBridgeSite` in `07d_soviet.js`): a track from road A to the bank, pontoons bank to bank, a track to road B, scored by fire dodged; sappers replan if the planners die. Field manual card `pontoon`. Test `bridges.py` (900 s limit in run_all).
  - Cross-country tracks between roads (`genCrossTracks` in `07i_routes.js`, own seeded RNG): armour on a strongly held road may switch to a weaker one (`pickFlank`), with a radio call. Test `crosstracks.py`.
  - Pause menu GRAPHICS panel (flashes, frame meter, detail level, frame rate); refugees and abandoned cars are full size; civilians stay out of position footprints (`civAvoid`); tracers are red for NATO and green for the Warsaw Pact (`TRC` in `06_fx.js`); mission screen stars and text re-laid out (`selectlayout.py`).
  - Balance retune (#17, build 130): new `LVLHP` and `LVLSUPPLY` after an overnight 360-game soak; golden `test/golden/balance.json` and replays re-approved. The bot now wins every mission on easy except m1 (a bot quirk) and loses none on hard.
  - Overnight full suite 18-19 Dec: 154 of 156 passed; both failures (bridges timeout, seaspace LST stuck) fixed in #16.
- Build 131 branch (ChatGPT build-130 review): auto-quality reload rule made explicit (saved level 3 starts at 2, deliberate) and tested (`qualsave.py`); the icon sentinel logs a read that fails twice and rebuilds; `run_all.py` fails a script that normally prints PASS but finished without it, reports browser/setup failures as BLOCKED, and prints the OS/Python/Chromium it ran on.

## James's decisions (keep)
- British English. Ask before changes when he asks for confirmation; mock-ups before look changes.
- Mi-26 carries T-72/T-64; Tu-95 drops the AN602 Tsar Bomba (both deliberate).
- No MiG-31 Firefox lookalike. Dragon (not Milan) for US infantry. Bradley is the M3 cavalry version.
- Tanks crushing riflemen who fail to dodge is deliberate (`07y_crush.js`); other vehicles push men aside (`07zn_spacing.js`).
- KH-11 level 3 has the false-colour heat view; thermal stays white-hot.
- Restart lives in the pause menu (and R twice), not the top bar.

## Open items
- Not yet tested together: a pontoon bridge, a cross-country switch and a diversion in the same wave; more seeds for missions 20/23/24/25/29 (the 360-game soak is one seed per skill); real iPad play.
- Rhön Foresters only exist on missions 10–12 (`pickPGroup`); the soak bot rarely gets a Green Beret out that early. Controlled trial (12 Dec, missions 10/11/12/15/20/24 x 4 seeds): with Green Berets 22/24 wins and 14.8 lives, without 22/24 and 14.4, so 150 supply on a Green Beret is worth about the same as elsewhere; about a third died before raising a cell.
- Mission 20 wave 10 (five T-80s on one road with seven BMPs and two Grads) cost 10-17 lives in 5 of 18 games in the 12 Dec 540-game soak: the T-80s break through together (2 lives each). Not changed; James to decide.
- Missions 20 and 29 lose games through one sudden collapse (10–20 lives and several positions in one wave), not wave size. Find the event before changing numbers.
- Unexplained jargon in hints (AWACS, FROG, MLRS, LAW, HOT, TOW, counter-battery) — James did not pick this; ask if wanted.
- Balance items only to test, not change: M60 gun nest, GEMSS vs demolition, Bradley vs Abrams, Aist/Mi-26 bounties.
- Graphics-reset recovery (build 108): if the interface vanishes again, ask James for the frame meter's "gfx resets" count.
- Future units noted in `tools/review/FUTURE_UNITS.md` (BMP-1, M3 CFV, 2S1/2S3).
- ChatGPT review packs: `/tmp/gpt/` (pack 2 = balance, campaign, new-player text). Findings handled in builds 109–110.
- Gemini + ChatGPT review pack (build 116, 5 Dec): built in `/tmp/rp/out` with `tools/review/export_data.py` (game data), `tools/review/screenshots.py`, `tools/review/sim_summary.py` (after `test/soak4.py 1..30 <skill> 1,2,3 > /tmp/rp/sim/soak_<skill>.jsonl`). 270 bot games: 20 of 42 single-wave collapses are on the final wave; final waves are often 1.5–2x the HP of the three before. Missions 25 and 29 hardest (5/9). James will bring the reviews back for checking.
