// ---------------------------------------------------------------------------
// AMBIENT LIFE: cattle, crows, windmill, troop trains, flags, wet roads
// ---------------------------------------------------------------------------
const AMB = {
  cows: [], animals: [], birds: [], feathers: [], train: null, trainT: 25, mill: 0, chatT: 0,
  init() {
    this.animals = []; this.birds = []; this.feathers = []; this.train = null; this.trainT = 20; this.cows = this.animals;
    const th = TERRAIN.theme, winter = th === 'winter', heath = th === 'heath';
    const herd = (kind, x, y, n, spread = 40) => { for (let i = 0; i < n; i++) this.add(kind, x + rand(-spread, spread), y + rand(-spread * .75, spread * .75), x, y); };
    // grazing herds on the pastures
    for (const [px, py] of TERRAIN.pastures) {
      const r = Math.random(), kind = heath ? (r < .8 ? 'sheep' : 'cow') : r < .58 ? 'cow' : r < .84 ? 'sheep' : 'horse';
      herd(kind, px, py, kind === 'sheep' ? randi(10, 16) : kind === 'horse' ? randi(2, 4) : randi(5, 8));
    }
    if (winter) { const near = TERRAIN.houses.filter((h, i) => i % 5 === 0).slice(0, 2); for (const [hx, hy] of near) herd('cow', hx + rand(-40, 40), hy + 40, randi(2, 4), 18); }
    // farmyards: isolated houses get poultry and pigs; dense clusters are towns with pigeons
    const H = TERRAIN.houses, dens = H.map(h => H.filter(o => dist(o[0], o[1], h[0], h[1]) < 90).length);
    const farms = H.filter((h, i) => dens[i] <= 3), town = H.filter((h, i) => dens[i] >= 5);
    const pickN = (arr, n) => arr.slice().sort(() => Math.random() - .5).slice(0, n);
    for (const [hx, hy] of pickN(farms, 4)) {
      herd('chicken', hx + rand(-14, 14), hy + 18, randi(winter ? 2 : 4, winter ? 4 : 8), 14);
      if (Math.random() < .45) herd('pig', hx + rand(-20, 20), hy + 26, randi(1, 3), 10);
      if (Math.random() < .35 && !winter) herd('goose', hx + rand(-20, 20), hy + 24, randi(3, 5), 12);
    }
    // deer and wild boar along the woods
    const T = TERRAIN.trees || [], edge = T.filter((t, i) => i % 7 === 0 && T.filter(o => dist(o.x, o.y, t.x, t.y) < 60).length >= 4 && nearestRoad(t.x, t.y).d > 90);
    const woody = MAP.forest || winter;
    for (const t of pickN(edge, woody ? 3 : (Math.random() < .7 ? 1 : 0))) herd('deer', t.x + rand(-20, 20), t.y + rand(20, 40), randi(3, 6), 22);
    for (const t of pickN(edge, woody ? 2 : (Math.random() < .3 ? 1 : 0))) herd('boar', t.x + rand(-20, 20), t.y + rand(10, 30), randi(3, 5), 14);
    // birds: crows on perches, ducks on the river, pigeons in the towns
    for (const [px, py] of TERRAIN.perches) this.flock('crow', px, py, randi(5, 10), true);
    if (RIVERP && !winter) for (let k = 0; k < 2; k++) { const q = pathAt(RIVERP, RIVERP.len * rand(.15, .85)); if (q.y > 30 && q.y < WH - 30) this.flock('duck', q.x, q.y, randi(4, 6), true, 6); }
    for (const [hx, hy] of pickN(town, 2)) this.flock('pigeon', hx, hy, randi(8, 14), true, 14);
    // something circling high over the valley
    if (!winter || Math.random() < .5) this.birds.push({ kind: 'buzzard', x: rand(300, WW - 300), y: rand(200, WH - 200), z: 120, st: 'soar', ph: rand(0, TAU), cx: 0, cy: 0, t: 0, alive: true });
    for (const b of this.birds) if (b.kind === 'buzzard') { b.cx = b.x; b.cy = b.y; }
  },
  add(kind, x, y, hx, hy) {
    const P = FAUNA[kind]; x = clamp(x, 20, WW - 60); y = clamp(y, 20, WH - 30);
    if (nearestRoad(x, y).d < 34) return; if (wetD(x, y) < 22) return;
    this.animals.push({ kind, x, y, hx, hy, ang: rand(0, TAU), st: 'graze', t: rand(0, 4), v: 0, alive: true, var: Math.random(), walk: rand(0, 6), z: 0, vz: 0 });
  },
  flock(kind, x, y, n, sit, spread = 18) { for (let i = 0; i < n; i++) this.birds.push({ kind, x: x + rand(-spread, spread), y: y + rand(-spread * .66, spread * .66), z: sit ? 0 : rand(30, 60), vx: 0, vy: 0, st: sit ? 'sit' : 'fly', t: rand(0, 3), ph: rand(0, TAU), hx: x, hy: y, alive: true, home: [x, y] }); },
  // something loud happened at x,y with power p: animals bolt, the unlucky ones die
  scare(x, y, p, kill = true) {
    const R = 140 + 80 * p, KR = kill ? 18 + 20 * p : 0, heard = {};
    for (const a of this.animals) {
      if (!a.alive) continue; const d = dist(a.x, a.y, x, y);
      if (d < KR) { this.kill(a, x, y, p); continue; }
      if (d < R) { this.startle(a, x, y, p); if (!heard[a.kind] || d < heard[a.kind].d) heard[a.kind] = { d, a }; }
    }
    for (const b of this.birds) {
      if (!b.alive || b.kind === 'buzzard') continue; const d = dist(b.x, b.y, x, y);
      if (d < KR * (b.z > 4 ? .8 : 1)) { this.killBird(b, x, y, p); continue; }
      if (b.st === 'sit' && d < R * 1.6) { this.lift(b, x, y); if (!heard[b.kind] || d < heard[b.kind].d) heard[b.kind] = { d, a: b }; }
    }
    for (const k in heard) if (Math.random() < .8) AU.animal(k, heard[k].a.x);
  },
  strafe(x, y) { // cannon rounds walking across a field
    for (const a of this.animals) { if (!a.alive) continue; const d = dist(a.x, a.y, x, y); if (d < 9) this.kill(a, x, y, .2); else if (d < 120 && a.st !== 'flee') { this.startle(a, x, y, .5); if (Math.random() < .3) AU.animal(a.kind, a.x); } }
    for (const b of this.birds) if (b.alive && b.st === 'sit' && dist(b.x, b.y, x, y) < 160) { this.lift(b, x, y); if (Math.random() < .2) AU.animal(b.kind, b.x); }
  },
  startle(a, x, y, p) {
    const P = FAUNA[a.kind]; a.st = 'flee'; a.t = rand(P.flee[0], P.flee[1]) * (.8 + p * .2);
    a.ang = Math.atan2(a.y - y, a.x - x) + rand(-.5, .5); a.v = P.run * rand(.85, 1.15); a.from = [x, y];
    if (P.hop) a.vz = rand(30, 60);
  },
  lift(b, x, y) { b.st = 'fly'; const a = Math.atan2(b.y - y, b.x - x) + rand(-.6, .6), v = b.kind === 'duck' ? rand(80, 120) : rand(70, 110); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.t = rand(5, 9); },
  kill(a, x, y, p) {
    a.alive = false; a.st = 'dead'; a.deadT = 0; a.ang = Math.atan2(a.y - y, a.x - x);
    const P = FAUNA[a.kind]; if (p > .3 && x !== undefined) { const f = Math.min(30, 40 * p / Math.max(10, dist(a.x, a.y, x, y))); a.x += Math.cos(a.ang) * f; a.y += Math.sin(a.ang) * f; }
    if (P.feather) this.puff(a.x, a.y, 4, 10, P.cols[0]);
    if (Math.random() < .5) AU.animal(a.kind, a.x, true);
    const dead = this.animals.filter(o => !o.alive); if (dead.length > 80) this.animals.splice(this.animals.indexOf(dead[0]), 1);
  },
  killBird(b, x, y, p) { b.alive = false; b.st = 'fall'; b.vx = (b.x - x) * .5; b.vy = (b.y - y) * .5; this.puff(b.x, b.y, b.z, 8, FAUNA[b.kind].cols[0]); },
  puff(x, y, z, n, col) { for (let i = 0; i < n; i++) this.feathers.push({ x, y, z: z + rand(0, 6), vx: rand(-40, 40), vy: rand(-30, 30), vz: rand(10, 50), life: rand(1.5, 3), col: Math.random() < .6 ? col : '#d8d4c8', sw: rand(0, TAU) }); },
  // vehicles and troops close by
  nearUnits(dt) {
    this.nT = (this.nT || 0) - dt; if (this.nT > 0 || !G || SCREEN !== 'play') return; this.nT = .1;
    for (const e of G.enemies) {
      if (!e.alive || e.air) continue; const veh = e.arm >= 1, R = veh ? 75 : 45;
      for (const a of this.animals) {
        if (!a.alive) continue; const d = dist(a.x, a.y, e.x, e.y); if (d > R) continue;
        if (veh && d < e.r * .55 + 4) { this.kill(a, e.x - Math.cos(e.ang) * 20, e.y - Math.sin(e.ang) * 20, .2); this.chat(a, 'run'); continue; }
        if (a.st !== 'flee') { this.startle(a, e.x, e.y, .3); if (Math.random() < .25) AU.animal(a.kind, a.x); }
      }
      for (const b of this.birds) if (b.alive && b.st === 'sit' && dist(b.x, b.y, e.x, e.y) < R * 1.3) { this.lift(b, e.x, e.y); if (Math.random() < .2) AU.animal(b.kind, b.x); }
    }
  },
  chat(a, why) {
    if (!G || SCREEN !== 'play' || G.t < this.chatT || Math.random() < .5) return; this.chatT = G.t + 70;
    const n = { cow: 'a cow', sheep: 'a sheep', horse: 'a horse', pig: 'a pig', chicken: 'a chicken', goose: 'a goose', deer: 'a deer', boar: 'a boar' }[a.kind] || 'something';
    RADIO.say('scout', pick([`Their lead tank just ran over ${n} ${placeName(a.x, a.y)}. They are not stopping for anything.`, `Column flattened ${n} on the road. Poor thing never had a chance.`]), { key: 'animal', gap: 60, pri: 0 });
  },
  update(dt) {
    this.mill += dt * (1.2 + WXV.storm * 2 + WXV.rain * .5);
    this.nearUnits(dt);
    let herdFlee = 0, herdAt = null;
    for (const a of this.animals) {
      const P = FAUNA[a.kind];
      if (!a.alive) { a.deadT += dt; continue; }
      a.t -= dt; if (a.vz || a.z > 0) { a.vz -= 240 * dt; a.z = Math.max(0, a.z + a.vz * dt); if (a.z === 0) a.vz = 0; }
      if (a.st === 'flee') {
        if (P.zig && Math.random() < dt * 4) a.ang += rand(-1.2, 1.2);
        if (P.herd) { let cx = 0, cy = 0, n = 0; for (const o of this.animals) if (o !== a && o.alive && o.kind === a.kind && o.st === 'flee' && Math.abs(o.x - a.x) < 60 && Math.abs(o.y - a.y) < 60) { cx += Math.cos(o.ang); cy += Math.sin(o.ang); n++; } if (n) a.ang = turnTo(a.ang, Math.atan2(cy, cx), dt * 2); }
        if (P.hop && a.z === 0 && Math.random() < dt * 3) a.vz = rand(25, 45);
        a.x += Math.cos(a.ang) * a.v * dt; a.y += Math.sin(a.ang) * a.v * dt; a.walk += a.v * dt;
        if (P.herd) { herdFlee++; herdAt = a; }
        if (a.t <= 0) { a.st = 'graze'; a.t = rand(2, 5); a.hx = a.x; a.hy = a.y; }
      } else if (a.st === 'walk') { a.x += Math.cos(a.ang) * P.walk * dt; a.y += Math.sin(a.ang) * P.walk * dt; a.walk += P.walk * dt; if (a.t <= 0) { a.st = 'graze'; a.t = rand(3, 8); } }
      else if (a.t <= 0) { a.st = 'walk'; a.t = rand(1, 3.5); a.ang = dist(a.x, a.y, a.hx, a.hy) > P.roam ? Math.atan2(a.hy - a.y, a.hx - a.x) : rand(0, TAU); if (Math.random() < P.chatter * .05 && SCREEN === 'play') AU.animal(a.kind, a.x, false, .35); }
      // stay off the roads and out of the river unless bolting
      a.rc = (a.rc || Math.random() * .4) - dt;
      if (a.rc <= 0) { a.rc = .4; const nr = nearestRoad(a.x, a.y); a.road = nr.d < 28 ? nr : null; a.wet = RIVERP && !P.swim ? nearestOnPath(RIVERP, a.x, a.y) : null; if (a.wet && a.wet.d > 18) a.wet = null; }
      if (a.st !== 'flee') { if (a.road) { const k = Math.atan2(a.y - a.road.y, a.x - a.road.x); a.x += Math.cos(k) * 18 * dt; a.y += Math.sin(k) * 18 * dt; } }
      if (a.wet) { const k = Math.atan2(a.y - a.wet.y, a.x - a.wet.x); a.x += Math.cos(k) * 30 * dt; a.y += Math.sin(k) * 30 * dt; if (a.st === 'flee') a.ang = turnTo(a.ang, k, dt * 4); }
      if (a.x < 14 || a.x > WW - 14 || a.y < 14 || a.y > WH - 14) { a.ang = Math.atan2(WH / 2 - a.y, WW / 2 - a.x); a.x = clamp(a.x, 14, WW - 14); a.y = clamp(a.y, 14, WH - 14); }
    }
    if (herdFlee >= 4 && SCREEN === 'play' && G && G.t > this.chatT && Math.random() < dt * .3 && herdAt.road) { this.chatT = G.t + 80; RADIO.say('scout', pick([`Cattle stampeding across the road ${placeName(herdAt.x, herdAt.y)}.`, `Livestock bolting all over the fields ${placeName(herdAt.x, herdAt.y)}. Farmers will not be happy.`]), { key: 'herd', gap: 80, pri: 0 }); }
    for (const b of this.birds) {
      b.ph += dt * 14;
      if (b.kind === 'buzzard') { b.t += dt * .25; b.x = b.cx + Math.cos(b.t) * 90; b.y = b.cy + Math.sin(b.t) * 60; if (Math.random() < dt * .03 && SCREEN === 'play') AU.animal('buzzard', b.x, false, .5); continue; }
      if (b.st === 'fall') { b.z -= 70 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.z <= 0) { b.z = 0; b.st = 'dead'; } continue; }
      if (b.st === 'dead') continue;
      if (b.st === 'fly') {
        b.t -= dt; b.z = Math.min(b.kind === 'duck' ? 50 : 70, b.z + 40 * dt); b.x += b.vx * dt; b.y += b.vy * dt;
        b.vx += Math.sin(b.ph * .05 + b.hx) * 10 * dt; b.vy += Math.cos(b.ph * .05 + b.hy) * 10 * dt;
        if (b.x < -40 || b.x > WW + 40 || b.y < -40 || b.y > WH + 40) { b.vx = -b.vx; b.vy = -b.vy; }
        if (b.t <= 0) { b.st = 'land'; const p = b.kind === 'crow' ? pick(TERRAIN.perches) : b.home; b.hx = p[0] + rand(-16, 16); b.hy = p[1] + rand(-10, 10); }
      } else if (b.st === 'land') {
        const a = Math.atan2(b.hy - b.y, b.hx - b.x), d = dist(b.x, b.y, b.hx, b.hy); b.x += Math.cos(a) * Math.min(d, 90 * dt); b.y += Math.sin(a) * Math.min(d, 90 * dt);
        if (d < 40) b.z = Math.max(0, b.z - 40 * dt); if (d < 2 && b.z <= 0) { b.st = 'sit'; b.t = rand(1, 4); }
      } else { b.t -= dt; if (b.t <= 0) { b.t = rand(.5, 3); const s = b.kind === 'duck' ? 4 : 2; b.x += rand(-s, s); b.y += rand(-1, 1); if (b.kind === 'duck' && Math.random() < .04 && SCREEN === 'play') AU.animal('duck', b.x, false, .3); } }
    }
    for (const f of this.feathers) { f.life -= dt; f.sw += dt * 5; f.x += (f.vx + Math.sin(f.sw) * 10) * dt; f.y += f.vy * dt; f.vx *= .97; f.vy *= .97; f.vz = Math.max(-12, f.vz - 60 * dt); f.z = Math.max(0, f.z + f.vz * dt); }
    this.feathers = this.feathers.filter(f => f.life > 0);
    // occasional Soviet military train along the southern line, westbound from the border, carrying the
    // vehicles this mission's waves will throw at you
    if (!this.train) { if (!TERRAIN.rail) return; this.trainT -= dt; if (this.trainT <= 0) { this.train = { x: WW + 260, v: rand(55, 75), load: this.trainLoad() }; this.trainT = rand(40, 70); this.trainSay(this.train); } }
    else { this.train.x -= this.train.v * dt; if (this.train.x < -this.train.load.length * 46 - 60) this.train = null; else if (Math.random() < dt * 8) FX.blob(this.train.x - 6, railY(clamp(Math.floor((this.train.x - 6) / 2), 0, PW - 1)) * 2, RAMP.smoke, 1, 3, 1.4, { vz: 14, vx: 10, a: .5 }); }
  },
  // what's on the train: the mission's own ground vehicles, in proportion, plus boxcars if riflemen are coming
  trainLoad() {
    const n = {}; let inf = 0;
    for (const w of (typeof WAVES !== 'undefined' && WAVES) || []) for (const g of w) { const k = g[1], D = EDEF[k]; if (!D) continue; if (D.air) continue; if (D.r <= 6 || k === 'eng') { inf += g[2]; continue; } if (D.boss || !SPR[k] || !SPR[k].hull) continue; n[k] = (n[k] || 0) + g[2]; }
    const ks = Object.keys(n), tot = ks.reduce((a, k) => a + n[k], 0), out = [];
    const cars = 8 - (inf ? 2 : 0);
    if (tot) for (let i = 0; i < cars; i++) { let r = Math.random() * tot; for (const k of ks) { r -= n[k]; if (r <= 0) { out.push(k); break; } } }
    out.sort((a, b) => (EDEF[b].hp || 0) - (EDEF[a].hp || 0));
    if (inf) { out.splice(1, 0, 'troops'); out.push('troops'); }
    if (!out.length) out.push('troops', 'troops', 'troops');
    return out;
  },
  trainSay(T) {
    if (!G || SCREEN !== 'play' || Math.random() < .5) return;
    const v = T.load.find(k => k !== 'troops'), nm = v ? (PLURAL[v] || EDEF[v].name + 's') : 'troops';
    RADIO.say('scout', pick([`Rail traffic from the east on the southern line. Flatcars loaded with ${nm}.`, `Soviet train on the railway, westbound. I count ${nm} on the flatcars. That is what is coming for us.`, `Military train crossing the south of the sector. ${nm.charAt(0).toUpperCase() + nm.slice(1)} on board.`]), { key: 'train', gap: 60, pri: 0 });
  },
  drawGround(c) {
    // wet roads
    if (WXV.rain > .05) {
      c.globalAlpha = clamp(WXV.rain, 0, 1) * .55;
      for (const [x, y, w] of TERRAIN.puddles) { c.fillStyle = '#8a9aa8'; c.fillRect(x - (w >> 1), y, w, 1); c.fillStyle = '#b8c8d4'; if (Math.sin(G.t * 3 + x) > .7) c.fillRect(x, y, 1, 1); }
      c.globalAlpha = 1;
    }
    for (const a of this.animals) drawAnimal(c, a);
    // windmill sails
    if (TERRAIN.windmill) {
      const [wx0, wy0] = TERRAIN.windmill, x = wx0 / 2, y = wy0 / 2 - 2;
      for (let i = 0; i < 4; i++) { const a = this.mill + i * Math.PI / 2, ex = x + Math.cos(a) * 9, ey = y + Math.sin(a) * 9 * .8; pline(c, x, y, ex, ey, '#5a4630'); const px = -Math.sin(a), py = Math.cos(a) * .8; pline(c, x + Math.cos(a) * 3 + px * 1.5, y + Math.sin(a) * 2.4 + py * 1.5, ex + px * 1.5, ey + py * 1.5, '#d8d0bc'); }
      c.fillStyle = '#3a2a20'; c.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    // Soviet military train: locomotive at the west end, flatcars with this mission's armour, boxcars for the riflemen
    if (this.train) {
      const T = this.train, L = T.load;
      for (let i = 0; i <= L.length; i++) {
        const lx = T.x + i * 46, px = Math.floor(lx / 2); if (px < -20 || px > PW + 20) continue; const y = railY(clamp(px, 0, PW - 1));
        const HT = HDS && HDA.units && HDA.units.img.loco;   /* HD: Blender locomotive and wagons */
        if (HT) {
          const k = L[i - 1], img = HDA.units.img[i === 0 ? 'loco' : k === 'troops' ? 'boxcar' : 'flatcar'];
          c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(px - 10, y - 1.2, 22, 4.6); drawImgC(c, img, px * 2, y * 2);
          const S = i && k !== 'troops' && SPR[k]; if (S) { drawRot(c, S.hull, px, y - .6, Math.PI); if (S.tur) drawRot(c, S.tur, px + (S.tox ? -S.tox : 0), y - .6, Math.PI); }
          continue;
        }
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(px - 10, y - 1, 22, 5);
        if (i === 0) { c.fillStyle = '#2e3a2a'; c.fillRect(px - 11, y - 3, 22, 6); c.fillStyle = '#b02a1a'; c.fillRect(px - 11, y - 3, 2, 6); c.fillStyle = '#ffd040'; c.fillRect(px - 11, y - 1, 1, 2); c.fillStyle = '#1a2018'; c.fillRect(px - 5, y - 2, 8, 4); c.fillStyle = '#3e4a38'; c.fillRect(px + 4, y - 2, 6, 4); c.fillStyle = '#d02a1a'; c.fillRect(px + 6, y - 1, 2, 2); continue; }
        const k = L[i - 1];
        if (k === 'troops') { c.fillStyle = '#5a4a36'; c.fillRect(px - 11, y - 3, 22, 6); c.fillStyle = '#3e3326'; for (let j = -10; j < 11; j += 3) c.fillRect(px + j, y - 3, 1, 6); c.fillStyle = '#6a5a44'; c.fillRect(px - 11, y - 3, 22, 1); continue; }
        c.fillStyle = '#3a3226'; c.fillRect(px - 11, y - 2, 22, 4); c.fillStyle = '#2a241c'; c.fillRect(px - 11, y + 1, 22, 1);
        const S = SPR[k]; if (!S) continue; drawRot(c, S.hull, px, y, Math.PI); if (S.tur) drawRot(c, S.tur, px + (S.tox ? -S.tox : 0), y, Math.PI);
      }
    }
  },
  drawAir(c) {
    if (HDS) { drawBirdsHD(c, this.birds, this.feathers); return; }
    for (const b of this.birds) {
      const P = FAUNA[b.kind], x = Math.round(b.x / 2), y = Math.round((b.y - b.z) / 2);
      if (b.st === 'dead') { c.fillStyle = P.cols[0]; c.fillRect(x, y, 2, 1); continue; }
      if (b.z > 2) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(Math.round(b.x / 2 + b.z * .15), Math.round(b.y / 2 + b.z * .2), b.kind === 'buzzard' ? 4 : 2, 1); }
      c.fillStyle = P.cols[0];
      if (b.kind === 'buzzard') { const fl = Math.sin(b.ph * .1) > .9; c.fillRect(x - 3, y + (fl ? -1 : 0), 3, 1); c.fillRect(x + 1, y + (fl ? -1 : 0), 3, 1); c.fillRect(x, y, 1, 2); continue; }
      if (b.st === 'sit') { c.fillRect(x, y, P.sz, 1); if (P.cols[1]) { c.fillStyle = P.cols[1]; c.fillRect(x + (b.kind === 'duck' ? 1 : 0), y - (b.kind === 'duck' ? 0 : 0), 1, 1); } }
      else if (b.st === 'fall') { c.fillRect(x, y, 1, 1); c.fillRect(x + 1, y + 1, 1, 1); }
      else if (Math.sin(b.ph) > 0) { c.fillRect(x - 1, y - 1, 1, 1); c.fillRect(x, y, 1, 1); c.fillRect(x + 1, y - 1, 1, 1); }
      else { c.fillRect(x - 1, y, 3, 1); }
    }
    for (const f of this.feathers) { c.globalAlpha = clamp(f.life, 0, 1); c.fillStyle = f.col; c.fillRect(Math.round(f.x / 2), Math.round((f.y - f.z) / 2), 1, 1); } c.globalAlpha = 1;
  },
};
// ---------------------------------------------------------------------------
// FAUNA: per-species look and behaviour
//   walk/run px/s, flee seconds, roam radius, herd = bolts as a group,
//   zig = scatters erratically, hop = flaps/bounds, chatter = idle calls
// ---------------------------------------------------------------------------
const FAUNA = {
  cow: { len: 4, w: 2, cols: ['#ece6d8', '#2a2420'], walk: 5, run: 34, flee: [2.5, 4], roam: 60, herd: true, chatter: .5 },
  sheep: { len: 3, w: 2, cols: ['#e8e2d2', '#2a2420'], walk: 6, run: 40, flee: [2, 3.5], roam: 50, herd: true, chatter: .7 },
  horse: { len: 4, w: 2, cols: ['#6a4228', '#2a1a10'], walk: 7, run: 70, flee: [3, 4.5], roam: 70, herd: true, chatter: .2 },
  pig: { len: 3, w: 2, cols: ['#e0a8a0', '#a86860'], walk: 5, run: 30, flee: [1.5, 3], roam: 25, chatter: .5 },
  chicken: { len: 1, w: 1, cols: ['#f0ece0', '#c83020'], walk: 8, run: 46, flee: [1, 2], roam: 22, zig: true, hop: true, feather: true, chatter: 1 },
  goose: { len: 2, w: 1, cols: ['#f2f0ea', '#e8a030'], walk: 6, run: 44, flee: [1.5, 3], roam: 26, hop: true, feather: true, chatter: .6 },
  deer: { len: 3, w: 1, cols: ['#8a5a32', '#f0e8d8'], walk: 6, run: 95, flee: [3, 5], roam: 50, herd: true, hop: true, chatter: .05 },
  boar: { len: 3, w: 2, cols: ['#3a3028', '#1a1612'], walk: 5, run: 55, flee: [2, 3.5], roam: 40, herd: true, chatter: .15 },
  crow: { sz: 1, cols: ['#141210'] }, pigeon: { sz: 1, cols: ['#8a8a94', '#5a6a70'] }, duck: { sz: 2, cols: ['#6a5a3a', '#2a6a3a'], swim: true },
  buzzard: { sz: 2, cols: ['#4a3a2a'] },
};
function drawAnimal(c, a) {
  if (HDS) { drawAnimalHD(c, a); return; }
  const P = FAUNA[a.kind], x = Math.round(a.x / 2), y = Math.round((a.y - (a.z || 0)) / 2);
  const ca = Math.cos(a.ang), sa = Math.sin(a.ang), dx = Math.abs(ca) > .4 ? Math.sign(ca) : 0, dy = Math.abs(sa) > .4 ? Math.sign(sa) : 0;
  const patch = a.kind === 'cow' && a.var < .65; let body = P.cols[0];
  if (a.kind === 'cow' && a.var >= .65) body = a.var > .85 ? '#3a3028' : '#8a5a36';
  if (a.kind === 'horse' && a.var > .7) body = a.var > .88 ? '#2a2420' : '#c8c0b0';
  if (a.kind === 'chicken' && a.var > .6) body = '#9a5a2a';
  if (!a.alive) {
    // lying on its side, legs up
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 1, y + 1, P.len + 1, 1);
    c.fillStyle = cmixHex(body, '#504840', .35); c.fillRect(x - (P.len >> 1), y, P.len, 1);
    if (P.len >= 3) { c.fillStyle = '#2a2420'; c.fillRect(x - (P.len >> 1), y - 1, 1, 1); c.fillRect(x + (P.len >> 1) - 1, y - 1, 1, 1); }
    return;
  }
  const L = P.len, run = a.st === 'flee' || a.st === 'walk', leg = run && Math.floor(a.walk / 3) % 2;
  if (!a.z) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - (L >> 1), y + P.w - 1 + 1, L + 1, 1); }
  else { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - (L >> 1), Math.round(a.y / 2) + 1, L, 1); }
  // body along the facing axis (top-down: horizontal-ish or vertical-ish)
  const vert = Math.abs(sa) > Math.abs(ca) * 1.3, bw = vert ? P.w : L, bh = vert ? L : P.w, x0 = x - (bw >> 1), y0 = y - (bh >> 1);
  c.fillStyle = body; c.fillRect(x0, y0, bw, bh);
  if (patch && L >= 3) { c.fillStyle = '#2a2420'; c.fillRect(x0 + (a.var * 10 | 0) % bw, y0, 1, 1); if (bw * bh > 4) c.fillRect(x0 + ((a.var * 37 | 0) % bw), y0 + bh - 1, 1, 1); }
  if (a.kind === 'deer') { c.fillStyle = P.cols[1]; c.fillRect(vert ? x0 : (dx > 0 ? x0 : x0 + bw - 1), vert ? (dy > 0 ? y0 : y0 + bh - 1) : y0, 1, 1); }
  // head
  if (L >= 2) { c.fillStyle = a.kind === 'cow' || a.kind === 'sheep' ? P.cols[1] : a.kind === 'goose' ? P.cols[1] : cmixHex(body, '#1a1612', .3); const hx = vert ? x0 + (bw >> 1) : (dx >= 0 ? x0 + bw : x0 - 1), hy = vert ? (dy >= 0 ? y0 + bh : y0 - 1) : y0; c.fillRect(hx, hy, 1, 1); }
  else if (a.kind === 'chicken') { c.fillStyle = P.cols[1]; c.fillRect(x + (dx || 1), y - 1, 1, 1); }
  // legs flicker when moving
  if (leg && L >= 3) { c.fillStyle = 'rgba(30,24,20,.8)'; c.fillRect(x0 + (vert ? 0 : 1), y0 + bh, 1, 1); }
}
/* HD: birds as small smooth shapes (wings beating as a V, sitting birds as ovals) */
function drawBirdsHD(c, birds, feathers) {
  c.lineCap = 'round';
  for (const b of birds) {
    const P = FAUNA[b.kind], x = b.x / 2, y = (b.y - b.z) / 2, big = b.kind === 'buzzard', w = big ? 3.2 : 1.4;
    if (b.st === 'dead') { c.fillStyle = P.cols[0]; c.beginPath(); c.ellipse(x, y, 1, .5, 0, 0, TAU); c.fill(); continue; }
    if (b.z > 2) { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(b.x / 2 + b.z * .15, b.y / 2 + b.z * .2, w * .8, w * .3, 0, 0, TAU); c.fill(); }
    c.fillStyle = c.strokeStyle = P.cols[0];
    if (b.st === 'sit') { c.beginPath(); c.ellipse(x, y, (P.sz || 1) * .6, .45, 0, 0, TAU); c.fill(); if (P.cols[1]) { c.fillStyle = P.cols[1]; c.beginPath(); c.arc(x + .5, y - .1, .3, 0, TAU); c.fill(); } continue; }
    const flap = big ? Math.sin(b.ph * .1) * .5 : Math.sin(b.ph) * .9;
    c.lineWidth = big ? .7 : .45; c.beginPath(); c.moveTo(x - w, y - flap); c.quadraticCurveTo(x - w * .4, y - .2, x, y); c.quadraticCurveTo(x + w * .4, y - .2, x + w, y - flap); c.stroke();
  }
  for (const f of feathers) { c.globalAlpha = clamp(f.life, 0, 1); c.fillStyle = f.col; c.beginPath(); c.ellipse(f.x / 2, (f.y - f.z) / 2, .5, .25, f.x, 0, TAU); c.fill(); } c.globalAlpha = 1;
}
/* HD: Blender-rendered beasts (tools/blender/m1.py animal()); poultry are too small for a model and get smooth shapes */
function drawAnimalHD(c, a) {
  const k = a.kind === 'cow' ? (a.var < .65 ? 'cow' : a.var > .85 ? 'cowk' : 'cowb') : a.kind === 'horse' ? (a.var > .7 && a.var <= .88 ? 'horsew' : 'horse') : a.kind;
  const set = HDA.anim && HDA.anim[k], x = a.x / 2, y = (a.y - (a.z || 0)) / 2;
  if (set) {
    const run = a.st === 'flee' || a.st === 'walk', ph = run && Math.floor(a.walk / 3) % 2 ? 1 : 0;
    if (!a.alive) { c.save(); c.globalAlpha = .85; c.filter = 'brightness(.5) saturate(.6)'; drawRot(c, set, x, y, a.ang + Math.PI / 2, 0); c.restore(); return; }
    if (!a.z) drawRotSh(c, set, x + .6, y + .6, a.ang, ph); else drawRotSh(c, set, a.x / 2 + .6, a.y / 2 + .6, a.ang, ph);
    drawRot(c, set, x, y, a.ang, ph); return;
  }
  const P = FAUNA[a.kind], body = a.kind === 'chicken' && a.var > .6 ? '#9a5a2a' : P.cols[0], L = P.len * .7 + .4, ca = Math.cos(a.ang), sa = Math.sin(a.ang);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(a.x / 2 + .4, a.y / 2 + .5, L * .6, L * .35, a.ang, 0, TAU); c.fill();
  c.fillStyle = a.alive ? body : '#6a6056'; c.beginPath(); c.ellipse(x, y, L * .55, L * .32, a.ang, 0, TAU); c.fill();
  if (a.alive) { c.fillStyle = a.kind === 'chicken' ? P.cols[1] : P.cols[1]; c.beginPath(); c.arc(x + ca * L * .55, y + sa * L * .55, L * .2, 0, TAU); c.fill(); }
}
function cmixHex(a, b, t) { const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
// waving pixel flag: pole top at (px, py) in pixel-buffer coordinates
function drawFlag(c, px, py, kind, t) {
  const W = 6, H = 4;
  for (let x = 0; x < W; x++) {
    const off = Math.round(Math.sin(t * 7 - x * .9) * .8 * (x / W));
    for (let y = 0; y < H; y++) {
      let col;
      if (kind === 'us') col = (x < 2 && y < 2) ? ((x + y) % 2 ? '#e8e8e0' : '#2a4a8a') : (y % 2 ? '#e8e8e0' : '#c02a22');
      else if (kind === 'de') col = y === 0 ? '#14120e' : y === 1 ? '#c02a22' : y === 2 ? '#e8b820' : '#e8b820';
      else col = '#c8281e';
      const shade = Math.sin(t * 7 - x * .9) < -.3 ? .75 : 1; c.globalAlpha = shade; c.fillStyle = col; c.fillRect(px + 1 + x, py + y + off, 1, 1); c.globalAlpha = 1;
    }
  }
}
// thin whip antennas that sway with movement
function antenna(c, x, y, ang, len, seed, moving) {
  const sway = Math.sin(G.t * (moving ? 9 : 2.2) + seed) * (moving ? .35 : .12), back = ang + Math.PI + sway;
  pline(c, x, y, x + Math.cos(back) * len, y + Math.sin(back) * len - 1, 'rgba(18,18,14,.85)');
}

// ---------------------------------------------------------------------------
// ANIMAL CALLS: small formant synth, throttled per species
// ---------------------------------------------------------------------------
AU.animal = function (...a) { this._dest = this.gAnimal; try { this._animal(...a); } finally { this._dest = null; } };
AU._animal = function (kind, x, dying, vol = 1) {
  if (!this.ctx || !this.on || SCREEN !== 'play' || !this.room()) return;
  if (!this.ok('an_' + kind, dying ? .3 : .9)) return;
  const c = this.ctx, t0 = c.currentTime + rand(0, .08), out = this.out(x, .3, vol * .9);
  const voice = (o) => { // o: t, dur, type, f:[[time,freq]...], bp, q, vib, vibD, g, noise
    const t = t0 + (o.t || 0), osc = c.createOscillator(), g = c.createGain(), bp = this.filt('bandpass', o.bp || 1000, o.q || 2), lp = this.filt('lowpass', o.lp || 4000);
    osc.type = o.type || 'sawtooth'; osc.frequency.setValueAtTime(o.f[0][1], t); for (const [tt, ff] of o.f.slice(1)) osc.frequency.linearRampToValueAtTime(ff, t + tt);
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibD; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + o.dur + .05); }
    osc.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g || .5, t + (o.a || .03)); g.gain.setValueAtTime((o.g || .5) * .8, t + o.dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + o.dur);
    osc.start(t); osc.stop(t + o.dur + .05); this.track(osc);
    if (o.noise) this.noiseHit({ x, f: o.bp || 1200, q: 1, dec: o.dur * .8, gain: o.noise * vol, delay: (o.t || 0), rev: .2 });
  };
  const r = (a, b) => rand(a, b), k = dying ? 1.25 : 1;
  switch (kind) {
    case 'cow': voice({ dur: dying ? .6 : 1.1, a: .18, f: [[0, 105 * k], [.35, 128 * k], [1, 96]], bp: 420, q: 1.6, lp: 900, g: .9, vib: 4, vibD: 3 }); break;
    case 'sheep': voice({ dur: .65, f: [[0, 270], [.6, 250]], bp: 1150, q: 3, vib: 7.5, vibD: 28, g: .55 }); if (Math.random() < .6) voice({ t: .25, dur: .5, f: [[0, 330], [.5, 300]], bp: 1250, q: 3, vib: 8, vibD: 30, g: .35 }); break;
    case 'horse': voice({ dur: 1, a: .05, f: [[0, 560], [.2, 900], [.7, 640], [1, 420]], bp: 1500, q: 2.5, vib: 17, vibD: 70, g: .5 }); break;
    case 'pig': voice({ dur: dying ? .8 : .45, f: [[0, 850], [.15, 1350], [.45, 780]], bp: 1800, q: 4, g: .45, vib: 30, vibD: 40, noise: .1 }); break;
    case 'chicken': for (let i = 0; i < 4; i++) voice({ t: i * r(.09, .13), dur: .09, type: 'square', f: [[0, 700 + i * 60], [.06, 1150]], bp: 1600, q: 3, g: .3, noise: .06 }); break;
    case 'goose': for (let i = 0; i < 2; i++) voice({ t: i * .22, dur: .18, type: 'square', f: [[0, 340], [.15, 300]], bp: 900, q: 5, g: .5 }); break;
    case 'duck': for (let i = 0; i < 3; i++) voice({ t: i * .16, dur: .12, f: [[0, 240], [.1, 190]], bp: 1000, q: 3.5, g: .45, noise: .05 }); break;
    case 'crow': for (let i = 0; i < 3; i++) voice({ t: i * r(.22, .28), dur: .2, f: [[0, 520], [.15, 440]], bp: 1400, q: 1.5, g: .4, noise: .18 }); break;
    case 'pigeon': for (let i = 0; i < 6; i++) this.noiseHit({ x, f: 2200, hp: 1200, q: .7, dec: .04, gain: .25 * vol, delay: i * .06, rev: .15 }); break;
    case 'deer': voice({ dur: .16, f: [[0, 380], [.12, 260]], bp: 900, q: 1.2, g: .5, noise: .25 }); break;
    case 'boar': for (let i = 0; i < 2; i++) voice({ t: i * .2, dur: .22, f: [[0, 95], [.2, 80]], bp: 380, q: 1.2, lp: 700, g: .9, noise: .15 }); break;
    case 'buzzard': voice({ dur: .9, type: 'triangle', f: [[0, 1900], [.2, 2300], [.9, 1500]], bp: 2100, q: 2, g: .25, a: .1 }); break;
  }
};
