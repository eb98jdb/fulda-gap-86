"""Christmas title screen and music (James, 23 and 24 Dec; src/08b_xmas.js, src/05ca_midwinter.js): it shows from Christmas
Eve to Boxing Day by the player's clock and on no other day, changes over at midnight on an open title screen, leaves the menu working and
the battle's random numbers alone, and plays the carol instead of the usual title music. The church clock shows the
player's time and strikes the hours, and the posts along the border exchange greetings (src/08bb_xmasradio.js; voices: xmasvoice.py).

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

SCEN['the VERSION panel switches it, and a choice lasts until the calendar agrees'] = r"""() => { const F = [], RD = Date; delete window.__XMAS; localStorage.removeItem('fuldagap86_xmas');
  const day = (m, d) => { const at = new RD(2026, m, d, 12).getTime(); window.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(at); } static now() { return at; } }; };
  const press = id => { draw(); const h = UI.hits.find(q => q.id === id); if (!h) { F.push('no ' + id); return; } h.fn(); frame(performance.now()); };
  const see = (want, key, what) => { if (XMAS.on !== want || localStorage.getItem('fuldagap86_xmas') !== key) F.push(what + ': ' + XMAS.on + ' ' + localStorage.getItem('fuldagap86_xmas')); };
  try { XMAS.pick = null; day(11, 28); XMAS.check(); titleInit(); UI.volOpen = false; press('t_vol'); see(false, null, '28 December');
    press('v_xmas'); see(true, '1', 'switched on'); if (SCREEN !== 'title' || !UI.volOpen) F.push('left the options'); press('v_xmas'); see(false, null, 'switched off again');
    press('v_xmas'); day(11, 24); XMAS.check(); see(true, null, 'on, then Christmas Eve'); day(11, 27); XMAS.check(); see(false, null, 'on, then 27 December');
    day(11, 25); XMAS.check(); press('v_xmas'); see(false, '0', 'switched off on Christmas Day'); day(11, 27); XMAS.check(); see(false, null, 'off, then 27 December');
    draw(); if (UI.hits.some(h => h.id === 'v_test')) F.push('offers the test version from a file on disk'); } finally { window.Date = RD; localStorage.removeItem('fuldagap86_xmas'); UI.volOpen = false; }
  if (FAULTS.last) F.push(FAULTS.last); return F; }"""

SCEN['the menu still works'] = r"""() => { const F = []; window.__XMAS = true; XMAS.check(); PROGRESS.stars.fill(3); PROGRESS.cs = { played: 1 }; titleInit(); draw();
  const want = ['deploy', 't_vol', 't_about', 't_fin', 't_cred', 't_rep'], H = UI.hits.filter(h => want.includes(h.id));
  for (const id of want) if (!H.some(h => h.id === id)) F.push('no button ' + id);
  for (const a of H) for (const b of H) if (a !== b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) F.push(a.id + ' overlaps ' + b.id);
  H.find(h => h.id === 'deploy').fn(); if (SCREEN !== 'select') F.push('CAMPAIGN went to ' + SCREEN); draw();
  startAbout(); draw(); selectLevel(0); draw(); if (XMAS.scr(SCREEN)) F.push('the briefing lost its map'); newGame(); SCREEN = 'play'; update(1 / 30); draw(); if (FAULTS.last || FAULTS.part) F.push('fault: ' + (FAULTS.last || FAULTS.part)); return F; }"""

SCEN['drawing leaves the dice alone'] = r"""() => { const F = []; window.__XMAS = true; XMAS.check(); titleInit(); let n = 0; const mr = Math.random; Math.random = () => { n++; return mr(); };
  try { XMAS.art = null; XMAS.logo = null; for (let i = 0; i < 90; i++) { XMAS.t = i; XMAS.title(); } titleUpdate(.03); } finally { Math.random = mr; }
  if (n) F.push(n + ' Math.random calls'); const src = [xmScene, xmCamp, xmDraw, xmFir, xmHouse, xmChurch, xmTank, xmMan, xmLogo, XMAS.radio, XMAS.radioText, XMAS.clock, XMAS.strike].map(String).join(''); if (/Math\.random|fxRand|\brand\(|\brandi\(|\bpick\(/.test(src)) F.push('uses the game random numbers'); return F; }"""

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

SCEN['the church clock tells the time'] = r"""() => { const F = [], deg = d => XMAS.hands(d).map(a => Math.round(a / TAU * 360)).join();
  for (const [h, m, want] of [[0, 0, '0,0'], [3, 0, '90,0'], [21, 45, '293,270'], [12, 30, '15,180'], [23, 59, '359,354']]) if (deg(new Date(2026, 11, 24, h, m)) !== want) F.push(h + ':' + m + ' gives ' + deg(new Date(2026, 11, 24, h, m)));
  window.__XMAS = true; XMAS.check(); titleInit(); draw(); const [x, y] = XMAS.CLOCK, s = VIEW.s * VIEW.dpr, see = (h, dx, dy) => { XMAS.clock(new Date(2026, 11, 24, h, 0)); const d = ctx.getImageData(Math.round(VIEW.ox * VIEW.dpr + (x + dx) * s), Math.round(VIEW.oy * VIEW.dpr + (y + dy) * s), 1, 1).data; return d[0] < 120; };
  ctx.save(); ctx.setTransform(s, 0, 0, s, VIEW.ox * VIEW.dpr, VIEW.oy * VIEW.dpr); if (!see(3, 4, 0) || see(9, 4, 0) || !see(9, -4, 0)) F.push('the hour hand is not drawn where it points'); ctx.restore(); return F; }"""

SCEN['the bell strikes the hour once'] = r"""() => { const F = []; AU.init(); if (!AU.ctx) return ['no audio']; AU.on = true; window.__XMAS = true; XMAS.check(); let n = 0; const M = MIDWINTER, was = M.toll, pl = M.playing, at = (h, m) => { n = 0; XMAS.strike(new Date(2026, 11, 24, h, m, 1)); return n; };
  const st = Object.getOwnPropertyDescriptor(AudioContext.prototype, 'state') || Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state'); Object.defineProperty(AU.ctx, 'state', { get: () => 'running', configurable: true }); M.toll = () => { n++; }; M.playing = true;
  XMAS.hour = null; if (at(21, 0)) F.push('struck on opening the page'); if (at(21, 0) || at(21, 30)) F.push('struck between hours'); if (at(22, 0) !== 10) F.push('ten o\'clock struck ' + n); if (at(22, 0)) F.push('struck twice');
  XMAS.hour = 23; if (at(0, 0) !== 12) F.push('midnight struck ' + n); if (at(3, 20)) F.push('struck late, after the page was hidden'); AU.on = false; if (at(4, 0)) F.push('struck while muted');
  AU.on = true; XMAS.hour = 4; M.playing = false; if (at(5, 0)) F.push('struck without the music'); M.toll = was; M.playing = pl; delete AU.ctx.state; XMAS.bell = 0; return F; }"""

SCEN['greetings go out on the title screen'] = r"""() => { const F = [], seen = [], N = XMAS.net; window.__XMAS = true; XMAS.check(); titleInit(); draw();
  const all = XMAS.RADIO.flat(); for (const [w] of all) if (!XMAS.CALLS[w.replace(/[\s\d-]+$/, '')]) F.push('no colour for ' + w);
  for (let i = 0; i < 1700 * 5; i++) { XMAS.t += .1; XMAS.radio(.1); if (N.now && seen[seen.length - 1] !== N.now.text) { seen.push(N.now.text); N.now.t = 1; draw(); } }
  if (seen.slice(0, all.length).join('|') !== all.map(x => x[1]).join('|')) F.push('order: ' + seen.length + ' lines'); if (seen.length < all.length * 2) F.push('they never come round again');
  N.ex = N.ln = 0; N.now = null; N.wait = 0; XMAS.radio(.1); if (!N.now) F.push('no line'); SCREEN = 'play'; XMAS.radio(.1); if (N.now) F.push('still talking in a battle');
  SCREEN = 'select'; N.wait = 0; for (let i = 0; i < 50; i++) XMAS.radio(.1); if (N.now) F.push('text without a voice used up behind the mission list');
  titleInit(); for (const [from, text] of all) { ctx.font = `22px ${FU}`; if (212 + 44 + wrap(text, 486, 22).length * 25 > 310) F.push('covers the watchtower: ' + text); } if (FAULTS.last || FAULTS.part) F.push('fault: ' + (FAULTS.last || FAULTS.part)); return F; }"""

if __name__ == '__main__': run('xmas', SCEN)
