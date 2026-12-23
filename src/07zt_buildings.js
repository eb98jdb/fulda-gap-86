// ---------------------------------------------------------------------------
// BUILDINGS (James, 20 Dec): every house, the church and the windmill stands at true scale beside the armour and
// can be wrecked. Nobody aims at them; shells, bombs, rockets and napalm that land near one damage it (the same
// FX.explode hook the civilians use). Three looks: intact, damaged (holes in the roof, chimney gone, smoke) and
// rubble that burns for a while and then smoulders.
// What they do in a fight (James, 20 Dec): a standing building blocks Soviet direct fire (tank guns, cannon,
// machine guns) at a position behind it; a position beside one is in cover and takes less of that fire until the
// building falls; a building that collapses next to a road spills rubble across it, which slows vehicles.
// The end-of-mission newspaper reports how many were destroyed. Data from the map: TERRAIN.bld (03_terrain.js),
// W and D are half-extents in world units, which are the full width and depth in canvas pixels.
// ---------------------------------------------------------------------------
const isRound = b => b.kind === 'mill' || b.kind === 'silo';   // these fall inside a ring of wall, not a square one
const BLD = {
  HP: { house: 170, church: 460, mill: 230, barn: 200, shed: 70, gasthaus: 220, shop: 160, petrol: 90, school: 300, garage: 90, factory: 420, sawmill: 220, silo: 180 },
  of: null, L: [],
  list() {
    if (typeof TERRAIN === 'undefined' || !TERRAIN.bld) return [];
    if (this.of !== TERRAIN.bld) { this.of = TERRAIN.bld; this.L = TERRAIN.bld; for (const b of this.L) this.fresh(b); }
    return this.L;
  },
  /* some houses still have people in them: they run when a shell lands near or Soviet armour comes up (20 Dec) */
  HOMES: { house: 1, gasthaus: 1, shop: 1, school: 1 },
  flee(b, fx, fy) {
    if (b.fled || !this.HOMES[b.kind] || b.st === 'rubble') return; b.fled = true;
    const n = hash2(Math.round(b.x), Math.round(b.y), 77) < .45 ? 0 : 1 + Math.floor(hash2(Math.round(b.y), Math.round(b.x), 78) * 3); if (!n) return;   // most have already gone
    let ax = b.x - fx, ay = b.y - fy; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
    for (let i = 0; i < n; i++) CIV.villager(b.x + rand(-b.W * .5, b.W * .5), b.y + b.D + 8, ax - .4, ay);   // out of the front door, away and west
    G.fledN = (G.fledN || 0) + n;
  },
  fresh(b) { b.ch = b.ch0 || null; if (b.ch && !TERRAIN.chimneys.includes(b.ch)) TERRAIN.chimneys.push(b.ch); b.max = this.HP[b.kind] || 170; b.hp = b.max; b.st = 'ok'; b.fire = 0; b.smoke = 0; b.art = {}; b.holes = []; b.dark = false; b.fled = false; },
  reset() { this.of = null; for (const b of this.list()) this.fresh(b); if (typeof G !== 'undefined' && G) G.rubble = []; },
  /* does a standing building lie across the line from (x0, y0) to (x1, y1)? Its walls still stand when damaged */
  blocks(x0, y0, x1, y1) {
    for (const b of this.list()) {
      if (b.st === 'rubble' || b.kind === 'petrol') continue;   // a canopy on posts hides nothing
      const W = b.W - 2, D = b.D - 2; let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
      const slab = (p, d, lo, hi) => { if (Math.abs(d) < 1e-9) return p >= lo && p <= hi; let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); return t0 <= t1; };
      if (slab(x0, dx, b.x - W, b.x + W) && slab(y0, dy, b.y - D, b.y + D)) return true;
    }
    return false;
  },
  /* a position's cover: the nearest standing building within 75 of it; direct fire on it is cut by a third (a
     damaged building, a sixth) */
  coverOf(t) { let best = null, bd = 75; for (const b of this.list()) { if (b.st === 'rubble') continue; const d = this.gap(b, t.x, t.y); if (d < bd) { bd = d; best = b; } } return best; },
  coverK(t) { const b = this.coverOf(t); return !b ? 1 : b.st === 'dmg' ? .83 : .67; },
  state(b) { return b.hp <= 0 ? 'rubble' : b.hp < b.max * .6 ? 'dmg' : 'ok'; },
  /* distance from a point to the building's footprint, world units */
  gap(b, x, y) { return Math.hypot(Math.max(0, Math.abs(x - b.x) - b.W), Math.max(0, Math.abs(y - b.y) - b.D)); },
  hurt(b, dmg, x, y) {
    if (b.st === 'rubble' || dmg <= 0) return;
    b.hp -= dmg;
    if (x !== undefined && b.holes.length < 6 && Math.abs(x - b.x) < b.W && Math.abs(y - b.y) < b.D) b.holes.push([(x - b.x) / 2, (y - b.y) / 2]);
    const st = this.state(b); if (st === b.st) { if (st === 'dmg') b.art.dmg = null; return; }
    b.st = st; b.art.dmg = null;
    if (b.ch) { const i = TERRAIN.chimneys.indexOf(b.ch); if (i >= 0) TERRAIN.chimneys.splice(i, 1); b.ch = null; }   // no more smoke from the hearth
    if (st === 'dmg') { b.smoke = 20; if (AU.crush) AU.crush(b.x); return; }   // the roof caves in
    // collapse: a cloud of brick dust, then fire in the ruins
    b.fire = Math.max(b.fire, b.kind === 'church' ? 40 : 28); b.smoke = 90;
    G.bldLost = (G.bldLost || 0) + 1; G.bldLostKind = G.bldLostKind || {}; G.bldLostKind[b.kind] = (G.bldLostKind[b.kind] || 0) + 1;
    for (let k = 0; k < 10; k++) FX.blob(b.x + rand(-b.W, b.W), b.y + rand(-b.D, b.D), RAMP.dust, 3, rand(8, 14), rand(1.4, 2.4), { vz: rand(10, 30), a: .85 });
    this.spill(b); if (typeof garCollapse === 'function') garCollapse(b);
    if (b.kind === 'petrol') { b.fire = 50; for (let k = 0; k < 16; k++) FX.blob(b.x + rand(-b.W, b.W), b.y + rand(-b.D, b.D), RAMP.fire, 3, rand(10, 18), rand(.8, 1.4), { vz: rand(40, 90), a: .95 }); FX.light(b.x, b.y, 160, .9, 'hot', .9); }   // the fuel tanks go up
    FX.scorch(b.x, b.y, Math.min(b.W, b.D)); AU.collapse(b.x, clamp((b.W * b.D - 700) / 1800, 0, 1));   /* the rumble scales with the building (20 Dec) */ if (G.shake !== undefined) G.shake = Math.max(G.shake || 0, 2);
    if (b.kind === 'church') RADIO.say('cmd', pick(['The church is down. The steeple just went.', 'They have flattened the church.']), { pri: 0, key: 'bldch', gap: 30 });
  },
  /* a building that comes down within 40 of a road throws rubble across it: a patch that slows vehicles */
  spill(b) {
    const nr = nearestRoad(b.x, b.y); if (!nr || nr.d - Math.max(b.W, b.D) > 40) return;
    const r = 16 + Math.min(b.W, b.D) * .5, z = { x: nr.x + (b.x - nr.x) * .15, y: nr.y + (b.y - nr.y) * .15, r };
    (G.rubble = G.rubble || []).push(z);
    HD.mark(z.x / 2, z.y / 2, r / 2 + 2, c => { const base = b.c || hexc('#8a3a2a'), cols = ['#6a625a', '#4a443c', '#8a8478', '#5a3a22', '#2a2520'];   /* painted on the ground once */
      if (c === HD.c) { spillFine(c, z, r, cols.concat('#8a4a38', '#a05a44')); return; }
      for (let k = 0; k < r * 3; k++) { const a = hash2(k, 1, b.x | 0) * TAU, d = Math.sqrt(hash2(k, 2, b.y | 0)) * r / 2; c.fillStyle = cols[k % cols.length]; c.fillRect(Math.round(z.x / 2 + Math.cos(a) * d), Math.round(z.y / 2 + Math.sin(a) * d * .8), 1 + (k % 3 === 0), 1); } });
    if (!G.rubbleSaid) { G.rubbleSaid = true; RADIO.say('scout', pick(['A house came down across the road. Rubble everywhere, their armour will have to crawl through it.', 'Road is blocked with rubble by the village. That will slow them.']), { pri: 0 }); }
  },
  /* every explosion: s is FX.explode's size */
  blast(x, y, s, o) {
    if (!G || SCREEN !== 'play' || (o && o.air)) return;
    const R = 22 + 34 * (s || 1);
    for (const b of this.list()) { if (b.st === 'rubble') continue; const d = this.gap(b, x, y); if (d < R + 130) { b.dark = true; this.flee(b, x, y); } if (d < R) this.hurt(b, 150 * (s || 1) * (1 - d / R) * (d === 0 ? 1.3 : 1), x, y); }
  },
  update(dt) {
    if (!G) return;
    const L = this.list(); if (!L.length) return;
    // people run from houses as Soviet armour comes up the road (checked twice a second)
    if ((this.fleeT = (this.fleeT || 0) - dt) <= 0) { this.fleeT = .5; for (const e of G.enemies) if (e.alive && !e.air && e.def.r > 6) for (const b of L) if (!b.fled && this.HOMES[b.kind] && Math.abs(e.x - b.x) < 160 && Math.abs(e.y - b.y) < 160) this.flee(b, e.x, e.y); }
    // vehicles crawl through rubble on the road
    for (const z of G.rubble || []) for (const e of G.enemies) if (e.alive && !e.air && e.def.r > 6 && Math.abs(e.x - z.x) < z.r && Math.abs(e.y - z.y) < z.r && dist(e.x, e.y, z.x, z.y) < z.r) { e.slowT = Math.max(e.slowT, .25); e.slowF = Math.max(e.slowF || 0, WHEELED[e.type] ? .55 : .4); }
    // napalm: a building in a strip of burning fuel catches fire
    for (const f of G.nape || []) if (!f.c && f.t < 8) for (const b of L) if (b.st !== 'rubble' && this.gap(b, f.x, f.y) < F4.len / 2 + 6) {
      const along = (b.x - f.x) * f.ux + (b.y - f.y) * f.uy, across = Math.abs(-(b.x - f.x) * f.uy + (b.y - f.y) * f.ux);
      if (Math.abs(along) < F4.len / 2 + b.W && across < F4.w / 2 + b.D) b.fire = Math.max(b.fire, 18);
    }
    for (const b of L) {
      if (b.fire > 0) {
        /* crackling you hear when the fire is on screen; a timer, not the dice, so games without sound play out the same */
        if (AU.ctx && AU.on && (b.snd = (b.snd || 0) - dt) <= 0) { b.snd = .3 + hash2(Math.round(b.x), Math.round(G.t * 10), 5) * .5; const sx = sX(b.x), sy = sY(b.y); if (sx > -60 && sx < LW + 60 && sy > -60 && sy < LH + 60) AU.burn(b.x, clamp(b.fire / 30, .2, 1)); }
        b.fire -= dt; if (b.st !== 'rubble') this.hurt(b, 9 * dt);
        if (Math.random() < dt * (b.st === 'rubble' ? 5 : 3)) FX.blob(b.x + rand(-b.W, b.W) * .7, b.y + rand(-b.D, b.D) * .7, RAMP.fire, 1, rand(4, 8) * .4, rand(.5, .9), { vz: rand(20, 40), a: .6 });   // embers and licks going up; the flames themselves are drawFire's
        if (Math.random() < dt * 2) FX.light(b.x, b.y, 50 + b.W, .3, 'hot', .5);
      }
      if (b.smoke > 0) { b.smoke -= dt; if (Math.random() < dt * (b.fire > 0 ? 4 : 1.5)) FX.blob(b.x + rand(-b.W, b.W) * .5, b.y + rand(-b.D, b.D) * .5, RAMP.smoke, 1, rand(5, 9), rand(2, 3.2), { vz: rand(14, 24), a: .6 }); }
    }
  },
  /* night (James, 20 Dec): lit windows in the houses, inn, school and shops. Each house puts its lights out when a shell
     lands near it, when Soviet armour comes within 220, or once it is damaged; a few windows are always dark */
  WINDOWS: { house: [3, 6, 2], gasthaus: [3, 6, 2], school: [2, 4, 2], shop: [2, 7, 4] },
  nightK() { return Math.max(WXV.night || 0, typeof todGrade === 'function' ? todGrade().dark : 0); },
  lights(b) {
    if (!(this.nightK() > .3) || b.st !== 'ok' || b.dark || !this.WINDOWS[b.kind]) return false;
    if (G.enemies.some(e => e.alive && !e.air && e.def.r > 6 && Math.abs(e.x - b.x) < 220 && Math.abs(e.y - b.y) < 220)) { b.dark = true; return false; }
    return true;
  },
  drawLights(c) {
    if (!G || !(this.nightK() > .3)) return; const n = this.nightK();
    c.globalCompositeOperation = 'lighter';
    for (const b of this.list()) {
      if (!this.lights(b)) continue;
      const img = this.sprite(b), x0 = Math.round(b.x / 2 - img.width / 2), y0 = Math.round(b.y / 2 - (img.height - 5) / 2), h = Math.round(b.D), [s, step, ww] = this.WINDOWS[b.kind];
      for (let x = s, i = 0; x + ww <= img.width - 2; x += step, i++) {
        if (hash2(i, Math.round(b.x), 41) < .3) continue;   // nobody home in that room
        const fl = .85 + .15 * Math.sin(G.t * 3 + i * 1.7 + b.x);   /* lamplight and a stove, not a bulb */
        c.globalAlpha = clamp(n * 1.1 * fl, 0, 1); c.fillStyle = '#ffc860'; c.fillRect(x0 + x, y0 + h + 1, ww, 2);
        c.globalAlpha = clamp(n * .35 * fl, 0, 1); c.drawImage(LIGHTSPR.warm[3], x0 + x + ww / 2 - 4, y0 + h + 3 - 4);   // the glow on the ground outside
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  },
  /* the night overlay lets each lit window's glow through (drawNight in 07e_extra.js) */
  nightHoles(hole) { for (const b of this.list()) if (this.lights(b)) { const n = (this.WINDOWS[b.kind] && Math.floor((b.W - 4) / this.WINDOWS[b.kind][1])) || 0; for (let i = 0; i < n; i++) if (hash2(i, Math.round(b.x), 41) >= .3) hole(b.x - b.W + (this.WINDOWS[b.kind][0] + i * this.WINDOWS[b.kind][1]) * 2 + 2, b.y + b.D + 4, 22, .55); } },
  // ------------------------------- art ---------------------------------
  wall(SN) { return SN ? hexc('#d8d4c8') : hexc('#cfc2a0'); },
  /* the front wall under the roof edge, 5 px tall: plaster with windows, timber framing, planks, shop fronts */
  front(pm, b, w, h, SN) {
    const k = b.kind, wc = k === 'barn' || k === 'sawmill' ? hexc('#6a4a30') : k === 'shed' || k === 'garage' || k === 'factory' ? hexc('#8a8c88') : k === 'silo' ? hexc('#b8b4a8') : this.wall(SN);
    pm.rect(0, h, w, 5, wc); pm.rect(0, h, w, 1, cdark(wc, .3));
    if (b.fach || k === 'gasthaus') { const tim = hexc('#4a3020'); for (let x = 0; x < w; x += 4) pm.rect(x, h + 1, 1, 4, tim); pm.rect(0, h + 3, w, 1, tim); for (let x = 2; x < w - 1; x += 8) { pm.set(x, h + 1, tim); pm.set(x + 1, h + 2, tim); } }
    if (k === 'barn' || k === 'sawmill') { for (let x = 1; x < w; x += 2) pm.rect(x, h + 1, 1, 4, cdark(wc, .2)); const dw = Math.min(10, w - 4); pm.rect(Math.floor(w / 2 - dw / 2), h + 1, dw, 4, hexc('#3a2818')); return; }
    if (k === 'shed' || k === 'garage') { for (let x = 2; x + 5 < w; x += 7) { pm.rect(x, h + 1, 5, 4, hexc('#6a6e70')); for (let y = h + 2; y < h + 5; y += 1) pm.set(x + (y % 2), y, hexc('#5a5e60')); } return; }
    if (k === 'factory') { for (let x = 3; x + 6 < w; x += 12) pm.rect(x, h + 1, 6, 4, hexc('#4a4e52')); for (let x = 1; x < w; x += 3) pm.set(x, h + 1, hexc('#9ab0c0')); return; }
    if (k === 'silo') return;
    if (k === 'shop') { const aw = [hexc('#c83a2a'), hexc('#e8e4d8')]; for (let x = 0; x < w; x++) pm.set(x, h + 1, aw[(x >> 1) % 2]); for (let x = 2; x + 4 < w; x += 7) pm.rect(x, h + 2, 4, 3, hexc('#8ab0c8')); return; }
    if (k === 'school') { for (let x = 2; x + 2 < w; x += 4) pm.rect(x, h + 1, 2, 2, hexc('#6a90a8')); pm.rect(Math.floor(w / 2) - 2, h + 1, 4, 4, hexc('#4a3020')); return; }
    if (k === 'petrol') return;
    for (let x = 3; x < w - 3; x += 6) { pm.rect(x, h + 1, 2, 2, hexc('#5a7890')); pm.set(x, h + 1, hexc('#8ab0c8')); }
    pm.rect(Math.floor(w / 2) - 1, h + 1, 3, 4, hexc('#4a3020'));
    if (k === 'gasthaus') { pm.rect(Math.floor(w / 2) + 3, h + 1, 4, 2, hexc('#e0b030')); pm.set(Math.floor(w / 2) + 4, h + 1, hexc('#4a3020')); }   // the inn sign
  },
  /* pitched roof, gable or hipped, tiles in courses; the ridge runs along the long side */
  roof(b, w, h, SN) {
    const pm = new PM(w, h + 5), base = b.kind === 'church' ? hexc('#5c626c') : b.c || hexc('#9a3a2a'), rot = b.rot, hip = b.roofK === 'hip';
    this.front(pm, b, w, h, SN);
    const L = rot ? h : w, S = rot ? w : h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = rot ? y : x, c0 = rot ? x : y, across = c0 - (S - 1) / 2, endD = Math.min(a, L - 1 - a);
      let face = across < 0 ? 'n' : 's'; if (hip && endD < Math.abs(Math.abs(across) - S / 2)) face = a < L / 2 ? 'w' : 'e';
      const ridge = Math.abs(across) < .7 && (!hip || endD >= S / 2 - 1);
      const lit = face === 'n' || face === 'w';
      let c = lit ? clight(base, face === 'w' ? .02 : .12) : cdark(base, face === 'e' ? .28 : .18);
      if ((face === 'n' || face === 's' ? c0 : a) % 3 === 0) c = cdark(c, .1);
      if (hash2(x + Math.round(b.x), y + Math.round(b.y), 11) > .9) c = cdark(c, .07);
      if (SN) { c = lit ? hexc('#f2f4f4') : hexc('#d0d8de'); if (hash2(x, y, Math.round(b.x)) > .88) c = cdark(base, .05); }
      if (ridge) c = cdark(base, .38);
      if (!hip && (a === 0 || a === L - 1)) c = cdark(c, .2);
      pm.set(x, y, c);
    }
    return pm;
  },
  /* flat roofs: bitumen or gravel with a parapet; skylights, a canopy, vents */
  flat(b, w, h, SN) {
    const pm = new PM(w, h + 5), k = b.kind, base = k === 'petrol' ? hexc('#e8e4d8') : k === 'factory' ? hexc('#5a5e62') : k === 'shed' || k === 'garage' ? hexc('#8a8e90') : hexc('#7a7a74');
    this.front(pm, b, w, h, SN);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1; let c = edge ? cdark(base, .25) : hash2(x, y, 41) > .85 ? cdark(base, .08) : base;
      if ((k === 'shed' || k === 'garage') && !edge && x % 3 === 0) c = cdark(base, .15);                 // corrugated sheet
      if (k === 'factory' && !edge && (b.rot ? y : x) % 8 < 3) c = (b.rot ? y : x) % 8 === 0 ? hexc('#8aa8b8') : cdark(base, .3);   // north-light sawtooth
      if (k === 'school' && !edge && y === Math.floor(h / 2) && x % 5 < 3) c = hexc('#8aa8b8');            // a row of rooflights
      if (k === 'petrol' && !edge && (y === 1 || y === h - 2)) c = hexc('#c8281e');                        // canopy fascia
      if (SN && !edge && k !== 'petrol') c = hash2(x, y, 7) > .9 ? cdark(base, .1) : hexc('#e8ecee');
      pm.set(x, y, c);
    }
    if (k === 'petrol') { for (let x = 4; x < w - 3; x += 7) { pm.rect(x, h + 1, 2, 3, hexc('#c8281e')); pm.set(x, h + 1, hexc('#e8e4d8')); } }   // pumps under the canopy
    if (k === 'factory') { const sx = Math.round(w * .85), sy = 2; pm.ell(sx, sy + 1, 2.5, 2.5, hexc('#7a4a36')); pm.ell(sx, sy + 1, 1.2, 1.2, hexc('#1a1410')); }   // the brick stack
    return pm;
  },
  round(b, w, h, SN, cap) {
    const pm = new PM(w, h + 5), r = w / 2 - .5, wc = b.kind === 'silo' ? hexc('#b8b4a8') : this.wall(SN);
    pm.ell(w / 2, h / 2 + 2, r, r * .9, wc); pm.ell(w / 2, h / 2 + 2, r, r * .4, cdark(wc, .2));
    pm.ell(w / 2, h / 2, r * cap, r * cap * .94, SN ? hexc('#eef0f0') : b.kind === 'silo' ? hexc('#8a8e90') : hexc('#6a4030')); pm.ell(w / 2 - 1, h / 2 - 1, r * cap * .45, r * cap * .42, SN ? hexc('#ffffff') : b.kind === 'silo' ? hexc('#a8acae') : hexc('#8a5a40'));
    if (b.kind === 'mill') pm.rect(Math.floor(w / 2) - 1, h - 1, 3, 4, hexc('#4a3020'));
    return pm;
  },
  draw0(b, st) {
    const SN = !!TERRAIN.bldSnow, w = Math.max(6, Math.round(b.W)), h = Math.max(6, Math.round(b.D)), k = b.kind;
    let pm;
    if (k === 'mill') pm = this.round(b, w, h, SN, .62);
    else if (k === 'silo') pm = this.round(b, w, h, SN, .9);
    else if (k === 'shed' || k === 'garage' || k === 'shop' || k === 'school' || k === 'petrol' || k === 'factory') pm = this.flat(b, w, h, SN);
    else {
      pm = this.roof(b, w, h, SN);
      if (k === 'church') {   // square tower at the west end with a slate spire and a gilt cross
        const tw = 13; pm.rect(0, Math.floor(h / 2 - tw / 2), tw, tw + 4, this.wall(SN));
        for (let y = 0; y < tw; y++) for (let x = 0; x < tw; x++) { const d = Math.max(Math.abs(x - tw / 2 + .5), Math.abs(y - tw / 2 + .5)); const lit = x + y < tw - 1; pm.set(x, Math.floor(h / 2 - tw / 2) + y, d < 1 ? PAL.gold : lit ? hexc('#6a707a') : hexc('#454a52')); }
      } else if (k === 'sawmill') { for (let i = 0; i < 3; i++) for (let x = 2; x < w - 2; x++) { pm.set(x, h - 4 + i, (x + i) % 5 === 0 ? hexc('#c8a068') : hexc('#8a5a30')); } }   // logs stacked along the front
      else if (b.ch) { const cx = Math.round((b.cx - b.x) / 2 + w / 2), cy = Math.round((b.cy + 8 - b.y) / 2 + h / 2); pm.rect(clamp(cx, 1, w - 4), clamp(cy, 1, h - 5), 3, 4, hexc('#6a4a3a')); pm.rect(clamp(cx, 1, w - 4), clamp(cy, 1, h - 5), 3, 1, hexc('#2a1e18')); }
    }
    if (st === 'dmg' || st === 'rubble') {
      const holes = b.holes.length ? b.holes : [[w * .2, -h * .1]];
      for (const [hx, hy] of holes) { const cx = w / 2 + hx, cy = h / 2 + hy, r = st === 'rubble' ? 0 : 2.5 + hash2(cx | 0, cy | 0, 5) * 2.5;
        for (let y = -6; y <= 6; y++) for (let x = -7; x <= 7; x++) { const X = Math.round(cx + x), Y = Math.round(cy + y); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const d = Math.hypot(x, y * 1.2);
          if (d < r) pm.set(X, Y, (X + Y) % 3 === 0 ? hexc('#6a4a2a') : hexc('#1e1812'));   // the hole, rafters showing across it
          else if (d < r + 3 && hash2(X, Y, 9) > .35) pm.set(X, Y, cdark(pm.get(X, Y), .45)); } }   // scorched edges
    }
    if (st === 'rubble') {   // a low heap of brick, plaster, roof tiles and timber inside the broken stumps of the walls
      const out = new PM(w, h + 5), base = b.c || hexc('#8a3a2a'), wc = this.wall(SN), H = h + 3, seed = Math.round(b.x * 7 + b.y), rnd = isRound(b), at = (x, y) => Math.hypot((x + .5 - w / 2) / (w / 2), (y + .5 - H / 2) / (H / 2));
      const cols = [cdark(base, .1), cdark(base, .35), cdark(wc, .15), cdark(wc, .4), hexc('#5a3a22'), hexc('#3e3833')];
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {   /* wall stumps: runs of wall along the old outline, with gaps */
        if (rnd ? at(x, y) > 1 || at(x, y) < 1 - 2.6 / w : x > 0 && x < w - 1 && y > 0 && y < H - 1) continue; if (hash2((x / 4) | 0, (y / 4) | 0, seed) < .35) continue;
        out.set(x, y, cdark(wc, hash2(x, y, seed + 1) > .5 ? .2 : .35));
      }
      for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < w - 1; x += 2) {   /* the heap: chunks thick in the middle, thinning to the walls */
        const e = Math.hypot((x - w / 2) / (w / 2), (y - H / 2) / (H / 2)), n = hash2(x, y, seed + 2);
        if (n > 1.15 - e * .9 || (rnd && e > .86)) continue;
        const c = e < .45 && n < .25 ? hexc('#2a2420') : cols[Math.floor(hash2(x, y, seed + 3) * cols.length)];
        out.set(x, y, c); out.set(x + 1, y, cdark(c, .1)); out.set(x, y + 1, cdark(c, .2)); if (n > .3) out.set(x + 1, y + 1, cdark(c, .3));
      }
      for (let k = 0; k < Math.max(2, w / 8); k++) { const x0 = hash2(k, 1, seed) * w, y0 = hash2(k, 2, seed) * H, a = hash2(k, 3, seed) * 3; for (let t = 0; t < 7; t++) { const X = Math.round(x0 + Math.cos(a) * t), Y = Math.round(y0 + Math.sin(a) * t * .6); if (!rnd || at(X, Y) < .95) out.set(X, Y, hexc('#6a4a2a')); } }   /* charred beams */
      if (b.kind === 'church') for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (x === 0 || y === 0 || x === 12 || y === 12 ? hash2(x, y, 31) > .3 : hash2(x, y, 32) > .55) out.set(x, Math.floor(h / 2 - 6.5) + y, x === 0 || y === 0 || x === 12 || y === 12 ? cdark(wc, .15) : hexc('#3a3632'));   // the tower stump
      pm = out;
    }
    finish(pm, .1, .2);
    return pm.canvas();
  },
  sprite(b) { const st = b.st; return b.art[st] || (b.art[st] = this.draw0(b, st)); },
  /* sorted with the vehicles and soldiers by the front edge, so a tank behind a house is hidden by it */
  items(items, c) {
    for (const b of this.list()) items.push({ y: b.y + b.D, f: () => {
      const img = this.sprite(b), x = Math.round(b.x / 2 - img.width / 2), y = Math.round(b.y / 2 - (img.height - 5) / 2);
      if (b.st !== 'rubble') { c.fillStyle = 'rgba(8,10,6,.32)'; const W = img.width, H = img.height - 2;
        if (b.kind === 'mill' || b.kind === 'silo') { const e = c === HD.c ? 1 / HD.d : 1; for (let q = e / 2; q < H; q += e) { const w = Math.round(W / 2 * Math.sqrt(1 - (q / H * 2 - 1) ** 2) / e) * e; c.fillRect(x + 4 + W / 2 - w, y + 4 + q - e / 2, w * 2, e); } }   // round ones throw a round shadow
        else c.fillRect(x + 4, y + 4, W, H); }
      c.drawImage(img, x, y); drawCollapse(c, b, img, x, y); if (b.fire > 0) drawFire(c, b);
    } });
  },
};
// every explosion in the game goes through FX.explode (set up once FX exists), as for the civilians
if (typeof FX !== 'undefined' && !FX.__bld) { const ex0 = FX.explode; FX.explode = function (x, y, s, o) { try { BLD.blast(x, y, s, o); } catch (e) { } return ex0.apply(this, arguments); }; FX.__bld = true; }
HINT_TXT.buildings = ['Buildings', 'A building between a Soviet gun and your position blocks its direct fire, and a position beside a building is in cover: it takes less fire until the building falls. Shells and bombs wreck buildings, and one that collapses next to a road spills rubble that slows their armour.'];
/* a position put down beside a building says so, and the field manual explains buildings (called from build()) */
BLD.onBuild = t => { try { if (t && SCREEN === 'play' && t.type !== 'dz' && BLD.coverOf(t)) { floater(t.x, t.y - 34, 'IN COVER', '#cfe8ff', 1.6, 16); HINTS.add('buildings', 1); } } catch (e) { } };
// ---------------------------------------------------------------------------
// GARRISON (James, 20 Dec; automatic, no menus): a rifle squad whose trench has a house close by makes it its base.
// Waiting and firing, the men are inside at the windows, out of sight (only their shots show): a third more range, full rifle weight, half damage from blasts
// and cannon. They still run out to block a vehicle that comes within reach, as from the trench. If the house
// comes down with them inside, each man takes a heavy blow and the squad goes back to the trench.
// ---------------------------------------------------------------------------
const GAR = { reach: 110, range: 1.35, cover: .5, crush: 70, kinds: { house: 1, gasthaus: 1, school: 1, shop: 1, barn: 1, church: 1, mill: 1, sawmill: 1, factory: 1, garage: 1 } };
function garHouse(t) { let best = null, bd = GAR.reach; for (const b of BLD.list()) { if (b.st === 'rubble' || !GAR.kinds[b.kind]) continue; const d = Math.min(BLD.gap(b, t.x, t.y), BLD.gap(b, t.rx ?? t.x, t.ry ?? t.y)); if (d < bd) { bd = d; best = b; } } return best; }   /* by the trench or by its rally point */
/* the squad's house, looked for again every two seconds (a new one when the old one falls) */
function garIn(t) {
  if ((t.garT = (t.garT || 0) - 1 / 30) <= 0 || (t.gar && t.gar.st === 'rubble')) { t.garT = 2; const b = garHouse(t); if (b && b !== t.gar && !t.garSaid) { t.garSaid = true; (t.type === 'para' ? paraSay : tsay)(t, pick(['Taking the house by the trench. We have the windows.', 'Into the building, boys. Loopholes on the road side.']), { k: 'garin', gap: 30, pri: 0 }); } t.gar = b; }
  return t.gar && t.gar.st !== 'rubble' ? t.gar : null;
}
/* where man i waits: along the inside of the front wall, at a window */
function garSpot(t, so) { const b = t.gar, n = Math.max(1, t.soldiers.length), i = t.soldiers.indexOf(so); return [b.x + ((i + .5) / n - .5) * b.W * 1.4, b.y + b.D + 13]; }   /* just in front of the wall, under the windows: their shots come from there, but once inside (so.inB) they are not drawn (James, 21 Dec) */
/* half damage for a man inside a standing house */
function garCover(so) { const t = so.tower; return t && garIn(t) && so.inB ? GAR.cover : 1; }
/* the house fell with them inside */
function garCollapse(b) {
  for (const t of G.towers) if (t.gar === b) {
    for (const so of t.soldiers) if (so.alive && so.inB) { so.hp -= GAR.crush; so.inB = false; if (so.hp <= 0) killSoldier(so); }
    t.gar = null; t.garT = 0; tsay(t, 'The house came down on us! Get them out!', { k: 'garcol', gap: 6, pri: 2 });
  }
}
