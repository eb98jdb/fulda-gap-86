"""What each model's shape was checked against, from TRUE and TRUE_LAND (src/02za_true.js), and which still need work.

    python3 test/true_list.py            (build first: ./build.sh)
"""
from fgpaths import ROOT, CHROME
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch(); pg = b.new_page()
    pg.goto('file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')); pg.wait_for_timeout(700)
    A = pg.evaluate('(s) => __TD.ev(s)', '({ ...TRUE, ...TRUE_LAND })'); b.close()
for tag, title in [('estimate', 'No view from above, or none on record'), ('photo', 'Photograph from above only'), ('drawing', 'Plan drawing of a relative, or of part')]:
    L = [(k, t['gap']) for k, t in A.items() if t['by'] == tag and t.get('gap')]
    print(f'\n{title} ({len(L)})'); [print(f'  {k:18} {g}') for k, g in L]
print(f"\nPlan drawing seen and measured: {sum(t['by'] == 'drawing' and not t.get('gap') for t in A.values())} of {len(A)}")
