"""Combined battlefield systems (ChatGPT review FG-03; stability plan pass 3, 21 Dec). The bot plays whole late
missions while the test keeps every new system busy at once: partisan trees felled in front of the columns,
villagers fleeing to the rifle squads (and evacuation flights), a US sniper team, Soviet snipers, buildings, MLRS
and Hinds from the missions themselves. Throughout, nothing may be stuck: no straggler withdrawn by the game's own
watchdog, no aircraft up for more than 4 minutes, no civilian on the map for more than 4 minutes, no NaN position,
no page error, and every game must end in a win or a loss."""
import sys, json
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
JS = open(f'{ROOT}/test/auto.js').read()
HOOK = r"""() => __TD.ev(`(()=>{ window.__CW = { bad: [], fell: 0, vill: 0, evac: 0, snip: 0, svd: 0 }; const W = window.__CW, u0 = update; let n = 0;
  const note = s => { if (W.bad.length < 20 && !W.bad.includes(s)) W.bad.push(s); };
  update = function (dt) { const r = u0.apply(this, arguments); if (!G || SCREEN !== 'play' || G.paused) return r; n++;
    if (n % 600 === 0) { const e = G.enemies.find(x => x.alive && !x.air); if (e && pgFellTree(null, { x: e.x + 80, y: e.y }, { call: 'STRESS' })) W.fell++; }
    if (n % 900 === 450) { const T = G.towers.filter(t => t.type === 'trench' && t.soldiers.some(s => s.alive)); if (T.length) { const t = T[n % T.length]; for (let k = 0; k < 4; k++) CIV.villager(t.x + 90 + k * 5, t.y + 30, 1, 0); W.vill += 4; } }
    if (n % 1350 === 900 && typeof snipInsert === 'function' && !(G.snipers || []).length && !G.air.some(a => a.snip)) { snipInsert(); }
    if (n % 30 === 0) {
      for (const a of G.air) { if (a.st !== 'deck') a._age = (a._age || 0) + 1; if (a._age > 240) note('aircraft ' + a.k + (a.evac ? ' (evac)' : a.snip ? ' (sniper drop)' : '') + ' up over 4 minutes, state ' + a.st + (a.dur !== undefined ? ', dur ' + Math.round(a.dur) : '') + (a.hx !== undefined ? ', ' + Math.round(Math.hypot(a.x - a.hx, a.y - a.hy)) + ' px from its spot' : '')); if (a.x !== undefined && (!isFinite(a.x) || !isFinite(a.y))) note('aircraft ' + a.k + ' at NaN'); if (a.evac) W.evac = Math.max(W.evac, 1); }
      for (const p of CIV.V) if (p.t > 240 && !p.dead) note('civilian on the map over 4 minutes' + (p.sq ? ' (with a squad)' : ''));
      for (const e of G.enemies) { if (e.alive && (!isFinite(e.x) || !isFinite(e.y))) note(e.type + ' at NaN'); if (e.svd) W.svd = Math.max(W.svd, 1); }
      if ((G.snipers || []).length) W.snip = 1;
      for (const s of G.snipers || []) for (const m of s.men) if (m.alive && (!isFinite(m.x) || !isFinite(m.y))) note('sniper at NaN');
    }
    return r; };
  return 1; })()`)"""
GAMES = [(20, 1), (24, 1), (29, 1), (14, 2), (23, 2), (26, 3)] if len(sys.argv) < 2 else [tuple(map(int, g.split(':'))) for g in sys.argv[1:]]
F = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for li, sd in GAMES:
        c = b.new_context(viewport={'width': 1280, 'height': 720}); c.add_init_script('window.requestAnimationFrame = () => 0;')
        pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(900000)
        pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); pg.wait_for_timeout(700); pg.evaluate(HOOK)
        try: r = pg.evaluate(JS, [li - 1, sd, 0.9])
        except Exception as ex: r = {'end': 'EXC', 'err': str(ex)[:160]}
        W = json.loads(pg.evaluate("() => __TD.ev(`JSON.stringify(window.__CW)`)"))
        stall = pg.evaluate("() => __TD.ev(`window.__STALL ? JSON.stringify(window.__STALL).slice(0, 300) : ''`)")
        bad = list(W['bad']) + ['page error: ' + e for e in errs]
        if stall: bad.append('watchdog withdrew stragglers: ' + stall)
        if r.get('end') not in ('win', 'lose'): bad.append('game ended ' + str(r.get('end')) + ' ' + str(r.get('err', '')))
        print(f"  {'ok  ' if not bad else 'FAIL'}  mission {li} seed {sd}: {r.get('end')} {r.get('lives')} lives; trees {W['fell']}, villagers {W['vill']}, evac {W['evac']}, US snipers {W['snip']}, SVD {W['svd']}" + ('' if not bad else ' | ' + '; '.join(bad)), flush=True)
        F += bad; c.close()
    b.close()
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
