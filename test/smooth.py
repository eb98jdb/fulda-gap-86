"""Even frames (06i_smooth.js; James, 30 Dec 2026: "improve smoothness or better maintain 60fps"): what never moves is painted
once and looks exactly as it did dot by dot, a busy frame shares out the making of pictures, and pictures made ahead do not
count as slowness.

    python3 test/smooth.py            (build first: ./build.sh)
"""
from scenlib import run

SCEN = {}
PIX = r"""const sheet = f => { const v = mkCanvas(PW, PH), c = v.getContext('2d'); c.fillStyle = '#5a6a3a'; c.fillRect(0, 0, PW, PH); f(c); return c.getImageData(0, 0, PW, PH).data; };
  const off = (a, b, by = 2) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > by) n++; return n; }, marks = a => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== 90 || a[i + 1] !== 106) n++; return n; };
  const calls = f => { const P = CanvasRenderingContext2D.prototype, o = [P.fillRect, P.drawImage]; let n = 0; P.fillRect = function (...a) { n++; return o[0].apply(this, a); }; P.drawImage = function (...a) { n++; return o[1].apply(this, a); }; try { f(); } finally { [P.fillRect, P.drawImage] = o; } return n; };
"""

SCEN['wire, dragon\'s teeth and mine tape look the same painted once'] = "() => { const F = []; S.setup(9); " + PIX + r"""
  G.obst = []; G.wire = []; G.apm = []; for (let i = 0; i < 12; i++) { const x = 200.3 + i * 97.7, a = i * .55; G.obst.push({ x, y: 300.6, ang: a }); G.wire.push({ x, y: 500.2 + i, ang: a, hp: i % 2 ? 100 : 30 }); G.apm.push({ x, y: 700.9, ang: a, n: 6 + i % 4, seed: 31 * i }); }
  const both = c => { drawObstacles(c); drawWireMines(c); }, b0 = baked; let dots; baked = (c, own, like, x, y, r, draw) => draw(c); try { dots = sheet(both); } finally { baked = b0; }
  const once = sheet(both), again = sheet(both), n = off(dots, once), m = off(dots, again); if (marks(dots) < 2000) F.push('nothing to compare: ' + marks(dots)); if (n || m) F.push(`${n} and ${m} pixels differ`);
  const v = mkCanvas(PW, PH).getContext('2d'), k = calls(() => both(v)); if (k > 80) F.push(k + ' drawing calls for 36 things that never move');
  G.wire[1].hp = 20; G.apm[0].n--; const worn = sheet(both); baked = (c, own, like, x, y, r, draw) => draw(c); try { dots = sheet(both); } finally { baked = b0; } if (off(dots, worn)) F.push('worn wire or a used mine still shows as it was');
  return F; }"""

SCEN['rain and surf look the same in fewer strokes'] = "() => { const F = []; S.setup(28); " + PIX + r"""
  for (const sl of [.22, .3, .41, .52]) for (let l = 2; l < 10; l++) { const a = sheet(c => { c.fillStyle = 'rgba(196,212,230,.75)'; for (let i = 0; i < l; i++) c.fillRect(50 + Math.round(i * sl), 60 - i, 1, 1); }), b = sheet(c => c.drawImage(streak(l, sl), 50, 60 - l + 1)); if (off(a, b)) F.push(`a drop ${l} long at ${sl} differs`); }
  if (!COAST) return ['mission 29 has no coast']; const wide = ZOOM; setZoom(.5); const pts = SEA.pts, w = SEA.w; drawSea(mkCanvas(PW, PH).getContext('2d')); const keep = SEA.pts; SEA.pts = []; for (const t of [10, 11.3, 12.9]) { G.t = t;
    const x0 = Math.max(0, Math.floor(camX() / 2) - 4), x1 = Math.min(PW, Math.ceil((camX() + vw()) / 2) + 4), dots = sheet(c => { for (let px = x0; px < x1; px += 2) { const sy = coastY(px * 2 + 1) / 2, n = hash2(px >> 3, 0, 77); for (const o of [0, .5]) { const ph = (t * .28 + n + o) % 1, y = sy - (1 - ph) * 7, a = Math.sin(ph * Math.PI) * .55; if (a < .05) continue; c.fillStyle = `rgba(236,244,246,${a.toFixed(2)})`; c.fillRect(px, Math.round(y), 2, 1); } } });
    const L = TERRAIN.lighthouse; TERRAIN.lighthouse = null; let runs, k; try { runs = sheet(drawSea); const v = mkCanvas(PW, PH).getContext('2d'); k = calls(() => drawSea(v)); } finally { TERRAIN.lighthouse = L; } if (marks(dots) < 200) F.push('no surf to compare'); if (off(dots, runs)) F.push(`surf at ${t}: ${off(dots, runs)} pixels differ`); if (k > (x1 - x0) * .6) F.push(k + ' strokes of surf'); } SEA.pts = keep; setZoom(wide);
  return F; }"""

SCEN['a busy frame shares out the making of pictures'] = r"""() => { const F = []; S.setup(3); const set = SPR.t72.hull || SPR.t72.tur, c = mkCanvas(200, 200).getContext('2d'); if (!set.lazy) return ['the tank is not made as needed'];
  const wipe = () => { for (const L of [set.fr, set.sh]) for (const q of L) q.length = 0; }; const made = () => set.fr[0].filter(Boolean).length, r0 = rotFrame; rotFrame = function (...a) { const t = performance.now(); r0(...a); while (performance.now() - t < 2); };
  try { wipe(); HD.live = true; HD.frame++; drawRot(c, set, 100, 100, 0); HD.frame++; for (let k = 0; k < 12; k++) drawRot(c, set, 100, 100, k * TAU / set.n); const a = made(); if (a > 7) F.push(a + ' pictures made in one frame'); for (let i = 0; i < 12; i++) { HD.frame++; for (let k = 0; k < 12; k++) drawRot(c, set, 100, 100, k * TAU / set.n); } if (made() < 12) F.push('only ' + made() + ' of 12 made in the end');
    wipe(); HD.live = false; HD.frame++; for (let k = 0; k < 12; k++) drawRot(c, set, 100, 100, k * TAU / set.n); if (made() !== 12) F.push('outside the game loop only ' + made() + ' of 12 are made'); } finally { rotFrame = r0; HD.live = false; }
  return F; }"""

SCEN['a picture asked for between two frames is the right heading, even when the last frame ran out of time'] = r"""() => { const F = []; S.setup(3); const set = SPR.veh.bradley.tur, c = mkCanvas(200, 200).getContext('2d'), r0 = rotFrame; let n = 0;
  renderWorld(true); PICS.full(); PICS.ms = 99; for (const L of set.fr) L.length = 0; try { rotFrame = function () { n++; return r0.apply(this, arguments); }; for (let k = 0; k < 6; k++) drawRot(c, set, 100, 100, k * TAU / set.n); } finally { rotFrame = r0; }
  if (n !== 6) F.push('only ' + n + ' of 6 headings were made'); return F; }"""

SCEN['a falling aircraft is made ready over several frames'] = r"""() => { const F = []; S.setup(23); HD.live = true; try { for (const k of ['f15', 'an12', 'tu95']) { const a = { k, spr: k, x: 400, y: 400, ang: 0, spd: 60 }; planeBreakUp(a); const art = a.art || mkCanvas(SPR[k].S, SPR[k].S); let n = 0, M = null; while (!M && n < 400) { HD.frame++; ANIM.frame++; n++; M = fallModel(a, art); }
    if (!M) { F.push(k + ' never gets its falling model'); continue; } if (n < 4) F.push(`${k} was made in ${n} frames`); if (!M.body || M.bits.length !== (a.pieces || []).length) F.push(k + ' has parts missing');
    HD.frame++; const p1 = fallPic(M.body, 0, 0, false, 1); PICS.full(); PICS.ms = 99; if (fallPic(M.body, 2, 0, false, 1) !== p1) F.push(k + ': a full frame made one more picture'); HD.frame++; if (fallPic(M.body, 2, 0, false, 1) === p1) F.push(k + ' stops turning'); } } finally { HD.live = false; } return F; }"""

SCEN['pictures made ahead do not count as slowness'] = r"""() => { const F = []; S.setup(3); const src = String(frame); if (!/HD\.spare/.test(src)) F.push('the automatic quality counts them'); HD.spare = 0; const w = HD.work; HD.work = ms => { const t = performance.now(); while (performance.now() - t < ms); }; try { HD.ready(4); } finally { HD.work = w; } if (HD.spare < 3.5) F.push('time not set aside: ' + HD.spare);
  const iv = QUAL.iv; QUAL.iv = 25; if (!HD.behind()) F.push('25 ms a frame is not called late'); QUAL.iv = 16.7; if (HD.behind()) F.push('16.7 ms a frame is called late'); QUAL.iv = iv; return F; }"""

SCEN['big models are worked out while the briefing is read'] = r"""() => { const F = []; S.setup(28); const hull = k => SPR[k] && (SPR[k].vox ? SPR[k] : SPR[k].hull), big = Object.keys(SPR).filter(k => hull(k) && hull(k).vox && hull(k).S >= 48 && (!EDEF[k] || UNL.enemies.has(k))); let n = 0; PICS.todo = null; do { PICS.ready(28, 8); n++; } while (PICS.todo.length && n < 2000);
  for (const k of big) if (!hull(k).bk[0]) F.push(k + ' is left for the battle'); for (const k of ['hind', 'v80']) if (!SPR[k].wreck.bk[0]) F.push('the wreck of ' + k + ' is left for the battle'); if (SPR.su22.burnt.bk.filter(Boolean).length < 3) F.push('a crashed Su-22 is left for the battle'); if (n < 10) F.push('all in ' + n + ' frames'); if (big.length < 30) F.push('only ' + big.length + ' big models found');
  const L = PICS.list(0).length, M = PICS.list(28).length; if (L >= M) F.push('mission 1 makes ready as much as mission 29'); if (!/PICS\.ready/.test(String(frame))) F.push('the briefing does not call it'); return F; }"""
SCEN['a large scorch mark and an unseen phase take several frames'] = r"""() => { const F = []; S.setup(5); HD.on = true; HD.clean(); const n0 = HD.md; hdScorch(700, 400, 160); let n = 0; while (HD.late.length && n < 500) { HD.layLate(2); n++; } if (n < 4) F.push('a mark 160 across was painted in ' + n + ' frames'); if (!HD.marks.size) F.push('it never arrived');
  const px = () => [...HD.marks].map(([k, c]) => k + ':' + c.getImageData(0, 0, c.canvas.width, c.canvas.height).data.reduce((a, v, i) => (a * 31 + v * (i % 97 + 1)) | 0, 7)).sort().join(); const a = px(); HD.clean(); hdScorch(700, 400, 160); HD.layLate(1e9); if (px() !== a) F.push('in pieces it looks different');
  HD.clean(); const s = SPR.hind.wreck; s.bk = []; s.mk = null; vxBaked(s, 0); PICS.MS = 0; HD.live = true; HD.frame++; const c = mkCanvas(200, 200).getContext('2d'); let m = 0; drawRot(c, s, 100, 100, .3, 2); if (s.bk[2]) F.push('the phase was worked out in one go'); while (!s.bk[2] && m < 200) { HD.frame++; drawRot(c, s, 100, 100, .3, 2); m++; } HD.frame++; drawRot(c, s, 100, 100, .3, 2); if (PICS.p !== 2) F.push('the right phase is never shown'); HD.live = false; PICS.MS = 3; return F; }"""

if __name__ == '__main__': run('even frames', SCEN)
