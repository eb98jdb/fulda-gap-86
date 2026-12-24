"""Christmas title screen and music (James, 23 and 24 Dec; src/08b_xmas.js, src/05ca_midwinter.js): it shows from Christmas
Eve to Boxing Day by the player's clock and on no other day, changes over at midnight on an open title screen, leaves the menu working and
the battle's random numbers alone, and plays the carol instead of the usual title music.

    python3 test/xmas.py            (build first: ./build.sh)
"""
from scenlib import run

SCEN = {}

SCEN['24 to 26 December and no other day'] = r"""() => { const F = [], was = window.__XMAS; delete window.__XMAS;
  for (const [d, q, want] of [[new Date(2026, 11, 23, 23, 59, 59), '', false], [new Date(2026, 11, 24, 0, 0, 0), '', true], [new Date(2027, 11, 25, 12, 0, 0), '', true], [new Date(2026, 11, 26, 23, 59, 59), '', true], [new Date(2026, 11, 27, 0, 0, 0), '', false], [new Date(2026, 10, 25), '', false],
    [new Date(2026, 0, 25), '', false], [new Date(2026, 6, 1), '?xmas', true], [new Date(2026, 6, 1), '?level=3&xmas', true], [new Date(2026, 6, 1), '?noxmas', false]])
    if (XMAS.due(d, q) !== want) F.push(d.toString().slice(0, 24) + ' ' + q + ' gave ' + !want);
  if (was !== undefined) window.__XMAS = was; return F; }"""

SCEN['an open title changes over and back'] = r"""() => { const F = []; let scenes = 0; const sc = XMAS.scene; XMAS.scene = function () { scenes++; return sc.call(this); };
  window.__XMAS = false; XMAS.check(); titleInit(); draw(); if (scenes) F.push('Christmas scene on an ordinary day');
  window.__XMAS = true; frame(performance.now()); if (!XMAS.on || !scenes) F.push('no scene after midnight');
  if (SCREEN !== 'title') F.push('left the title: ' + SCREEN); const n = scenes; window.__XMAS = false; frame(performance.now()); draw(); if (XMAS.on || scenes > n) F.push('still Christmas afterwards');
  XMAS.scene = sc; if (FAULTS.last) F.push(FAULTS.last); return F; }"""

SCEN['the menu still works'] = r"""() => { const F = []; window.__XMAS = true; XMAS.check(); PROGRESS.stars.fill(3); PROGRESS.cs = { played: 1 }; titleInit(); draw();
  const want = ['deploy', 't_vol', 't_about', 't_fin', 't_cred', 't_rep'], H = UI.hits.filter(h => want.includes(h.id));
  for (const id of want) if (!H.some(h => h.id === id)) F.push('no button ' + id);
  for (const a of H) for (const b of H) if (a !== b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) F.push(a.id + ' overlaps ' + b.id);
  H.find(h => h.id === 'deploy').fn(); if (SCREEN !== 'select') F.push('CAMPAIGN went to ' + SCREEN); draw();
  startAbout(); draw(); selectLevel(0); draw(); if (XMAS.scr(SCREEN)) F.push('the briefing lost its map'); newGame(); SCREEN = 'play'; update(1 / 30); draw(); if (FAULTS.last || FAULTS.part) F.push('fault: ' + (FAULTS.last || FAULTS.part)); return F; }"""

SCEN['drawing leaves the dice alone'] = r"""() => { const F = []; window.__XMAS = true; XMAS.check(); titleInit(); let n = 0; const mr = Math.random; Math.random = () => { n++; return mr(); };
  try { XMAS.art = null; XMAS.logo = null; for (let i = 0; i < 90; i++) { XMAS.t = i; XMAS.title(); } titleUpdate(.03); } finally { Math.random = mr; }
  if (n) F.push(n + ' Math.random calls'); const src = [xmScene, xmCamp, xmDraw, xmFir, xmHouse, xmChurch, xmTank, xmMan, xmLogo].map(String).join(''); if (/Math\.random|fxRand|\brand\(|\brandi\(|\bpick\(/.test(src)) F.push('uses the game random numbers'); return F; }"""

SCEN['the carol, whole and in tune'] = r"""() => { const F = [], M = MIDWINTER, got = [], bad = []; AU.init(); if (!AU.ctx) return ['no audio'];
  const T0 = M.TUNE; T0.forEach(([s, m, l], i) => { const nx = T0[i + 1]; if (nx && s + l > nx[0]) F.push('note ' + i + ' runs into the next'); if (nx && nx[0] - s - l > 4) F.push('gap after note ' + i); });
  if (M.VERSE.length !== 32 || M.VERSE.concat(M.LINK).some(c => !M.C[c])) F.push('chord table');
  if (T0.slice(0, 7).map(x => x[1]).join() !== '69,69,70,72,69,67,65') F.push('first line is not Cranham');
  const S = Object.create(M); S.last = 0; for (const k of ['pad', 'choir', 'sub', 'bass', 'pluck', 'glass', 'lead', 'kick', 'snare', 'tom', 'hat', 'sleigh', 'toll']) S[k] = (...a) => { if (a.some(v => typeof v === 'number' && !isFinite(v)) || (Array.isArray(a[1]) && a[1].some(v => !v))) bad.push(k); if (k === 'glass' || (k === 'lead' && !a[4])) got.push(k); };
  for (let s = 0; s < M.BARS * 16; s++) S.play(s, s, 1); if (bad.length) F.push('bad notes for ' + [...new Set(bad)]);
  const lead = got.filter(k => k === 'lead').length; if (lead !== T0.length * 2) F.push('lead played ' + lead + ' notes'); return F; }"""

SCEN['the carol replaces the title music'] = r"""() => { const F = []; AU.init(); if (!AU.ctx) return ['no audio']; AU.on = true;
  const go = (x, sc) => { window.__XMAS = x; XMAS.check(); SCREEN = sc; frame(performance.now()); return [MUSIC.playing, MIDWINTER.playing, BATTLE.playing].map(Number).join(''); };
  titleInit(); if (go(false, 'title') !== '100') F.push('ordinary title'); if (go(true, 'title') !== '010') F.push('Christmas title'); if (go(true, 'select') !== '010') F.push('Christmas mission list');
  newGame(); if (go(true, 'play') !== '001') F.push('Christmas battle'); AU.on = false; if (go(true, 'title') !== '000') F.push('plays while muted'); AU.on = true; return F; }"""

if __name__ == '__main__': run('xmas', SCEN)
