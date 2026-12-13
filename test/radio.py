from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=6'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>__TD.ev(`G.hintQ=[]; G.supply=999; SLOTS.slice(0,6).forEach((s,i)=>build(i,'trench'));`)")
        await pg.mouse.click(1180, 88); await pg.wait_for_timeout(4000)
        print(await pg.evaluate("()=>__TD.ev('[UI.radioMin, UI.radioHidden, G.radio.length, G.radio.slice(-3).map(m=>m.from+\": \"+m.text+\" t=\"+m.t.toFixed(1)).join(\" | \")]')"))
        await pg.screenshot(path='test/radio.png'); print(errs); await b.close()
asyncio.run(main())
