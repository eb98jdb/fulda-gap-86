// ---------------------------------------------------------------------------
// WEATHER: per-wave forecast with real gameplay effects + pixel visuals
// ---------------------------------------------------------------------------
const WX = {
  clear: { name: 'Clear', icon: 'sun', dark: 0, rain: 0, fog: 0, cloud: .15, storm: 0, range: 1, mud: 1, heli: 1, f111Scatter: 1, paraScatter: 1, stinger: 1, a10: true, para: true,
    met: 'Skies clearing over the valley. Good flying weather, all aircraft cleared.', eff: ['No penalties. All call-ins available.'] },
  overcast: { name: 'Overcast', icon: 'cloud', dark: .13, rain: 0, fog: 0, cloud: .75, storm: 0, range: 1, mud: 1, heli: 1, f111Scatter: 1.15, paraScatter: 1.2, stinger: 1, a10: true, para: true,
    met: 'Solid overcast at two thousand feet. Bombing a little less accurate.', eff: ['F-111 bombs scatter 15% wider', 'Paratroopers scatter 20% wider'] },
  rain: { name: 'Rain', icon: 'rain', dark: .22, rain: .55, fog: .12, cloud: .9, storm: 0, range: .92, mud: .88, heli: 1, f111Scatter: 1.35, paraScatter: 1.4, stinger: 1.2, a10: true, para: true,
    met: 'Steady rain moving in. Ground going soft, expect their armour to slow.', eff: ['Tower range −8% (Gepard radar unaffected)', 'Mud: vehicles 12% slower', 'F-111 bombs scatter 35% wider', 'Stinger reload +20% (IR seekers)'] },
  fog: { name: 'Fog', icon: 'fog', dark: .06, rain: 0, fog: .8, cloud: 0, storm: 0, range: .8, mud: 1, heli: .9, f111Scatter: 1, paraScatter: 1.8, stinger: 1, a10: false, para: true,
    met: 'Valley fog. Visibility under four hundred metres. Hogs cannot see targets, they are grounded.', eff: ['Tower range −20% (Gepard radar unaffected)', 'A-10s GROUNDED', 'F-111 bombs on radar, no penalty', 'Paratroopers scatter 80% wider', 'Hinds fly 10% slower'] },
  snow: { name: 'Snow', icon: 'snowi', dark: .1, rain: 0, snow: .7, fog: .15, cloud: .8, storm: 0, range: .92, mud: .86, heli: .95, f111Scatter: 1.3, paraScatter: 1.5, stinger: 1.1, a10: true, para: true,
    met: 'Snow falling across the sector. Roads icing up, their armour will be slower.', eff: ['Tower range −8% (Gepard radar unaffected)', 'Snow and ice: vehicles 14% slower', 'F-111 bombs scatter 30% wider', 'Paratroopers scatter 50% wider'] },
  blizzard: { name: 'Blizzard', icon: 'blizz', dark: .22, rain: 0, snow: 1.6, fog: .45, cloud: 1, storm: .5, range: .8, mud: .78, heli: .8, f111Scatter: 1.7, paraScatter: 1, stinger: 1.3, a10: false, para: false,
    met: 'Blizzard. Visibility near zero. A-10s and all helicopters grounded.', eff: ['Tower range −20% (Gepard radar unaffected)', 'Deep snow: vehicles 22% slower', 'A-10s, C-130s and helicopters GROUNDED', 'F-111 bombs scatter 70% wider', 'Stinger reload +30%'] },
  storm: { name: 'Thunderstorm', icon: 'storm', dark: .36, rain: 1, fog: .2, cloud: 1, storm: 1, range: .88, mud: .82, heli: .85, f111Scatter: 1.6, paraScatter: 1, stinger: 1.4, a10: false, para: false,
    met: 'Thunderstorm cell over the gap. Hogs and C-130s grounded. Aardvarks will fly but expect wide bombing.', eff: ['Tower range −12% (Gepard radar unaffected)', 'Mud: vehicles 18% slower', 'A-10s and C-130s GROUNDED', 'F-111 bombs scatter 60% wider', 'Hinds slowed 15% by wind', 'Stinger reload +40%'] },
};
const WXV = { dark: 0, rain: 0, snow: 0, flakes: [], fog: 0, cloud: .15, storm: 0, drops: [], splash: [], flash: 0, bolt: null, boltT: 0, lightT: 6, ox: 0, fx1: 0, fx2: 0, cloudTex: null, fogTex: null, fogTex2: null };
function wx() { return (G && WX[G.wx]) || WX.clear; }
function wxRangeMul(type, br) { return (type === 'aa' && (br === 'B' || br === 'C')) ? 1 : wx().range; }
/* a restart keeps the same map, so it keeps the same weather too (review C-13, 7 Dec) */
let FC_CACHE = null;
function forecastFor() { const k = LV + ':' + MAPSEED + ':' + (typeof ENDLESS !== 'undefined' && ENDLESS ? 1 : 0); if (!FC_CACHE || FC_CACHE.k !== k) FC_CACHE = { k, f: makeForecast() }; return FC_CACHE.f.slice(); }
function makeForecast() {
  if (typeof isNightMission === 'function' && !ENDLESS && NIGHT_LV.includes(LV)) return WAVES.map(() => 'night');
  const W0 = { clear: 30, overcast: 26, rain: 22, fog: 12, storm: 10, snow: 26, blizzard: 10, night: 14 };
  let pool = Object.entries(W0).filter(([k]) => has('wx', k));
  if (WINTER) pool = pool.filter(([k]) => k !== 'rain' && k !== 'storm');
  else pool = pool.filter(([k]) => k !== 'snow' && k !== 'blizzard');
  const tot = pool.reduce((s, p) => s + p[1], 0);
  const f = WINTER ? ['overcast', 'snow'] : ['clear', 'clear'];
  for (let i = 2; i < WAVES.length - 1; i++) { let r = Math.random() * tot, k = 'clear'; for (const [n, w] of pool) { if ((r -= w) < 0) { k = n; break; } } if (k === f[i - 1] && (k === 'fog' || k === 'storm' || k === 'blizzard')) k = 'overcast'; f.push(k); }
  f.push(LEVELS[LV].fulda ? 'rain' : WINTER ? 'snow' : pool[Math.floor(Math.random() * pool.length)][0]);
  return f;
}
function setWeather(k, silent) {
  const prev = G.wx; G.wx = k; if (!silent && prev !== k) HINTS.add(k, 1);
  if (!silent && prev !== k) RADIO.say('MET', typeof wxMet === 'function' ? wxMet(k) : WX[k].met, { col: '#9ab8d8', key: 'met' });
}
// tileable value noise for scrolling textures
function vnoiseT(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash2(((a % px) + px) % px, ((b % py) + py) % py, s);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
function buildWeatherTex() {
  /* frame-rate review (1 Dec): the six weather textures come in three pairs that share the same noise, so the noise is
     worked out once per pair, and the pixels are kept so a lost canvas is restored without recomputing (about half a second) */
  const key = PW + 'x' + PH;
  if (WXV.texPM && WXV.texPM.key === key) { for (const k in WXV.texPM.pms) WXV[k] = WXV.texPM.pms[k].canvas(); return; }
  const pms = {};
  const mk = (cell, seed, fns) => {
    const cx = PW / Math.round(PW / cell), cy = PH / Math.round(PH / cell), px = Math.round(PW / cell), py = Math.round(PH / cell), out = fns.map(() => new PM(PW, PH));
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      let n = 0, a = .5, f = 1, nn = 0;
      for (let o = 0; o < 3; o++) { n += a * vnoiseT(x / cx * f, y / cy * f, px * f, py * f, seed + o); nn += a; a *= .5; f *= 2; }
      const b = BAYER[(y & 3) * 4 + (x & 3)];
      for (let i = 0; i < fns.length; i++) { const c = fns[i][1](n / nn, b); if (c) out[i].d[y * PW + x] = c; }
    }
    fns.forEach(([k], i) => { pms[k] = out[i]; WXV[k] = out[i].canvas(); });
  };
  const band = (v, steps) => Math.floor(clamp(v, 0, .999) * steps) / steps;
  mk(80, 91, [['cloudTex', (n, b) => { const d = band((n - .45) * 2.4 + (b - .5) * .12, 8); return d > 0 ? rgba(12, 16, 30, Math.round(d * 125)) : null; }],
    // on snow a black shadow reads as dirt: there it is a soft, cool blue, in more steps and fainter
    ['cloudTexS', n => { const d = band((n - .46) * 2.2, 6); return d > 0 ? rgba(70, 92, 140, Math.round(24 + d * 86)) : null; }]]);
  // over snow, white fog vanishes: the winter banks are a cooler, darker grey
  mk(64, 93, [['fogTex', n => { const d = band((n - .22) * 1.5, 4); return d > 0 ? rgba(206, 212, 208, Math.round(70 + d * 150)) : null; }],
    ['fogTexW', n => { const d = band((n - .22) * 1.5, 4); return d > 0 ? rgba(132, 142, 158, Math.round(60 + d * 130)) : null; }]]);
  mk(40, 97, [['fogTex2', n => { const d = band((n - .38) * 1.8, 3); return d > 0 ? rgba(190, 198, 196, Math.round(50 + d * 120)) : null; }],
    ['fogTexW2', n => { const d = band((n - .38) * 1.8, 3); return d > 0 ? rgba(118, 128, 146, Math.round(44 + d * 110)) : null; }]]);
  WXV.texPM = { key, pms };
}
function wxUpdate(dt) {
  const W = wx(), k = Math.min(1, dt * .35);
  for (const p of ['dark', 'rain', 'fog', 'cloud', 'storm']) WXV[p] = lerp(WXV[p], W[p], k);
  WXV.gust = (WXV.gust || 0) + dt * (40 + WXV.storm * 160);   // blizzard whiteout bands race across
  WXV.snow = lerp(WXV.snow, W.snow || 0, k);
  const wantF = Math.round(WXV.snow * 700), F = WXV.flakes;
  while (F.length < wantF) F.push({ x: Math.random() * PW, y: Math.random() * PH, sp: rand(14, 34), ph: rand(0, TAU), s: Math.random() < .2 ? 2 : 1 });
  if (F.length > wantF) F.length = wantF;
  const [wdx, wdy] = windXY(), wind = -wdx * 1.1;
  for (const f of F) { f.ph += dt * 2; f.y += f.sp * (1 + WXV.storm) * dt; f.x += (Math.sin(f.ph) * 6 - wind) * dt; if (f.y > PH) { f.y = -2; f.x = Math.random() * PW; } if (f.x < -4) f.x += PW + 8; else if (f.x > PW + 4) f.x -= PW + 8; }
  WXV.ox += dt * 6; WXV.fx1 += dt * 3.5; WXV.fx2 += dt * 7;
  // rain
  const want = Math.round(WXV.rain * 820), D = WXV.drops;
  const slant = .22 + WXV.storm * .3, over = d => { d.x += slant * (d.gy - d.y); return d; };   // each drop starts far enough upwind to land anywhere on the map, corners too
  while (D.length < want) D.push(over({ x: Math.random() * (PW + 8), y: Math.random() * PH, gy: Math.random() * PH, sp: rand(260, 340), l: randi(3, 5) }));
  if (D.length > want) D.length = want;
  for (const d of D) {
    d.y += d.sp * dt; d.x -= d.sp * slant * dt;
    if (d.y >= d.gy) { if (WXV.splash.length < 260) WXV.splash.push({ x: d.x, y: d.gy, t: 0 }); d.y = -rand(0, 30); d.gy = Math.random() * PH; d.x = Math.random() * (PW + 8); over(d); }
  }
  for (const s of WXV.splash) s.t += dt; WXV.splash = WXV.splash.filter(s => s.t < .12);
  // lightning
  WXV.flash = Math.max(0, WXV.flash - dt * 2.8); WXV.boltT -= dt;
  if (WXV.storm > .6) {
    WXV.lightT -= dt;
    if (WXV.lightT <= 0) {
      WXV.lightT = rand(4, 11); WXV.flash = 1; WXV.boltT = .18;
      let x = rand(40, PW - 40), y = -4; const pts = [[x, y]], gy = rand(PH * .3, PH * .9);
      while (y < gy) { y += rand(6, 14); x += rand(-9, 9); pts.push([x, y]); }
      WXV.bolt = pts; FX.scorch(x * 2, y * 2, 4); if (G && SCREEN !== 'title') { TF.ignite(x * 2, y * 2, 2.5); const tr = TF.near(x * 2, y * 2, 50).filter(t => !t.burn && !t.burnt); if (tr.length) TF.start(tr[0]); }
      const d = rand(.2, 1.4); setTimeout(() => AU.thunder(x * 2, 1.4 - d), d * 1000);
    }
  }
  AU.weather(WXV.rain, WXV.storm);
}
// one wind for the whole map: smoke, snow and spray all lean the same way, harder in storms
function windXY() { const a = ((MAPSEED * 2654435761 >>> 0) % 628) / 100, s = 9 + WXV.storm * 45 + WXV.rain * 8 + (WXV.snow || 0) * 12; return [Math.cos(a) * s, Math.sin(a) * s * .45]; }
function wxDrawPixel(c) {
  if (WXV.cloud > .02 && WXV.cloudTex) { // drifting cloud shadows
    c.globalAlpha = clamp(WXV.cloud, 0, 1) * .72; const o = Math.floor(WXV.ox) % PW;
    const ct = MAP && MAP.theme === 'winter' && WXV.cloudTexS ? WXV.cloudTexS : WXV.cloudTex; c.drawImage(ct, o, 0); c.drawImage(ct, o - PW, 0); c.globalAlpha = 1;
  }
  const snowy = MAP && MAP.theme === 'winter';
  if (WXV.fog > .02 && WXV.fogTex) {
    const o1 = Math.floor(WXV.fx1) % PW, o2 = Math.floor(WXV.fx2) % PW, A = snowy && WXV.fogTexW ? WXV.fogTexW : WXV.fogTex, B = snowy && WXV.fogTexW2 ? WXV.fogTexW2 : WXV.fogTex2;
    c.globalAlpha = clamp(WXV.fog, 0, 1) * .8; c.drawImage(A, o1, 0); c.drawImage(A, o1 - PW, 0);
    c.globalAlpha = clamp(WXV.fog, 0, 1) * .55; c.drawImage(B, -o2, 0); c.drawImage(B, PW - o2, 0); c.globalAlpha = 1;
  }
  // blizzard: whiteout gusts sweeping across with the wind
  if (WXV.snow > 1.05 && WXV.fogTex2) { const o = Math.floor(WXV.gust) % PW; c.globalAlpha = clamp((WXV.snow - 1) * .9, 0, .55); c.drawImage(WXV.fogTex2, -o, 0); c.drawImage(WXV.fogTex2, PW - o, 0); c.globalAlpha = 1; }
  if (WXV.flakes.length && c === HD.c) snowFine(c, snowy, WXV.storm > .25 ? 2 : 0);
  else if (WXV.flakes.length) {
    const streak = WXV.storm > .25 ? 2 : 0;   // in a blizzard the flakes are driven into short streaks
    if (snowy) { c.fillStyle = 'rgba(46,54,72,.4)'; for (const f of WXV.flakes) c.fillRect(Math.round(f.x) + 1, Math.round(f.y) + 1, f.s + streak, f.s); }   // a faint shadow so flakes show on snow
    c.fillStyle = 'rgba(244,246,250,.9)'; for (const f of WXV.flakes) c.fillRect(Math.round(f.x), Math.round(f.y), f.s + streak, f.s);
  }
  if (WXV.drops.length && c === HD.c) rainFine(c);
  else if (WXV.drops.length) {
    c.fillStyle = 'rgba(196,212,230,.75)'; const sl = .22 + WXV.storm * .3;
    for (const d of WXV.drops) { const x = Math.round(d.x), y = Math.round(d.y), l = d.l + Math.round(WXV.storm * 3); for (let i = 0; i < l; i++) c.fillRect(x + Math.round(i * sl), y - i, 1, 1); }
    c.fillStyle = 'rgba(200,214,228,.7)';
    for (const s of WXV.splash) { const x = Math.round(s.x), y = Math.round(s.y); if (s.t < .06) c.fillRect(x, y, 1, 1); else { c.fillRect(x - 1, y, 1, 1); c.fillRect(x + 1, y, 1, 1); c.fillRect(x, y - 1, 1, 1); } }
  }
  if (WXV.boltT > 0 && WXV.bolt) {
    const P = WXV.bolt; for (let i = 0; i < P.length - 1; i++) { pline(c, P[i][0] + 1, P[i][1], P[i + 1][0] + 1, P[i + 1][1], 'rgba(140,170,255,.6)'); pline(c, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], '#f4f6ff'); }
  }
}
/* the even washes of colour: overcast, winter, rain, then morning and evening light (drawTOD). Each covers the whole view, so they are laid on
   the battlefield picture before it is enlarged to the screen (wxPre), a quarter of the work at the widest view and less on an iPad (28 Dec);
   the result is the same. While one level of detail fades into another they go on the screen instead */
function wxWash(c, x, y, w, h) {
  if (WXV.dark > .01) { c.fillStyle = `rgba(14,18,28,${WXV.dark.toFixed(3)})`; c.fillRect(x, y, w, h); }
  // winter maps were washed out: pull the whites down and firm up the contrast a little
  if (MAP && MAP.theme === 'winter' && QUAL.lv >= 2) { c.fillStyle = 'rgba(40,44,56,.12)'; c.fillRect(x, y, w, h); }
  else if (MAP && MAP.theme === 'winter') { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#dcdfe6'; c.fillRect(x, y, w, h); c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(70,70,74,.35)'; c.fillRect(x, y, w, h); c.restore(); }
  // rain soaks the ground: a cool, wet cast
  if (WXV.rain > .05) { c.fillStyle = `rgba(18,32,52,${(WXV.rain * .11).toFixed(3)})`; c.fillRect(x, y, w, h); }
}
const wxFlat = () => WXV.fog <= .25 || QUAL.lv >= 3;   /* the fog's ring goes between the washes, so then they stay on the screen */
function wxPre() {
  const V = HD.cur, c = V ? V.cx : pc; WXV.pre = !HD.old && wxFlat(); (V || pbuf).washed = WXV.pre; if (!WXV.pre) return;
  c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (V) { c.setTransform(1, 0, 0, 1, 0, 0); wxWash(c, 0, 0, V.cv.width, V.cv.height); wxFogFlat(c, 0, 0, V.cv.width, V.cv.height); drawTOD(c, 0, 0, V.cv.width, V.cv.height); }
  else { const r = [Math.floor(camX() / 2) - 12, Math.floor(camY() / 2) - 12, Math.ceil(vw() / 2) + 25, Math.ceil(vh() / 2) + 25]; wxWash(c, ...r); wxFogFlat(c, ...r); drawTOD(c, ...r); }
  c.restore();
}
function wxFogFlat(c, x, y, w, h) { if (WXV.fog > .25 && QUAL.lv >= 3) { const cw = MAP && MAP.theme === 'winter' ? '150,160,176' : '200,206,204'; c.fillStyle = `rgba(${cw},${((WXV.fog - .25) * .3).toFixed(3)})`; c.fillRect(x, y, w, h); } }
function wxDrawMain(late) {
  if (!WXV.pre) {
    wxWash(ctx, 0, 0, LW, LH);
    // fog thickens with distance: the edges of the view go first
    wxFogFlat(ctx, 0, 0, LW, LH);
    if (WXV.fog > .25 && QUAL.lv < 3) { const a = (WXV.fog - .25) * .7, cw = MAP && MAP.theme === 'winter' ? '150,160,176' : '200,206,204', g = ctx.createRadialGradient(LW / 2, LH / 2, LH * .32, LW / 2, LH / 2, LW * .62); g.addColorStop(0, `rgba(${cw},0)`); g.addColorStop(1, `rgba(${cw},${a.toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH); }
    drawTOD(ctx, 0, 0, LW, LH);
  }
  if (late) late();
  drawNight(); drawNightLamps();
  if (WXV.flash > 0) { ctx.fillStyle = `rgba(226,232,255,${(WXV.flash * WXV.flash * (typeof CALM !== 'undefined' && CALM ? .08 : .55)).toFixed(3)})`; ctx.fillRect(0, 0, LW, LH); }
}
