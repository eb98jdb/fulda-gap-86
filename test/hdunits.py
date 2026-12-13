"""Visual regression for the detailed-units trial (preview/units.html): fixed views of the vector T-72, A-10 and
Hind, compared with approved pictures in test/golden/hd/. A view passes when the pictures match within a small
tolerance (antialiasing differs a little between machines). After a deliberate art change, look at the new
pictures in /tmp/hdunits/ and approve them with

    python3 test/hdunits.py --approve
"""
import os, sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'file://' + os.path.join(ROOT, 'preview', 'units.html')
GOLD = os.path.join(ROOT, 'test', 'golden', 'hd')
OUT = '/tmp/hdunits'
CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
VIEWS = ['overview', 'blender_4', 'blender_8', 't72_1', 't72_4', 't72_16', 'a10_4', 'a10_16', 'hind_4', 'hind_16']
MEAN_MAX, SHARE_MAX = 1.5, 0.01   # mean difference per channel (0-255), share of pixels differing by more than 40


def main():
    approve = '--approve' in sys.argv; os.makedirs(OUT, exist_ok=True); bad, errs = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        pg = b.new_page(viewport={'width': 900, 'height': 600}); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        for v in VIEWS:
            pg.goto(f'{PAGE}?shot={v}'); pg.wait_for_function('window.__ready', timeout=20000)
            path = f'{OUT}/{v}.png'; pg.screenshot(path=path)
            gold = f'{GOLD}/{v}.png'
            if approve: os.makedirs(GOLD, exist_ok=True); Image.open(path).convert('RGB').save(gold); print(f'  approved  {v}'); continue
            if not os.path.exists(gold): bad.append(v); print(f'  FAIL  {v}: no approved picture (run with --approve)'); continue
            a = np.asarray(Image.open(path).convert('RGB'), dtype=np.int16); g = np.asarray(Image.open(gold).convert('RGB'), dtype=np.int16)
            if a.shape != g.shape: bad.append(v); print(f'  FAIL  {v}: size {a.shape} vs {g.shape}'); continue
            d = np.abs(a - g); mean, share = float(d.mean()), float((d.max(axis=2) > 40).mean())
            ok = mean <= MEAN_MAX and share <= SHARE_MAX; bad += [] if ok else [v]
            print(f"  {'ok  ' if ok else 'FAIL'}  {v:<9} mean diff {mean:.2f}, pixels changed {share * 100:.2f}%")
        b.close()
    print('ERRS', errs[:3]); ok = not bad and not errs
    print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
