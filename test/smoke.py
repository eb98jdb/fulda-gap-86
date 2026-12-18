"""Smoke test with real rendering (about a minute): the page loads, draws, a mission starts, a position is built,
the game clock runs under the real frame loop, and nothing throws. Run three ways: a laptop window, a phone
(touch, portrait), and inside an iframe the way itch.io embeds games.

    python3 test/smoke.py                       Chrome only (build first: ./build.sh)
    SMOKE_BROWSERS=chromium,firefox,webkit python3 test/smoke.py      all three engines (CI does this)

Screenshots go to /tmp/smoke/ for a look when something fails.
"""
from fgpaths import ROOT, CHROME
import os, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'out', 'fulda-gap-86.html')
CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
SHOTS = '/tmp/smoke'
ENGINES = os.environ.get('SMOKE_BROWSERS', 'chromium').split(',')
SETUPS = [('laptop', {'viewport': {'width': 1280, 'height': 720}}),
          ('phone', {'viewport': {'width': 844, 'height': 390}, 'has_touch': True, 'is_mobile': False, 'device_scale_factor': 2}),
          ('iframe', {'viewport': {'width': 1100, 'height': 700}})]
# itch.io-style host page: the game in an iframe, smaller than the window
HOST = '<!doctype html><body style="margin:0;background:#222"><iframe id="g" src="file://%s" width="960" height="600" style="border:0" allow="autoplay; fullscreen"></iframe></body>' % GAME

PLAY = r"""() => { loadLevel(0, 5); newGame(); SCREEN = 'play'; G.supply = 1e4; HINTS_OFF = true;
  const t = build(0, 'trench'); window.__smokeT0 = G.t; return { built: !!t, slots: SLOTS.length, roads: PATHS.length }; }"""
# Look at the canvas just after the game has drawn a frame (two animation frames on), and if it is blank, look again a
# few times over about three seconds. Why (18 Dec): the automatic quality system steps detail down when frames are
# slow, which WebKit on CI's graphics-less machine always is, and each step resizes the canvas, which wipes it until
# the next frame. At a few frames a second the old one-shot look sometimes landed in that gap and saw one colour
# (CI failures on #5 and #9). A game that really is blank stays blank through every look and still fails.
CHECK = r"""async (minC) => { const c = document.querySelector('canvas'), x = c.getContext('2d'), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const look = () => { let d; try { d = x.getImageData(0, 0, c.width, c.height).data; } catch (e) { return { err: String(e) }; }
    const seen = new Set(); for (let i = 0; i < d.length; i += 4 * 997) seen.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return seen.size; };
  let n = 0, colours = 0;
  for (; n < 8; n++) { await Promise.race([frame(), new Promise(r => setTimeout(r, 1500))]); colours = look(); if (colours.err || colours >= minC) break; await new Promise(r => setTimeout(r, 250)); }
  if (colours.err) return colours;
  return { colours, looks: n + 1, quality: typeof QUAL !== 'undefined' ? QUAL.lv : null, gameTime: +(G.t - window.__smokeT0).toFixed(2), screen: SCREEN, enemies: G.enemies.length, w: c.width, h: c.height }; }"""


def run(p, engine, name, opts, errs):
    if engine == 'chromium': b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
    else: b = getattr(p, engine).launch()
    if engine == 'firefox' and opts.get('is_mobile') is not None: opts = {k: v for k, v in opts.items() if k != 'is_mobile'}
    c = b.new_context(**opts); pg = c.new_page()
    tag = f'{engine}/{name}'
    pg.on('pageerror', lambda e: errs.append(f'{tag}: {str(e)[:160]}'))
    pg.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and errs.append(f'{tag} console: {m.text[:160]}'))
    if name == 'iframe':
        host = os.path.join(tempfile.mkdtemp(), 'host.html'); open(host, 'w').write(HOST)
        pg.goto('file://' + host); pg.wait_for_timeout(2500); fr = pg.frame_locator('#g'); f = pg.frames[1]
    else:
        pg.goto('file://' + GAME); pg.wait_for_timeout(2500); f = pg.main_frame
    title = f.evaluate(CHECK.replace("(G.t - window.__smokeT0)", "(0)"), 12)
    info = f.evaluate(PLAY); pg.wait_for_timeout(4000)
    if name == 'phone': pg.touchscreen.tap(300, 200); pg.wait_for_timeout(500)
    else: pg.mouse.click(400, 300); pg.wait_for_timeout(500)
    play = f.evaluate(CHECK, 20)
    os.makedirs(SHOTS, exist_ok=True); pg.screenshot(path=f'{SHOTS}/{engine}_{name}.png')
    c.close(); b.close()
    bad = []
    if title.get('err') or title['colours'] < 12: bad.append(f'title screen looks blank ({title})')
    if not info['built']: bad.append('could not build a position')
    if play.get('err') or play['colours'] < 20: bad.append(f'battle looks blank ({play})')
    # WebKit on Linux CI has no graphics card and draws this game at a few frames a second, so there it only has to
    # run; a real Safari or iPad is far faster (check frame rate on a device, not here). 13 Dec: 0.3-1.2 s of 4.5.
    elif play['gameTime'] < (0.15 if engine == 'webkit' else 1.5): bad.append(f'game clock barely moved under the frame loop: {play["gameTime"]} s in 4.5 s')
    print(f"  {'ok  ' if not bad else 'FAIL'}  {tag:<18} title colours {title.get('colours')}, battle colours {play.get('colours')}, game time {play.get('gameTime')} s, canvas {play.get('w')}x{play.get('h')}" + (f", looked {play.get('looks')}x (quality {play.get('quality')})" if (play.get('looks') or 1) > 1 else '') + ('' if not bad else '  ' + '; '.join(bad)), flush=True)
    return bad


def main():
    if not os.path.exists(GAME): sys.exit('Build first: ./build.sh')
    bad, errs = [], []
    with sync_playwright() as p:
        for engine in ENGINES:
            for name, opts in SETUPS:
                try: bad += run(p, engine, name, dict(opts), errs)
                except Exception as ex: bad.append(f'{engine}/{name}: {str(ex).splitlines()[0][:200]}'); print(f'  FAIL  {engine}/{name}: {str(ex).splitlines()[0][:200]}')
    print('ERRS', errs[:5])
    ok = not bad and not errs
    print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
