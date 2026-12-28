// ---------------------------------------------------------------------------
// RECORDED ANIMALS: the herds, poultry, waterfowl and wild animals call with real recordings (Freesound, all CC0; see
// SFX_CREDITS), cut into single calls in tools/sfx/build_sfx.py. Each call picks one at random, never the same twice
// running; a panicking or dying animal calls higher and faster. The birdsong, gulls and night crickets are recordings
// too, and a quiet map gets the odd owl and nightingale after dark, a cock crowing at first light and a farm dog.
// Every one falls back to its synthesised call (06f_ambient.js, 05d_sound2.js) when its clip is missing.
// ---------------------------------------------------------------------------
(() => {
  const base = { _animal: AU._animal, chirp: AU.chirp, cricket: AU.cricket, gull: AU.gull, sceneTick: AU.sceneTick, extraTick: AU.extraTick };
  // level of each animal's recording, matched by ear and meter to its synthesised call (test/sfx.py checks they all play)
  const LV = { cow: .45, sheep: .33, horse: .54, pig: .42, chicken: .3, rooster: .24, rooster2: .24, goose: .36, duck: .2, crow: .34, pigeon: .17,
    deer: .3, boar: .45, buzzard: .4, song: .07, nightingale: .15, owl: .11, gull: .08, dog: .18 };
  // the farm animals 4 dB down (28 Dec mix fix): a cow close by was louder than a tank gun (test/loudness.py)
  for (const k of ['cow', 'sheep', 'horse', 'pig', 'chicken', 'rooster', 'rooster2', 'goose', 'duck']) LV[k] *= .63;
  const call = (k, x, gain, o = {}) => SFX.shot(k, AU.out(x, o.rev ?? .3, gain * LV[k]), Object.assign({ fadeOut: .12, len: o.len || 9 }, o));
  const fightNow = () => clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1);
  const hour = () => typeof todHour === 'function' ? todHour() : 12;
  Object.assign(AU, {
    _animal(kind, x, dying, vol = 1) {
      let k = kind;
      if (kind === 'chicken' && !dying && SFX.has('rooster') && Math.random() < .12) k = 'rooster';
      if (!SFX.has(k)) return base._animal.call(this, kind, x, dying, vol);
      if (!this.ctx || !this.on || SCREEN !== 'play' || !this.room()) return;
      if (!this.ok('an_' + kind, dying ? .3 : .9)) return;
      call(k, x, vol, { delay: rand(0, .08), rate: dying ? rand(1.12, 1.25) : rand(.94, 1.06), len: dying ? .9 : 9 });
    },
    // birdsong in the hedges: a phrase of blackbird or chaffinch
    chirp() {
      if (!SFX.has('song')) return base.chirp.call(this);
      if (!this.ctx || !this.on || !this.room(false)) return;
      this._dest = this.gAnimal; try { call('song', wX(rand(0, LW)), rand(.6, 1), { rev: .35, rate: rand(.96, 1.04), len: 2.6 }); } finally { this._dest = null; }
    },
    // the crickets are a recorded bed now (extraTick below), so the synthesised chirps stop while it plays
    cricket() { if (!SFX.has('crickets')) base.cricket.call(this); },
    gull() {
      if (!SFX.has('gull')) return base.gull.call(this);
      if (!this.ctx || !this.on || !this.room(false)) return;
      this._dest = this.gAnimal; try { call('gull', wX(rand(0, LW)), rand(.6, 1), { rev: .4, rate: rand(.95, 1.05), len: 3 }); } finally { this._dest = null; }
    },
    // the quiet map's own animals: owls and nightingales after dark, the cock at first light, a farm dog now and then
    sceneTick(dt) {
      base.sceneTick.call(this, dt);
      const S = this.scene; if (!S || !this.ctx || !this.on || SCREEN !== 'play') return;
      const th = MAP.theme, hr = hour(), night = hr < 5.5 || hr > 20.5, f = fightNow(), farm = AMB.animals.some(a => a.alive && a.kind === 'chicken');
      if (S.owl === undefined) Object.assign(S, { owl: rand(15, 40), ngale: rand(20, 50), cock: rand(8, 30), dog: rand(30, 80) });
      const due = (k, lo, hi) => (S[k] -= dt) <= 0 && ((S[k] = rand(lo, hi)), true);
      this._dest = this.gAnimal;
      try {
        if (due('owl', 30, 70) && night && f < .4 && SFX.has('owl') && this.room(false)) call('owl', wX(rand(0, LW)), rand(.6, 1), { rev: .5 });
        if (due('ngale', 45, 100) && night && f < .3 && th !== 'winter' && th !== 'thaw' && SFX.has('nightingale') && this.room(false)) call('nightingale', wX(rand(0, LW)), rand(.7, 1), { rev: .45, len: 7 });
        if (due('cock', 50, 110) && hr > 4.8 && hr < 8.5 && farm && f < .5 && SFX.has('rooster') && this.room(false)) call(SFX.has('rooster2') && !(this._cock = !this._cock) ? 'rooster2' : 'rooster', wX(rand(0, LW)), .7, { rev: .4 });
        if (due('dog', 45, 110) && TERRAIN.houses.length && f < .4 && SFX.has('dog') && this.room(false)) {
          const x = wX(rand(.1, .9) * LW), n = randi(1, 3); for (let i = 0; i < n; i++) call('dog', x, rand(.7, 1), { rev: .4, delay: i * rand(.45, .7), len: .7 });
        }
      } finally { this._dest = null; }
    },
    extraTick(dt, live, t) {
      base.extraTick.call(this, dt, live, t);
      if (!SFX.has('crickets')) return;
      // a summer night's crickets, as the synthesised ones were (summer and heath maps, after dark, while it is quiet)
      const B = this.bed('crickets', (c, g) => { SFX.loop('crickets', g, 1); });
      if (B && !B.an) { B.an = 1; this.keep(() => { try { B.p.disconnect(this.gFx); } catch (e) { } B.p.connect(this.gAnimal); }); }   /* on the animals' volume, not the effects' */
      const hr = hour(), th = live ? MAP.theme : '', on = live && (th === 'summer' || th === 'heath') && !(hr > 6 && hr < 19.5) && fightNow() < .5;
      this.bedSet(B, on ? .05 : 0, 0, t, 3);
    },
  });
})();
