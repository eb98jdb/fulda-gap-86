from fgpaths import ROOT, CHROME
import asyncio, base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        d = await pg.evaluate("""()=>{const A=__TD.SPR.art, ks=['ac130','b52','b1','an12','su25','mig23'], cv=document.createElement('canvas'); cv.width=ks.length*80*6; cv.height=80*6; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#556b3a'; x.fillRect(0,0,cv.width,cv.height); ks.forEach((k,i)=>x.drawImage(A[k],i*480+10,10,A[k].width*6,A[k].height*6)); return cv.toDataURL()}""")
        open('test/art.png','wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
