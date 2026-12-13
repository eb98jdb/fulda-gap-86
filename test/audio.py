from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(600)
        await pg.mouse.click(640,536); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""async()=>{const out=[AU.ctx&&AU.ctx.state];
          for(const f of ['rifle','mg','vulcan','autocannon','howitzer','tankgun','rocket','missile','explosion','thud','ricochet','brrrt','click','build','coin','horn','alarm','distant']){ try{ AU.last={}; f==='explosion'?AU.explosion(400,3):AU[f](400); }catch(e){out.push(f+':'+e.message);} }
          try{AU.jet(0,1280,2)}catch(e){out.push('jet:'+e.message)}
          await new Promise(r=>setTimeout(r,1500)); return out;}""")
        print(r, errs)
        await b.close()
asyncio.run(main())
