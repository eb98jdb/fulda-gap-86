// ============================================================================
// AH-64A APACHE: in 1986 the Apache was only just entering service, still Stateside. Now and then, when the
// infantry call for gunships, a flight of brand-new Apaches answers instead of the Cobras and the troops can
// hardly believe it. Hellfire missiles (8 each) for armour, 19-shot Hydra rocket pods (38 each, a.hyd: a.hy is the hover point) for
// bunched-up soft targets, and the M230 30 mm chain gun with high-explosive dual-purpose rounds.
// ============================================================================
const AH64 = { chance: .25, call: 'GUNFIGHTER 6', hf: 8, hy: 38, salvo: 6, hfRange: 440, hfDmg: 340, gunDmg: 20, gunSplash: 9, hyDmg: 40, hyR: 24, dur: 1.25, armour: .7 };
const AH64_WOW = ['Wow, those are Apaches! They must have rushed them over for the big one!', 'Is that an AH-64? I thought they were all still in Texas!', 'Look at the size of those things! When did we get Apaches?', 'Those are not Cobras... Apaches! They must have rushed them over for this.', 'Apaches! Hellfires and all. Never thought we would see them over here this soon!'];
// called when a Cobra flight has just been launched: maybe swap it for Apaches
function ah64Answer(q, n) {
  if (G.ah64Last || Math.random() >= AH64.chance) { G.ah64Last = false; return false; }
  G.ah64Last = true;   // never twice running
  const flight = G.air.slice(-n).filter(a => a.k === 'apache');
  for (const a of flight) Object.assign(a, { id: 'ah64', ah64: true, hf: AH64.hf, hyd: AH64.hy, hcd: rand(1.5, 3), dur: a.dur * AH64.dur, q });
  RADIO.say(AH64.call, pick([`Gunfighter flight, ${n} Apaches inbound to ${unitLabel(q)}. Hellfires, Hydras and thirty mike-mike. Point us at the armour.`, `Gunfighter inbound to ${unitLabel(q)}. We are brand new in theatre, but we brought plenty of Hellfires.`]), { col: '#b8e0ff', pri: 2 });
  kiowaWith(flight);   /* 07zzq_kiowa.js */
  G.stats && (G.stats.ah64 = (G.stats.ah64 || 0) + 1);
  return true;
}
function ah64Say(q, msg, delay = 0) { if (!q) return; if (q.type === 'para') paraSay(q, msg, { pri: 2, at: [q.rx, q.ry], delay }); else tsay(q, msg, { gap: 0, pri: 2, delay }); }
// weapons, run from updApache while the flight is on station; returns true when it has handled the weapons itself
function ah64Weapons(a, dt) {
  if (!a.ah64) return false;
  if (!a.wow && a.i === 0) { a.wow = true; ah64Say(a.q, pick(AH64_WOW), 1); }
  const own = a.hf > 0 ? firstOf(inRange(a.x, a.y, AH64.hfRange, e => !e.air && e.arm >= 2)) : null, tgtA = own || (a.hf > 0 ? kiowaMark(a) : null) /* a Kiowa's laser carries the Hellfire further */, tgt = tgtA || firstOf(inRange(a.x, a.y, 260, e => !e.air));
  if (tgt) a.ang = turnTo(a.ang, Math.atan2(tgt.y - a.y, tgt.x - a.x), 3 * dt);
  a.mcd -= dt; a.gcd -= dt; a.hcd -= dt;
  LASTBY = { strike: a };
  // Hellfire: laser-guided from the TADS, hits hard
  if (tgtA && a.mcd <= 0) { if (!own) kiowaShot(a); a.mcd = rand(1.3, 1.9); a.hf--; G.proj.push({ k: 'missile', x: a.x, y: a.y - 10, ang: a.ang + rand(-.15, .15), spd: 220, acc: 1000, max: 600, turn: 7, tg: tgtA, dmg: AH64.hfDmg, type: 'AT', life: 3.2, owner: { strike: a }, hf: true }); FX.blob(a.x, a.y - 10, RAMP.smokeL, 2, 5, 1, { a: .8 }); AU.missile(a.x, 'hellfire'); }
  // Hydra salvo into the thickest group of soft or light targets
  if (a.hyd > 0 && a.hcd <= 0) {
    let best = null, bn = 2;
    for (const e of G.enemies) { if (!e.alive || e.air || e.arm >= 3 || dist(e.x, e.y, a.x, a.y) > 330) continue; const n = G.enemies.filter(f => f.alive && !f.air && dist(f.x, f.y, e.x, e.y) < 46).length; if (n > bn) { bn = n; best = e; } }
    if (best) { a.hcd = rand(4, 6); const k = Math.min(AH64.salvo, a.hyd); a.hyd -= k; for (let i = 0; i < k; i++) G.proj.push({ k: 'hydra', x0: a.x, y0: a.y, z0: 30, x1: best.x + rand(-26, 26), y1: best.y + rand(-20, 20), t: -i * .06, T: .45, x: a.x, y: a.y, z: 30, tt: 0, owner: { strike: a } }); AU.missile(a.x, 'rockets'); }
    else a.hcd = .6;
  }
  // M230 chain gun: slower and heavier than the Cobra's 20 mm, small high-explosive bursts
  if (tgt && a.gcd <= 0 && (own || tgt !== tgtA)) { a.gcd = .22 + carry(a.gcd, dt); const ex = tgt.x + rand(-6, 6), ey = tgt.y + rand(-6, 6); /* the 30mm HEDP round has no tracer: a muzzle flash at the nose and the strike at the target, no line */ { const [gx, gy] = airGun(a); FX.light(gx, gy, 22, .07, 'hot', .8); } hurt(tgt, AH64.gunDmg, 'AP', 'gun'); splash(ex, ey, AH64.gunSplash, 6, 'HE'); FX.hit(ex, ey, tgt.arm || 1, false); FX.puffDust(ex, ey, 3, .5); AU.autocannon(a.x, true); }
  LASTBY = null;
  return true;
}
function updHydra(p, dt) {
  p.t += dt; if (p.t < 0) return true;
  const f = Math.min(1, p.t / p.T); p.x = lerp(p.x0, p.x1, f); p.y = lerp(p.y0, p.y1, f); p.z = p.z0 * (1 - f);
  p.tt -= dt; if (p.tt <= 0) { p.tt = .02; FX.blob(p.x, p.y, RAMP.smokeL, 1, rand(2, 4), rand(.6, 1), { z: p.z, a: .6 }); }
  if (f < 1) return true;
  FX.explode(p.x, p.y, .6); LASTBY = p.owner; if (p.crv) splash(p.x, p.y, HORNET.rR, HORNET.rDmg, 'AT'); else splash(p.x, p.y, AH64.hyR, AH64.hyDmg, 'HE'); LASTBY = null;
  return false;
}
// a Hellfire kill gets a cheer, at most once a minute from the same position
function ah64Cheer(a) { if (a && a.ah64 && a.q && !(G.t - (a.q.ahCheer ?? -99) < 60)) { a.q.ahCheer = G.t; ah64Say(a.q, pick(['Did you see that? The Hellfire went straight through the turret!', 'Scratch one T-72! Those Hellfires are something else.', 'Hellfire! That tank just stopped existing!'])); } }
