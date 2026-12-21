"""Touch aiming for call-ins (James, 20 Dec), with real touch events on an iPad-sized page:
- a tap while aiming places the strike and does not fire it;
- dragging the marker moves it; dragging the TURN handle turns an A-10 run off the road's line;
- a second tap on the marker fires it, along the turned line, and ends the aiming (James, 21 Dec: no CALL IN
  button); a tap away from the marker only moves it;
- a mouse click still fires at once.
The game's frame loop is off (as QUIET in test/replay.py): the test calls draw() after each step, so a slow CI runner
can't run frames between the taps (one fast-gate run failed here on 21 Dec and the next passed on the same commit).
Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, json, math
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); R = {}; errs = []
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, device_scale_factor=2, has_touch=True)
        await ctx.add_init_script('window.requestAnimationFrame = () => 0;')   # no frame loop: the test draws each step itself, so a slow runner can't move anything between taps
        pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1500)
        ev = lambda s: pg.evaluate("(s)=>__TD.ev(s)", s)
        async def touch(kind, pts):
            await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]}); await pg.wait_for_timeout(40)
        # logical canvas point -> page CSS pixels
        css = lambda lx, ly: ev(f"(() => {{ const r = cvs.getBoundingClientRect(); return JSON.stringify([r.left + VIEW.ox + ({lx}) * VIEW.s, r.top + VIEW.oy + ({ly}) * VIEW.s]); }})()")   # the inverse of toL
        async def tap(x, y): await touch('touchStart', [(0, x, y)]); await touch('touchEnd', [(0, x, y)])
        async def drag(x0, y0, x1, y1):
            await touch('touchStart', [(0, x0, y0)])
            for k in range(1, 9): await touch('touchMove', [(0, x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8)])
            await touch('touchEnd', [(0, x1, y1)])
        await ev("loadLevel(0, 5); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.paused = false; G.abil.a10 = 0; G.aim = 'a10';"
                 "const q = pathAt(PATHS[0], PATHS[0].len * .5); camCentre(q.x, q.y); window.__q = q; draw(); 1")
        q = json.loads(await ev("JSON.stringify([sX(__q.x), sY(__q.y)])")); x, y = json.loads(await css(q[0], q[1]))
        await tap(x, y); await ev("draw(); 1")
        R['placed'] = await ev("!!G.aimAt && G.aim === 'a10'"); R['fired on tap'] = await ev("G.air.some(a => a.k === 'a10') || G.abil.a10 > 0")
        a0 = json.loads(await ev("JSON.stringify(G.aimAt)"))
        await drag(x, y, x + 60, y + 20); await ev("draw(); 1")
        a1 = json.loads(await ev("JSON.stringify(G.aimAt)")); R['marker moved'] = round(a1['x'] - a0['x'], 1)
        h = json.loads(await ev("JSON.stringify(G.aimH && [sX(G.aimH.x), sY(G.aimH.y), sX(G.aimH.cx), sY(G.aimH.cy)])"))
        R['turn handle'] = bool(h)
        if h:
            hx, hy = json.loads(await css(h[0], h[1])); cx, cy = json.loads(await css(h[2], h[3])); r = math.hypot(hx - cx, hy - cy)
            a = math.atan2(hy - cy, hx - cx) + math.pi / 2
            await drag(hx, hy, cx + math.cos(a) * r, cy + math.sin(a) * r); await ev("draw(); 1")
        ang = await ev("G.aimAng"); R['turned'] = ang is not None
        R['fired before the second tap'] = await ev("G.air.some(a => a.k === 'a10')")
        R['CALL IN button gone'] = not await ev("UI.prev.some(h => h.id === 'aim_fire')")
        mx, my = json.loads(await ev("JSON.stringify([sX(G.aimAt.x), sY(G.aimAt.y)])")); fx, fy = json.loads(await css(mx + 120, my))
        await tap(fx, fy); await ev("draw(); 1")
        R['tap away moves, not fires'] = await ev("!G.air.some(a => a.k === 'a10') && !!G.aimAt && Math.abs(sX(G.aimAt.x) - (" + str(mx + 120) + ")) < 2")
        mx, my = json.loads(await ev("JSON.stringify([sX(G.aimAt.x), sY(G.aimAt.y)])")); bx, by = json.loads(await css(mx + 8, my + 6)); await tap(bx, by)
        run = json.loads(await ev("JSON.stringify(G.air.filter(a => a.k === 'a10').map(a => [a.ux, a.uy]))"))
        R['A-10s after the second tap'] = len(run); R['aim over'] = await ev("!G.aim && !G.aimAt")
        R['run follows the turn'] = bool(run) and ang is not None and abs(math.atan2(run[0][1], run[0][0]) - ang) % (2 * math.pi) < .05
        # a mouse click still fires at once
        await ev("G.air = []; G.abil.a10 = 0; G.aim = 'a10'; draw(); 1"); await pg.mouse.click(x, y); await pg.wait_for_timeout(60)
        R['mouse click fires'] = await ev("G.air.some(a => a.k === 'a10')")
        print(json.dumps(R))
        ok = (R['placed'] and not R['fired on tap'] and R['marker moved'] > 20 and R['turn handle'] and R['turned'] and not R['fired before the second tap']
              and R['A-10s after the second tap'] >= 1 and R['aim over'] and R['run follows the turn'] and R['mouse click fires'] and R['CALL IN button gone'] and R['tap away moves, not fires'] and not errs)
        want = {'placed': True, 'fired on tap': False, 'turn handle': True, 'turned': True, 'fired before the second tap': False, 'aim over': True,
                'run follows the turn': True, 'mouse click fires': True, 'CALL IN button gone': True, 'tap away moves, not fires': True}
        bad = [k for k, v in want.items() if R[k] != v] + (['marker moved'] if R['marker moved'] <= 20 else []) + (['A-10s after the second tap'] if R['A-10s after the second tap'] < 1 else [])
        print('ERRS', errs); print('PASS' if ok else 'FAIL: ' + ', '.join(bad or ['page errors'])); await b.close()   # the failing checks on the last line, which run_all shows
asyncio.run(main())
