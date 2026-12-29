import os as _os, sys as _sys; _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', 'test'))   # for fgpaths
from fgpaths import ROOT, CHROME
import asyncio, json, csv, os
from playwright.async_api import async_playwright
HTML = f'{ROOT}/out/fulda-gap-86.html'
JS = r"""()=>__TD.ev(`(()=>{
  const clean = (o, d=0) => { if (d > 6) return '…'; if (o instanceof Set) return [...o]; if (o instanceof Map) return Object.fromEntries(o); if (typeof o === 'function') { try { const r = o(); return clean(r, d+1); } catch (e) { return '[fn]'; } }
    if (Array.isArray(o)) return o.map(x => clean(x, d+1)); if (o && typeof o === 'object') { if (o instanceof HTMLCanvasElement || o instanceof Image) return '[image]'; const r = {}; for (const k in o) { if (/^(spr|img|cv|canvas|icon|sprite|buf)$/i.test(k)) continue; r[k] = clean(o[k], d+1); } return r; } return o; };
  const out = { build: GAME_BUILD, ARMOUR, ARM_NAMES, DIFF_DEFAULT: { ...DIFF }, DIFFS: clean(typeof DIFFS !== 'undefined' ? DIFFS : null), TDEF: clean(TDEF), EDEF: clean(EDEF), THREAT_PTS: clean(typeof THREAT_PTS !== 'undefined' ? THREAT_PTS : null), THREAT: clean(THREAT), ABIL: clean(ABIL), ABIL_LV: clean(ABIL_LV), WX: clean(WX), ENEMY_INFO: clean(ENEMY_INFO), HINT_TXT: clean(HINT_TXT), LESSONS: LESSONS.map(L => ({ key: L.k, mission: L.m + 1, name: L.name, steps: L.steps.map(q => { try { return q.text({ live: true }); } catch (e) { return String(q.text); } }), rules: clean(L.learn) })), TARGETING: { ...AIM, MORE: AIM_MORE }, SUPPORT: clean(SUP), HEAVY: clean(HEAVY), OPA: clean(OPA), FPF: clean(FPF), CRUSH: clean(CRUSH), SPACE, ZSU, THP, TFIRE: clean(TFIRE), SAM_KINDS, MARINES, ASAT: clean(ASAT), HALO: clean(HALO), SKY: clean(SKY), missions: [], towerStats: (() => { const r = []; for (const ty in TDEF) { for (let lv = 1; lv <= 3; lv++) r.push({ type: ty, level: lv, branch: null, name: TDEF[ty].names[lv-1], cost: TDEF[ty].cost[lv-1], stats: clean(towerStats(ty, lv, null)) }); for (const b in TDEF[ty].br) for (const lv of [4, 5]) r.push({ type: ty, level: lv, branch: b, name: lv === 5 ? TDEF[ty].br[b].name5 : TDEF[ty].br[b].name, cost: lv === 5 ? TDEF[ty].br[b].cost5 : TDEF[ty].br[b].cost, stats: clean(towerStats(ty, lv, b)) }); } return r; })() };
  for (let li = 0; li < LEVELS.length; li++) {
    loadLevel(li, 5); newGame(); UNL = unlockedAt(li); const L = LEVELS[li];
    const waves = WAVES.map((w, i) => { const n = i + 1, hpm = 1 + DIFF.hpPerWave * Math.max(0, n - 1); let hp = 0, cnt = 0, bounty = 0, lives = 0; const comp = {};
      for (const g of w) { const D = EDEF[g[1]]; if (!D) continue; cnt += g[2]; comp[g[1]] = (comp[g[1]] || 0) + g[2]; hp += g[2] * Math.round(D.hp * (D.boss ? 1 : hpm) * DIFF.hpLevel); bounty += g[2] * (D.bounty || 0); lives += g[2] * (D.lives || 1); }
      return { wave: n, title: waveSub(n), groups: w.map(g => ({ delay: g[0], type: g[1], count: g[2], gap: g[3], path: g[4] })), composition: comp, units: cnt, totalHP: hp, bounty, livesAtStake: lives, forecast: G.forecast ? G.forecast[i] : null }; });
    const M = { mission: li + 1, name: L.name, theme: L.theme, night: typeof NIGHT_LV !== 'undefined' && NIGHT_LV.includes(li), startSupply: DIFF.supply, hpLevel: DIFF.hpLevel, lives: G.lives, roads: PATHS.length, slots: SLOTS.length, unlocks: clean(UNL), level: clean(Object.fromEntries(Object.entries(L).filter(([k]) => !/^(paths|map|terrain|deco|trees|houses|river|water|pts)$/i.test(k)))), metMessages: Object.fromEntries(['clear','overcast','rain','fog','snow','blizzard','storm','night'].map(k => [k, wxMet(k)])), airOnCall: wxAir(), waves };
    out.missions.push(M);
  }
  return JSON.stringify(out); })()`)"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME); pg = await b.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto('file://' + HTML + '?test'); await pg.wait_for_timeout(900)
        d = json.loads(await pg.evaluate(JS)); print('errs', errs)
        O = '/tmp/rv/out/data/'
        json.dump(d, open(O + 'game_data_full.json', 'w'), indent=1)
        # flat CSVs for spreadsheet-style analysis
        with open(O + 'waves.csv', 'w', newline='') as f:
            w = csv.writer(f); w.writerow(['mission', 'name', 'startSupply', 'hpLevel', 'wave', 'title', 'units', 'totalHP', 'bounty', 'livesAtStake', 'forecast', 'composition'])
            for M in d['missions']:
                for W in M['waves']: w.writerow([M['mission'], M['name'], M['startSupply'], M['hpLevel'], W['wave'], W['title'], W['units'], W['totalHP'], W['bounty'], W['livesAtStake'], W['forecast'], ' '.join(f'{k}:{v}' for k, v in W['composition'].items())])
        keys = sorted({k for v in d['EDEF'].values() for k in v if not isinstance(v[k], (dict, list))})
        with open(O + 'enemies.csv', 'w', newline='') as f:
            w = csv.writer(f); w.writerow(['id'] + keys)
            for k, v in d['EDEF'].items(): w.writerow([k] + [v.get(x, '') for x in keys])
        with open(O + 'tower_stats.csv', 'w', newline='') as f:
            w = csv.writer(f); w.writerow(['type', 'level', 'branch', 'name', 'cost', 'stats'])
            for r in d['towerStats']:
                if 'name' in r: w.writerow([r['type'], r['level'], r['branch'] or '', r['name'], r['cost'], json.dumps(r['stats'])])
        keys = sorted({k for v in d['TDEF'].values() for k in v if not isinstance(v[k], (dict, list))})
        with open(O + 'towers.csv', 'w', newline='') as f:
            w = csv.writer(f); w.writerow(['id'] + keys)
            for k, v in d['TDEF'].items(): w.writerow([k] + [v.get(x, '') for x in keys])
        print('missions', len(d['missions']), 'towers', len(d['TDEF']), 'enemies', len(d['EDEF']), 'size', os.path.getsize(O + 'game_data_full.json'))
        await b.close()
asyncio.run(main())
