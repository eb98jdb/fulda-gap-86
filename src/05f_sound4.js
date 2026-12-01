// ---------------------------------------------------------------------------
// SOUND PASS 4 (overnight, build 81): fuller jet passes, a little more life in the small arms,
// a quiet battle murmur under the fighting, a calmer interface, and the loudest sounds trimmed.
// ---------------------------------------------------------------------------
(() => {
  const base = { rifle: AU.rifle, mg: AU.mg, howitzer: AU.howitzer, extraTick: AU.extraTick };
  // run a sound with every voice it makes pulled down by k (noiseHit and tone both honour _trim)
  const trimmed = (fn, k) => function (...a) { const o = this._trim; this._trim = o * k; try { return fn.apply(this, a); } finally { this._trim = o; } };
  Object.assign(AU, {
    // the guns that fire all game long sat 3-4 dB above everything else: the big ones keep their weight, lose the fatigue
    howitzer: trimmed(base.howitzer, .82),
    // small arms: brass and bolt. One in four shots throws a faint metallic tick, and the crack's colour
    // steps through three positions so a long firefight no longer sounds like one sample on repeat
    _rr: 0,
    rifle(x, sov) { const k = this._rr = (this._rr + 1) % 3; const o = this._trim; this._trim = o * [1, .9, 1.06][k]; try { base.rifle.call(this, x, sov); } finally { this._trim = o; }
      if (this.ctx && Math.random() < .25 && this.room(false, x)) this.tone({ x, wave: 'triangle', f: rand(5200, 7400), f2: rand(4200, 5000), dec: .05, gain: .012, rev: .1 }); },
    mg(x) { if (!this.ok('mg', .06)) return; const k = this._rr = (this._rr + 1) % 3, f = [1800, 1650, 1950][k];
      this.noiseHit({ x, f, q: .8, hp: 500, dec: .05 + k * .006, drive: this.hard, gain: .2, rev: .25 });
      if (k === 0) this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 420, dec: .06, gain: .1, rev: 0 });   // the gun's own thump every few rounds
      if (Math.random() < .2) this.tone({ x, wave: 'triangle', f: rand(5600, 7600), f2: rand(4400, 5200), delay: rand(.05, .15), dec: .04, gain: .01, rev: .05 }); },
    // a jet going over: the old version was one band of noise. Now there is the turbine's whine dropping in pitch
    // as it passes (Doppler), a deep rumble that swells and fades, and the ripping crackle of the exhaust that
    // arrives just after it has gone by
    jet(x0, x1, dur = 2.4) {
      if (!this.ok('jet', .5)) return;
      const c = this.ctx, t = c.currentTime, P = x => clamp(sX(x) / LW * 2 - 1, -1, 1);
      const o = c.createGain(); o.gain.value = .9 * this._trim; o.connect(this.gFx); const sd = c.createGain(); sd.gain.value = .4; o.connect(sd); sd.connect(this.rev);
      let pan = o; if (c.createStereoPanner) { pan = c.createStereoPanner(); pan.pan.setValueAtTime(P(x0), t); pan.pan.linearRampToValueAtTime(P(x1), t + dur); pan.connect(o); }
      const s = this.src(this.white), f = this.filt('bandpass', 2400, .9), lp = this.filt('lowpass', 5000), g = c.createGain();
      f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(500, t + dur); this.chain(s, f, lp, g, pan);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + dur * .45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t); s.stop(t + dur + .1);
      const w = c.createOscillator(), wb = this.filt('bandpass', 1800, 2.5), wg = c.createGain(); w.type = 'sawtooth';   // turbine whine with Doppler
      const f0 = rand(1500, 1900); w.frequency.setValueAtTime(f0 * 1.12, t); w.frequency.setValueAtTime(f0 * 1.1, t + dur * .38); w.frequency.exponentialRampToValueAtTime(f0 * .78, t + dur * .6); w.frequency.setValueAtTime(f0 * .76, t + dur);
      wb.frequency.setValueAtTime(f0 * 1.1, t); wb.frequency.exponentialRampToValueAtTime(f0 * .8, t + dur * .6);
      this.chain(w, wb, wg, pan); wg.gain.setValueAtTime(0.0001, t); wg.gain.exponentialRampToValueAtTime(.09, t + dur * .45); wg.gain.exponentialRampToValueAtTime(0.0001, t + dur * .9); w.start(t); w.stop(t + dur + .1);
      const r = this.src(this.brown, .8), rl = this.filt('lowpass', 220), rg = c.createGain(); this.chain(r, rl, rg, pan);   // the rumble you feel
      rg.gain.setValueAtTime(0.0001, t); rg.gain.exponentialRampToValueAtTime(.9, t + dur * .5); rg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.05); r.start(t, Math.random()); r.stop(t + dur * 1.1);
      const k = this.src(this.crk, .7), kb = this.filt('bandpass', 900, .7), kg = c.createGain(); this.chain(k, kb, this.shaper(this.dirt), kg, pan);   // exhaust crackle trailing it
      kg.gain.setValueAtTime(0.0001, t + dur * .45); kg.gain.exponentialRampToValueAtTime(.35, t + dur * .6); kg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.1); k.start(t + dur * .45); k.stop(t + dur * 1.15);
      this.noiseHit({ x: x1, buf: this.brown, type: 'lowpass', f: 400, dec: dur * .8, a: dur * .3, gain: .45, rev: .4 });
    },
    // the interface: a soft switch click and a short two-note chime, not square-wave beeps
    click() { if (!this.ok('click', .04)) return; this.noiseHit({ f: 2600, q: 2, dec: .012, gain: .1, rev: 0 }); this.tone({ wave: 'sine', f: 190, f2: 95, dec: .045, gain: .12, rev: 0 }); },
    coin() { if (!this.ok('coin', .08)) return; this.tone({ wave: 'triangle', f: 988, dec: .07, gain: .07, lp: 3200, rev: .1 }); this.tone({ wave: 'triangle', f: 1318, delay: .06, dec: .14, gain: .07, lp: 3200, rev: .12 }); },
    // under a real fight there is always something: a low murmur of engines and guns far off, rising with the battle
    extraTick(dt, live, t) {
      if (base.extraTick) base.extraTick.call(this, dt, live, t);
      const m = this.bed('murmur', (c, g) => { const r = this.src(this.brown, .45); r.loop = true; const lp = this.filt('lowpass', 150), am = c.createGain(); am.gain.value = .7;
        const lfo = c.createOscillator(); lfo.frequency.value = .17; const lg = c.createGain(); lg.gain.value = .3; lfo.connect(lg); lg.connect(am.gain); this.chain(r, lp, am, g); r.start(); lfo.start(); });
      const fight = live && G ? clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1) : 0, night = live && G && G.wx === 'night' ? 1.3 : 1;
      this.bedSet(m, fight * .09 * night, 0, t, 2);
    },
  });
})();
