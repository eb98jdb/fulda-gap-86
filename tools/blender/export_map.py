"""Export a mission's map from the game for the Blender terrain (tools/blender/terrain.py).

    python3 tools/blender/export_map.py OUT MISSION [MISSION ...]     (missions 1-based; build first)

Writes OUT/m<N>/: ground.png (bare ground, no hill shading, no objects, one pixel per world-buffer pixel),
H.f32 (hill heights), roadD.f32, roadS.f32, riverD.f32 (distance fields, buffer pixels; float32, PH x PW) and
meta.json (sizes, theme, objects, trees, signs, windmill, railway line, roads, river, build slots)."""
import base64, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'test'))
from fgpaths import ROOT, CHROME
from playwright.sync_api import sync_playwright

OUT = sys.argv[1]; MISSIONS = [int(x) for x in sys.argv[2:]]
JS = r"""(li) => __TD.ev(`(() => {
  loadLevel(${li}, 3);
  const f32 = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
  const H = f32(TERRAIN.H), relief = MAP.relief;
  MAP.relief = 0; buildTerrain(); MAP.relief = relief;   /* the same map with no hill shading painted on: Blender lights the real hills */
  const hex = c => '#' + [c & 255, c >> 8 & 255, c >> 16 & 255].map(v => v.toString(16).padStart(2, '0')).join('');
  const meta = { name: LEVELS[${li}].name, theme: MAP.theme, WW, WH, PW, PH, relief, igb: !!MAP.igb, border: !!MAP.border,
    rail: TERRAIN.rail ? Array.from({ length: PW - 24 }, (_, x) => railY(x)) : null,
    paths: PATHS.map(P => P.pts), river: RIVERP ? RIVERP.pts : null, riverK: RIVER_K, slots: SLOTS,
    trees: TERRAIN.trees.map(t => ({ x: t.x, y: t.y, r: t.r, conifer: !!t.conifer, bare: !!t.bare, pal: (t.pal || []).map(hex) })),
    objs: TERRAIN.objs.map(o => Object.assign({}, o, o.c !== undefined && typeof o.c === 'number' ? { c: hex(o.c) } : {})),
    windmill: TERRAIN.windmill, signs: TERRAIN.signs, houses: TERRAIN.houses,
    fields: TERRAIN.fields.map(f => Object.assign({}, f, { c: hex(f.c) })), TH: TERRAIN.TH };
  return JSON.stringify({ meta, ground: TERRAIN.ground.toDataURL(), H, roadD: f32(TERRAIN.roadD), roadS: f32(TERRAIN.roadS), riverD: f32(TERRAIN.riverD) });
})()`)"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME); pg = b.new_page()
    pg.goto('file://' + os.path.join(ROOT, 'out', 'fulda-gap-86.html')); pg.wait_for_timeout(1500)
    for m in MISSIONS:
        d = os.path.join(OUT, f'm{m}'); os.makedirs(d, exist_ok=True)
        r = json.loads(pg.evaluate(JS, m - 1))
        open(f'{d}/ground.png', 'wb').write(base64.b64decode(r['ground'].split(',')[1]))
        for k in ('H', 'roadD', 'roadS', 'riverD'): open(f'{d}/{k}.f32', 'wb').write(base64.b64decode(r[k]))
        json.dump(r['meta'], open(f'{d}/meta.json', 'w'))
        M = r['meta']; kinds = {}
        for o in M['objs']: kinds[o['k']] = kinds.get(o['k'], 0) + 1
        print(f"m{m} {M['name']}: {M['PW']}x{M['PH']}, {len(M['trees'])} trees, objects {kinds}, rail {bool(M['rail'])}, river {bool(M['river'])}, igb {M['igb']}", flush=True)
    b.close()
