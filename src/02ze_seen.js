// ---------------------------------------------------------------------------
// SEEN: what has to show at ordinary zoom (James, 30 Dec 2026: "Yes 1 and 2", the readability check).
// At that zoom a pixel is 34 cm across, so a headlamp, a gun barrel or the mouth of a launch tube is averaged away into the paint
// round it. The models are right; the picture loses the part. On the units that failed the check those parts are put back as
// whole pixels, where they really are on the vehicle: headlamps on the nose (two pale dots are the front), a lit line along a thin
// barrel, pale launch tubes with a bright end where the missile leaves, the bright face of a radar, a steel edge on a blade. The ordinary picture and the next level only: closer
// in the model shows them itself. Drawing only, no dice. test/unit.py ('the front of every vehicle shows at ordinary zoom') measures it.
// ---------------------------------------------------------------------------
const SEE = {
  lamp: rgba(236, 228, 176), gun: rgba(150, 154, 142), gunN: rgba(158, 160, 140), tube: rgba(170, 170, 122), steel: rgba(176, 178, 168), dish: rgba(206, 210, 184), glass: rgba(120, 176, 196), mast: rgba(168, 172, 130),
};
/* lamps: find the nose and put one at each side of it. bars: [x0, x1, y0, y1, colour, how much of it (all, if left out)], metres on the model, later ones over earlier.
   A bar colours only what is already part of the model's picture, never its outline, so no shape changes */
const SEEN = (() => {
  const L = { lamps: true }, two = (x0, x1, y, w, c, k) => [[x0, x1, -y - w, -y + w, c, k], [x0, x1, y - w, y + w, c, k]];
  return {
    /* the tanks' hulls look alike at both ends once the gun is turned aside */
    ...Object.fromEntries('btr70 bmd t55ad t64 t72 t80 boss stilet veh.abrams veh.abramsA1 veh.m109 veh.m110 veh.mlrs veh.lance veh.m978'.split(' ').map(k => [k + '.hull', L])),
    'brdm.hull': { lamps: true, bars: [[.65, 1.75, -.12, .3, SEE.gun]] }, 'at5.hull': { lamps: true, bars: [[-.8, .45, -.95, .95, SEE.tube, .5], [.45, .85, -.95, .95, SEE.lamp]] },
    'r145.hull': L, 'bmp.hull': L, 'bossSpot.hull': L, 'bossCmd.hull': { lamps: true, bars: [[-3, 1.1, .55, .9, SEE.mast]] }, 'mtu.hull': L, 'mtuE.hull': L, 'jeep.hull': L, 'pt76.hull': L, 'shilka.hull': L,
    'pt76.tur': { bars: [[1.2, 3.3, -.2, .2, SEE.gun]] }, 'shilka.tur': { bars: [[1.3, 3.5, -.4, .4, SEE.gun]] },
    'sa13.hull': L, 'sa13.tur': { bars: [...two(-.9, .8, 1.0, .42, SEE.tube, .5), ...two(.8, 1.5, 1.0, .42, SEE.lamp)] },
    'sa8.tur': { bars: [...two(-1.4, 1.5, 1.1, .45, SEE.tube, .4), ...two(1.5, 2.1, 1.1, .45, SEE.lamp), [.2, 1.1, -.45, .45, SEE.dish]] }, 'sa8Radar': { bars: [[-.9, .6, -1.2, 1.2, SEE.dish]] }, 'prpRadar': { bars: [[-.7, .5, -.9, .9, SEE.dish]] },
    'tos.hull': L, 'tosE.hull': L, 'tos.tur': { bars: [[1.35, 1.9, -1.15, 1.15, SEE.lamp]] }, 'grad.hull': L, 'grad.tur': { bars: [[.65, 1.2, -.8, .8, SEE.lamp]] },
    'veh.itv.hull': L, 'veh.itv.tur': { bars: [[-.7, .3, -.6, .6, SEE.tube, .45], [.3, .9, -.6, .6, SEE.lamp], [.3, .9, -.17, .17, SEE.glass]] },
    'veh.bradley.hull': L, 'veh.bradley.tur': { bars: [[1.2, 3.4, 0, .4, SEE.gunN], [-.4, .6, -1.35, -.95, SEE.tube, .6], [.6, 1.1, -1.42, -.86, SEE.lamp]] },
    'veh.m163.hull': L, 'veh.m163.tur': { bars: [[1.0, 2.8, -.15, .25, SEE.gunN]] }, 'veh.gepard.hull': L, 'veh.gepard.tur': { bars: two(1.0, 3.8, .85, .3, SEE.gunN) },
    'veh.mlrs.tur': { bars: [[1.15, 1.7, -1.3, 1.3, SEE.lamp]] }, 'veh.striker.hull': L, 'veh.striker.tur': { bars: [[-.9, .15, -.95, .95, SEE.tube, .4], [.15, .6, -.95, .95, SEE.lamp]] }, 'veh.ace.hull': { bars: [[2.35, 3.2, -1.6, 1.6, SEE.steel]] },
    'veh.m577.hull': L, 'veh.m992.hull': L, 'veh.rapamb.hull': L, 'veh.lanceLoader': L, 'veh.gama.hull': L, 'veh.sup.m548': L, 'veh.sup.m548e': L, 'veh.sup.rapRover': L, 'veh.sup.box': L,
  };
})();
function seenInstall() { for (const k in SEEN) { const s = k.split('.').reduce((o, q) => o && o[q], SPR); if (s) s.seen = SEEN[k]; } }
/* where the nose is: the furthest forward the model is still half its full width, and how wide it is there */
function seenNose(B) {
  if (B.nose) return B.nose; const { nx, ny, Hm, r } = B, W = []; let top = 0;
  for (let i = 0; i < nx; i++) { let a = ny, b = -1; for (let j = 0; j < ny; j++) if (Hm[j * nx + i] >= 0) { if (j < a) a = j; b = j; } W[i] = [a, b]; top = Math.max(top, b - a + 1); }
  let i = nx - 1; while (i > 0 && W[i][1] - W[i][0] + 1 < top * .55) i--; const [a, b] = W[i]; return (B.nose = { x: B.x0 + (i + 1) * r, y0: B.y0 + a * r, y1: B.y0 + (b + 1) * r });
}
/* n: a mark is as wide on the map at the next level (from zoom 1.25, where a phone starts) as at the ordinary one */
function seenPaint(fr, B, a, S, ppm, M) {
  const n = Math.round(ppm / VX_PPM);
  const f = fr.d, ca = Math.cos(a), sa = Math.sin(a), body = o => f[o] && f[o] !== OUTLINE_C;
  if (M.bars) for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const o = y * S + x; if (!body(o)) continue; const wx = (x + .5 - S / 2) / ppm, wy = (y + .5 - S / 2) / ppm, u = wx * ca + wy * sa, v = -wx * sa + wy * ca; for (const [x0, x1, y0, y1, c, k] of M.bars) if (u >= x0 && u <= x1 && v >= y0 && v <= y1) f[o] = k ? cmix(f[o], c, k) : c; }
  if (M.lamps) { const N = seenNose(B); for (const s of [0, 1]) { let u = N.x - .2; const e = Math.min(.5, (N.y1 - N.y0) * .2), v = s ? N.y1 - e : N.y0 + e; for (let q = 0; q < 6; q++, u -= .12) { const o = Math.floor((u * sa + v * ca) * ppm + S / 2) * S + Math.floor((u * ca - v * sa) * ppm + S / 2); if (body(o)) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (body(o - j * S - i)) f[o - j * S - i] = SEE.lamp; break; } } } }
}
