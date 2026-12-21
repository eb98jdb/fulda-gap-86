"""Graphics helpers (06i_gfx.js): drawing must never use the battle's random numbers, every puff size must exist in
every shade, every kind of map must paint, and headlights must only show vehicles the player can already see.

    python3 test/gfx.py            (build first: ./build.sh)
"""
from scenlib import run

SCEN = {}

SCEN['drawing leaves the dice alone'] = r"""() => { const F = [];
  S.setup(4, 'night'); S.tick(20); WXV.night = 1;
  let n = 0; const mr = Math.random; Math.random = () => { n++; return mr(); };
  try { buildBlobs(); buildLights(); buildTerrain(); drawNightLamps(); rotFrame(SPR.t72.hull, 0, 3); FX.draw(pc, 0); FX.crater(400, 400, 9); } finally { Math.random = mr; }
  if (n) F.push(n + ' Math.random calls while drawing');
  const src = [puffShapes, puffSheet, drawPuff, polishGround, paintTrees, paintTree, headCone, drawNightLamps].map(String).join('');
  if (/Math\.random|fxRand|\brand\(|\brandi\(|\bpick\(/.test(src)) F.push('a helper uses the game random numbers');
  return F; }"""

SCEN['every puff is there'] = r"""() => { const F = [], all = new Set(['#ffffff']); for (const k in RAMP) RAMP[k].forEach(c => all.add(c));
  for (const h of all) { const B = BLOB[h]; if (!B) { F.push('no sheet for ' + h); continue; } const x = B.cv.getContext('2d');
    for (let v = 0; v < GFX.VAR; v++) for (const r of [1, 5, 16]) if (!x.getImageData(v * B.M + r, B.oy[r] + r, 1, 1).data[3]) F.push(h + ' empty at radius ' + r + ' shape ' + v); }
  return F.slice(0, 5); }"""

SCEN['headlights keep to vehicles in sight'] = r"""() => { const F = []; S.setup(11, 'night'); WXV.night = 1; G.thermT = 0; G.satT = 0; QUAL.lv = 0; ZOOM = zMin(); camClamp();
  const e = spawnEnemy('t72', 0, 300), one = ctx.drawImage; let n = 0; G.enemies = [e]; CIV.L = []; G.jeeps = [];
  const count = () => { n = 0; ctx.drawImage = function (img) { if (img === headCone()) n++; return one.apply(this, arguments); }; try { drawNightLamps(); } finally { delete ctx.drawImage; } return n; };
  e.vis = false; if (count() !== 0) F.push('a hidden tank shows its lamps'); e.vis = true; if (count() !== 1) F.push('a tank in sight has no lamps');
  WXV.night = 0; const g = todGrade; G.wx = 'clear'; if (g().dark < .12 && count() !== 0) F.push('lamps by day');
  return F; }"""

SCEN['every kind of map paints'] = r"""() => { const F = []; for (const i of [0, 3, 6, 11, 21, 28]) {   /* border, autumn, heath, winter, thaw, coast */
   loadLevel(i, 3); let gaps = 0; const d = TERRAIN.pm.d; for (let k = 0; k < d.length; k++) if ((d[k] >>> 24) < 200) gaps++; if (gaps) F.push('mission ' + (i + 1) + ': ' + gaps + ' unpainted pixels'); } return F; }"""

if __name__ == '__main__': run('gfx', SCEN)
