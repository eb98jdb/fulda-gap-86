// ---------------------------------------------------------------------------
// RECORDED SOUNDS V (28 Dec, James: "Ship those ten sound additions", from the 28 Dec sound review): the real A-10
// gun, the An-2's radial engine, a Chieftain crushing a car, a shell whining in before the battleship's shells land,
// ejection seats and parachutes, the nuclear blast's long rumble, an RAF Tornado at low level, engineers digging,
// and three launches for the heavy test units (HAWK, Lance, Giant Viper). All CC0 or CC BY (SFX_CREDITS,
// THIRD_PARTY_LICENSES.txt, the credits screen). Each falls back to what played before when its clip is missing:
// the synthesised sound, or silence where there was none.
// ---------------------------------------------------------------------------
(() => {
  const base = { brrrt: AU.brrrt, crush: AU.crush, freight: AU.freight, jet: AU.jet, rocket: AU.rocket, missile: AU.missile, extraTick: AU.extraTick };
  // level of each recording, matched to the sound it replaces or sits beside (test/sfx.py checks they all play,
  // test/loudness.py checks the balance)
  const LV = { gau8: .75, crushR: .32, shellW: .32, eject: .2, chute: .35, nukeR: .95, tornado: .73, an2: 1.65, dig: .5, launch: .6, miclic: .75 };
  const SHELL_BLAST = 7.0;   // seconds into 'shellW' where the shell lands
  // play the older sound quieter underneath (k), keeping its own throttle; true when it played
  const under = (self, name, k, a) => { const o = self._trim, before = JSON.stringify(self.last); self._trim = o * k; try { base[name].apply(self, a); } finally { self._trim = o; } return JSON.stringify(self.last) !== before; };
  const pan = x => clamp(sX(x) / LW * 2 - 1, -1, 1);
  Object.assign(AU, {
    // the A-10's GAU-8: a real burst over the synthesised one
    brrrt(x) {
      if (!SFX.has('gau8')) return base.brrrt.call(this, x);
      if (!this.ok('gau8', .8)) return;
      under(this, 'brrrt', .35, [x]);
      SFX.shot('gau8', this.out(x, .5, LV.gau8 * this._trim), { rate: rand(.97, 1.03), fadeOut: .5 });
    },
    // tracks rolling over a car, a fence or a roof: a Chieftain crushing a car
    crush(x) {
      if (!SFX.has('crushR')) return base.crush.call(this, x);
      if (!under(this, 'crush', .5, [x]) || !this.room(false, x)) return;
      SFX.shot('crushR', this.out(x, .3, LV.crushR * this._trim), { rate: rand(.92, 1.06), fadeOut: .4 });
    },
    // the battleship's shells going over: a recorded whine that lands on the impact, dur seconds from now
    freight(x0, x1, dur = 2.4) {
      if (!SFX.has('shellW')) return base.freight.call(this, x0, x1, dur);
      if (!under(this, 'freight', .5, [x0, x1, dur])) return;
      const off = Math.max(0, SHELL_BLAST - dur);
      SFX.play('shellW', this.out(x1, .45, LV.shellW * this._trim), { off, len: SHELL_BLAST - off + 3.5, fadeIn: .3, fadeOut: 2 });
    },
    // a pilot ejecting (07zz_eject.js): the seat's rocket; then the canopy opening. Silent before these clips.
    eject(x, y) {
      if (!SFX.has('eject') || !this.ok('eject', .3) || !this.room(false, x)) return;
      SFX.shot('eject', this.out(x, .35, LV.eject * this._trim, y), { delay: this.sdelay(x, y), fadeOut: .4 });
    },
    chute(x, y) {
      if (!SFX.has('chute') || !this.ok('chute', .3) || !this.room(false, x)) return;
      SFX.shot('chute', this.out(x, .3, LV.chute * this._trim * this.listen(x, y).near, y), { rate: rand(.95, 1.05) });
    },
    // the B61 (detonateNuke in 07c_strikes.js): the long rolling rumble under the synthesised blast
    nuke(x, y) {
      if (!SFX.has('nukeR') || !this.ctx || !this.on) return;
      SFX.play('nukeR', this.out(x, .6, LV.nukeR * this._trim, y), { delay: .15, fadeIn: .02, fadeOut: 5, rate: .94 });
    },
    // an RAF Tornado running in at two hundred feet, in place of the generic jet
    tornado(x0, x1, dur = 2.6) {
      if (!SFX.has('tornado')) return base.jet.call(this, x0, x1, dur);
      if (!this.ok('jet', .5)) return;
      SFX.play('tornado', this.out((x0 + x1) / 2, .4, LV.tornado * this._trim), { fadeIn: .4, fadeOut: 2.5 });
    },
    // launches for the heavy test units (fuldagap.cc/heavy/ calls these; the live game does not yet)
    hawkLaunch(x) {   // HAWK: a heavy rocket motor, lighter than Lance
      if (!SFX.has('rocket')) return base.missile.call(this, x, 'tow');
      if (!under(this, 'missile', .4, [x, 'tow'])) return;
      SFX.shot('rocket', this.out(x, .5, LV.launch * .8 * this._trim), { len: 2.4, rate: rand(1, 1.08), fadeOut: .8 });
    },
    lanceLaunch(x) {   // Lance: the same motor, deeper and longer
      if (!SFX.has('rocket')) { base.rocket.call(this, x); return base.missile.call(this, x, 'tow'); }
      if (!under(this, 'rocket', .4, [x])) return;
      SFX.shot('rocket', this.out(x, .55, LV.launch * this._trim), { len: 2.4, rate: rand(.8, .86), fadeOut: 1 });
    },
    viperLaunch(x) {   // Giant Viper: the rocket dragging the hose out (a US line charge launch)
      if (!SFX.has('miclic')) return base.rocket.call(this, x);
      if (!this.ok('miclic', .5)) return;
      SFX.play('miclic', this.out(x, .45, LV.miclic * this._trim), { fadeIn: .005, fadeOut: 1.5 });
    },
    extraTick(dt, live, t) {
      base.extraTick.call(this, dt, live, t);
      if (!this.ctx) return;
      // the An-2 Colt: its radial engine, flying low or ticking over in a field
      if (SFX.has('an2')) {
        const B = this.bed('an2', (c, g) => { SFX.loop('an2', g, LV.an2); });
        let w = 0, px = 0;
        if (live) for (const e of G.enemies) if (e.type === 'an2' && e.alive) { const n = this.listen(e.x, e.y).near ** 2 * (e.air ? 1 : .45); if (n > w) { w = n; px = pan(e.x); } }
        this.bedSet(B, Math.min(.4, w * .4), px, t, .4);
      }
      // engineers at work: a spade now and then from the nearest work party
      if (SFX.has('dig') && live && this.on) {
        this._dig = (this._dig || 0) - dt;
        if (this._dig <= 0) {
          this._dig = rand(.7, 1.4); let best = null, w = .05;
          for (const T of G.towers) { const C = T.crew; if (T.type !== 'ce' || !C || C.st !== 'work') continue; const n = this.listen(C.x, C.y).near ** 2; if (n > w) { w = n; best = C; } }
          if (best && this.room(false, best.x)) SFX.shot('dig', this.out(best.x, .2, LV.dig * w * this._trim, best.y), { rate: rand(.9, 1.1) });
        }
      }
    },
  });
})();
