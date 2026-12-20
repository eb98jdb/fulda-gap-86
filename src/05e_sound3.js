// ---------------------------------------------------------------------------
// SOUND III: the coast (surf, gulls, foghorn, ships' whistles), the battleship's
// sixteen-inch guns and the freight-train rush of their shells, the Harrier's
// hover howl, the howitzer crew at work, snow under the tracks and winter gusts,
// the newspaper press, and music stings for a wave held and a boss arriving.
// Extends AU; everything stays synthesised.
// ---------------------------------------------------------------------------
Object.assign(AU, {
  // ----- continuous beds made on first use: surf, Harrier hover, snow crunch -----
  bed(name, make) {
    if (!this.ctx) return null; this.beds = this.beds || {};
    if (!this.beds[name]) this.beds[name] = this.keep(() => { const c = this.ctx, g = c.createGain(); g.gain.value = 0; const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); g.connect(p); p.connect(this.gFx); make(c, g); return { g, p }; });
    return this.beds[name];
  },
  bedSet(B, v, pan, t, tc = .5) { if (!B) return; B.g.gain.setTargetAtTime(Math.max(0, v), t, tc); if (B.p.pan) B.p.pan.setTargetAtTime(clamp(pan || 0, -1, 1), t, tc); },
  extraTick(dt, live, t) {
    const coast = live && typeof COAST !== 'undefined' && COAST, S = this.sea || (this.sea = { gull: rand(3, 8), horn: rand(30, 60) });
    // surf: brown noise rolling in on a slow swell, louder the nearer the camera is to the beach
    const surf = this.bed('surf', (c, g) => { const r = this.src(this.brown, .7); r.loop = true; const lp = this.filt('lowpass', 520), am = c.createGain(); am.gain.value = .55;
      const lfo = c.createOscillator(); lfo.frequency.value = .11; const lg = c.createGain(); lg.gain.value = .45; lfo.connect(lg); lg.connect(am.gain);
      const h = this.src(this.white, .9); h.loop = true; const hb = this.filt('bandpass', 2400, .5), hg = c.createGain(); hg.gain.value = .12; lfo.connect(hg.gain);
      this.chain(r, lp, am, g); this.chain(h, hb, hg, g); r.start(); h.start(); lfo.start(); });
    let near = 0; if (coast) { const cx = wX(LW / 2), cy = wY(LH / 2), d = Math.max(0, cy - coastY(cx)); near = clamp(1 - d / 900, 0, 1); }
    this.bedSet(surf, coast ? (.05 + .16 * near) * (1 + WXV.storm * .8 + WXV.rain * .3) : 0, 0, t, 1.2);
    if (coast) {
      const fight = clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1);
      if ((S.gull -= dt) <= 0) { S.gull = rand(4, 11) + fight * 10; if (fight < .7 && WXV.storm < .3) this.gull(); }
      if ((S.horn -= dt) <= 0) { S.horn = rand(45, 90); if (WXV.fog > .2 || (typeof todGrade === 'function' && todGrade().dark > .3) || Math.random() < .3) this.foghorn(); }
    }
    // the Harrier's hover: a howling whine and roar while it lifts off and settles on the deck
    const hov = this.bed('hover', (c, g) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 1150; const ob = this.filt('bandpass', 1300, 3), og = c.createGain(); og.gain.value = .18;
      const r = this.src(this.white, .8); r.loop = true; const rb = this.filt('lowpass', 1400), rg = c.createGain(); rg.gain.value = .8; const b = this.src(this.brown, .7); b.loop = true; const bb = this.filt('lowpass', 260);
      this.chain(o, ob, og, g); this.chain(r, rb, rg, g); this.chain(b, bb, g); o.start(); r.start(); b.start(); });
    let hw = 0, hx = 0; if (live) for (const a of G.air) if (a.k === 'harrier' && (a.st === 'lift' || a.st === 'land' || (a.st === 'deck' && a.cd < 2.5))) { const w = (a.st === 'deck' ? .5 : 1) * this.listen(a.x, a.y).near ** 2; if (w > hw) { hw = w; hx = a.x; } }
    this.bedSet(hov, Math.min(.3, hw * .32), hw ? sX(hx) / LW * 2 - 1 : 0, t, .25);
    // snow squeaking and crunching under tracks and wheels
    const snow = this.bed('snow', (c, g) => { const n = this.src(this.white, 1.1); n.loop = true; const nb = this.filt('bandpass', 3400, 1.4), am = c.createGain(); am.gain.value = .5;
      const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 11; const lg = c.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(am.gain); this.chain(n, nb, am, g); n.start(); lfo.start(); });
    const snowy = live && MAP && MAP.theme === 'winter', tw = this._trackW || 0;
    this.bedSet(snow, snowy ? Math.min(.07, .03 * Math.sqrt(tw)) : 0, this._trackPan || 0, t, .4);
    // a hovercraft's propellers and gas turbines: a deep buzzing drone you hear long before it lands
    const ai = this.bed('aist', (c, g) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 62; const og = c.createGain(); og.gain.value = .5; const lp = this.filt('lowpass', 420);
      const lfo = c.createOscillator(); lfo.frequency.value = 9; const lg = c.createGain(); lg.gain.value = .25; lfo.connect(lg); lg.connect(og.gain);
      const r = this.src(this.white, .9); r.loop = true; const rb = this.filt('bandpass', 900, .7), rg = c.createGain(); rg.gain.value = .35; this.chain(o, lp, og, g); this.chain(r, rb, rg, g); o.start(); lfo.start(); r.start(); });
    let aw = 0, ax = 0; if (live) for (const e of G.enemies) if (e.alive && e.type === 'aist') { const w = this.listen(e.x, e.y).near ** 2; if (w > aw) { aw = w; ax = e.x; } }
    this.bedSet(ai, Math.min(.28, aw * .3), aw ? sX(ax) / LW * 2 - 1 : 0, t, .4);
    // winter gusts: in snow and blizzards the wind rises and falls in long whooshes
    if (live && ((G.wx === 'snow' || G.wx === 'blizzard') || WXV.storm > .4)) { S.gust = (S.gust ?? rand(4, 9)) - dt; if (S.gust <= 0) { S.gust = rand(5, 12) / (G.wx === 'blizzard' ? 2 : 1); this.gust(G.wx === 'blizzard' ? 1.4 : 1); } }
  },
  gull() { this._dest = this.gAnimal; try { const x = wX(rand(0, LW)), n = randi(1, 4), f = rand(1300, 1700);
      for (let i = 0; i < n; i++) { const d = i * rand(.18, .32); this.tone({ x, delay: d, wave: 'triangle', f: f * .8, f2: f * 1.25, dec: .07, sweep: .06, gain: .03, rev: .45, lp: 3200 }); this.tone({ x, delay: d + .07, wave: 'triangle', f: f * 1.25, f2: f * .6, dec: .22, gain: .028, rev: .5, lp: 3000 }); } } finally { this._dest = null; } },
  foghorn() { const x = wX(rand(.1, .9) * LW); for (const [f, g] of [[98, .1], [147, .05], [196, .025]]) this.tone({ x, wave: 'sawtooth', f, a: .4, dec: 2.6, gain: g, lp: 420, rev: 1.1, curve: 'lin', pri: true });
    this.tone({ x, delay: 3.4, wave: 'sawtooth', f: 98, a: .4, dec: 2.2, gain: .08, lp: 380, rev: 1.1, curve: 'lin' }); },
  shipHorn(x, big) { const f = big ? 82 : 118; for (let k = 0; k < 2; k++) for (const [m, g] of [[1, .14], [1.5, .07], [2, .04], [3, .02]]) this.tone({ x, delay: k * 2.6, wave: 'sawtooth', f: f * m, a: .15, dec: 1.9, gain: g * (big ? 1.2 : 1), lp: big ? 600 : 800, rev: .9, curve: 'lin', pri: true }); },
  gust(k = 1) { this.noiseHit({ x: wX(rand(0, LW)), buf: this.white, type: 'bandpass', f: rand(500, 800), f2: rand(250, 400), q: .6, a: rand(1, 1.8), dec: rand(1.8, 3), sweep: 3, gain: .08 * k, rev: .3 }); },
  // ----- the sixteen-inch: a crack, a delayed deep blast and a long rolling rumble; the shells' freight-train rush; the impact -----
  big16(x, first) {
    if (!this.ok('b16', .045)) return; const k = first ? 1.2 : .7;
    this.noiseHit({ x, f: 1900, hp: 600, dec: .09, drive: this.hard, gain: .55 * k, rev: .4, pri: first });
    this.noiseHit({ x, buf: this.brown, rate: .6, type: 'lowpass', f: 700, f2: 38, dec: 3.4, sweep: 2.4, drive: this.dirt, gain: 1.5 * k, rev: 1.2, pri: first });
    this.tone({ x, f: 34, f2: 17, dec: 2.6, gain: 1.6 * k, drive: this.dirt, rev: .3, pri: first });
    if (first) for (const [d, g] of [[.6, .4], [1.3, .28], [2.2, .18], [3.3, .1]]) this.noiseHit({ x: x + (d > 1 ? -500 : 500), delay: d, buf: this.brown, type: 'lowpass', f: 360, f2: 90, a: .05, dec: 1.6, gain: g, rev: 1.3 });
  },
  freight(x0, x1, dur = 2.4) {   // the famous sound of sixteen-inch shells going over: a rushing, rumbling roar that builds and passes
    if (!this.ctx || !this.on || !this.ok('freight', 1)) return; const c = this.ctx, t = c.currentTime;
    const s = this.src(this.brown, .9); const bp = this.filt('bandpass', 160, .8), g = c.createGain(), am = c.createGain(); am.gain.value = .65;
    const lfo = c.createOscillator(); lfo.frequency.setValueAtTime(14, t); lfo.frequency.linearRampToValueAtTime(26, t + dur); const lg = c.createGain(); lg.gain.value = .35; lfo.connect(lg); lg.connect(am.gain);
    const h = this.src(this.white, .7), hb = this.filt('bandpass', 900, .9), hg = c.createGain(); hg.gain.value = .25;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    bp.frequency.setValueAtTime(120, t); bp.frequency.exponentialRampToValueAtTime(260, t + dur * .8); hb.frequency.setValueAtTime(600, t); hb.frequency.exponentialRampToValueAtTime(1400, t + dur * .85);
    this.chain(s, bp, am, g); this.chain(h, hb, hg, g); if (p) { g.connect(p); p.connect(this.gFx); p.pan.setValueAtTime(clamp(sX(x0) / LW * 2 - 1, -1, 1), t); p.pan.linearRampToValueAtTime(clamp(sX(x1) / LW * 2 - 1, -1, 1), t + dur); } else g.connect(this.gFx);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.5, t + dur * .85); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .15);
    const rv = c.createGain(); rv.gain.value = .5; g.connect(rv); rv.connect(this.rev);
    this.track(s); s.start(t); h.start(t); lfo.start(t); for (const n of [s, h, lfo]) n.stop(t + dur + .3);
  },
  impact16(x, y) { if (!this.ok('i16', .12)) return; const dl = this.sdelay(x, y);
    this.tone({ x, y, delay: dl, f: 30, f2: 14, dec: 2.2, gain: 1.4, drive: this.dirt, pri: true });
    this.noiseHit({ x, y, delay: dl + .05, buf: this.brown, rate: .5, type: 'lowpass', f: 500, f2: 40, dec: 2.8, drive: this.dirt, gain: 1.1, rev: 1.1, pri: true });
    this.noiseHit({ x, y, delay: dl + .6, buf: this.brown, type: 'lowpass', f: 1200, f2: 200, a: .2, dec: 1.6, gain: .25, rev: .6 }); },   // earth and debris falling back
  // a tactical missile coming down: a rising tearing roar that ends in the blast
  frogIn(x, dur = 2.6) { this.noiseHit({ x, buf: this.white, type: 'bandpass', f: 500, f2: 2400, q: .8, a: dur * .9, dec: .15, sweep: dur, gain: .35, rev: .5, pri: true }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 200, f2: 900, a: dur * .9, dec: .1, sweep: dur, gain: .5, rev: .4, pri: true }); },
  // ----- the howitzer crew: the breech block slamming shut on a fresh round -----
  breech(x) { if (!this.ok('breech', .3)) return; this.noiseHit({ x, f: 2200, q: 3, dec: .05, drive: this.hard, gain: .22, rev: .25 }); this.tone({ x, wave: 'square', f: 420, f2: 300, dec: .06, gain: .06, lp: 1600 });
    this.noiseHit({ x, delay: .12, f: 3200, q: 4, dec: .03, gain: .12, rev: .2 }); },
  // ----- a tank over a man: the crunch, and a cry cut short -----
  crush(x) { if (!this.ok('crush', .25)) return; this.noiseHit({ x, buf: this.crk, rate: .7, type: 'bandpass', f: 700, q: .8, dec: .22, drive: this.dirt, gain: .4, rev: .2 }); this.noiseHit({ x, f: 1800, q: 1.5, dec: .08, drive: this.hard, gain: .15 });
    if (Math.random() < .6) this.tone({ x, wave: 'sawtooth', f: rand(560, 680), f2: rand(320, 420), dec: .32, gain: .045, lp: 1700, rev: .3 }); },
  /* a building coming down (James, 20 Dec): a deep rumble and thump, timbers cracking, brick clattering down and the
     rubble settling. big: 0 for a shed or house, up to 1 for the church or a factory */
  collapse(x, big = 0) {
    if (!this.ok('collapse', .4)) return;
    this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 420, f2: 60, a: .05, dec: 1.6 + big, gain: .5 + .2 * big, drive: this.dirt, rev: .5, pri: true });
    this.tone({ x, wave: 'sine', f: 72, f2: 30, dec: .9 + .4 * big, gain: .4 + .15 * big, drive: this.dirt, rev: .3 });
    for (let i = 0; i < 3 + Math.round(big * 2); i++) this.noiseHit({ x, delay: rand(.03, .55), f: rand(1200, 2200), q: 2, dec: rand(.04, .09), drive: this.hard, gain: rand(.12, .22), rev: .3 });
    for (let i = 0; i < 6 + Math.round(big * 4); i++) this.noiseHit({ x, delay: .3 + i * rand(.07, .17), buf: this.crk, rate: rand(.8, 1.3), type: 'bandpass', f: rand(900, 2600), q: 1.2, dec: rand(.03, .07), gain: rand(.05, .1) * (1 - i / 14), rev: .25 });
    this.noiseHit({ x, delay: .45, buf: this.brown, type: 'lowpass', f: 900, f2: 200, a: .2, dec: 1.2 + big, gain: .22, rev: .4 });
  },
  /* fire in a ruin: a few snaps and pops, now and then the low roar of the flames; k 0..1 with the size of the fire */
  burn(x, k = .6) {
    if (!this.ok('burn', .16)) return;
    for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) this.noiseHit({ x, delay: i * rand(.03, .12), buf: this.crk, rate: rand(.9, 1.4), type: 'bandpass', f: rand(1400, 3600), q: 1, dec: rand(.03, .1), gain: rand(.03, .06) * (.5 + k), rev: .15 });
    if (Math.random() < .25) this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 380, a: .25, dec: .7, gain: .06 + .06 * k, rev: .2 });
  },
  // a round cooking off inside a burnt-out hulk
  cookoff(x) { this.noiseHit({ x, f: 2400, hp: 800, dec: .05, drive: this.hard, gain: .18, rev: .4 }); this.noiseHit({ x, delay: .02, buf: this.brown, type: 'lowpass', f: 900, f2: 120, dec: .4, gain: .22, rev: .5 }); },
  // ----- the newspaper: the press thumps, the sheet slaps down and rustles -----
  press() { if (!this.ctx || !this.on) return; for (let i = 0; i < 3; i++) this.noiseHit({ delay: i * .16, buf: this.brown, type: 'lowpass', f: 600, f2: 120, dec: .12, drive: this.dirt, gain: .35, rev: .2, pri: true });
    this.noiseHit({ delay: .55, f: 2600, q: .6, dec: .09, gain: .22, rev: .15, pri: true }); for (let i = 0; i < 6; i++) this.noiseHit({ delay: .65 + i * rand(.04, .09), f: rand(3500, 6000), q: .9, dec: .04, gain: .07, rev: .1 }); },
  // ----- music stings, through the music channel: a wave held, a boss on the road -----
  sting(kind) {
    if (!this.ctx || !this.on || !this.gMusic) return; const c = this.ctx, t = c.currentTime + .05, N = n => 440 * Math.pow(2, (n - 69) / 12);
    const o = c.createGain(); o.gain.value = 1; o.connect(this.gMusic); const rv = c.createGain(); rv.gain.value = .6; o.connect(rv); rv.connect(this.rev);
    const note = (m, t0, dur, g, type = 'sawtooth', lp = 1800) => { const os = c.createOscillator(), gg = c.createGain(), f = this.filt('lowpass', lp); os.type = type; os.frequency.value = N(m); os.detune.value = rand(-6, 6); this.chain(os, f, gg, o);
      gg.gain.setValueAtTime(.0001, t0); gg.gain.linearRampToValueAtTime(g, t0 + .08); gg.gain.setTargetAtTime(.0001, t0 + dur * .6, dur * .25); os.start(t0); os.stop(t0 + dur + .5); };
    if (kind === 'clear') { for (const [m, d] of [[50, 0], [57, 0], [62, .02], [66, .04], [69, .06]]) note(m, t + d, 2.6, .05, 'sawtooth', 1400); note(74, t + .35, 1.8, .035, 'triangle', 3000); note(78, t + .7, 1.6, .03, 'triangle', 3000); }
    else if (kind === 'boss') { for (const [m, d, g] of [[26, 0, .12], [38, 0, .07], [45, .02, .05], [44, 1.1, .06], [32, 1.1, .1]]) note(m, t + d, 2.4, g, 'sawtooth', 700); this.tone({ f: 48, f2: 30, dec: 1.4, gain: .3, drive: this.dirt, pri: true }); }
    setTimeout(() => { try { o.disconnect(); rv.disconnect(); } catch (e) { } }, 6000);
  },
});

// ---------------------------------------------------------------------------
// MIX TRIMS. Every one-shot was rendered offline through the master chain and
// measured (see the notes in the build log): the big guns and explosions peak at
// about -5 dB, while some cues that matter were 25-35 dB below them and simply
// vanished in a fight. These trims lift the quiet ones (in linear gain) so that
// cues the player acts on can be heard, without touching the loud end.
// ---------------------------------------------------------------------------
const MIX_TRIM = {
  missile: 2.5,    // ATGM launches (TOW, Dragon, Kobra, Spandrel): were 16 dB under a tank gun
  whistle: 2,      // incoming shell: the warning that artillery is about to land
  alarm: 2.5,      // missile strikes, breaches: an alert has to cut through
  breech: 3,       // the howitzer crew loading: was barely there
  crush: 2.5, cookoff: 1.6, gull: 1.6, gust: 1.5,
  click: 2.5, sell: 1.6, upgrade: 1.6, coin: 1.4,
  rifle: 1.7, mg: 1.6, ricochet: 1.5,
};
for (const [k, m] of Object.entries(MIX_TRIM)) { const f = AU[k]; if (typeof f !== 'function') continue; AU[k] = function (...a) { const p = this._trim; this._trim = p * m; try { return f.apply(this, a); } finally { this._trim = p; } }; }
