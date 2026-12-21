# Fulda Gap '86: Hold the Line — code review pack

A single-file HTML5 tower-defence game set on the Cold War front line in West Germany, autumn 1986.
Snapshot of `{BRANCH}` at build {BUILD} (commit {COMMIT}), {DATE}. The build number is read from `GAME_BUILD` in `src/09_ui.js`.

## What's in this zip

| Path | What it is |
| --- | --- |
| `fulda-gap-86.html` | The built game: open it in a browser to play (voice clips left out to keep the zip small) |
| `src/` | The game source. `build.sh` joins `src/*.js` in filename order into one page |
| `test/` | Playwright tests: `unit.py` (one JS check each), golden replays, bot soaks, iPhone and touch tests |
| `HANDOVER.md`, `CLAUDE.md` | Layout, build routine, testing rules and design decisions |
| `build.sh`, `package.json`, `.github/` | Build, lint (ESLint) and CI (fast gate on every push; releases on merge) |
| `site/`, `pwa/`, `deploy/`, `tools/` | Extra web pages, the installable-app files, the home-server updater, voice and asset tools |

Left out: `voice/` (45 MB of recorded radio clips), `overnight/` (old test output), `node_modules/`.

## Map of the source

- `01`–`02`: core, canvas, sprites (drawn in code, no image files)
- `03`: terrain and buildings layout; `03b_levels.js`: the 30 missions, unlocks, wave generator
- `04`: unit data; `05*`: sound (synthesised) and voice playback
- `06*`: effects, quality, fog of war
- `07_game.js`: the main update loop, towers, enemies; `07*`: one feature per file (air support, specialists,
  buildings `07zt`, MLRS `07zu_mlrs`, civilian evacuation `07zv`, snipers `07zw`, ...)
- `08_render.js`: drawing; `09*`: UI, briefings, newspaper, credits, iPhone support

## Suggested review focus

1. Correctness and edge cases in the newest features: `07zw_snipers.js`, `07zv_civevac.js`, `07zu_mlrs.js`,
   `09f_phone.js`, the village-life parts of `07zt_buildings.js`.
2. Performance of the per-frame update and drawing (`07_game.js`, `08_render.js`) on phones and tablets.
3. Structure: global state and cross-file coupling in a concatenated single-file build.
4. Test coverage: what important behaviour is not covered by `test/`.

## Running it

```
./build.sh                       # builds out/fulda-gap-86.html
npm ci && npm run lint           # must print "lint: clean"
python3 test/run_all.py --fast   # about 5 minutes; needs Python Playwright and Chrome
```
