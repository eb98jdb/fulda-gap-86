// ============================================================================
// SOVIET FIRE CONTROL AND TURRET AIM (build 118, James 7 Dec: "the fire from the Soviets should be targeted in
// the most effective way possible"). Every Soviet weapon that picks one of your positions asks sovPick: the
// position that threatens that kind of shooter most, already damaged ones it can finish, never more fire than a
// position needs (rounds already on the way count), and nothing wasted into smoke. Only what the shooter could
// see is weighed, with a little noise, so it plays like a good battery commander rather than a cheat.
// Civilians are never candidates: only positions are passed in.
// Turrets have one aim at a time (aimAt): a held target, a believable traverse speed, and they only fire once
// the gun is on it. Before this, three bits of code snapped the turret about and Shilkas shook (James, 6 Dec).
// ============================================================================
const SOV_W = {
  armour: { th: 3, trench: 1.1, arty: 1.3, aa: .8, ce: 1, dz: .9 },    // tank and IFV guns
  air: { aa: 2.6, th: 1, trench: 1.2, arty: 1, ce: 1, dz: 1 },          // Hind rockets
  atgm: { th: 3, aa: 1.5, arty: 1.6, ce: 1.2, dz: 1, trench: .5 },      // Shturm, Kobra, Spandrel: vehicles first
  arty: { arty: 3, th: 1.6, trench: 1.2, aa: 1, ce: 1.1, dz: 1.4 },     // the barrage and FROGs: counter-battery first
};
function sovThreat(t, cls) {
  let w = (SOV_W[cls] || SOV_W.armour)[t.type] ?? 1;
  if (cls === 'armour' && t.type === 'trench' && (t.branch === 'A' || t.branch === 'C')) w = 2.4;   // Dragon teams
  if (cls === 'armour' && t.type === 'aa' && t.branch === 'B') w = 1.3;       // Gepard AP rounds
  if (cls === 'air' && t.type === 'aa') w = t.branch === 'A' || t.branch === 'C' ? 3.4 : t.branch === 'B' ? 3.1 : 2.6;
  if (cls === 'air' && t.type === 'th' && t.branch === 'B') w = 2;            // the Bradley's 25mm
  return w * (.7 + .15 * (t.level || 1));
}
// fire already on its way to a position: shells in the air, missiles in flight, rounds in the last moments
function sovInc(t) { if (!t.inc || !t.inc.length) return 0; const now = G.t; t.inc = t.inc.filter(i => i.u > now); return t.inc.reduce((a, i) => a + i.d, 0); }
function sovMark(t, dmg, dur) { if (t && G.towers.includes(t)) (t.inc = t.inc || []).push({ d: +dmg || 0, u: G.t + (dur || 3) }); }   // only fire still in the air: shells, rockets, missiles
// o: { cls, x, y, r (range, for a mild preference for closer targets), dmg (what this shot does), noise }
function sovPick(cands, o) {
  let best = null, bs = -1e9;
  for (const t of cands) {
    if (!t || t.lifted || !G.towers.includes(t)) continue;
    if (o.cls === 'armour' && heavyHidden(t, o.x, o.y)) continue;   // a Striker behind cover: tanks cannot see it from any distance
    const hp = t.thp ?? 100, mx = t.tmax || hp || 1, inc = sovInc(t);
    let s = sovThreat(t, o.cls);
    s += (1 - hp / mx) * 1.6;                                // already damaged
    if (inc < hp && inc + (o.dmg || 0) >= hp) s += 1.8;      // this shot finishes it
    if (inc >= hp) s -= 4;                                   // already enough on the way: shoot something else
    if (smokeCovers(t)) s -= 3;                              // can't see it
    if (o.x !== undefined) s -= dist(t.x, t.y, o.x, o.y) / (o.r || 300) * .8;
    s += rand(0, o.noise ?? .6);
    if (s > bs) { bs = s; best = t; }
  }
  if (best && o.cls === 'atgm' && atgmCapped()) return null;
  if (best && o.cls === 'atgm') (G.atgmBusy = G.atgmBusy || []).push(G.t + 6);
  return best;
}
/* a mission may limit how many missile crews are guiding at once (atgmCap, build 123: Lübeck Bay lost a third of its
   positions to missiles arriving together). Aim is unchanged: the crews that do fire still pick the best target */
function atgmCapped() {
  const cap = typeof LV !== 'undefined' && LEVELS[LV] && LEVELS[LV].atgmCap; if (!cap) return false;
  G.atgmBusy = (G.atgmBusy || []).filter(u => u > G.t); return G.atgmBusy.length >= cap;
}
// ---- turret aim: one owner at a time; a higher priority aim keeps the gun until it lapses ----
const TRAV = { shilka: 3.2, t72: 1.4, t80: 1.5, t64: 1.4, boss: 1.3, bossCmd: 1.3, bossSpot: 1.3, pt76: 1.6, bmp: 2.2, btr70: 2.4, brdm: 2.6 };
function aimAt(e, x, y, hold, pri = 1) {
  if (e.aimU > G.t && (e.aimP || 0) > pri) return false;
  e.aimX = x; e.aimY = y; e.aimU = G.t + hold; e.aimP = pri; return true;
}
const onAim = (e, x, y, tol = .14) => Math.abs(angDiff(e.tang, Math.atan2(y - e.y, x - e.x))) <= tol;
function turretStep(e, dt, stopped) {
  if (e.aimU > G.t) e.tang = turnTo(e.tang, Math.atan2(e.aimY - e.y, e.aimX - e.x), (TRAV[e.type] || 2) * dt);
  else if (!stopped && G.t > (e.aimU || 0) + 1.5) e.tang = turnTo(e.tang, e.ang, 1.5 * dt);   // back to the front only after a pause
}
// ---- "taking fire": a pulsing red ring and warning sign over a position hit in the last few seconds (review I-02) ----
function drawUnderFire() {
  if (!G || SCREEN !== 'play') return; const now = G.t, p = .5 + .5 * Math.sin(performance.now() / 110);
  for (const t of G.towers) {
    if (t.lifted || now - (t.hitT ?? -99) > 3) continue;
    const x = sX(t.x), y = sY(t.y), r = 26 * ZOOM, a = 1 - (now - t.hitT) / 3;
    ctx.globalAlpha = a; ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 2 + p * 1.5; ctx.beginPath(); ctx.arc(x, y, r + p * 4, 0, TAU); ctx.stroke();
    const tx = x + r * .8 + 6, ty = y - r * .6; ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.moveTo(tx, ty - 9); ctx.lineTo(tx + 9, ty + 7); ctx.lineTo(tx - 9, ty + 7); ctx.closePath(); ctx.fill();   // beside the ring, clear of the name label
    ctx.fillStyle = '#1a0806'; ctx.fillRect(tx - 1, ty - 3, 2, 5); ctx.fillRect(tx - 1, ty + 3, 2, 2);
    ctx.globalAlpha = 1;
  }
}
HINT_TXT.underFire = ['Taking fire', 'A red ring and warning sign mean a position is being hit right now. Smoke spoils tank fire and missiles: positions at level 4 can pop smoke, and your observers lay smoke screens. Send the engineers there first with REPAIR.'];
