# renders the home-screen icons with the game's own fonts and sprites
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'test'))   # for fgpaths
from fgpaths import ROOT, CHROME
import asyncio, base64
from playwright.async_api import async_playwright
JS = r"""()=>{
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const g = x.createRadialGradient(S*.5, S*.42, 40, S*.5, S*.5, S*.75); g.addColorStop(0, '#2c3320'); g.addColorStop(1, '#0b0c09'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  // a T-72 seen from above, from the game's own sprite set, faint behind the lettering
  try { const set = __TD.ev('V.t72 ? V.t72.hull : null'); } catch (e) {}
  x.imageSmoothingEnabled = false;
  const art = __TD.ev('SPR.art.tu95'); if (art) { x.globalAlpha = .28; x.save(); x.translate(S * .5, S * .52); x.rotate(-Math.PI / 2 - .5); x.drawImage(art, -art.width * 2.6, -art.height * 2.6, art.width * 5.2, art.height * 5.2); x.restore(); x.globalAlpha = 1; }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const fit = (t, px, w) => { x.font = px + "px 'Black Ops One'"; const k = Math.min(1, w / x.measureText(t).width); x.font = Math.floor(px * k) + "px 'Black Ops One'"; };
  fit('FULDA GAP', 92, S * .76); x.fillStyle = '#000'; x.fillText('FULDA GAP', S / 2 + 4, 170 + 4); x.fillStyle = '#efe6c8'; x.fillText('FULDA GAP', S / 2, 170);
  fit("'86", 232, S * .7); x.fillStyle = '#000'; x.fillText("'86", S / 2 + 6, 380 + 6); x.fillStyle = '#efe6c8'; x.fillText("'86", S / 2, 380);
  x.fillStyle = '#c8281e'; x.fillRect(96, 408, S - 192, 10);
  fit('HOLD THE LINE', 50, S * .66); x.fillStyle = '#e8402a'; x.fillText('HOLD THE LINE', S / 2, 470);
  const out = {}; for (const n of [512, 192, 180]) { const d = document.createElement('canvas'); d.width = d.height = n; const y = d.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, n, n); out[n] = d.toDataURL('image/png'); }
  return out; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page()
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1500)
        await pg.evaluate("()=>document.fonts.ready")
        r = await pg.evaluate(JS)
        for n, u in r.items(): open(f'{ROOT}/assets/icon-{n}.png', 'wb').write(base64.b64decode(u.split(',')[1]))
        await b.close()
asyncio.run(main())
