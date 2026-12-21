# Fulda Gap '86: Hold the Line

A Cold War tower-defence game for the browser. It is 1986, the Warsaw Pact has crossed the inner German border, and you hold the Fulda Gap with what V Corps can spare: thirty missions, from the first night along the border to the last stand.

**Play it at [fuldagap.cc](https://fuldagap.cc).** It runs in any modern browser, on desktop and on iPad, and can be installed as an app from there.

## What's here

- `src/`: the game, as plain JavaScript files joined in filename order into one HTML page
- `voice/`: the recorded radio voices, one pack per mission plus shared packs
- `test/`: lint, unit checks, golden replays, smoke tests in Chromium, Firefox and WebKit, and bot balance soaks
- `tools/`: the voice pipeline, review exports and lint config
- `deploy/`: the script that installs each new release on the home server

## Building and testing

```
./build.sh                       # out/fulda-gap-86.html, the voices version and the iPad package
npm ci && npm run lint
python3 test/run_all.py --fast   # the gate every change has to pass
```

`HANDOVER.md` has the full layout, the build routine and the design decisions. `CLAUDE.md` has the testing rules.

## Copyright

Copyright © 2026 James Brown. All rights reserved.

The source is published so that people can read it and see how the game is made. No licence is granted to copy, modify or redistribute the game or its code, sprites, sound, music or recorded voices.

The game includes two fonts under the SIL Open Font License 1.1 (VT323 and Black Ops One). The radio voices were generated with the Kokoro-82M model, which is under the Apache License 2.0. Some sound effects are cut from recordings on Freesound, under CC BY or CC0; those pieces stay under their own licences. The notices and licence texts are in [`THIRD_PARTY_LICENSES.txt`](THIRD_PARTY_LICENSES.txt).

A work of fiction: the units, places and equipment are real; the war of 1986, its events and its people are invented.
