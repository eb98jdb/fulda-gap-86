// ============================================================================
// TRACKS: a moving tank drives straight over any rifleman who doesn't get out
// of its way. Soldiers in the path get a moment's warning and try to dive
// sideways; veterans are quicker, men busy fighting a target are slower.
// A tank that has been stopped by a blocker crushes nobody.
// ============================================================================
// soldiers still diving (dodgeT > 0) skip their normal walk in 07_game.js
const CRUSH = { tanks: { t64: 1, t72: 1, t80: 1, boss: 1, t55ad: 1, tos: 1, mtu: 1 }, look: 26, dodge: .72, rank: .06, busy: .25, sp: 100, t: .36 };
function crushers() { return G.enemies.filter(e => e.alive && !e.air && !(e.z > 0) && !e.halo && CRUSH.tanks[e.type] && !e.stopped && (e.cs ?? e.spd) > 6); }
function crushVictims() { const v = friendlySoldiers().map(so => ({ so, op: null })); for (const o of G.ops || []) { if (!o.alive || (typeof opGone === 'function' && opGone(o))) continue; for (const p of [o].concat(o.partisans || [])) if (p.alive !== false && !p.hidden && !(p.z > 0)) v.push({ so: p, op: o }); }
  for (const en of G.engs || []) if (en.alive && !en.gone && !(en.z > 0)) v.push({ so: en, op: null, eng: true });   // repair teams out on the road are just as exposed
  return v; }
function crushKill(v, e) {
  const so = v.so; G.crushed = (G.crushed || 0) + 1;
  FX.puffDust(so.x, so.y, 10, 1); const mx = so.x / 2, my = so.y / 2; HD.mark(mx, my, 3, c => { c.fillStyle = 'rgba(40,30,20,.55)'; c.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 3, 2); });
  AU.thud && AU.thud(so.x, .35); AU.crush && AU.crush(so.x); floater(so.x, so.y - 14, 'RUN OVER', '#ff6a4a', 1.2, 15);
  if (v.eng) zsuHit({ k: 'eng', u: so }, 9999);
  else if (v.op) opHit(so, v.op, 9999, 'blast');
  else killSoldier(so);
}
function updCrush(dt) {
  if (!G || !G.enemies) return;
  const T = crushers(), V = crushVictims();
  for (const { so } of V) {
    if (so.dodgeT > 0) { so.dodgeT -= dt; if (so.dvx || so.dvy) { so.x += so.dvx * dt; so.y += so.dvy * dt; so.ang = Math.atan2(so.dvy, so.dvx); so.walk = (so.walk || 0) + CRUSH.sp * dt; } }
    // having dived clear he stays put until that tank has gone by, rather than walking back in front of it
    const h = so.holdE; if (h) { if (!h.alive || h.stopped || !G.enemies.includes(h) || dist(h.x, h.y, so.x, so.y) > (h.r || 13) + 90 || ((so.x - h.x) * Math.cos(h.ang) + (so.y - h.y) * Math.sin(h.ang)) < -(h.r || 13) - 8) so.holdE = null; else if (!(so.dodgeT > 0)) { so.dodgeT = .02; so.dvx = so.dvy = 0; } }
  }
  if (!T.length) return;
  for (const e of T) {
    const fx = Math.cos(e.ang || 0), fy = Math.sin(e.ang || 0), r = e.r || 13;
    for (const v of V) {
      const so = v.so; if (so.alive === false) continue;
      const rx = so.x - e.x, ry = so.y - e.y, al = rx * fx + ry * fy, lat = -rx * fy + ry * fx;
      if (al < -r * .6 || al > r + CRUSH.look || Math.abs(lat) > r * .8 + 5) continue;
      // under the hull: too late
      if (al < r * .7 && Math.abs(lat) < r * .6) { crushKill(v, e); continue; }
      // in the path: one roll per tank to see whether he reacts in time
      if (so.dodgeT > 0 || so.crushRoll === e.id) continue;
      so.crushRoll = e.id;
      const rank = so.tower && so.tower.rank ? so.tower.rank : 0, busy = so.target || (so.eng && so.st === 'work') ? CRUSH.busy : 0;
      if (Math.random() < CRUSH.dodge + rank * CRUSH.rank - busy) { const sg = Math.abs(lat) > 1 ? Math.sign(lat) : (Math.random() < .5 ? -1 : 1); so.dodgeT = CRUSH.t; so.holdE = e; so.dvx = -fy * sg * CRUSH.sp; so.dvy = fx * sg * CRUSH.sp; }
    }
  }
}
