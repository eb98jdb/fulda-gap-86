/* HD (hd-blender branch, 14 Dec): the world is drawn straight onto the screen canvas at its full resolution, with the
   camera and zoom applied as one transform, instead of into the small world pixel buffer that is then blown up.
   Pixel art still draws as before (each art pixel becomes a crisp block); Blender-rendered terrain and sprites carry
   their own density (hk: image pixels per buffer pixel) and draw smoothly at native resolution. ?classic turns it off. */
const HD = !/[?&]classic\b/.test(typeof location !== 'undefined' ? location.search : '');
const HD_ZMAX = 5;   /* deepest zoom in HD: five screen pixels per world pixel */

/* HD assets (tools/blender/pack_hd.py): hd/units.js holds every Blender-rendered unit and position; hd/m<N>.js holds
   mission N's Blender map. Each is a script that calls HD_ASSET when it arrives, so it loads the same opened from
   disk, on itch.io or on the web. Units load at start-up; a map loads when its mission starts (James, 14 Dec). Until
   an asset arrives, or for anything without one, the pixel art is drawn as before. */
const HDA = { units: null, maps: {}, asked: {}, anim: null };
/* missions with a Blender map, and the map seed it was rendered from. A mission's layout is normally reshuffled on
   every start (roads wander, woods move); in HD these missions keep the rendered layout so the map matches. */
const HD_SEED = { 0: 3, 1: 3, 2: 3 };
function hdLoad(name) {
  if (!HD || HDA.asked[name] || typeof document === 'undefined') return; HDA.asked[name] = true;
  const s = document.createElement('script'); s.src = 'hd/' + name + '.js'; s.async = true; s.onerror = () => {}; document.head.appendChild(s);
}
function hdImage(src) { return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); }
function HD_ASSET(name, data) {
  if (name === 'units') {
    const keys = Object.keys(data.img);
    Promise.all(keys.map(k => hdImage(data.img[k]))).then(ims => { const img = {}; keys.forEach((k, i) => img[k] = ims[i]); HDA.units = { hk: data.hk, sets: data.sets, img }; hdApplyUnits(); });
  } else hdImage(data.img).then(im => { if (!im) return; im.hk = im.width / (data.WW / 2); HDA.maps[name] = im; hdMapFor(); });
}
/* the current mission's map, if it has one (missions are 1-based in the file names) */
function hdMapFor() {
  if (!HD || typeof TERRAIN === 'undefined' || typeof LV === 'undefined') return;
  if (HD_SEED[LV] === undefined || MAPSEED !== HD_SEED[LV]) { TERRAIN.hd = null; return; }
  const name = 'm' + (LV + 1), im = HDA.maps[name];
  TERRAIN.hd = im && Math.abs(im.width / im.hk - PW) < 1 ? im : null;
  if (!im) hdLoad(name);
}
function hdApplyUnits() {
  const U = HDA.units; if (!HD || !U || typeof SPR === 'undefined' || !SPR.bmp) return;
  const set = (k, old) => { const m = U.sets[k]; return { n: m.n, S: m.S, hk: U.hk, w: old ? old.w : m.S, h: old ? old.h : m.S, lazy: false, fr: [U.img[k]], sh: [U.img[k + '_sh']] }; };
  const phases = (a, b, old) => { const s = set(a, old); s.fr.push(U.img[b]); s.sh.push(U.img[b + '_sh']); return s; };
  const veh = (V, key, hasTur) => { V.hull = set(key + '_hull', V.hull); if (hasTur) { V.tur = set(key + '_tur', V.tur); if (V.tox0 === undefined) V.tox0 = V.tox || 0; V.tox = U.sets[key + '_tur'].tox; } };   /* tox0: where shells leave the gun stays as it was, so HD art never changes a battle */
  veh(SPR.bmp, 'bmp', true); SPR.bmp.wreck = set('bmp_wreck', SPR.bmp.wreck);
  veh(SPR.brdm, 'brdm', false); SPR.brdm.wreck = set('brdm_wreck', SPR.brdm.wreck);
  veh(SPR.btr70, 'btr70', true); SPR.btr70.wreck = set('btr70_wreck', SPR.btr70.wreck);
  veh(SPR.veh.m109, 'm109', true); veh(SPR.veh.itv, 'itv', true);
  const A = SPR.veh.ace; A.hull = set('ace_hull', A.hull); A.tur = null; if (A.tox0 === undefined) A.tox0 = A.tox || 0; A.tox = 0;   /* the Blender ACE carries its blade on the hull */
  SPR.a10 = set('a10_hull', SPR.a10);
  if (U.sets.c130_hull) SPR.c130 = set('c130_hull', SPR.c130);
  if (U.sets.uh60_hull) SPR.uh60 = set('uh60_hull', SPR.uh60);
  if (U.sets.spz0) SPR.spz.hull = phases('spz0', 'spz1', SPR.spz.hull);
  SPR.sol = phases('sol0', 'sol1', SPR.sol); SPR.inf.hull = phases('inf0', 'inf1', SPR.inf.hull);
  const stat = k => { const im = U.img[k]; im.hk = U.hk; return im; };
  if (U.sets.civ0_0 && typeof CIV !== 'undefined') {   /* civilians, their cars and tractors */
    const civ = CIV.sprites();
    CIV.S = { p: [0, 1, 2, 3].map(i => phases(`civ${i}_0`, `civ${i}_1`, civ.p[i])), car: [0, 1, 2, 3, 4, 5].map(i => set('car' + i, civ.car[i])), carW: set('carW', civ.carW),
      tr: [set('tr0', civ.tr[0]), set('tr1', civ.tr[1])], trW: set('trW', civ.trW) };
  }
  if (U.sets.teeth) HDA.teeth = set('teeth', null);
  if (U.sets.an_cow_0) { HDA.anim = {}; for (const k of ['cow', 'cowb', 'cowk', 'sheep', 'horse', 'horsew', 'pig', 'deer', 'boar']) HDA.anim[k] = phases(`an_${k}_0`, `an_${k}_1`, null); }
  for (const k of ['loco', 'boxcar', 'flatcar']) if (U.img[k]) U.img[k].hk = U.hk;
  SPR.trench[1] = stat('trench1'); SPR.trench[2] = stat('trench2'); SPR.trench[3] = stat('trench3'); SPR.empl = stat('empl'); SPR.slot = stat('slot'); SPR.mine = stat('mine');
}
hdLoad('units');

/* Smooth effects (James, 14 Dec: "yes, redo explosions, smoke, tracers and weather smoothly"). HDS is true only while
   the world is drawn straight to the screen (HD direct mode), so the pixel buffer, decals and thermal view keep the
   pixel look. Smoke and fire puffs become soft shaded discs drawn at any size, lights become gradients, tracers and
   splinters become antialiased lines. Same particles, same timing: only how they are painted changes. */
let HDS = false;
const HPUFF = {}, HLIGHT = {};
function hdPuff(h, v) {
  const k = h + v; if (HPUFF[k]) return HPUFF[k];
  const S = 96, c = mkCanvas(S, S), x = c.getContext('2d'), base = hexc(h), r = base & 255, g = (base >> 8) & 255, b = (base >> 16) & 255;
  const rnd = mulberry(7 + v * 31 + h.length);
  /* a puff is a few overlapping lobes, lit from the top left like the pixel blobs, with a soft rim */
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU, d = i ? 10 + rnd() * 9 : 0, cx = S / 2 + Math.cos(a) * d, cy = S / 2 + Math.sin(a) * d, rr = i ? 20 + rnd() * 10 : 30;
    const gr = x.createRadialGradient(cx - rr * .35, cy - rr * .35, rr * .1, cx, cy, rr);
    const lt = (k2, m) => `rgba(${Math.min(255, Math.round(r * k2 + m))},${Math.min(255, Math.round(g * k2 + m))},${Math.min(255, Math.round(b * k2 + m))},`;
    gr.addColorStop(0, lt(1.06, 20) + '.95)'); gr.addColorStop(.4, lt(1, 0) + '.85)'); gr.addColorStop(.7, lt(.86, 0) + '.5)'); gr.addColorStop(1, lt(.8, 0) + '0)');
    x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill();
  }
  return (HPUFF[k] = c);
}
function hdLight(kind) {
  if (HLIGHT[kind]) return HLIGHT[kind];
  const col = { warm: '255,150,60', hot: '255,226,150', cold: '170,190,255' }[kind] || '255,150,60', S = 128, c = mkCanvas(S, S), x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, `rgba(${col},.9)`); g.addColorStop(.3, `rgba(${col},.6)`); g.addColorStop(.6, `rgba(${col},.25)`); g.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = g; x.fillRect(0, 0, S, S); return (HLIGHT[kind] = c);
}
