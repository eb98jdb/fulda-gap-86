// ---------------------------------------------------------------------------
// SOUNDS OF THE BRIDGING TANK (30 Dec, 07zzl_mtu.js), all made here. It drives with the T-55's own engine and tracks. The laying is a diesel
// held at high revs to work the pump, the whine and groan of the rams as the ends swing over, the drive chain clanking the bridge out over
// its rollers, and seven tonnes of hollow aluminium settling on the bank. Accurate means: heavy, slow, hydraulic; no bang, no motor horn.
// ---------------------------------------------------------------------------
Object.assign(AU, {
  mtuRam(x) {
    if (!this.ok('mtuR', 1)) return; const T = MTU.t.unfold;
    this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 210, f2: 170, q: 2, dec: T, a: .5, sweep: T, drive: this.dirt, gain: .4, rev: .2 });   // engine under load
    this.tone({ x, wave: 'sawtooth', f: 188, f2: 236, dec: T, sweep: T * .8, gain: .05, rev: .2 }); this.tone({ x, wave: 'sine', f: 752, f2: 944, dec: T, sweep: T * .8, gain: .045, rev: .3 });   // the hydraulic pump and its fourth harmonic
    for (const [d, f] of [[.9, 330], [2.2, 290]]) this.noiseHit({ x, delay: d, f, f2: f * .7, q: 9, dec: .7, a: .12, sweep: .6, gain: .3, rev: .5 });   // hinges groaning
    this.clunk(x, T - .15, .5);
  },
  clunk(x, d, g) { this.noiseHit({ x, delay: d, f: 640, f2: 420, q: 5, dec: .16, drive: this.dirt, gain: g * .7, rev: .5 }); this.tone({ x, delay: d, f: 128, f2: 70, dec: .24, gain: g * .5, drive: this.dirt }); },
  mtuSlide(x, y, T) {
    if (!this.ok('mtuS', 1)) return; this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 190, f2: 170, q: 2, dec: T, a: .3, sweep: T, drive: this.dirt, gain: .36, rev: .2 });
    this.noiseHit({ x, f: 900, f2: 760, q: 3, dec: T, a: .4, sweep: T, gain: .07, rev: .3 });   // metal running on rollers
    const n = Math.round(T * 5.5); for (let i = 0; i < n; i++) { const k = i / n, d = T * (k < .5 ? Math.sqrt(k / 2) : 1 - Math.sqrt((1 - k) / 2)); this.noiseHit({ x, delay: d, f: 1500 + (i % 3) * 170, q: 7, dec: .05, gain: .16, rev: .3 }); }   // the chain: slow, quicker, slow again, as the bridge moves
  },
  mtuDown(x) { if (!this.ok('mtuD', 1)) return; this.clunk(x, 0, .9); this.clunk(x, .22, .6); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 300, f2: 70, dec: .8, drive: this.dirt, gain: .7, rev: .6 }); this.noiseHit({ x, delay: .05, f: 420, f2: 300, q: 8, dec: .9, gain: .22, rev: .6 }); },   // it rings a little: the girders are hollow
});
