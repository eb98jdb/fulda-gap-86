import asyncio, base64, sys
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv)>1 else 'test/airsheet.png'
JS = r"""()=>__TD.ev(`(()=>{
 const L=[['A-10',a10Sprite()],['F-111',f111Sprite()],['Tornado',tornadoSprite()],['F-19',f19Sprite()],['B-52',b52Sprite()],['B-1B',b1Sprite()],['C-130',c130Sprite()],['AC-130',c130Sprite(false,true)],['An-12',c130Sprite(true)],
  ['F-15',f15Sprite()],['F-14',f14Sprite()],['Phantom',phantomSprite()],['Su-25',su25Sprite()],['Su-22',su22Sprite()],['MiG-23',mig23Sprite()],['Huey',hueySprite()],['Apache',apacheSprite()],['Chinook',chinookSprite()],['Hind',bodyHind()],['Hip',bodyHip()]];
 const sc=6, cw=100, ch=90, cols=5, rows=Math.ceil(L.length/cols); const cv=document.createElement('canvas'); cv.width=cols*cw*sc; cv.height=rows*ch*sc; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#6b7a48'; x.fillRect(0,0,cv.width,cv.height);
 L.forEach(([n,pm],i)=>{ const c=pm.canvas(), X=(i%cols)*cw, Y=Math.floor(i/cols)*ch; x.save(); x.translate((X+cw/2)*sc,(Y+ch/2)*sc); x.rotate(-Math.PI/2); x.drawImage(c,-pm.w/2*sc,-pm.h/2*sc,pm.w*sc,pm.h*sc); x.restore(); x.fillStyle='#fff'; x.font=(9*sc/2)+'px monospace'; x.fillText(n+' '+pm.w+'x'+pm.h,X*sc+8,(Y+ch)*sc-10); });
 return cv.toDataURL(); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(800)
        d = await pg.evaluate(JS)
        open(OUT,'wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
