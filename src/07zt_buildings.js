// ---------------------------------------------------------------------------
// BUILDINGS (James, 20 Dec): every house, the church and the windmill stands at true scale beside the armour and
// can be wrecked. Nobody aims at them; shells, bombs, rockets and napalm that land near one damage it (the same
// FX.explode hook the civilians use). Three looks: intact, damaged (holes in the roof, chimney gone, smoke) and
// rubble that burns for a while and then smoulders. Looks only for now: routes and fire are as before.
// The end-of-mission newspaper reports how many were destroyed. Data from the map: TERRAIN.bld (03_terrain.js),
// W and D are half-extents in world units, which are the full width and depth in canvas pixels.
// ---------------------------------------------------------------------------
const BLD = {
  HP: { house: 170, church: 460, mill: 230 },
  of: null, L: [],
  list() {
    if (typeof TERRAIN === 'undefined' || !TERRAIN.bld) return [];
    if (this.of !== TERRAIN.bld) { this.of = TERRAIN.bld; this.L = TERRAIN.bld; for (const b of this.L) this.fresh(b); }
    return this.L;
  },
  fresh(b) { b.ch = b.ch0 || null; if (b.ch && !TERRAIN.chimneys.includes(b.ch)) TERRAIN.chimneys.push(b.ch); b.max = this.HP[b.kind] || 170; b.hp = b.max; b.st = 'ok'; b.fire = 0; b.smoke = 0; b.art = {}; b.holes = []; },
  reset() { this.of = null; for (const b of this.list()) this.fresh(b); },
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
    if (st === 'dmg') { b.smoke = 20; return; }
    // collapse: a cloud of brick dust, then fire in the ruins
    b.fire = Math.max(b.fire, b.kind === 'church' ? 40 : 28); b.smoke = 90;
    G.bldLost = (G.bldLost || 0) + 1; G.bldLostKind = G.bldLostKind || {}; G.bldLostKind[b.kind] = (G.bldLostKind[b.kind] || 0) + 1;
    for (let k = 0; k < 10; k++) FX.blob(b.x + rand(-b.W, b.W), b.y + rand(-b.D, b.D), RAMP.dust, 3, rand(8, 14), rand(1.4, 2.4), { vz: rand(10, 30), a: .85 });
    FX.scorch(b.x, b.y, Math.min(b.W, b.D)); if (AU.crush) AU.crush(b.x); if (G.shake !== undefined) G.shake = Math.max(G.shake || 0, 2);
    if (b.kind === 'church') RADIO.say('cmd', pick(['The church is down. The steeple just went.', 'They have flattened the church.']), { pri: 0, key: 'bldch', gap: 30 });
  },
  /* every explosion: s is FX.explode's size */
  blast(x, y, s, o) {
    if (!G || SCREEN !== 'play' || (o && o.air)) return;
    const R = 22 + 34 * (s || 1);
    for (const b of this.list()) { if (b.st === 'rubble') continue; const d = this.gap(b, x, y); if (d < R) this.hurt(b, 150 * (s || 1) * (1 - d / R) * (d === 0 ? 1.3 : 1), x, y); }
  },
  update(dt) {
    if (!G) return;
    const L = this.list(); if (!L.length) return;
    // napalm: a building in a strip of burning fuel catches fire
    for (const f of G.nape || []) if (!f.c && f.t < 8) for (const b of L) if (b.st !== 'rubble' && this.gap(b, f.x, f.y) < F4.len / 2 + 6) {
      const along = (b.x - f.x) * f.ux + (b.y - f.y) * f.uy, across = Math.abs(-(b.x - f.x) * f.uy + (b.y - f.y) * f.ux);
      if (Math.abs(along) < F4.len / 2 + b.W && across < F4.w / 2 + b.D) b.fire = Math.max(b.fire, 18);
    }
    for (const b of L) {
      if (b.fire > 0) {
        b.fire -= dt; if (b.st !== 'rubble') this.hurt(b, 9 * dt);
        if (Math.random() < dt * (b.st === 'rubble' ? 5 : 3)) FX.blob(b.x + rand(-b.W, b.W) * .7, b.y + rand(-b.D, b.D) * .7, RAMP.fire, 2, rand(4, 8), rand(.5, .9), { vz: rand(20, 40), a: .9 });
        if (Math.random() < dt * 2) FX.light(b.x, b.y, 50 + b.W, .3, 'hot', .5);
      }
      if (b.smoke > 0) { b.smoke -= dt; if (Math.random() < dt * (b.fire > 0 ? 4 : 1.5)) FX.blob(b.x + rand(-b.W, b.W) * .5, b.y + rand(-b.D, b.D) * .5, RAMP.smoke, 1, rand(5, 9), rand(2, 3.2), { vz: rand(14, 24), a: .6 }); }
    }
  },
  // ------------------------------- art ---------------------------------
  wall(SN) { return SN ? hexc('#d8d4c8') : hexc('#cfc2a0'); },
  roof(b, w, h, SN) {
    const pm = new PM(w, h + 5), base = b.kind === 'church' ? hexc('#5c626c') : b.c || hexc('#9a3a2a'), rot = b.rot;
    // front wall with windows and a door, under the roof edge
    const wc = this.wall(SN); pm.rect(0, h, w, 5, wc); pm.rect(0, h, w, 1, cdark(wc, .25));
    for (let x = 3; x < w - 3; x += 6) { pm.rect(x, h + 1, 2, 2, hexc('#5a7890')); pm.set(x, h + 1, hexc('#8ab0c8')); }
    if (b.kind === 'house') pm.rect(Math.floor(w / 2) - 1, h + 1, 3, 4, hexc('#4a3020'));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ridge = rot ? Math.abs(x - (w - 1) / 2) < .7 : Math.abs(y - (h - 1) / 2) < .7, lit = rot ? x < w / 2 : y < h / 2;
      let c = lit ? clight(base, .12) : cdark(base, .18);
      if ((rot ? x : y) % 3 === 0) c = cdark(c, .1);                                   // courses of tiles
      if (hash2(x + Math.round(b.x), y + Math.round(b.y), 11) > .9) c = cdark(c, .07); // odd weathered tiles
      if (SN) { c = lit ? hexc('#f2f4f4') : hexc('#d0d8de'); if (hash2(x, y, Math.round(b.x)) > .88) c = cdark(base, .05); }
      if (ridge) c = cdark(base, .38);
      if (rot ? (y === 0 || y === h - 1) : (x === 0 || x === w - 1)) c = cdark(c, .2);  // gable ends
      pm.set(x, y, c);
    }
    return pm;
  },
  draw0(b, st) {
    const SN = !!TERRAIN.bldSnow, w = Math.max(6, Math.round(b.W)), h = Math.max(6, Math.round(b.D));
    let pm;
    if (b.kind === 'mill') {
      pm = new PM(w, h + 5); const r = w / 2 - .5;
      pm.ell(w / 2, h / 2 + 2, r, r * .9, this.wall(SN)); pm.ell(w / 2, h / 2 + 2, r, r * .4, cdark(this.wall(SN), .2));
      pm.ell(w / 2, h / 2, r * .62, r * .58, SN ? hexc('#eef0f0') : hexc('#6a4030')); pm.ell(w / 2 - 1, h / 2 - 1, r * .3, r * .28, SN ? hexc('#ffffff') : hexc('#8a5a40'));
      pm.rect(Math.floor(w / 2) - 1, h - 1, 3, 4, hexc('#4a3020'));
    } else {
      pm = this.roof(b, w, h, SN);
      if (b.kind === 'church') {   // square tower at the west end with a slate spire and a gilt cross
        const tw = 13; pm.rect(0, Math.floor(h / 2 - tw / 2), tw, tw + 4, this.wall(SN));
        for (let y = 0; y < tw; y++) for (let x = 0; x < tw; x++) { const d = Math.max(Math.abs(x - tw / 2 + .5), Math.abs(y - tw / 2 + .5)); const lit = x + y < tw - 1; pm.set(x, Math.floor(h / 2 - tw / 2) + y, d < 1 ? PAL.gold : lit ? hexc('#6a707a') : hexc('#454a52')); }
      } else if (b.ch) { const cx = Math.round((b.cx - b.x) / 2 + w / 2), cy = Math.round((b.cy + 8 - b.y) / 2 + h / 2); pm.rect(clamp(cx, 1, w - 4), clamp(cy, 1, h - 5), 3, 4, hexc('#6a4a3a')); pm.rect(clamp(cx, 1, w - 4), clamp(cy, 1, h - 5), 3, 1, hexc('#2a1e18')); }
    }
    if (st === 'dmg' || st === 'rubble') {
      const holes = b.holes.length ? b.holes : [[w * .2, -h * .1]];
      for (const [hx, hy] of holes) { const cx = w / 2 + hx, cy = h / 2 + hy, r = st === 'rubble' ? 0 : 2.5 + hash2(cx | 0, cy | 0, 5) * 2.5;
        for (let y = -6; y <= 6; y++) for (let x = -7; x <= 7; x++) { const X = Math.round(cx + x), Y = Math.round(cy + y); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const d = Math.hypot(x, y * 1.2);
          if (d < r) pm.set(X, Y, (X + Y) % 3 === 0 ? hexc('#6a4a2a') : hexc('#1e1812'));   // the hole, rafters showing across it
          else if (d < r + 3 && hash2(X, Y, 9) > .35) pm.set(X, Y, cdark(pm.get(X, Y), .45)); } }   // scorched edges
    }
    if (st === 'rubble') {   // a low heap of brick, plaster, roof tiles and timber inside the broken stumps of the walls
      const out = new PM(w, h + 5), base = b.c || hexc('#8a3a2a'), wc = this.wall(SN), H = h + 3, seed = Math.round(b.x * 7 + b.y);
      const cols = [cdark(base, .1), cdark(base, .35), cdark(wc, .15), cdark(wc, .4), hexc('#5a3a22'), hexc('#3e3833')];
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {   /* wall stumps: runs of wall along the old outline, with gaps */
        if (x > 0 && x < w - 1 && y > 0 && y < H - 1) continue; if (hash2((x / 4) | 0, (y / 4) | 0, seed) < .35) continue;
        out.set(x, y, cdark(wc, hash2(x, y, seed + 1) > .5 ? .2 : .35));
      }
      for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < w - 1; x += 2) {   /* the heap: chunks thick in the middle, thinning to the walls */
        const e = Math.hypot((x - w / 2) / (w / 2), (y - H / 2) / (H / 2)), n = hash2(x, y, seed + 2);
        if (n > 1.15 - e * .9) continue;
        const c = e < .45 && n < .25 ? hexc('#2a2420') : cols[Math.floor(hash2(x, y, seed + 3) * cols.length)];
        out.set(x, y, c); out.set(x + 1, y, cdark(c, .1)); out.set(x, y + 1, cdark(c, .2)); if (n > .3) out.set(x + 1, y + 1, cdark(c, .3));
      }
      for (let k = 0; k < Math.max(2, w / 8); k++) { const x0 = hash2(k, 1, seed) * w, y0 = hash2(k, 2, seed) * H, a = hash2(k, 3, seed) * 3; for (let t = 0; t < 7; t++) out.set(Math.round(x0 + Math.cos(a) * t), Math.round(y0 + Math.sin(a) * t * .6), hexc('#6a4a2a')); }   /* charred beams */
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
      if (b.st !== 'rubble') { c.fillStyle = 'rgba(8,10,6,.32)'; c.fillRect(x + 4, y + 4, img.width, img.height - 2); }
      c.drawImage(img, x, y);
    } });
  },
};
// every explosion in the game goes through FX.explode (set up once FX exists), as for the civilians
if (typeof FX !== 'undefined' && !FX.__bld) { const ex0 = FX.explode; FX.explode = function (x, y, s, o) { try { BLD.blast(x, y, s, o); } catch (e) { } return ex0.apply(this, arguments); }; FX.__bld = true; }
