"""An error page from the server must never replace the offline game (review of build 174, 23 Dec). Loads the packaged
page, makes the server answer 502, then goes offline: the game must start both times. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import functools, http.server, sys, threading
from playwright.sync_api import sync_playwright

DOWN = threading.Event()


class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        if not DOWN.is_set(): return super().do_GET()
        body = b'<h1>502 Bad gateway</h1>'
        self.send_response(502); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(body)))
        self.end_headers(); self.wfile.write(body)


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Server, directory=f'{ROOT}/out/ipad'))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    fails = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME); ctx = b.new_context(viewport={'width': 1280, 'height': 720}); pg = ctx.new_page()
        game = lambda: pg.evaluate("typeof __TD !== 'undefined'")
        pg.goto(f'http://127.0.0.1:{srv.server_port}/')
        pg.wait_for_function('navigator.serviceWorker.controller', timeout=30000)
        DOWN.set(); pg.reload(); pg.wait_for_timeout(500)
        if not game(): fails.append('the error page was shown instead of the saved game')
        ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(500)
        if not game(): fails.append('the error page replaced the offline game')
        b.close()
    srv.shutdown()
    print('; '.join(fails) or 'the game starts through a server error and offline')
    print('FAIL' if fails else 'PASS'); sys.exit(1 if fails else 0)


main()
