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
KEYS = ['trench', 'arty', 'th', 'aa', 'a10', 'spec', 'fow']
HELP = r"""(() => { window.F = [];
  window.show = () => { draw(); draw(); };
  window.press = id => { show(); const h = UI.prev.find(q => q.id === id); if (!h) { F.push('no button ' + id); return; } onClick(h.r ? h.cx : h.x + h.w / 2, h.r ? h.cy : h.y + h.h / 2); };
  /* play the lesson on screen to its last card. A wrong tap first, on every step that asks for one */
  window.follow = name => { let last = -1, tries = 0, seen = [];
    for (let i = 0; i < 30 * 60 && G.les && !G.les.end; i++) { const l = G.les, s = l.L.steps[l.step];
      if (l.step !== last) { last = l.step; tries = 0; seen.push(last); show(); }
      if (LES.frozen() && l.t > .9) { show();
        if (s.next) press('les_next');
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
  'arty': "const t = build(lesAt(.5, 100), 'trench'); upgrade(t);",
  'th': "build(lesAt(.5, 100), 'trench');",
  'aa': "PROGRESS.lessons.a10 = true; build(lesAt(.5, 100), 'trench');",
  'a10': "PROGRESS.lessons.aa = true; ",
  'spec': "const t = build(lesAt(.5, 100), 'trench'); upgrade(t); upgrade(t); G.supply = 300;",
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
                  const start = () => {{ loadLevel(L.m, {seed}); mulberry; newGame(); G.supply = 600; {LIVE[k]} }}; start(); if ('{k}' === 'spec') {{ G.wave = 0; }}
                  let i = 0; for (; i < 30 * 200 && !(G.les && G.les.k === '{k}'); i++) {{ if (G.les) {{ LES.skip(); }} if (G.t > 3 && G.wave < 3 && waveReady()) startWave(); G.lives = 20; playSteps(1 / 30); }}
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
              PROGRESS.lessons = { trench: true, arty: true, th: true, a10: true }; loadLevel(3, 3); newGame(); G.supply = 0; G.t = 5; spawnEnemy('hind', 0, 300); LES.look(); if (G.les || !LES.fell(LES.get('aa'))) F.push('a Hind he cannot afford to stop is not left to the manual'); PROGRESS.lessons = {};
              PROGRESS.stars[2] = 1; go(); if (LES.due(L)) F.push('plays in a mission already won'); PROGRESS.stars[2] = 0; HINTS_OFF = true; if (LES.due(L)) F.push('plays with the field manual off'); HINTS_OFF = false;
              PROGRESS.lessons = { trench: true, arty: true }; go(); build(lesAt(.5, 200), 'th'); G.t = 5; LES.look(); if (G.les || !PROGRESS.lessons.th) F.push('teaches what he has already done');
              PROGRESS.lessons = { trench: true, arty: true }; go(); G.supply = 600; const e = spawnEnemy('bmp', 0, 300); G.t = 5; e.vis = true; LES.look(); if (!G.les) F.push('no lesson with a BMP on the road'); else { G.les.t = 1; show(); press('les_skip'); if (G.les || !PROGRESS.lessons.th) F.push('SKIP LESSON'); }
              PROGRESS.lessons = { trench: true, arty: true }; go(); G.supply = 600; spawnEnemy('bmp', 0, 300).vis = true; G.t = 5; LES.look(); if (G.les) { G.les.step = 3; G.les.t = 1; G.menu = { kind: 'build', slot: G.les.st.slot }; playSteps(1 / 30); if (G.les.step !== 4) F.push('no step on when the site is open'); cancel(); playSteps(1 / 30); playSteps(1 / 30); if (G.les.step !== 3) F.push('a closed menu leaves it stuck in step ' + G.les.step); }
              const P = cleanProgress({ stars: [1], lessons: { th: true, x: 'no' } }); if (!P.lessons.th || P.lessons.x) F.push('damaged save');
              PROGRESS.lessons = { a10: true }; mergeProgress(PROGRESS, JSON.stringify({ v30: true, stars: [0], lessons: { fow: true } })); if (!PROGRESS.lessons.a10 || !PROGRESS.lessons.fow) F.push('two tabs');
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
