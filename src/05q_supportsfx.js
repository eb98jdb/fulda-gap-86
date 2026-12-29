// ---------------------------------------------------------------------------
// SOUNDS OF THE SUPPORT UNITS (28 Dec, 07zze_support.js; James: "ensure you do a full search for suitable sounds").
// Beds, quiet and only heard close by: generators, the motor turning the air-warning radar, the ammunition carrier's
// conveyor, a command post at work (a teletype and a busy room), the fuel pump and a helicopter standing on its pad.
// Shots: boxes of rounds being opened and set down, and the fuel going up. All CC0 but one CC BY (SFX_CREDITS,
// THIRD_PARTY_LICENSES.txt, the credits screen). A missing clip is silence.
// ---------------------------------------------------------------------------
(() => {
  const base = AU.extraTick;
  // level of each recording (test/loudness.py checks the balance), and which units make it
  const BEDS = { gen: [.5, t => t.type === 'ffr' || t.type === 'cp' ? 1 : t.type === 'awr' ? .6 : t.type === 'rap' ? .5 : 0], antenna: [.5, t => t.type === 'awr' ? 1 : 0], conv: [.45, t => t.type === 'ammo' ? 1 : 0], staff: [.55, t => t.type === 'cp' ? 1 : t.type === 'rap' ? .5 : 0], pump: [.6, t => t.type === 'farp' && G.air.some(a => a.farp === t && a.st === 'pad' && a.z < 8) ? 1 : 0] };
  const LV = { heliG: .8, ammobox: .3, fuelup: .5 }, pan = x => clamp(sX(x) / LW * 2 - 1, -1, 1);
  Object.assign(AU, {
    extraTick(dt, live, t) {
      base.call(this, dt, live, t); if (!this.ctx || !SFX.has('gen')) return;
      const L = live ? G.towers.filter(o => TDEF[o.type].sup && o.built >= BUILDUP) : [];
      if (!L.length && !this._sup) return; this._sup = true;   // nothing is made until the first one stands
      for (const k in BEDS) {
        const [lv, f] = BEDS[k], B = this.bed('sup_' + k, (c, g) => { SFX.loop(k, g, lv); }); let w = 0, px = 0;
        for (const o of L) { const n = f(o) * this.listen(o.x, o.y).near ** 2 * (o.supT > 0 ? .4 : 1); if (n > w) { w = n; px = pan(o.x); } }
        this.bedSet(B, Math.min(.3, w * .3), px, t, .5);
      }
      { const B = this.bed('sup_heli', (c, g) => { SFX.loop('heliG', g, LV.heliG); }); let w = 0, px = 0;
        if (L.length) for (const a of G.air) if (a.st === 'pad' && a.z < 8) { const n = this.listen(a.x, a.y).near ** 2; if (n > w) { w = n; px = pan(a.x); } }
        this.bedSet(B, Math.min(.4, w * .4), px, t, .5); }
      // the porters: a box opened or set down now and then
      this._box = (this._box || 0) - dt; if (this._box > 0 || !this.on) return; this._box = rand(2.2, 5);
      const o = L.find(o => o.type === 'ammo' && !(o.supT > 0)); if (!o) return; const w = this.listen(o.x, o.y).near ** 2;
      if (w > .05 && this.room(false, o.x)) SFX.shot('ammobox', this.out(o.x, .2, LV.ammobox * w * this._trim, o.y), { rate: rand(.75, .95) });
    },
    // a refuelling point burning: the fuel going up under the explosion
    fuelUp(x, y) { if (SFX.has('fuelup') && this.ok('fuelup', .5)) SFX.shot('fuelup', this.out(x, .5, LV.fuelup * this._trim, y), { delay: this.sdelay(x, y), fadeOut: .8 }); },
  });
})();
