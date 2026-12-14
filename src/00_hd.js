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
const HDA = { units: null, maps: {}, asked: {} };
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
  SPR.sol = phases('sol0', 'sol1', SPR.sol); SPR.inf.hull = phases('inf0', 'inf1', SPR.inf.hull);
  const stat = k => { const im = U.img[k]; im.hk = U.hk; return im; };
  SPR.trench[1] = stat('trench1'); SPR.trench[2] = stat('trench2'); SPR.trench[3] = stat('trench3'); SPR.empl = stat('empl'); SPR.slot = stat('slot'); SPR.mine = stat('mine');
}
hdLoad('units');
