from fgpaths import ROOT, CHROME
import asyncio, base64, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        d = await pg.evaluate("""()=>{const A=SPR.art, ks=['b52','ac130']; const W=ks.reduce((s,k)=>s+A[k].width*4+20,0), H=Math.max(...ks.map(k=>A[k].height*4)); const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle='#6a7a4a'; x.fillRect(0,0,W,H); x.imageSmoothingEnabled=false; let o=0; for(const k of ks){x.drawImage(A[k],o,0,A[k].width*4,A[k].height*4); o+=A[k].width*4+20;} return c.toDataURL();}""")
        open('test/spr.png','wb').write(base64.b64decode(d.split(',')[1])); print(errs)
        await b.close()
asyncio.run(main())
