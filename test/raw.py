from fgpaths import ROOT, CHROME
import asyncio, base64, sys
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv)>1 else 'test/raw.png'
JS = r"""()=>__TD.ev(`(()=>{
 const W=WINTER; const sc=16, cell=34;
 const sov=[['brdm',hullBRDM(0),null,0],['bmp',hullBMP(0),turretBMP(),1],['t72',hullTank({ L: 20, W: 11, ph:0, body: camoSov(21, PAL.ol), base: PAL.ol, deck: 5, drums: true, skirt:true }),turretTank({ R: 16, rx: 5.2, ry: 4.6, gun: 15, col: PAL.ol2, seed: 23 }),-1],
  ['t80',hullTank({ L: 22, W: 12, ph:0, body: camoSov(25, PAL.olx), base: PAL.olx, deck: 7, skirt: true, turbine:true }),turretTank({ R: 17, rx: 5.6, ry: 5, gun: 16, col: cdark(PAL.ol2, .1), seed: 27, lightLeft:true }),-1],
  ['shilka',hullShilka(0),turretShilka(),0]];
 const nato=['m109','m110','mlrs','m163','gepard','itv','abrams','bradley','ace'];
 const rows=[sov.map(([k,h,t,o])=>[h,t,o]), nato.map(k=>[RAW[k].h,RAW[k].t,RAW[k].o])];
 const cv=document.createElement('canvas'); cv.width=9*cell*sc; cv.height=2*cell*sc/1.4; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#6b7a48'; x.fillRect(0,0,cv.width,cv.height);
 rows.forEach((r,ri)=>r.forEach(([h,t,o],i)=>{ const c=document.createElement('canvas'); c.width=cell; c.height=cell*0.7; const cx=c.getContext('2d'); const X=cell/2,Y=c.height/2;
   if(h) cx.drawImage(h.canvas(),Math.round(X-h.w/2),Math.round(Y-h.h/2)); if(t){ const sh=t.copy().map(c=>c?rgba(8,10,6,95):0); cx.drawImage(sh.canvas(),Math.round(X+o-t.w/2)+1,Math.round(Y-t.h/2)+1); cx.drawImage(t.canvas(),Math.round(X+o-t.w/2),Math.round(Y-t.h/2)); }
   x.drawImage(c,i*cell*sc,ri*c.height*sc,cell*sc,c.height*sc); }));
 return cv.toDataURL(); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(800)
        d = await pg.evaluate(JS)
        open(OUT,'wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
