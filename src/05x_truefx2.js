// ---------------------------------------------------------------------------
// TRUER SOUNDS, second part (30 Dec, James: "accuracy fixes across graphics and sound"). Faults left over from the research reports:
// the Dragon and the Milan shared one plain missile noise; a P-15 and a Tomahawk left with a P-6's; the destroyer's 5-inch gun was an Army howitzer.
// ---------------------------------------------------------------------------
(() => {
  const base = AU.missile, LV = { mk45: 1.08, p15: .28, tlam: .32 };
  Object.assign(AU, {
    missile(x, kind) {
      /* Dragon: a heavy thump out of the tube and no motor behind it; what follows is dragonPop */
      if (kind === 'dragon') { if (!this.ok('msldragon', .12)) return; this.tone({ x, f: 105, f2: 38, dec: .16, gain: .75, drive: this.dirt }); this.noiseHit({ x, f: 900, dec: .09, drive: this.hard, gain: .5, rev: .45, pri: true }); this.noiseHit({ x, delay: .02, type: 'lowpass', f: 1200, f2: 300, dec: .3, gain: .3, rev: .5 }); return; }
      /* Milan: a charge throws it out of the tube, then a small motor burns evenly all the way */
      if (kind === 'milan') { if (!this.ok('mslmilan', .12)) return; this.noiseHit({ x, f: 2000, hp: 600, dec: .06, drive: this.hard, gain: .42, rev: .4, pri: true }); this.tone({ x, f: 130, f2: 55, dec: .09, gain: .3, drive: this.dirt }); this.noiseHit({ x, delay: .12, f: 1500, f2: 1000, q: 1.6, a: .06, dec: 1.5, gain: .32, rev: .3 }); this.noiseHit({ x, delay: .12, f: 4200, hp: 2600, a: .05, dec: 1.2, gain: .06, rev: .2 }); return; }
      return base.call(this, x, kind);
    },
    /* one pair of the Dragon's side rockets: a gunner heard them as popcorn. n: which pop, so no two in a row are alike */
    dragonPop(x, n) { if (!this.ok('dpop', .04)) return; const k = .8 + (n * 7 % 5) * .11; this.noiseHit({ x, f: 1500 * k, q: .9, hp: 350, dec: .045, drive: this.dirt, gain: .26, rev: .3 }); this.tone({ x, f: 210 * k, f2: 90, dec: .04, gain: .14 }); },
    /* the P-15: a solid booster, then a rocket motor's steady harsh roar, with none of a jet's whistle */
    p15(x) {
      if (!this.ok('p15', .3)) return; if (SFX.has('moskitL')) SFX.shot('moskitL', this.out(x, .4, LV.p15 * this._trim), { rate: .92 });
      this.noiseHit({ x, f: 1500, hp: 500, dec: .12, drive: this.hard, gain: .32, rev: .5, pri: true }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 1100, f2: 380, dec: 2.6, a: .04, drive: this.dirt, gain: .44, rev: .7 });
    },
    /* a Tomahawk's booster: the recording is of one */
    tlam(x) { if (!this.ok('tlam', .3)) return; if (SFX.has('moskitL')) return void SFX.shot('moskitL', this.out(x, .45, LV.tlam * this._trim), { rate: 1 }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 900, f2: 200, dec: 2.4, a: .04, drive: this.dirt, gain: .9, rev: .7 }); },
    /* the destroyer's own gun, a sharp crack where a howitzer booms */
    mk45(x) { if (!SFX.has('mk45')) return this.howitzer(x, false); if (!this.ok('mk45', .12) || !this.room(true, x)) return; SFX.shot('mk45', this.out(x, .5, LV.mk45 * this._trim), { rate: rand(.97, 1.03) }); },
  });
})();
