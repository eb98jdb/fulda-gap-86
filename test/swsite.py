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
            for path, mark in [('/soundcheck.html', 'Every sound'), ('/joeyapples78/', 'Happy Birthday')]:
                await pg.goto(f'http://localhost:{PORT}{path}'); await pg.wait_for_timeout(800)
                if mark not in await pg.content(): F.append(path + ' did not load')
            cached = await pg.evaluate("""async () => { for (const k of await caches.keys()) { const r = await (await caches.open(k)).match(location.origin + '/index.html'); if (r) return (await r.text()).slice(0, 4000); } return ''; }""")
            if 'Hold the Line' not in cached: F.append('the cached offline game was replaced by another page: ' + cached[:80].replace('\n', ' '))
            await b.close()
    finally:
        srv.terminate()
    for f in F: print('  -', f)
    print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
asyncio.run(main())
