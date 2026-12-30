// ---------------------------------------------------------------------------
// SOUND II: distance and perspective, engine and rotor beds, explosion and
// weapon variety, reactive radio, per-map ambience, ducking and feedback cues.
// Extends AU from 05_audio.js. Recorded beds and effects replace some of these in 05h_samples.js.
// ---------------------------------------------------------------------------
Object.assign(AU, {
  // ----- listener: the camera hangs above the view centre, higher when zoomed out -----
  listen(x, y) {
    const cx = wX(LW / 2), cy = wY(LH / 2), h = 260 / Math.max(.4, ZOOM || 1);
    const d = Math.hypot(x - cx, (y === undefined ? 0 : y - cy) * .85, h);
    return { d, near: clamp(1 - (d - h) / 1500, .12, 1) };
  },
  // speed-of-sound lag for distant bangs: see the flash, then hear it
  sdelay(x, y) { if (x === undefined) return 0; const d = this.listen(x, y).d; return d > 380 ? clamp((d - 380) / 1100, 0, .6) : 0; },
  farBuses() {
    if (this.busFar || !this.ctx) return;
    this.busFar = this.keep(() => this.bus.map(b => { const g = this.ctx.createGain(), lp = this.filt('lowpass', 1500, .5); g.connect(lp); lp.connect(b); return g; }));
  },
  out(x, rev = .2, gain = 1, y) {
    const c = this.ctx, g = c.createGain();
    const sx = x === undefined ? LW / 2 : sX(x), off = Math.max(0, -sx, sx - LW);
    let k = gain * clamp(1 - off / 900, .3, 1) * (1 - .35 * clamp(this.active / this.MAXV, 0, 1)), far = false;
    if (x !== undefined && !this._dest) { const L = this.listen(x, y); k *= .35 + .65 * L.near; rev *= 1 + (1 - L.near) * 1.3; far = L.near < .55; }
    g.gain.value = k;
    const bi = clamp(Math.round(sx / LW * 6), 0, 6); this.farBuses();
    g.connect(this._dest || (far ? this.busFar[bi] : this.bus[bi]));
    if (rev > 0) { const s = c.createGain(); s.gain.value = rev; g.connect(s); s.connect(this.rev); }
    return g;
  },
  noiseHit(o) {
    if (!this.ctx || !this.on || !this.room(o.pri, o.x)) return;
    o = this.jit(o);   // a little pitch, length and level variation per shot, so repeated fire never sounds machine-made
    const c = this.ctx, t = c.currentTime + (o.delay || 0), s = this.src(o.buf || this.white, o.rate || 1), g = c.createGain();
    const f = this.filt(o.type || 'bandpass', o.f || 1000, o.q || .7);
    const nodes = [s, f]; if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.dec));
    if (o.hp) nodes.push(this.filt('highpass', o.hp));
    if (o.drive) nodes.push(this.shaper(o.drive));
    nodes.push(g, this.out(o.x, o.rev ?? .2, (o.gain ?? 1) * this._trim, o.y)); this.chain(...nodes);
    this.env(g, t, o.a || .002, 1, o.dec || .1);
    this.track(s); s.start(t, Math.random() * Math.max(0, s.buffer.duration - ((o.a || .002) + (o.dec || .1)) * (o.rate || 1) - .1)); s.stop(t + (o.a || .002) + (o.dec || .1) + .05);
  },
  tone(o) {
    if (!this.ctx || !this.on || !this.room(o.pri, o.x)) return;
    o = this.jit(o);
    const c = this.ctx, t = c.currentTime + (o.delay || 0), os = c.createOscillator(), g = c.createGain();
    os.type = o.wave || 'sine'; os.frequency.setValueAtTime(o.f, t); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.dec));
    const nodes = [os]; if (o.lp) nodes.push(this.filt('lowpass', o.lp)); if (o.drive) nodes.push(this.shaper(o.drive));
    nodes.push(g, this.out(o.x, o.rev ?? .1, (o.gain ?? 1) * this._trim, o.y)); this.chain(...nodes);
    this.env(g, t, o.a || .005, 1, o.dec || .2, o.curve);
    this.track(os); os.start(t); os.stop(t + (o.a || .005) + (o.dec || .2) + .05);
  },
  // ----- explosions: a recipe per kind, each with a little random variation -----
  explosion(x, p = 1, y, kind = 'shell') {
    if (!this.ok('exp' + kind + (p > 1.4 ? 'b' : 's'), p > 1.4 ? .07 : .045)) return;
    const big = clamp(p, .3, 3.5), dl = this.sdelay(x, y), j = () => rand(.86, 1.16);
    const H = q => this.noiseHit(Object.assign({}, q, { x, y, delay: dl + (q.delay || 0) })), Tn = q => this.tone(Object.assign({}, q, { x, y, delay: dl + (q.delay || 0) }));
    const crackle = (t0, dur, f, g) => { const c = this.ctx, t = c.currentTime + dl + t0, s = this.src(this.crk, rand(.8, 1.25)), fl = this.filt('bandpass', f, .6), gg = c.createGain(); this.chain(s, fl, this.shaper(this.dirt), gg, this.out(x, .5, g, y)); this.env(gg, t, .01, 1, dur); s.start(t); s.stop(t + dur + .3); };
    if (kind === 'mine') { // dull, heavy, then earth raining down
      H({ f: 1800 * j(), hp: 600, dec: .05, drive: this.hard, gain: .3 + .1 * big, rev: .2 });
      H({ buf: this.brown, rate: .8 * j(), type: 'lowpass', f: 900, f2: 55, dec: 1 + .4 * big, sweep: .8, drive: this.dirt, gain: 1.1 + .3 * big, rev: .6 });
      Tn({ f: 62 * j(), f2: 22, dec: .7 + .3 * big, gain: 1 + .3 * big, drive: this.dirt });
      crackle(.25, 1.6, 900, .3); return;
    }
    if (kind === 'cluster') { // a ripple of bomblets
      const n = Math.round(3 + big * 1.5);
      for (let i = 0; i < n; i++) H({ delay: rand(0, .35), f: 2600 * j(), hp: 800, dec: .05, drive: this.hard, gain: .22, rev: .3 });
      H({ buf: this.brown, type: 'lowpass', f: 1500, f2: 90, dec: .7, drive: this.dirt, gain: .6 + .2 * big, rev: .7 });
      Tn({ f: 80 * j(), f2: 30, dec: .4, gain: .5, drive: this.dirt }); return;
    }
    if (kind === 'air') { // airburst or aircraft: all crack and echo, little thump
      H({ f: 3200 * j(), hp: 1200, dec: .06, drive: this.hard, gain: .45 + .12 * big, rev: .5 });
      H({ buf: this.brown, type: 'lowpass', f: 1600 * j(), f2: 140, dec: .8 + .3 * big, drive: this.dirt, gain: .6 + .25 * big, rev: 1 }); return;
    }
    // shell (default) and cook-off share the main blast
    H({ f: 3500 * j(), hp: 1500, dec: .04 + .02 * big, drive: this.hard, gain: .35 + .15 * big, rev: .25 });
    H({ buf: this.brown, rate: (1.1 - big * .12) * j(), type: 'lowpass', f: (1800 + 400 * big) * j(), f2: 90, dec: .6 + .45 * big, sweep: .5 + .4 * big, drive: this.dirt, gain: .7 + .35 * big, rev: .7 });
    Tn({ f: (95 - 10 * big) * j(), f2: 28, dec: .35 + .25 * big, gain: .6 + .35 * big, drive: this.dirt });
    if (big > .5) crackle(.05, 1.2 + .6 * big, 2200 * j(), .25 + .12 * big);
    if (kind === 'cookoff') { // ammunition cooking off: a second blast and popping rounds
      const t2 = rand(.5, 1.1);
      H({ delay: t2, buf: this.brown, type: 'lowpass', f: 1200, f2: 80, dec: .9, drive: this.dirt, gain: .6 + .2 * big, rev: .8 });
      Tn({ delay: t2, f: 70, f2: 26, dec: .5, gain: .6, drive: this.dirt });
      for (let i = 0, n = randi(3, 7); i < n; i++) H({ delay: t2 + rand(.1, 2.2), f: rand(1500, 2800), hp: 700, dec: .03, drive: this.hard, gain: rand(.08, .18), rev: .4 });
    }
  },
  // ----- weapons with their own voices -----
  rifle(x, sov) { if (!this.ok(sov ? 'ak' : 'rifle', .07)) return; if (sov) { this.noiseHit({ x, f: 1600, q: .8, hp: 450, dec: .09, drive: this.dirt, gain: .24, rev: .35 }); this.noiseHit({ x, f: 380, q: 1, dec: .07, gain: .16, rev: 0 }); } else { this.noiseHit({ x, f: 2800, q: .9, hp: 900, dec: .06, drive: this.dirt, gain: .2, rev: .35 }); this.noiseHit({ x, f: 600, q: 1, dec: .04, gain: .1, rev: 0 }); } },
  bushmaster(x) { if (!this.ok('bush', .2)) return; this.noiseHit({ x, f: 1100, q: .8, dec: .1, drive: this.hard, gain: .3, rev: .4 }); this.tone({ x, f: 130, f2: 50, dec: .16, gain: .4, drive: this.dirt }); },
  missile(x, kind) {
    if (!this.ok('msl' + (kind || ''), kind === 'grad' ? .05 : .12)) return;
    const N = o => this.noiseHit(Object.assign({ x }, o)), Tn = o => this.tone(Object.assign({ x }, o));
    switch (kind) {
      case 'tow': N({ f: 1200, dec: .05, drive: this.hard, gain: .35 }); N({ delay: .05, f: 900, f2: 620, q: 2, dec: 1.4, sweep: 1.4, gain: .28, rev: .3 }); N({ delay: .05, f: 3200, hp: 2000, dec: 1.2, gain: .08, rev: .2 }); break;
      case 'law': N({ f: 900, dec: .06, drive: this.hard, gain: .35 }); N({ delay: .03, f: 2000, f2: 900, q: 2, dec: .35, gain: .22, rev: .2 }); break;
      case 'hellfire': N({ f: 2600, hp: 900, dec: .05, drive: this.hard, gain: .4 }); N({ delay: .02, f: 2500, f2: 900, q: 2.5, dec: .8, sweep: .8, gain: .3, rev: .3 }); break;
      case 'stinger': Tn({ f: 90, f2: 40, dec: .08, gain: .4 }); N({ delay: .25, f: 3000, f2: 1200, q: 2, dec: 1, sweep: 1, gain: .32, drive: this.dirt, rev: .35 }); break;
      case 'shturm': case 'kobra': N({ f: 1800, f2: 700, q: 2.5, dec: 1.1, sweep: 1.1, gain: .3, rev: .3 }); N({ f: 400, type: 'lowpass', dec: .4, gain: .3 }); break;
      case 'sam8': N({ buf: this.brown, type: 'lowpass', f: 700, f2: 300, dec: 1.6, a: .05, drive: this.dirt, gain: 1, rev: .6, pri: true }); N({ f: 1300, f2: 600, q: 1.2, dec: 1.4, sweep: 1.4, gain: .45, drive: this.dirt, rev: .5, pri: true }); break;
      case 'sam13': N({ f: 2600, f2: 1100, q: 2, dec: 1.1, sweep: 1.1, gain: .38, drive: this.dirt, rev: .4 }); N({ f: 500, type: 'lowpass', dec: .3, gain: .35 }); break;
      case 'grad': N({ buf: this.brown, type: 'lowpass', f: 900, f2: 300, dec: .5, drive: this.dirt, gain: .55, rev: .5 }); N({ f: 1600, f2: 800, q: 1.5, dec: .3, gain: .25 }); break;
      case 'rockets': for (let i = 0; i < 3; i++) N({ delay: i * .06, f: 1800, f2: 800, q: 2, dec: .25, gain: .2, rev: .2 }); break;
      case 'aam': N({ f: 3000, f2: 1400, q: 2, dec: .6, sweep: .6, gain: .3, rev: .3 }); break;
      default: N({ f: 2200, hp: 800, dec: .06, drive: this.hard, gain: .4 }); N({ delay: .03, f: 1800, f2: 700, q: 3, dec: .9, sweep: .9, gain: .3, rev: .3 });
    }
  },
  tankgun(x, y) {
    if (!this.ok('tank', .15)) return; const dl = this.sdelay(x, y);
    this.noiseHit({ x, y, delay: dl, f: 2600, hp: 1000, dec: .06, drive: this.hard, gain: .5, rev: .3 });
    this.noiseHit({ x, y, delay: dl, buf: this.brown, type: 'lowpass', f: 1400, f2: 150, dec: .7, drive: this.dirt, gain: 1, rev: .55 });
    this.tone({ x, y, delay: dl, f: 85, f2: 35, dec: .45, gain: .8, drive: this.dirt });
  },
  // ----- interface feedback -----
  upgrade(x) { if (!this.ok('upg', .1)) return; this.tone({ x, wave: 'square', f: 523, dec: .07, gain: .05, lp: 3000, rev: .1 }); this.tone({ x, wave: 'square', f: 784, delay: .07, dec: .12, gain: .05, lp: 3000, rev: .1 }); for (let i = 0; i < 3; i++) this.noiseHit({ x, delay: .03 + i * .05, f: 2600, dec: .02, gain: .12 }); },
  sell(x) { if (!this.ok('sell', .1)) return; this.tone({ x, wave: 'square', f: 659, f2: 330, dec: .25, gain: .05, lp: 2500, rev: .1 }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 600, dec: .25, gain: .3 }); },
  heartbeat() { for (const [d, f, g] of [[0, 58, .5], [.2, 50, .38]]) this.tone({ delay: d, f, f2: f * .7, dec: .16, gain: g, rev: 0, pri: true }); },
  // ----- radio: the voice reacts to the situation -----
  radio(len, voice, mood) { this._dest = this.gRadio; try { this._radio(len, voice, mood); } finally { this._dest = null; } },
  _radio(len = 40, voice = 0, mood = {}) {
    if (!this.ctx || !this.on || !this.ok(mood.faint ? 'radioB' : 'radio', .25)) return;
    const c = this.ctx, t0 = c.currentTime + .05, st = mood.stress || 0, faint = !!mood.faint;
    const dur = clamp(len / (30 + st * 8), .7, 2.6) * (faint ? .8 : 1), pitch = (95 + (voice % 7) * 12) * (1 + .12 * st) * (mood.calm ? .92 : 1);
    const G0 = faint ? .035 : .13;
    this.ptt(faint); // the handset switch and the squelch opening (05j)
    if (mood.clickOnly) return; // the line is being spoken aloud: just the click and squelch
    const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(pitch, t0);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.5 + st; vg.gain.value = pitch * (.03 + .015 * st); vib.connect(vg); vg.connect(os.frequency);
    const f1 = this.filt('bandpass', 600, 4), f2 = this.filt('bandpass', 1500, 5), mix = c.createGain(), amp = c.createGain();
    os.connect(f1); os.connect(f2); f1.connect(mix); f2.connect(mix);
    const hp = this.filt('highpass', faint ? 600 : 380), lp = this.filt('lowpass', faint ? 2000 : 2900);
    this.chain(mix, amp, hp, lp, this.shaper(st >= 2 ? this.hard : this.dirt), this.out(undefined, 0, G0));
    amp.gain.setValueAtTime(0, t0);
    let t = t0; const sy = st >= 2 ? [.06, .11] : st ? [.07, .14] : mood.calm ? [.1, .19] : [.08, .17];
    while (t < t0 + dur) {
      const syl = rand(sy[0], sy[1]), pause = Math.random() < (st ? .12 : .2) ? rand(.05, .12) : rand(.01, .03);
      amp.gain.setTargetAtTime(rand(.55, 1), t, .018); amp.gain.setTargetAtTime(0, t + syl, .02);
      f1.frequency.setTargetAtTime(rand(300, 850), t, .03); f2.frequency.setTargetAtTime(rand(900, 2300), t, .03);
      os.frequency.setTargetAtTime(pitch * rand(.9, 1.15 + .1 * st), t, .05);
      t += syl + pause;
    }
    amp.gain.setTargetAtTime(0, t0 + dur, .02);
    this.track(os); os.start(t0); vib.start(t0); os.stop(t0 + dur + .2); vib.stop(t0 + dur + .2);
    const s = this.src(this.white), hg = c.createGain(); this.chain(s, this.filt('bandpass', 2400, .5), hg, this.out(undefined, 0, faint ? .012 : .025 + .01 * st));
    hg.gain.setValueAtTime(0, t0); hg.gain.setTargetAtTime(1, t0, .01); hg.gain.setTargetAtTime(0, t0 + dur, .02); s.start(t0, Math.random()); s.stop(t0 + dur + .2);
    if (faint) return;
    // gunfire bleeding through an open mic on a unit under fire
    if (mood.gun) for (let i = 0, n = 2 + st * 2; i < n; i++) this.noiseHit({ delay: rand(.1, dur), f: 1400, q: 1.2, hp: 600, dec: .05, drive: this.hard, gain: .05 + .02 * st, rev: 0, pri: true });
    if (Math.random() < .12) this.noiseHit({ delay: dur * rand(.3, .7), f: 1800, q: .7, hp: 600, dec: .05, gain: .05, rev: 0, pri: true }); // a "break" in transmission
    this.sqTail(dur + .05);
    // duck the battle under the voice so it always cuts through
    const fx = this.gFx.gain; fx.cancelScheduledValues(t0); fx.setTargetAtTime(this.vol.fx * this.TRIM.fx * .62, t0, .06); fx.setTargetAtTime(this.vol.fx * this.TRIM.fx, t0 + dur + .1, .3);
  },
  // ----- continuous beds: armour, wheels, rotors, wind -----
  loops: null,
  mkLoops() { this.keep(() => this._mkLoops()); },
  _mkLoops() {
    const c = this.ctx, L = {}, pan = () => c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    const end = (g) => { const p = pan(); g.connect(p); p.connect(this.gFx); return p; };
    { // tracked armour: diesel rumble, low growl, the squeal and clank of tracks
      const g = c.createGain(); g.gain.value = 0; const p = end(g);
      const r = this.src(this.brown, .6); r.loop = true; this.chain(r, this.filt('lowpass', 230), g);
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 38; const og = c.createGain(); og.gain.value = .35; this.chain(o, this.filt('lowpass', 150), og, g);
      const n = this.src(this.white); n.loop = true; const nb = this.filt('bandpass', 2700, 2.2), am = c.createGain(); am.gain.value = 0; const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 7; const lg = c.createGain(); lg.gain.value = .07; lfo.connect(lg); lg.connect(am.gain); this.chain(n, nb, am, g);
      r.start(); o.start(); n.start(); lfo.start(); L.track = { g, p, o, lfo, srcs: [r, o, n, lfo] };
    }
    { // wheeled: higher engine whine and tyre roar
      const g = c.createGain(); g.gain.value = 0; const p = end(g);
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 92; this.chain(o, this.filt('lowpass', 520), g);
      const r = this.src(this.brown, .9); r.loop = true; this.chain(r, this.filt('bandpass', 420, .8), g);
      o.start(); r.start(); L.wheel = { g, p, o, srcs: [o, r] };
    }
    for (const k of ['rotS', 'rotN']) { // helicopter blade slap: noise amplitude-modulated at the blade-pass rate
      const g = c.createGain(); g.gain.value = 0; const p = end(g);
      const r = this.src(this.brown, 1); r.loop = true; const bp = this.filt('bandpass', 280, .9), am = c.createGain(); am.gain.value = .25;
      const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 12; const lg = c.createGain(); lg.gain.value = .75; lfo.connect(lg); lg.connect(am.gain);
      const th = c.createOscillator(); th.frequency.value = 55; const tg = c.createGain(); tg.gain.value = 0; const lg2 = c.createGain(); lg2.gain.value = .4; lfo.connect(lg2); lg2.connect(tg.gain);
      this.chain(r, bp, am, g); this.chain(th, tg, g); const wh = c.createOscillator(); wh.type = 'triangle'; wh.frequency.value = 1150; const wg = c.createGain(); wg.gain.value = .012; this.chain(wh, wg, g);
      r.start(); lfo.start(); th.start(); wh.start(); L[k] = { g, p, lfo, srcs: [r, lfo, th, wh] };
    }
    { // wind for the map: band-passed noise, slowly gusting
      const g = c.createGain(); g.gain.value = 0; const r = this.src(this.brown, .5); r.loop = true; const bp = this.filt('bandpass', 500, .6);
      const lfo = c.createOscillator(); lfo.frequency.value = .08; const lg = c.createGain(); lg.gain.value = 250; lfo.connect(lg); lg.connect(bp.frequency);
      this.chain(r, bp, g, this.gAnimal); r.start(); lfo.start(); L.wind = { g };
    }
    this.loops = L;
  },
  setLoop(L, gain, pan, t) { L.g.gain.setTargetAtTime(gain, t, .3); if (L.p.pan) L.p.pan.setTargetAtTime(clamp(pan, -.8, .8), t, .3); },
  loopTick(dt) {
    if (!this.ctx || !this.on) return;
    if (!this.loops) this.mkLoops();
    // the beds glide on a .3 s time constant, so 10 updates a second is plenty; every frame flooded Safari's
    // automation timelines (about 600 events a second) and the scene timers still need the full dt
    this._lpAcc = (this._lpAcc || 0) + dt; if (this._lpAcc < .1) return; dt = this._lpAcc; this._lpAcc = 0;
    const L = this.loops, t = this.ctx.currentTime, live = SCREEN === 'play' && G && !G.paused;
    const acc = { track: [0, 0], wheel: [0, 0], rotS: [0, 0, 0], rotN: [0, 0, 0] };
    const add = (k, w, x, rate) => { const a = acc[k]; if (rate !== undefined) { if (w > a[0]) { a[0] = w; a[1] = sX(x) / LW * 2 - 1; a[2] = rate; } return; } a[0] += w; a[1] += w * (sX(x) / LW * 2 - 1); };
    if (live) {
      for (const e of G.enemies) {
        if (!e.alive || e.vis === false) continue; const n = this.listen(e.x, e.y).near, w = n * n;
        if (e.air) { if (ROTOR_E[e.type] && !(e.type === 'v80' && typeof SFX !== 'undefined' && SFX.has('v80R'))) add('rotS', e.type === 'mi26' ? w * 1.6 : w, e.x, e.type === 'hind' ? 20 : e.type === 'mi26' ? 17.6 : 17); continue; }
        if (e.sub) continue;   // missile boats and surfaced submarines: 05u_truefx.js
        if (e.stopped || e.def.r <= 6) continue;
        if (PETROL_E[e.type] && SFX.has('truck')) continue;   /* petrol engines and gas turbines have beds of their own: 05u_truefx.js */
        if (WHEELED[e.type]) add('wheel', w * .8, e.x); else add('track', w * (TURBINE_E[e.type] ? .22 : e.arm >= 3 ? 1 : .65), e.x);
      }
      if (!(typeof SFX !== 'undefined' && SFX.has('truck'))) for (const j of G.jeeps || []) if (j.alive) add('wheel',   /* else a petrol engine, 05u */ .3 * this.listen(j.x, j.y).near ** 2, j.x);
      for (const a of G.air) if (a.x !== undefined && (a.k === 'huey' || a.k === 'uh60' || a.k === 'apache' || (a.k === 'chinook' && !(typeof SFX !== 'undefined' && SFX.has('chin'))) || a.k === 'mh6' || a.k === 'ch53' || a.k === 'gazelle' || a.k === 'lynx' || a.k === 'puma' || a.k === 'sh2' || (a.k === 'kiowa' && !(typeof SFX !== 'undefined' && SFX.has('kioR')))) && a.st !== 'away') add('rotN', this.listen(a.x, a.y).near ** 2, a.x, a.ah64 ? 19 : a.id === 'jolly' ? 18.5 : { huey: 10.8, uh60: 17.5, apache: 10.8, chinook: 11.7, sh2: 19.9, mh6: 34, ch53: 21, gazelle: 19, lynx: 22, puma: 18, kiowa: 26.3 }[a.k] || 17);
    }
    const tr = acc.track, wh = acc.wheel;
    this.setLoop(L.track, Math.min(.5, .2 * Math.sqrt(tr[0])), tr[0] ? tr[1] / tr[0] : 0, t); if (!L.track.off) L.track.o.frequency.setTargetAtTime(34 + 8 * Math.min(1, tr[0] / 4), t, .5);
    this.setLoop(L.wheel, Math.min(.22, .09 * Math.sqrt(wh[0])), wh[0] ? wh[1] / wh[0] : 0, t);
    for (const k of ['rotS', 'rotN']) { const a = acc[k]; this.setLoop(L[k], Math.min(.5, a[0] * .45), a[1], t); if (a[2]) L[k].lfo.frequency.setTargetAtTime(a[2], t, .2); }
    const th = MAP && MAP.theme, menu = !live && SCREEN !== 'play', gust = menu ? .06 : th === 'winter' ? .07 : th === 'heath' || th === 'thaw' ? .05 : .03;
    L.wind.g.gain.setTargetAtTime(gust * (G && (G.wx === 'snow' || G.wx === 'blizzard') && live ? (G.wx === 'blizzard' ? 2.2 : 1.5) : 1), t, 1);
    this._trackW = tr[0]; this._trackPan = tr[0] ? tr[1] / tr[0] : 0; if (this.extraTick) this.extraTick(dt, live, t);
    if (live) this.sceneTick(dt); else if (menu && !XMAS.scr(SCREEN)) this.menuTick(dt);   /* the guns are quiet at Christmas */
  },
  // ----- the menus: wind, the war rumbling somewhere over the horizon, the odd jet going over -----
  menuTick(dt) {
    const M = this.menuS || (this.menuS = { gun: rand(3, 6), jet: rand(12, 20) });
    if ((M.gun -= dt) <= 0) { M.gun = rand(6, 14); const n = Math.random() < .3 ? randi(2, 4) : 1; for (let i = 0; i < n; i++) setTimeout(() => this.distant(), i * rand(250, 700)); }
    // jets: the title screen's flybys make their own sound as they cross
  },
  // ----- the map's own background: birds, insects, bells, sirens, the distant battle, the heartbeat -----
  sceneTick(dt) {
    const S = this.scene || (this.scene = { bird: 3, bug: 0, bell: rand(40, 80), dist: 6, mg: 10, net: 8, beat: 0 }), th = MAP.theme, hr = typeof todHour === 'function' ? todHour() : 12;
    const fight = clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1), day = hr > 6 && hr < 19.5;
    S.bird -= dt; if (S.bird <= 0) { S.bird = rand(2, 6) + fight * 8; if (th !== 'winter' && day && fight < .6) this.chirp(); }
    S.bug -= dt; if (S.bug <= 0) { S.bug = rand(.4, 1.2); if ((th === 'summer' || th === 'heath') && !day && fight < .5) this.cricket(); }
    if (MAP.town) { S.bell -= dt; if (S.bell <= 0) { S.bell = rand(70, 140); if (fight < .4) this.bell(wX(rand(.2, .8) * LW)); } }
    S.dist -= dt; if (S.dist <= 0) { S.dist = lerp(13, 2.5, fight) * rand(.7, 1.3); this.distant(); }
    S.mg -= dt; if (S.mg <= 0) { S.mg = lerp(16, 3, fight) * rand(.7, 1.3); if (fight > .2) this.distantMG(); }
    S.net -= dt; if (S.net <= 0) { S.net = rand(6, 14); if (fight > .4) this.radio(rand(20, 45), randi(0, 50), { faint: true }); }
    S.beat -= dt; if (G.lives > 0 && G.lives <= 5 && S.beat <= 0) { S.beat = .7 + G.lives * .08; this.heartbeat(); }
  },
  chirp() { this._dest = this.gAnimal; try { const x = wX(rand(0, LW)), n = randi(2, 4), f = rand(3200, 5200); for (let i = 0; i < n; i++) this.tone({ x, delay: i * rand(.08, .14), wave: 'sine', f: f * rand(.95, 1.1), f2: f * rand(.7, 1.3), dec: .06, gain: .025, rev: .3 }); } finally { this._dest = null; } },
  cricket() { this._dest = this.gAnimal; try { const x = wX(rand(0, LW)); for (let i = 0; i < 3; i++) this.noiseHit({ x, delay: i * .045, f: 4600, q: 9, dec: .03, gain: .02, rev: .1 }); } finally { this._dest = null; } },
  bell(x) { for (const [m, g] of [[1, .05], [2, .03], [2.4, .025], [3, .018], [4.2, .012]]) this.tone({ x, f: 196 * m, dec: 4, a: .005, gain: g, rev: .9, pri: true }); },
  siren() { if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + .2, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(560, t + 3); o.frequency.setValueAtTime(560, t + 6); o.frequency.linearRampToValueAtTime(200, t + 10); this.chain(o, this.filt('lowpass', 900), g, this.out(wX(LW * .3), 1, .5)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + 2); g.gain.setValueAtTime(.12, t + 7); g.gain.linearRampToValueAtTime(0, t + 10); o.start(t); o.stop(t + 10.2); },
  distant() { if (!this.ctx || !this.on) return; const x = wX(Math.random() * LW); this.noiseHit({ x, y: wY(-200), buf: this.brown, type: 'lowpass', f: 300, f2: 80, a: .02, dec: 1.6, gain: .25 + Math.random() * .2, rev: .8 }); },
  distantMG() { const x = wX(Math.random() * LW), n = randi(4, 9), r = rand(.07, .11); for (let i = 0; i < n; i++) this.noiseHit({ x, y: wY(-300), delay: i * r, f: 900, q: .8, type: 'lowpass', dec: .05, gain: .07, rev: .6 }); },

  // dressing for a spoken line: the browser's voice cannot be filtered, so it is wrapped in an open radio channel
  // (band-limited hiss, crackle and the occasional fade) from the moment it starts until the squelch closes
  chanOpen(stress = 0) {
    if (!this.ctx || !this.on) return; this.chanClose(true);
    const c = this.ctx, t = c.currentTime, s = this.src(this.white); s.loop = true;
    // a soft carrier hiss, not grit: no distortion on the noise, a narrower band, well under the voice (build 79: it used to sound like sand in a tube)
    const bp = this.filt('bandpass', 2300, .9), lp = this.filt('lowpass', 3200), g = c.createGain(); g.gain.value = 0;
    const wob = c.createOscillator(), wg = c.createGain(); wob.frequency.value = rand(.6, 1.4); wg.gain.value = .004; wob.connect(wg); wg.connect(g.gain);
    this.chain(s, bp, lp, g, this.gRadio); g.gain.setTargetAtTime(.009 + .005 * stress, t, .02);
    s.start(t, Math.random()); wob.start(t);
    const pops = setInterval(() => { if (!this.chan) return; this._dest = this.gRadio; try { this.noiseHit({ f: rand(1200, 3200), q: 1.2, hp: 600, dec: rand(.01, .04), gain: rand(.008, .02), rev: 0, pri: true }); } finally { this._dest = null; } }, rand(450, 900));   // the odd faint pop, not a constant crackle
    const fx = this.gFx.gain; fx.cancelScheduledValues(t); fx.setTargetAtTime(this.vol.fx * this.TRIM.fx * .55, t, .08);
    this.chan = { s, wob, g, pops };
  },
  chanClose(quiet) {
    const C = this.chan; if (!C || !this.ctx) return; this.chan = null; clearInterval(C.pops);
    const t = this.ctx.currentTime; C.g.gain.setTargetAtTime(0, t, .03); C.s.stop(t + .2); C.wob.stop(t + .2);
    this.gFx.gain.setTargetAtTime(this.vol.fx * this.TRIM.fx, t + .1, .3);
    if (quiet) return; this._dest = this.gRadio;
    try { this.sqTail(.02); } finally { this._dest = null; }
  },
});
