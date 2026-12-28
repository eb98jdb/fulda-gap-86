# Fulda Gap '86: working rules for Claude

Read `HANDOVER.md` first: it has the layout, the build routine and James's decisions. This file adds the testing rules
(strategy doc: https://claude.ai/artifact/LoAt14PZV6wL8JSadT7G9e).

## Before every commit
1. `./build.sh`
2. `npm run lint` (run `npm ci` once in a new container). Must print `lint: clean`.
3. `python3 test/run_all.py --fast` (about 4 minutes): unit checks, golden replays, smoke test, quick checks. All must pass.
4. Gameplay or balance changes: also the relevant soaks (HANDOVER.md, step 3). Before an itch.io release: the full suite,
   `python3 test/run_all.py`.

CI runs the same fast gate on every push and pull request, and `release.yml` will not publish a build that fails it,
so a red build never reaches Unraid or fuldagap.cc.

## Rules
- **Every bug fix gets a test** that fails on the old code. Small rules go in `test/unit.py` (one JS check each; `python3 test/unit.py 1/4` runs a quarter);
  bigger behaviour gets its own `test/<name>.py` printing PASS or FAIL.
- **Every new unit** gets: its entry in `UNLOCKS` (at most 4 new positions, call-ins and enemy types per mission;
  `test/unit.py` enforces it), a line in `FAC_FIRST` in `test/unit.py` if Nail can call it, and a test.
- **Golden replays** (`test/replay.py`): if they change, gameplay changed. If that was intended, check the new
  numbers make sense and run `python3 test/replay.py --approve`, and say so in the commit message. Otherwise it is a bug.
- **Repeatable bot games**: a fresh browser profile per game and no frame loop before the bot starts
  (`QUIET` in `test/replay.py`). Without both, the same seed gives different results.
- New test scripts: find the page through the repo root (as `test/unit.py` does), not an absolute path.
- Never weaken or delete a failing test to get a build through; ask James.
