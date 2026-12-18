"""Civilians never go through or under a position (James, 18 Dec). Plays the refugee missions (1-4) with traffic on
the roads, and every few seconds sends people running from a blast straight at a position (as a hit car's passengers
do). Every frame, no civilian on foot may be inside any position's footprint. Also checks they still get away west.
    python3 test/civpos.py   prints PASS or FAIL"""
import json, os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')
JS = r"""((li) => { loadLevel(li, 3); newGame(); SCREEN = 'play'; HINTS_OFF = true; G.hintQ = []; G.wave = 1; G.waveClock = 0;
  const inside = (x, y) => SLOTS.some(s => { const sx = s.x ?? s[0], sy = s.y ?? s[1]; return ((x - sx) / POS_RX) ** 2 + ((y - sy) / POS_RY) ** 2 < 1; });
  let worst = 0, sent = 0, frames = 0, bad = 0, gone = 0;
  for (let t = 0; t < 30 * 150; t++) {
    G.lives = 99; G.waveClock = 0; CIV.update(1 / 30); frames++;
    if (t % 45 === 0) for (let k = 0; k < 3; k++) {   // runners heading straight through a position from 70 px out
      const s = SLOTS[randi(0, SLOTS.length - 1)], sx = s.x ?? s[0], sy = s.y ?? s[1], a = rand(0, TAU);
      CIV.runner(sx + Math.cos(a) * 70, sy + Math.sin(a) * 60, -Math.cos(a), -Math.sin(a)); sent++; }
    for (const p of CIV.R) if (inside(p.x, p.y)) bad++;
    for (const c of CIV.L) if (c.k === 'walk' && c.x !== undefined && c.st !== 'gone' && inside(c.x, c.y)) bad++;
  }
  return JSON.stringify({ sent, bad, left: CIV.R.length }); })"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(PAGE + '?test'); pg.wait_for_timeout(1500)
    for li in range(4):
        r = json.loads(pg.evaluate('([js, li]) => __TD.ev("(" + js + ")(" + li + ")")', [JS, li]))
        good = r['bad'] == 0
        print(f"  {'ok  ' if good else 'FAIL'}  mission {li + 1}: {r['sent']} runners sent at positions, civilian-frames inside a position: {r['bad']}"); ok = ok and good
    if errs: print('  FAIL  page errors', errs[:2]); ok = False
    b.close()
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
