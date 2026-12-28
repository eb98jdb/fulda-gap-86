"""The lessons (07f_lessons.js): each one can be finished in practice, and each comes up by itself in its own mission,
stops the battle, takes only the tap it asks for, plays once, and leaves its subject to the field manual if it never comes up.
Played through the real click handler, by mouse and by touch.

    python3 test/lessons.py [rules] [a10 ...]      (build first: ./build.sh)
"""
import os, sys
from concurrent.futures import ThreadPoolExecutor
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
PAGE = f'file://{ROOT}/out/fulda-gap-86.html'
KEYS = ['trench', 'up', 'wave', 'arty', 'th', 'aa', 'a10', 'spec', 'fow']
HELP = r"""(() => { window.F = [];
  window.show = () => { draw(); draw(); };
  window.press = id => { show(); const h = UI.prev.find(q => q.id === id); if (!h) { F.push('no button ' + id); return; } onClick(h.r ? h.cx : h.x + h.w / 2, h.r ? h.cy : h.y + h.h / 2); };
  /* play the lesson on screen to its last card. A wrong tap first, on every step that asks for one */
  window.follow = name => { let last = -1, tries = 0, seen = [];
    for (let i = 0; i < 30 * 60 && G.les && !G.les.end; i++) { const l = G.les, s = l.L.steps[l.step];
      if (l.step !== last) { last = l.step; tries = 0; seen.push(last); show(); }
      if (LES.frozen() && l.t > .9) { show();
        if (s.next) press('les_next');
        else if (s.tags && G.supply < towerCost('trench', 4, 'A')) press('les_later');
        else { const a = LES.lit(); if (!a) { if (++tries > 90) { F.push(name + ': nothing lit in step ' + l.step); return seen; } }
          else { if (!tries++) { const was = [l.step, !!G.menu, G.aim, G.towers.length].join(); onClick(a[0] > 640 ? 330 : 1040, 640); playSteps(1 / 30); if (G.les !== l || [l.step, !!G.menu, G.aim, G.towers.length].join() !== was) F.push(name + ': a tap outside the light did something in step ' + l.step); }
            if (a[1] < 0 || a[1] > LH || a[0] < 0 || a[0] > LW) F.push(name + ': the light is off the screen in step ' + l.step);
            const b = s.ok && UI.prev.find(h => h.id === 'brA'); onClick(b ? b.cx : a[0], b ? b.cy : a[1]); UI.mx = -1;
            if (tries > 12) { F.push(name + ': stuck in step ' + l.step + ' ' + JSON.stringify([a, G.aim, G.aimAt, wx().name, (hitAt(a[0], a[1]) || {}).id])); return seen; } } } }
      const e = G.enemies[0], ex = e && e.x, t = G.t, fz = LES.frozen(); playSteps(1 / 30); if (fz && (G.t !== t && LES.frozen())) F.push(name + ': the battle ran on behind the card'); }
    if (!G.les || !G.les.end) F.push(name + ': never finished, step ' + (G.les ? G.les.step : 'gone')); return seen; };
  return 1; })()"""
# what the player has done before each lesson can come up in a real battle
LIVE = {
  'trench': '',
  'up': "build(lesAt(.5, 100), 'trench');",
  'wave': "const t = build(lesAt(.5, 100), 'trench'); upgrade(t);",
  # no supply at all: headquarters pays for the first one of each (a spender was never taught, build 189)
  'arty': "const t = build(lesAt(.5, 100), 'trench'); upgrade(t); broke = true;",
  'th': "build(lesAt(.5, 100), 'trench'); broke = true;",
  'aa': "PROGRESS.lessons.a10 = true; build(lesAt(.5, 100), 'trench'); broke = true;",
  # clear skies: the forecast is random, and fog on wave 5 grounds the A-10, so about 1 battle in 10 has no lesson ('rules' tests the fog)
  'a10': "PROGRESS.lessons.aa = true; G.forecast.fill('clear'); ",
  'spec': "const t = build(lesAt(.5, 100), 'trench'); upgrade(t); upgrade(t); G.supply = 300; ",
  'fow': "build(lesAt(.6, 100), 'trench'); ",
}


def run(b, js):
    c = b.new_context(viewport={'width': 1280, 'height': 720}); c.add_init_script('window.requestAnimationFrame = () => 0;'); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
    pg.goto(PAGE); pg.wait_for_timeout(700); ev = lambda s: pg.evaluate('s => __TD.ev(s)', s); ev(HELP)
    info = ev('(() => {' + js + '})()'); return pg, c, ev, info, errs


def job(a):
    try: return play(*a)
    except Exception as ex: return (*a, ['exception: ' + ' '.join(str(ex).split())[:260]])


def play(kind, k):
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME)
        if kind == 'practice':
            for touch in (False, True):
                pg, c, ev, info, errs = run(b, f"UI.touch = {str(touch).lower()}; LES.stage(LES.get('{k}')); const s = follow('practice {k}'); if (!(PROGRESS.lessons || {{}}).{k}) F.push('not marked as done'); if (G.les && G.les.end) {{ show(); if (!UI.prev.some(h => h.id === 'les_go')) F.push('no way on'); if ('{k}' === 'aa' && G.kills !== 1) F.push('the Vulcan missed the Hind'); if ('{k}' === 'arty' && !(lesTower('arty').kills >= 4)) F.push('the guns hit nobody'); }} if (FAULTS.last) F.push(FAULTS.last); return s;")
                out += [f"{'touch' if touch else 'mouse'}: {x}" for x in ev('F') + errs]; c.close()
        elif kind == 'live':
            for seed in (3, 8):
                pg, c, ev, info, errs = run(b, f"""window.__LESSONS = true; UI.touch = {str(seed == 8).lower()}; PROGRESS.lessons = {{}}; const L = LES.get('{k}');
                  let broke = false; const start = () => {{ loadLevel(L.m, {seed}); mulberry; newGame(); G.supply = 600; {LIVE[k]} }}; start(); if ('{k}' === 'spec') {{ G.wave = 0; }}
                  let i = 0; for (; i < 30 * 200 && !(G.les && G.les.k === '{k}'); i++) {{ if (G.les) {{ LES.skip(); }} if (G.t > 3 && G.wave < ('{k}' === 'wave' ? 1 : 3) && waveReady()) startWave(); if ('{k}' === 'wave' && G.wave > 1 && !G.spawning) for (const e of G.enemies.slice()) killEnemy(e); G.lives = 20; if (broke) G.supply = 0; playSteps(1 / 30); }}
                  if (!G.les) return 'never came up'; const at = Math.round(G.t) + 's wave ' + G.wave; const d0 = G.enemies.map(e => e.d).join(); for (let q = 0; q < 20 && LES.frozen(); q++) playSteps(1 / 30); if (LES.frozen() && G.enemies.map(e => e.d).join() !== d0) F.push('the enemy moved behind the card');
                  const s = follow('live {k}'); if (G.les && G.les.end) press('les_go'); if (G.les) F.push('CARRY ON did not close it'); if (!JSON.parse(localStorage.getItem(SAVE_KEY)).lessons.{k}) F.push('not saved'); const t = G.t; for (let q = 0; q < 60; q++) playSteps(1 / 30); if (!(G.t > t + 1)) F.push('the battle did not start again');
                  if (LES.due(L)) F.push('would play twice'); if (FAULTS.last) F.push(FAULTS.last); return 'came up at ' + at + ', steps ' + s;""")
                if info == 'never came up': out.append(f'seed {seed}: never came up')
                else: print(f'      {k} seed {seed}: {info}', flush=True)
                out += [f'seed {seed}: {x}' for x in ev('F') + errs]; c.close()
        else:
            pg, c, ev, info, errs = run(b, r"""const L = LES.get('th'), go = () => { loadLevel(2, 3); newGame(); };
              PROGRESS.lessons = {}; go(); if (LES.due(L)) F.push('on for a test robot'); if (!G.hintQ.some(h => h.title === 'Tank-Hunter Post')) F.push('the manual lost its card with lessons off');
              window.__LESSONS = true; go(); if (!LES.due(L)) F.push('not due in a new campaign'); if (G.hintQ.some(h => h.title === 'Tank-Hunter Post')) F.push('the manual says it as well');
              G.wave = LES.FALL; LES.look(); if (!G.hintQ.some(h => h.title === 'Tank-Hunter Post')) F.push('a lesson that never came up is not left to the manual'); G.supply = 600; G.t = 5; spawnEnemy('bmp', 0, 300).vis = true; LES.look(); if (G.les && G.les.k === 'th') F.push('taught again after the manual'); G.les = null;
              { const card = n => G.hintQ.some(h => h.title === n), at = () => { PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true }; PROGRESS.stars.fill(0); go(); G.supply = 0; spawnEnemy('bmp', 0, 300).vis = true; G.t = 5; LES.look(); };
                at(); if (!G.les || G.supply !== towerCost('th', 1)) F.push('headquarters does not pay for the first tank-hunters'); if (G.les) LES.skip(); if (G.supply !== 0) F.push('skipping the lesson keeps the money'); if (!card('Thick armour needs missiles')) F.push('skipping says nothing at all');
                PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true }; go(); LES.look(); G.les = null; if (PROGRESS.lessons.th !== 'owed') F.push('a lesson not yet had is not owed'); PROGRESS.stars[2] = 2; if (!LES.due(LES.get('th'))) F.push('a missed lesson is lost once the mission is won');
                loadLevel(3, 3); newGame(); spawnEnemy('bmp', 0, 300).vis = true; G.t = 5; LES.look(); if (!G.les || G.les.k !== 'th') F.push('a missed lesson does not come up in the next mission'); G.les = null;
                PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true }; PROGRESS.stars.fill(0); go(); WAVES.forEach((w, i) => { WAVES[i] = [[0, 'inf', 1, 1, 0]]; }); G.wave = 1; LES.look(); if (!card('Tank-Hunter Post')) F.push('no BMPs to come, and the manual does not step in'); go();
                PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true, th: true, aa: true, a10: true }; loadLevel(4, 3); newGame(); { G.supply = 1e4; const t = build(lesAt(.5, 200), 'trench'); upgrade(t); upgrade(t); G.supply = 0; G.t = 5; LES.look(); if (!G.les || G.les.k !== 'spec') F.push('no lesson at level 3 without the supply'); else { LES.next(); G.menu = { kind: 'tower', tower: t }; G.les.t = 1; show(); const b = UI.prev.find(h => h.id === 'les_later'); if (!b) F.push('no way to decide later'); else { press('les_later'); if (!G.les.end || t.level !== 3) F.push('deciding later does not end the lesson'); } } G.les = null; } }
              PROGRESS.lessons = {};
              PROGRESS.stars[2] = 1; go(); if (LES.due(L)) F.push('plays in a mission already won'); PROGRESS.stars[2] = 0; HINTS_OFF = true; if (LES.due(L)) F.push('plays with the field manual off'); HINTS_OFF = false;
              PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true }; go(); build(lesAt(.5, 200), 'th'); G.t = 5; LES.look(); if (G.les || PROGRESS.lessons.th !== true) F.push('teaches what he has already done'); if (!G.hintQ.some(h => h.title === 'Thick armour needs missiles')) F.push('built it alone and is told nothing');
              PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true }; go(); G.supply = 600; const e = spawnEnemy('bmp', 0, 300); G.t = 5; e.vis = true; LES.look(); if (!G.les) F.push('no lesson with a BMP on the road'); else { G.les.t = 1; show(); press('les_skip'); if (G.les || !PROGRESS.lessons.th) F.push('SKIP LESSON'); }
              PROGRESS.lessons = { trench: true, up: true, wave: true, arty: true }; go(); G.supply = 600; spawnEnemy('bmp', 0, 300).vis = true; G.t = 5; LES.look(); if (G.les) { G.les.step = 3; G.les.t = 1; G.menu = { kind: 'build', slot: G.les.st.slot }; playSteps(1 / 30); if (G.les.step !== 4) F.push('no step on when the site is open'); cancel(); playSteps(1 / 30); playSteps(1 / 30); if (G.les.step !== 3) F.push('a closed menu leaves it stuck in step ' + G.les.step); }
              { const fogged = wx => { PROGRESS.lessons = { aa: true, th: true, trench: true, up: true, wave: true, arty: true }; PROGRESS.stars.fill(0); loadLevel(3, 3); newGame(); G.wx = wx; for (let i = 0; i < 6; i++) spawnEnemy('inf', 0, 200 + i * 10).vis = true; G.t = 5; LES.look(); }, card = () => G.hintQ.some(h => h.title === HINT_TXT.a10[0]);
                fogged('clear'); if (!G.les || G.les.k !== 'a10') F.push('no A-10 lesson with a column in clear weather'); G.les = null;
                fogged('fog'); if (G.les) F.push('an A-10 lesson in fog, with the A-10 grounded'); if (card()) F.push('fog: the manual speaks before the lesson has had its chance'); G.wave = LES.FALL; LES.look(); if (G.les || !card()) F.push('fog to the end: the A-10 is not left to the manual'); G.les = null; }
              const P = cleanProgress({ stars: [1], lessons: { th: true, x: 'no', aa: 'owed' } }); if (!P.lessons.th || P.lessons.x || P.lessons.aa !== 'owed') F.push('damaged save');
              PROGRESS.lessons = { a10: true, fow: 'owed' }; mergeProgress(PROGRESS, JSON.stringify({ v30: true, stars: [0], lessons: { fow: true } })); if (PROGRESS.lessons.a10 !== true || PROGRESS.lessons.fow !== true) F.push('two tabs');
              const lost = G; LES.open(); show(); if (SCREEN !== 'training') F.push('TRAINING does not open'); for (const l of LESSONS) if (!UI.prev.some(h => h.id === 'les_t_' + l.k)) F.push('not on the list: ' + l.k); press('tr_back'); if (SCREEN !== 'select') F.push('BACK');
              if (FAULTS.last) F.push(FAULTS.last);""")
            out += ev('F') + errs
        b.close()
    return kind, k, out


if __name__ == '__main__':
    bad = 0
    jobs = [('rules', '')] + [('practice', k) for k in KEYS] + [('live', k) for k in KEYS]; only = sys.argv[1:]   # e.g. a10 rules
    with ThreadPoolExecutor(4) as ex:
        for kind, k, out in ex.map(job, [j for j in jobs if not only or j[0] in only or j[1] in only]):
            bad += bool(out); print(f"  {'FAIL' if out else 'ok  '}  {kind} {k}" + (': ' + '; '.join(out[:5]) if out else ''), flush=True)
    print('PASS' if not bad else 'FAIL'); sys.exit(1 if bad else 0)
