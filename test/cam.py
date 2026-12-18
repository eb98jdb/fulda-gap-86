from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(800)
        print('start', await pg.evaluate("()=>[CAM.x,CAM.y]"))
        await pg.mouse.move(640,400); await pg.wait_for_timeout(500); print('idle', await pg.evaluate("()=>[CAM.x,CAM.y]"))
        await pg.keyboard.down('a'); await pg.wait_for_timeout(300); await pg.keyboard.up('a'); print('A', await pg.evaluate("()=>[CAM.x,CAM.y]"))
        await pg.mouse.move(600,300); await pg.mouse.down(); await pg.mouse.move(700,350,steps=5); await pg.mouse.up(); print('drag', await pg.evaluate("()=>[CAM.x,CAM.y, G.menu]"))
        await pg.mouse.click(1060+104,591+58); print('mm', await pg.evaluate("()=>[CAM.x,CAM.y]"))
        await pg.mouse.move(1279,360); await pg.wait_for_timeout(400); print('edge', await pg.evaluate("()=>[CAM.x,CAM.y]"))
        await pg.mouse.move(640,360)
        # click a slot in world coords via screen conversion
        sx,sy = await pg.evaluate("()=>{camCentre(SLOTS[7][0],SLOTS[7][1]); return [SLOTS[7][0]-camX(), SLOTS[7][1]-camY()]}")
        await pg.mouse.click(sx,sy); await pg.wait_for_timeout(100); print('menu', await pg.evaluate("()=>G.menu&&G.menu.kind"))
        await pg.mouse.click(sx-46,sy-46); await pg.wait_for_timeout(100); print('built', await pg.evaluate("()=>G.towers.map(t=>t.type+t.slot)"))
        await pg.screenshot(path='test/cam.png')
        print(errs); await b.close()
asyncio.run(main())
