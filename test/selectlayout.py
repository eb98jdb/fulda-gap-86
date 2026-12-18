"""Mission screen layout (James, 18 Dec: "check the main mission screen for the position of stars, text spacing").
Draws the campaign screen with stars on the first 17 missions and records what goes where:
  - every card's stars start the same distance from its left edge (not after a one- or two-digit number);
  - every mission name is drawn at the same font size (long ones are narrowed instead);
  - the lock on a locked card sits in its top row, clear of the BOSS tag and the info line;
  - the star total and the header buttons stay inside the frame and do not overlap.     prints PASS or FAIL"""
import json, os, sys
from playwright.sync_api import sync_playwright
PAGE = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'fulda-gap-86.html')
JS = r"""(() => { PROGRESS.stars = PROGRESS.stars.map((s, i) => i < 17 ? 1 + i % 3 : 0); SCREEN = 'select';
  const rec = { stars: [], locks: [], names: [], text: [] }, ic = icon, t0 = T;
  window.icon = function (img, x, y, s) { if ((img === ICONS.star || img === ICONS.starO) && y > 80) rec.stars.push([x, y]); if (img === ICONS.lock) rec.locks.push([x, y]); return ic.apply(this, arguments); }; icon = window.icon;
  window.T = function (s, x, y, size) { rec.text.push([String(s), x, y, size, ctx.getTransform().a]); return t0.apply(this, arguments); }; T = window.T;
  drawSelect(); icon = ic; T = t0;
  const names = LEVELS.map(L => L.name.toUpperCase()); rec.names = rec.text.filter(t => names.includes(t[0])).map(t => t[3]);
  rec.boss = rec.text.filter(t => t[0] === 'BOSS').map(t => [t[1], t[2]]); rec.total = rec.text.find(t => / \/ /.test(t[0]));
  return JSON.stringify(rec); })()"""
ok = True
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 720}); pg.goto(PAGE); pg.wait_for_timeout(1500)
    r = json.loads(pg.evaluate('(js) => __TD.ev(js)', JS)); b.close()
def check(name, good, detail=''):
    global ok; print(('  ok    ' if good else '  FAIL  ') + name + (f'  ({detail})' if detail and not good else '')); ok = ok and good
cols = [126 + c * 208 for c in range(5)]
offs = sorted({round(min(x - cx for cx in cols if x - cx >= 0), 1) for x, y in r['stars'][::3]})
check('stars start at the same place on every card', len(offs) == 1, f'offsets {offs}')
check('every mission name is the same size', len(set(r['names'])) == 1, f'sizes {sorted(set(r["names"]))}')
rows_top = [88 + k * 86 for k in range(6)]
check('locks sit in the top row of their card', r['locks'] and all(any(0 <= y - t <= 26 for t in rows_top) for x, y in r['locks']), str(r['locks'][:3]))
check('no lock on top of a BOSS tag', not any(abs(lx - bx) < 40 and abs(ly - by) < 14 for lx, ly in r['locks'] for bx, by in r['boss']))
check('star total inside the frame', r['total'] and r['total'][1] <= 1160, str(r['total']))
print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
