"""The British Lynx (07zzc_lynx.js; James, 28 Dec): it lands a Milan team ahead of the tanks, covers it with TOW, picks it up again, and
leaves it to fight on alone when a Shilka drives it off.

    python3 test/lynx.py            (build first: ./build.sh)
"""
from fgpaths import ROOT, CHROME
import os, sys
from playwright.sync_api import sync_playwright

PAGE = 'file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')
HELP = r"""window.Y = {
  start(li = 20) { loadLevel(li, 7); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.wx = 'clear'; G.countdown = 1e9; G.wave = 2; G.civ = []; G.t = 60; UNL = unlockedAt(li); for (const f of [...UNL.feat]) if (f !== 'lynx') UNL.feat.delete(f); },
  tanks(n = 4, hp = 520, k = 't72', d = 260) { const E = []; for (let i = 0; i < n; i++) { const e = spawnEnemy(k, 0, d - i * 26); e.hp = e.max = hp; e.vis = true; E.push(e); } return E; },
  run(s, f, fps = 30) { for (let i = 0; i < s * fps; i++) { G.countdown = 1e9; G.lives = 20; G.spawning = false; for (const e of G.enemies) e.vis = true; update(1 / fps); if (f && f()) return (i + 1) / fps; } return null; },
  heli: () => G.air.find(a => a.k === 'lynx'),
};"""
C = {}
C['opens in mission 21, with its words and pictures'] = r"""() => { const F = []; if (firstLevelWith('feat', 'lynx') !== 20) F.push('opens in mission ' + (firstLevelWith('feat', 'lynx') + 1)); if (!FEAT_NAME.lynx || !HINT_TXT.lynx || !AIR_ID.lynx || !STRIKE_N.lynx || !SPR.lynx || !ROTORS.lynx) F.push('something is missing');
  Y.start(19); Y.tanks(); if (Y.run(12, () => Y.heli())) F.push('it comes in mission 20'); return F; }"""
C['lands the team, covers it with TOW and takes both men home'] = r"""() => { const F = []; let runs = 0, home = 0;
  for (const seed of [1, 2, 3]) { Y.start(); for (let i = 0; i < seed; i++) Math.random(); Y.tanks(4, 520); const at = Y.run(6, () => Y.heli()); if (at === null) { F.push('never came'); continue; } const a = Y.heli(), T = a.team; let d = 1e9, milan = 0, tow = 0, seen = new Set(), set = false; const st = [];
    Y.run(110, () => { if (st[st.length - 1] !== a.st) st.push(a.st); if (T.st === 'set') set = true; for (const p of G.proj) if (!seen.has(p)) { seen.add(p); if (p.milan) milan++; if (p.towBy) tow++; } return !G.air.includes(a); }); runs++;
    if (!set) F.push('the team never set up: ' + st); if (!milan) F.push('no Milan fired'); if (!tow) F.push('no TOW fired'); if (T.kills < 2) F.push('only ' + T.kills + ' kills'); if (st.slice(0, 5).join() !== 'in,land,cover,fetch,wait') F.push(st.join()); if (st[st.length - 1] !== 'out') F.push('did not go home'); home += a.got || 0; if (G.lynxTeam) F.push('the team is still there'); }
  if (home < runs * 2 - 1) F.push(home + ' men of ' + runs * 2 + ' came home'); return F; }"""
C['a team is never set down across a stream from its post, and does not wait on the bank'] = r"""() => { const F = []; let n = 0, across = 0; for (let li = 10; li < LEVELS.length; li++) { Y.start(li); if (!RIVERP) continue; for (let x = 80; x < WW - 80; x += 24) for (let y = 80; y < WH - 80; y += 24) { if (wetD(x, y) < 26 || wetD(x, y) > 60 || blockedAt(x, y)) continue; const [X, Y2] = lynxPad(x, y, 0); n++; if (X === x - 40 && Y2 === y) continue; let w = 0; for (let t = 0; t <= 1; t += .05) if (wetD(x + (X - x) * t, y + (Y2 - y) * t) <= 0) w = 1; across += w; } }
  if (n < 50) F.push('only ' + n + ' places looked at'); if (across) F.push(across + ' of ' + n + ' landing places are over the water from the post');
  Y.start(20); const S = { P: PATHS[0], d: 700, s: 1, x: 640, y: 360 }; lynxLaunch(S); const a = Y.heli(), T = G.lynxTeam; a.st = 'cover'; T.st = 'run'; const m = T.men; for (const q of m) { q.x = 560; q.y = 360; } T.x = 5000; for (let i = 0; i < 60 * 9 && T.st === 'run'; i++) { for (const q of m) q.x = 560; updMilanPair(T, 1 / 60); } if (T.st === 'run') F.push('they stand there for ever'); return F; }"""
C['lands on dry, clear ground well ahead of the tanks, on every map'] = r"""() => { const F = []; let none = 0; for (let li = 10; li < LEVELS.length; li++) { Y.start(li); Y.tanks(); const S = lynxSpot(); if (!S) { none++; continue; } const n = Math.min(...G.enemies.map(e => dist(e.x, e.y, S.x, S.y))); if (n < 200) F.push('m' + (li + 1) + ' lands ' + Math.round(n) + ' from a tank'); if (wetD(S.x, S.y) < 20 || blockedAt(S.x, S.y)) F.push('m' + (li + 1) + ' lands in water or a wood'); } if (none > 2) F.push('no landing place on ' + none + ' maps'); return F; }"""
C['a Shilka drives it off, and the team fights on until it comes back'] = r"""() => { const F = []; Y.start(); Y.tanks(3, 4000); Y.run(6, () => Y.heli()); const a = Y.heli(), T = a.team; if (Y.run(25, () => T.st === 'set' && a.st === 'cover') === null) return ['never set up'];
  a.hp = 0; Y.run(.2); if (a.st !== 'out') F.push('it stayed: ' + a.st); if (!lynxOut(T) || lynxMen(T).length !== 2) F.push('the team went with it'); const n = T.n; if (Y.run(12, () => T.n < n) === null) F.push('the team stopped firing');
  G.enemies = []; if (Y.run(60, () => { const b = Y.heli(); return b && b !== a; }) === null) return F.concat('it never came back'); const b = Y.heli(); if (Y.run(40, () => b.got === 2) === null) F.push('it did not pick them up: ' + b.st + ' ' + T.st); return F; }"""
C['the team can be killed, by fire and by blast, and then it is gone'] = r"""() => { const F = []; Y.start(); Y.tanks(3, 9000); Y.run(6, () => Y.heli()); const a = Y.heli(), T = a.team; if (Y.run(25, () => T.st === 'set') === null) return ['never set up']; a.hp = 0; Y.run(.2);
  const h0 = T.men[0].hp; for (const e of G.enemies) e.alive = false; G.enemies = []; const e = spawnEnemy('bmp', 0, 200); const w = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [T.x + Math.cos(i * .785) * 60, T.y + Math.sin(i * .785) * 60]).find(q => !BLD.blocks(...q, T.men[0].x, T.men[0].y)); if (!w) return ['no clear place']; for (const [k, v] of [['x', w[0]], ['y', w[1]]]) Object.defineProperty(e, k, { get: () => v, set() { }, configurable: true }); e.hp = e.max = 1e6; T.n = 0; Y.run(4); if (!(T.men[0].hp < h0)) F.push('a BMP beside them does no harm');
  hurtFriendly(T.x, T.y, 60, 1e4); Y.run(.2); if (G.lynxTeam) F.push('they survived a direct hit'); if (Y.heli() && Y.heli() !== a) F.push('it came for nobody'); return F; }"""
C['it does the same at 20 and at 60 pictures a second'] = r"""() => { const F = [], N = {}; for (const fps of [20, 60]) { Y.start(); Y.tanks(4, 2500); Y.run(6, () => Y.heli(), fps); const a = Y.heli(), T = a.team; Y.run(120, () => !G.air.includes(a), fps); N[fps] = LYNX.tow - a.tow; if (T.n > 1) F.push(fps + ' fps: Milan ' + T.n + ' left'); } if (Math.abs(N[20] - N[60]) > 3) F.push('TOWs fired ' + JSON.stringify(N)); return F; }"""
C['drawing it never rolls the dice, and fired tubes show'] = r"""() => { const F = [], M = Math.random; Y.start(); Y.tanks(); Y.run(6, () => Y.heli()); const a = Y.heli(), T = a.team; let n = 0; try { for (const st of ['in', 'land', 'cover', 'wait']) for (const ts of ['run', 'set']) for (const z of [1, 4]) { a.st = st; T.st = ts; a.x = T.x + 60; a.y = T.y; for (const m of T.men) { m.x = T.x; m.y = T.y; } setZoom(z); camCentre(T.x, T.y); Math.random = () => { n++; return M(); }; renderWorld(); Math.random = M; } } finally { Math.random = M; setZoom(1); } if (n) F.push(n + ' rolls');
  const pic = tow => { const cv = mkCanvas(80, 80), c = cv.getContext('2d'); drawTowTubes(c, { tow, ang: 0 }, 40, 40); const d = c.getImageData(0, 0, 80, 80).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k; }; if (pic(8) !== 0 || !(pic(7) > 0) || !(pic(5) > pic(7))) F.push('tubes ' + [pic(8), pic(7), pic(5)]); return F; }"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(viewport={'width': 1280, 'height': 720}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script('window.requestAnimationFrame = () => 0;'); pg.goto(PAGE); pg.wait_for_timeout(1000)
    pg.evaluate('(s) => __TD.ev(s)', HELP); bad = 0
    for k, f in C.items():
        if len(sys.argv) > 1 and sys.argv[1] not in k: continue
        try: r = pg.evaluate('(s) => __TD.ev(`(${s})()`)' if '`' not in f else '(s) => __TD.ev("(" + s + ")()")', f)
        except Exception as e: r = [str(e)[:500]]
        bad += bool(r); print('ok  ' if not r else 'FAIL', k, *(['\n      ' + '\n      '.join(map(str, r[:6]))] if r else []))
    if len(sys.argv) < 2:   # every line the helicopter and the team can say is recorded (voice/common17.js)
        import re
        src = open(os.path.join(ROOT, 'src', '07zzc_lynx.js'), encoding='utf8').read(); src = re.sub(r'/\*.*?\*/|//.*', '', src); L = [s for s in re.findall(r"'([^'\n]*)'", src[src.index('function lynxLaunch'):]) if re.search(r'^[A-Z].*[.!]$', s) and not s.startswith('Works on')]
        vp = b.new_page(); vp.goto(PAGE.replace('fulda-gap-86.html', 'voices/index.html')); vp.wait_for_timeout(800); vp.evaluate("() => __TD.ev(`VOX.load('common17'); for (const c of VOX_PACKS.filter(p => p.startsWith('common'))) VOX.load(c); 1`)"); vp.wait_for_timeout(3000)
        r = vp.evaluate("(L) => { window.__L = L; return __TD.ev(`__L.filter(t => !['KINGFISHER', 'BUGLE', 'BLACKHORSE'].some(f => VOX.plan(t, VOX.voiceFor(f))))`); }", L); r = r if len(L) >= 20 else r + [f'only {len(L)} lines found']
        bad += bool(r); print('ok  ' if not r else 'FAIL', 'its radio lines are recorded', len(L), *r[:6])
    b.close()
print('ERRS', errs[:3]); print('PASS' if not bad and not errs else 'FAIL'); raise SystemExit(1 if bad or errs else 0)
