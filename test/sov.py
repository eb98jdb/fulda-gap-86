import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=10'); await pg.wait_for_timeout(1200)
        for li in [4,9,11,12,13,14,15]:
            r = await pg.evaluate(f"()=>{{__TD.loadLevel({li-1}); __TD.newGame(); const s=__TD.G.bsite; return s?[Math.round(s.s1), Math.round(s.gain), s.path]:null}}")
            print('bridge site L', li, r)
        r = await pg.evaluate("""()=>{const T=__TD; T.loadLevel(9); T.newGame(); const G=T.G; G.supply=9999; G.hintQ=[]; FOW.on=false;
          const a=T.build(5,'arty'); T.upgrade(a); T.upgrade(a); T.upgrade(a,'B'); T.build(3,'th'); T.startWave(); G.sart.cd=0.1;
          const log=[]; for(let i=0;i<60*20;i++){T.update(1/60); if(i%120==0) log.push(Math.round(G.sart.str)+(G.sart.dead?'D':'')+'/'+G.towers.filter(t=>t.supT>0).length);} return log.join(' ')}""")
        print('arty', r)
        r = await pg.evaluate("""()=>{const T=__TD,G=T.G; const S=G.bsite; G.towers=[]; for(let i=0;i<4;i++) spawnEnemy('eng',S.path,Math.max(0,S.s1-120-i*10)); const k0=PATHS.length; 
          for(let i=0;i<60*40;i++){T.update(1/60); if(S.done) break;} camCentre(S.a[0],S.a[1]); for(let i=0;i<5;i++) spawnEnemy('t72',S.path,10); return [S.done, Math.round(S.prog*100), PATHS.length, G.enemies.filter(e=>e.path===S.idx).length]}""")
        print('bridge', r); await pg.wait_for_timeout(100); await pg.screenshot(path='test/bridge.png')
        r = await pg.evaluate("""()=>{const T=__TD; T.loadLevel(14); T.newGame(); const G=T.G; G.hintQ=[]; const e=spawnEnemy('bossCmd',0,200); for(let i=0;i<60*3;i++)T.update(1/60); camCentre(e.x,e.y); return [G.boss&&G.boss.type, G.enemies.filter(x=>x.rally).length]}""")
        print('cmd', r); await pg.wait_for_timeout(100); await pg.screenshot(path='test/bosscmd.png')
        r = await pg.evaluate("""()=>{const T=__TD; T.loadLevel(12); T.newGame(); const G=T.G; G.hintQ=[]; G.supply=999; T.build(2,'trench'); T.build(4,'th'); T.startWave(); const e=spawnEnemy('bossSpot',0,200); let n=0, last=G.sart.n; for(let i=0;i<60*40;i++){T.update(1/60);} return [G.boss&&G.boss.type, G.sart.n]}""")
        print('spot', r, errs[:5])
        await b.close()
asyncio.run(main())
