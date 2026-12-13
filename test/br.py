from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':640,'height':360})
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        for li in [4,10,12,15]:
            r = await pg.evaluate(f"""()=>{{__TD.loadLevel({li-1}); const c={{tot:0,len:0,shape:0,bank:0,wet:0,clash:0,ok:0}}; if(!RIVERP) return 'noriver';
              PATHS.forEach(P=>{{const N=P.pts.length; for(let i=0;i<N;i+=6) for(let j=i+12;j<N;j+=6){{ c.tot++; const a=P.pts[i],b=P.pts[j],dp=P.cum[j]-P.cum[i],e=dist(a[0],a[1],b[0],b[1]);
               if (P.cum[i] < 200 || P.len - P.cum[j] < 260 || dp < 340) {{c.len++; continue;}} if (e < 110 || e > 380 || e > dp * .45) {{c.shape++; continue;}}
               if (nearestOnPath(RIVERP, a[0], a[1]).d < 40 || nearestOnPath(RIVERP, b[0], b[1]).d < 40) {{c.bank++; continue;}}
               let wet=false, clash=false; for (let k = 1; k < 12; k++) {{ const x = lerp(a[0], b[0], k / 12), y = lerp(a[1], b[1], k / 12); if (nearestOnPath(RIVERP, x, y).d < 10) wet = true; if (k > 2 && k < 10 && nearestRoad(x, y).d < 40) clash = true; }}
               if(!wet){{c.wet++;continue;}} if(clash){{c.clash++;continue;}} c.ok++; }} }}); return JSON.stringify(c)}}""")
            print(li, r)
        await b.close()
asyncio.run(main())
