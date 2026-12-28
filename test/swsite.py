"""The offline cache and the pages beside the game (22 Dec): opening /soundcheck.html or /joeyapples78/ from a phone
that has the game installed must load that page from the server, and must not replace the cached offline game with it.
Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
PORT = 8791
async def main():
    F = []
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', f'{ROOT}/out/ipad-voices'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME) if CHROME else await p.chromium.launch()
            ctx = await b.new_context(); pg = await ctx.new_page()
            await pg.goto(f'http://localhost:{PORT}/'); await pg.wait_for_timeout(1500)
            await pg.evaluate("async () => { await navigator.serviceWorker.ready; }"); await pg.reload(); await pg.wait_for_timeout(1500)
            if not await pg.evaluate("() => !!navigator.serviceWorker.controller"): F.append('the service worker never took control')
            for path, mark in [('/soundcheck.html', 'Every sound'), ('/joeyapples78/', 'Happy Birthday'), ('/heavy/', 'HEAVY UPGRADES TEST')]:
                await pg.goto(f'http://localhost:{PORT}{path}'); await pg.wait_for_timeout(800)
                if mark not in await pg.content(): F.append(path + ' did not load')
            # the test edition starts from a copy of the live campaign, never writes to it, and finds the live game's voice packs
            live = '{"stars":[3,2,1],"all":true}'; pv = await ctx.new_page(); errs = []; miss = []
            await pv.goto(f'http://localhost:{PORT}/soundcheck.html'); await pv.evaluate("(v) => { localStorage.removeItem('fuldagap85_campaign_heavy'); localStorage.setItem('fuldagap85_campaign', v); }", live)
            pv.on('pageerror', lambda e: errs.append(str(e)[:200])); pv.on('response', lambda r: miss.append(r.url) if r.status >= 400 else None)
            await pv.goto(f'http://localhost:{PORT}/heavy/'); await pv.wait_for_timeout(1500)
            r = await pv.evaluate('''async () => { const a = __TD.ev('JSON.stringify([PROGRESS.stars.slice(0, 3), PROGRESS.all])'); __TD.ev('PROGRESS.stars[4] = 2; saveProgress(PROGRESS); loadLevel(19); newGame(); VOX.forMission(19)'); await new Promise(r => setTimeout(r, 6000)); return [a, localStorage.getItem('fuldagap85_campaign'), __TD.ev('Object.keys(VOX.POOL).includes("HAMMER") && Object.keys(VOX.POOL).includes("LUCHS")')]; }''')
            if r[0] != '[[3,2,1],true]': F.append('the test edition did not copy the live campaign: ' + r[0])
            if r[1] != live: F.append('the test edition changed the live campaign: ' + str(r[1])[:80])
            if not r[2]: F.append('the test edition has no radio voices')
            if errs or miss: F.append(f'the test edition: {errs[:2]} {miss[:3]}')
            # OPTIONS on the title screen goes to the test version and back, in the installed game too; without a connection it stays put and says so (James, 28 Dec)
            press = """async (id) => { const E = __TD.ev; if (E('SCREEN') !== 'title') E("titleInit('title')"); E('UI.volOpen = true'); for (let i = 0; i < 40; i++) { E('draw()'); if (E(`UI.hits.some(h => h.id === '${id}')`)) { E(`UI.hits.find(h => h.id === '${id}').fn()`); return true; } await new Promise(r => setTimeout(r, 100)); } return false; }"""
            await pg.goto(f'http://localhost:{PORT}/'); await pg.wait_for_timeout(1500)
            await ctx.set_offline(True); await pg.evaluate("() => __TD.ev('EDITION.there = true')")
            await pg.evaluate(press, 'v_test'); await pg.wait_for_timeout(800)
            if '/heavy/' in pg.url or not await pg.evaluate("() => __TD.ev('EDITION.msg')"): F.append('offline, the test version switch did not stay and say why')
            await ctx.set_offline(False); await pg.reload(); await pg.wait_for_timeout(1500)
            for to in ['/heavy/', '/']:
                if not await pg.evaluate(press, 'v_test'): F.append('no test version switch before ' + to); break
                await pg.wait_for_timeout(2500)
                if pg.url != f'http://localhost:{PORT}{to}': F.append(f'the test version switch went to {pg.url}, not {to}'); break
            cached = await pg.evaluate("""async () => { for (const k of await caches.keys()) { const r = await (await caches.open(k)).match(location.origin + '/index.html'); if (r) return (await r.text()).slice(0, 4000); } return ''; }""")
            if 'Hold the Line' not in cached: F.append('the cached offline game was replaced by another page: ' + cached[:80].replace('\n', ' '))
            await b.close()
    finally:
        srv.terminate()
    for f in F: print('  -', f)
    print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
asyncio.run(main())
