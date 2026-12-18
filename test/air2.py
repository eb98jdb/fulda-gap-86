from fgpaths import ROOT, CHROME
import asyncio, base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=9'); await pg.wait_for_timeout(1000)
        d = await pg.evaluate("""()=>__TD.ev(`(()=>{const ks=['f15','f14','phantom','f111','tornado','su22','su25','mig23'], cv=document.createElement('canvas'); cv.width=ks.length*300; cv.height=300; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; x.fillStyle='#556b3a'; x.fillRect(0,0,cv.width,cv.height); ks.forEach((k,i)=>{ const S=SPR[k]; const c2=document.createElement('canvas'); c2.width=c2.height=60; drawRot(c2.getContext('2d'), S, 30, 30, -Math.PI/2); x.drawImage(c2, i*300+10, 10, 280, 280); }); return cv.toDataURL(); })()`)""")
        open('test/air2.png','wb').write(base64.b64decode(d.split(',')[1]))
        # gameplay: force sov air + f15 + huey troops + f111
        r = await pg.evaluate("""()=>__TD.ev(`G.hintQ=[]; UNL=unlockedAt(14); G.supply=9999; SLOTS.slice(0,8).forEach((s,i)=>build(i, i%2?'trench':'aa')); startWave(); let seen={}; 
          for (let k=0;k<40;k++){ G.sairT=0; G.f15cd=0; for(let i=0;i<60;i++) update(1/30); G.air.forEach(a=>seen[(a.spr||a.k)]=1); }
          const t=G.towers.find(t=>t.type==='trench'); for(let k=0;k<6;k++){ launchHuey(t,'troops'); for(let i=0;i<400;i++) update(1/30); }
          for(let k=0;k<8;k++){ G.abil.f111=0; cast('f111', 900, 400); G.air.forEach(a=>seen[(a.spr||a.k)]=1); for(let i=0;i<30;i++) update(1/30); }
          [Object.keys(seen).join(), t.soldiers.filter(s=>s.gb).length, G.radio.slice(-4).map(m=>m.text).join(' | ')]`)""")
        print(r); print(errs); await b.close()
asyncio.run(main())
