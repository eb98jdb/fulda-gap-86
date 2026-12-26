"""No text behind other text (James, 23 Dec: "a deep check for text going behind other text"). test/textover.js notes
everything the game draws in a frame; this tours the menus, the battle screen with everything open at once (mouse and touch),
the training, the end screens and a few seconds of real fighting, and fails if any text is drawn over other text or is
partly covered by a later panel.

    python3 test/textover.py [page.html]      (build first: ./build.sh)
"""
import os, sys
from concurrent.futures import ThreadPoolExecutor
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
PAGE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else f'{ROOT}/out/fulda-gap-86.html'
REC = open(f'{ROOT}/test/textover.js', encoding='utf8').read()
# look(name): settle for three frames (panels and labels place themselves by where the others were last frame), then check one
HELP = r"""(() => { window.__F = {}; window.__n = 0; const nm = s => s.replace(/\d+/g, '#');
  window.look = st => { __n++; for (let i = 0; i < 3; i++) draw(); for (const o of textOver()) { if (o.kind === 'PICTURE') continue; const k = o.kind + ' "' + nm(o.a).slice(0, 50) + '" ' + (o.kind === 'TEXT' ? 'under "' + nm(o.b).slice(0, 50) + '"' : 'cut by the panel at ' + o.b); if (!__F[k]) __F[k] = st + ' at ' + o.at.map(Math.round); }
    if (FAULTS.last) { __F['FAULT ' + FAULTS.last] = st; FAULTS.last = null; } };
  window.fight = li => { if (LV !== li || !G) loadLevel(li, 5); newGame(); SCREEN = 'play'; G.supply = 1e5; G.hintQ = []; G.cards = []; UI.aar = false; UI.hover = null; UI.mx = -1; UI.radioLog = false; UI.touch = false; HINTS_OFF = false; QUAL.tick = () => {}; UNL = unlockedAt(LAST); };
  window.army = () => ['trench', 'arty', 'th', 'aa', 'ce', 'dz', 'th', 'trench'].map((ty, i) => { const t = build(i, ty); if (t) { upgrade(t); upgrade(t); } return t; });
  window.point = (x, y) => { UI.mx = x; UI.my = y; UI.hover = null; };
  window.at = h => { point(h.cx || h.x + h.w / 2, h.cy || h.y + h.h / 2); };
  window.away = () => { UI.mx = -1; UI.hover = null; };
  return 1; })()"""
T = {}
T['menus'] = r"""for (const st of [0, 3]) for (const v of [false, true]) { PROGRESS.stars.fill(st); PROGRESS.cs = st ? Object.assign(PROGRESS.cs || {}, { played: 1 }) : null; UI.volOpen = v; titleInit('title'); look('title'); } UI.volOpen = false; PROGRESS.cs = null;
  for (const sp of [null, 'roster', 'endless']) { titleInit('select'); UI.sp = sp; UI.codeMsg = { txt: 'That code does not match a mission', t: performance.now() }; look('campaign ' + sp); } UI.sp = null; UI.codeMsg = null;
  for (const li of [0, 12, LAST]) { selectLevel(li); look('briefing ' + (li + 1)); }
  { const all = n => Object.fromEntries(Object.values(STRIKE_N).slice(0, 12).map((k, i) => [k, n - i * n / 20])), by = n => Object.fromEntries(KILL_ORDER.map((k, i) => [k, n - i * n / 40])), fav = [1, 2, 3, 4, 5].map(i => ({ call: 'STEEL RAIN ' + i, name: TDEF.arty.br.B.name5, kills: 1240 - i, dealt: 905000, rank: 'Hardened', m: 29 }));
    for (const dmgN of [3, 14]) { PROGRESS.cs = { played: 14, won: 12, lost: 2, kills: 16120, dmg: 9210344, dmgN, killsBy: by(9000), dmgBy: by(990000), killsW: all(5800), dmgW: all(4980000), built: { trench: 160 }, abil: { a10: 130 }, calls: { 'KH-11 + Photo Interpreters': 131 }, combos: 210, comboKills: 900, best: { n: 14, src: 'B-52 Arc Light', m: 12 }, livesLost: 80, secs: 21000, nukes: 1, fav, favD: fav, missions: {} };
      SCREEN = 'report'; for (const d of [true, false]) { REP.dmg = d; look('full campaign report ' + d + dmgN); } } PROGRESS.cs = null; }
  SCREEN = 'report'; look('campaign report'); UI.medals = true; look('medal cabinet'); UI.medals = false;"""
T['lessons'] = r"""for (const done of [false, true]) { PROGRESS.lessons = done ? Object.fromEntries(LESSONS.map(L => [L.k, true])) : {}; PROGRESS.stars.fill(done ? 2 : 0); LES.open(); look('list of lessons'); }
  for (const tch of [false, true]) for (const L of LESSONS) for (const live of [false, true]) { UI.touch = tch; LES.stage(L); G.les.live = G.les.st.live = live; { const q = pathAt(PATHS[0], 300); G.les.st.road = [q.x, q.y]; } if (live) G.les.step = L.live || 0; UI.mx = -1;
    for (let q = 0; G.les && !G.les.end && q < 20; q++) { const l = G.les, s = l.L.steps[l.step]; l.t = 2; draw(); for (let i = 0; i < 40 && LES.frozen(); i++) LES.frame(1 / 30); if (G.les !== l || l.end) break; l.t = 2; look((live ? 'live ' : '') + 'lesson ' + L.k + ' step ' + l.step);
      if (/^br/.test(((UI.prev.find(h => h.id === 'brA')) || {}).id || '') && s.ok) { upgrade(l.st.tw, 'A'); G.menu = null; } else if (!s.next && !s.run) { const a = LES.lit(); if (a) onClick(a[0], a[1]); if (l.step === L.steps.indexOf(s)) { if (a && UI.touch) { draw(); const b = LES.lit(); b && onClick(b[0], b[1]); } } }
      if (G.les === l && L.steps[l.step] === s && !l.end) LES.next(); }
    if (G.les && G.les.end) { G.les.t = 2; look((live ? 'live ' : '') + 'lesson ' + L.k + ' rule'); } G.les = null; } UI.touch = false; PROGRESS.stars.fill(0);"""
T['aiming'] = r"""fight(12); army();
  for (const tch of [false, true]) { UI.touch = tch; for (const lv of [1, 3]) { for (const k in G.abilLv) G.abilLv[k] = Math.min(lv, abMax(k));
    for (const id of ABIL_ORDER) { if (!has('abil', id) || ABIL[id].auto || ABIL[id].instant) continue; G.aim = id;
      for (const [x, y] of [[640, 300], [640, 540], [180, 150], [1120, 90]]) { point(x, y); G.aimAt = tch ? { x: wX(x), y: wY(y) } : null; G.speed = 2; G.thermT = y > 500 ? 20 : 0; look((tch ? 'touch' : 'mouse') + ' aiming ' + id + lv); }
      G.thermT = 0; const b = UI.prev.find(h => h.id === 'ab_' + id); if (b) { G.aimAt = null; at(b); look('pointing at ' + id + lv); } } } G.aim = null; G.aimAt = null; away(); }
  G.speed = 1; const tr = G.towers.find(t => t.type === 'trench'), ce = G.towers.find(t => t.type === 'ce'); G.rally = tr; for (const [x, y] of [[300, 300], [640, 500]]) { point(x, y); look('rally point'); } G.rally = null;
  G.ceSel = { t: ce, k: 'teeth' }; camCentre(ce.x, ce.y); for (const [x, y] of [[300, 300], [640, 360], [900, 300], [640, 575]]) { point(x, y); look('siting obstacles'); } G.ceSel = null; away();"""
T['positions'] = r"""for (const ty of ['trench', 'arty', 'aa', 'th', 'ce', 'dz']) for (const br of ['A', 'B']) { fight(12); G.floaters = []; const si = { trench: 2, arty: 7, aa: 5, th: SLOTS.length - 1, ce: 3, dz: 4 }[ty], t = build(si, ty) || build(si + 1, ty); if (!t) continue;
    for (let lv = 1; lv <= (ty === 'dz' ? 3 : 5); lv++) { if (lv > 1) upgrade(t, t.branch || br); camCentre(t.x, t.y); if (lv === 4 && t.tmax) t.thp = t.tmax * .4; G.floaters = []; G.menu = { kind: 'tower', tower: t }; look(ty + br + lv + ' menu');
      const I = menuItems().items, S = {}; for (const i of I) { const k = i.dx + ',' + i.dy; if (S[k]) __F[ty + ' level ' + lv + ': ' + i.id + ' is on top of ' + S[k]] = 'menu'; S[k] = i.id; }
      UI.touch = true; for (const i of I) { UI.armed = i.id; look(ty + br + lv + ' tapped ' + i.id); } UI.armed = null; UI.touch = false;
      if (lv === 3) { const U0 = UNL; UNL = Object.assign({}, UNL, { branches: new Set() }); look(ty + ' with both branches locked'); UNL = U0; } } }"""
T['battle'] = r"""fight(20); army(); camCentre(700, 400); HINTS.add('flank'); if (G.hintQ[0]) Object.assign(G.hintQ[0], { t: 1, held: true, life: 999 }); G.cards = ['t72', 'hind'].map(k => ({ type: k, t: 99, age: 0 })); G.speed = 2; look('manual and threat cards');
  for (const [x, y] of [[1000, 180], [1100, 200], [340, 90], [100, 600], [1060, 640], [640, 300], [640, 304]]) G.floaters.push({ x: wX(x), y: wY(y), y0: wY(y), text: 'POSITION ' + x, col: '#fff', t: .1, life: 9, size: 20, sum: 0 }); look('floating messages beside the panels');
  G.hintQ[0].t = 998.7; look('manual fading over the map'); G.floaters = []; G.hintQ = [];
  G.paused = true; for (const g of [false, true]) { UI.gfxOpen = g; look('paused'); } G.paused = false; UI.gfxOpen = false; G.cards = [];
  G.satT = 30; G.sigint = { wave: G.wave + 1, t: 30, lines: ['North road: 24 dismounts, 12 T-80s, 8 BMPs, 4 Shilkas', 'South road: 14 dismounts, 9 T-72s, 3 Hinds'] }; for (const l of [2, 3]) { G.abilLv.sat = l; look('satellite ' + l); }
  startWave(); for (let i = 0; i < 30 * 16; i++) update(1 / 30); HINTS_OFF = true; G.hintQ = []; G.cards = []; G.satT = 30; look('satellite over a wave'); G.tr1T = 20; look('satellite and TR-1'); UI.radioLog = true; look('radio log'); UI.radioLog = false; G.tr1T = 0;
  for (const [x, y] of [[300, 300], [900, 500], [1500, 800], [WW - 200, 400]]) { camCentre(x, y); look('map at ' + x + ',' + y); } G.satT = 0;
  const e = spawnEnemy('boss', 0, 300); G.boss = e; G.banner = { t: 1, text: 'WAVE 12', sub: 'ARMOUR AND THE COMMAND TANK' }; G.medalPop = [{ M: MEDALS[0], t: 2 }, { M: MEDALS[1], t: 0 }]; look('boss, banner and decoration');"""
T['ends'] = r"""for (const li of [0, 13, LAST]) for (const r of ['win', 'lose']) { fight(li); G.lives = r === 'win' ? 14 : 0; G.stars = 2; for (const [i, k] of KILL_ORDER.entries()) if (i % 2) G.killsBy[k] = 3 + i * 5; G.kills = 230;
    for (const [i, ty] of ['trench', 'arty', 'th', 'aa', 'ce', 'dz'].entries()) { const t = build(i, ty); if (t) { t.kills = 90 - i * 9; t.dealt = 95000 - i * 9000; t.rank = i % 4; } }
    { const L = G.towers.slice(); G.lostPos = [L[1]]; G.sold = [L[3]]; G.towers = L.filter((t, i) => i !== 1 && i !== 3); G.civDead = 2; G.dmgAll = 1234567; }
    SCREEN = r; makePaper(r); G.paper.t = 9; look('newspaper ' + (li + 1)); G.paper.closed = true; look(r); G.waveLog = WAVES.map((w, i) => ({ killsStart: i * 12, dmgStart: i * 91000, livesStart: Math.max(0, 20 - i) }));
    UI.aar = true; REP.dmg = true; look('after-action report, damage'); REP.dmg = false; look('after-action report'); for (const h of UI.prev.filter(h => /^aarw/.test(h.id || '')).filter((h, i) => i % 5 === 0)) { at(h); look('after-action report, wave card'); } away(); UI.aar = false; }"""


def tour(name):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME); c = b.new_context(viewport={'width': 1280, 'height': 720}); c.add_init_script('window.requestAnimationFrame = () => 0;')
        pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append('page error ' + str(e)[:160])); pg.goto('file://' + PAGE); pg.wait_for_timeout(600)
        ev = lambda s: pg.evaluate('s => __TD.ev(s)', s); ev(REC); ev(HELP); ev('renderWorld = () => {}; 1')   # only the text matters here, and the map picture is the slow part
        ev('(() => {' + T[name] + '})()'); r = pg.evaluate('() => [window.__F, window.__n]'); b.close()
        return name, r[1], [f'{v}: {k}' for k, v in r[0].items()] + errs


if __name__ == '__main__':
    bad = 0
    with ThreadPoolExecutor(2) as ex:
        for name, n, F in ex.map(tour, T):
            print(f'  {name:<10} {n} screens, {len(F)} problems'); bad += len(F)
            for f in F[:12]: print('    -', f)
    print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
