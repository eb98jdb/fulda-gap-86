"""Ground poisoned by a nuclear weapon (James, 31 Dec: "if a unit is destroyed by a nuke, that's permanently irradiated and can't be rebuilt"; src/07zzq_hot.js):

    python3 test/hot.py [word]     only the scenarios with that word in their name; "voices" checks the recording
"""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
from scenlib import run
SCEN = {}
START = r"""const F = [], ok = (c, m) => { if (!c) F.push(m); }, say = [];
  const start = (li, s = 7) => { loadLevel(li, s); newGame(); UNL = unlockedAt(li); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.forecast = G.forecast.map(() => 'clear'); G.civ = []; G.supply = 1e6; G.wave = 1; G.towers = []; G.enemies = []; G.xsov = null; G.hoverPlan = null; G.spawning = true; G.f15cd = 1e9; G.sairT = 1e9; G.bearN = 9; G.ramx = { on: false }; G.lives = 99; say.length = 0; };
  const _say = RADIO.say.bind(RADIO); RADIO.say = (f, x, o) => { say.push(x); return _say(f, x, o); };
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { G.spawning = true; G.f15cd = Math.max(G.f15cd, 1e8); update(1 / 30); if (f && f(i / 30)) return i / 30; } return -1; };
  const fill = (K, n = SLOTS.length) => { for (let i = 0; i < n && i < SLOTS.length; i++) { const t = build(i, K[i % K.length]); if (t) { upgrade(t); upgrade(t); } } for (const t of G.towers) { syncTowerHp(t); t.thp = t.tmax; } };
  const kh = () => (G.moskits || []).find(m => m.K === KH15), fire = () => { launchBlackjack(); return run(12, () => kh()); };
  const bf = () => G.air.find(a => a.k === 'tu22m'), jack = () => G.air.find(a => a.k === 'tu160');
  const station = (k, x) => { G.navyPlan = { gun: null, amphib: null }; G.ships = []; const S = spawnShip(k); S.x = S.stX = x; S.y = laneY(x); S.st = 'station'; S.stT = 0; return S; };
"""


BLASTS = r"""  const B = { "the Bear's bomb": (x, y) => detonateTsar(x, y), "the Blackjack's missile": (x, y) => detonateTsar(x, y, KH15), 'the B-1B': (x, y) => detonateNuke(x, y), 'the SADM': (x, y) => detonateSADM(x, y) };
"""
SCEN['every nuclear weapon closes the sites of the positions it destroys, and only those'] = '() => { ' + START + BLASTS + r"""
  for (const k in B) { start(27); fill(['th', 'arty', 'trench', 'ce']); const gap = G.towers.pop().slot, L = G.towers.slice(), a = L[0]; B[k](a.x, a.y); const lost = L.filter(t => !G.towers.includes(t)); ok(lost.length > 0, k + ' destroyed nothing'); G.supply = 1e6;
    for (const t of lost) ok(slotHot(t.slot) && !build(t.slot, 'trench'), k + ': built again on site ' + t.slot); ok(Object.keys(G.hot || {}).length === lost.length, k + ': ' + Object.keys(G.hot || {}).length + ' closed, ' + lost.length + ' lost'); ok(G.supply === 1e6, k + ' charged for it'); ok(build(gap, 'trench'), k + ': an untouched site is closed');
    const l = G.towers[0]; sell(l); ok(build(l.slot, 'trench'), k + ': a survivor that was sold left a closed site'); }
  return F; }"""
SCEN['it lasts to the end of the battle and not into the next; a gun or a bomb leaves the site open'] = '() => { ' + START + r"""
  start(27); const t = build(0, 'trench'); detonateTsar(t.x, t.y); run(120); G.supply = 1e6; ok(!build(0, 'trench'), 'open again after two minutes'); ok(say.includes(HOT_SAY), 'no radio'); newGame(); G.supply = 1e6; ok(!slotHot(0) && build(0, 'trench'), 'still closed in the next battle'); destroyTower(slotTower(0), false); ok(build(0, 'trench'), 'closed by an ordinary loss'); return F; }"""
SCEN['a tap on a closed site opens no menu and says why'] = '() => { ' + START + r"""
  start(27); const t = build(0, 'trench'); detonateTsar(t.x, t.y); run(1); G.floaters = []; G.hintQ = []; UI.hits = []; setZoom(1); camCentre(t.x, t.y); onClick(sX(t.x), sY(t.y)); ok(!G.menu, 'a menu opened'); ok(G.floaters.some(f => /IRRADIATED/.test(f.text)), 'no word of why'); return F; }"""
SCEN['draws the tape and the sign at every zoom without dice'] = '() => { ' + START + r"""
  start(27); const t = build(0, 'trench'); detonateTsar(t.x, t.y); run(40); QUAL.lv = 0; for (const z of [.6, 1, 2, 8]) { setZoom(z); camCentre(t.x, t.y); let k = 0, n = 0; const a = drawHotSlot, b = drawImgC, r = Math.random; drawHotSlot = (...q) => { k++; Math.random = () => { n++; return r(); }; try { a(...q); } finally { Math.random = r; } }; let s = 0; drawImgC = (c, im, ...q) => { if (im === SPR.hotSign) s++; return b(c, im, ...q); }; try { renderWorld(); HD.flush(); renderWorld(); } finally { drawHotSlot = a; drawImgC = b; } ok(k && s && !n, 'zoom ' + z + ': ' + [k, s, n]); }
  ok(SPR.hotSlot.hd && SPR.hotSign.hd, 'no close-up picture'); return F; }"""

LINES = r"""(() => { const v = VOX.voiceFor('BLACKHORSE 6'); return !v || !VOX.plan(HOT_SAY, v) ? [[v, HOT_SAY]] : []; })()"""

def silent():
    """The line it brings that nobody has recorded: they come from tables, so test/silent.py does not see them."""
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(); pg.add_init_script('window.requestAnimationFrame = () => 0;')
        pg.goto(f'file://{ROOT}/out/voices/index.html'); pg.wait_for_timeout(600)
        n = pg.evaluate("() => __TD.ev(`(() => { const C = VOX_PACKS.filter(p => p.startsWith('common')); for (const p of C) VOX.load(p); return C.length; })()`)")
        for _ in range(150):
            pg.wait_for_timeout(100)
            if pg.evaluate("() => __TD.ev(`VOX_PACKS.filter(p => p.startsWith('common') && VOX.packs[p] === 1).length`)") == n: break
        pg.wait_for_timeout(1500); L = pg.evaluate('(s) => __TD.ev(s)', LINES); b.close(); return L


if __name__ == '__main__':
    part = sys.argv[1] if len(sys.argv) > 1 else ''
    bad = silent() if part in ('', 'voices') else []
    if part == 'voices' and '--json' in sys.argv: print(json.dumps(sorted({tuple(x) for x in bad}), ensure_ascii=False)); sys.exit()
    for x in bad: print('  FAIL  not recorded:', *x)
    if part == 'voices' or bad: print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
    run('hot', {k: v for k, v in SCEN.items() if part in k})
