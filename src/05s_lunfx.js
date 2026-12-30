// ---------------------------------------------------------------------------
// SOUNDS OF THE LUN (30 Dec, 07zzk_lun.js): eight turbofans going by, its missiles leaving and landing, and the crash. Made here;
// recordings are laid over them where there are any (SFX). A missing clip leaves what was made here.
// ---------------------------------------------------------------------------
(() => {
  const base = AU.extraTick, LV = { lunJet: 1, moskitL: .28, hullG: .5 };
  const rec = (self, k, x, o = {}) => { if (SFX.has(k)) { SFX.shot(k, self.out(x, .4, LV[k] * self._trim), Object.assign({ rate: rand(.96, 1.04) }, o)); return true; } return false; };
  Object.assign(AU, {
    extraTick(dt, live, t) {
      base.call(this, dt, live, t); if (!this.ctx) return;
      const V = live ? G.enemies.filter(e => e.lun && e.alive && e.lun.st === 'run') : []; if (!V.length && !this._lun) return; this._lun = true;
      const B = this.bed('lun', (c, g) => { const n = c.createBufferSource(); n.buffer = this.brown; n.loop = true; this.chain(n, this.filt('lowpass', 520), g); n.start(); if (SFX.has('lunJet')) SFX.loop('lunJet', g, LV.lunJet); });
      let w = 0, x = 0; for (const e of V) { const n = this.listen(e.x, e.y).near ** 2; if (n > w) { w = n; x = e.x; } } this.bedSet(B, Math.min(.55, w * .55), w ? clamp(sX(x) / LW * 2 - 1, -1, 1) : 0, t, .25);
    },
    /* a solid booster the size of a telegraph pole: a crack, then a long tearing roar that goes away */
    moskit(x) { if (!this.ok('moskit', .3)) return; rec(this, 'moskitL', x); this.noiseHit({ x, f: 2400, hp: 900, dec: .08, drive: this.hard, gain: .5, rev: .5, pri: true }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 900, f2: 180, dec: 1.7, a: .04, drive: this.dirt, gain: .7, rev: .7 }); this.noiseHit({ x, f: 1500, f2: 420, q: 1, dec: 1.2, sweep: 1.2, gain: .4, rev: .5 }); },
    moskitHit(x) { this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 700, f2: 50, dec: 1.3, drive: this.dirt, gain: 2.1, rev: .8, pri: true }); this.tone({ x, f: 70, f2: 26, dec: .8, gain: 1.3, drive: this.dirt }); },
    /* a hull giving way: the groan of a real ship, or long low creaks made here */
    shipGroan(x) { if (!this.ok('groan', 4)) return; if (!rec(this, 'hullG', x)) for (let i = 0; i < 4; i++) this.tone({ x, f: rand(70, 120), f2: rand(40, 60), dec: 1.4, delay: i * 1.1, gain: .4, rev: .8, drive: this.dirt }); },
    lunCrash(x) { this.moskitHit(x); this.noiseHit({ x, delay: .25, type: 'bandpass', f: 900, f2: 300, q: .5, dec: 3, a: .3, gain: .8, rev: .7 }); },
  });
})();
