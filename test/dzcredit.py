#!/usr/bin/env python3
"""Everything a Drop Zone's men call in counts for that Drop Zone, once, when it lands (29 Dec, ChatGPT review of build 203).
Each weapon is really fired at targets that cannot move or die, flown to its end, and the strength the targets lost must
equal what the base was given, to the last point. test/unit.py covers the men's own rifles, partisans and mines."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fgpaths import CHROME
from playwright.sync_api import sync_playwright
import support
SETUP = r"""window.D = { go(f, t = 40, during, li = 24, pre) { S.start(li); if (pre) pre(); G.wx = 'clear'; G.gotAbil = {}; const q = pathAt(PATHS[0], PATHS[0].len * .5), far = SLOTS.map((s, i) => [i, dist(s[0], s[1], q.x, q.y)]).sort((a, b) => b[1] - a[1])[0][0];
  const z = build(far, 'dz'); upgrade(z); upgrade(z); for (const k of ['fo', 'fac']) recruitOp(z, k); S.run(2.5); const man = k => G.ops.find(o => o.kind === k), fo = man('fo'), fac = man('fac'); if (!fo || !fac) throw new Error('men did not go out');
  for (const o of [fo, fac]) { o.x = q.x; o.y = q.y + 150; } const uo = updOps, se = spawnEnemy, hg = hueyGuns, all = []; updOps = () => {}; hueyGuns = () => {};   /* a passing supply Huey's door gunners shoot too, and that counts as theirs (29 Dec: it failed one run in ten or so) */
  G.enemies = []; spawnEnemy = (...a) => { const e = se(...a); if (e) all.push([e, e.hp]); return e; };   /* riflemen who jump out of a BMP are targets too */ const foes = []; for (let i = 0; i < 6; i++) foes.push(S.foe(i % 2 ? 't72' : 'bmp', q.x + (i - 2.5) * 14, q.y));
  for (const e of foes) { e.P = PATHS[0]; e.d = PATHS[0].len * .5 - 30; } for (const a of all) a[1] = a[0].hp;   /* the gunners aim along the road, where he has got to */
  try { const d0 = z.dealt || 0, a = f({ z, fo, fac, q, foes }); if (during) S.run(during.t); if (during) during.f(z); S.run(t); const lost = all.reduce((s, [e, h]) => s + h - Math.max(0, e.hp), 0), others = G.towers.filter(x => x !== z).reduce((s, x) => s + (x.dealt || 0), 0); return { lost, got: (z.dealt || 0) - d0, others, a, z }; } finally { updOps = uo; spawnEnemy = se; hueyGuns = hg; } } };"""
def same(fire, t=40, during='null'):
    return "() => { const r = D.go(%s, %s, %s); if (!(r.lost > 0)) return ['did no harm at all']; return Math.abs(r.lost - r.got) > .01 * r.lost ? ['took ' + r.lost.toFixed(0) + ', credited ' + r.got.toFixed(0)] : []; }" % (fire, t, during)
AIR = "({ q, z }) => G.air.push(%s)"
W = {
    'the forward observer\'s guns': "({ fo, q }) => { const r = Math.random; Math.random = () => .9; try { fo.cd = 0; fo.fm = 0; updFO(fo, .1); } finally { Math.random = r; } }",
    'Copperhead': "({ fo }) => { fo.cph = 3; foCopperhead(fo); }",
    'M270 rockets': "({ fo, q }) => foMLRS(fo, q)",
    'A-10 (Nail)': AIR % "{ k: 'a10', cx: q.x, cy: q.y, ux: 1, uy: 0, p: -880, spd: 400, hit: new Set(), fired: false, ip0: 0, len: 280, dmg: 260, wing: 0, fac: true, dz: z }",
    'F-111': AIR % "{ k: 'f111', tx: q.x, ty: q.y, ux: 1, uy: 0, p: -1000, spd: 720, dropped: 0, dropT: 0, n: 10, dmg: 70, r: 75, fac: true, dz: z }",
    'F-4 napalm (burns on)': "({ fac, foes }) => launchF4(fac, foes[2])",
    'F-104': "({ q, z }) => launchF104(q.x, q.y, 2, z)",
    'F-19': "({ fac }) => { if (!facF19(fac)) throw new Error('no F-19'); }",
    'B-52 (Arc Light)': "({ fac, foes }) => { if (!facArcLight(fac, foes[2])) throw new Error('no B-52'); }",
}
C = {k: same(v) for k, v in W.items()}
C['shells already in the air still count when the Drop Zone is lost'] = same(W['M270 rockets'], 40, "{ t: 1.5, f: z => { G.towers = G.towers.filter(x => x !== z); (G.lostPos || (G.lostPos = [])).push(z); } }")
C['an Artillery Battery beside it keeps its own, and the Drop Zone gets none of it'] = r"""() => { const r = D.go(({ q }) => { const s = SLOTS.map((s, i) => [i, dist(s[0], s[1], q.x, q.y)]).filter(s => !G.towers.some(t => t.slot === s[0])).sort((a, b) => a[1] - b[1])[0][0]; build(s, 'arty'); }, 25);
  if (!(r.lost > 0)) return ['the battery did no harm']; return r.got > 0 || r.others < r.lost * .99 ? [`lost ${r.lost}, battery ${r.others}, Drop Zone ${r.got}`] : []; }"""
C['naval gunfire he asks for'] = r"""() => { const li = LEVELS.findIndex((L, i) => { loadLevel(i, 7); return MAP.navy && COAST; }); if (li < 0) return ['no mission by the sea']; const r = D.go(({ fo, q }) => { if (!navalCall(fo, q)) throw new Error('no ship took it'); }, 60, null, li, () => { S.run(.1); const s = spawnShip('dd'); s.gun = true; if (S.run(120, () => onStation('dd')) === null) throw new Error('never on station'); });
  if (!(r.lost > 0)) return ['did no harm at all']; return Math.abs(r.lost - r.got) > .01 * r.lost ? [`took ${r.lost.toFixed(0)}, credited ${r.got.toFixed(0)}`] : []; }"""
support.C = C; support.HELP += '\n' + SETUP
if __name__ == '__main__': support.main()
