// ---------------------------------------------------------------------------
// CIVILIANS: in the first days of the war, families are still getting out
// along the roads west. They clear the road once the shooting starts.
// ---------------------------------------------------------------------------
const CIV = {
  L: [], t: 0,
  active() { return G && !ENDLESS && LV <= 3 && G.wave <= 1 && !G.tut; },
  update(dt) {
    if (!G) return;
    this.t -= dt;
    if (this.active() && this.t <= 0 && this.L.length < 14 && !(G.wave === 1 && G.waveClock > 12)) {
      this.t = rand(2.5, 5.5);
      if (!G.civSaid) { G.civSaid = true; RADIO.say('cmd', pick(['Civilian traffic still on the roads west. Let them through.', 'Refugees on the road. Families heading for Frankfurt. Hold fire until they are clear.']), { pri: 0 }); }
      const P = PATHS[randi(0, BASE_PATHS - 1)], r = Math.random();
      if (r < .45) { const n = randi(2, 5), sd = Math.random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) this.L.push({ k: 'walk', P, d: -i * 9 - rand(0, 4), lane: sd * rand(13, 18), spd: rand(15, 21), ph: rand(0, TAU), col: pick(['#6a4a8a', '#3a5a8a', '#8a3a2a', '#c8b890', '#4a6a3a', '#a06030']), kid: Math.random() < .3 }); }
      else if (r < .85) this.L.push({ k: 'car', P, d: 0, lane: -6, spd: rand(60, 80), col: pick(['#c83a2a', '#3a6ab0', '#e8e4d8', '#e0b030', '#6a8a4a', '#8a8a90']), roof: Math.random() < .5 });
      else this.L.push({ k: 'tractor', P, d: 0, lane: -7, spd: rand(26, 32), col: pick(['#3a7a3a', '#c83a2a']) });
    }
    const hurry = G.wave >= 1 ? 1.7 : 1;
    for (const c of this.L) {
      c.d += c.spd * hurry * dt; c.ph += dt * 9;
      if (c.k === 'car' || c.k === 'tractor') {   // don't drive through the people in front
        for (const o of this.L) if (o !== c && o.P === c.P && o.d > c.d && o.d - c.d < 26 && Math.sign(o.lane) === Math.sign(c.lane)) { c.d = Math.min(c.d, o.d - 18); break; }
      }
      const q = pathAt(c.P, Math.max(0, c.d)); c.x = q.x + q.nx * c.lane; c.y = q.y + q.ny * c.lane; c.ang = q.ang;
      if (c.k === 'car' && Math.random() < dt * 3) FX.blob(c.x - Math.cos(c.ang) * 8, c.y - Math.sin(c.ang) * 8, RAMP.dust, 1, 2, .6, { a: .4 });
    }
    // shelling: anyone caught near an explosion runs, cars swerve on
    this.L = this.L.filter(c => c.d < c.P.len - 20);
  },
  reset() { this.L = []; this.t = 1; },
  draw(c) {
    for (const v of this.L) {
      if (v.d < 0) continue;
      const x = v.x / 2, y = v.y / 2;
      if (v.k === 'walk') {
        const b = Math.sin(v.ph) > 0 ? 1 : 0, h = v.kid ? 1 : 2;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1);
        c.fillStyle = v.col; c.fillRect(Math.round(x), Math.round(y) - h + 1, 1, h);
        c.fillStyle = '#e0b898'; c.fillRect(Math.round(x), Math.round(y) - h, 1, 1);
        if (b) { c.fillStyle = '#2a2a2a'; c.fillRect(Math.round(x), Math.round(y) + 1, 1, 1); }
      } else {
        // crisp rotated pixel art: plot each pixel of the little vehicle along its heading
        const ca = Math.cos(v.ang), sa = Math.sin(v.ang), X = Math.round(x), Y = Math.round(y);
        const shape = v.k === 'car'
          ? (u, w) => u < -4 || u >= 4 || w < -2 || w >= 2 ? null : u === 1 ? '#8ab0c0' : u >= -1 && u < 2 ? '#2a3a44' : v.roof && u >= -3 && u < -1 && w >= -1 && w < 1 ? '#5a4a3a' : v.col
          : (u, w) => u >= -9 && u < -4 && w >= -2 && w < 2 ? (u >= -8 && u < -5 && w >= -1 && w < 1 ? '#d8c070' : '#6a5a3a') : u >= -3 && u < 3 && w >= -2 && w < 2 ? v.col : u >= -2 && u < 0 && (w === -3 || w === 2) ? '#202020' : null;
        for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) {
          const u = Math.floor(dx * ca + dy * sa + .5), w = Math.floor(-dx * sa + dy * ca + .5), col = shape(u, w);
          if (col) { c.fillStyle = col; c.fillRect(X + dx, Y + dy, 1, 1); } else if (shape(u - 1, w - 1)) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + dx, Y + dy, 1, 1); }
        }
      }
    }
  },
};
