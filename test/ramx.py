"""The unidentified Soviet stealth fighter (James, 23 Dec: "unstoppable but infrequent"; src/07zz_ramx.js): only from mission 24, in about
one battle in three and once in it; nothing engages it or hurts it; brings down an Eagle, hurts a position once and leaves.

    python3 test/ramx.py            (build first: ./build.sh)
"""
from scenlib import run

SCEN = {}
START = r"""const F = [], start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e5; G.wave = 4; };
  const eagle = () => { const a = { k: 'f15', spr: 'f15', id: 'f15', cs: 'EAGLE', x: WW * .4, y: WH * .5, ang: 0, spd: 330, st: 'in', msl: 4, mcd: 1, t: 0, kills: 0, i: 0 }; G.air.push(a); return a; }, it = () => G.air.find(a => a.k === 'ramx'), run = (s, f) => { for (let i = 0; i < s * 30; i++) { update(1 / 30); G.lives = 20; if (f && f()) return true; } return false; };
"""

SCEN['only from mission 24, in about a third of battles, once'] = '() => { ' + START + r"""
  const calls = (li, s, seed, odds) => { start(li, seed); G.towers = []; build(0, 'aa'); G.spawning = true; let n = 0; const o = RAMX.odds; if (odds) RAMX.odds = odds; for (let t = 0; t < s; t += .5) { updRamxCalls(.5); if (it()) { n++; G.air = []; } } RAMX.odds = o; return n; };
  if (calls(22, 900, 7, 1)) F.push('it flies before mission 24'); const n = calls(23, 1500, 7, 1); if (n !== 1) F.push('it came ' + n + ' times in a battle');
  let k = 0; start(23); G.spawning = true; for (let i = 0; i < 600; i++) { G.ramx = null; updRamxCalls(0); if (G.ramx.on) k++; } if (k < 140 || k > 260) F.push('it comes in ' + k + ' of 600 battles'); return F; }"""

SCEN['nothing engages it and nothing hurts it'] = '() => { ' + START + r"""
  start(23); G.towers = []; for (let i = 0; i < 8; i++) build(i, 'aa'); G.enemies = []; const E = eagle(); E.mcd = 0; launchRamx(E); const a = it(); if (airThreats().includes(a)) F.push('fighters can find it');
  if (!run(40, () => { for (const p of G.proj) if (p.tg === a) F.push('something was fired at it'); return F.length || !G.air.includes(a); })) F.push('it never left'); if (a.down) F.push('it was shot down');
  launchRamx(G.towers[0]); const b = it(), s = G.supply, k = G.kills; hurtPlane(b, 1e6); hurt(b, 1e6, 'AP'); if (b.down || !b.alive || G.supply !== s || G.kills !== k) F.push('it can be hurt');
  for (const n of [airCard(b).title, SOVJET.ramx.name, HINT_TXT.ramx[0]]) if (n !== 'Unidentified Soviet stealth fighter') F.push('it is called ' + n); G.ramx = { n: 1 }; if (!newsEvents('win').some(x => /black jet/.test(x))) F.push('the paper says nothing'); return F; }"""

SCEN['it brings down an Eagle, whose pilot ejects'] = '() => { ' + START + r"""
  for (let s = 1; s < 4; s++) { start(23, s); G.towers = []; const E = eagle(); E.mcd = 99; launchRamx(E); run(12, () => E.lost); if (!E.lost) F.push('an Eagle got away'); else { if (!(G.pilots || []).some(p => p.side === 'nato')) F.push('no pilot came out'); if (!run(8, () => !G.air.includes(E))) F.push('the wreck never came down'); } }
  return F; }"""

SCEN['it hurts a position once, then runs for home'] = '() => { ' + START + r"""
  start(23); G.towers = []; build(0, 'aa'); const t = G.towers[0]; G.enemies = []; let shots = 0; launchRamx(t); const a = it(), h = t.thp; if (!run(30, () => { shots = Math.max(shots, a.shots); return !G.air.includes(a); })) F.push('it never left'); if (shots !== 1) F.push('it fired ' + shots + ' times'); if (!(t.thp < h)) F.push('the position was not hurt'); return F; }"""

if __name__ == '__main__': run('ramx', SCEN)
