"""Touch flows with real multi-touch events (iPad review, 19 Dec):
- pinch zoom, then lift one finger: the map keeps following the remaining finger and does not jump;
- the build ring never covers the call-in buttons or radio tabs, with one row or two, on any mission, wherever the slot is on screen;
- the touch controls card appears at the first touch in a mission, once per device.
Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, json
from playwright.async_api import async_playwright
RING = r"""()=>__TD.ev(`(()=>{ const bad = []; let n = 0;
  for (let li = 0; li < LEVELS.length; li++) { loadLevel(li, 5); newGame(); SCREEN = 'play'; G.hintQ = [];
   for (const all of [false, true]) {   /* the mission's own call-ins, then all six (two rows) */
    if (all) UNL = unlockedAt(29);
    draw();   /* sets the call-in layout (UI.hudLift, UI.abR); placing the ring only needs the camera */
    for (const fx of [0, .5, 1]) for (const fy of [0, .5, 1]) {
      CAM.x = fx * 1e5; CAM.y = fy * 1e5; camClamp();
      const top = 606 - (UI.hudLift || 0), right = Math.max(UI.abR || 0, 170);
      SLOTS.forEach((s, i) => { const x = sX(s[0]), y = sY(s[1]); if (x < 0 || x > LW || y < 0 || y > LH) return;
        const M = { build: true, cx: s[0], cy: s[1] }, [cx, cy] = menuPos(M), RE = BUILD_R + 28, DN = BUILD_R + 50; n++;
        if (cx - RE < right && cy + DN > top) bad.push((all ? 'six ' : '') + 'm' + (li + 1) + ' slot ' + i + ' ring ' + Math.round(cx) + ',' + Math.round(cy) + ' bar top ' + top); });
    }
   }
  }
  return JSON.stringify({ n, bad: bad.slice(0, 6), nbad: bad.length }); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); R = {}; errs = []
        ctx = await b.new_context(viewport={'width': 1180, 'height': 820}, device_scale_factor=2, has_touch=True)
        pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1500)
        ev = lambda s: pg.evaluate("(s)=>__TD.ev(s)", s)
        async def touch(kind, pts):   # CDP: touchStart/touchMove list the points down; touchEnd lists the points that lift
            await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]}); await pg.wait_for_timeout(30)
        cam = lambda: ev("JSON.stringify([CAM.x, CAM.y, ZOOM])")
        # 1. touch controls card at the first touch, once per device
        await ev("localStorage.removeItem('fuldagap86_touchtips'); G.hintQ = []; HINTS_OFF = false; G.paused = false; G.hintSeen = {};")
        await touch('touchStart', [(0, 700, 300)]); await touch('touchEnd', [(0, 700, 300)])
        R['tips first'] = await ev("G.hintQ.some(h => h.title === 'On a touchscreen')")
        await ev("loadLevel(11, 5); newGame(); SCREEN = 'play'; G.hintQ = []; G.paused = false;")
        await touch('touchStart', [(0, 700, 300)]); await touch('touchEnd', [(0, 700, 300)])
        R['tips again'] = await ev("G.hintQ.some(h => h.title === 'On a touchscreen')")
        await ev("HINTS_OFF = true; G.hintQ = [];")
        # 2. pinch, lift one finger, move the other 2 px, lift it
        await touch('touchStart', [(0, 500, 400)]); await touch('touchStart', [(0, 500, 400), (1, 640, 400)])
        for k in range(1, 6): await touch('touchMove', [(0, 500 - k * 10, 400), (1, 640 + k * 10, 400)])
        z0 = json.loads(await cam())
        await touch('touchEnd', [(1, 690, 400)]); a = json.loads(await cam())
        await touch('touchMove', [(0, 452, 401)]); await touch('touchEnd', [(0, 452, 401)]); c = json.loads(await cam())
        R['zoomed'] = round(z0[2], 2); R['map moved after the pinch (px)'] = round(max(abs(c[0] - a[0]), abs(c[1] - a[1])), 1)
        # 3. build ring against the call-in block, with the mission's own call-ins and with all six
        R['ring'] = json.loads(await pg.evaluate(RING))
        print(json.dumps(R))
        ok = (R['tips first'] and not R['tips again'] and R['zoomed'] > 1.2 and R['map moved after the pinch (px)'] < 4
              and R['ring']['nbad'] == 0 and R['ring']['n'] > 3000 and not errs)
        print('ERRS', errs); print('PASS' if ok else 'FAIL'); await b.close()
asyncio.run(main())
