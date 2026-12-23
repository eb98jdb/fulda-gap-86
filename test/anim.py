"""How things move (08f_anim.js, 02yc_poses.js, 02zc_eagle.js): men take up the pose that fits what they are doing, the
dead fall and wrecks burn, guns run back, launchers rise and aircraft lean, the anti-satellite Eagle climbs nose up, buildings
fall into their rubble. All of it is drawing: it is chosen from what the battle already holds and never throws the dice.

    python3 test/anim.py            (build first: ./build.sh)
"""
from scenlib import run
from detail import dice
import json

SCEN = {}
SCEN['men take up the pose that fits what they are doing'] = r"""() => { const F = []; S.setup(3); G.enemies = []; animReset(); const u = { ang: 0, alive: true, hp: 1 }; let x = 500; G.t = 50; const step = (v, n, each) => { const got = new Set(); for (let i = 0; i < n; i++) { G.t += 1 / 30; x += v / 30; const M = animUnit(u, x, 500, SPR.sol); animSee(); if (each) each(M, i); got.add(manFrame(M)); } return got; };
  step(30, 20); let g = step(30, 60); for (let k = 0; k < 6; k++) if (!g.has(POSE.walk + k)) F.push('walking misses step ' + k); if ([...g].some(k => k >= 6)) F.push('another pose while walking: ' + [...g]);
  step(78, 20); g = step(78, 60); for (let k = 0; k < 6; k++) if (!g.has(POSE.run + k)) F.push('running misses step ' + k); if ([...g].some(k => k < 6 || k > 11)) F.push('another pose while running: ' + [...g]);
  step(0, 30); g = step(0, 8, (M, i) => { if (i === 0) { FX.muzzle(x + 5, 500, 0, .3); ANIM.t = -1; animSee(); } }); if (!g.has(POSE.fire) && !g.has(POSE.kfire)) F.push('he fires without showing it: ' + [...g]);
  step(0, 10); g = step(0, 200, (M, i) => { if (i < 90 && i % 15 === 0) FX.muzzle(x + 5, 500, 0, .3); }); if (!g.has(POSE.load) || !g.has(POSE.load2)) F.push('he never changes magazines: ' + [...g]);
  FX.muzzle(x + 5, 500, Math.PI, .3); ANIM.t = -1; const n0 = ANIM.U.get(u).shot; animSee(); if (ANIM.U.get(u).shot !== n0) F.push('a flash pointing the other way counts as his'); return F; }"""

SCEN['the dead fall, wrecks burn and nobody falls for getting through'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; G.enemies = []; G.wrecks = []; G.towers = []; const P = PATHS[0], a = spawnEnemy('inf', 0, 300, 0, P), b = spawnEnemy('inf', 0, 330, 0, P), t = spawnEnemy('t72', 0, 500, 0, P); renderWorld(); S.tick(.1); renderWorld();
  a.hp = 1; hurt(a, 50, 'SA'); b.alive = false; t.hp = 1; t.lastDmg = 0; hurt(t, 40, 'AP'); G.t += .01; renderWorld(); if (ANIM.down.length !== 1) F.push(ANIM.down.length + ' men fell, not 1'); const w = G.wrecks[0], W = w && ANIM.W.get(w); if (!W || !W.live || W.live.S !== SPR.t72) F.push('the wreck does not know what it was');
  const px = k => { const v = mkCanvas(80, 80), c = v.getContext('2d'); c.translate(40 - w.x / 2, 40 - w.y / 2); w.t = k; W.live = null; drawWreckFire(c, w); return c.getImageData(0, 0, 80, 80).data.filter((q, i) => i % 4 === 3 && q > 0).length; }; if (px(3) < 25) F.push('no flames on a fresh wreck'); if (px(14)) F.push('still burning after 14 s');
  G.t += 30; animSee(); if (ANIM.down.length || ANIM.crew.length) F.push('bodies and crews never leave'); const g = G; for (let i = 0; i < 500; i++) animShot(1, 1, 0); if (ANIM.shots.length > 183) F.push('flashes pile up when nothing is drawn: ' + ANIM.shots.length);
  for (const [ty, br, k] of [['th', 'A', 'abrams'], ['arty', null, 'm109'], ['aa', 'B', 'gepard']]) if (towerWreck({ type: ty, branch: br }) !== SPR.veh[k].wreck) F.push(k + ' does not leave its own wreck'); if (towerWreck({ type: 'trench', branch: 'A' }) !== SPR.campW) F.push('a trench leaves a vehicle'); return F; }"""

SCEN['guns run back, launchers rise, aircraft lean'] = r"""() => { const F = [], V = SPR.veh, reach = (s, p) => { const B = vxBaked(s, p); let m = 0; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx; i++) if (B.Hm[j * B.nx + i] >= 0) m = Math.max(m, i); return m; };
  for (const [k, s] of [['t72', SPR.t72.tur], ['t80', SPR.t80.tur], ['bmp', SPR.bmp.tur], ['abrams', V.abrams.tur], ['m109', V.m109.tur], ['m110', V.m110.tur]]) { if (!s.gun) { F.push(k + ' has no recoil'); continue; } const [a, b, c] = [0, 1, 2].map(p => reach(s, p)); if (!(a > b && b > c)) F.push(`${k}: the gun reaches ${a}, ${b}, ${c}`); } if (!V.mlrs.tur.tip) F.push('the MLRS box does not rise');
  const span = (s, p) => { const B = vxBaked(s, p); let a = 1e9, b = 0; for (let j = 0; j < B.ny; j++) for (let i = 0; i < B.nx; i++) if (B.Hm[j * B.nx + i] >= 0) { a = Math.min(a, j); b = Math.max(b, j); } return b - a; }; for (const k of ['f15', 'a10', 'c130']) { const [l, r, o] = [span(SPR[k], 2), span(SPR[k], 4), span(SPR[k], 0)]; if (!(l < o && r < o && l > o * .8)) F.push(`${k}: ${o} wide level, ${r} and ${l} banked`); }
  G.t = 10; animReset(); const a = { ang: 0 }; let f = 0; for (let i = 0; i < 40; i++) { G.t += 1 / 30; a.ang += .9 / 30; f = animBank(a, 500, 500, a.ang, SPR.f15); } if (f !== 2) F.push('a hard right turn shows frame ' + f); for (let i = 0; i < 60; i++) { G.t += 1 / 30; f = animBank(a, 500, 500, a.ang, SPR.f15); } if (f) F.push('it never levels out'); return F; }"""

SCEN['the anti-satellite Eagle climbs nose up'] = r"""() => { const F = [], ext = (armed, st) => { const v = eaglePic(armed, st, 0), d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; let a = 1e9, b = 0, n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % v.width; a = Math.min(a, x); b = Math.max(b, x); n++; } return { l: b - a, n }; };
  const L = [0, 4, 8, EAGLE.steps - 1].map(st => ext(true, st).l); for (let i = 1; i < L.length; i++) if (!(L[i] < L[i - 1])) F.push('it does not foreshorten: ' + L); if (ext(true, EAGLE.steps - 1).n <= ext(false, EAGLE.steps - 1).n) F.push('the missile under it cannot be seen'); return F; }"""

SCEN['a civilian keeps their own clothes'] = r"""() => { S.setup(3); CIV.D.length = 0; const L = G.lives; CIV.kill({ pal: 2 }, 300, 300); const d = CIV.D[0]; G.lives = L; CIV.D.length = 0; return d && d.pal === 2 ? [] : ['the dead change clothes']; }"""

# James, 23 Dec: the two men laying a new position's sandbags ran a whole lap round it in a second. They kneel where they are now.
SCEN['a new position: two men dig, kneel to lay the bags and walk to their posts'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; UNL = unlockedAt(LAST); G.enemies = []; animReset(); const dr = drawRot, mr = Math.random, v = mkCanvas(300, 300), c = v.getContext('2d'); let men = [], n = 0;
  try { drawRot = (c, set, x, y, ang, fr) => { if (set === SPR.sol) men.push([x * 2, y * 2, fr]); return dr(c, set, x, y, ang, fr); };
    for (const [type, branch, hull] of [['th', null, .7], ['th', 'A', 3], ['arty', null, 0], ['arty', 'B', -2], ['aa', null, 1.57], ['aa', 'A', 1], ['aa', 'B', -1], ['ce', null, 2.4], ['trench', null, 0], ['trench', 'A', 1], ['trench', 'B', -1.57]]) {
      const t = { id: 5, type, level: branch ? 4 : 1, branch, x: 300, y: 300, cd: 0, ang: hull, hullAng: hull, supT: 0, soldiers: [], radar: 0, built: 0, st: towerStats(type, branch ? 4 : 1, branch) }, who = type + (branch || ''), pit = type === 'trench' || vehKey(t) === 'stinger'; let last = null, knelt = 0;
      for (let i = 0; i <= 120; i++) { t.built = i / 30; G.t += 1 / 30; ANIM.dt = 1 / 30; men = []; Math.random = () => { n++; return mr(); }; try { drawTower(c, t); } finally { Math.random = mr; }
        const want = pit && t.built >= 2.4 ? 0 : 2; if (men.length !== want) { F.push(`${who}: ${men.length} men at ${t.built.toFixed(2)} s, want ${want}`); break; }
        if (last && men.length === last.length) men.forEach((m, k) => { const sp = Math.hypot(m[0] - last[k][0], m[1] - last[k][1]) * 30; if (sp > 100) F.push(`${who}: man ${k} moves at ${sp.toFixed(0)} at ${t.built.toFixed(2)} s`); if (t.built > .7 && t.built < 1.45 && sp > 1) F.push(`${who}: man ${k} wanders while he lays the bags`); });
        if (t.built > .7 && t.built < 1.45) { if (men.every(m => m[2] === POSE.kneel || m[2] === POSE.crouch)) knelt++; if ((men[0][0] - 300) * (men[1][0] - 300) + (men[0][1] - 300) * (men[1][1] - 300) >= 0) F.push(who + ': both men on the same side'); } last = men; }
      if (knelt < 15) F.push(`${who}: they knelt for ${knelt} pictures`); }
  } finally { drawRot = dr; Math.random = mr; } if (n) F.push(n + ' dice thrown'); return [...new Set(F)].slice(0, 8); }"""

SCEN['a building falls into its rubble, and silk settles on the ground'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; animReset(); const L = BLD.list().filter(b => b.st === 'ok'), b = L[0], old = L[1]; old.st = 'rubble'; renderWorld(); if (ANIM.bld.get(old) && ANIM.bld.get(old).img) F.push('one that was rubble already falls again');
  const shot = t => { G.t = t; const v = mkCanvas(200, 200), c = v.getContext('2d'); c.translate(100 - b.x / 2, 100 - b.y / 2); drawCollapse(c, b, M.img, M.x, M.y); return c.getImageData(0, 0, 200, 200).data.filter((q, i) => i % 4 === 3 && q > 200).length; }, M = ANIM.bld.get(b); if (!M || !M.img) return ['a standing building is not remembered'];
  const t0 = G.t; b.st = 'rubble'; const a = shot(t0 + .02); M.fell = t0; const n = [.05, .6, 1.4].map(d => shot(t0 + d)); if (!(a > 200 && n[0] > n[1] && n[1] > n[2])) F.push('it does not come down: ' + [a, ...n]); shot(t0 + 3); if (M.img) F.push('its old picture is never let go');
  for (const v of [0, 1]) for (const D of [1, 2, 4]) { const p = silkPic(v, 0, D); if (p.width !== 26 * D || !p.fine) F.push('silk is the wrong size at ' + D); } return F; }"""

SCEN['the drawing files use no dice'] = '() => ' + json.dumps(dice(['02yc_poses.js', '02zc_eagle.js', '08f_anim.js']))

if __name__ == '__main__': run('anim', SCEN)
