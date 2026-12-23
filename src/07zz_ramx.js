// ---------------------------------------------------------------------------
// THE UNIDENTIFIED SOVIET STEALTH FIGHTER (James, 23 Dec: "a secret Soviet fighter", from a picture he sent, and "Just refer
// to it as unidentified Soviet stealth fighter"). The game never gives it another name; ramx is only its name in the code.
// "Should be unstoppable but infrequent" (James): nothing can lock on to it or hurt it and its missiles are never decoyed, but it
// turns up in about one battle in three from mission 24, once. No early warning. It waits for one of our jets to be over the
// battlefield, comes in from the east, slows to turn onto it and fires a heat-seeker, up to two passes, then lights its
// afterburners and is gone. If nothing of ours is flying it fires once at our strongest Air Defence.
// The model is airRamX in 02zd_ramx.js.
// ---------------------------------------------------------------------------
const RAMX = {
  odds: .33, in: 620, fight: 330, out: 900, turn: 2.1, range: 330, near: 90, passes: 2, stay: 15,
  first: [35, 200], wait: 40, aa: 95, col: '#ff8a6a',
  prey: { e3: 3, ac130: 3, f15: 2, a10: 2, f111: 1.5, f104: 1, cf18: 0 },   // what it would rather have; nothing else is worth showing itself for
  say: {   /* recorded in voice/common14.js: change a line here and it needs recording again (tools/voice/extra_ramx.py) */
    awacs: ['Magic, my scope is clean, but somebody just reported a jet. There is nothing there!', 'Magic, we have no contact. Say again, nothing on radar at all.'],
    seen: ['What was that? Black jet, very fast, and nobody called it!', 'Unknown aircraft from the east! I have never seen one of those before!'],
    lock: ['It is right on top of us and I cannot get a lock! Nothing will track it!', 'Missile away, and there is still nothing on the scope! We cannot touch it!'],
    post: ['Missile! It came right down our radar beam!'],
    gone: ['It is gone. Whatever it was, nothing we have can stop it.', 'It has gone home. Washington says it was never here.'],
  },
};
Object.assign(SOVJET, { ramx: { name: 'Unidentified Soviet stealth fighter', unit: 'No name and no unit known', hp: 1, spd: RAMX.in, bounty: 0, attack: 'hunt' } });
AIR_ID.ramx = [SOVJET.ramx.name, SOVJET.ramx.unit];
PILOT.jets.f15 = 1;   // an Eagle it brings down has a pilot too
HINT_TXT.ramx = ['Unidentified Soviet stealth fighter', 'Something the radar cannot see. It hunts your aircraft, and your Air Defence when nothing of yours is flying. Nothing can lock on to it and nothing can stop it. It is rarely seen, and never stays long.'];
const ramxPrey = () => { let best = null, bs = 0; for (const a of G.air) { const w = RAMX.prey[a.k]; if (!w || a.enemy || a.down || a.lost || a.samHit || a.x === undefined || a.x < 60 || a.x > WW - 60 || a.y < 20 || a.y > WH - 20) continue; if (w > bs) { bs = w; best = a; } } return best; };
const ramxPost = () => G.towers.filter(t => t.type === 'aa' && !t.lifted).sort((a, b) => (b.spent || 0) - (a.spent || 0))[0] || null;
function updRamxCalls(dt) {
  if (!feat('ramx') || G.tut || (G.wave || 0) < 3 || !(G.spawning || G.enemies.length)) return;
  const R = G.ramx || (G.ramx = { cd: rand(...RAMX.first), n: 0, w: 0, on: Math.random() < RAMX.odds });   // decided once a battle
  if (!R.on || R.n || (R.cd -= dt) > 0 || !wx().para) return;
  const T = ramxPrey(); if (!T && (R.w += dt) < RAMX.wait) return;
  if (!T && !ramxPost()) return;
  R.n++; launchRamx(T || ramxPost());
}
function launchRamx(T) {
  const y = clamp(T.y + rand(-220, 220), 60, WH - 60);
  G.air.push({ k: 'ramx', spr: 'ramx', enemy: true, isPlane: true, x: WW + 220, y, ang: Math.atan2(T.y - y, T.x - WW - 220), ux: -1, uy: 0, p: 0, spd: RAMX.in, hp: 1, max: 1, alive: true, air: true, r: 24, z: 0, arm: 1, tgt: T, st: 'in', t: 0, shots: 0, cd: 0 });
  AU.jet(WW, T.x, 2);
  if (G.awacsT > 0) RADIO.say('MAGIC', pick(RAMX.say.awacs), { col: '#d0c0ff', pri: 3 });
  else RADIO.say('scout', pick(RAMX.say.seen), { col: RAMX.col, pri: 3 });
}
/* its field manual note comes once the player has had it on the screen, or it has fired (James, 23 Dec: only after it appears) */
const ramxSeen = a => a.shots > 0 || a.x < WW && sX(a.x) > 0 && sX(a.x) < LW && sY(a.y) > 0 && sY(a.y) < LH;
function ramxGone(a) { const T = a.tgt; return !T || T.down || T.lost || (T.k ? !G.air.includes(T) || T.x < -40 || T.x > WW + 40 : !G.towers.includes(T) || T.lifted); }
function updRamx(a, dt) {
  a.t += dt; a.cd -= dt;
  if (a.st === 'in' && (a.shots >= (a.tgt && !a.tgt.k ? 1 : RAMX.passes) || a.t > RAMX.stay)) ramxLeave(a);   /* one shot at a position, from as far off as it can, and away */
  if (a.st === 'in' && ramxGone(a) && !(a.tgt = ramxPrey() || (a.shots ? null : ramxPost()))) ramxLeave(a);
  const T = a.tgt, out = a.st === 'out', d = out ? 0 : dist(a.x, a.y, T.x, T.y), want = out ? 0 : Math.atan2(T.y - a.y, T.x - a.x);
  const off = out ? 0 : Math.abs(Math.atan2(Math.sin(want - a.ang), Math.cos(want - a.ang)));
  /* fast across open ground, slower to get its nose round; straight on past anything it is already on top of */
  const sp = out ? RAMX.out : d > 520 ? RAMX.in : RAMX.fight; a.spd += clamp(sp - a.spd, -520 * dt, 420 * dt);
  if (out || d > RAMX.near || a.cd <= 0 && off < 1) a.ang = turnTo(a.ang, want, RAMX.turn * dt);
  a.ux = Math.cos(a.ang); a.uy = Math.sin(a.ang); a.x += a.ux * a.spd * dt; a.y += a.uy * a.spd * dt;
  if (!out && a.cd <= 0 && d < RAMX.range && d > 50 && off < .3) ramxFire(a, T);
  if (!a.noted && ramxSeen(a)) { a.noted = true; HINTS.add('ramx', 1.5); }
  return !(out && a.x > WW + 260) && a.t < 40;
}
function ramxLeave(a) { a.st = 'out'; if (a.shots) RADIO.say('cmd', pick(RAMX.say.gone), { pri: 2, delay: 4 }); }
function ramxFire(a, T) {
  a.shots++; a.cd = 2.6;
  if (a.shots === 1) RADIO.say('SKYGUARD', pick(RAMX.say.lock), { col: '#90d0ff', pri: 2, delay: .8 });
  G.proj.push({ k: 'sam', x: a.x + a.ux * 20, y: a.y + a.uy * 20, z: 0, ang: a.ang, spd: 240, acc: 900, max: 700, tg: T, life: 3, ir: true, cmDone: true, from: 'ramx', post: !T.k }); AU.missile(a.x, 'aam');
  FX.blob(a.x, a.y, RAMP.smokeL, 1, 4, 1, { a: .7 });
}
/* its missile goes off on the target. A strike jet or the Spectre is hurt like any aircraft a SAM hits (updSamMissile has done that);
   the Sentry has its own rules; an Eagle goes down at once; and an Air Defence position is a target on the ground */
function ramxHit(T) {
  if (T.k === 'e3') return e3Hit(T);
  if (T.k === 'f15') { T.lost = true; T.spd = Math.min(T.spd, 420); FX.explode(T.x, T.y, 1, { air: true, z: 0, metal: true, noCrater: true }); planeBreakUp(T); pilotEject(T); G.jetsLost = (G.jetsLost || 0) + 1; floater(T.x, T.y - 30, 'AIRCRAFT LOST', '#ff6a4a', 2, 20); }
}
function updRamxShot(p, dt) {
  const T = p.tg; p.life -= dt; p.spd = Math.min(p.max, p.spd + p.acc * dt); p.ang = turnTo(p.ang, Math.atan2(T.y - p.y, T.x - p.x), 5 * dt); p.x += Math.cos(p.ang) * p.spd * dt; p.y += Math.sin(p.ang) * p.spd * dt;
  p.tt = (p.tt || 0) - dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeW, 1, rand(2, 4), rand(.9, 1.6), { a: .65 }); }
  if (!G.towers.includes(T) || p.life <= 0) { FX.explode(p.x, p.y, .4, { noShake: true }); return false; }
  if (dist(p.x, p.y, T.x, T.y) > 14) return true;
  ramxHitPost(T); return false;
}
function ramxHitPost(T) {
  FX.explode(T.x, T.y, 1.1); const prev = LASTBY; LASTBY = null; damageTower(T, RAMX.aa, 'missile'); LASTBY = prev;
  if (G.towers.includes(T)) { suppressTower(T, 4, RAMX.say.post[0]); }
}
