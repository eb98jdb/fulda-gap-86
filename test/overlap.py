"""Text and overlap sweep (build 122): record every T() text box and panel() per frame across a tour of the game's screens,
in desktop and touch mode, and report text overlapping text, text hidden under a later panel, and text off screen."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, sys
from playwright.async_api import async_playwright
HTML = sys.argv[1] if len(sys.argv) > 1 else 'out/fulda-gap-86.html'
HOOK = r"""()=>__TD.ev(`(()=>{ if (window.__ov) return 1; window.__ov = true; window.__R = null;
  const T0 = T, P0 = panel;
  T = function (s, x, y, size, col, align = 'left', font = FU, sh = 2) { if (__R && s !== undefined && s !== '') { ctx.font = size + 'px ' + font; const w = ctx.measureText(String(s)).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; const m = ctx.getTransform(); __R.push({ k: 't', s: String(s).slice(0, 40), b: [x0 * m.a + m.e, (y - size * .45) * m.d + m.f, (x0 + w) * m.a + m.e, (y + size * .45) * m.d + m.f], a: ctx.globalAlpha }); } return T0.apply(this, arguments); };
  panel = function (x, y, w, h) { if (__R) { const m = ctx.getTransform(); __R.push({ k: 'p', b: [x * m.a + m.e, y * m.d + m.f, (x + w) * m.a + m.e, (y + h) * m.d + m.f] }); } return P0.apply(this, arguments); };
  return 1; })()`)"""
SETUP = "loadLevel(%d, 5); newGame(); SCREEN='play'; G.supply=1e5; G.lives=20; UNL=unlockedAt(29); QUAL.tick=()=>{}; HINTS_OFF=false; G.hintQ=[]; G.hintSeen={};"
STATES = {
  'title': "SCREEN='title';",
  'select': "titleInit('select');",
  'brief m12': "selectLevel(11);",
  'play m1 wave panel': SETUP % 0 + " startWave(); for (let i=0;i<30*8;i++) update(1/30);",
  'build menu': SETUP % 5 + " G.menu = { kind: 'build', slot: 2 };",
  'tower menus': SETUP % 12 + " const ts = ['trench','arty','th','aa','ce','dz'].map((ty,i)=>build(i*2, ty)).filter(Boolean); ts.forEach(t=>{upgrade(t);upgrade(t);}); G.menu = { kind: 'tower', tower: ts[1] };",
  'tower menu dz': SETUP % 12 + " const t = build(4,'dz'); upgrade(t); upgrade(t); G.menu = { kind: 'tower', tower: t };",
  'hints + cards + wave': SETUP % 12 + " startWave(); HINTS.add('flank'); G.hintQ[0].t=1; G.hintQ[0].held=true; G.hintQ[0].life=999; for (const k of ['t72','hind','shilka']) G.cards.push({type:k, t:99, age:0}); for (let i=0;i<30*3;i++) update(1/30);",
  'dead op armed': SETUP % 12 + " const d = build(4,'dz'); upgrade(d); recruitOp(d,'fo'); recruitOp(d,'fac'); opLost(G.ops.find(o=>o.kind==='fo')); draw(); const h = UI.hits.find(h=>/^ops/.test(h.id||'')); if (h) h.fn(); G.menu = { kind: 'build', slot: 1 };",
  'civilians aim': SETUP % 1 + " CIV.reset(); const P=PATHS[0]; for (let i=0;i<4;i++) CIV.L.push({ k:'walk', P, d:P.len*.4+i*12, lane:15, spd:0, ph:0, pal:i }); CIV.update(1/30); G.aim='a10';",
  'taking fire': SETUP % 5 + " const t = build(2,'th'); damageTower(t, 20);",
  'pause': SETUP % 3 + " G.paused = true;",
  'win newspaper': SETUP % 3 + " endGame('win');",
  'after action': SETUP % 3 + " endGame('win'); G.paper && (G.paper.closed = true); UI.aar = true;",
}
def inter(a, b): return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))
def area(a): return max(1, (a[2] - a[0]) * (a[3] - a[1]))
async def main():
    issues = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:150]))
        await pg.goto('file://' + os.path.abspath(HTML) + '?test'); await pg.wait_for_timeout(1000)
        await pg.evaluate(HOOK)
        for touch in (False, True):
            for name, js in STATES.items():
                try: await pg.evaluate("(s)=>__TD.ev(s)", f"UI.touch = {str(touch).lower()}; " + js + " draw(); draw(); window.__R = []; draw(); const r = window.__R; window.__R = null; r.length")
                except Exception as e: issues.append((name, touch, 'SETUP ERROR', str(e)[:120])); continue
                R = await pg.evaluate("()=>__TD.ev('1') && window.__lastR || null")
                R = json.loads(await pg.evaluate("(s)=>__TD.ev(s)", "window.__R = []; draw(); const r = JSON.stringify(window.__R); window.__R = null; r"))
                for i, a in enumerate(R):
                    if a['k'] != 't' or a.get('a', 1) < .3: continue
                    A = a['b']
                    if A[0] < -2 or A[2] > 1282 or A[1] < -2 or A[3] > 722: issues.append((name, touch, 'OFF SCREEN', a['s']))
                    for c in R[:i]:
                        if c['k'] != 'p': continue
                        P_ = c['b']; inside = P_[0] <= A[0] <= P_[2] and P_[1] <= (A[1] + A[3]) / 2 <= P_[3]
                        if inside and A[2] > P_[2] + 3: issues.append((name, touch, 'SPILLS OUT OF PANEL', a['s']))
                    for j in range(i + 1, len(R)):
                        c = R[j]; o = inter(A, c['b'])
                        if not o: continue
                        if c['k'] == 't' and c.get('a', 1) >= .3 and c['s'] != a['s'] and o > .3 * min(area(A), area(c['b'])): issues.append((name, touch, 'TEXT OVERLAP', a['s'] + '  <>  ' + c['s']))
                        if c['k'] == 'p' and o > .5 * area(A): issues.append((name, touch, 'UNDER LATER PANEL', a['s']))
        await b.close()
    seen = {}
    for n, t, k, s in issues: seen.setdefault((k, s), []).append(n + (' (touch)' if t else ''))
    for (k, s), where in sorted(seen.items()): print(f'{k:18s} {s[:70]:70s} | {", ".join(sorted(set(where)))[:90]}')
    print('ERRS', errs[:3]); print('ISSUES', len(seen))
asyncio.run(main())
