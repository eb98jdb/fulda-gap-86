"""The visitor counter (James, 25 Dec; src/09g_visits.js) loads once on fuldagap.cc with its token, nowhere else, and the game
runs the same when it is blocked. No real visit is ever sent: every request is answered here. Build first (./build.sh)."""
from fgpaths import ROOT, CHROME
import sys
from playwright.sync_api import sync_playwright

HTML = open(f'{ROOT}/out/voices/index.html', encoding='utf-8').read(); F = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, proxy={'server': 'http://127.0.0.1:9'})   # what the page asks for past answer() (icons, the offline cache) goes nowhere
    def visit(url, blocked=False):
        c = b.new_context(); pg = c.new_page(); got = []; errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        def answer(r):
            u = r.request.url
            if 'cloudflareinsights' in u: got.append(u); return r.abort() if blocked else r.fulfill(content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'}, body="window.__token = JSON.parse(document.querySelector('script[data-cf-beacon]').getAttribute('data-cf-beacon')).token;")
            return r.fulfill(content_type='text/html', body=HTML) if r.request.is_navigation_request() else r.abort()
        c.route('**/*', answer); pg.goto(url); pg.wait_for_timeout(1500)
        tok = pg.evaluate('() => window.__token'); ok = pg.evaluate("() => __TD.ev('SCREEN === \"title\" && !FAULTS.last')"); c.close()
        for e in errs: F.append(f'{url}: {e}')
        if not ok: F.append(url + ': the title screen is not running')
        return got, tok
    for u in ('https://fuldagap.cc/', 'https://www.fuldagap.cc/?xmas'):
        got, tok = visit(u)
        if len(got) != 1 or not tok or len(tok) != 32: F.append(f'{u}: {len(got)} counter requests, token {tok}')
    for u in ('http://192.168.1.10/', 'https://example.itch.zone/', 'https://fuldagap.cc.example.com/', 'http://localhost/'):
        got, _ = visit(u)
        if got: F.append(u + ' sends a visit')
    visit('https://fuldagap.cc/', blocked=True)
    b.close()
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
