"""Sound comes back after the headphones change or the app is left (James, 28 Dec: AirPods out, back to the game on the
iPad, no sound until a restart). Safari cannot be run here, so the ways its audio breaks are acted out: a context that
will not resume, one that says it is running with its clock stopped, and one that runs but is not heard. After one tap the
game must be making sound again in a new context, with its music, radio, beds and settings. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, sys
from playwright.async_api import async_playwright
IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
START = """async () => { const E = __TD.ev; E("AU.init(); loadLevel(12, 7); newGame(); SCREEN = 'play'; AU.vol.music = .5; AU.applyVol(); HINTS_OFF = true"); for (let i = 0; i < 100 && !(E('SFX.state') === 2 && E('!!AU.loops') && E('BATTLE.playing')); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1200)); E('window.__old = AU.ctx'); }"""
HIDE = """(h) => { Object.defineProperty(document, 'hidden', { get: () => h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }"""
BREAK = {
    'it will not resume': "const c = AU.ctx; c.suspend(); c.resume = () => new Promise(() => { });",
    'it says running with its clock stopped': "const c = AU.ctx, t = c.currentTime; c.suspend(); Object.defineProperty(c, 'currentTime', { get: () => t }); Object.defineProperty(c, 'state', { get: () => 'running' });",
}
# what is really coming out of the game now: the loudest sample in 1.5 s of play, and the state of its parts
HEAR = """async () => { const E = __TD.ev; E('G.paused = false'); await new Promise(r => setTimeout(r, 1500)); E("window.__an = AU.ctx.createAnalyser(); __an.fftSize = 2048; AU.post.connect(__an)"); let pk = 0; const d = new Float32Array(2048);
  for (let i = 0; i < 15; i++) { E("AU.explosion(wX(640), 2, wY(360))"); await new Promise(r => setTimeout(r, 100)); E('window.__an').getFloatTimeDomainData(d); for (const v of d) pk = Math.max(pk, Math.abs(v)); }
  let said = false; E("VOX.stop(); VOX.speak('Rounds landed among the refugees!', { from: 'BLACKHORSE 6', urgent: true, force: true })"); for (let i = 0; i < 40 && !said; i++) { await new Promise(r => setTimeout(r, 100)); said = E('!!AU.chan'); }
  return { said, pk, fresh: E('AU.ctx !== __old'), state: E('AU.ctx.state'), loops: E('!!AU.loops'), battle: E('BATTLE.playing && BATTLE.out.context === AU.ctx'), step: E('BATTLE.step'), vol: E('AU.vol.music'), old: E('__old.state') }; }"""
async def main():
    F = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required']) if CHROME else await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        async def page(ua=None):
            c = await b.new_context(viewport={'width': 1024, 'height': 768}, **({'user_agent': ua, 'has_touch': True} if ua else {})); pg = await c.new_page(); pg.on('pageerror', lambda e: F.append('page error: ' + str(e)[:200]))
            await pg.goto(f'file://{ROOT}/out/voices/index.html', timeout=90000); await pg.wait_for_timeout(800); await pg.evaluate(START); return pg
        def ok(name, r, fresh=True):
            print(f'  {name}: {r}')
            if r['fresh'] != fresh: F.append(f"{name}: {'the broken sound was kept' if fresh else 'the sound was rebuilt for nothing'}")
            if r['state'] != 'running' or not r['pk'] > .01: F.append(f'{name}: no sound')
            if not r['loops'] or not r['battle'] or r['step'] < 1: F.append(f'{name}: engines or music did not come back')
            if r['vol'] != .5: F.append(f'{name}: the volume setting was lost')
            if not r['said']: F.append(f'{name}: the radio did not come back')
            if fresh and name.startswith('iPad') and r['old'] != 'closed': F.append(f'{name}: the old sound was left open')
        async def ipad():
            pg = await page(IPAD); await pg.evaluate(HIDE, True); await pg.wait_for_timeout(300); await pg.evaluate(HIDE, False); await pg.wait_for_timeout(300); await pg.touchscreen.tap(5, 400); ok('iPad, left and come back', await pg.evaluate(HEAR))
            await pg.touchscreen.tap(5, 400); await pg.wait_for_timeout(100); await pg.evaluate("() => { __TD.ev('window.__old = AU.ctx'); }"); await pg.touchscreen.tap(5, 400); ok('iPad, tapping on', await pg.evaluate(HEAR), False)
        async def broken(name, js):
            pg = await page(); await pg.evaluate("(s) => __TD.ev(`{ ${s} }`)", js); await pg.wait_for_timeout(2300); await pg.mouse.click(5, 400); ok(name, await pg.evaluate(HEAR))
        async def switch():
            pg = await page(); await pg.mouse.click(5, 400); await pg.wait_for_timeout(100); ok('a sound that works', await pg.evaluate(HEAR), False)
            await pg.evaluate("() => { __TD.ev('AU.setOn(false)'); __TD.ev('AU.setOn(true)'); }"); ok('switched off and on', await pg.evaluate(HEAR))
        await asyncio.gather(ipad(), switch(), *[broken(k, v) for k, v in BREAK.items()]); await b.close()
    for f in F: print('  -', f)
    print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
asyncio.run(main())
