// ---------------------------------------------------------------------------
// RECORDED SOUNDS III (21 Dec, James's picks from the overnight search): fires and rounds cooking off, the
// battleship's guns, buildings coming down, the howitzer crew loading, snow underfoot and under tracks, the wind and
// its gusts, waves on the coast, frogs on summer nights, the radio's squelch closing and the submarine dive klaxon for
// breaches and missile strikes. The Kalashnikov and the wheeled vehicles are in 05h_samples.js. All CC0, public
// domain or CC BY (SFX_CREDITS, THIRD_PARTY_LICENSES.txt, the credits screen); each falls back to its synthesised
// sound when its clip is missing.
// ---------------------------------------------------------------------------
(() => {
  const base = { cookoff: AU.cookoff, burn: AU.burn, big16: AU.big16, collapse: AU.collapse, breech: AU.breech, gust: AU.gust, alarm: AU.alarm,
    sqTail: AU.sqTail, _mkLoops: AU._mkLoops, extraTick: AU.extraTick };
  // level of each recording, matched to the synthesised sound it replaces (test/sfx.py checks they all play)
  const LV = { fire: .35, cookoff: .38, b16: 3, collapse: 1.7, bricks: .4, breech: .48, gust: .23, wind: 1, surf: 4.5, snow: .2, frogs: 1, squelch: .13, klaxon: .2 };
  const shot = (...a) => SFX.shot(...a);
  const fightNow = () => clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1);
  const hour = () => typeof todHour === 'function' ? todHour() : 12;
  // play the synthesised version quieter underneath (k), keeping its own throttle; true when it played
  const under = (self, name, k, a) => { const o = self._trim, before = JSON.stringify(self.last); self._trim = o * k; try { base[name].apply(self, a); } finally { self._trim = o; } return JSON.stringify(self.last) !== before; };
  Object.assign(AU, {
    // a burning wreck or building: now and then a few seconds of a real vehicle fire under the synthesised snaps
    burn(x, k = .6) {
      base.burn.call(this, x, k);
      if (!SFX.has('fire') || !this.ctx || !this.on || !this.ok('fireR', 2.2) || !this.room(false, x)) return;
      const D = SFX.buf.fire.duration, len = rand(2.5, 4);
      SFX.play('fire', this.out(x, .25, LV.fire * (.5 + k) * this._trim), { off: rand(0, D - len), len, fadeIn: .5, fadeOut: .9, rate: rand(.92, 1.06) });
    },
    // a round cooking off inside a hulk: two or three cracks of the firecracker string, played low and slow
    cookoff(x) {
      if (!SFX.has('cookoff')) return base.cookoff.call(this, x);
      if (!this.ctx || !this.on || !this.room(false, x)) return;
      const o = this._trim; this._trim = o * .5; try { base.cookoff.call(this, x); } finally { this._trim = o; }
      const rate = rand(.55, .72), dest = this.out(x, .45, LV.cookoff * this._trim);
      for (let i = 0, n = randi(1, 3); i < n; i++) shot('cookoff', dest, { delay: i * rand(.08, .3), len: .35, fadeOut: .1, rate });
    },
    // the sixteen-inch: the recorded turret firing over the synthesised sub-bass and rolling echoes
    big16(x, first) {
      if (!SFX.has('b16')) return base.big16.call(this, x, first);
      if (!under(this, 'big16', .55, [x, first])) return;
      shot('b16', this.out(x, .6, LV.b16 * (first ? 1 : .65) * this._trim), { len: first ? 4 : 2.2, fadeOut: .8, rate: rand(.92, 1.02) });
    },
    // a building coming down: the long wooden collapse for big ones, the short demolition for small, bricks after
    collapse(x, big = 0) {
      if (!SFX.has('collapse')) return base.collapse.call(this, x, big);
      if (!under(this, 'collapse', .45, [x, big])) return;
      const H = SFX_DATA.collapse.hits, i = big > .4 ? 0 : 1, end = i + 1 < H.length ? H[i + 1] : SFX.buf.collapse.duration;
      SFX.play('collapse', this.out(x, .45, LV.collapse * (.75 + .35 * big) * this._trim), { off: H[i], len: end - H[i], fadeIn: .005, fadeOut: .5, rate: rand(.94, 1.04) });
      if (SFX.has('bricks')) SFX.play('bricks', this.out(x, .3, LV.bricks * this._trim), { delay: rand(.35, .7), fadeOut: .4, rate: rand(.9, 1.1) });
    },
    // the howitzer crew: the shell slid into the breech, then the breech block shut
    breech(x) {
      if (!SFX.has('breech')) return base.breech.call(this, x);
      if (!this.ok('breech', .3) || !this.room(false, x)) return;
      const H = SFX_DATA.breech.hits, dest = this.out(x, .25, LV.breech * this._trim);
      SFX.play('breech', dest, { off: H[0], len: H[1] - H[0], fadeIn: .003, fadeOut: .05 });
      SFX.play('breech', dest, { delay: .38, off: H[1], len: H[2] - H[1], fadeIn: .003, fadeOut: .05 });
    },
    // a gust: the recording, at a random pitch and from a random side
    gust(k = 1) {
      if (!SFX.has('gust')) return base.gust.call(this, k);
      if (!this.ctx || !this.on) return;
      SFX.play('gust', this.out(wX(rand(0, LW)), .3, LV.gust * k * this._trim), { fadeIn: .6, fadeOut: 1.5, rate: rand(.85, 1.1) });
    },
    // breaches and missile strikes: the US Navy submarine dive klaxon, twice
    alarm() {
      if (!SFX.has('klaxon')) return base.alarm.call(this);
      if (!this.ok('alarm', 1.6)) return;
      SFX.play('klaxon', this.out(undefined, .2, LV.klaxon * this._trim), { fadeIn: .01, fadeOut: .15 });
    },
    // the radio's squelch closing: one of three recorded end-of-transmission bursts, on the radio channel
    sqTail(d = 0) {
      if (!SFX.has('squelch')) return base.sqTail.call(this, d);
      if (!this.ctx || !this.on) return;
      const g = this.ctx.createGain(); g.gain.value = LV.squelch; g.connect(this.gRadio); setTimeout(() => { try { g.disconnect(); } catch (e) { } }, (d + 2.5) * 1000);
      shot('squelch', g, { delay: d, len: 1.3, fadeOut: .05, rate: rand(.97, 1.03) });
    },
    // the wind for the map: a recorded winter wind in place of the filtered noise
    _mkLoops() {
      base._mkLoops.call(this);
      const L = this.loops, c = this.ctx;
      if (SFX.has('wind') && L && L.wind) { try { L.wind.g.disconnect(); } catch (e) { } const g = c.createGain(); g.gain.value = 0; g.connect(this.gAnimal); SFX.loop('wind', g, LV.wind); L.wind = { g }; }
    },
    extraTick(dt, live, t) {
      // waves and snow: make the beds from the recordings before the synthesised ones are first asked for
      if (this.ctx && !(this.beds && this.beds.surf) && SFX.has('surf')) this.bed('surf', (c, g) => { SFX.loop('surf', g, LV.surf); });
      if (this.ctx && !(this.beds && this.beds.snow) && SFX.has('snowS') && SFX.has('snowC')) this.bed('snow', (c, g) => { SFX.loop('snowS', g, LV.snow * 7); SFX.loop('snowC', g, LV.snow * 4); });
      base.extraTick.call(this, dt, live, t);
      if (!this.ctx) return;
      // burning hulks crackle too, while they are on screen
      if (live && G.hulks) { this._hulkT = (this._hulkT || 0) - dt; if (this._hulkT <= 0) { this._hulkT = rand(.5, 1.1);
        for (const h of G.hulks) if (h.t < 75) { const sx = sX(h.x), sy = sY(h.y); if (sx > -60 && sx < LW + 60 && sy > -60 && sy < LH + 60) { this.burn(h.x, .3 + .3 * (h.big || 1) * (1 - h.t / 75)); break; } } } }
      // frogs on a summer, heath or thaw night by the water, while it is quiet (two marshes, looping out of step)
      if (!SFX.has('frogs')) return;
      const B = this.bed('frogs', (c, g) => { SFX.loop('frogs', g, LV.frogs); if (SFX.has('frogs2')) SFX.loop('frogs2', g, LV.frogs * .7); });
      if (B && !B.an) { B.an = 1; this.keep(() => { try { B.p.disconnect(this.gFx); } catch (e) { } B.p.connect(this.gAnimal); }); }   /* on the animals' volume */
      const hr = hour(), th = live ? MAP.theme : '', wet = live && ((typeof RIVERP !== 'undefined' && RIVERP) || (typeof COAST !== 'undefined' && COAST) || th === 'thaw');
      const on = live && wet && (th === 'summer' || th === 'heath' || th === 'thaw') && !(hr > 6 && hr < 20.5) && fightNow() < .45 && WXV.rain < .3 && WXV.storm < .3;
      this.bedSet(B, on ? .045 : 0, 0, t, 3);
    },
  });
})();
