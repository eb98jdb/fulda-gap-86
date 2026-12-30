"""Orders from headquarters (07zzi_orders.js): everything a mission gives the player is announced, once, in words he has time to
read, by whoever authorised it; nothing waiting is dropped; and each new button wears a NEW flag until it is used.

    python3 test/orders.py      (build first: ./build.sh)
"""
import os
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
C = {}
C['every new thing of yours has an order, and nothing is announced twice'] = r"""() => { const F = []; for (let li = 0; li < UNLOCKS.length; li++) { const u = UNLOCKS[li], ks = ordersFor(li);
  for (const k of ks) { const O = ORDER[k]; if (!O || O.length !== 3 || O.some(s => !s)) { F.push('mission ' + (li + 1) + ': no order for ' + k); continue; }
    const n = O[2].split(/\s+/).length; if (n > 46) F.push(k + ': ' + n + ' words is more than ten seconds of reading'); if (/[\u2013\u2014]/.test(O[2])) F.push(k + ': a dash'); }
  if (new Set(ks).size !== ks.length) F.push('mission ' + (li + 1) + ' says something twice');
  for (const f of u.feat || []) if (NOT_ORDER.includes(f) && f !== 'ramx' && f !== 'engineers' && !HINT_TXT[f] && !HINT_TXT[f + 'Intro']) F.push('mission ' + (li + 1) + ': no card for ' + f); }
  const used = new Set(UNLOCKS.flatMap((u, li) => ordersFor(li))); for (const k in ORDER) if (!used.has(k)) F.push(k + ' is never given'); return F; }"""
C['every order of a mission is really shown, for long enough to read'] = r"""() => { const F = []; for (const li of [0, 1, 4, 5, 7, 8, 12, 14, 19, 27]) { loadLevel(li, 5); newGame(); const want = ordersFor(li).map(k => ORDER[k][1]), seen = {};
  for (let i = 0; i < 30 * 110; i++) { if (i && i % 600 === 0) HINTS.waveStart(); G.radio = []; G.cards = []; HINTS.update(1 / 30); G.t += 1 / 30; const h = G.hintQ[0]; if (h && h.held && h.t > 0) seen[h.title] = (seen[h.title] || 0) + 1 / 30; }
  for (const k of ordersFor(li)) { const [, t, x] = ORDER[k]; if (!seen[t]) F.push('mission ' + (li + 1) + ': "' + t + '" never shown'); else if (seen[t] < x.split(/\s+/).length / 4.7) F.push('mission ' + (li + 1) + ': "' + t + '" up for ' + seen[t].toFixed(1) + ' s'); } } return F; }"""
C['two orders at the start and one with each wave after that'] = r"""() => { const F = []; for (const li of [4, 7]) { loadLevel(li, 5); newGame(); const n = ordersFor(li).length, q = () => G.hintQ.filter(h => h.from).length; if (n < 3) F.push('mission ' + (li + 1) + ' has only ' + n); if (q() !== 2) F.push('mission ' + (li + 1) + ' starts with ' + q()); startWave(); if (q() !== 3) F.push('the first wave brings ' + (q() - 2)); for (let i = 0; i < 6; i++) HINTS.waveStart(); if (q() !== n) F.push(q() + ' of ' + n + ' given'); } return F; }"""
C['an order has its turn after two cards about the moment'] = r"""() => { const F = []; loadLevel(5, 5); newGame(); G.hintQ = []; G.t = 5; const ks = ['underFire', 'buildings', 'hindWarn', 'lynx', 'hornet'].filter(k => HINT_TXT[k]).slice(0, 4); if (ks.length < 4) F.push('the test needs four cards'); HINTS.add('th', 0, true); const shown = [];
  for (let i = 0; i < 30 * 200; i++) { if (i % 30 === 0 && ks.length) HINTS.add(ks.shift()); G.radio = []; G.cards = []; HINTS.update(1 / 30); G.t += 1 / 30; const h = G.hintQ[0]; if (h && h.held && shown[shown.length - 1] !== h) shown.push(h); }
  const at = shown.findIndex(h => h.from); if (at < 0 || at > 2) F.push('it came ' + (at + 1) + 'th of ' + shown.length); return F; }"""
C['a help card or a threat card he has read does not come back, until he starts the manual afresh'] = r"""() => { const F = [], was = PROGRESS.read; PROGRESS.read = {}; try { const go = () => { loadLevel(5, 5); newGame(); SCREEN = 'play'; G.hintQ = []; G.cards = []; }, n = () => G.hintQ.length + G.cards.length;
  go(); HINTS.add('underFire'); threatCard('bmp'); if (n() !== 2) F.push('not shown the first time'); go(); HINTS.add('underFire'); if (n() !== 1) F.push('dropped though he never saw it'); HINTS.next(); G.cards = []; threatCard('bmp'); G.t = 1; for (let i = 0; i < 30 * 40; i++) { if (i === 5) draw(); G.cards.forEach(c => { c.age = (c.age || 0) + 1 / 30; }); update(1 / 30); G.lives = 20; }
  if (!READ.has('underFire') || !READ.has('new:bmp')) F.push('not remembered: ' + JSON.stringify(PROGRESS.read)); go(); HINTS.add('underFire'); threatCard('bmp'); if (n()) F.push('shown again');
  const save = JSON.parse(JSON.stringify(PROGRESS)); if (!cleanProgress(save).read.underFire) F.push('lost on loading'); const o = HINTS_OFF; HINTS_OFF = true; toggleHints(); if (READ.has('underFire')) F.push('not started afresh'); HINTS_OFF = o; mergeProgress(PROGRESS, JSON.stringify(save)); if (READ.has('underFire')) F.push('an old tab brought it back');
  go(); HINTS.add('th', 0, true); if (G.hintQ.length !== 1) F.push('an order is not shown'); } finally { PROGRESS.read = was; } return F; }"""
C['news of the moment goes in front of orders still waiting'] = r"""() => { const F = []; loadLevel(5, 5); newGame(); for (let i = 0; i < 60; i++) { G.radio = []; HINTS.update(1 / 30); } const was = G.hintQ[0]; HINTS.add('underFire'); const i = G.hintQ.findIndex(q => q.title === HINT_TXT.underFire[0]); if (i < 1 || G.hintQ.slice(1, i).some(q => q.from)) F.push('it is number ' + i + ' in the queue'); if (G.hintQ[0] !== was) F.push('it pushed out the order being read'); return F; }"""
C['a card on something as it happens is not worded as an order'] = r"""() => { const F = []; loadLevel(24, 5); newGame(); G.hintQ = []; for (const k of ['lynx', 'hornet', 'gazelle', 'fpf', 'sniper']) HINTS.add(k); if (G.hintQ.length !== 5) F.push(G.hintQ.length + ' of 5 shown'); if (G.hintQ.some(q => q.from)) F.push('worded as an order'); return F; }"""
C['a new button wears its flag until it is used, in a first campaign only'] = r"""() => { const F = [], lv = LV, st = PROGRESS.stars.slice(); PROGRESS.stars.fill(0); try {
  const go = li => { loadLevel(li, 5); newGame(); SCREEN = 'play'; G.supply = 1e5; };
  go(8); if (!newHere('b_dz')) F.push('Drop Zone not flagged'); if (newHere('b_trench')) F.push('an old unit is flagged'); build(2, 'dz'); if (newHere('b_dz')) F.push('still flagged once built');
  go(3); if (!newHere('ab_a10')) F.push('A-10 not flagged'); G.abilN = { a10: 1 }; if (newHere('ab_a10')) F.push('A-10 flagged after use');
  go(19); if (!newHere('b_support') || !newHere('b_ammo')) F.push('support not flagged'); const t = build(2, 'arty'); upgrade(t); upgrade(t); G.menu = { kind: 'tower', tower: t }; if (!newHere('brC') || newHere('brA')) F.push('the wrong branch is flagged'); draw();
  go(14); if (!newHere('op_sas') || newHere('op_fo')) F.push('the wrong specialist is flagged');
  PROGRESS.stars[8] = 2; go(8); if (newHere('b_dz')) F.push('flagged in a mission already won'); } finally { PROGRESS.stars.splice(0, 99, ...st); loadLevel(lv, 5); newGame(); } return F; }"""
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
    for k, js in C.items():
        c = b.new_context(viewport={'width': 1280, 'height': 720}); c.add_init_script('window.requestAnimationFrame = () => 0;'); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); pg.wait_for_timeout(500)
        try: r = pg.evaluate("f => __TD.ev('(' + f + ')()')", js) + errs
        except Exception as e: r = [str(e)[:300]]
        bad += bool(r); print('ok  ' if not r else 'FAIL', k, *r[:8]); c.close()
print('PASS' if not bad else 'FAIL')
