// ---------------------------------------------------------------------------
// RECORDED SOUNDS II (21 Dec, James's picks from the second search): the Vulcan's rotary cannon (a Phalanx burst from
// US Navy video), the Aist hovercraft (an LCAC landing, US Marine Corps video), rain and thunder, the foghorn, the
// village church bells, the newspaper's printing press and the heartbeat at low lives. US government video is public
// domain (DVIDS); the rest is CC0, public domain or CC BY (SFX_CREDITS, THIRD_PARTY_LICENSES.txt, the credits screen).
// Each falls back to its synthesised sound when its clip is missing.
// ---------------------------------------------------------------------------
(() => {
  const base = { buzzOn: AU.buzzOn, extraTick: AU.extraTick, weather: AU.weather, thunder: AU.thunder, foghorn: AU.foghorn, bell: AU.bell, press: AU.press, heartbeat: AU.heartbeat };
  // level of each recording, matched to the synthesised sound it replaces (test/sfx.py checks they all play)
  const LV = { vulcan: 1.1, aist: 1.9, rain: .55, thunder: 1.4, foghorn: .15, bells: .14, press: .3, heart: .55 };
  Object.assign(AU, {
    // the M163 Vulcan: one recorded rotary-cannon loop per gun while it fires (buzzTick fades and stops it)
    buzzOn(id, x) {
      if (!SFX.has('vulcan')) return base.buzzOn.call(this, id, x);
      if (!this.ctx || !this.on) return;
      const v = this.buzzes[id]; if (v) { v.ttl = .16; return; }
      if (Object.keys(this.buzzes).length >= 4) return;
      const c = this.ctx, t = c.currentTime, env = c.createGain();
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + .02); env.connect(this.out(x, .25, LV.vulcan * this._trim));
      const s = SFX.loop('vulcan', env, 1); if (!s) return; s.playbackRate.value = rand(.95, 1.05);
      this.buzzes[id] = { ttl: .16, env, nodes: [s] };
    },
    // the hovercraft: make the 'aist' bed from the recording before the synthesised one is first asked for
    extraTick(dt, live, t) {
      if (SFX.has('aist') && this.ctx && !(this.beds && this.beds.aist)) this.bed('aist', (c, g) => { SFX.loop('aist', g, LV.aist); });
      base.extraTick.call(this, dt, live, t);
    },
    // rain: the recorded downpour in place of the filtered noise (the storm wind stays synthesised)
    weather(rain, storm) {
      if (SFX.has('rain') && this.ctx && !this.rainG) this.keep(() => {
        const c = this.ctx;
        this.rainG = c.createGain(); this.rainG.gain.value = 0; this.rainG.connect(this.master); SFX.loop('rain', this.rainG, LV.rain * 9);
        const s2 = this.src(this.brown, .7); s2.loop = true; const lp2 = this.filt('lowpass', 380); this.windG = c.createGain(); this.windG.gain.value = 0; this.chain(s2, lp2, this.windG, this.master); s2.start();
      });
      return base.weather.call(this, rain, storm);
    },
    thunder(x, p = 1) {
      if (!SFX.has('thunder')) return base.thunder.call(this, x, p);
      if (!this.ctx || !this.on) return;
      SFX.shot('thunder', this.out(x, .6, LV.thunder * clamp(p, .2, 1.6)), { rate: rand(.85, 1.05), fadeOut: 1.5 });
    },
    // a lighthouse foghorn out at sea: one blast, sometimes two
    foghorn() {
      if (!SFX.has('foghorn')) return base.foghorn.call(this);
      if (!this.ctx || !this.on) return;
      const x = wX(rand(.1, .9) * LW), rate = rand(.92, 1.02);
      SFX.play('foghorn', this.out(x, 1.1, LV.foghorn), { rate, fadeIn: .2, fadeOut: .6 });
      if (Math.random() < .6) SFX.play('foghorn', this.out(x, 1.1, LV.foghorn * .75), { rate, delay: 6.5, fadeIn: .2, fadeOut: .6 });
    },
    // the village church: a few seconds of the bells ringing
    bell(x) {
      if (!SFX.has('bells')) return base.bell.call(this, x);
      if (!this.ctx || !this.on) return;
      SFX.play('bells', this.out(x, .6, LV.bells * this._trim), { off: rand(0, 6), len: rand(6, 8), fadeIn: .4, fadeOut: 2.5 });
    },
    // the newspaper: a printing press running, with the synthesised sheet slapping down over it
    press() {
      if (!SFX.has('press')) return base.press.call(this);
      if (!this.ctx || !this.on) return;
      const o = this._trim; this._trim = o * .5; try { base.press.call(this); } finally { this._trim = o; }
      SFX.play('press', this.out(undefined, .2, LV.press), { off: rand(0, 2), len: 3.2, fadeIn: .05, fadeOut: .8 });
    },
    heartbeat() {
      if (!SFX.has('heart')) return base.heartbeat.call(this);
      if (!this.ctx || !this.on) return;
      SFX.play('heart', this.out(undefined, 0, LV.heart), { fadeIn: .005, fadeOut: .1 });
    },
  });
})();
