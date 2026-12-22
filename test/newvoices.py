"""The F-104 and pilot-rescue radio lines can really be spoken from the recorded packs (22 Dec): a pack without its POOL
entry holds the recordings but never plays them. Build first (./build.sh)."""
from fgpaths import ROOT, CHROME
import os
from playwright.sync_api import sync_playwright

WANT = {'ALLGÄU 1': None, 'HOG 1-1': ['mayday'], 'PIG 2': ['mayday'], 'BLACKBIRD 2': ['mayday'], 'JOLLY 2-1': ['jolly', 'jollyOut'], 'KEYHOLE': ['linkS', 'linkI', 'hip', 'hipOut'],
        'STEEL 1': ['link'], 'NAIL 1': ['link', 'nail'], 'GRIZZLY 1': ['link']}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); pg = b.new_page()
    pg.goto('file://' + os.path.join(ROOT, 'out', 'voices', 'index.html')); pg.wait_for_timeout(600)
    pg.evaluate("""() => __TD.ev(`(() => { for (const p of VOX_PACKS) if (p.startsWith('common')) VOX.load(p); return 1; })()`)""")
    for _ in range(60):
        pg.wait_for_timeout(250)
        if pg.evaluate("""() => __TD.ev(`!!(VOX.voiceFor('ALLGÄU 1') && VOX.voiceFor('JOLLY 2-1') && VOX.voiceFor('HOG 1-1') && VOX.voiceFor('KEYHOLE') && VOX.voiceFor('NAIL 1'))`)"""): break
    pg.wait_for_timeout(1500)
    bad = pg.evaluate("""(W) => __TD.ev(`(W => { const F = []; for (const who in W) { const L = W[who] ? W[who].flatMap(k => PILOT.say[k] || F104.say[k]) : Object.keys(F104.say).filter(k => k !== 'nail').flatMap(k => F104.say[k]).concat(PILOT.say.mayday);
      const v = VOX.voiceFor(who); if (!v) { F.push(who + ' has no voice'); continue; } for (const t of L) if (!VOX.plan(t, v)) F.push(who + ': ' + t); } return F; })(${JSON.stringify(W)})`)""", WANT)
    b.close()
for x in bad: print('not spoken:', x)
print('FAIL' if bad else 'PASS')
