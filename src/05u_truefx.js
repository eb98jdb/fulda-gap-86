// ---------------------------------------------------------------------------
// TRUER SOUNDS (30 Dec, James: research "to improve accuracy of visual and aural representation"; sources in the three
// research reports he was sent). What changes is only what is heard: rates of fire that decide a battle are as before.
// - fast guns: a gun is heard at its real rate, however many rounds the game counts. The single shots of the recorded
//   25 mm are laid end to end at that rate, so ten a second is a hammer and sixty a second is a tearing buzz;
// - the T-80 has a gas turbine, not a diesel; the BRDM-2, BTR-70 and Ural lorries have petrol engines;
// - propeller aircraft (C-130, An-12, Tu-95) no longer go over with the noise of a jet;
// - missile boats and a surfaced Juliett have big slow diesels.
// ---------------------------------------------------------------------------
const TURBINE_E = { t80: 1, boss: 1 }, PETROL_E = { brdm: 1, btr70: 1, at5: 1, grad: 1 };
/* rounds a second, all barrels together: KPVT 600 a minute; Shilka 3,400; Gepard 1,100; YakB 4,500; GSh-30-2 3,000; two GSh-23 about 7,000 (heard as 80: the ear
   hears no separate shots above that); twin AK-230 2,000; M197 730 */
const GUN_HZ = { kpvt: 10, shilka: 57, gepard: 18, yakb: 75, gsh30: 50, gsh23: 80, ak230: 34, m197: 12 };
(() => {
  const base = { extraTick: AU.extraTick }, bufs = new Map();
  Object.assign(AU, {
    /* one second of a gun firing hz rounds a second; made once for each rate, from the recorded shot if there is one */
    gunTrain(hz, low) {
      const c = this.ctx, key = hz + (low ? 'L' : ''), had = bufs.get(key); if (had && had.c === c && had.rec === SFX.has('cannon25')) return had.b;
      const SR = c.sampleRate, n = SR, b = c.createBuffer(1, n, SR), d = b.getChannelData(0), rec = SFX.has('cannon25'), S = rec ? SFX.buf.cannon25 : null, s = S && S.getChannelData(0), H = S && SFX_DATA.cannon25.hits, L = Math.floor(SR * Math.min(.16, 2.6 / hz)), k = low ? .8 : 1;
      let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;   /* its own dice: the battle's must not be touched */
      for (let i = 0; i < Math.round(hz); i++) {
        const at = Math.floor((i + (R() - .5) * .12) / Math.round(hz) * n + n) % n, a = .85 + R() * .3, o = H && H.length ? Math.floor(H[i % H.length] * S.sampleRate) : 0;
        for (let j = 0; j < L; j++) { const f = (1 - j / L) ** 1.6 * Math.min(1, j / 12); d[(at + j) % n] += a * f * (s ? s[o + Math.floor(j * k * S.sampleRate / SR)] || 0 : (R() * 2 - 1) * Math.exp(-j / SR * 60)); }
      }
      let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; e = .16 / Math.sqrt(e / n + 1e-9); for (let i = 0; i < n; i++) d[i] = Math.max(-1, Math.min(1, d[i] * e));
      bufs.set(key, { c, b, rec }); return b;
    },
    /* one burst, dur seconds long */
    gunBurst(x, kind, dur, o = {}) {
      const hz = GUN_HZ[kind]; if (!this.ok('gun_' + kind, o.gap ?? dur * .8) || !this.room(false, x)) return;
      const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.gunTrain(hz, o.low); s.loop = true;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .008); g.gain.setValueAtTime(1, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .07);
      s.connect(g); g.connect(this.out(x, .3, (o.gain ?? 1) * this._trim)); this.track(s); s.start(t, 0); s.stop(t + dur + .1);
    },
    /* a gun that is fired round by round in the game: the sound holds while the rounds keep coming (buzzTick ends it) */
    gunRun(id, x, kind, o = {}) {
      if (!this.ctx || !this.on) return; id = kind + id; const hold = o.hold || .2, v = this.buzzes[id]; if (v) { v.ttl = hold; return; } if (Object.keys(this.buzzes).length >= 4 || !this.room(false, x)) return;
      const c = this.ctx, t = c.currentTime, env = c.createGain(), s = c.createBufferSource(); s.buffer = this.gunTrain(GUN_HZ[kind], o.low); s.loop = true;
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + .01); s.connect(env); env.connect(this.out(x, .3, (o.gain ?? 1) * this._trim)); s.start(t); this.buzzes[id] = { ttl: hold, env, nodes: [s] };
    },
    /* a propeller aircraft going over: the recorded C-130, lined up with the moment it is overhead; the Bear lower, rougher and with the beat of its paired propellers */
    prop(x0, x1, dur = 4, bear) {
      if (!SFX.has('propC')) return this.jet(x0, x1, dur); if (!this.ok('prop', 1)) return;
      const c = this.ctx, t = c.currentTime, P = x => clamp(sX(x) / LW * 2 - 1, -1, 1), rate = bear ? .74 : 1, pk = SFX_DATA.propC.peak / rate, lead = Math.min(pk, dur * .5 + 3), out = c.createGain(); out.gain.value = (bear ? .5 : .36) * this._trim; out.connect(this.gFx);
      let dest = out; if (c.createStereoPanner) { dest = c.createStereoPanner(); dest.pan.setValueAtTime(P(x0), t + lead - dur * .5); dest.pan.linearRampToValueAtTime(P(x1), t + lead + dur * .5); dest.connect(out); }
      SFX.play('propC', dest, { off: (pk - lead) * rate, len: lead + dur * .5 + 5, rate, fadeIn: .8, fadeOut: 2 });
      if (bear) { const am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); am.gain.value = .7; lfo.frequency.value = 5.5; lg.gain.value = .3; lfo.connect(lg); lg.connect(am.gain); am.connect(dest); this.track(lfo); lfo.start(t); lfo.stop(t + lead + dur * .5 + 5);
        SFX.play('propC', am, { off: (pk - lead) * rate, len: lead + dur * .5 + 5, rate: rate * 1.03, gain: .8, fadeIn: .8, fadeOut: 2 }); }
    },
    extraTick(dt, live, t) {
      base.extraTick.call(this, dt, live, t); if (!this.ctx) return;
      const W = { gtd: [0, 0], petrol: [0, 0], boat: [0, 0], ac130: [0, 0] }, add = (k, w, x) => { const a = W[k]; a[0] += w; a[1] += w * (sX(x) / LW * 2 - 1); };
      if (live) {
        for (const e of G.enemies) { if (!e.alive || e.vis === false || e.stopped && !e.sub) continue; const k = TURBINE_E[e.type] ? 'gtd' : PETROL_E[e.type] ? 'petrol' : e.type === 'osa' || e.type === 'juliett' && !subDeep(e) ? 'boat' : 0; if (k) add(k, this.listen(e.x, e.y).near ** 2 * (e.type === 'osa' ? .5 + (e.cs || 0) / 90 : 1), e.x); }
        for (const j of G.jeeps || []) if (j.alive) add('petrol', .3 * this.listen(j.x, j.y).near ** 2, j.x);
        for (const a of G.air) if (a.k === 'ac130' && a.x !== undefined && !a.down) add('ac130', this.listen(a.x, a.y).near ** 2, a.x);
      }
      const bed = (k, clip, rate, lp, top, per) => { const w = W[k]; if (!w[0] && !(this._tfx && this._tfx[k]) || !SFX.has(clip)) return; (this._tfx = this._tfx || {})[k] = 1;
        const B = this.bed(k, (c, g) => { const f = this.filt('lowpass', lp); f.connect(g); const s = SFX.loop(clip, f, 1); if (s) s.playbackRate.value = rate; }); this.bedSet(B, Math.min(top, per * Math.sqrt(w[0])), w[0] ? w[1] / w[0] : 0, t, .4); };
      bed('gtd', 'turbine', .86, 9000, .16, .1); bed('petrol', 'truck', 1.34, 5200, .8, .32); bed('boat', 'diesel', .62, 1400, .9, .5); bed('ac130', 'propL', .95, 5000, .3, .2);
    },
  });
})();
