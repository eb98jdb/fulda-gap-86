from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(600)
        await pg.evaluate("""()=>{const T=__TD;T.G.supply=9999;const a=T.build(11,'arty');T.upgrade(a);T.upgrade(a);
          const k=[['th','A',13],['th','B',12],['aa','A',10],['aa','B',9],['arty','A',8],['arty','B',6],['trench','A',7],['trench','B',5]];
          for(const [ty,br,s] of k){const t=T.build(s,ty);T.upgrade(t);T.upgrade(t);T.upgrade(t,br);T.upgrade(t,br);}
          T.G.cards=[];}""")
        await pg.mouse.click(400,370); await pg.wait_for_timeout(200)
        await pg.mouse.move(400+46,370-50); await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/branch.png')
        Image.open('test/branch.png').crop((150,150,750,600)).resize((1200,900),Image.NEAREST).save('test/branchz.png')
        await b.close()
asyncio.run(main())
