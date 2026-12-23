"""Moving a trench's rally point by touch (James, 23 Dec), on an iPhone and an iPad screen: the flag button takes two
taps, a road tap moves the squad, CANCEL cancels even with a road in range behind it, a tap out of range can be tried
again, "Out of range" waits for a tap on the map, and the wording says tap on a touchscreen and click with a mouse."""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
PAGE = f'file://{ROOT}/out/fulda-gap-86.html'
F = []


def play(b, name, w, h, touch):
    c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': min(w, h), 'height': max(w, h)} if touch else None, is_mobile=touch, has_touch=touch)
    c.add_init_script("try { localStorage.setItem('fuldagap86_touchtips', '1'); } catch (e) { }")
    pg = c.new_page(); pg.on('pageerror', lambda e: F.append(f'{name}: page error {str(e)[:160]}'))
    pg.goto(PAGE); pg.wait_for_timeout(900)
    ev = lambda s: pg.evaluate('s => __TD.ev(s)', s)
    bad = lambda ok, msg: None if ok else F.append(f'{name}: {msg}')

    def tap(q):
        x, y = ev(f"(() => {{ const r = cvs.getBoundingClientRect(); return [r.left + VIEW.ox + {q[0]} * VIEW.s, r.top + VIEW.oy + {q[1]} * VIEW.s]; }})()")
        if touch: pg.touchscreen.tap(x, y)
        else: pg.mouse.click(x, y)
        pg.wait_for_timeout(200)

    def said():   # every text drawn over the next few frames
        ev("SAID.clear(); 1"); pg.wait_for_timeout(200); return ev("[...SAID]")
    state = lambda: ev("({ rally: !!G.rally, at: [Math.round(G.towers[0].rx), Math.round(G.towers[0].ry)] })")
    # a trench beside the road in the middle of the screen, no enemies
    ev(f"""UI.touch = {str(touch).lower()}; loadLevel(3, 11); newGame(); SCREEN = 'play'; G.paused = false; G.supply = 5000; G.hintQ = [];
      globalThis.SAID = new Set(); globalThis.T0 = T; T = function (s) {{ SAID.add(String(s)); return T0.apply(this, arguments); }};
      globalThis.SL = SLOTS.map((s, i) => [nearestRoad(s[0], s[1]).d, i]).sort((a, b) => a[0] - b[0])[0][1];
      build(SL, 'trench'); camCentre(...SLOTS[SL]); 1""")
    pg.wait_for_timeout(200); start = state()['at']
    road = lambda ds: ev(f"(() => {{ const t = G.towers[0], n = nearestRoad(t.x, t.y), P = PATHS[n.path]; for (const k of {ds}) {{ const q = pathAt(P, n.s + k); if (dist(q.x, q.y, t.x, t.y) < 150) return [sX(q.x), sY(q.y)]; }} }})()")
    # the flag button
    tap(ev("[sX(G.towers[0].x), sY(G.towers[0].y)]"))
    flag = ev("(() => { const h = UI.prev.find(h => h.id === 'rally'); return h && [h.cx, h.cy]; })()")
    if not flag: F.append(f'{name}: no flag button on the trench menu'); c.close(); return
    tap(flag)
    if touch:
        txt = said(); bad(any('Tap a road point' in s for s in txt), 'the flag card does not say tap'); tap(flag)
    bad(state()['rally'], 'the flag button did not start setting the rally point')
    txt = said(); line = next((s for s in txt if s.startswith('SET RALLY POINT')), '')
    if touch:
        bad('tap' in line and 'click' not in line, f'touch instructions read "{line}"')
        bad('Out of range' not in txt, '"Out of range" shown before a spot was tapped')
    else: bad('right-click to cancel' in line, f'mouse instructions read "{line}"')
    # out of range: nothing moves, and the next tap still sets it
    far = ev("(() => { const t = G.towers[0]; for (let y = 200; y < 560; y += 20) for (let x = 340; x < 940; x += 20) if (dist(wX(x), wY(y), t.x, t.y) > 240 && !hitAt(x, y)) return [x, y]; })()")
    tap(far); s = state()
    bad(s['at'] == start, 'a tap out of range moved the squad'); bad(s['rally'], 'a tap out of range ended rally setting')
    tap(road('[110, -110, 80, -80]')); s = state()
    bad(s['at'] != start, 'a road tap did not move the rally point'); bad(not s['rally'], 'still setting the rally point after moving it')
    # CANCEL with a road in range right behind it
    ev("""(() => { const t = G.towers[0], n = nearestRoad(t.x, t.y); t.rx = n.x; t.ry = n.y; const q = pathAt(PATHS[n.path], n.s + 40);
      setZoom(1.4); CAM.x += q.x - wX(LW / 2); CAM.y += q.y - wY(625); G.rally = t; })(), 1""")
    pg.wait_for_timeout(200); before = state()['at']
    near = ev("(() => { const t = G.towers[0], n = nearestRoad(wX(LW / 2), wY(625)); return n.d < 60 && dist(n.x, n.y, t.x, t.y) <= 170 && dist(n.x, n.y, t.rx, t.ry) > 10; })()")
    bad(near, 'test setup: no road in range behind CANCEL')
    tap([640, 625]); s = state()
    bad(s['at'] == before, 'CANCEL moved the squad'); bad(not s['rally'], 'CANCEL did not cancel')
    c.close()


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    play(b, 'iPhone', 844, 390, True); play(b, 'iPad', 1180, 820, True); play(b, 'desktop', 1280, 720, False)
    b.close()
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
