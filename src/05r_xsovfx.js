// ---------------------------------------------------------------------------
// SOUNDS OF THE SOVIET EXPERIMENTAL UNITS (29 Dec, 07zzj_xsov.js): the laser charging and its hum while the beam is on, Drozd's
// double crack, the TOS-1's heavy launches and fuel-air blasts, the V-80's rotor. Made here at first; since 30 Dec a recording
// lies over each but the blast (James picked number 5 of the overnight review), and the M203 has its own. All CC0. A missing clip leaves what was made here.
// ---------------------------------------------------------------------------
(() => {
  const base = AU.extraTick, missile = AU.missile, LV = { tosL: .3, laserR: .5, m203: .5, drozdR: .5, v80R: 1 };
  const rec = (self, k, x, o = {}) => { if (SFX.has(k)) SFX.shot(k, self.out(x, .4, LV[k] * self._trim), Object.assign({ rate: rand(.95, 1.05) }, o)); };
  Object.assign(AU, {
    extraTick(dt, live, t) {
      base.call(this, dt, live, t); if (!this.ctx) return;
      { const V = live ? G.enemies.filter(e => e.alive && e.type === 'v80') : []; if ((V.length || this._v80) && SFX.has('v80R')) { this._v80 = true; let w = 0, x = 0; for (const e of V) { const n = this.listen(e.x, e.y).near ** 2; if (n > w) { w = n; x = e.x; } }
        this.bedSet(this.bed('v80', (c, g) => { SFX.loop('v80R', g, LV.v80R); }), Math.min(.5, w * .5), w ? clamp(sX(x) / LW * 2 - 1, -1, 1) : 0, t, .3); } }
      const L = live ? G.enemies.filter(e => e.alive && e.las && e.las.on > 0) : []; if (!L.length && !this._las) return; this._las = true;   // nothing is made until the first beam
      const B = this.bed('laser', (c, g) => { const am = c.createGain(); am.gain.value = .6; const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 24; const lg = c.createGain(); lg.gain.value = .4; lfo.connect(lg); lg.connect(am.gain); lfo.start();   // the pulses of the laser over the hum of its generator
        for (const [w, f, v] of [['sawtooth', 100, .5], ['sine', 1480, .16], ['sine', 1492, .16]]) { const o = c.createOscillator(); o.type = w; o.frequency.value = f; const k = c.createGain(); k.gain.value = v; this.chain(o, this.filt('lowpass', 2200), k, f > 1000 ? am : g); o.start(); } am.connect(g); if (SFX.has('laserR')) SFX.loop('laserR', g, LV.laserR * 2); });
      let w = 0, x = 0; for (const e of L) { const n = this.listen(e.x, e.y).near ** 2; if (n > w) { w = n; x = e.x; } } this.bedSet(B, Math.min(.2, w * .2), w ? clamp(sX(x) / LW * 2 - 1, -1, 1) : 0, t, .15);
    },
    laser(x) { if (!this.ok('laser', .5)) return; this.tone({ x, wave: 'sine', f: 240, f2: 2600, dec: .7, sweep: .55, gain: .16, rev: .4 }); this.noiseHit({ x, delay: .5, f: 4200, hp: 2500, dec: .12, drive: this.hard, gain: .22, rev: .4 }); this.tone({ x, delay: .5, f: 120, f2: 60, dec: .3, gain: .3, drive: this.dirt }); },
    drozd(x) { if (!this.ok('drozd', .1)) return; for (const [d, g] of [[0, .5], [.07, .65]]) { rec(this, 'drozdR', x, { delay: d }); this.noiseHit({ x, delay: d, f: 3000, hp: 1200, dec: .05, drive: this.hard, gain: g, rev: .4, pri: true }); this.noiseHit({ x, delay: d, buf: this.brown, type: 'lowpass', f: 900, f2: 160, dec: .28, drive: this.dirt, gain: g, rev: .4 }); } },
    tosLaunch(x) { if (!this.ok('tosL', .16)) return; rec(this, 'tosL', x, { fadeOut: 1 }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 620, f2: 200, dec: .8, a: .03, drive: this.dirt, gain: .75, rev: .5 }); this.noiseHit({ x, f: 1100, f2: 480, q: 1.4, dec: .55, sweep: .55, gain: .3, rev: .4 }); },
    /* a fuel-air burst is a long push, not a crack */
    tosBlast(x) { if (!this.ok('tosB', .2)) return; this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 420, f2: 60, dec: 1.5, a: .05, drive: this.dirt, gain: 1.7, rev: .7 }); this.tone({ x, f: 58, f2: 24, dec: .9, gain: 1.1, drive: this.dirt }); },
    /* a rifleman's grenade launcher: a hollow thump */
    m203(x) { if (!this.ok('m203', .09)) return; this.noiseHit({ x, f: 600, dec: .07, gain: .25, rev: .2 }); rec(this, 'm203', x); },
    /* the quietest missile in the game by 10 dB until 30 Dec */
    missile(x, kind) { if (kind !== 'aam') return missile.call(this, x, kind); const o = this._trim; this._trim = o * 2; try { missile.call(this, x, kind); } finally { this._trim = o; } },
  });
})();
