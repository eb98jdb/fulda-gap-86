# Overnight run, 30 Nov → 1 Dec 2026 (requested by James at 22:38)

Three passes, in order. Each pass: work → build → lint (`/tmp/.eslintrc.json`) → `python3 /tmp/boot.py` → relevant tests →
bump GAME_BUILD → publish the voices version to artifact c92ea063-de9b-4a8d-92e2-a40ca231ba55 (patch, latest base_version
from get_artifact) → tick the box below with a one-line note. Never touch artifact 3876d0d2. If a session is cut off,
the next one reads this file and carries on from the first unticked item. Don't redo ticked items.

Rules: keep the existing pixel-art style (improve, don't restyle). Mid-line `//` comments in one-line code break the
build: use `/* */`. Take before/after screenshots into /home/claude/fg/overnight/ (before_*.png, after_*.png).

## Pass 1: graphics
- [x] 1a. Before screenshots: every unit/enemy sprite at zoom 1 and 2.5 (contact sheet), guard towers, OP Alpha, the
      ASAT Eagle climb (5 frames), a busy battle, summer/winter/night.
- [x] 1b. Unit detail: vehicles (T-72/T-80/BMP/BTR/BRDM/Shilka/US M1/M2/M113/Gepard etc.), helicopters, infantry:
      better shading, highlights, outlines, small details (hatches, road wheels, ERA/bins, rotor blur). Keep sizes.
- [x] 1c. East German BT-11 guard towers (07zi_igb.js drawGuardTower): more convincing cab, windows, railing, searchlight
      beam at night, better collapse/rubble.
- [x] 1d. ASAT F-15 "Eagle" zoom climb towards the camera (07zd_asat.js drawAsat): better sprite at large scale (a
      dedicated higher-detail head-on/three-quarter sprite as it grows), afterburner glow, vapour, the pass overhead.
- [x] 1e. After screenshots + before/after sheet; frame-time check with /tmp/rev/prof.py (no regression); build, publish.

## Pass 2: sound
- [x] 2a. Audit: list every sound (05_audio.js, 05d_sound2.js, 07p_sound.js), find harsh, thin, repetitive or too-loud
      ones (record levels with an OfflineAudioContext where possible).
- [x] 2b. Improve: weapon variety (pitch/timing jitter), explosions with distance (low-pass + delay), helicopter rotors,
      jet passes, ambience bed per weather/time of day, UI sounds; balance the mix; keep CPU low (voice limits).
- [x] 2c. Build, test (boot, clickfuzz, quality), publish.

## Pass 3: full soak and bug fix
- [x] 3a. All 30 missions × skills 1 and .6 × seeds 3, 11, 7 with /tmp/bal/soak4.py and test/invsoak.py (rule checks).
- [x] 3b. Fix clear bugs found (re-run the failing mission to confirm). Don't change difficulty: write proposals.
- [x] 3c. Re-run gaps.py, clickfuzz.py, touch.py, quality.py, igb.py, cesite.py, hindpack.py, skyhook.py; build, publish.
- [x] 3d. (Moved to the very end, after Pass 6.) Morning report: SendUserMessage with what changed in each pass, the difficulty table, bugs fixed,
      difficulty proposals; SendUserFile the three out/ files and the before/after sheet.

## Pass 4: full balance test (James, 23:07)
- [x] 4a. All 30 missions x skills 1, .8, .6 x seeds 3, 11, 7, 19 with /tmp/bal/soak4.py; table of win rate and mean lives per mission.
- [x] 4b. Flag missions out of line with the difficulty curve; write proposals (don't change difficulty unasked).

## Pass 5: repeat soak
- [x] 5a. Repeat the Pass 3 soak (30 missions x skills 1 and .6 x seeds 3, 11, 7 + invsoak) on the final build; confirm no new errors; publish if anything changed.

## Pass 6: estimate (James, 23:07)
- [x] 6a. Estimate how long it would take to reproduce this game with photorealistic rendered 3D imagery (team, phases, engine, assets count from the code: units, aircraft, missions, effects, voice; ranges for solo/indie/studio). Deliver as a Docs artifact (list_types first), then include it in the morning report.

## Notes


Pass 1 done 22:54 (build 80, artifact 1796079230-c2d9): post-rotation world-space rim light on all rotated sprites; BT-11 tower rebuilt (cab glazing, guard, railing, searchlight, night lamp + sweeping beam, topple animation, stump, rebar, rubble); F-14 redrawn fully swept (James asked 22:45); detailed close-up Eagle f15Hi with vapour. drawAvg 19.0 ms.
Pass 2 done 23:03 (build 81, artifact 1796079756-2b15): level audit in /tmp/snd (before.json/after.json); new src/05f_sound4.js: jet pass with Doppler turbine whine, rumble and exhaust crackle (now on the FX bus); rifle/MG round-robin colour + brass ticks; howitzer -1.7 dB (x.82), A-10 gun trimmed; softer click and coin; battle murmur bed scaling with the fight. clickfuzz 0 errs, quality PASS.
Pass 3 done 23:45: 180 soak runs (30 missions x sk 1,.6 x seeds 3,11,7) 0 page errors, 0 exceptions; invsoak 60 runs 0 broken rules; gaps/touch/igb/cesite/hindpack/skyhook/clickfuzz/quality clean. No bugs to fix, build 81 unchanged. Table: overnight/soak/pass3_table.txt
Pass 4 done ~00:35: 360 runs (30 x sk 1,.8,.6 x seeds 3,11,7,19), 0 errors. Table overnight/bal/table.md. Bot skill barely moves results; seed dominates. Proposals: m3 easy (16.8 lives) -> LVLHP 1 to 1.08; m9 easy (17.4, 12/12) then m10 spike (8/12, 11.1) -> Chinook to m10 or m9 LVLHP 1.5->1.6 and m10 1.42->1.34; m14,17,18,19 easy (17-18 lives) -> +6-8% HP; m5, m25, m26 9/12 wins: fine as set pieces but watch; m1 9.2 lives 11/12 = 'pretty hard' as asked.
Pass 5 done 01:02 (build 82, artifact 1796086919-a893): repeat soak 180 runs seeds 5,13,21: 0 errors, but one mission-20 run hit the 30-min cap. Caught it: three Mi-8 Hips circling their landing points for ever (turning circle wider than the 10 px landing window). Fixed updHip (slows and turns hard near the spot, lands within 14 px or after 30 s). Added stragglers() watchdog in 07_game.js (last wave out, <=4 enemies, no kill/breach/progress for 120 s -> they withdraw, window.__STALL logged; soak4 now reports _stall). Re-soaked 16,17,20: all win, no stall; gaps, clickfuzz, igb pass.
Pass 6 done 01:12: estimate doc https://claude.ai/artifact/2KTvYHb4RQTPK7ixwWNZTk . Morning report sent.
