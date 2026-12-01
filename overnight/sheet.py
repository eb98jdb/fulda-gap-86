"""Contact sheet of every rotated sprite (two angles each, ×3) and the guard tower / Eagle frames. Usage: sheet.py <prefix>"""
import asyncio, sys, base64
from playwright.async_api import async_playwright
P = sys.argv[1]
JS = r"""()=>{ const items=[]; const walk=(o,name,depth)=>{ if(!o||depth>3) return; if(o.fr && o.S && Array.isArray(o.fr)) { items.push([name,o]); return; } if(typeof o==='object') for(const k of Object.keys(o)) walk(o[k], name?name+'.'+k:k, depth+1); };
  walk(SPR,'',0); const cols=6, cw=170, chh=120, rows=Math.ceil(items.length/cols); const cv=document.createElement('canvas'); cv.width=cols*cw; cv.height=rows*chh; const x=cv.getContext('2d');
  x.fillStyle='#5a6a3a'; x.fillRect(0,0,cv.width,cv.height); x.imageSmoothingEnabled=false; x.font='11px monospace';
  items.forEach(([n,o],i)=>{ const cx=(i%cols)*cw, cy=Math.floor(i/cols)*chh; x.fillStyle=(i+Math.floor(i/cols))%2?'#56663a':'#5e6e40'; x.fillRect(cx,cy,cw,chh);
    const sc=Math.max(1,Math.min(3, Math.floor(70/o.S))); for (const [j,k] of [[0,0],[1,Math.round(o.n*3/8)]]) { const fr=o.fr[0]; x.drawImage(fr, k*o.S,0,o.S,o.S, cx+8+j*80, cy+8, o.S*sc/ (o.S*sc>78?o.S*sc/78:1), o.S*sc/(o.S*sc>78?o.S*sc/78:1)); }
    x.fillStyle='#f0f0e0'; x.fillText(n.slice(0,26), cx+4, cy+chh-6); });
  return cv.toDataURL('image/png'); }"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html'); await pg.wait_for_timeout(1200)
        d=await pg.evaluate(JS); open(f'/home/claude/fg/overnight/{P}_sprites.png','wb').write(base64.b64decode(d.split(',')[1]))
        # guard tower and Eagle frames in game
        await pg.evaluate("""()=>{ loadLevel(0,3); newGame(); G.hintQ=[]; HINTS_OFF=true; RADIO.say=()=>{}; for(let i=0;i<30;i++) update(1/30); window.__U=update; }""")
        await pg.evaluate("()=>{ const T=G.igb.towers[0]; update=()=>{}; ZOOM=3; camCentre(T.x+10,T.y-40); G.radio=[]; }"); await pg.wait_for_timeout(300)
        xy=await pg.evaluate("()=>{const T=G.igb.towers[0]; return [sX(T.x), sY(T.y-40)]}"); cl={'x':max(0,min(880,xy[0]-200)),'y':max(0,min(320,xy[1]-200)),'width':400,'height':400}
        await pg.screenshot(path=f'/home/claude/fg/overnight/{P}_tower.png', clip=cl)
        await pg.evaluate("()=>{ G.wx='night'; WXV.night=1; }"); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/home/claude/fg/overnight/{P}_tower_night.png', clip=cl); await pg.evaluate("()=>{ G.wx='clear'; WXV.night=0; }")
        await pg.evaluate("()=>{ update=__U; const T=G.igb.towers[0]; igbTowerDown(T); for(let i=0;i<30*2;i++) update(1/30); update=()=>{}; G.radio=[]; }"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'/home/claude/fg/overnight/{P}_tower_down.png', clip=cl)
        await pg.evaluate("""()=>{ update=__U; loadLevel(20,5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; UNL.feat.add('asat'); G.asat={st:'warn', t:0, tries:1}; RADIO.say=()=>{}; G.radio=[]; }""")
        for i,t in enumerate([1.0, 2.4, 3.0, 3.5, 3.8]):
            await pg.evaluate("(t)=>{ update=__U; while (G.asat.jet ? G.asat.jet.t < t : true) update(1/60); update=()=>{}; const J=G.asat.jet; ZOOM=1.5; camCentre(J.x+40, J.y-J.z*.22); G.radio=[]; }", t)
            await pg.wait_for_timeout(250); await pg.screenshot(path=f'/tmp/e{i}.png', clip={'x':390,'y':210,'width':500,'height':300})
        from PIL import Image
        W=Image.new('RGB',(1500,600)); [W.paste(Image.open(f'/tmp/e{i}.png'),((i%3)*500,(i//3)*300)) for i in range(5)]; W.save(f'/home/claude/fg/overnight/{P}_eagle.png')
        # a busy battle, close up
        await pg.evaluate("""()=>{ update=__U; loadLevel(13,5); newGame(); SCREEN='play'; G.hintQ=[]; HINTS_OFF=true; G.supply=1e5; RADIO.say=()=>{}; for (let s=0;s<SLOTS.length;s++) build(s,['trench','th','arty','aa','ce','th'][s%6]); startWave(); for(let i=0;i<30*40;i++) update(1/30); update=()=>{}; const e=G.enemies.filter(e=>e.alive&&!e.air)[0]||G.towers[0]; ZOOM=2.5; camCentre(e.x,e.y); G.radio=[]; }""")
        await pg.wait_for_timeout(300); await pg.screenshot(path=f'/home/claude/fg/overnight/{P}_battle.png')
        await b.close()
asyncio.run(main())
