// ---------------------------------------------------------------------------
// HIND PACKS: Mi-24s that leave the roads and hunt in twos, threes and fours
// ---------------------------------------------------------------------------
// Hinds that arrive close together form a pack. The pack picks a target (positions
// and troops, weighed against the air defence covering them), splits so each ship
// comes in from its own bearing, and makes weaving gun and rocket runs, breaking
// off and swinging round for another pass. A pack that has spent its time, or lost
// half its ships, runs for the exit, where any survivor counts as a breach as before.
// Hinds carrying an air-assault squad still follow the road to their landing point.
const PACK = { join: 14, max: 4, R: [175, 225], pass: 90, hunt: [32, 6], hot: .22, spd: 1.25, from: 5 };   // the first Hind mission (4) keeps them on the roads
function packJoin(e) {
  if (LV < PACK.from - 1 || e.drop) return;
  G.packs = G.packs || [];
  let P = G.packs.find(p => !p.out && G.t - p.t0 < PACK.join && p.m.length < PACK.max && p.path === e.path);
  if (!P) { P = { id: UID++, m: [], t0: G.t, path: e.path, st: 'ingress', tg: null, T: 0, base: 0, said: 0, hotAt: new Map(), out: false }; G.packs.push(P); }
  P.m.push(e); e.pack = { P, i: P.m.length - 1, st: 'in', a: 0, R: rand(...PACK.R), w: rand(0, 6.28), wf: rand(1.4, 2.2), hp0: e.hp, ex: null };
  P.T = PACK.hunt[0] + PACK.hunt[1] * P.m.length;
}
// what is worth hunting: troops and positions, less so anything under a Stinger or Gepard umbrella
function packTargets(P) {
  const out = [], aa = G.towers.filter(t => !t.lifted && t.type === 'aa');
  const cover = (x, y) => { let s = 0; for (const a of aa) { if (a.branch === 'C') continue; const r = towerRange('aa', a.level, a.branch); if (dist(a.x, a.y, x, y) < r * .9) s += a.branch === 'A' ? 2.2 : a.branch === 'B' ? 1.8 : 1; } return s; };
  for (const t of G.towers) {
    if (t.lifted || t.type === 'aa') continue;
    let v = t.type === 'trench' ? 3 : t.type === 'tank' ? 3.2 : t.type === 'arty' ? 3.6 : t.type === 'farp' ? 5 : t.type === 'rap' ? 1 : 2.4;
    v -= cover(t.x, t.y) * 1.3 + (P.hotAt.get(t) || 0) * 2;
    out.push({ o: t, x: t.x, y: t.y, v });
  }
  for (const j of G.jeeps || []) if (j.alive) out.push({ o: j, x: j.x, y: j.y, v: 4 - cover(j.x, j.y) * 1.3 - (P.hotAt.get(j) || 0) * 2, mob: true });
  if (G.opa && !G.opa.dead) out.push({ o: G.opa, x: G.opa.x, y: G.opa.y, v: 4.4 - cover(G.opa.x, G.opa.y) * 1.3 - (P.hotAt.get(G.opa) || 0) * 2 });
  for (const o of G.ops || []) if (o.alive && opShown(o) && !opGone(o)) out.push({ o, x: o.x, y: o.y, v: 3.4 + (o.heat || 0) / 60 - cover(o.x, o.y) * 1.3 - (P.hotAt.get(o) || 0) * 2, mob: true });   // an observer who has given himself away
  for (const en of G.engs || []) if (en.alive && !en.gone && !(en.z > 0)) out.push({ o: en, x: en.x, y: en.y, v: 3.2 - cover(en.x, en.y) * 1.3 - (P.hotAt.get(en) || 0) * 2, mob: true });
  for (const q of sqAll()) if (!q.lifted && q.soldiers && q.soldiers.some(s => s.alive)) out.push({ o: q, x: q.rx ?? q.x, y: q.ry ?? q.y, v: 4.4 - cover(q.rx ?? q.x, q.ry ?? q.y) * 1.3 - (P.hotAt.get(q) || 0) * 2 });   // infantry caught in the open is what a Hind is for
  return out;
}
function packPick(P) {
  const L = P.m.filter(e => e.alive); if (!L.length) return null;
  const cx = L.reduce((s, e) => s + e.x, 0) / L.length, cy = L.reduce((s, e) => s + e.y, 0) / L.length;
  const C = packTargets(P).map(c => ({ ...c, s: c.v - dist(cx, cy, c.x, c.y) / 420 + rand(0, .8) })).sort((a, b) => b.s - a.s);
  return C[0] || null;
}
// the bearing a ship comes in from: near the one it was given, but the side with the least air defence over the run in and out, and not on top of another ship's
function packBear(e, T, a) {
  if (!heliAware(e)) return a;
  const K = e.pack; let best = a, bs = 1e9;
  for (const o of [0, -.5, .5, -1, 1, -1.6, 1.6, -2.3, 2.3, 3.1]) {
    const b = a + o, x = clamp(T.x + Math.cos(b) * K.R, 30, WW - 30), y = clamp(T.y + Math.sin(b) * K.R * .8, 40, WH - 40); let c = lineCover(x, y, T.x, T.y, aaCover) + aaCover(x, y) * 60 + lineCover(T.x, T.y, T.x - Math.cos(b) * PACK.pass, T.y - Math.sin(b) * PACK.pass, aaCover) + Math.abs(o) * 15;
    for (const m of K.P.m) if (m !== e && m.alive) c += Math.max(0, .7 - Math.abs(angDiff(b, m.pack.a))) * 120;
    if (c < bs) { bs = c; best = b; }
  }
  return best;
}
function packAlive(o) { if (!o || o.lifted) return false; if (o.alive !== undefined) return o.alive; if (G.towers.includes(o)) return true; return sqAll().includes(o) && !o.gone && o.soldiers.some(s => s.alive); }
function packTell(P, first) {
  const n = P.m.filter(e => e.alive).length, T = P.tg; if (!T || !n) return;
  const who = T.o.type && CALLNAME[T.o.type + (T.o.branch || '')] ? towerCall(T.o) : null, at = placeName(T.x, T.y);
  const cnt = ['', 'single Hind', 'pair of Hinds', 'three Hinds', 'four Hinds'][n];
  if (first) RADIO.say('scout', who ? `${cnt[0].toUpperCase() + cnt.slice(1)} off the road and hunting! ${n === 1 ? 'It is coming' : 'They are splitting up to come'} at ${who} ${at}.` : `${cnt[0].toUpperCase() + cnt.slice(1)} off the road, low and fast ${at}. ${n === 1 ? 'It is' : 'They are'} hunting.`, { col: '#ff8a6a', pri: 2, key: 'packtell', gap: 8 });   /* one call for a sky full of packs, not one each */
  else if (who) RADIO.say('scout', pick([`The Hinds are switching to ${who}.`, `Hind pack swinging round onto ${who} ${at}.`]), { col: '#ff8a6a', pri: 1, key: 'packsw', gap: 10 });
  else if (T.o.soldiers) RADIO.say('cmd', `Hind strafing our infantry ${at}!`, { pri: 1, key: 'hindgun', gap: 20 });   // a line already on the net, in a recorded voice
}
// one pack, once per frame: choose and keep a target, spread the bearings, decide when to leave
function updPacks(dt) {
  if (!G.packs) return;
  for (const P of G.packs) {
    const L = P.m.filter(e => e.alive);
    if (!L.length) { P.dead = true; continue; }
    if (P.out) continue;
    P.T -= dt;
    if (P.T <= 0 || (P.m.length > 1 && L.length * 2 <= P.m.length)) { P.out = true; for (const e of L) e.pack.st = 'out'; if (L.length) RADIO.say('scout', pick(['Hinds are breaking off, running for the border!', 'The Hind pack is pulling out east!', 'Hinds bugging out. They have had enough.']), { col: '#a8e070', pri: 1, key: 'packout', gap: 15 }); continue; }
    if (!P.tg || !packAlive(P.tg.o) || (P.tg.mob && P.tg.o.alive === false)) {
      const first = !P.tg; P.tg = packPick(P);
      if (!P.tg) { P.out = true; for (const e of L) e.pack.st = 'out'; continue; }
      P.base = Math.atan2(L[0].y - P.tg.y, L[0].x - P.tg.x);
      L.forEach((e, i) => { e.pack.a = packBear(e, P.tg, P.base + (i - (L.length - 1) / 2) * rand(.8, 1.15)); if (e.pack.st !== 'in') e.pack.st = 'set'; });
      packTell(P, first);
    }
    // after a few passes they look for something else: a pack that worked one target stays a while, then moves on
    P.tgT = (P.tgT || 0) + dt; if (P.tgT > 16) { P.tgT = 0; P.hotAt.set(P.tg.o, (P.hotAt.get(P.tg.o) || 0) + .5); const nx = packPick(P); if (nx && nx.o !== P.tg.o) { P.tg = nx; P.base = Math.atan2(L[0].y - nx.y, L[0].x - nx.x); L.forEach((e, i) => { e.pack.a = packBear(e, P.tg, P.base + (i - (L.length - 1) / 2) * rand(.8, 1.15)); if (e.pack.st !== 'in') e.pack.st = 'set'; }); packTell(P, false); } }
    if (P.tg.mob || P.tg.o.rx !== undefined) { P.tg.x = P.tg.o.rx ?? P.tg.o.x; P.tg.y = P.tg.o.ry ?? P.tg.o.y; }
    // a pass that cost a ship a fifth of its armour marks the target hot: next time they look elsewhere
    for (const e of L) if (e.hp < e.pack.hp0 * (1 - PACK.hot)) { e.pack.hp0 = e.hp; const hn = (P.hotAt.get(P.tg.o) || 0) + 1; P.hotAt.set(P.tg.o, hn); if (hn >= 2 && L.length > 1) { P.tg = null; break; } }
  }
  G.packs = G.packs.filter(P => !P.dead);
}
// one Hind of a pack: returns true while it is flying its own course
function updPackHind(e, dt) {
  const K = e.pack, P = K.P, sp = e.cs * PACK.spd;
  if (K.st === 'out' || P.out) {
    if (!K.ex) { const q = pathAt(e.P, e.P.len); K.ex = { x: q.x, y: q.y }; }
    packSteer(e, K.ex.x, K.ex.y, sp * 1.15, dt, 1.6);   /* straight for it, through any air defence: dodging here too made air defence hardly worth building (test games, 24 Dec) */
    e.d = Math.max(e.d, e.P.len * (1 - dist(e.x, e.y, K.ex.x, K.ex.y) / Math.max(400, e.P.len)));
    if (dist(e.x, e.y, K.ex.x, K.ex.y) < 26) breach(e);
    return packFly(e, dt);
  }
  if (!P.tg) { const q = pathAt(e.P, Math.min(e.P.len, e.d + 120)); packSteer(e, q.x, q.y, sp, dt, 1.2); e.d += sp * dt * .4; return packFly(e, dt); }
  const tx = P.tg.x, ty = P.tg.y;
  if (K.st === 'in') {   // the first leg: across country toward the hunting ground, ships fanning out to their bearings
    const sx = tx + Math.cos(K.a) * K.R * 1.25, sy = ty + Math.sin(K.a) * K.R;
    const R = hindRoute(e, clamp(sx, 30, WW - 30), clamp(sy, 40, WH - 40)); packSteer(e, R[0], R[1], sp, dt, 1.4);
    if (dist(e.x, e.y, sx, sy) < 60) K.st = 'run';
  } else if (K.st === 'set') {   // swinging round to a fresh bearing for the next pass
    const sx = clamp(tx + Math.cos(K.a) * K.R, 30, WW - 30), sy = clamp(ty + Math.sin(K.a) * K.R * .8, 40, WH - 40);
    const R = hindRoute(e, sx, sy); packSteer(e, R[0], R[1], sp, dt, 1.8);
    if (dist(e.x, e.y, sx, sy) < 50) { K.st = 'run'; K.w = rand(0, 6.28); }
  } else if (K.st === 'run') {   // the gun and rocket pass: weave toward the target, overfly it, break away
    K.w += dt * K.wf;
    const a = Math.atan2(ty - e.y, tx - e.x), off = Math.sin(K.w) * 34, d = dist(e.x, e.y, tx, ty);
    packSteer(e, tx - Math.sin(a) * off, ty + Math.cos(a) * off, sp * 1.1, dt, 2.2);
    if (d < 40) { K.st = 'brk'; K.bx = tx + Math.cos(e.ang) * PACK.pass; K.by = ty + Math.sin(e.ang) * PACK.pass; }
  } else if (K.st === 'brk') {
    packSteer(e, K.bx, K.by, sp * 1.15, dt, 1.6);
    if (dist(e.x, e.y, K.bx, K.by) < 30) { K.st = 'set'; K.a += (Math.random() < .5 ? 1 : -1) * rand(1, 1.7); K.R = rand(...PACK.R); K.a = packBear(e, P.tg, K.a); }
  }
  // progress toward the exit for anything that ranks enemies by how far they have come
  if ((K.dt = (K.dt || 0) - dt) <= 0) { K.dt = .5; e.d = Math.max(e.d, pathNear(e.P, e.x, e.y)); }
  return packFly(e, dt);
}
function packSteer(e, x, y, sp, dt, turn) {
  e.ang = turnTo(e.ang, Math.atan2(y - e.y, x - e.x), turn * dt);
  e.x = clamp(e.x + Math.cos(e.ang) * sp * dt, -40, WW + 40); e.y = clamp(e.y + Math.sin(e.ang) * sp * dt, -40, WH + 40);
  e.tang = turnTo(e.tang, e.ang, 3 * dt);
}
function packFly(e, dt) { e.bob += dt * 2; e.z = (e.zt ?? 34) + Math.sin(e.bob) * (e.zt < 20 ? 1 : 3); return true; }
// how far along its path a free-flying unit is: the nearest of a few dozen sample points
function pathNear(P, x, y) {
  const n = Math.max(12, Math.min(48, P.len / 40 | 0)); let bd = 1e9, bs = 0;
  for (let i = 0; i <= n; i++) { const s = P.len * i / n, q = pathAt(P, s), d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; bs = s; } }
  return Math.min(P.len - 1, bs);
}
HINT_TXT.hindPack = ['Hind packs', 'Hinds no longer keep to the roads. Two to four of them hunt together, pick a position and come at it from different sides. They avoid places covered by Air Defence, fly round it on the way, and break off if they are hurt. Spread your Stingers and Gepards so no position is left uncovered.'];
