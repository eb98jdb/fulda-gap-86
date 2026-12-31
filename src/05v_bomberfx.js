// ---------------------------------------------------------------------------
// SOUNDS OF THE TWO TUPOLEV BOMBERS (30 Dec, 07zzp_backfire.js). Two or four of the largest afterburning engines ever put in an
// aircraft: a deep tearing roar with a crackle on top, far heavier than a fighter. Recordings (SFX) are used where there are any;
// a missing clip leaves what is made here.
// ---------------------------------------------------------------------------
(() => {
  const LV = { heavyJet: .8, sonicB: .9 };
  Object.assign(AU, {
    /* going over from the right, dur seconds from one edge to the other; far: high up, so quieter, duller and longer in coming */
    bomberPass(x0, dur = 5, far) {
      if (!this.ok('bpass', 2)) return; const c = this.ctx, t = c.currentTime, out = c.createGain(); out.gain.value = (far ? .6 : 1) * this._trim; let dest = out; out.connect(this.gBed);
      if (c.createStereoPanner) { dest = c.createStereoPanner(); dest.pan.setValueAtTime(clamp(sX(x0) / LW * 2 - 1, -1, 1), t); dest.pan.linearRampToValueAtTime(-.8, t + dur); dest.connect(out); }
      const lp = this.filt('lowpass', far ? 2600 : 9000); lp.connect(dest);
      if (SFX.has('heavyJet')) { const pk = SFX_DATA.heavyJet.peak || 0, lead = Math.min(pk, dur * .55); SFX.play('heavyJet', lp, { off: pk - lead, len: dur + 5, gain: LV.heavyJet, fadeIn: 1.2, fadeOut: 2.4 }); return; }
      const g = c.createGain(), lo = this.src(this.brown), hi = this.src(this.white), f = this.filt('lowpass', 420), h = this.filt('bandpass', 1500, .6), hg = c.createGain(); hg.gain.value = .22; this.chain(lo, f, g); this.chain(hi, h, hg, g); g.connect(lp);
      h.frequency.setValueAtTime(2300, t); h.frequency.exponentialRampToValueAtTime(420, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.6, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur + 2.5);
      for (const s of [lo, hi]) { s.start(t); s.stop(t + dur + 2.6); }
    },
    /* the shock wave off the nose, and a heartbeat later the one off the tail */
    sonicBoom(x) {
      if (!this.ok('sonicB', 3)) return; if (SFX.has('sonicB')) { SFX.shot('sonicB', this.out(x, .5, LV.sonicB * this._trim), {}); return; }
      for (const d of [0, .16]) { this.tone({ x, delay: d, f: 58, f2: 24, dec: .5, gain: 1.5, drive: this.dirt }); this.noiseHit({ x, delay: d, buf: this.brown, type: 'lowpass', f: 900, f2: 60, dec: .7, gain: 1.7, drive: this.dirt, rev: .9, pri: true }); }
    },
    /* five tonnes falling clear, a second of nothing, then a liquid-fuelled rocket lighting: a bark and a long hard roar */
    kh22(x) {
      if (!this.ok('kh22', .3)) return; const d = .55; if (SFX.has('moskitL')) SFX.shot('moskitL', this.out(x, .4, .4 * this._trim), { rate: .72, delay: d });
      this.noiseHit({ x, delay: d, f: 1300, hp: 400, dec: .12, drive: this.hard, gain: .6, rev: .5, pri: true }); this.noiseHit({ x, delay: d, buf: this.brown, type: 'lowpass', f: 1100, f2: 130, dec: 2.8, a: .05, drive: this.dirt, gain: 1, rev: .8 }); this.noiseHit({ x, delay: d, type: 'bandpass', f: 1800, f2: 480, q: .6, dec: 2.3, gain: .35, rev: .6 });
    },
    /* a solid rocket lighting under the bomber's belly, high up: the crack of it, then a roar that climbs away */
    kh15(x) {
      if (!this.ok('kh15', 1)) return; const d = .55; if (SFX.has('moskitL')) SFX.shot('moskitL', this.out(x, .5, .62 * this._trim), { delay: d });
      else { this.noiseHit({ x, delay: d, f: 1900, hp: 500, dec: .1, drive: this.hard, gain: .6, rev: .5, pri: true }); this.noiseHit({ x, delay: d, buf: this.brown, type: 'lowpass', f: 1500, f2: 160, dec: 2.6, a: .03, drive: this.dirt, gain: 1, rev: .8 }); }
    },
    /* the whistle of a long stick coming down */
    bombStick(x) { if (!this.ok('bstick', 2)) return; for (let i = 0; i < 4; i++) this.tone({ x, delay: i * .12, f: 1500 - i * 90, f2: 620, a: .1, dec: .7, gain: .035, rev: .5 }); },
  });
})();
