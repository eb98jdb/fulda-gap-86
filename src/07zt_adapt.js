// ---------------------------------------------------------------------------
// ADAPTIVE SOVIET COMMANDER (James, 20 Dec): between waves the enemy reads your defence and re-tasks part of the next
// wave against its weak side. Only types this mission already fields are used, the newest type keeps its late start,
// and the threat points moved are trimmed (ADAPT.k) so a re-tasked wave is no bigger than the planned one.
// Off in the tutorial and endless mode; window.__NOADAPT switches it off for soak comparisons.
// ---------------------------------------------------------------------------
const ADAPT = { share: { recruit: .15, regular: .25, veteran: .35 }, k: .9, from: 3 };
const AD_SOFT = ['inf', 'btr70', 'bmp', 'brdm', 'pt76']   /* sappers are left alone: they build the pontoon bridges */, AD_HEAVY = ['t72', 't64', 't80'], AD_AIR = ['hind', 'hip'];
/* what each position is good against, as shares of its spend: [anti-armour, anti-soft, air defence] */
function adRole(t) {
  const b = t.branch;
  if (t.type === 'th') return b === 'B' ? [.6, .4, 0] : [1, 0, 0];
  if (t.type === 'trench') return b === 'A' ? [.6, .4, 0] : [0, 1, 0];
  if (t.type === 'arty') return b === 'A' ? [.5, .5, 0] : b === 'B' ? [.1, .9, 0] : [.2, .8, 0];
  if (t.type === 'aa') return b === 'B' ? [0, .3, .7] : [0, 0, 1];
  if (t.type === 'ce') return b ? [.65, .35, 0] : [.3, .7, 0];
  return [0, 0, 0];
}
/* The defence as the commander sees it before wave wi (review finding FG-01, 21 Dec): only positions that can fight that
   wave count. Lost positions have already left G.towers; a position lifted out by Chinook or with no crew at its post
   counts for nothing, and its anti-armour and anti-soft shares count only if it reaches a road the wave is planned on,
   a flank track off one of them, or a pontoon crossing from one. Air defence counts wherever it stands, because
   helicopters do not keep to the roads. window.__ADSPEND brings back the old reading (all money spent), for soaks. */
function adStaffed(t) { return !t.lifted && (!t.soldiers || !t.soldiers.length || t.soldiers.some(s => s.alive && !s.away)); }
function adReach(t) { let r = 0; try { r = towerRange(t.type, t.level || 1, t.branch); } catch (e) { r = 0; } return r || 200; }
function adRoadPts(wi) {
  const w = WAVES[wi] || [], ids = new Set(w.filter(g => !AD_AIR.includes(g[1])).map(g => g[4] || 0)), Ps = [];
  for (const i of ids) if (PATHS[i]) Ps.push(PATHS[i]);
  for (const f of FLANKS) if (ids.has(f.base) && !f.locked && !f.ditched && f.P) Ps.push(f.P);
  if (G.bsite && G.bsite.done && ids.has(G.bsite.path) && PATHS[G.bsite.idx]) Ps.push(PATHS[G.bsite.idx]);
  const out = []; for (const P of Ps) for (let d = 0; d <= P.len; d += 30) out.push(pathAt(P, d, {}));
  return out;
}
function defenceProfile(wi) {
  const p = [0, 0, 0], all = window.__ADSPEND || wi == null, pts = all ? null : adRoadPts(wi);
  for (const t of G.towers) {
    const r = adRole(t), v = t.spent || 0; if (!v) continue;
    if (all) { for (let i = 0; i < 3; i++) p[i] += r[i] * v; continue; }
    if (!adStaffed(t)) continue;
    const R = adReach(t), near = pts.some(q => dist(q.x, q.y, t.x, t.y) <= R);
    if (near) { p[0] += r[0] * v; p[1] += r[1] * v; }
    p[2] += r[2] * v;
  }
  return { at: p[0], soft: p[1], air: p[2] };
}
/* the counts a mission allows for a type in one wave (the same caps as genWaves) */
function adCap(type) { const li = LV; return type === 'inf' ? 24 : type === 'eng' ? 5 : type === 'hind' ? 2 + Math.floor(li / 3) : type === 'hip' ? 1 + (li >= 16 ? 1 : 0) : 12; }
function adAllowed(type, wi) {
  if (!UNL || !UNL.enemies.has(type) || !THREAT_PTS[type]) return false;
  const fresh = (UNLOCKS[LV] && UNLOCKS[LV].enemies) || [];
  return !fresh.includes(type) || wi >= Math.floor(WAVES.length * .35);
}
/* move up to `pts` threat points from groups of the `from` types into one `to` type; returns a line for the log, or null */
function adShift(w, wi, from, to, pts, rng) {
  const src = w.filter(g => from.includes(g[1]) && g[2] > 0).sort((a, b) => THREAT_PTS[b[1]] * b[2] - THREAT_PTS[a[1]] * a[2]);
  const dst = to.filter(t => adAllowed(t, wi)); if (!src.length || !dst.length) return null;
  const have = dst.filter(t => w.some(g => g[1] === t)), type = have.length ? have[Math.floor(rng() * have.length)] : dst[Math.floor(rng() * dst.length)];
  const room = adCap(type) - w.filter(g => g[1] === type).reduce((a, g) => a + g[2], 0); if (room < 1) return null;
  pts = Math.min(pts, room * THREAT_PTS[type] / ADAPT.k);
  let moved = 0; const took = new Map();
  for (const g of src) {
    const keep = g === src[0] ? 1 : 0;   /* the main group keeps at least one, so the wave title still fits */
    while (g[2] > keep && moved + THREAT_PTS[g[1]] <= pts) { g[2]--; moved += THREAT_PTS[g[1]]; took.set(g, (took.get(g) || 0) + 1); }
  }
  const n = Math.min(room, Math.floor(moved * ADAPT.k / THREAT_PTS[type]));
  if (n < 1) { for (const [g, c] of took) g[2] += c; return null; }   /* too little to make even one: put the counts back */
  const a = src[0], [s0, s1] = SPACING[type]; w.push([a[0] + 4, type, n, +((s0 + s1) / 2).toFixed(2), a[4]]);
  for (let i = w.length - 1; i >= 0; i--) if (w[i][2] <= 0) w.splice(i, 1);
  w.sort((x, y) => x[0] - y[0]);
  const by = {}; for (const [g, c] of took) by[g[1]] = (by[g[1]] || 0) + c;
  const gave = Object.keys(by).map(t => `${by[t]} ${evName(t, by[t])}`).join(', ');
  return { text: `${gave} swapped for ${n} ${evName(type, n)}`, to: type, n, pts: Math.round(moved) };
}
const AD_SAY = {
  soft: ['Intercept: they are pulling tanks back and pushing motor rifles forward. They want to get round your tank killers.', 'Signals say the next push is infantry and light armour. Your anti-tank weapons will have less to shoot at.'],
  heavy: ['Intercept: they are bringing tanks forward. Our line is light on anti-tank weapons.', 'They have spotted how little anti-tank we have. Expect more tanks next wave.'],
  air: ['Intercept: they know our air defence is thin. Helicopters are being tasked for the next push.'],
  ground: ['Their helicopters are staying back. Our air defence has them worried. Expect more armour on the ground instead.'],
};
/* called once each wave has finished spawning, for the wave about to come */
function adaptWave(wi) {
  if (!G || G.tut || G.endless || window.__NOADAPT || wi < ADAPT.from - 1 || !WAVES[wi]) return null;
  const w = WAVES[wi], D = defenceProfile(wi), ground = D.at + D.soft;
  const prof = { w: wi + 1, at: Math.round(D.at), soft: Math.round(D.soft), air: Math.round(D.air), pts: 0 }; (G.adProf = G.adProf || []).push(prof);   /* for the soak lines */
  if (ground < 200) return null;
  const pts = w.reduce((a, g) => a + (THREAT_PTS[g[1]] || 0) * g[2], 0), budget = pts * (ADAPT.share[PROGRESS.diff] || ADAPT.share.regular);
  const rng = mulberry(LV * 977 + wi * 31 + MAPSEED), r = D.at / ground, made = [];
  let left = budget;
  /* the ground: lean away from whatever you have most of */
  if (r > .62) { const m = adShift(w, wi, AD_HEAVY, AD_SOFT, left * .8, rng); if (m) { m.why = 'soft'; made.push(m); left -= m.pts; } }
  else if (r < .38) { const m = adShift(w, wi, AD_SOFT, AD_HEAVY, left * .8, rng); if (m) { m.why = 'heavy'; made.push(m); left -= m.pts; } }
  /* the air: helicopters where air defence is thin, and kept back where it is thick */
  const airShare = D.air / (ground + D.air);
  if (airShare < .06 && left > 6) { const m = adShift(w, wi, AD_SOFT.concat(AD_HEAVY), AD_AIR, Math.min(left, 20), rng); if (m) { m.why = 'air'; made.push(m); } }
  else if (airShare > .3 && w.some(g => AD_AIR.includes(g[1]))) { const m = adShift(w, wi, AD_AIR, AD_HEAVY.concat(AD_SOFT), Math.max(left, 12), rng); if (m) { m.why = 'ground'; made.push(m); } }
  prof.pts = made.reduce((a, m) => a + m.pts, 0);
  if (!made.length) return null;
  for (const m of made) evLog({ k: 'adapt', w: wi + 1, text: m.text, to: m.to, why: m.why, pts: m.pts });
  if (!window.__QUIETADAPT) RADIO.say('KEYHOLE', pick(AD_SAY[made[0].why]), { col: '#90d0ff', pri: 1 });
  return made;
}
