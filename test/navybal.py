"""Naval gunfire balance: kills, bounty and lives stopped per fire mission for the destroyer and the Iowa, against everything
else on the field, over several runs of the same mission with a forward observer in place."""
import asyncio, json, sys
from playwright.async_api import async_playwright
sys.path.insert(0, '/home/claude/fg/test'); from navy import setup
HOOK = """() => { if (window.killEnemy.__nb) return 0; const ke = window.killEnemy;
  window.killEnemy = function (e) { const b = e.by, s = b && b.strike; const key = s ? 'strike:' + s.k : b && b.type ? 'tower:' + b.type : 'other';
    const a = (window.__val[key] = window.__val[key] || [0, 0, 0]); a[0]++; a[1] += e.def.bounty; a[2] += (e.def.lives || 1);
    if (s && s.k === 'navy') { const t = Math.round(__TD.G.t); window.__nk[t] = (window.__nk[t] || 0) + 1; }
    return ke.apply(this, arguments); }; window.killEnemy.__nb = 1; return 1; }"""
RUN = r"""(secs)=>__TD.ev(`(()=>{ const miss=[]; let busy=0;
  for (let i=0;i<30*${secs};i++){ G.wx='clear'; G.lives=999; if (!G.spawning && !G.enemies.some(e=>e.alive) && G.wave < WAVES.length) startWave(); update(1/30);
    const S=(G.ships||[]).find(s=>s.gun); if (S && S.busy>0 && !busy) miss.push(Math.round(G.t)); busy = S && S.busy>0 ? 1 : 0; }
  const S=(G.ships||[]).find(s=>s.gun); return JSON.stringify({ k: S && S.k, fired: S ? S.fired : 0, missions: miss.length, wave: G.wave }); })()`)"""
async def main():
    which = sys.argv[1:] or ['dd', 'bb']; secs = 420; runs = 3
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?test'); await pg.wait_for_timeout(900)
        for k in which:
            li = 24 if k == 'dd' else 28; tot = {}; M = F = 0
            for r in range(runs):
                await pg.evaluate("()=>{ window.__val = {}; window.__nk = {}; }"); await pg.evaluate(HOOK)
                await pg.evaluate(setup(li, None, True)); d = json.loads(await pg.evaluate(RUN, secs))
                v = await pg.evaluate("()=>window.__val"); M += d['missions']; F += d['fired']
                for kk, a in v.items(): t = tot.setdefault(kk, [0, 0, 0]); t[0] += a[0]; t[1] += a[1]; t[2] += a[2]
            allk = sum(a[0] for a in tot.values()) or 1; n = tot.get('strike:navy', [0, 0, 0])
            print(f"{k}: {M} missions, {F} rounds in {runs}x{secs}s | navy kills {n[0]} ({n[0]/max(1,M):.1f}/mission, {n[0]/max(1,F):.2f}/round) bounty {n[1]} lives {n[2]} | share {100*n[0]/allk:.1f}% of {allk} kills")
            top = sorted(tot.items(), key=lambda x: -x[1][0])[:8]; print('   ', ', '.join(f"{kk.split(':')[1]} {a[0]}" for kk, a in top), flush=True)
        await b.close()
asyncio.run(main())
