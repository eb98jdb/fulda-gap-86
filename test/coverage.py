"""Which game code do the tests actually run? Chrome's precise coverage over bot play-throughs of every mission and a tour
of the menus, mapped back to the source files. Lists functions that never ran.  usage: coverage.py [seeds] [out.json]"""
import asyncio, sys, json, re, bisect
from playwright.async_api import async_playwright
JS = open('/home/claude/fg/test/auto.js').read()
UI = r"""()=>__TD.ev(`(()=>{ const S=['title','select','brief','play','win','lose','credits','finale']; for (const s of S) { try { SCREEN=s; draw(); } catch(e) {} } SCREEN='play'; return 1; })()`)"""
async def main():
    seeds = [int(s) for s in (sys.argv[1] if len(sys.argv) > 1 else '3').split(',')]; out = sys.argv[2] if len(sys.argv) > 2 else '/tmp/coverage.json'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        cdp = await pg.context.new_cdp_session(pg)
        await cdp.send('Profiler.enable'); await cdp.send('Profiler.startPreciseCoverage', {'callCount': True, 'detailed': True})
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        for lv in range(1, 31):
            for sd in seeds:
                try: await pg.evaluate(JS, [lv - 1, sd, 1])
                except Exception as ex: print('EXC', lv, str(ex)[:100])
            await pg.evaluate("()=>{ try { __TD.draw(); } catch(e) {} }")
            print(lv, end=' ', flush=True)
        await pg.evaluate(UI)
        cov = await cdp.send('Profiler.takePreciseCoverage')
        await b.close()
    html = open('/home/claude/fg/out/fulda-gap-86.html').read()
    # the game script: the biggest inline script; find which coverage entry is it
    entry = max(cov['result'], key=lambda s: max((r['endOffset'] for f in s['functions'] for r in f['ranges']), default=0))
    src = max(re.findall(r'<script>(.*?)</script>', html, re.S), key=len)
    marks = [(m.start(), m.group(1)) for m in re.finditer(r'/\* ==== src/(\S+) ==== \*/', src)]
    starts = [m[0] for m in marks]
    lines = [0] + [m.end() for m in re.finditer('\n', src)]
    def where(off):
        i = bisect.bisect_right(starts, off) - 1; f = marks[i][1] if i >= 0 else '?'
        ln = bisect.bisect_right(lines, off) - bisect.bisect_right(lines, marks[i][0]) if i >= 0 else 0
        return f, ln
    # byte coverage per file from block ranges (innermost range wins)
    N = len(src); hit = bytearray(N)
    for fn in entry['functions']:
        for r in fn['ranges']:
            v = 1 if r['count'] > 0 else 0
            s, e = max(0, r['startOffset']), min(N, r['endOffset'])
            hit[s:e] = bytes([v]) * (e - s)
    per = {}
    for i, (s, f) in enumerate(marks):
        e = marks[i + 1][0] if i + 1 < len(marks) else N
        seg = hit[s:e]; per[f] = round(100 * sum(seg) / max(1, len(seg)), 1)
    never = []
    for fn in entry['functions']:
        r = fn['ranges'][0]
        if r['count'] == 0 and fn['functionName']:
            f, ln = where(r['startOffset']); never.append((f, ln, fn['functionName'], r['endOffset'] - r['startOffset']))
    json.dump({'perFile': per, 'never': never}, open(out, 'w'), indent=0)
    print('\nfiles by coverage (bytes run):')
    for f, v in sorted(per.items(), key=lambda kv: kv[1]): print(f'{v:6}%  {f}')
    print(len(never), 'named functions never ran')
asyncio.run(main())
