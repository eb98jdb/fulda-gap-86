// ---------------------------------------------------------------------------
// INTERFACE AND RADIO SOUNDS, 1980s KIT (22 Dec): the menus, the supply count and the radio key sounded like a
// home computer. Now they sound like the equipment of the time: a toggle switch on a vehicle panel, the mechanical
// counter and terminal tone of a supply log, ammunition-box latches and a ratchet for building and upgrading, and
// a handset press-to-talk switch with a short squelch tail on the radio (no roger beep: Clansman and PRC-77 sets
// had none). All synthesised; the levels match the sounds they replace.
// ---------------------------------------------------------------------------
(() => {
  const base = { build: AU.build };
  const trim = (fn, k) => function (...a) { const p = this._trim; this._trim = p * k; try { return fn.apply(this, a); } finally { this._trim = p; } };
  const UI = {
    // a metal-bodied toggle switch: the snap of the lever, its body thunk, and the faint second detent
    click() { if (!this.ok('click', .04)) return;
      this.noiseHit({ f: 3600, q: 3, dec: .008, gain: .12, rev: 0 });
      this.tone({ wave: 'sine', f: 150, f2: 80, dec: .035, gain: .11, rev: 0 });
      this.noiseHit({ delay: .016, f: 2300, q: 3, dec: .006, gain: .04, rev: 0 }); },
    // supplies arrive: two clacks of a mechanical tally counter, then the soft tone of a green-screen terminal
    coin() { if (!this.ok('coin', .08)) return;
      for (const [d, g] of [[0, .08], [.045, .065]]) { this.noiseHit({ delay: d, f: 2900, q: 4, dec: .01, gain: g, rev: 0 }); this.tone({ delay: d, wave: 'sine', f: 420, f2: 300, dec: .02, gain: .04, rev: 0 }); }
      this.tone({ delay: .095, wave: 'triangle', f: 1046, dec: .11, gain: .075, lp: 2200, rev: .08 }); },
    // a position goes in: the dig and sandbag thump as before, then an ammunition box latch snapping shut
    build(x) { const t = this.last.build; base.build.call(this, x); if (this.last.build !== t) this.latch(x, .24, 1); },
    // the latch: a hard click and a short ring of thin steel
    latch(x, d = 0, k = 1) {
      this.noiseHit({ x, delay: d, f: 2100, q: 5, dec: .025, gain: .14 * k, rev: .05 });
      this.tone({ x, delay: d, wave: 'triangle', f: 640, f2: 590, dec: .07, gain: .035 * k, rev: .1 });
      this.tone({ x, delay: d + .003, wave: 'sine', f: 1710, dec: .05, gain: .012 * k, rev: .1 }); },
    // an upgrade: a spanner ratchet tightening, four clicks rising, then the latch
    upgrade(x) { if (!this.ok('upg', .1)) return;
      for (let i = 0; i < 4; i++) this.noiseHit({ x, delay: i * .045, f: 2500 + i * 250, q: 4, dec: .012, gain: .07 + i * .015, rev: .05 });
      this.tone({ x, wave: 'sine', f: 220, f2: 140, dec: .06, gain: .06, rev: 0 });
      this.latch(x, .2, .9); },
    // a position is sold back: the latch opens and the crate is set down
    sell(x) { if (!this.ok('sell', .1)) return;
      this.latch(x, 0, .8);
      this.noiseHit({ x, delay: .09, buf: this.brown, type: 'lowpass', f: 520, dec: .22, gain: .32 });
      this.tone({ x, delay: .09, wave: 'triangle', f: 300, f2: 210, dec: .1, gain: .04, rev: .1 }); },
    // the radio's press-to-talk switch on the handset: a plastic clack and the carrier coming up
    ptt(faint) { if (faint) return;
      this.noiseHit({ f: 3100, q: 2.5, dec: .009, gain: .09, rev: 0, pri: true });
      this.tone({ wave: 'sine', f: 240, f2: 120, dec: .03, gain: .05, rev: 0, pri: true });
      this.noiseHit({ delay: .012, f: 1700, q: .7, hp: 600, dec: .05, gain: .045, rev: 0, pri: true }); },
    // the squelch closing: a short hiss falling away as the carrier drops, and the switch released
    sqTail(d = 0) {
      this.noiseHit({ delay: d, f: 2600, f2: 1500, sweep: .1, q: .8, hp: 800, dec: .11, gain: .06, rev: 0, pri: true });
      this.noiseHit({ delay: d + .1, f: 2800, q: 2.5, dec: .007, gain: .05, rev: 0, pri: true }); },
  };
  Object.assign(AU, UI);
  // the mix trims for these were set in 05e on the old voices; sell and upgrade keep theirs
  for (const k of ['sell', 'upgrade']) AU[k] = trim(AU[k], MIX_TRIM[k]);
})();
