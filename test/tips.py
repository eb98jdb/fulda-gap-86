from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        await pg.evaluate("""()=>{const G=__TD.G; G.supply=9999; G.abilLv.a10=2; const t=build(18,'th'); upgrade(t);upgrade(t);upgrade(t,'A'); t.smokeCd=0; G.menu={kind:'tower',tower:t}; camCentre(t.x,t.y); G.cards=[]; G.radio=[]; draw(); UI.hover=UI.prev.find(h=>h.id==='smoke'); draw();}""")
        await pg.screenshot(path='test/tip1.png')
        await pg.evaluate("""()=>{const G=__TD.G; G.menu=null; draw(); UI.hover=UI.prev.find(h=>h.id==='up_a10'); draw();}""")
        await pg.screenshot(path='test/tip2.png')
        a=Image.open('test/tip1.png'); b2=Image.open('test/tip2.png'); W=Image.new('RGB',(1280,1440)); W.paste(a,(0,0)); W.paste(b2,(0,720)); W.resize((960,1080)).save('test/tips.png')
        await b.close()
asyncio.run(main())
