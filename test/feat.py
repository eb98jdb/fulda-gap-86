from fgpaths import ROOT, CHROME
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=8'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='test/f_hint.png')
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.supply=99999; G.hintQ=[];
          for(let i=0;i<10;i++) T.build(i,['th','arty','aa','trench'][i%4]);
          for(const t of G.towers){T.upgrade(t);T.upgrade(t);T.upgrade(t,'A');}
          T.startWave(); for(let i=0;i<60*14;i++)T.update(1/60);
          return [G.enemies.length, G.towers.map(t=>t.level).join('')]}""")
        print(r)
        # apache
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; for(let k=0;k<5;k++) spawnEnemy(k===2?'shilka':'t72',0,500+k*40); for(let i=0;i<60;i++)T.update(1/60); const e=G.enemies.find(e=>!e.air); camCentre(e.x,e.y); G.abil.apache=0; const ok=T.cast('apache',e.x,e.y+60); for(let i=0;i<60*6;i++)T.update(1/60); return [ok, G.air.filter(a=>a.k==='apache').map(a=>a.st+':'+(a.kills||0)).join(',')]}""")
        print('apache', r)
        await pg.wait_for_timeout(300); await pg.screenshot(path='test/f_apache.png')
        # select apache
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; const a=G.air.find(a=>a.k==='apache'); G.sel={kind:'air',ref:a}; return JSON.stringify(T.selCard(G.sel))}""")
        print(r)
        await pg.wait_for_timeout(200); await pg.screenshot(path='test/f_selair.png')
        # select enemy
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; if(!G.enemies.length) spawnEnemy('t72',0,500); /* now and then the Cobras have killed them all by now */ const e=G.enemies.find(e=>e.type!=='inf')||G.enemies[0]; camCentre(e.x,e.y); G.sel={kind:'enemy',ref:e}; G.paused=false; return JSON.stringify(T.selCard(G.sel))}""")
        print(r)
        await pg.wait_for_timeout(200); await pg.screenshot(path='test/f_selenemy.png')
        # chinook
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; G.sel=null; G.abil.chinook=0; const t=G.towers[1]; const free=T.SLOTS.findIndex((s,i)=>!G.towers.some(t=>t.slot===i)); const a=T.cast('chinook',t.x,t.y); const b=T.cast('chinook',T.SLOTS[free][0],T.SLOTS[free][1]);
           let st=[]; for(let i=0;i<60*20;i++){T.update(1/60); const c=G.air.find(a=>a.k==='chinook'); if(c&&st[st.length-1]!==c.st){st.push(c.st); if(c.st==='carry') window.__carry=i;} }
           return [a,b,free,t.slot,st.join('>'),G.towers.includes(t), t.soldiers.filter(s=>s.away).length]}""")
        print('chinook', r)
        # carry screenshot
        await pg.evaluate("""()=>{const T=__TD,G=T.G; G.abil.chinook=0; const t=G.towers[3]; const free=T.SLOTS.findIndex((s,i)=>!G.towers.some(t=>t.slot===i||t.reserved===i)); T.cast('chinook',t.x,t.y); T.cast('chinook',T.SLOTS[free][0],T.SLOTS[free][1]); for(let i=0;i<60*20;i++){T.update(1/60); const c=G.air.find(a=>a.k==='chinook'); if(c&&c.st==='carry'){for(let j=0;j<30;j++)T.update(1/60); camCentre(c.x,c.y); break;}} G.paused=true;}""")
        await pg.wait_for_timeout(200)
        await pg.evaluate("()=>{__TD.G.paused=false}"); await pg.wait_for_timeout(60); await pg.evaluate("()=>{__TD.G.paused=true}")
        await pg.screenshot(path='test/f_chinook.png')
        await pg.evaluate("()=>{__TD.G.paused=false}")
        # stinger call: spawn hinds near a trench
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; const t=G.towers.find(t=>t.type==='trench'); t.stCd=0; const e=spawnEnemy('hind',0,10); e.x=t.rx+80; e.y=t.ry; e.d=pathAt(e.P,0).d||e.d; 
            let n=0, fired=0; for(let i=0;i<60*8;i++){ e.x=t.rx+80; e.y=t.ry; T.update(1/60); n=Math.max(n,t.soldiers.filter(s=>s.stinger!==undefined).length); }
            return [n, e.alive, e.hp, t.soldiers.filter(s=>s.stinger!==undefined).map(s=>s.stinger).join(',')]}""")
        print('stinger', r)
        print('ERRS', errs[:10])
        await b.close()
asyncio.run(main())
