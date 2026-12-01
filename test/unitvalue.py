"""Value of each thing the player can field: kills, bounty and lives stopped per 100 supply, by tower type and upgrade path,
plus a drop zone with all three specialists and the M198 injected into the bot's games."""
import asyncio, json, sys
from playwright.async_api import async_playwright
JS = open('/home/claude/fg/test/auto.js').read()
HOOK = """() => { if (window.killEnemy.__w2) return 0; const ke = window.killEnemy;
  window.killEnemy = function (e) { const b = e.by, s = b && b.strike; let key = null;
    if (s && (s.k === 'fo' || s.k === 'gb' || s.k === 'fac' || s.k === 'm198')) key = 'spec:' + s.k; else if (s && s.fac) key = 'spec:fac'; else if (b && b.type && !s && !b.mine) key = 'tower:' + b.type + (b.branch ? '-' + b.branch : '');
    if (key) { const a = (window.__val[key] = window.__val[key] || [0, 0, 0]); a[0]++; a[1] += e.def.bounty; a[2] += (e.def.lives || 1); }
    return ke.apply(this, arguments); }; window.killEnemy.__w2 = 1;
  const sw = window.startWave; window.startWave = function () { const r = sw.apply(this, arguments);
    try { if (window.__inject && __TD.G && __TD.G.wave === 1) __TD.ev(`(()=>{ const free = SLOTS.map((s,i)=>i).filter(i=>!slotTower(i)); const i = free[free.length-1]; if (i === undefined) return; G.supply += 800; const t = build(i, 'dz'); if (!t) return; upgrade(t); upgrade(t); for (const k of ['fo','fac','gb']) recruitOp(t, k); window.__dzSpent = t.spent + 90 + 110 + 120 - 0; G.howPlan = { wave: 2 }; })()`); } catch (e) {}
    return r; }; window.startWave.__w = 1; return 1; }"""
async def main():
    runs = [(8,3),(12,7),(16,3),(20,7),(24,3),(14,7)]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page()
        await pg.goto('file:///home/claude/fg/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(1000)
        await pg.evaluate("()=>{ window.__val = {}; window.__inject = true; window.__spend = {}; }"); print('hook', await pg.evaluate(HOOK))
        spend = {}; extra = {'fired': 0, 'repaired': 0, 'dz': 0, 'xt': 0}
        for li, sd in runs:
            r = await pg.evaluate(JS, [li - 1, sd, 1])
            d = json.loads(await pg.evaluate("()=>__TD.ev(`JSON.stringify({ t: G.towers.map(t=>[t.type + (t.branch ? '-' + t.branch : ''), t.spent||0]), fired: G.how ? (G.how.fired||0) : 0, how: G.how ? G.how.st : null, rep: G.repairedHp||0, xt: (G.ops||[]).reduce((n,o)=>n+(o.xtN||0),0), dzSpent: window.__dzSpent||0 })`)"))
            for k, sp in d['t']: spend[k] = spend.get(k, 0) + sp
            extra['fired'] += d['fired']; extra['repaired'] += d['rep']; extra['dz'] += d['dzSpent']; extra['xt'] += d['xt']
            print(li, r['end'], 'lives', r['lives'], 'M198', d['how'], 'fired', d['fired'], flush=True)
        val = await pg.evaluate("()=>window.__val")
        print('\n%-14s %5s %6s %7s %9s %10s %10s' % ('unit', 'kills', 'spent', 'k/100', 'bounty/100', 'lives/100', 'share'))
        totk = sum(v[0] for v in val.values()) or 1
        rows = []
        for key, (k, bo, lv) in val.items():
            if key.startswith('tower:'):
                t = key[6:]; sp = spend.get(t, 0) or sum(v for kk, v in spend.items() if kk.split('-')[0] == t and t.find('-') < 0)
            else: sp = {'spec:fo': 90, 'spec:fac': 110, 'spec:gb': 120}.get(key, 0) * len(runs); sp = sp or None
            rows.append((key, k, sp, bo, lv))
        for key, k, sp, bo, lv in sorted(rows, key=lambda r: -(r[3] / r[2] if r[2] else 0)):
            if sp: print('%-14s %5d %6d %7.2f %9.1f %10.2f %9.1f%%' % (key, k, sp, 100 * k / sp, 100 * bo / sp, 100 * lv / sp, 100 * k / totk))
            else: print('%-14s %5d %6s %7s %9s %10s %9.1f%%' % (key, k, 'free', '-', '-', '-', 100 * k / totk))
        print('\nspend by type/branch:', json.dumps(spend)); print('extra:', extra)
        await b.close()
asyncio.run(main())
