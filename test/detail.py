"""Detail when zoomed in (08b_detail.js): the four levels come and go at the right zooms and step down on a slow device,
drawing never touches the battle's random numbers, marks on the ground and burnt trees show at every level, the store
of pictures stays under its cap and is made again after a graphics reset, every block model draws at every heading, and the finer positions, buildings and field
works (08d_places.js) cover the same ground in the same colours as the ordinary pictures.

    python3 test/detail.py            (build first: ./build.sh)
"""
import sys
from scenlib import run

SCEN = {}
VIEW = "const at = (z, x, y) => { setZoom(z); camCentre(x, y); HD.flush(); }, px = (x, y) => { const V = HD.cur; return V ? [...V.cx.getImageData((x / 2 - V.x0) * V.D, (y / 2 - V.y0) * V.D, 1, 1).data] : [...pc.getImageData(x / 2, y / 2, 1, 1).data]; }, mean = (x, y, r) => { let s = 0, n = 0; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) { const p = px(x + i, y + j); s += p[0] + p[1] + p[2]; n++; } return s / n / 3; };"

SCEN['levels follow the zoom'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; const seen = z => { setZoom(z); renderWorld(); return HD.D; };
  for (const [z, D] of [[1, 1], [1.2, 1], [1.3, 2], [1.2, 2], [1.1, 1], [2, 2], [2.5, 4], [2.3, 4], [2.1, 2], [4, 4], [4.8, 4], [5, 8], [4.6, 8], [4.4, 4], [8, 8], [1, 1]]) { const d = seen(z); if (d !== D) F.push(`zoom ${z}: level ${d}, not ${D}`); }
  setZoom(99); if (ZOOM !== 8) F.push('closest zoom is ' + ZOOM + ', not 8'); setZoom(0); if (ZOOM !== zMin()) F.push('widest zoom is wrong');
  for (const [lv, z, D] of [[1, 4, 2], [2, 4, 2], [3, 1.6, 1], [3, 4, 2]]) { QUAL.lv = lv; seen(1); const d = seen(z); if (d !== D) F.push(`quality ${lv} at zoom ${z}: level ${d}, not ${D}`); }
  QUAL.lv = 0; HD.on = false; if (seen(4) !== 1) F.push('off is not off'); HD.on = true; seen(4);
  CAM.x = 300.6; if (camX() !== 300.5) F.push('camera steps at level 4: ' + camX()); seen(1); if (camX() % 2) F.push('camera steps at level 1: ' + camX());
  return F; }"""

# James, 29 Dec: "Could the zoom be improved to you see individual pilots helmet / An individual rifle?"
SCEN['the closest level is made of finer blocks'] = r"""() => { const F = [], M = Math.random; QUAL.lv = 0; const size = VX_RES;
  for (const [n, s, ph] of [['rifleman', SPR.inf.hull, 0], ['T-72 turret', SPR.t72.tur, 0], ['T-72 firing', SPR.t72.tur, 1], ['Hind', SPR.hind.hull, 0], ['Huey', SPR.huey, 0], ['A-10', SPR.a10, 0]]) {
    let k = 0; Math.random = () => { k++; return .5; }; let a, b; try { a = vxBaked(s, ph); b = vxBakedFine(s, ph); } finally { Math.random = M; } if (k) F.push(n + ' used the game random numbers'); if (VX_RES !== size) { F.push('the block size was left changed'); break; }
    if (Math.abs(b.nx - a.nx * 2) > 2) F.push(n + ': not twice as fine'); const area = (q, r) => { let m = 0; for (let i = 0; i < q.Hm.length; i++) if (q.Hm[i] >= 0) m++; return m * r * r; }, A = area(a, .1), B = area(b, .05); if (Math.abs(B / A - 1) > .16) F.push(`${n}: covers ${(B / A).toFixed(2)} times the ground it does in the ordinary model`);
    if (vxBakedFine(s, ph) !== b) F.push(n + ' is made again each time'); }
  /* what the zoom is for: a dark visor beside a pale helmet in the cockpit, and a barrel, a wooden stock and a brown magazine on the rifle */
  const has = (s, f) => { const b = vxBakedFine(s, 0); let n = 0; for (let i = 0; i < b.Cm.length; i++) if (b.Hm[i] >= 0) { const c = b.Cm[i]; if (f(c & 255, c >> 8 & 255, c >> 16 & 255)) n++; } return n; };
  if (has(SPR.a10, (r, g, b) => r > 150 && g < 90 && b < 80) < 2) F.push('no stripe on the pilot\'s helmet'); if (has(SPR.inf.hull, (r, g, b) => r > 85 && r < 150 && g < r * .72 && b < g) < 6) F.push('no magazine on the rifle');
  /* wrecks, bombers and ships too: kept without their empty margins, and made in small steps that give the very same model */
  const fin = (s, late) => { const q = Object.create(s); q.bf = null; if (late) { const g = vxFining(q, 0); let r = g.next(); while (!r.done) r = g.next(); return r.value; } VX_RES = .05; let V; try { V = s.make(0); } finally { VX_RES = .1; } const g = vxBaking(Object.assign(Object.create(s), { bk: [], soft: s.soft * 2 }), 0, V); let r; do { VX_RES = .05; try { r = g.next(); } finally { VX_RES = .1; } } while (!r.done); return r.value; };
  for (const n of ['t72.wreck', 't72.hull', 'b52', 'dd', 'hind.hull']) { const s = n.split('.').reduce((a, b) => a[b], SPR), a = fin(s, true), b = fin(s, false); if (hdLev(s, 8) !== 8) F.push(n + ' is not made at the closest level'); if (a.r !== .05) F.push(n + ' is made of coarse blocks'); if (a.Hm.length !== b.Hm.length || a.Hm.some((h, i) => h !== b.Hm[i]) || a.Cm.some((c, i) => c !== b.Cm[i])) F.push(n + ' differs when it is made in steps'); }
  const g = blockGen(SPR.dd, 0, 3, 8); let r = g.next(); while (!r.done) r = g.next(); const [cv] = r.value.v, full = SPR.dd.S * 8; if (cv.width * cv.height > full * full * .6 || !cv.at || Math.abs(cv.at[2] * 8 - cv.width) > .01) F.push('the empty margins of a ship are kept');
  return F; }"""

SCEN['every map draws at the closest zoom'] = r"""() => { const F = []; QUAL.lv = 0;   /* 29 Dec: boats, piers and lighthouses had no picture for the closest level, and the drawing stopped */
  for (let l = 0; l < LEVELS.length; l++) { loadLevel(l, 11); if (l % 6 && !HD.over.some(o => o.hd)) continue; S.setup(l + 1); FOW.on = false; const P = HD.over.filter(o => o.hd).slice(0, 4).map(o => [o.x * 2 + 10, o.y * 2 + 10]).concat([[WW / 2, WH / 2]]);
    for (const [x, y] of P) try { setZoom(zMax()); camCentre(x, y); HD.flush(); } catch (e) { F.push(`mission ${l + 1} at ${x | 0}, ${y | 0}: ${e.message}`); break; } }
  return F; }"""

SCEN['the next level is made before the zoom gets there'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; QUAL.work = 5; SCREEN = 'play'; HD.on = true; for (let i = 0; i < 6; i++) spawnEnemy(['t72', 'bmp', 'shilka'][i % 3], 0, 300 + i * 40); const e = G.enemies[2], see = z => { setZoom(z); camCentre(e.x, e.y); renderWorld(true); };
  const need = () => { const n = new Set(); for (const Q of [HD.jobs[0], HD.jobs[1]]) for (const j of Q) if (j.gen && !j.v && j.used === HD.frame) n.add(j); return n.size; };
  see(1); if (HD.D !== 1) return ['does not start at level 1']; for (let i = 0; i < 400; i++) { see(1.1); if (i % 6 === 0) HD.work(20); }
  let n = 0; do see(1.6); while (HD.D < 2 && ++n < 200); if (n > 3) F.push(`everything was made ahead, but level 2 still waited ${n} frames`); if (need()) F.push(`${need()} pictures on screen were not ready at level 2`);
  /* nothing ready: the finer level waits, one step at a time, but not for long */
  see(1); HD.forget(); const w0 = HD.work; HD.work = () => { }; const t = performance.now(); see(3); if (HD.D !== 1) F.push('level ' + HD.D + ' came in with nothing ready'); let up = 0; while (HD.D < 2 && performance.now() - t < 3000) see(3); up = performance.now() - t; HD.work = w0; if (HD.D !== 2) F.push('from level 1 the next is ' + HD.D); if (up > HD.HOLD * 1000 + 400) F.push(`held back for ${up | 0} ms`);
  QUAL.lv = 1; see(1); if (HD.next()) F.push('a struggling device makes pictures ahead'); see(1.6); if (HD.D !== 2) F.push('a struggling device is made to wait'); QUAL.lv = 0;
  /* looking ahead throws no dice, and leaves the drawing context as it was */
  see(1); const r0 = Math.random, dice = live => { let k = 0; HD.frame = 5; Math.random = () => { k++; return .5; }; try { renderWorld(live); } finally { Math.random = r0; } return k; }, a = dice(false), b = dice(true); if (a !== b) F.push(`${b} random numbers when looking ahead, ${a} when not`);
  if (Object.hasOwn(pc, 'drawImage') || HD.warm) F.push('the drawing context is left changed'); return F; }"""

SCEN['drawing leaves the dice alone'] = r"""() => { const F = []; S.setup(4); QUAL.lv = 0; WXV.cloud = 1; S.tick(5); spawnEnemy('t72', 0, 300); spawnEnemy('hind', 0, 340);
  const e = G.enemies[G.enemies.length - 1]; FX.explode(e.x, e.y, 1); FX.update(1 / 30); const r0 = Math.random;
  for (const z of [1.6, 3]) { setZoom(z); camCentre(e.x, e.y); const n = {}; for (const on of [false, true]) { HD.on = on; renderWorld(); let k = 0; Math.random = () => { k++; return .5; }; try { renderWorld(); HD.work(1e9); renderWorld(); } finally { Math.random = r0; } n[on] = k; }
    if (n[true] !== n[false]) F.push(`zoom ${z}: ${n[true]} random numbers with detail, ${n[false]} without`); }
  HD.on = true; const src = [tileGen, fieldLook, fieldKind, meadow, railLook, igbLook, hedgeRow, groundThings, nkPaint, nkCloud, nkPuff, nkVapour, vxMan, vxBody, spriteGen, puffGen, blockGen, vxFrame, vxBaked, vxBurn, hdTree, hdCrater, hdScorch, hdTrack, hdRot, hdPuff, hdLine, hdUp, Rel, placePic, hdPic, emplFine, trenchFine, pitFine, slotFine, mineFine, coil, bldFine, roofFine, flatFine, roundFine, frontFine, rubbleFine, teethFine, holeFine, logFine, wireFine, apmFine, dzFine, hideFine, breachFine, bridgeFine, opaFine, guardFine, guardDownFine, shellsFine, spillFine, flagFine, overFine, harbourFine, lightFine, vxBig, vxAist, vxCar, vxCivilian, vxGunner].map(String).join('');
  if (/Math\.random|fxRand|\brand\(|\brandi\(|\bpick\(/.test(src)) F.push('a detail helper uses the game random numbers'); return F; }"""

SCEN['nuclear cloud'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; FOW.on = false; const n = { x: 1000, y: 560, t: 0, shock: 0, R2: 200, swept: new Set() }, r0 = Math.random; G.nukes = [n];
  const show = (t, z) => { n.t = t; setZoom(z); camCentre(1000, 480); NK.pics = new WeakMap(); let k = 0; Math.random = () => { k++; return .5; }; const c = mkCanvas(PW, PH).getContext('2d'); try { drawNukes(c); } finally { Math.random = r0; } if (k) F.push(`the cloud used ${k} random numbers at ${t} s`); return c; };
  const solid = c => { const d = c.getImageData(0, 0, PW, PH).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] === 255) k++; return k; };
  for (const [t, lo, hi] of [[1, 1800, 9000], [4, 4000, 16000], [9, 4000, 16000], [27.9, 0, 200]]) { const k = solid(show(t, 1)); if (k < lo || k > hi) F.push(`at ${t} s the cloud covers ${k} pixels, not ${lo} to ${hi}`); }
  n.t = 29; if (solid(show(29, 1))) F.push('the cloud is still there after 28 s');
  n.s = .45; const a = solid(show(3, 1)); n.s = 1.5; const b = solid(show(3, 1)); if (!(a > 300 && b > a * 5)) F.push(`demolition charge ${a} pixels, Tsar Bomba ${b}`); delete n.s;
  n.t = 5; setZoom(3); camCentre(1000, 480); NK.pics = new WeakMap(); renderWorld(); const p = NK.pics.get(n).now; if (!p || p.D !== 4) F.push('no fine picture close up'); n.t = 5.02; renderWorld(); if (NK.pics.get(n).now !== p || NK.pics.get(n).job) F.push('painted again before a twelfth of a second was up');
  n.t = 5.2; for (let i = 0; i < 40; i++) renderWorld(); if (NK.pics.get(n).now.t !== 5.2) F.push('the next picture never arrived');
  G.nukes = null; G.flash = 1.4; for (let i = 0; i < 15; i++) updNukes(1 / 30); if (G.flash > .001) F.push('still white after half a second'); return F; }"""

SCEN['the ground close up matches the map'] = r"""() => { const F = []; QUAL.lv = 0; const full = g => { let r = g.next(); while (!r.done) r = g.next(); return r.value.v; };
  for (const l of [0, 1, 4, 6, 12, 20, 24]) { loadLevel(l, 11); const cv = TERRAIN.canvas.getContext('2d');
    for (const [D, tx, ty] of [[2, 3, 2], [2, 9, 4], [4, 11, 1], [4, 14, 9], [4, Math.floor(PW / 32) - 1, 5]]) { const T = TILE[D], t = full(tileGen(tx, ty, D)), a = t.getContext('2d').getImageData(0, 0, T * D, T * D).data, w = Math.min(T, PW - tx * T), b = cv.getImageData(tx * T, ty * T, w, T).data;
      const mean = (d, W, H, S) => { const m = [0, 0, 0]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) m[c] += d[(y * S + x) * 4 + c]; return m.map(v => v / W / H); };
      const p = mean(a, w * D, T * D, T * D), q = mean(b, w, T, w), off = Math.max(...p.map((v, i) => Math.abs(v - q[i]))); if (off > 22) F.push(`map ${l + 1}, level ${D}, tile ${tx},${ty}: colour ${off.toFixed(0)} away from the map's`);
      let hole = 0; for (let y = 0; y < T * D; y++) for (let x = 0; x < w * D; x++) if (a[(y * T * D + x) * 4 + 3] < 255) hole++; if (hole) F.push(`map ${l + 1}, level ${D}, tile ${tx},${ty}: ${hole} pixels left out`); } }
  loadLevel(2, 11); if (TERRAIN.water.some(k => TERRAIN.roadD[k] < 10.5)) F.push('water glints on a bridge'); if (!HD.bales.length || !HD.poles.length || !HD.wires.length) F.push('no bales, poles or wires to draw'); return F.slice(0, 8); }"""

SCEN['marks and burnt trees show at every level'] = "() => { const F = []; S.setup(3); QUAL.lv = 0; G.towers = []; FOW.on = false; WXV.cloud = 0; " + VIEW + r"""
  let q = null; for (const t of TERRAIN.trees) if (t.r > 8 && t.x > 500 && t.x < WW - 500 && t.y > 300 && t.y < WH - 300 && !t.conifer) { q = t; break; }
  let g = null; for (let i = 0; i < 4000 && !g; i++) { const x = 400 + (i * 37) % (WW - 800), y = 250 + (i * 91) % (WH - 500), k = (y >> 1) * PW + (x >> 1); if (TERRAIN.roadD[k] > 40 && TERRAIN.riverD[k] > 40 && !TF.near(x, y, 40).length && !BLD.list().some(b => Math.hypot(b.x - x, b.y - y) < 90) && !SLOTS.some(s => Math.hypot(s[0] - x, s[1] - y) < 90)) g = { x, y }; }
  if (!q || !g) return ['no place to test']; const zs = [1, 1.6, 3], b0 = zs.map(z => { at(z, g.x, g.y); const a = mean(g.x, g.y, 6); at(z, q.x, q.y); return [a, mean(q.x, q.y, 6)]; });
  FX.crater(g.x, g.y, 9); q.burnt = true; TF.char(q);
  zs.forEach((z, i) => { at(z, g.x, g.y); const a = mean(g.x, g.y, 6); if (a > b0[i][0] * .7) F.push(`crater does not show at zoom ${z}: ${b0[i][0] | 0} to ${a | 0}`); at(z, q.x, q.y); const t = mean(q.x, q.y, 6); if (t > b0[i][1] * .8) F.push(`burnt tree does not show at zoom ${z}: ${b0[i][1] | 0} to ${t | 0}`); });
  TF.reset(); FX.clear(); at(3, g.x, g.y); if (Math.abs(mean(g.x, g.y, 6) - b0[2][0]) > 2) F.push('the crater outlives the mission'); at(3, q.x, q.y); if (Math.abs(mean(q.x, q.y, 6) - b0[2][1]) > 2) F.push('the burnt tree outlives the mission');
  return F; }"""

SCEN['a felled tree is drawn at every level, finer close up'] = "() => { const F = []; S.setup(3); QUAL.lv = 0; G.towers = []; FOW.on = false; WXV.cloud = 0; " + VIEW + r"""
  let f = null; for (const P of PATHS) for (let d = 150; d < P.len - 150 && !f; d += 30) { const q = pathAt(P, d); f = fellTarget(q.x, q.y); } if (!f) return ['no tree to fell'];
  const L = 40, x = 2 * Math.round(f.t.x / 2), y0 = 2 * Math.round(f.t.y / 2), o = { x, y: y0, fell: { x, y: y0, ex: x + L, ey: y0, ang: 0, R: f.t.r, pal: f.t.pal, bare: false } };
  for (const z of [1, 1.6, 3]) { at(z, x, y0); const D = HD.D, v = mkCanvas(80 * D, 40 * D), g = v.getContext('2d'); g.setTransform(D, 0, 0, D, (20 - x / 2) * D, (20 - y0 / 2) * D);
    const c0 = HD.c, d0 = HD.d; HD.c = D > 1 ? g : null; HD.d = D; try { drawFelled(g, o); } finally { HD.c = c0; HD.d = d0; }
    const d = g.getImageData(0, 0, 80 * D, 40 * D).data, cols = new Set(); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; cols.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); }
    if (n / D / D < 60) F.push(`only ${n / D / D | 0} pixels of tree at level ${D}`); if (D > 1) { let same = 0, all = 0; for (let y = 0; y < 40; y++) for (let i = 0; i < 80; i++) { const p = (y * D * 80 * D + i * D) * 4, q = p + 4; if (d[p + 3] > 200 && d[q + 3] > 200) { all++; same += d[p] === d[q] && d[p + 1] === d[q + 1]; } } if (same > all * .95) F.push('no finer than the map at level ' + D); } }
  return F; }"""

SCEN['the store is capped, and comes back after a reset'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; S.tick(1); const cap = HD.cap; HD.cap = () => 9e6;
  for (let x = 200; x < WW; x += 260) for (const y of [200, WH - 250]) { setZoom(4); camCentre(x, y); HD.flush(); } if (HD.bytes > 9e6 * 1.05) F.push('store holds ' + (HD.bytes / 1e6).toFixed(1) + ' MB, cap 9');
  let n = 0; for (const e of HD.store) n += e.n; if (n !== HD.bytes) F.push('the count is out: ' + n + ' against ' + HD.bytes); HD.cap = cap;
  CANVAS_GUARD.last = -1e9; CANVAS_GUARD.rebuild('test'); if (HD.bytes || HD.store.size || HD.cur) F.push('a graphics reset leaves old pictures'); HD.flush(); const V = HD.cur, d = V.cx.getImageData(0, 0, V.w * V.D, V.h * V.D).data; let blank = 0; for (let i = 0; i < d.length; i += 4000) if (d[i] + d[i + 1] + d[i + 2] < 6) blank++; if (blank > d.length / 4000 * .2) F.push('blank after a reset');
  const D = HD.D; HD.flush(); pressPhoto(); if (HD.D !== 1 || HD.on !== true) F.push('the press photo is not from the full-size picture'); renderWorld(); if (HD.D !== D) F.push('the level is lost after the press photo');
  return F; }"""

# the M198's barrel is 24 cm thick, a pixel and a half here, so it has a minimum of its own (James, 30 Dec: "Go with the new suggestion")
SCEN['block models draw at every heading'] = r"""() => { const F = [], sets = {}, V = SPR.veh; for (const k of ['t72', 'bmp', 'hind', 'brdm', 'at5', 'btr70', 'pt76', 't64', 't80', 'shilka', 'inf', 'svd', 'eng', 'vdv', 'spz', 'bmd', 'sa13', 'sa8', 'grad', 'r145', 'boss', 'bossCmd', 'bossSpot', 'aist', 'jeep', 'stilet', 't55ad', 'tos', 'tosE', 'mtu', 'mtuE']) for (const q of ['hull', 'tur', 'wreck', 'wreckTur']) if (SPR[k][q]) sets[k + ' ' + q] = SPR[k][q];
  for (const k of ['abrams', 'itv', 'm109', 'm163', 'm60', 'milan', 'stinger']) for (const q of ['hull', 'tur']) if (V[k][q]) sets[k + ' ' + q] = V[k][q]; sets.mtuBr = SPR.mtuBr; sets.mtuBrW = SPR.mtuBr.wreck; sets.sol = SPR.sol; sets.solGB = SPR.solGB;
  for (const k of ['bradley', 'gepard', 'm110', 'mlrs']) for (const q of ['hull', 'tur']) sets[k + ' ' + q] = V[k][q]; const C = CIV.sprites(); Object.assign(sets, { ace: V.ace.hull, 'm198 car': SPR.m198C, 'm198 top': SPR.m198T, 'm198 towed': SPR.m198, 'm198 tube': SPR.m198B[0], 'm198 tube high': SPR.m198B[13], radar: SPR.gepRadar, loco: SPR.train.loco, boxcar: SPR.train.box, flatcar: SPR.train.flat, car: C.car[0], tractor: C.tr[0], refugee: C.p[0], partisan: pgSprites('wolv'), gunner: SPR.gunner[0], loader: SPR.gunner[1] });
  for (const k of ['a10', 'f111', 'f4', 'phantom', 'f104', 'f15', 'f19', 'f14', 'cf18', 'tornado', 'harrier', 'b52', 'b1', 'c130', 'ac130', 'mc130', 'an12', 'c141', 'e3', 'sr71', 'tr1', 'su25', 'mig23', 'su22', 'tu95', 'mig25', 'huey', 'hueyMed', 'apache', 'ah64', 'uh60', 'mh6', 'hh53', 'mh6L', 'chinook', 'ch53', 'gazelle', 'lynx', 'kiowa', 'dd', 'bb', 'lha', 'lst', 'ddT', 'bbT', 'bb5T']) sets[k] = SPR[k]; for (const k of ['hip', 'an2', 'mi26', 'v80']) { sets[k] = SPR[k].hull; sets[k + ' wreck'] = SPR[k].wreck; }
  for (const k in sets) { const s = sets[k]; if (!s.vox) { F.push(k + ' is not a block model'); continue; } if (/tur$/.test(k) && !(artTip(s) && artTip(s).L > 1.5)) F.push(k + ': no gun tip found'); let lo = 1e9, hi = 0; for (let h = 0; h < s.n; h += 4) { const f = vxFrame(vxBaked(s, 0), h / s.n * TAU, s.S * 2, VX_PPM * 2, s.shc)[0]; let n = 0, edge = 0; for (let i = 0; i < f.d.length; i++) if (f.d[i]) { n++; const x = i % f.w, y = i / f.w | 0; if (!x || !y || x === f.w - 1 || y === f.h - 1) edge++; } if (/^m198 tube/.test(k)) { const q = h / s.n * TAU; n /= Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q))); }   /* a line one pixel wide has fewer pixels on the slant for the same length */ lo = Math.min(lo, n); hi = Math.max(hi, n); if (edge) F.push(k + ' runs off its frame'); }
    if (lo < (k === 'radar' ? 40 : k === 'bb5T' ? 60 : k === 'm198 tube' ? 90 : k === 'm198 tube high' ? 45 : 100) || lo < hi * .8) F.push(`${k}: ${Math.round(lo)} to ${Math.round(hi)} pixels round the headings`); }
  return F.slice(0, 6); }"""

SCEN['positions, buildings and field works match their ordinary pictures'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0;
  const stat = (d, k) => { let n = 0, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) m[q] += d[i + q]; } return { n: n / k, m: m.map(v => v / (n || 1)) }; }, data = cv => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const check = (name, a, b, lo, hi, off) => { const q = b.n / a.n, o = Math.max(...a.m.map((v, i) => Math.abs(v - b.m[i]))); if (!(q > lo && q < hi)) F.push(`${name}: covers ${q.toFixed(2)} of the ordinary picture`); if (o > off) F.push(`${name}: colour ${o.toFixed(0)} away`); };
  const both = (name, cv, lo, hi, off) => { if (!cv.hd) { F.push(name + ' has no finer picture'); return; } const p = cv.hd(); if (p.w !== cv.width * 4 || p.h !== cv.height * 4) F.push(name + ' is the wrong size'); for (const D of [2, 4]) check(name + ' at ' + D, stat(data(cv), 1), stat(data(placePic(p, D).v), D * D), lo, hi, off); };
  both('gun pit', SPR.empl, .8, 1.15, 26); SPR.pit.forEach((p, i) => both('missile pit ' + i, p, .8, 1.15, 26)); for (const k in SPR.trench) both('trench ' + k, SPR.trench[k], .8, 1.15, 26); both('mine', SPR.mine, .5, 1.3, 40);
  const snow = TERRAIN.bldSnow; let i = 0; for (const s of [false, true]) { TERRAIN.bldSnow = s; for (const k in BLD.HP) for (const st of ['ok', 'dmg', 'rubble']) { const b = { kind: k, W: 30, D: 24, x: 500 + 37 * i, y: 400, rot: ++i % 3 === 1, roofK: i % 2 ? 'hip' : 'gable', fach: i % 2 === 0, holes: [], c: k === 'house' ? hexc('#9a3a2a') : undefined }; both(`${k} ${st}${s ? ' in snow' : ''}`, BLD.draw0(b, st), st === 'rubble' ? .8 : .85, st === 'rubble' ? 1.9 : 1.1, st === 'rubble' ? 45 : 34); } } TERRAIN.bldSnow = snow;
  const o = (x, p) => Object.assign({ x, y: 200, ang: .5, hp: 100, max: 100 }, p), W = { obst: G.obst, wire: G.wire, apm: G.apm, opa: G.opa, igb: G.igb, how: G.how };
  const T = { teeth: [drawObstacles, { obst: [o(200)] }], crater: [drawObstacles, { obst: [o(200, { crater: 1 })] }], 'big crater': [drawObstacles, { obst: [o(200, { crater: 1, big: 1 })] }], log: [drawObstacles, { obst: [o(200, { tree: 1 })] }], wire: [drawWireMines, { wire: [o(200)] }], minefield: [drawWireMines, { apm: [o(200, { n: 6, seed: 33 })] }], 'drop zone': [c => drawDZ(c, o(200, { st: { ops: 2 }, ops: [] })), {}], hide: [c => drawHide(c, { num: 2, kind: 'fo', site: o(200) }), {}], 'Point Alpha': [drawOpaTower, { opa: o(200) }], 'guard tower': [c => drawGuardTower(c, o(200, { alive: true, lit: 1, fireT: -9 })), {}], 'fallen tower': [c => drawGuardTower(c, o(200, { alive: false, downT: -99, fallDir: 1 })), {}], howitzer: [drawHowitzer, { how: o(200, { base: .4, shells: 24, recoil: 0, flash: 0, st: 'ready', cd: 1, elev: .3 }) }] };
  FLANKS.length = 0; for (const k in T) { const [f, g] = T[k], st = {}; Object.assign(G, { obst: [], wire: [], apm: [], opa: null, igb: { cross: [] }, how: null }, g);
    for (const D of [1, 4]) { const v = mkCanvas(200 * D, 200 * D), c = v.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); const c0 = HD.c, d0 = HD.d; HD.c = D > 1 ? c : null; HD.d = D; HD.left = 1e9; const n0 = HD.pics.size; try { f(c); } finally { HD.c = c0; HD.d = d0; } if (D > 1 && k !== 'howitzer' && HD.pics.size === n0) F.push(k + ' has no finer picture'); st[D] = stat(v.getContext('2d').getImageData(0, 0, 200 * D, 200 * D).data, D * D); }
    check(k, st[1], st[4], .5, 2.1, 48); }
  Object.assign(G, W); return F.slice(0, 12); }"""

# the Huey, Apache and Nassau are left out: their old sprites had the wrong proportions, and test/unit.py holds them to the real ones (James, 29 Dec)
# at the one scale for everything that flies (James, 30 Dec), so each is AIR_UP times the sprite it began as
SCEN['aircraft fill the frames of the old sprites, at the one scale'] = r"""() => { const F = [], old = { a10: a10Sprite, f111: f111Sprite, f15: f15Sprite, b52: b52Sprite, e3: e3Sprite, su25: su25Sprite, mig23: mig23Sprite, tu95: tu95Sprite, chinook: chinookSprite, dd: ddSprite, bb: bbSprite };
  const box = p => { let a = 1e9, b = -1, c = 1e9, d = -1; for (let i = 0; i < p.d.length; i++) if (cA(p.d[i])) { const x = i % p.w, y = i / p.w | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [b - a + 1, d - c + 1]; };
  for (const k in old) { const u = AIR_UP[k] || 1, o = box(old[k]()).map(v => Math.round(v * u)), s = SPR[k], n = box(vxFrame(vxBaked(s, 0), 0, s.S, VX_PPM, s.shc)[0]); for (const q of [0, 1]) if (Math.abs(o[q] - n[q]) > 6 * u) F.push(`${k} is ${n[q]} pixels ${q ? 'wide' : 'long'}, the old one ${o[q]}`); }
  for (const k in SPR.art) { const a = SPR.art[k]; if (!SPR[k] || !SPR[k].vox) continue; const p = a.hd(); if (p.w !== a.width * 4 || p.h !== a.height * 4) F.push(k + ': the crashing picture is the wrong size'); }
  return F; }"""

SCEN['small things are drawn close up where the ordinary ones are'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; G.t = 5; const P = (k, o) => [c => { const q = G.proj; G.proj = [Object.assign({ k, x: 200, y: 200, z: 0, x0: 100, y0: 200, x1: 300, y1: 200, t: .5, T: 1, H: 0, ang: 0, dmg: 50 }, o)]; try { const p = G.proj[0]; if (p.k === 'missile' || p.k === 'sam') drawMissileFine(c, p); else drawShotFine(c, p); } finally { G.proj = q; } }, 1];
  const T = { shell: P('shell'), bomb: P('bomb'), rocket: P('rocket'), missile: P('missile'), sam: P('sam'), bar: [c => hpBar(c, 100, 100, 12, .6)], badge: [c => c.drawImage(SPR.chev, 96, 96)], star: [c => c.drawImage(SPR.star, 97, 97)], rank: [c => drawRank(c, { rank: 2, x: 220, y: 180 })] };
  for (const k in BEAST) T[k] = [c => drawAnimal(c, { kind: k, x: 200, y: 200, ang: .3, var: .3, alive: true, st: 'walk', walk: 2 })]; for (const k in BIRD) T[k] = [c => birdFine(c, { kind: k, x: 200, y: 200, z: 0, vx: 1, vy: 0, ph: 1, st: 'fly' }), 1];
  for (const k in T) { const r = {}; for (const D of T[k][1] ? [4] : [1, 4]) { const v = mkCanvas(200 * D, 200 * D), c = v.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); if (D > 1) { const di = c.drawImage; c.drawImage = function (i, ...a) { const w = a[2] || i.width, h = a[3] || i.height; return di.call(this, i.fine ? i : hdUp(i, 4), a[0], a[1], w, h); }; } const c0 = HD.c, d0 = HD.d; HD.c = D > 1 ? c : null; HD.d = D; HD.left = 1e9; try { T[k][0](c); } finally { HD.c = c0; HD.d = d0; }
      const d = c.getImageData(0, 0, 200 * D, 200 * D).data; let n = 0, X = 0, Y = 0, out = 0; const cols = new Set(); for (let i = 3; i < d.length; i += 4) if (d[i] > 120) { const j = i >> 2, x = j % (200 * D) / D, y = (j / (200 * D) | 0) / D; n++; X += x; Y += y; cols.add(d[i - 1] << 16 | d[i - 2] << 8 | d[i - 3]); if (Math.abs(x - 100) > 14 || Math.abs(y - 100) > 14) out++; } r[D] = { n: n / D / D, x: X / n, y: Y / n, cols: cols.size, out }; }
    const b = r[4], a = r[1]; if (!b.n || b.cols < 3) F.push(k + ' has no finer picture'); if (b.out) F.push(k + ' is drawn in the wrong place'); if (a && (b.n < a.n * .4 || b.n > a.n * 2.6 || Math.hypot(a.x - b.x, a.y - b.y) > 2.2)) F.push(`${k}: covers ${b.n.toFixed(1)} against ${a.n.toFixed(1)}, ${Math.hypot(a.x - b.x, a.y - b.y).toFixed(1)} apart`); }
  return F.slice(0, 12); }"""

SCEN['a windmill and a silo throw a round shadow, a house a square one'] = r"""() => { const F = []; S.setup(3); const L = BLD.list; for (const [kind, round] of [['mill', 1], ['silo', 1], ['house', 0]]) { const b = { kind, W: 30, D: 30, x: 100, y: 100, st: 'ok', art: {}, holes: [], c: hexc('#9a3a2a') }, it = [];
  const v = mkCanvas(100, 100), c = v.getContext('2d'); BLD.list = () => [b]; it.length = 0; BLD.items(it, c); BLD.list = L; it[0].f(); const i = b.art.ok, x = Math.round(50 - i.width / 2) + 3 + i.width, y = Math.round(50 - (i.height - 5) / 2) + 1 + i.height, a = c.getImageData(x, y, 1, 1).data[3]; if (!a !== !!round) F.push(`${kind}: the corner of its shadow is ${a ? 'filled' : 'empty'}`); } return F; }"""

# the newest drawing files hold nothing but drawing: no dice anywhere in them (comments aside)
def dice(names):
    import re; from pathlib import Path; bad = []
    for n in names:
        f = Path(__file__).resolve().parent.parent / 'src' / n; code = re.sub(r'/\*.*?\*/', '', f.read_text(), flags=re.S); code = re.sub(r'(^|\s)//.*', '', code)
        bad += [f'{n} uses {m}' for m in set(re.findall(r'Math\.random|\bfxRand\(|\brand\(|\brandi\(|\bpick\(', code))]
    return bad
import json
SCEN['the drawing files use no dice'] = '() => ' + json.dumps(dice(['02z_air.js', '02zb_ships.js', '08e_effects.js']))

if __name__ == '__main__':
    # 'python3 test/detail.py 2/3' runs the second third: run_all.py runs the thirds side by side (whole, it took over 420 s on a slow GitHub runner)
    part = sys.argv[1].split('/') if len(sys.argv) > 1 else ['1', '1']; run('detail', dict(list(SCEN.items())[int(part[0]) - 1::int(part[1])]))
