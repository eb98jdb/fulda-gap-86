import asyncio, json, sys
from playwright.async_api import async_playwright
JS=open('/home/claude/fg/test/auto.js').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type=='error' and errs.append('console: '+m.text[:200]))
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1200)
        for li in [int(x) for x in sys.argv[1].split(',')]:
            r = await pg.evaluate(JS, [li-1, 3, 1]); print(li, r['end'], r['wave'], r['lives'], 'lost', r.get('lost'), r['livesByWave'], r['br'], flush=True)
        # endless + tutorial smoke
        await pg.evaluate("()=>__TD.ev(`startEndless(); SCREEN='play'; G.hintQ=[]; G.lives=999; G.supply=9999; SLOTS.forEach((s,i)=>build(i,['th','arty','trench','aa','ce'][i%5])); for(let w=0;w<8;w++){ if (waveReady()) startWave(); for(let i=0;i<500;i++) update(1/30); }`)")
        await pg.evaluate("()=>__TD.ev(`startTutorial(); for(let i=0;i<900;i++) update(1/30);`)")
        print('ERRORS', errs); await b.close()
asyncio.run(main())
