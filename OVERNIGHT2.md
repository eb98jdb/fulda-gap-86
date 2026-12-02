# Overnight run 2 (1-2 Dec), asked by James at 23:00

Work in /home/claude/fg. Build with ./build.sh, bump GAME_BUILD in src/09_ui.js once for the morning build (101).
Do NOT publish the original public artifact 3876d0d2. Private artifact: c92ea063-de9b-4a8d-92e2-a40ca231ba55.
Commit locally after each pass (git, author James Brown, Claude co-author lines).

Passes (tick when done):
- [x] A. Release schedule audit: new units must arrive gradually. Op Alpha (mission 1) air strikes are A-10s only.
      Gate Nail's Phantom / F-111 / F-19 / Arc Light, and check every recent addition's first mission. Table in the report.
- [x] 1. Rendered play-through of all 30 missions (tools: /tmp/dz/auto_render.js, /tmp/perf/prof.py): faults (FAULTS.last), stalls, slow frames. Fix findings.
- [x] 2. Drawing speed-ups: cache static HUD panels etc. Pixel-identical checks against /tmp/old.html style comparisons.
- [x] 3. DZ side-by-side: same missions/seeds, DZ + specialists vs same supply in Tank-Hunter Posts. Report only.
- [x] 4. Re-test open balance points (missions 3, 9-10, 14, 17-19; table overnight/bal/table.md); apply clear, modest fixes.
- [x] 5. iPad: voice packs fetched per mission reached (sw.js cache); long press on the build number toggles the frame meter.
- [x] 6. Full bug test (lint, boot, clickfuzz, soak all missions, invariants, voice coverage), build 101, publish, send files, morning report.

## Voice lines to record before the morning build
- NAIL 1: "No Hogs at night. I will keep watching and call them in at first light."
- NAIL 1: "Weather is too bad for the Hogs. Holding until it lifts."

## Pass A result: release schedule (mission first seen)
- Nail (FAC): A-10 always (Op Alpha mission 1 is A-10 only, verified); F-111 from 6; F-4 firebombs from 10; F-19 from 11 (DZ level 2, clear nights); Arc Light from 14 (DZ level 3)
- Visiting fighters: F-15 from 4; RAF Phantom variant from 6 (was 4); Navy Tomcats (Wolfpack/Cougar) from 8 (was 4)
- An-2 Colt: from 19 (was 16, same mission as the Hip)
- MiG-25 Foxbat: from 15 (was 12, same mission as all Soviet jets)
- E-3 from 6, DZ/FO/Wolverines from 9, MLRS ripple needs DZ level 3, Copperhead DZ level 2, ASAT 20 (unchanged)
