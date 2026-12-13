from fgpaths import ROOT, CHROME
import asyncio, base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        d = await pg.evaluate("""()=>__TD.ev(`(()=>{ const S=['brdm','bmp','t72','t80','shilka','boss','bossSpot','bossCmd'].filter(k=>SPR[k]), N=['m109','m110','mlrs','m163','gepard','itv','abrams','bradley','ace'];
          const sc=6, cell=64, cv=document.createElement('canvas'); cv.width=Math.max(S.length,N.length)*cell*sc; cv.height=2*cell*sc; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#5a6a3a'; x.fillRect(0,0,cv.width,cv.height);
          const one=(v,i,row)=>{ const c=document.createElement('canvas'); c.width=c.height=cell; const cx=c.getContext('2d'); if(v.hull){ drawRotSh(cx,v.hull,cell/2+1,cell/2+1,-Math.PI/2); drawRot(cx,v.hull,cell/2,cell/2,-Math.PI/2);} if(v.tur) drawRot(cx,v.tur,cell/2,cell/2-(v.tox||0),-Math.PI/2); x.drawImage(c,i*cell*sc,row*cell*sc,cell*sc,cell*sc); };
          S.forEach((k,i)=>one(SPR[k],i,0)); N.forEach((k,i)=>one(SPR.veh[k],i,1)); return cv.toDataURL(); })()`)""")
        open('test/sheet.png','wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
