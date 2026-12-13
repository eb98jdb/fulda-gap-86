from fgpaths import ROOT, CHROME
import sys, asyncio, json
from playwright.async_api import async_playwright
URL=f'file://{ROOT}/out/fulda-gap-86.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: '+str(e)))
        await pg.goto(URL)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='test/title.png')
        await pg.goto(URL+'?test'); await pg.wait_for_timeout(1200)
        await pg.evaluate("""()=>{const T=__TD; T.G.supply=5000;
          T.build(5,'th'); T.build(7,'trench'); T.build(3,'arty'); T.build(6,'aa'); T.build(8,'trench'); T.build(11,'arty');
          T.build(4,'th'); T.build(0,'aa');
          const tw=T.G.towers; T.upgrade(tw[0]);T.upgrade(tw[0]);T.upgrade(tw[0],'A');
          T.upgrade(tw[2]);T.upgrade(tw[2]);T.upgrade(tw[2],'B');
          T.upgrade(tw[1]);T.upgrade(tw[1]);T.upgrade(tw[1],'A');
          T.upgrade(tw[3]);T.upgrade(tw[3]);T.upgrade(tw[3],'B');
          T.upgrade(tw[6]);T.upgrade(tw[6]);T.upgrade(tw[6],'B');
          T.upgrade(tw[7]);T.upgrade(tw[7]);T.upgrade(tw[7],'A');
          T.upgrade(tw[5]);T.upgrade(tw[5]);T.upgrade(tw[5],'A');
          T.G.wave=7; T.startWave(); for(let i=0;i<600;i++)T.update(1/60);
          T.cast('a10',560,540); T.cast('f111',620,450); T.cast('mines',700,395);
          for(let i=0;i<70;i++)T.update(1/60);
        }""")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='test/play1.png')
        await pg.evaluate("()=>{for(let i=0;i<90;i++)__TD.update(1/60);}")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path='test/play2.png')
        print('\n'.join(errs[:20]))
        await b.close()
asyncio.run(main())
