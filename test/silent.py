"""Every radio line written out in full in src/ can really be spoken, and so can the lines built from counts and mission names (24 Dec: about one
line in four showed on screen with no voice, the last line of the campaign among them). A line is spoken only if every sentence of it is
recorded for that station, so a changed word needs a new recording: tools/voice/extra_silent.py. Build first (./build.sh); needs npm ci."""
from fgpaths import ROOT, CHROME
import json, os, subprocess
from playwright.sync_api import sync_playwright

LINES = json.loads(subprocess.run(['node', os.path.join(ROOT, 'test', 'radiolines.js')], capture_output=True, text=True, check=True).stdout)
FIXED = [[a, b, c] for a, b, c in LINES if 'old school ways' not in b]   # the cheat's reply is a joke for the screen
for n in range(1, 41):
    u = 'enemy unit' if n == 1 else 'enemy units'
    for t in ['', ', a tank'] if n == 1 else ['', f', {min(n, 20)} of them tanks', ', 1 of them a tank']:
        FIXED += [['HABU 21', f'Radar picture is down the datalink. I count {n} {u} in the gap{t}.', 'count'], ['KEYHOLE', f'Imagery in. I count {n} {u} in the gap{t}.', 'count']]
for w in ['M203 grenades', 'M249 SAWs', 'LAW rockets']: FIXED += [['EAGLE 5', f'I see green. Pallets out: {w}, ammo and water.', 'resupply'], ['EAGLE 5', f'Kicking out the load. You have {w}. Good luck down there.', 'resupply']]
SPOKEN = """(L) => { window.__L = L; return __TD.ev(`(() => __L.filter(([w, t]) => { const v = VOX.voiceFor(CALL[w] ? CALL[w][0] : w); return !v || !VOX.plan(t, v); }).map(x => x[2] + ' ' + x[0] + ': ' + x[1]))()`); }"""
MISSION = """(li) => __TD.ev(`(() => { const F = [], o = RADIO.say; loadLevel(${li}, 5); RADIO.say = function (w, t) { const f = CALL[w] ? CALL[w][0] : w, v = VOX.voiceFor(f); if (!v || !VOX.plan(t, v)) F.push('mission ${li + 1} ' + f + ': ' + t); return o.apply(this, arguments); };
  try { for (const r of ['win', 'lose']) { newGame(); G.wave = 2; endGame(r); G.paper = null; } newGame(); WAVES.forEach((w, i) => waveRadio(i)); } finally { RADIO.say = o; newGame(); } return F; })()`)"""


def wait(pg, name):
    for _ in range(120):
        if pg.evaluate("(n) => __TD.ev(`VOX.packs['${n}'] === 1 && !![...document.scripts].find(s => s.src.includes('/${n}.js') && s.__done)`)", name): return
        pg.wait_for_timeout(100)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("window.requestAnimationFrame = () => 0; document.addEventListener('load', e => { if (e.target.tagName === 'SCRIPT') e.target.__done = 1; }, true);")
    pg.goto('file://' + os.path.join(ROOT, 'out', 'voices', 'index.html')); pg.wait_for_timeout(600)
    common = pg.evaluate("() => __TD.ev(`(() => { const C = VOX_PACKS.filter(p => p.startsWith('common')); for (const p of C) VOX.load(p); return C; })()`)")
    for c in common: wait(pg, c)
    bad = pg.evaluate(SPOKEN, FIXED); built = []
    for li in range(30):
        m = f'm{li + 1:02d}'; pg.evaluate("(m) => __TD.ev(`VOX.load('${m}'), 1`)", m); wait(pg, m); built += pg.evaluate(MISSION, li)
    if pg.evaluate("() => __TD.ev(`VOX.sentences('Dug in near St. Pauli. Woods on fire near Hann. Münden.').length`)") != 2: built.append('St. Pauli and Hann. Münden are cut in two')
    b.close()
print(len(FIXED), 'fixed lines,', len(bad), 'silent;', len(built), 'silent mission lines')
for x in bad + built: print('not spoken:', x)
print('ERRS', errs[:3]); print('PASS' if not bad and not built and not errs else 'FAIL')
raise SystemExit(1 if bad or built or errs else 0)
