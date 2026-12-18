"""Run a scenario test with Chrome coverage on; writes the (file, line, name) of every function that ran. usage: covwrap.py test/x.py [args]"""
from fgpaths import ROOT, CHROME
import sys, json, runpy, os, re, bisect
from playwright.async_api import Page, Browser
OUT = '/tmp/cov_scen/' + os.path.basename(sys.argv[1]).replace('.py', '.json'); os.makedirs('/tmp/cov_scen', exist_ok=True)
SRC = max(re.findall(r'<script>(.*?)</script>', open(f'{ROOT}/out/fulda-gap-86.html').read(), re.S), key=len)
MARKS = [(m.start(), m.group(1)) for m in re.finditer(r'/\* ==== src/(\S+) ==== \*/', SRC)]; STARTS = [m[0] for m in MARKS]
LINES = [0] + [m.end() for m in re.finditer('\n', SRC)]
def where(off):
    i = bisect.bisect_right(STARTS, off) - 1
    return (MARKS[i][1], bisect.bisect_right(LINES, off) - bisect.bisect_right(LINES, MARKS[i][0])) if i >= 0 else ('?', 0)
RAN = set(); SESS = {}
og = Page.goto
async def goto(self, *a, **k):
    if self not in SESS:
        c = await self.context.new_cdp_session(self); await c.send('Profiler.enable'); await c.send('Profiler.startPreciseCoverage', {'callCount': True, 'detailed': False}); SESS[self] = c
    else: await collect(self)
    return await og(self, *a, **k)
async def collect(pg):
    try:
        cov = await SESS[pg].send('Profiler.takePreciseCoverage')
        for s in cov['result']:
            for fn in s['functions']:
                r = fn['ranges'][0]
                if r['count'] > 0 and fn['functionName'] and r['endOffset'] <= len(SRC) + 10:
                    f, ln = where(r['startOffset']); RAN.add(f'{f}|{ln}|{fn["functionName"]}')
    except Exception: pass
Page.goto = goto
ob = Browser.close
async def close(self, *a, **k):
    for c in self.contexts:
        for pg in c.pages:
            if pg in SESS: await collect(pg)
    json.dump(sorted(RAN), open(OUT, 'w'))
    return await ob(self, *a, **k)
Browser.close = close
sys.argv = sys.argv[1:]; os.chdir(f'{ROOT}')
runpy.run_path(sys.argv[0], run_name='__main__')
