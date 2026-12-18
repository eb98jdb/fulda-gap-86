from fgpaths import ROOT, CHROME
import asyncio, random
from playwright.async_api import async_playwright
ALL = r"""(li)=>__TD.ev(`(()=>{ const bad=[], seen = {}; loadLevel(${li}, 77);
  for (const r of ['win','lose']) for (let v=0; v<3; v++) { const li = ${li};
    newGame(); SCREEN=r; G.hintQ=[]; G.kills = 120 + v*40; G.lives = r==='win' ? 12 : 0; G.wave = 5;
    if (v>0) { G.tsarRes = v===2 ? {lost:2,hit:3} : null; G.killsBy.tu95 = v===1 ? 1 : 0; G.sadmDone = v===2; G.sadmAt = 'near Queck'; G.sfOut = true; G.sticksWiped = v; G.killsBy.an12 = 2; G.lostTowers = v*3; G.repairedHp = 900; G.killsBy.boss = 1; G.boggedN = 1; G.gbSeen = true; G.wxSeen = ['blizzard']; G.bestStrike = 9; G.nukeUsed = v===2 && li>15; }
    G.paper = null; try { makePaper(r); } catch (e) { bad.push(li+1+' '+r+' v'+v+': '+e.message); continue; }
    const P = G.paper; if (!P || !P.head || P.body.some(b => !b || /undefined|NaN/.test(b)) || /undefined|NaN/.test(P.head + P.sub + P.side.join() + P.inside.join())) bad.push(li+1+' '+r+' v'+v+' bad text: '+JSON.stringify(P).slice(0,200));
    if (!P.inside.length) bad.push(li+1+' no inside items');
    try { P.t = 2; drawNewspaper(); } catch (e) { bad.push(li+1+' '+r+' draw: '+e.message); }
    seen[P.head] = 1;
  }
  return { bad: bad.slice(0, 8), heads: Object.keys(seen) };
})()`)"""
SHOT = r"""([li, r, v])=>__TD.ev(`(()=>{ loadLevel(${li}, 77); newGame(); SCREEN='${r}'; G.hintQ=[]; G.kills = 214; G.lives = '${r}'==='win' ? 14 : 0; G.wave = 9; for (let i=0;i<30;i++) update(1/30);
  if (${v}) { G.tsarRes = {lost:2,hit:3}; G.sticksWiped = 1; G.lostTowers = 3; G.repairedHp = 900; G.gbSeen = true; G.bestStrike = 7; G.sadmDone = true; G.sadmAt = 'near Gelnhausen'; G.sfOut = true; }
  G.newMedals = MEDALS.slice(0, ${v} ? 2 : 0); makePaper('${r}'); G.paper.t = 2; UI.aar = false; draw(); return G.paper.head; })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(1000)
        heads = set(); bad = []
        for li in range(25):
            r = await pg.evaluate(ALL, li); bad += r['bad']; heads |= set(r['heads'])
        print('papers ok' if not bad else bad[:8], '| distinct headlines', len(heads)); print(sorted(heads)[:40])
        print('endless', await pg.evaluate("()=>__TD.ev(`startEndless(); SCREEN='lose'; G.wave = 14; makePaper('lose'); G.paper.head + ' | ' + G.paper.side.join(' / ')`)"))
        for (li, r, v, n) in [(0,'win',0,'n1'), (14,'win',1,'n15'), (19,'lose',1,'n20L'), (24,'lose',0,'n25L')]:
            print(n, await pg.evaluate(SHOT, [li, r, v])); await pg.wait_for_timeout(200); await pg.screenshot(path=f'/tmp/{n}.png')
        print('ERRS', errs); await b.close()
asyncio.run(main())
