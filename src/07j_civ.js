// ---------------------------------------------------------------------------
// CIVILIANS: in the first days of the war, families are still getting out along the roads west.
// Build 120 (James, 6 Dec): they are drawn at the size of soldiers and light vehicles, NEITHER SIDE EVER TARGETS
// THEM (they are in no target list), but they can be caught as collateral: shell and bomb blasts, rocket salvoes,
// mines and tanks rolling over them. A hit car or tractor stops and burns, its people get out and run west, away
// from the road; people near an explosion scatter. Every civilian killed costs the player a life, whoever did it.
// ---------------------------------------------------------------------------
/* civilians never run through or under a position (James, 18 Dec): someone heading into one turns along its edge,
   the way they were already leaning, and anyone who ends up inside is put back on its rim */
function civAvoid(p, dt) {
  for (const s of SLOTS) {
    const sx = s.x ?? s[0], sy = s.y ?? s[1]; if (Math.abs(p.x - sx) > 90 || Math.abs(p.y - sy) > 80) continue;
    const ax = p.x + p.vx * .7, ay = p.y + p.vy * .7; if (!inPosition(ax, ay, 8, [s])) continue;   // where they will be in a moment
    const ox = (p.x - sx) / (POS_RX + 8), oy = (p.y - sy) / (POS_RY + 8), ol = Math.hypot(ox, oy) || 1, tx = -oy / ol, ty = ox / ol, sp = Math.hypot(p.vx, p.vy) || 40;
    const sd = (p.vx * tx + p.vy * ty) >= 0 ? 1 : -1; p.vx = lerp(p.vx, tx * sd * sp + ox / ol * sp * .3, Math.min(1, dt * 8)); p.vy = lerp(p.vy, ty * sd * sp + oy / ol * sp * .3, Math.min(1, dt * 8));
  }
}
function civOut(p) {
  for (const s of SLOTS) {
    const sx = s.x ?? s[0], sy = s.y ?? s[1], ex = (p.x - sx) / (POS_RX + 2), ey = (p.y - sy) / (POS_RY + 2), e = Math.hypot(ex, ey);
    if (e >= 1) continue; const k = 1 / (e || .01); p.x = sx + (p.x - sx) * k + (e ? 0 : POS_RX + 2); p.y = sy + (p.y - sy) * k;
  }
}
const CIV = {
  L: [], R: [], D: [], P: [], V: [], t: 0, Pof: null,
  /* the abandoned cars on the verges (TERRAIN.parked), picked up whenever a new map is made */
  parked() { if (typeof TERRAIN !== 'undefined' && TERRAIN.parked && this.Pof !== TERRAIN.parked) { this.Pof = TERRAIN.parked; this.P = TERRAIN.parked.map(p => ({ k: 'car', x: p.x, y: p.y, ang: p.ang, pal: p.pal, st: 'park', empty: true })); } return this.P; },
  active() { return G && !ENDLESS && LV <= 3 && G.wave <= 1 && !G.tut; },
  people: k => k === 'car' ? randi(1, 4) : k === 'tractor' ? randi(1, 2) : 0,
  update(dt) {
    if (!G) return;
    this.t -= dt; this.parked();
    if (this.active() && this.t <= 0 && this.L.length + this.R.length < 18 && !(G.wave === 1 && G.waveClock > 12)) {
      this.t = rand(2.5, 5.5);
      if (!G.civSaid) { G.civSaid = true; RADIO.say('cmd', pick(['Civilian traffic still on the roads west. Let them through.', 'Refugees on the road. Families heading for Frankfurt. Hold fire until they are clear.']), { pri: 0 }); HINTS.add('civilians', 2); }
      const P = PATHS[randi(0, BASE_PATHS - 1)], r = Math.random(), X = G.igb && G.igb.cross.find(c => PATHS[c.pi] === P), d0 = X ? X.s + 70 : 0;   // West Germans: they join the road west of the border, not from beyond it
      if (r < .45) { const n = randi(2, 5), sd = Math.random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) this.L.push({ k: 'walk', P, d: d0 - i * 14 - rand(0, 5), lane: sd * rand(14, 19), spd: rand(15, 21), ph: rand(0, TAU), pal: randi(0, 3) }); }
      else if (r < .85) this.L.push({ k: 'car', P, d: d0, lane: -7, spd: rand(60, 80), pal: randi(0, 5), st: 'drive' });
      else this.L.push({ k: 'tractor', P, d: d0, lane: -8, spd: rand(26, 32), pal: randi(0, 1), st: 'drive' });
    }
    const hurry = G.wave >= 1 ? 1.7 : 1;
    for (const c of this.L) {
      if (c.st === 'wreck') { c.burn -= dt; if (c.burn > 0 && Math.random() < dt * 6) FX.blob(c.x + rand(-6, 6), c.y + rand(-4, 4), RAMP.smoke, 1, rand(3, 6), rand(1.4, 2.2), { vz: rand(14, 22), a: .7 }); continue; }
      let v = c.spd * hurry;
      if (c.k === 'car' || c.k === 'tractor') {   // don't drive through the people or the wreck in front
        for (const o of this.L) if (o !== c && o.P === c.P && o.d > c.d && o.d - c.d < 34 && Math.sign(o.lane) === Math.sign(c.lane)) { c.d = Math.min(c.d, o.d - 26); if (o.st === 'wreck') { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 3) this.abandon(c); } v = 0; break; }
      }
      if (c.st === 'gone') continue;
      c.d += v * dt; c.ph = (c.ph || 0) + dt * 9;
      const q = pathAt(c.P, Math.max(0, c.d)); let ln = c.lane;
      if (c.k === 'walk') while (Math.abs(ln) > 8 && inPosition(q.x + q.nx * ln, q.y + q.ny * ln, 3)) ln -= Math.sign(ln) * 2;   // keep to the road edge past a position, never through it
      ln = riverLane(q, ln);   /* walkers keep to the bridge deck (07zx_rivers.js) */
      c.x = q.x + q.nx * ln; c.y = q.y + q.ny * ln; c.ang = q.ang; c.nx = q.nx; c.ny = q.ny;
      if (c.k === 'car' && Math.random() < dt * 3) FX.blob(c.x - Math.cos(c.ang) * 14, c.y - Math.sin(c.ang) * 14, RAMP.dust, 1, 2, .6, { a: .4 });
    }
    this.L = this.L.filter(c => c.st !== 'gone' && (c.st === 'wreck' ? c.burn > -40 : c.d < c.P.len - 20));
    // people on foot who have left the road: west and away from it
    for (const p of this.R) { p.t += dt; p.ph += dt * 12; if (p.t > 2) { p.vx = lerp(p.vx, -36, dt * .5); p.vy *= 1 - dt * .4; } civAvoid(p, dt); p.x += p.vx * dt; p.y += p.vy * dt; civOut(p); p.ang = Math.atan2(p.vy, p.vx); }
    this.R = this.R.filter(p => p.x > -10 && p.y > -10 && p.y < WH + 10 && p.t < 60);
    for (const p of this.V) { p.t += dt; p.ph += dt * 13; civAvoid(p, dt); p.x += p.vx * dt; p.y += p.vy * dt; civOut(p); p.ang = Math.atan2(p.vy, p.vx); }
    this.V = this.V.filter(p => !p.dead && p.t < p.life);
    this.D = this.D.filter(d => (d.t -= dt) > 0);
    // people on foot get off the road when armour comes up behind them; anyone too slow is caught
    if (G.enemies.length) for (const c of this.L) { if (c.k !== 'walk' || c.st === 'gone' || c.x === undefined) continue; const e = G.enemies.find(e => e.alive && !e.air && e.def.r > 6 && dist(e.x, e.y, c.x, c.y) < 110); if (e && Math.random() < .85) this.scatter(c, e.x, e.y); }
    for (const c of this.P) if (c.st === 'wreck' && c.burn > 0) { c.burn -= dt; if (Math.random() < dt * 6) FX.blob(c.x + rand(-6, 6), c.y + rand(-4, 4), RAMP.smoke, 1, rand(3, 6), rand(1.4, 2.2), { vz: rand(14, 22), a: .7 }); }
    // tanks and other heavy vehicles do not stop for anyone on the road, and tracked armour drives straight over any
    // empty car or tractor: the ones on the verges and the wrecks. Cars with families in them are left alone (a soak
    // that made them bail out in front of the armour more than doubled civilian deaths, 20 Dec)
    for (const e of G.enemies) {
      if (!e.alive || e.air || e.def.r <= 6) continue;
      if (e.arm >= 2) for (const c of this.L.concat(this.P)) if ((c.k === 'car' || c.k === 'tractor') && !c.flat && (c.st === 'park' || c.st === 'wreck') && c.x !== undefined && dist(c.x, c.y, e.x, e.y) < e.r + 7) this.crush(c);
      for (const p of this.L) if (p.k === 'walk' && p.st !== 'gone' && dist(p.x, p.y, e.x, e.y) < e.r + 2) this.kill(p, p.x, p.y, 'crushed');
      for (const p of this.R) if (!p.dead && dist(p.x, p.y, e.x, e.y) < e.r + 2) this.kill(p, p.x, p.y, 'crushed');
      for (const p of this.V) if (!p.dead && dist(p.x, p.y, e.x, e.y) < e.r + 2) this.kill(p, p.x, p.y, 'crushed');
    }
    this.V = this.V.filter(p => !p.dead);
    this.R = this.R.filter(p => !p.dead);
  },
  // a blast: s is the explosion size used by FX.explode
  blast(x, y, s) {
    if (!G || SCREEN !== 'play' || (!this.L.length && !this.R.length && !this.V.length && !this.parked().length)) return;
    { const r = 10 + 18 * (s || 1); for (const c of this.P) if (c.st === 'park' && dist(c.x, c.y, x, y) < r * 1.2) { c.st = 'wreck'; c.burn = rand(12, 20); FX.scorch(c.x, c.y, 10); } }
    const r = 10 + 18 * (s || 1), rr = r * 2.2;
    for (const c of this.L) {
      if (c.st === 'gone' || c.st === 'wreck' || c.x === undefined) continue; const d = dist(c.x, c.y, x, y);
      if (c.k === 'walk') { if (d < r) this.kill(c, c.x, c.y); else if (d < rr) this.scatter(c, x, y); }
      else if (d < r * 1.2) this.hitVehicle(c, d < r * .6);
    }
    for (const p of this.R) { if (p.dead) continue; const d = dist(p.x, p.y, x, y); if (d < r) this.kill(p, p.x, p.y); else if (d < rr) { const a = Math.atan2(p.y - y, p.x - x); p.vx = Math.cos(a) * 55; p.vy = Math.sin(a) * 55; p.t = 0; } }
    this.R = this.R.filter(p => !p.dead);
    for (const p of this.V) { if (p.dead || p.t === 0) continue; const d = dist(p.x, p.y, x, y);   /* the shell that sent them running is not the one that kills them */ if (d < r) this.kill(p, p.x, p.y); else if (d < rr) { const a = Math.atan2(p.y - y, p.x - x); p.vx = Math.cos(a) * 60; p.vy = Math.sin(a) * 60; } }
    this.V = this.V.filter(p => !p.dead);
  },
  /* villagers running from their houses (James, 20 Dec): out of the front door, away from the danger, and into a
     cellar or the woods after a few seconds. Caught in a blast or under a tank before then, they count like any
     civilian */
  villager(x, y, ax, ay) { const a = Math.atan2(ay, ax) + rand(-.5, .5), sp = rand(46, 60), p = { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: rand(4, 6), ph: rand(0, TAU), pal: randi(0, 3), ang: a }; this.V.push(p); if (typeof evacTake === 'function') evacTake(p); },   /* the nearest rifle squad takes them in (07zv_civevac.js) */
  runner(x, y, ax, ay, pal) { const a = Math.atan2(ay, ax) + rand(-.6, .6), sp = rand(42, 56); this.R.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, ph: rand(0, TAU), pal: pal ?? randi(0, 3), ang: a }); },
  // off the road: away from it and west, whichever side they are on
  scatter(c, x, y) { c.st = 'gone'; const side = Math.sign(c.lane) || 1; this.runner(c.x, c.y, (c.nx || 0) * side * 1.4 - .6 + (c.x - x) / 200, (c.ny || 0) * side * 1.4 + (c.y - y) / 200, c.pal); },
  abandon(c) { if (c.st !== 'drive') return; c.st = 'wreck'; c.burn = 0; c.empty = true; const n = this.people(c.k); for (let i = 0; i < n; i++) this.runner(c.x + rand(-6, 6), c.y + rand(-4, 4), (c.nx || 0) * (Math.random() < .5 ? 1 : -1) - .5, (c.ny || 0) * (Math.random() < .5 ? 1 : -1)); },
  /* an empty car or wreck run over by armour: flattened where it stands */
  crush(c) {
    c.st = 'wreck'; c.flat = true; c.burn = Math.min(c.burn || 0, 0); if (AU.crush) AU.crush(c.x); FX.puffDust(c.x, c.y, 4, 1);
  },
  hitVehicle(c, direct) {
    if (c.st !== 'drive') return; c.st = 'wreck'; c.burn = rand(16, 24); FX.scorch(c.x, c.y, 10);
    const n = this.people(c.k);
    for (let i = 0; i < n; i++) { if (direct && Math.random() < .5) this.kill(null, c.x + rand(-5, 5), c.y + rand(-4, 4)); else this.runner(c.x + rand(-6, 6), c.y + rand(-4, 4), (c.nx || 0) * (i % 2 ? 1 : -1) * 1.3 - .5, (c.ny || 0) * (i % 2 ? 1 : -1) * 1.3); }
  },
  kill(p, x, y, how) {
    if (p) { if (p.dead) return; p.dead = true; p.st = 'gone'; }
    this.D.push({ x, y, t: 90, a: rand(0, TAU) });
    G.civDead = (G.civDead || 0) + 1; G.lives = Math.max(0, G.lives - 1);
    floater(x, y - 14, 'CIVILIAN KILLED  −1', '#ffb0a0', 2.2, 18); AU.alarm && AU.alarm();
    RADIO.say('cmd', how === 'crushed' ? pick(['Their armour ran down civilians on the road!', 'Refugees caught under the tanks. God help them.']) : pick(['Civilians hit! We have civilian casualties!', 'Rounds landed among the refugees!', 'Check fire near the road, there are families out there!']), { col: '#ffb0a0', pri: 2, key: 'civk', gap: 6 });
  },
  // is anyone in harm's way at this point? (for holding fire and the amber aim circle)
  near(x, y, r) { for (const c of this.L) if (c.st !== 'gone' && c.st !== 'wreck' && c.x !== undefined && dist(c.x, c.y, x, y) < r) return true; for (const p of this.R.concat(this.V)) if (dist(p.x, p.y, x, y) < r) return true; return false; },
  reset() { this.L = []; this.R = []; this.D = []; this.V = []; this.t = 1; this.Pof = null; this.parked(); },
  PALS: [['#6a4a8a', '#3a2a1a'], ['#3a5a8a', '#c8a060'], ['#8a3a2a', '#2a1a10'], ['#a89a6a', '#5a3a20']],
  CARS: ['#c83a2a', '#3a6ab0', '#e8e4d8', '#e0b030', '#6a8a4a', '#8a8a90'],
  sprites() {
    if (this.S) return this.S;
    const person = (b, h, ph) => { const pm = new PM(9, 9), c = 4.5, d = cdark(hexc(b), .3); if (ph === 0) { pm.set(2, 3, d); pm.set(1, 5, d); } else { pm.set(1, 3, d); pm.set(2, 5, d); } pm.ell(c - .3, c, 1.8, 2.7, hexc(b)); pm.ell(c + .3, c, 1.3, 1.3, hexc('#e0b898')); pm.set(5, 4, hexc(h)); pm.set(5, 5, hexc(h)); return finish(pm, .25, .3); };   // no helmet, no rifle
    const car = (col, wreck) => { const pm = new PM(16, 10), cy = 5, b = wreck ? hexc('#2a2622') : hexc(col); pm.rect(1, cy - 3, 14, 7, b); pm.rect(1, cy - 3, 14, 1, wreck ? b : clight(hexc(col), .2)); if (!wreck) { pm.rect(9, cy - 2, 2, 5, hexc('#8ab0c0')); pm.rect(4, cy - 2, 1, 5, hexc('#6a90a0')); pm.rect(5, cy - 2, 4, 5, cdark(hexc(col), .15)); } for (const x of [3, 11]) { pm.set(x, cy - 4, PAL.blk); pm.set(x, cy + 4, PAL.blk); } return finish(pm, .25, .3); };
    const tractor = (col, wreck) => { const pm = new PM(14, 10), cy = 5, b = wreck ? hexc('#2a2622') : hexc(col); pm.rect(5, cy - 2, 7, 5, b); pm.rect(1, cy - 3, 4, 7, wreck ? b : hexc('#6a5a3a')); pm.rect(2, cy - 4, 3, 1, PAL.blk); pm.rect(2, cy + 4, 3, 1, PAL.blk); pm.rect(9, cy - 3, 2, 1, PAL.blk); pm.rect(9, cy + 3, 2, 1, PAL.blk); if (!wreck) pm.rect(6, cy - 1, 2, 3, hexc('#d8c070')); return finish(pm, .25, .3); };
    const flat = pm => { const o = new PM(pm.w, pm.h); for (let y = 0; y < pm.h; y++) for (let x = 0; x < pm.w; x++) { const c = pm.get(x, y); if (cA(c) && (y > 1 && y < pm.h - 2)) o.set(x, y, hash2(x, y, 3) > .7 ? hexc('#4a4640') : cdark(c, .1)); } return o; };   /* crushed flat: no wheels showing, torn metal */
    this.S = { p: this.PALS.map(([b, h]) => rotSet([person(b, h, 0), person(b, h, 1)])), car: this.CARS.map(c => rotSet([car(c)])), carW: rotSet([car('#000', true)]), tr: ['#3a7a3a', '#c83a2a'].map(c => rotSet([tractor(c)])), trW: rotSet([tractor('#000', true)]), carF: rotSet([flat(car('#000', true))]), trF: rotSet([flat(tractor('#000', true))]) };
    return this.S;
  },
  // the dead stay on the ground layer; people and vehicles are sorted in with the soldiers and vehicles
  draw(c) { for (const d of this.D) { c.fillStyle = 'rgba(60,20,16,.7)'; c.fillRect(Math.round(d.x / 2) - 1, Math.round(d.y / 2), 3, 1); c.fillStyle = 'rgba(40,30,24,.9)'; c.fillRect(Math.round(d.x / 2) - 1, Math.round(d.y / 2) - 1, 3, 1); } },
  items(items, c) {
    const S = this.sprites();
    for (const v of this.L) {
      if (v.d < 0 || v.st === 'gone' || v.x === undefined) continue;
      const set = v.k === 'walk' ? S.p[v.pal % S.p.length] : v.k === 'car' ? (v.st === 'wreck' ? S.carW : S.car[v.pal % S.car.length]) : (v.st === 'wreck' ? S.trW : S.tr[v.pal % S.tr.length]);
      const ph = v.k === 'walk' && Math.sin(v.ph) > 0 ? 1 : 0; items.push({ y: v.y, f: () => { if (!v.flat) drawRotSh(c, set, v.x / 2 + 1, v.y / 2 + 1, v.ang, ph); drawRot(c, v.flat ? (v.k === 'car' ? S.carF : S.trF) : set, v.x / 2, v.y / 2, v.ang, ph); } });
    }
    for (const v of this.parked()) { const set = v.flat ? S.carF : v.st === 'wreck' ? S.carW : S.car[v.pal % S.car.length]; items.push({ y: v.y, f: () => { if (!v.flat) drawRotSh(c, set, v.x / 2 + 1, v.y / 2 + 1, v.ang); drawRot(c, set, v.x / 2, v.y / 2, v.ang); } }); }
    for (const p of this.V) { const set = S.p[p.pal % S.p.length], ph = Math.sin(p.ph) > 0 ? 1 : 0, fade = clamp((p.life - p.t) / .6, 0, 1); items.push({ y: p.y, f: () => { c.globalAlpha = fade; drawRotSh(c, set, p.x / 2 + 1, p.y / 2 + 1, p.ang, ph); drawRot(c, set, p.x / 2, p.y / 2, p.ang, ph); c.globalAlpha = 1; } }); }   /* gone to ground */
    for (const p of this.R) { const set = S.p[p.pal % S.p.length], ph = Math.sin(p.ph) > 0 ? 1 : 0; items.push({ y: p.y, f: () => { drawRotSh(c, set, p.x / 2 + 1, p.y / 2 + 1, p.ang, ph); drawRot(c, set, p.x / 2, p.y / 2, p.ang, ph); } }); }
  },
};
HINT_TXT.civilians = ['Civilians on the roads', 'Refugees are still getting out west. Nobody aims at them, but shells, bombs, rockets, mines and tanks do not choose. Every civilian killed costs you a life. The aim circle turns amber when civilians are inside it.'];
// every explosion in the game goes through FX.explode, so collateral harm is caught there (set up once FX exists)
if (typeof FX !== 'undefined' && !FX.__civ) { const ex0 = FX.explode; FX.explode = function (x, y, s, o) { try { CIV.blast(x, y, s); } catch (e) { } return ex0.apply(this, arguments); }; FX.__civ = true; }
