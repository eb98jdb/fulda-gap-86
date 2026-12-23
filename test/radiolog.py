"""Closing and scrolling the radio log (James, 23 Dec: "can't close radio log on iPhone"): its close button and, on a
touchscreen, its scroll buttons answer a tap on an iPhone, an iPad and a desktop screen, are big enough for a finger, and are not
under the status panel or the call-in buttons.
The game's frame loop is off (as in touchaim.py): the test draws after each step, so a slow CI runner cannot leave a tap waiting for
a frame (the fast gate failed here on 23 Dec and passed on the same commit)."""
import sys
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright
F = []


def play(b, name, w, h, touch):
    c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': min(w, h), 'height': max(w, h)} if touch else None, is_mobile=touch, has_touch=touch)
    c.add_init_script("try { localStorage.setItem('fuldagap86_touchtips', '1'); } catch (e) { }")
    c.add_init_script('window.requestAnimationFrame = () => 0;')
    pg = c.new_page(); pg.on('pageerror', lambda e: F.append(f'{name}: page error {str(e)[:160]}'))
    pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); pg.wait_for_timeout(900)
    ev = lambda s: pg.evaluate('s => __TD.ev(s)', s)

    def tap(hid):   # in the middle of the control with this id; its size on the glass, in CSS pixels
        q = ev(f"(() => {{ const h = UI.prev.find(h => h.id === '{hid}'); if (!h) return null; const r = cvs.getBoundingClientRect(); return [r.left + VIEW.ox + (h.x + h.w / 2) * VIEW.s, r.top + VIEW.oy + (h.y + h.h / 2) * VIEW.s, h.w * VIEW.s, h.h * VIEW.s]; }})()")
        if not q: F.append(f'{name}: no {hid} control'); return [0, 0]
        if touch: pg.touchscreen.tap(q[0], q[1])
        else: pg.mouse.click(q[0], q[1])
        pg.wait_for_timeout(60); ev('draw(); draw(); 1'); return q[2:]
    # a late mission: two rows of call-in buttons, so the log lies over its own LOG tab
    ev(f"""UI.touch = {str(touch).lower()}; loadLevel(20, 11); newGame(); SCREEN = 'play'; G.paused = false; G.hintQ = [];
      G.radioLog = []; for (let i = 0; i < 40; i++) G.radioLog.push({{ t: i, from: 'SABRE 3', col: '#a8e070', text: 'Message number ' + i, at: null, pri: 1 }}); UI.radioLog = false; UI.logOff = 0; draw(); draw(); draw(); 1""")
    tap('radlog')
    if not ev('!!UI.radioLog'): F.append(f'{name}: LOG did not open the log'); ev('UI.radioLog = true; draw(); draw(); 1')
    if touch:
        tap('logs1')
        if ev('UI.logOff') != 3: F.append(f"{name}: the up button did not scroll (offset {ev('UI.logOff')})")
        tap('logs-1')
        if ev('UI.logOff') != 0: F.append(f"{name}: the down button did not scroll back (offset {ev('UI.logOff')})")
    if len(sys.argv) > 1: pg.screenshot(path=f'{sys.argv[1]}/log_{name}.png')
    over = ev("(() => { const R = UI.prev.find(h => h.id === 'logpanel'); return [R.y < UI.crtR[3], UI.prev.some(h => h.abil && h.cx - h.r < R.x + R.w && h.cy - h.r < R.y + R.h)]; })()")
    if over[0]: F.append(f'{name}: the status panel covers the top of the log')
    if over[1]: F.append(f'{name}: the call-in buttons cover the bottom of the log')
    size = tap('logx')
    if ev('!!UI.radioLog'): F.append(f'{name}: the close button did not close the log')
    if touch and min(size) < 18: F.append(f'{name}: the close button is only {size[0]:.0f} x {size[1]:.0f} px on the screen')
    c.close()


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    play(b, 'iPhone', 844, 390, True); play(b, 'iPad', 1180, 820, True); play(b, 'desktop', 1280, 720, False)
    b.close()
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
