// ---------------------------------------------------------------------------
// OBSERVATION POST ALPHA: mission 1 is fought from it
// ---------------------------------------------------------------------------
// 1 October 1986, first light. OP Alpha, the 11th ACR's tower on the hill above Rasdorf,
// looks straight down the Fulda Gap into East Germany. It is the cavalry's eyes: while it
// stands the fog is pushed back a long way, its own battery fires on whatever it sees, and
// it runs an artillery forward observer and a forward air controller (who brings in the air
// strikes) out in camouflaged hides. The tower cannot be repaired. Soviet guns and vehicles
// wear it down; if it falls the battery loses its eyes, the fog closes in and the line loses
// five lives. The observers can be found and killed; a replacement parachutes in after a
// delay, twice each. The player has only mission 1's riflemen and guns to protect all this.
const OPA = { hp: 6000, vis: 430, fire: 250, bat: [10, 13], shells: 4, dmg: 120, splash: 46, repl: 45, maxRepl: 2, sovArty: [30, 42], lives: 5 };
function opaSite() {
  const P = PATHS[0];
  for (const f of [.2, .24, .16, .28, .32]) for (const sd of [-1, 1]) for (const off of [110, 140, 90]) {
    const q = pathAt(P, P.len * f), x = q.x + q.nx * sd * off, y = q.y + q.ny * sd * off;
    if (x < 70 || y < 90 || x > WW - (MAP.igb ? 215 : 70) || y > WH - 70 || wetD(x, y) < 30 || inPosition(x, y, 26) || nearestRoad(x, y).d < 60 || nearestRoad(x, y - 70).d < 45 || nearestRoad(x, y - 120).d < 40) continue;   // the cab stands 60 m up: keep it off the road too
    return { x, y };
  }
  const q = pathAt(P, P.len * .22); return { x: q.x + q.nx * 120, y: q.y + q.ny * 120 };
}
function opaInit() {
  const s = opaSite();
  G.opa = { x: s.x, y: s.y, hp: OPA.hp, max: OPA.hp, alive: true, dead: false, batT: 6, sovT: rand(...OPA.sovArty) + 20, repl: [], used: { fo: 0, fac: 0 }, hitT: -99, warn: 0, call: 'ALPHA' };
  opaObserver('fo'); opaObserver('fac');
  setTimeoutG(2, () => RADIO.say('ALPHA', 'Blackhorse Six, Alpha. Tower is manned, both teams moving to their hides. We have eyes on the whole valley.', { col: '#c8e0ff', pri: 2 }));
}
function opaObserver(kind, drop) {
  const O = G.opa, D = OPS[kind]; G.opN = G.opN || {}; G.opN[kind] = (G.opN[kind] || 0) + 1;
  const x = drop ? drop.x : O.x + rand(-10, 10), y = drop ? drop.y : O.y + 14;
  const o = { kind, home: { x: O.x, y: O.y }, x, y, ang: 0, walk: 0, hp: D.hp, max: D.hp, st: 'out', alive: true, cd: 6, num: G.opN[kind], heat: 0, name: pick(NATO_NAMES), law: 0, m203: 0, partisans: [], opa: true };
  o.call = `${D.call} ${o.num}`; o.site = opSite(o);
  if (drop) { o.para = { z: 120, sway: rand(0, 6) }; o.z = 120; }
  (G.ops = G.ops || []).push(o); return o;
}
// a replacement under canopy: drifts down beside the tower, lands, then walks to a hide
function opaDrop(o, dt) {
  const P = o.para; P.sway += dt * 2.2; o.z = P.z = Math.max(0, P.z - 26 * dt); o.x += Math.sin(P.sway) * 8 * dt;
  if (P.z <= 0) { o.para = null; o.z = 0; FX.puffDust(o.x, o.y, 4, .6); RADIO.say(o.call, pick(['On the ground. Moving to a hide.', 'Down safe. Heading out to find a spot.']), { col: OPS[o.kind].col, pri: 1 }); }
}
function opaLost(o) {
  const O = G.opa; if (!O || !o.opa) return;
  if (O.used[o.kind] >= OPA.maxRepl) { setTimeoutG(1.5, () => RADIO.say('ALPHA', `That was our last ${OPS[o.kind].short}. No more replacements.`, { col: '#c8e0ff', pri: 1 })); return; }
  O.used[o.kind]++; O.repl.push({ kind: o.kind, t: G.t + OPA.repl });
  setTimeoutG(1.5, () => RADIO.say('ALPHA', `Lost ${o.call}. Replacement ${OPS[o.kind].short} on the next lift, about ${OPA.repl} seconds.`, { col: '#c8e0ff', pri: 1 }));
}
function opaReplace(kind) {
  const O = G.opa, a = Math.random() < .5 ? 0 : Math.PI, ux = Math.cos(a), uy = Math.sin(a) * .3, tx = clamp(O.x + rand(-50, 50), 60, WW - 60), ty = clamp(O.y + rand(30, 60), 60, WH - 60);
  G.air.push({ k: 'c130', tx, ty, ux, uy, p: -1100, spd: 330, dropped: 0, dropT: 0, sq: { n: 0, soldiers: [], st: {} }, ofs: [] });
  AU.jet && AU.jet(tx - ux * 900, tx + ux * 900, 3.6);
  setTimeoutG(3.3, () => { if (!G.opa) return; const o = opaObserver(kind, { x: tx, y: ty }); floater(tx, ty - 60, `REPLACEMENT ${OPS[kind].short}`, '#c8e0ff', 2.5, 20); RADIO.say('ALPHA', `Replacement ${OPS[kind].short} under canopy over the tower. That is ${o.call}.`, { col: '#c8e0ff', pri: 2 }); });
}
// one frame of the operation
function updOpa(dt) {
  const O = G.opa; if (!O) return;
  for (const r of O.repl.slice()) if (G.t >= r.t) { O.repl.splice(O.repl.indexOf(r), 1); opaReplace(r.kind); }
  if (O.dead) return;
  // its own battery: fire missions on the densest knot of enemy the tower can see
  if (G.spawning || G.enemies.some(e => e.alive)) O.batT -= dt;
  if (O.batT <= 0) {
    let best = null, bn = 0;
    for (const e of G.enemies) { if (!e.alive || e.air || dist(e.x, e.y, O.x, O.y) > OPA.vis) continue; let n = 0; for (const f of G.enemies) if (f.alive && !f.air && dist(f.x, f.y, e.x, e.y) < 55) n += f.arm >= 2 ? 2 : 1; if (n > bn) { bn = n; best = e; } }
    if (best && bn >= 3) {
      O.batT = rand(...OPA.bat); const q = pathAt(best.P, Math.min(best.P.len, best.d + 25));
      RADIO.say('ALPHA', pick([`Fire mission, column in the open ${placeName(q.x, q.y)}. Four rounds, fire for effect.`, `Battery, adjust fire ${placeName(q.x, q.y)}. Fire for effect.`, `Troops and vehicles ${placeName(q.x, q.y)}. Fire for effect, over.`]), { col: '#c8e0ff', key: 'opafm', gap: 20, pri: 0 });
      for (let i = 0; i < OPA.shells; i++) setTimeoutG(1.2 + i * .3, () => G.proj.push({ k: 'shell', x0: -60, y0: q.y + rand(-200, 200), x1: q.x + rand(-36, 36), y1: q.y + rand(-26, 26), t: 0, T: 1.6, H: 260, p: 1, dmg: OPA.dmg, splash: OPA.splash, owner: { strike: { k: 'opa', noBonus: true } } }));
      O.fmT = G.t; O.fmAt = [q.x, q.y];
    } else O.batT = 2;
  }
  // Soviet direct fire: anything with a gun that can see the tower shoots at it
  for (const e of G.enemies) {
    if (!e.alive || e.air || e.para || e.def.r <= 6 || dist(e.x, e.y, O.x, O.y) > OPA.fire) continue;
    e.opaCd = (e.opaCd ?? rand(1, 4)) - dt; if (e.opaCd > 0) continue;
    const big = e.arm >= 3 || e.def.boss; e.opaCd = big ? rand(4, 6) : rand(2.5, 4);
    const dmg = big ? 70 : e.type === 'shilka' ? 30 : e.arm >= 2 ? 26 : 12;
    e.tang = Math.atan2(O.y - e.y, O.x - e.x); FX.tracer(e.x, e.y, O.x + rand(-8, 8), O.y - 20 + rand(-14, 10), big ? '#ffe8b0' : '#ffb060');
    if (big) { FX.muzzle(e.x + Math.cos(e.tang) * (e.r + 8), e.y + Math.sin(e.tang) * (e.r + 8), e.tang, 1.4); FX.explode(O.x + rand(-8, 8), O.y - rand(10, 34), .5, { silent: true, noShake: true, noCrater: true }); }
    opaHit(dmg, big ? 'gun' : 'mg');
  }
  // Soviet artillery comes for it from the second wave
  if (G.wave >= 2 && (G.spawning || G.enemies.some(e => e.alive))) O.sovT -= dt;
  if (O.sovT <= 0) {
    O.sovT = rand(...OPA.sovArty) * (typeof sovBlind === 'function' && sovBlind() ? 1.4 : 1);
    const bar = { t: null, hit: false };
    for (let i = 0; i < 5; i++) { const x1 = O.x + rand(-44, 44), y1 = O.y + rand(-34, 34); G.proj.push({ k: 'sshell', x0: WW + 60, y0: clamp(y1 + rand(-160, 160), 0, WH), x1, y1, t: -i * .3 - .6, T: 1.8, H: 120, x: WW + 60, y: y1, z: 0, barrage: bar }); }
    RADIO.say('ALPHA', pick(['Incoming! Artillery on the tower!', 'Shells walking onto Alpha! Heads down!']), { col: '#c8e0ff', key: 'opain', gap: 12, pri: 1 });
    // counter-battery: the tower sees the flashes, and an observer out in front sees them better
    const fo = (G.ops || []).find(o => o.alive && o.opa && o.kind === 'fo' && o.st === 'op');
    if (Math.random() < (fo ? .7 : .45)) { O.sovT += 25; setTimeoutG(4, () => { if (G.opa && !G.opa.dead) RADIO.say(fo && fo.alive ? fo.call : 'ALPHA', pick(['Counter-battery: we have the flashes. Their guns are moving, that buys us time.', 'Flash-spotted their battery. Counter-battery fire is on its way.']), { col: fo ? OPS.fo.col : '#c8e0ff', key: 'opacb', gap: 20, pri: 1 }); }); }
  }
}
function opaHit(dmg, why) {
  const O = G.opa; if (!O || O.dead) return;
  O.hp -= dmg; O.hitT = G.t;
  const f = O.hp / O.max;
  if (f < .5 && O.warn < 1) { O.warn = 1; RADIO.say('ALPHA', 'Blackhorse, Alpha. Tower is badly hit, half the cabin is gone. We are still observing.', { col: '#c8e0ff', pri: 2 }); }
  if (f < .2 && O.warn < 2) { O.warn = 2; RADIO.say('ALPHA', 'We cannot take much more of this. Get something onto those guns!', { col: '#ff8a6a', pri: 3 }); AU.alarm && AU.alarm(); }
  if (O.hp <= 0) opaFall();
}
// blast damage from Soviet shells, rockets and bombs (called from hurtFriendly)
function opaBlast(x, y, r, dmg) { const O = G && G.opa; if (!O || O.dead) return; const d = dist(x, y, O.x, O.y); if (d < r + 26) opaHit(dmg * 1.6 * (1 - .5 * d / (r + 26)), 'blast'); }
function opaFall() {
  const O = G.opa; O.dead = true; O.alive = false; O.hp = 0;
  for (let i = 0; i < 8; i++) setTimeoutG(i * .18, () => FX.explode(O.x + rand(-20, 20), O.y - rand(0, 40), rand(.8, 1.5)));
  G.shake = Math.min(16, G.shake + 10); FX.crater(O.x, O.y, 16);
  G.lives = Math.max(0, G.lives - OPA.lives); floater(O.x, O.y - 70, 'OP ALPHA HAS FALLEN', '#ff6a4a', 4, 28); floater(70, 175, '-' + OPA.lives, '#ff4a3a', 1.5, 30);
  RADIO.say('cmd', 'We have lost Alpha. The tower is down. The battery is firing blind from here on.', { col: '#ff6a4a', pri: 3 });
}
// how far the tower sees: the fog pushes back a long way while it stands
function opaVision(mark) { const O = G && G.opa; if (O && !O.dead) mark(O.x, O.y, OPA.vis); }
function opaStars(s) { const O = G.opa; if (!O) return s; return Math.min(s, O.dead ? 1 : O.hp < O.max * .4 ? 2 : 3); }
HINT_TXT.opa = ['Observation Post Alpha', 'The tower sees most of the valley and calls its own battery onto anything that bunches up. It cannot be repaired. Keep tanks and Hinds off it: if it falls you lose five lives and its eyes. Its forward observer and air controller hide out in the open; a replacement parachutes in if one is killed, twice each.'];

// ------------------------------- drawing -------------------------------------
// OP Alpha's tower, after the US watchtower at Point Alpha: a tall square shaft of grey-green
// steel, an enclosed cabin with windows all round, antennas and a flag, a sandbagged compound at the foot
function drawOpaTower(c) {
  const O = G.opa; if (!O) return; const x = Math.round(O.x / 2), y = Math.round(O.y / 2), W = MAP.theme === 'winter';
  if (HDS && HDA.units && HDA.units.img.opa_tower && !W) { drawOpaTowerHD(c, O, x, y); return; }
  // compound: sandbag ring, a hut, the fence
  c.fillStyle = W ? 'rgba(200,205,200,.7)' : 'rgba(120,110,80,.7)'; c.beginPath(); c.ellipse(x, y + 2, 17, 11, 0, 0, TAU); c.fill();
  for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, sx = Math.round(x + Math.cos(a) * 16), sy = Math.round(y + 2 + Math.sin(a) * 10); c.fillStyle = k % 2 ? '#b8a878' : '#a08e60'; c.fillRect(sx - 1, sy - 1, 3, 2); }
  c.fillStyle = '#5a6248'; c.fillRect(x + 6, y + 2, 8, 5); c.fillStyle = '#3e4632'; c.fillRect(x + 6, y + 2, 8, 1); c.fillStyle = '#2a2e22'; c.fillRect(x + 8, y + 5, 2, 2);
  if (O.dead) {   // a burnt stump and wreckage
    c.fillStyle = '#2a2622'; c.fillRect(x - 3, y - 10, 7, 12); c.fillStyle = '#4a443c'; c.fillRect(x - 3, y - 10, 2, 12);
    for (const [dx, dy] of [[-9, -2], [6, -4], [-5, 4], [9, 3]]) { c.fillStyle = '#3a342c'; c.fillRect(x + dx, y + dy, 4, 2); }
    if (Math.random() < .3) FX.blob(O.x + rand(-6, 6), O.y - 16, RAMP.smoke, 1, rand(4, 7), rand(1.4, 2.2), { a: .6 });
    return;
  }
  const H = 44, f = O.hp / O.max;
  // long shadow toward the bottom right
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(x - 3, y + 1); c.lineTo(x + 3, y + 1); c.lineTo(x + 3 + H * .55, y + 1 + H * .28); c.lineTo(x - 5 + H * .55, y + 1 + H * .28); c.fill();
  // the shaft: steel lattice, cross braces
  const st = '#6a7262', dk = '#3e4438', lt = '#8e9682';
  c.fillStyle = st; c.fillRect(x - 3, y - H, 7, H); c.fillStyle = lt; c.fillRect(x - 3, y - H, 1, H); c.fillStyle = dk; c.fillRect(x + 3, y - H, 1, H);
  c.fillStyle = dk; for (let k = 0; k < H - 6; k += 6) { pline(c, x - 2, y - k, x + 2, y - k - 5, dk); pline(c, x + 2, y - k, x - 2, y - k - 5, dk); }
  c.fillStyle = '#c8c0a8'; for (let k = 4; k < H - 6; k += 3) c.fillRect(x + 5, y - k, 2, 1);   // the ladder up the side
  // the cabin: wider than the shaft, windows all round
  const cy = y - H - 9; c.fillStyle = dk; c.fillRect(x - 9, cy - 1, 19, 12); c.fillStyle = st; c.fillRect(x - 8, cy, 17, 10);
  c.fillStyle = '#1a2228'; c.fillRect(x - 7, cy + 2, 15, 4); c.fillStyle = '#6a8aa0'; for (let k = -7; k < 8; k += 4) c.fillRect(x + k, cy + 2, 1, 1);   // glass with a glint
  if (f < .5) { c.fillStyle = '#1a1612'; c.fillRect(x - 6, cy + 1, 5, 6); c.fillStyle = '#e8702a'; if (Math.random() < .5) c.fillRect(x - 4, cy + 4, 1, 1); }
  c.fillStyle = '#4a5040'; c.fillRect(x - 10, cy - 3, 21, 3); c.fillStyle = lt; c.fillRect(x - 10, cy - 3, 21, 1);   // roof
  pline(c, x - 6, cy - 3, x - 6, cy - 13, '#c8c8b8'); pline(c, x + 7, cy - 3, x + 7, cy - 9, '#c8c8b8');   // whip antennas
  const sw = Math.round(Math.sin(G.t * 2) * 1); c.fillStyle = '#c8281e'; c.fillRect(x + 8, cy - 9 + sw, 4, 1); c.fillStyle = '#f0e6c8'; c.fillRect(x + 8, cy - 8 + sw, 4, 1); c.fillStyle = '#2a3a8a'; c.fillRect(x + 8, cy - 9 + sw, 2, 2);
  if (f < .35 && Math.random() < .25) FX.blob(O.x + rand(-8, 8), O.y - (H + 6) * 2, RAMP.smoke, 1, rand(3, 6), rand(1.2, 2), { a: .55 });
}
/* HD: Blender compound and tower (tools/blender/towers.py), with the flag, fire and smoke still drawn over it */
function drawOpaTowerHD(c, O, x, y) {
  const U = HDA.units, im = (k, ox, oy, top) => { const i = U.img[k], w = i.width / U.hk, h = i.height / U.hk; c.imageSmoothingEnabled = true; c.drawImage(i, ox - w / 2, top ? oy - h / 2 : oy - h, w, h); c.imageSmoothingEnabled = false; };
  im('opa_base', x, y + 2, true);
  if (O.dead) { im('opa_stump', x, y + 1); if (Math.random() < .3) FX.blob(O.x + rand(-6, 6), O.y - 16, RAMP.smoke, 1, rand(4, 7), rand(1.4, 2.2), { a: .6 }); return; }
  const H = 44, f = O.hp / O.max;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(x - 3, y + 1); c.lineTo(x + 3, y + 1); c.lineTo(x + 3 + H * .55, y + 1 + H * .28); c.lineTo(x - 5 + H * .55, y + 1 + H * .28); c.fill();
  im('opa_tower', x, y + 1);
  const cy = y - H - 9;
  if (f < .5) { c.fillStyle = 'rgba(26,22,18,.85)'; c.beginPath(); c.ellipse(x - 3.5, cy + 4, 3, 3.5, 0, 0, TAU); c.fill(); if (Math.random() < .5) { c.fillStyle = '#e8702a'; c.beginPath(); c.arc(x - 3.5, cy + 4.5, .8, 0, TAU); c.fill(); } }
  const sw = Math.sin(G.t * 2);   /* the flag on the aerial, waving */
  c.save(); c.translate(x + 7, cy - 10); for (let i = 0; i < 4; i++) { const o = Math.sin(G.t * 7 - i * .9) * .6 * (i / 4) + sw * .5; c.fillStyle = i < 2 ? '#2a3a8a' : '#c8281e'; c.fillRect(i, o, 1.05, 1); c.fillStyle = i < 2 ? '#2a3a8a' : '#f0e6c8'; c.fillRect(i, o + 1, 1.05, 1); } c.restore();
  if (f < .35 && Math.random() < .25) FX.blob(O.x + rand(-8, 8), O.y - (H + 6) * 2, RAMP.smoke, 1, rand(3, 6), rand(1.2, 2), { a: .55 });
}
// world-space overlay: the tower's view, its health bar, a pulse while it calls fire
function drawOpaOverlay() {
  const O = G && G.opa; if (!O) return; const z = 1 / ZOOM;
  if (!O.dead) {
    ctx.save(); ctx.setLineDash([3 * z, 10 * z]); ctx.strokeStyle = 'rgba(170,210,255,.22)'; ctx.lineWidth = 1.5 * z; ctx.beginPath(); ctx.arc(O.x, O.y, OPA.vis, 0, TAU); ctx.stroke(); ctx.restore();
    const w = 64 * z, h = 6 * z, bx = O.x - w / 2, by = O.y - 128 - 14 * z, f = clamp(O.hp / O.max, 0, 1);
    ctx.fillStyle = 'rgba(10,12,8,.8)'; ctx.fillRect(bx - z, by - z, w + 2 * z, h + 2 * z); ctx.fillStyle = f > .5 ? '#a8e070' : f > .25 ? '#ffd84a' : '#ff6a4a'; ctx.fillRect(bx, by, w * f, h);
    T('OP ALPHA', O.x, by - 10 * z, 14 * z, G.t - O.hitT < .4 ? '#ff8a6a' : '#c8e0ff', 'center', FH, 1);
    if (O.fmT && G.t - O.fmT < 4 && O.fmAt) { ctx.save(); ctx.globalAlpha = clamp(4 - (G.t - O.fmT), 0, 1) * .8; ctx.strokeStyle = '#c8e0ff'; ctx.setLineDash([5 * z, 4 * z]); ctx.lineWidth = 1.5 * z; ctx.beginPath(); ctx.moveTo(O.x, O.y - 100); ctx.lineTo(O.fmAt[0], O.fmAt[1]); ctx.stroke(); ctx.restore(); }
  }
  for (const o of G.ops || []) if (o.alive && o.para) {   // replacements under canopy
    const x = o.x, y = o.y - o.z; ctx.fillStyle = '#d8d0b0'; ctx.beginPath(); ctx.arc(x, y - 16, 11, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#a89c78'; ctx.fillRect(x - 11, y - 16, 22, 2);
    ctx.strokeStyle = 'rgba(220,210,180,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 10, y - 15); ctx.lineTo(x, y - 2); ctx.lineTo(x + 10, y - 15); ctx.stroke(); ctx.fillStyle = '#4a5a2a'; ctx.fillRect(x - 2, y - 3, 4, 6);
  }
}
// a row for the status terminal (top left): Observation Post Alpha
function crtRowOpa() {
  const O = G && G.opa; if (!O || SCREEN !== 'play') return null;
  const L = (G.ops || []).filter(o => o.alive && o.opa), left = k => OPA.maxRepl - G.opa.used[k], f = clamp(O.hp / O.max, 0, 1);
  return { id: 'opahud', label: 'OP ALPHA', text: O.dead ? 'DESTROYED' : null, bad: O.dead, bar: O.dead ? null : f, fn: () => { if (!O.dead) camCentre(O.x, O.y); },
    info: { title: 'Observation Post Alpha', sub: O.dead ? 'Destroyed' : `Condition ${Math.ceil(O.hp)} / ${O.max} · cannot be repaired`, lines: [O.dead ? 'The battery is firing blind' : 'Sees 430 m around and calls its battery onto bunched enemy', `Observers out: ${L.map(o => o.call).join(', ') || 'none'}`, `Replacements left: FO ${left('fo')}, FAC ${left('fac')}`] } };
}
// a specialist's hide: dug in low under a scrim net, a few cut branches over it, a dark slit
// facing east toward the enemy and a radio whip. Easy to see once you know where to look.
function drawHide(c, o) {
  const x = Math.round(o.site.x / 2), y = Math.round(o.site.y / 2), W = MAP.theme === 'winter', dry = MAP.theme === 'autumn';
  const net = W ? ['#d8dcd8', '#b8bcb4', '#c8ccc4'] : dry ? ['#6a5a32', '#4e5a2c', '#7a6a3a'] : ['#3e4a28', '#55622f', '#2e3820'], hi = W ? '#f4f8f4' : dry ? '#a08a4a' : '#7a8a40';
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 1, y + 2, 10, 4.5, 0, 0, TAU); c.fill();   // it sits proud of the ground, just
  c.fillStyle = W ? '#9ca098' : '#3a3020'; c.beginPath(); c.ellipse(x, y + 1, 10, 5, 0, 0, TAU); c.fill();   // the rim of the scrape
  let s = (o.num * 7919 + (o.kind === 'fac' ? 31 : 0)) | 0; const r = () => ((s = (s * 16807) % 2147483647) & 1023) / 1023;
  for (let j = -4; j <= 3; j++) for (let i = -9; i <= 9; i += 2) { if ((i / 9.5) ** 2 + (j / 4.5) ** 2 > 1) continue; c.fillStyle = net[(i + j * 3 + 30 + (r() * 3 | 0)) % 3]; c.fillRect(x + i, y + j, 2, 1); }   // the scrim net, stretched low
  for (let k = 0; k < 9; k++) { const a = r() * TAU, d = Math.sqrt(r()) * .85; c.fillStyle = hi; c.fillRect(Math.round(x + Math.cos(a) * d * 9), Math.round(y + Math.sin(a) * d * 4), 1, 1); }   // garnish catching the light
  c.fillStyle = W ? '#6a6e68' : '#101408'; c.fillRect(x + 5, y, 4, 1);   // observation slit facing the enemy
  for (const [dx, dy] of [[-8, -2], [7, 2], [-3, 3]]) { c.fillStyle = W ? '#8a8e80' : '#2e3a1c'; c.fillRect(x + dx, y + dy, 1, 2); c.fillStyle = W ? '#c8ccc4' : '#4e6a2c'; c.fillRect(x + dx - 1, y + dy - 1, 3, 1); }   // cut branches
  pline(c, x - 5, y - 2, x - 6, y - 9, W ? '#6a6a60' : '#2a2a22'); c.fillStyle = W ? '#6a6a60' : '#2a2a22'; c.fillRect(x - 6, y - 9, 1, 1);   // radio whip
}
