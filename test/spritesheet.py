"""Contact sheets of every sprite: ground vehicles (Soviet and NATO), aircraft, infantry and icons.
Usage: python3 test/spritesheet.py [outdir]"""
from fgpaths import ROOT, CHROME
import asyncio, base64, sys, os
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out/sprites'
JS = r"""(which)=>__TD.ev(`(()=>{
  const which = '${which}', sc = which === 'air' ? 3 : which === 'icons' ? 4 : 6;
  const items = [];
  const isSet = s => s && s.fr && s.n;
  if (which === 'sov' || which === 'nato') {
    const src = which === 'sov' ? SPR : SPR.veh, skip = new Set(['veh','art','sol','solGB','inf','vdv','spz','eng','hind','hip','a10','f111','c130','mc130','ac130','b52','f19','f15','su25','mig23','su22','f14','phantom','tornado','sr71','tr1','e3','tu95','an12','huey','uh60','apache','chinook','mh6','b1','f117','canopy','canopyS','gradE','bossSpot']);
    for (const k of Object.keys(src)) { const v = src[k]; if (skip.has(k) || !v || (!v.hull && !v.tur) ) continue; items.push([k, v], [k, v], [k, v]); }
  } else if (which === 'air') {
    for (const k of Object.keys(SPR)) { const v = SPR[k]; if (isSet(v) && v.S > 14) items.push([k, v]); }
    for (const k of ['hind', 'hip']) items.push([k, SPR[k].hull]);
  } else if (which === 'inf') {
    for (const k of ['inf', 'vdv', 'spz']) items.push([k, SPR[k].hull]); for (const k of ['sol', 'solGB']) if (SPR[k]) items.push([k, SPR[k]]);
  }
  if (which === 'icons') {
    const ks = Object.keys(ICONS); const cols = 10, cw = 22, ch = 26, cv = document.createElement('canvas'); cv.width = cols * cw * sc; cv.height = Math.ceil(ks.length / cols) * ch * sc; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a2e22'; x.fillRect(0, 0, cv.width, cv.height);
    ks.forEach((k, i) => { const im = ICONS[k], X = (i % cols) * cw, Y = Math.floor(i / cols) * ch; x.drawImage(im, (X + cw / 2 - im.width / 2) * sc, (Y + 2) * sc, im.width * sc, im.height * sc); x.fillStyle = '#ddd'; x.font = '11px monospace'; x.textAlign = 'center'; x.fillText(k, (X + cw / 2) * sc, (Y + ch - 2) * sc); });
    return cv.toDataURL();
  }
  const cell = which === 'air' ? 70 : 34, cols = which === 'air' ? 6 : 6, rowsN = Math.ceil(items.length / cols);
  const bands = which === 'air' || which === 'sov' || which === 'nato' ? ['#6b7a48'] : ['#6b7a48', '#c9ccc4'];
  const cv = document.createElement('canvas'); cv.width = cols * cell * sc; cv.height = rowsN * bands.length * cell * sc; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  bands.forEach((bg, bi) => {
    const oy = bi * rowsN * cell; x.fillStyle = bg; x.fillRect(0, oy * sc, cv.width, rowsN * cell * sc);
    items.forEach(([k, v], i) => {
      const t = document.createElement('canvas'); t.width = cell; t.height = cell; const c = t.getContext('2d'); c.imageSmoothingEnabled = false;
      const ang = which === 'air' ? -Math.PI / 2 + .35 : [-Math.PI / 2, -Math.PI / 4, 0][i % 3];
      if (isSet(v)) { drawRotSh(c, v, cell / 2 + 3, cell / 2 + 4, ang); drawRot(c, v, cell / 2, cell / 2, ang); }
      else { drawVehicleSh(c, v, cell, cell, ang, ang); drawVehicle(c, v, cell, cell, ang, ang); }
      const X = (i % cols) * cell, Y = oy + Math.floor(i / cols) * cell; x.drawImage(t, X * sc, Y * sc, cell * sc, cell * sc);
      if (which === 'air' || i % 3 === 0) { x.fillStyle = bi ? '#222' : '#fff'; x.font = 'bold 14px monospace'; x.fillText(k, X * sc + 6, (Y + cell) * sc - 6); }
    });
  });
  return cv.toDataURL(); })()`)"""
async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1000)
        for w in ['sov', 'nato', 'air', 'inf', 'icons']:
            try:
                d = await pg.evaluate(JS, w); open(f'{OUT}/{w}.png', 'wb').write(base64.b64decode(d.split(',')[1])); print('wrote', w)
            except Exception as e: print(w, 'ERR', str(e)[:300])
        print('ERRS', errs); await b.close()
asyncio.run(main())
