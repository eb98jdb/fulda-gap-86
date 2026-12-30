// ---------------------------------------------------------------------------
// BURNING TREES
// ---------------------------------------------------------------------------
const TF = {
  burning: [],
  near(x, y, R) { const out = [], G0 = TERRAIN.treeGrid; if (!G0) return out; const x0 = Math.floor((x - R) / 64), x1 = Math.floor((x + R) / 64), y0 = Math.floor((y - R) / 64), y1 = Math.floor((y + R) / 64); for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const L = G0.get(i + ',' + j); if (L) for (const t of L) if (dist(t.x, t.y, x, y) < R + t.r) out.push(t); } return out; },
  ignite(x, y, p) {
    if (!TERRAIN.trees || this.burning.length > 30) return;
    const wet = clamp(WXV.rain, 0, 1);
    for (const t of this.near(x, y, 16 + 22 * p)) { if (t.burnt || t.burn) continue; if (Math.random() < (.22 + .18 * p) * (1 - wet * .75)) this.start(t); }
  },
  start(t) {
    t.burn = rand(14, 26); t.bt = 0; this.burning.push(t);
    if (Math.random() < .5) RADIO.say('scout', pick([`Treeline is burning ${placeName(t.x, t.y)}.`, `Woods on fire ${placeName(t.x, t.y)}, smoke drifting across the road.`]), { key: 'treefire', gap: 40, pri: 0 });
  },
  reset() { this.burning = []; if (TERRAIN.trees) for (const t of TERRAIN.trees) { t.burn = 0; t.bt = 0; t.burnt = false; t.felled = false; t.stump = false; } },
  update(dt) {
    const wet = clamp(WXV.rain, 0, 1);
    for (const t of this.burning) {
      t.bt += dt * (1 + wet * 1.5); t.emit -= dt;
      const f = t.bt / t.burn, hot = f < .75;
      if (t.emit <= 0) {
        t.emit = .06;
        if (hot) { const a = Math.random() * TAU, r = Math.random() * t.r * .8; FX.blob(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r * .8, RAMP.fire, rand(1, 2.5) + t.r / 10, 1, rand(.35, .7), { vz: rand(20, 40), z: 4, ri: randi(0, 3), vx: 3 }); }
        if (Math.random() < .55) FX.blob(t.x + rand(-4, 4), t.y + rand(-3, 3), hot ? RAMP.smoke : RAMP.smokeL, 2, rand(6, 10) + t.r / 6, rand(3.5, 6), { z: 8, vz: rand(14, 24), vx: rand(8, 14), drag: .25, a: hot ? .8 : .5, fadeIn: true });
      }
      if (hot && Math.random() < dt * 20) FX.light(t.x, t.y, 40 + t.r * 3, .12, 'warm', rand(.4, .7));
      if (hot && Math.random() < dt * .25 * (1 - wet)) { const n = this.near(t.x, t.y, t.r + 22).filter(o => !o.burn && !o.burnt); if (n.length) this.start(pick(n)); }
      if (hot && Math.random() < dt * .4) AU.noiseHit({ x: t.x, f: 2500, q: .6, dec: .04, gain: .05, rev: .2 });
      if (t.bt >= t.burn) { t.burnt = true; t.burn = 0; this.char(t); }
    }
    this.burning = this.burning.filter(t => !t.burnt);
  },
  char(t) {
    const c = FX.dctx, cx = t.x / 2, cy = t.y / 2, R = t.r / 2 + .5;
    for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R); i <= R; i++) {
      const d = Math.hypot(i, j) / R; if (d > 1.05) continue; const h = hash2(Math.floor(cx + i), Math.floor(cy + j), 9);
      c.fillStyle = h > .96 ? 'rgba(200,80,30,.8)' : h > .6 ? 'rgba(20,16,12,.88)' : h > .25 ? 'rgba(42,34,28,.85)' : 'rgba(64,54,44,.75)';
      c.fillRect(Math.floor(cx + i), Math.floor(cy + j), 1, 1);
    }
    c.fillStyle = 'rgba(14,12,10,.9)'; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; pline(c, cx, cy, cx + Math.cos(a) * R * .8, cy + Math.sin(a) * R * .8, 'rgba(14,12,10,.9)'); }
    HD.touch(cx, cy, R + 2);   /* close up, the tree itself is painted again, charred */
  },
};
// ---------------------------------------------------------------------------
// FOG OF WAR, SATELLITE PASS, THERMAL SIGHTS
// ---------------------------------------------------------------------------
const FOW = {
  C: 16, gw: Math.ceil(WW / 16), gh: Math.ceil(WH / 16), on: true, tick: 0,
  init() { this.vis = new Uint8Array(this.gw * this.gh); this.cur = new Float32Array(this.gw * this.gh).fill(1); this.cv = mkCanvas(this.gw, this.gh); this.cx = this.cv.getContext('2d'); this.img = this.cx.createImageData(this.gw, this.gh); },
  reset() { if (this.cur) this.cur.fill(1); },
  mul() { if (G.thermT > 0) return 1.5; return { clear: 1, overcast: .95, rain: .87, fog: .62, storm: .78, snow: .85, blizzard: .55, night: isNightMission() ? .5 : .55 }[G.wx] || 1; },
  mark(x, y, r) { const C = this.C, gw = this.gw, gh = this.gh, x0 = Math.max(0, Math.floor((x - r) / C)), x1 = Math.min(gw - 1, Math.floor((x + r) / C)), y0 = Math.max(0, Math.floor((y - r) / C)), y1 = Math.min(gh - 1, Math.floor((y + r) / C)); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = (i + .5) * C - x, dy = (j + .5) * C - y; if (dx * dx + dy * dy <= r * r) this.vis[j * gw + i] = 1; } },
  visAt(x, y) { if (!this.on || G.satT > 0) return true; const i = Math.floor(x / this.C), j = Math.floor(y / this.C); if (i < 0 || j < 0 || i >= this.gw || j >= this.gh) return false; return this.vis[j * this.gw + i] === 1; },
  vision(t) { return isSup(t) ? 190 : t.type === 'ce' ? 200 : t.branch === 'C' && t.type !== 'arty' ? heavyVision(t) : t.type === 'trench' ? 170 : t.type === 'arty' ? 190 : t.type === 'aa' ? (t.branch === 'B' ? 320 : t.branch === 'A' ? 250 : 260) : t.branch === 'A' ? 250 : 230; },
  update(dt) {
    if (!this.vis) this.init();
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = .1; this.vis.fill(0); const m = this.mul();
      for (const t of G.towers) { this.mark(t.x, t.y, this.vision(t) * (t.sCp ? SUP.cp.see : 1) * (t.st.milan && t.st.milan.night ? Math.max(1, m) : cpWx(t, m))); for (const so of t.soldiers) if (so.alive) this.mark(so.x, so.y, 110 * m); }
      for (const q of G.squads) for (const so of q.soldiers) if (so.alive) this.mark(so.x, so.y, (so.z > 0 ? 200 : 130) * m);
      for (const op of FOW_OPS) this.mark(op[0], op[1], op[2] * m);
      opaVision((x, y, r) => this.mark(x, y, r * m));
      for (const j of G.jeeps || []) if (j.alive) this.mark(j.x, j.y, 180 * m);
      for (const S of G.ships || []) this.mark(S.x, S.y, 240 * m);
      for (const e of G.enemies) if (e.sub && e.alive && !subDeep(e)) this.mark(e.x, e.y, 130); for (const o of [G.uboat, G.la]) if (o && o.d < .9) this.mark(o.x, o.y, 150);   // the coast watch have it in their glasses
      if (G.wx === 'night') nightVision((x, y, r) => this.mark(x, y, r));
      for (const a of G.air) if (a.k !== 'an12' && !a.enemy && a.x !== undefined) this.mark(a.x, a.y, a.k === 'kiowa' && a.st === 'hover' ? KIOWA.see * Math.max(.7, m) : 210);   // the Kiowa's heat sight sees by night too
      if (G.lynxTeam && lynxOut(G.lynxTeam)) this.mark(G.lynxTeam.x, G.lynxTeam.y, LYNX.milan.range * m);
      if (G.asat && G.asat.jet) this.mark(G.asat.jet.x, G.asat.jet.y, 210);
      if (G.satScan >= 0) { const sx = G.satScan * WW; for (let j = 0; j < this.gh; j++) for (let i = 0; i < this.gw; i++) if ((i + .5) * this.C < sx) this.vis[j * this.gw + i] = 1; }
      if (G.satT > 0 && G.satScan < 0) this.vis.fill(1);
      for (const e of G.enemies) e.vis = this.visAt(e.x, e.y) || !!e.lun || (G.tr1T > 0 && !e.air && e.def.r > 6); // the TR-1's radar maps every vehicle
      for (const e of G.enemies) if (e.sub) e.vis = !subDeep(e); else if (e.halo || e.shown > G.t) e.vis = true; // a 40-metre helicopter with a 32-metre rotor is seen for miles
    }
    // ease the overlay so the fog rolls rather than snaps
    const k = Math.min(1, dt * 5); for (let i = 0; i < this.cur.length; i++) this.cur[i] += ((this.vis[i] ? 0 : 1) - this.cur[i]) * k;
  },
  draw(c) {
    if (!this.on || !this.vis) return;
    const d = this.img.data, th = G.thermT > 0, a0 = WINTER && !th ? 120 : 158, cr = th ? 8 : WINTER ? 46 : 10, cg = th ? 30 : WINTER ? 56 : 14, cb = th ? 14 : WINTER ? 74 : 20;
    for (let i = 0; i < this.cur.length; i++) { const a = this.cur[i] * a0, o = i * 4; d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = a; }
    this.cx.putImageData(this.img, 0, 0);
    c.imageSmoothingEnabled = true; c.drawImage(this.cv, 0, 0, this.gw, this.gh, 0, 0, this.gw * this.C / 2, this.gh * this.C / 2); c.imageSmoothingEnabled = false;
    // dithered fringe so the edge reads as pixel art
    if (G.satScan >= 0 && abLv('sat') > 1) { /* the satellite's sweep line; the SR-71 is its own marker */ const x = Math.round(G.satScan * PW); c.fillStyle = 'rgba(120,255,150,.55)'; c.fillRect(x, 0, 1, PH); c.fillStyle = 'rgba(120,255,150,.2)'; c.fillRect(x - 3, 0, 3, PH); for (let y = 0; y < PH; y += 6) c.fillRect(x - 10, y, 10, 1); }
  },
};
// observation posts: Point Alpha, the southern crossing, and Blackhorse HQ on the Frankfurt road

