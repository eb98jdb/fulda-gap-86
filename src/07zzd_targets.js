// ---------------------------------------------------------------------------
// WHAT TO SHOOT AT (James, 28 Dec: "Remove the different targeting modes from the units ... they should just use
// intelligent targeting - targeting whichever makes their fire most effective without switching what they're firing at
// too often"). Until then the player set First, Last, Strongest, Weakest, Armoured or Closest on every position.
//
// Every weapon now weighs each enemy it can reach (fireScore):
//  - how many more shots it needs, through its armour: rifles and Vulcans leave tanks alone, and a tank already hurt is
//    finished off
//  - what losing it means to the Soviets: the lives it costs you, and more for Shilkas, missile carriers, Grads,
//    command vehicles and loaded helicopters
//  - how close it is to getting through
//  - anti-tank weapons go for armour, and nobody adds to fire already on its way that will do the job
//  - guns that burst count everyone standing close enough to be caught
// holdT keeps the target a position has. It looks round a few times a second, and changes only for one that is clearly
// better, after two seconds on the old one, or at once when the old one is dead, gone or as good as dead.
// Nothing here uses chance, so the same battle always gives the same choices.
// ---------------------------------------------------------------------------
const AIM = { look: .4, stay: 2, better: 1.7, done: .02 };   // seconds between looks, seconds on a target, how much better another must be, and how little is left of one that is already dealt with
const AIM_MORE = { shilka: 7, hind: 8, hip: 12, mi26: 30, an2: 8, grad: 12, r145: 9, sa8: 7, sa13: 7, at5: 6, eng: 4, svd: 6, spz: 8 };
/* what one shot, or one second of automatic fire, does. slow: a missile or a shell that has to count */
function aimWeapon(t) {
  const s = t.st;
  if (t.type === 'arty') return s.mlrs ? { dmg: s.dmg * 3, type: 'ARTY', splash: 60, slow: true } : { dmg: s.dmg, type: 'ARTY', splash: s.splash, slow: true };
  if (t.type === 'aa') return s.stinger || s.hawk ? { dmg: s.dmg, type: 'GAU', slow: true } : s.gepard ? { dmg: s.dmg / s.rate, type: 'AP' } : { dmg: s.dmg / s.rate, type: 'SA' };
  if (t.type === 'th') return s.bradley ? { dmg: s.dmg / s.rate, type: 'AP' } : { dmg: s.dmg, type: 'AT', slow: true };
  if (s.milan) return { dmg: s.milan.dmg, type: 'AT', slow: true };
  return s.m60 ? { dmg: s.m60.dmg / s.m60.rate, type: 'SA' } : { dmg: 20, type: 'SA' };
}
/* fire in the air that is meant for each enemy. Only what fires single rounds asks: a machine gun that let go of every target with a
   missile on its way would never settle */
function aimComing(w) {
  const M = new Map(); if (w.slow) for (const p of G.proj) { const e = p.tg || p.at; if (!e || !e.alive || !e.def || !p.dmg) continue; M.set(e, (M.get(e) || 0) + p.dmg * ARMOUR[p.k === 'round' ? 'AT' : p.art ? 'ARTY' : ARMOUR[p.type] ? p.type : 'AT'][e.arm] * (p.art ? .7 : 1)); }
  return M;
}
const AIM_AT = [.3, .6, .9, 1.3];   // anti-tank weapons: by armour, none to heavy. Plenty of others can deal with a rifleman or a scout car
const aimWorth = e => (e.def.lives || 1) * 10 * (e.def.boss ? 1.6 : 1) + (AIM_MORE[e.type] || 0);
function fireScore(e, w, coming) {
  const one = o => { const left = o.hp - (coming.get(o) || 0), hit = w.dmg * ARMOUR[w.type][o.arm]; if (left <= 0) return 0; const n = Math.max(1, left / hit); return aimWorth(o) / (w.slow ? Math.ceil(n - .02) : n) * (w.type === 'AT' ? AIM_AT[o.arm] : 1); };
  let v = one(e); if (w.splash) for (const o of G.enemies) if (o !== e && o.alive && !o.air && o.vis !== false && dist(o.x, o.y, e.x, e.y) < w.splash * .8) v += one(o) * .6;
  const left = Math.max(0, (e.P ? e.P.len - e.d : 600)) / Math.max(10, e.def.spd);   // seconds to the exit
  return v * (1 + 2 / (1 + left / 8)) + 1e-3 / (1 + left);
}
/* who may be shot at: guns hold fire where refugees would be caught (build 120), and hunter-killer sights take the worst threats first */
function aimFair(t, l) {
  if (t.type === 'arty' && (CIV.L.length || CIV.R.length)) l = l.filter(e => !CIV.near(e.x, e.y, 46));
  if (G.thermT > 0 && (t.type === 'th' || t.type === 'arty') && abil('therm').hunt) { const d = l.filter(dangerous); if (d.length) l = d; }
  return l;
}
function aimBest(l, w, coming) { let b = null, s = -1; for (const e of l) { const v = fireScore(e, w, coming); if (v > s) { s = v; b = e; } } return [b, s]; }
/* the best target there is now, for a weapon that chooses afresh with every shot */
function pickT(t, l, w) { l = aimFair(t, l); if (l.length < 2) return l[0] || null; w = w || aimWeapon(t); return aimBest(l, w, aimComing(w))[0]; }
/* the target a position is on, kept unless there is good reason to change */
function holdT(t, l) {
  const L = t.lock, had = L && L.alive && l.includes(L); if (had && G.t < t.lookT) return L;
  l = aimFair(t, l); t.lookT = G.t + AIM.look; if (!l.length) { t.lock = null; return null; }
  const keep = had && l.includes(L); if (keep && l.length === 1) return L;
  const w = aimWeapon(t), C = aimComing(w), [b, s] = l.length === 1 ? [l[0], 1] : aimBest(l, w, C);
  if (keep) { if (b === L) return L; const now = fireScore(L, w, C); if (s < now * AIM.better || (G.t - t.lockT < AIM.stay && now > s * AIM.done)) return L; }
  t.lock = b; t.lockT = G.t; return b;
}
