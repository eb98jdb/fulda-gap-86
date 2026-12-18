from fgpaths import ROOT, CHROME
import asyncio, base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':640,'height':360})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=12'); await pg.wait_for_timeout(1200)
        d = await pg.evaluate("""()=>{const c=document.createElement('canvas'); c.width=6*100; c.height=100; const x=c.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#2a2e20'; x.fillRect(0,0,600,100);
          ['f111','f19','b52','b1','ac130','a10'].forEach((k,i)=>x.drawImage(UI.icon['badge_'+k], i*100+2, 2, 96, 96)); return c.toDataURL()}""")
        open('test/badges.png','wb').write(base64.b64decode(d.split(',')[1]))
        await b.close()
asyncio.run(main())
