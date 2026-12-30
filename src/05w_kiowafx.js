// ---------------------------------------------------------------------------
// THE KIOWA'S SOUND (30 Dec, 07zzq_kiowa.js): a real OH-58D with its rotor turning, filmed from a few metres by the 82nd Combat Aviation
// Brigade. Four blades at 395 turns a minute beat 26.4 times a second, twice as fast as a Huey, over the whine of a small turbine.
// Without the recording the ordinary rotor bed plays at that beat (05d_sound2.js).
// ---------------------------------------------------------------------------
(() => {
  const base = AU.extraTick;
  AU.extraTick = function (dt, live, t) {
    base.call(this, dt, live, t); if (!this.ctx || !SFX.has('kioR')) return;
    const L = live ? G.air.filter(a => a.k === 'kiowa') : []; if (!L.length && !this._kio) return; this._kio = true; let w = 0, x = 0;
    for (const a of L) { const n = this.listen(a.x, a.y).near ** 2; if (n > w) { w = n; x = a.x; } }
    this.bedSet(this.bed('kiowa', (c, g) => { SFX.loop('kioR', g, 1); }), Math.min(.4, w * .4), w ? clamp(sX(x) / LW * 2 - 1, -1, 1) : 0, t, .3);
  };
})();
