from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=9999; G.hintQ=[]; FOW.on=false; for(let i=0;i<6;i++){const t=T.build(i,['trench','aa','th'][i%3]); T.upgrade(t);} T.startWave(); G.sairT=0.1;
          let shot=false; const seen=new Set(); for(let i=0;i<60*30;i++){T.update(1/60); for(const a of G.air) seen.add(a.k); if(!shot){const j=G.air.find(a=>a.k==='su25'||a.k==='mig23'); if(j && j.x<WW-100){ camCentre(j.x,j.y); shot=i;}} }
          return [[...seen].join(), JSON.stringify(G.killsBy), G.towers.filter(t=>t.supT>0).length]}""")
        print(r)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.f15cd=0; for(let k=0;k<3;k++) spawnEnemy('hind',0,300+k*40); let seen=false; for(let i=0;i<60*20;i++){T.update(1/60); const f=G.air.find(a=>a.k==='f15'); if(f && !seen && f.x>200){seen=true; camCentre(f.x,f.y); break;}} return [seen, G.air.filter(a=>a.k==='f15').length]}""")
        print('f15', r); await pg.wait_for_timeout(60); await pg.screenshot(path='test/f15.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; for(let i=0;i<60*15;i++)T.update(1/60); return [JSON.stringify(G.killsBy), G.radio.map(m=>m.text).slice(-5).join(' | ')]}""")
        print(r, errs[:5])
        await b.close()
asyncio.run(main())
