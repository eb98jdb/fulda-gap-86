from fgpaths import ROOT, CHROME
import asyncio, os, sys, json
from playwright.async_api import async_playwright
JS = open(f'{ROOT}/test/{os.environ.get("FG_PLAYER", "auto")}.js').read()   # FG_PLAYER=person: the player that plays like a person (skill .3 beginner, .6 steady, 1 expert)
HOOK = r"""()=>__TD.ev(`(()=>{ window.__K={}; if (!window.__k0) window.__k0=killEnemy; killEnemy=function(e){ const b=e.by; const s=b&&b.strike?b.strike.k:(b?(b.type||'unit'):'none'); __K[s]=(__K[s]||0)+1; return __k0(e); }; return 1; })()`)"""
# What every position did (29 Dec, ChatGPT review: the Drop Zone could not be ranked). Looked at once a second, so it also
# catches those sold or lost. A Drop Zone's figures are what its men, their partisans and everything they call in did
# (dzOf in 07l_stats.js); `src` splits them, and each event is counted once.
UNITS = r"""()=>__TD.ev(`(()=>{ const R = window.__U = { u: {}, all: 0, w: {} }, seen = new WeakSet();
  const how = b => b.strike ? (b.strike.fac ? 'air:' + (b.strike.spr === 'tornado' ? 'tornado' : b.strike.k) : b.strike.how || b.strike.k) : b.mine ? 'mines' : 'other', row = (z) => { const k = z.id; return R.u[k] || (R.u[k] = { type: z.type, t0: Math.round(G.t), src: {}, calls: {} }); };
  const add = (by, i, v) => { const z = dzOf(by); if (!z) return; const S = row(z).src, h = how(by); (S[h] = S[h] || [0, 0])[i] += v; };
  const sd = statDamage; statDamage = function (by, type, d) { if (d > 0) { R.all += d; add(by, 0, d); } return sd(by, type, d); };
  const ke = killEnemy; killEnemy = function (e) { const was = e.alive, by = e.by, r = ke(e); if (was && !e.alive) add(by, 1, 1); return r; };
  const call = (z, k) => { if (z) { const C = row(z).calls; C[k] = (C[k] || 0) + 1; } };
  const ro = recruitOp; recruitOp = function (t, k) { const s = G.supply, r = ro(t, k); if (r) { row(t).men = (row(t).men || 0) + s - G.supply; call(t, 'sent ' + k); } return r; };
  const ml = foMLRS; foMLRS = function (o, q) { call(o.dz, 'mlrs'); return ml(o, q); }; const cp = foCopperhead; foCopperhead = function (o) { const r = cp(o); if (r) call(o.dz, 'copperhead'); return r; };
  const se = spawnEnemy; spawnEnemy = function (...a) { if (a[0] === 'vdv') R.vdv = (R.vdv || 0) + 1; return se(...a); };
  const ds = updDZSpot; updDZSpot = function (dt) { ds(dt); if (R.leak === undefined && G.lives < (R.L0 = R.L0 || G.lives)) R.leak = [Math.round(G.t), G.wave]; for (const a of G.air) if (a.fac && a.dz && !seen.has(a)) { seen.add(a); call(a.dz, 'air:' + (a.spr === 'tornado' ? 'tornado' : a.k)); }
    for (const o of G.ops || []) if (o.kind === 'fo' && o.dz && o.actT !== undefined && o.actT !== o.__at) { o.__at = o.actT; call(o.dz, 'fo missions'); }
    if (G.t < (R.next || 0)) return; R.next = G.t + 1; R.snap(); };
  R.snap = () => { for (const t of G.towers) { const u = row(t); u.t1 = Math.round(G.t); u.spent = t.spent; u.lv = t.level; if (t.branch) u.br = t.branch; } for (const t of [...G.towers, ...(G.sold || []), ...(G.lostPos || [])]) { const u = row(t); u.d = Math.round(t.dealt || 0); u.k = t.kills || 0; u.end = G.towers.includes(t) ? 'stands' : (G.sold || []).includes(t) ? 'sold' : 'lost'; } };
  return 1; })()`)"""
# Every game gets a fresh browser profile and no frame loop before the bot starts (13 Dec). Before, all games
# shared one page: saved progress and the title screen's frames carried into the next game, so the same mission,
# skill and seed gave different results and the noise mixed into every balance table.
QUIET = 'window.requestAnimationFrame = () => 0;'


async def game(b, li, sk, sd, extra):
    c = await b.new_context(viewport={'width': 1280, 'height': 720}); await c.add_init_script(QUIET)
    pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    try:
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html?level=1'); await pg.wait_for_timeout(600)
        await pg.evaluate(HOOK); await pg.evaluate(UNITS)
        await pg.evaluate('(s)=>{ window.__sd = s; }', sd)   # an experiment may want its own dice per seed
        if extra: await pg.evaluate("(s)=>__TD.ev(s)", extra)
        try: r = await pg.evaluate(JS, [li - 1, sd, sk])
        except Exception as ex: return {'li': li, 'sk': sk, 'sd': sd, 'end': 'EXC', 'err': str(ex)[:150]}, errs
        K = json.loads(await pg.evaluate("()=>JSON.stringify(window.__K)")); K["_stall"] = await pg.evaluate("()=>__TD.ev(`window.__STALL ? JSON.stringify(window.__STALL) : null`)"); await pg.evaluate("()=>__TD.ev(`window.__STALL=null`)"); K["_op"] = await pg.evaluate("()=>__TD.ev(`G.opa ? Math.round(G.opa.hp)+'/'+G.opa.max+(G.opa.dead?' DEAD':'')+' repl '+JSON.stringify(G.opa.used) : null`)"); K["_turn"] = await pg.evaluate("()=>__TD.ev(`typeof aarTurn === 'function' ? JSON.stringify(aarTurn()) : null`)"); K["_adapt"] = await pg.evaluate("()=>__TD.ev(`(G.ev||[]).filter(e=>e.k==='adapt').length`)")
        return {'li': li, 'sk': sk, 'sd': sd, 'end': r['end'], 'lives': r['lives'], 'lbw': r['livesByWave'], 'sup': r['sup'], 'lost': r['lost'], 'tw': r.get('towers'), 'buys': r.get('buys'), 'gb': r.get('gb'), 'pg': r.get('pg'), 'pgk': r.get('pgk'), 'K': K, 'U': json.loads(await pg.evaluate("()=>__TD.ev(`(()=>{ const R = window.__U; R.snap(); for (const q of Object.values(R.u)) for (const h in q.src) q.src[h][0] = Math.round(q.src[h][0]); return JSON.stringify({ t: Math.round(G.t), all: Math.round(R.all), leak: R.leak, vdv: R.vdv || 0, z: window.__Z, w: Object.fromEntries(Object.entries(G.dmgW || {}).map(([k, v]) => [k, Math.round(v)])), kw: G.killsW || {}, u: Object.values(R.u) }); })()`)"))}, errs
    finally:
        await c.close()


async def main():
    """soak4.py MISSIONS SKILLS [SEEDS] [JS] [-j N]: e.g. 20,29 0.6,0.8 1,2,3,4. Missions also as a range, 1-30.
    One JSON line per game (li, sk, sd, end, lives, ...), in the order they finish; -j runs N games at once."""
    a = sys.argv[1:]; jobs = 1
    if '-j' in a: i = a.index('-j'); jobs = int(a[i + 1]); del a[i:i + 2]
    rng = lambda t: list(range(int(t.split('-')[0]), int(t.split('-')[1]) + 1)) if '-' in t else [int(t)]
    levels = [n for x in a[0].split(',') for n in rng(x)]; skills = [float(x) for x in a[1].split(',')]
    seeds = [int(x) for x in a[2].split(',')] if len(a) > 2 else [3]; extra = a[3] if len(a) > 3 else None
    allerrs = []; sem = asyncio.Semaphore(jobs)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        async def one(li, sk, sd):
            async with sem:
                res, errs = await game(b, li, sk, sd, extra); allerrs.extend(errs); print(json.dumps(res), flush=True)
        await asyncio.gather(*(one(li, sk, sd) for li in levels for sk in skills for sd in seeds))
        print('ERRS', len(allerrs), allerrs[:3]); await b.close()
asyncio.run(main())
