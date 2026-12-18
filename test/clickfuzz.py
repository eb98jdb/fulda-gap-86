# real-input fuzz: clicks on live buttons and random points, keys, wheel, right-clicks, across every screen
from fgpaths import ROOT, CHROME
import asyncio, random, sys
from playwright.async_api import async_playwright
SECS = int(sys.argv[1]) if len(sys.argv) > 1 else 150
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 1
KEYS = list('12345678') + ['Escape', ' ', 'f', 'h', 'r', 'w', 'a', 's', 'd', '+', '-', 'p', 'm', 'Enter', 'Tab']
async def main():
    random.seed(SEED)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); TOUCH = '--touch' in sys.argv; ctxb = await b.new_context(viewport={'width': 1180, 'height': 820} if TOUCH else {'width': 1280, 'height': 720}, has_touch=TOUCH, is_mobile=False); pg = await ctxb.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:240] + ' | ' + (e.stack or '')[:400])); pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text[:200]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev('PROGRESS.all = true; HINTS_OFF = true')")
        seen = {}; t0 = asyncio.get_event_loop().time(); n = 0
        while asyncio.get_event_loop().time() - t0 < SECS:
            n += 1
            st = await pg.evaluate("()=>__TD.ev(`[SCREEN, (UI.prev||[]).map(h=>h.r?[h.cx,h.cy]:[h.x+h.w/2,h.y+h.h/2]).filter(p=>p[0]>=0&&p[0]<=1280&&p[1]>=0&&p[1]<=720).map(p=>[VIEW.ox+p[0]*VIEW.s, VIEW.oy+p[1]*VIEW.s]), G?G.supply:0]`)")
            scr, hits, _ = st; seen[scr] = seen.get(scr, 0) + 1
            if scr == 'play' and random.random() < .02: await pg.evaluate("()=>__TD.ev('G.supply += 400; G.speed = 3')")
            if scr == 'play' and random.random() < .012: await pg.evaluate("()=>__TD.ev(`if (Math.random() < .3) { LV = LAST; } endGame(Math.random() < .7 ? 'win' : 'lose')`)")
            r = random.random()
            if r < .7 and hits:
                x, y = random.choice(hits); x += random.uniform(-3, 3); y += random.uniform(-3, 3)
                if TOUCH: await pg.touchscreen.tap(x, y)
                else: await pg.mouse.click(x, y)
            elif r < .82:
                if TOUCH: await pg.touchscreen.tap(random.uniform(0, 1180), random.uniform(0, 820))
                else: await pg.mouse.click(random.uniform(0, 1280), random.uniform(0, 720), button='right' if random.random() < .15 else 'left')
            elif r < .94: await pg.keyboard.press(random.choice(KEYS))
            elif r < .97:
                await pg.mouse.move(random.uniform(0, 1280), random.uniform(0, 720)); await pg.mouse.wheel(0, random.choice([-240, 240]))
            else:  # drag pan
                x, y = random.uniform(200, 1000), random.uniform(150, 550); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + random.uniform(-200, 200), y + random.uniform(-150, 150), steps=4); await pg.mouse.up()
            await pg.wait_for_timeout(random.choice([20, 60, 150]))
            if len(errs) > 8: break
        print('actions', n, 'screens', seen)
        print('ERRS', len(errs)); [print(' ', e) for e in errs[:8]]
        await b.close()
asyncio.run(main())
