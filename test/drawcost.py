"""What a frame costs to draw, for the iPad (slowdowns on an iPad Pro, James, 28 Dec 2026): close up, nothing is drawn that falls
outside the view and leaving it out does not change the picture; the climbing Eagle is made in small steps; a rocket salvo's craters
are painted over several frames. Counts of calls and steps, not times, so a slow test machine gives the same answer.

    python3 test/drawcost.py            (build first: ./build.sh)
"""
from scenlib import run

SCEN = {}
BUSY = r"""const busy = l => { S.setup(l); QUAL.lv = 0; FOW.on = false; const K = ['t72', 'bmp', 'inf', 'btr70', 'hind', 'shilka']; for (let i = 0; i < 24; i++) spawnEnemy(K[i % 6], i % PATHS.length, 60 + i * 22);
    for (const b of BLD.list().slice(0, 6)) { FX.explode(b.x, b.y, 2); b.fire = 1e4; } for (let i = 0; i < 40; i++) AMB.birds.push({ kind: ['crow', 'pigeon', 'duck', 'buzzard'][i % 4], x: (i * 397) % WW, y: (i * 211) % WH, z: 30, vx: 20, vy: 5, ph: i, st: 'fly' }); S.tick(2); };
  const P = CanvasRenderingContext2D.prototype, count = f => { const n = { on: 0, off: 0 }, k0 = {}; for (const k of ['fillRect', 'drawImage']) { const o = k0[k] = P[k]; P[k] = function (...a) { const V = HD.cur; if (V && this === V.cx) { const m = this.getTransform(), [x, y, w, h] = k === 'fillRect' ? a : a.length > 5 ? a.slice(5) : [a[1], a[2], a[3] ?? a[0].width, a[4] ?? a[0].height], X = [], Y = []; for (const [p, q] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { X.push(m.a * p + m.c * q + m.e); Y.push(m.b * p + m.d * q + m.f); } n[Math.max(...X) < 0 || Math.max(...Y) < 0 || Math.min(...X) > V.w * V.D || Math.min(...Y) > V.h * V.D ? 'off' : 'on']++; } return o.apply(this, a); }; } /* the picture's canvas is made afresh, so that it is made with the counting calls */ HD.v = [null, null]; HD.cur = HD.old = null; try { f(); n.on = n.off = 0; f(); } finally { for (const k in k0) P[k] = k0[k]; HD.v = [null, null]; HD.cur = HD.old = null; } return n; };"""

SCEN['close up, only what is in view is drawn'] = "() => { const F = []; " + BUSY + r"""
  for (const l of [28, 19]) { busy(l); for (const z of [1.6, 3]) { setZoom(z); camCentre(WW * .4, WH * .5); HD.flush(); const n = count(() => renderWorld()); if (n.on < 50) F.push(`mission ${l + 1}, zoom ${z}: only ${n.on} calls, nothing to measure`); if (n.off > n.on * .25) F.push(`mission ${l + 1}, zoom ${z}: ${n.off} calls land outside the view, ${n.on} inside`); } }
  return F; }"""

SCEN['leaving out what is out of view does not change the picture'] = "() => { const F = []; " + BUSY + r"""
  const r0 = Math.random, look = () => { HD.flush(); const V = HD.cur; return new Uint32Array(V.cx.getImageData(0, 0, V.w * V.D, V.h * V.D).data.buffer).slice(); };
  Math.random = () => .5; try { for (const l of [28, 19]) { busy(l); for (const z of [1.6, 3]) for (const [x, y] of [[.2, .25], [.5, .5], [.8, .7]]) { setZoom(z); camCentre(WW * x, WH * y); const a = look(), cx = HD.cur.cx, k = cx.anew; cx.anew = () => { cx.plain = false; }; let b; try { b = look(); } finally { cx.anew = k; }
    let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; if (n) F.push(`mission ${l + 1}, zoom ${z}, at ${x},${y}: ${n} pixels differ`); } } } finally { Math.random = r0; }
  return F; }"""

SCEN['the climbing Eagle is made in small steps'] = r"""() => { const F = []; S.setup(28); EAGLE.pix.clear(); EAGLE.sur = null; EAGLE.job = null; let most = 0, n = 0, made = 0; const f0 = vxSkin; vxSkin = V => { made++; return f0(V); };
  try { do { const b = EAGLE.pix.size; eagleWarm(0.0001); most = Math.max(most, EAGLE.pix.size - b); n++; } while (EAGLE.job && n < 400); } finally { vxSkin = f0; }
  if (EAGLE.pix.size !== EAGLE.steps * 2 - 6) F.push(`${EAGLE.pix.size} pictures made, not ${EAGLE.steps * 2 - 6}`); if (most > 1) F.push(most + ' pictures in one frame'); if (made) F.push('a whole skin made in one go'); if (n < 40 || n > 400) F.push(n + ' steps: too few to be small, or too many for the warning time');
  return F; }"""

SCEN['the craters of a salvo are painted in turn'] = r"""() => { const F = []; S.setup(3); QUAL.lv = 0; HD.flush(); HD.clean(); for (let i = 0; i < 12; i++) FX.crater(600 + i * 40, 500, 12);
  if (HD.marks.size) F.push('fine craters painted inside the battle step'); if (HD.late.length !== 12) F.push(HD.late.length + ' waiting, not 12'); let n = 0; while (HD.late.length && n < 200) { renderWorld(); n++; }
  if (!HD.marks.size || HD.late.length) F.push('they never arrived'); FX.crater(900, 500, 12); HD.clean(); if (HD.late.length) F.push('one is left over for the next mission');
  for (let i = 0; i < 900; i++) HD.soon(() => { }); if (HD.late.length > 600) F.push('the list grows without end when nothing is drawn'); HD.clean(); return F; }"""

if __name__ == '__main__': run('drawcost', SCEN)
