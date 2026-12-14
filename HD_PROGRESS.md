# HD branch (hd-blender): progress notes

James asked (13 Dec, 23:57): a branch of the game with everything rendered in detailed Blender art (terrain,
trees, units, towers, rivers), drawn at full screen resolution with deeper zoom. Missions 1-3 first, finished to
a high standard; the rest only after James has judged them. Work runs unattended; an hourly check-in resumes it.

## James's decisions
- 14 Dec 00:13: yes, redo explosions, smoke, tracers and weather smoothly too (after maps and units).
- 14 Dec 00:13: yes, load each map only when its mission starts, not packed into the single file.

## Plan
1. [x] Direct render mode behind a flag (HD): world drawn straight to the screen canvas with camera and zoom,
       not into the 832x468 pixel buffer; zoom to 6x; pixel art still works; HD images drawn at native density.
       Buffer users to handle: drawWorldBuf (09_ui), upscaler GL path, paper (09c_paper reads pbuf), FX.decal.
2. [x] Terrain: export each map's data (ground, roads, rivers, trees, towns, slots) from the game; Blender scene per
       map; render at high resolution; draw it instead of TERRAIN.canvas in HD mode.
3. [x] Units and towers in missions 1-3 at high resolution (32 headings), incl. infantry and aircraft.
4. [x] HD test build, screenshots of missions 1-3 at several zooms, tests pass, playable page, PR, report to James.

## Log
- 13 Dec 23:59: branch made from balance-no-easy-missions plus tools/blender and preview from the art branch.
- 14 Dec 00:25: step 1 done. src/00_hd.js (HD flag, ?classic turns it off; zoom to 5x), drawRot/drawRotSh/drawImgC draw
  HD images (hk = image px per buffer px) smoothly; renderWorld draws TERRAIN.hd when a mission has one; drawWorldBuf
  draws the world straight to the screen (thermal sight falls back to the buffer); paper refills the buffer. Fast gate 7/7.
- 14 Dec 00:15: step 2 under way: export_map.py (game -> ground, heights, distance fields, objects, fields),
  terrain_prep.py (albedo, bump, water at 6 px per buffer px), terrain.py (Blender scene). Quarter-size test of m3 rendered.
- 14 Dec 00:40: asset loader in src/00_hd.js (hd/units.js at start-up, hd/m<N>.js when the mission starts; pixel art until each
  arrives), tools/blender/pack_hd.py, build.sh copies hd/. HD missions 1-3 keep the layout the maps were rendered from
  (seed 3) when started from the mission menu; tests that pick their own seed are unchanged (golden replays match).
  Full-size map and unit renders running.
- 14 Dec 01:35: units rendered at 12x and packed (hd/units.js, 3.8 MB: BMP-2, BRDM-2, BTR-70, ACE, M109, ITV, A-10,
  soldiers both sides, trenches 1-3, emplacement, slot, mine); maps m1 and m2 rendered and packed (~1.5 MB each).
  Bug found and fixed: the HD M109 pivot moved where shells leave the gun (golden replay m4 changed). Gameplay keeps
  the original offset (tox0); test/hdart.py checks classic and HD fire from the same muzzle (in the fast gate).
- 14 Dec 01:27: smooth effects in HD direct mode (HDS flag): smoke/fire puffs are soft shaded discs at any size, lights
  and flashes are gradients, tracers/splinters/lightning are antialiased lines, pressure rings are dashed ellipses,
  rain is fine streaks with ring splashes, snow is round flakes, cloud and fog drift smoothly. Pixel buffer, decals,
  thermal view and classic mode unchanged. Still pixel art in missions 1-3: civilians and farm animals, moving cars,
  OP Alpha and the IGB guard towers, wire/dragon's teeth obstacles, wrecks of the towers.
- 14 Dec 01:55: the remaining pixel art of missions 1-3 is now Blender or smooth: civilians (4 coats, walking) and their
  6 cars and 2 tractors (plus wrecks), farm animals and deer/boar (9 kinds, walking), poultry and birds as smooth
  shapes, the Soviet train (DR V 60 diesel, boxcars, flatcars carrying the HD armour), dragon's teeth, concertina wire
  as smooth coils, and side-on Blender towers (tools/blender/towers.py): the BT-9 guard towers (standing, toppling,
  stump) and OP Alpha's lattice tower, compound and stump. The guard, searchlight, flags, fire and damage are still
  drawn over them. hd/units.js is 6.4 MB.
- 14 Dec 02:25: added Blender Spetsnaz, C-130 and UH-60 (seen over mission 1). An audit that plays all of missions
  1-3 with the draw calls instrumented finds no sprite left without HD art. Fast gate 8/8. Missions 4+ run in HD
  mode with HD units over their pixel ground until their maps are done. PR opened; playable page updated.
