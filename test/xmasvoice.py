"""Every Christmas greeting on the title screen (XMAS.RADIO) is spoken from voice/xmas.js alone, the other packs do not hold it up,
and the pack is loaded only at Christmas (James, 24 Dec: "record audio clips for the Christmas radio messages"). Build first (./build.sh)."""
from fgpaths import ROOT, CHROME
import os
from playwright.sync_api import sync_playwright

bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
    def page(on):
        pg = b.new_page(); pg.add_init_script(f'window.requestAnimationFrame = () => 0; window.__XMAS = {on};')
        pg.on('pageerror', lambda e: bad.append('page error: ' + str(e)[:200]))
        pg.goto('file://' + os.path.join(ROOT, 'out', 'voices', 'index.html')); pg.wait_for_timeout(500); return pg
    ev = lambda pg, js: pg.evaluate('(s) => __TD.ev(s)', js)
    pg = page('false'); ev(pg, "AU.init(); AU.on = true; TTS.mode = 2; titleInit(); frame(performance.now()); 1"); pg.wait_for_timeout(300)
    if ev(pg, 'VOX.packs.xmas'): bad.append('the pack is loaded on an ordinary day')
    pg.close(); pg = page('true')
    pg.evaluate("() => __TD.ev(`(() => { const L = VOX.load; VOX.load = function (n) { if (n === 'xmas') L.call(this, n); }; AU.init(); AU.on = true; TTS.mode = 2; titleInit(); XMAS.radio(.1); return 1; })()`)")
    for _ in range(40):
        pg.wait_for_timeout(200)
        if ev(pg, 'XMAS.voiced()'): break
    else: bad.append('the voices never became ready: ' + str(ev(pg, '[AU.ctx && AU.ctx.state, VOX.packs.xmas, VOX.n].join()')))
    bad += ev(pg, "(() => { const F = []; for (const [who, t] of XMAS.RADIO.flat()) { const v = VOX.voiceFor(who); if (!v) F.push(who + ' has no voice'); else if (!VOX.plan(t, v)) F.push('not spoken: ' + who + ': ' + t); } return F; })()")
    said = ev(pg, "(() => { const N = XMAS.net; XMAS.radio(.1); N.wait = 0; XMAS.radio(.1); return !!(N.now && N.now.spoken); })()")
    if not said: bad.append('the first greeting was not spoken')
    bad += pg.evaluate("""async () => __TD.ev(`(async () => { const L = []; for (const k of new Set(XMAS.RADIO.flat().flatMap(([who, t]) => (VOX.plan(t, VOX.voiceFor(who)) || []).flat()))) { const b = await VOX.get(k); const pk = b ? b.getChannelData(0).reduce((a, x) => Math.max(a, Math.abs(x)), 0) : 0; if (!b || b.duration < .3 || pk < .05) L.push(k + ' ' + (b ? b.duration.toFixed(2) + ' s, peak ' + pk.toFixed(2) : 'does not decode')); } return L; })()`)""")
    # James, 25 Dec: "ensure" the messages play, with the carol in the background
    if not ev(pg, "MIDWINTER.update(true); MIDWINTER.playing && MIDWINTER.dk < 1"): bad.append('the carol does not play quietly behind the voice')
    ev(pg, "VOX.stop(); XMAS.net.now = null; XMAS.net.ln = 0; MIDWINTER.update(true); 1")
    if not ev(pg, "MIDWINTER.playing && MIDWINTER.dk === 1"): bad.append('the carol does not come back up')
    for m in (0, 1):
        if not ev(pg, f"TTS.mode = {m}; XMAS.voiced()"): bad.append(f'silent when the spoken radio setting was left at {m}')
    if ev(pg, "TTS.mode = 2; TTS.cycle(); XMAS.voiced()") is not False: bad.append('still speaks after being switched off')
    if not ev(pg, "TTS.cycle(); XMAS.voiced()"): bad.append('stays silent after being switched on again')
    # the phone was locked half-way through, and the sound comes back later: the greetings begin again within seconds
    again = ev(pg, "(() => { const N = XMAS.net, V = XMAS.voiced; let on = true; VOX.stop(); XMAS.voiced = () => on; N.live = true; N.now = null; N.ex = 0; N.ln = 0; N.wait = 60; XMAS.radio(.1); on = false; XMAS.radio(.1); on = true; let t = 0; while (!N.now && t < 90) { XMAS.radio(.1); t += .1; } XMAS.voiced = V; return N.now && N.now.text === XMAS.RADIO[0][0][1] ? t : 99; })()")
    if again > 5: bad.append(f'after the sound comes back the greetings take {again:.0f} s')
    b.close()
for x in bad: print(x)
print('FAIL' if bad else 'PASS')
