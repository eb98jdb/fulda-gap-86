// ---------------------------------------------------------------------------
// RECORDED SOUNDS: real recordings (Freesound, CC0 and CC BY; see SFX_CREDITS in 05g_sfxdata.js and the credits
// screen) for the sounds synthesis does worst: helicopter rotors, tracks and diesels, the Abrams turbine, jets and
// transports going over, distant guns and machine guns, incoming shells, radio drop-outs, the
// civil-defence siren, and the weapons (tank guns, howitzers, rockets, missiles, autocannon, machine guns, rifles). Each one is decoded once when the audio starts; until then, or if a clip fails to decode,
// the synthesised sound plays as before. tools/sfx/build_sfx.py cuts and encodes the clips.
// ---------------------------------------------------------------------------
const SFX = {
  buf: {}, state: 0, failed: 0, t0: 0,   // state: 0 not started, 1 decoding, 2 done (t0: when decoding began)
  has(k) { return !!this.buf[k]; },
  b64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; },
  load(c) {
    if (this.state || typeof SFX_DATA === 'undefined' || !c) return;
    this.state = 1; this.t0 = Date.now(); const keys = Object.keys(SFX_DATA); let left = keys.length;
    const done = () => { if (--left <= 0) this.state = 2; };
    for (const k of keys) {
      const ok = b => { this.buf[k] = b; done(); }, bad = () => { this.failed++; done(); };
      try { const p = c.decodeAudioData(this.b64(SFX_DATA[k].d), ok, bad); if (p && p.catch) p.catch(() => { }); } catch (e) { bad(); }
    }
  },
  // a slice of a clip: start at off, play len seconds (or to the end) at rate, with short fades, into dest; returns the source
  play(k, dest, o = {}) {
    const B = this.buf[k], c = AU.ctx; if (!B || !c) return null;
    const t = c.currentTime + (o.delay || 0), rate = o.rate || 1, off = clamp(o.off || 0, 0, B.duration - .05);
    const len = Math.min(o.len || 1e9, (B.duration - off) / rate), fi = Math.min(o.fadeIn ?? .01, len / 3), fo = Math.min(o.fadeOut ?? .08, len / 2);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = B; s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.gain ?? 1, t + fi); g.gain.setValueAtTime(o.gain ?? 1, t + len - fo); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g); g.connect(dest); AU.track(s); s.start(t, off); s.stop(t + len + .02);
    return s;
  },
  // a looping bed between the clip's loop points; returns the source (still running)
  loop(k, dest, gain = 1) {
    const B = this.buf[k], c = AU.ctx, L = SFX_DATA[k] && SFX_DATA[k].loop; if (!B || !c) return null;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = B; s.loop = true;
    if (L) { s.loopStart = L[0]; s.loopEnd = L[1]; }
    g.gain.value = gain; s.connect(g); g.connect(dest); s.start(c.currentTime, L ? L[0] + Math.random() * (L[1] - L[0]) : 0);
    return s;
  },
};

(() => {
  const base = { init: AU.init, _mkLoops: AU._mkLoops, loopTick: AU.loopTick, jet: AU.jet, whistle: AU.whistle, distant: AU.distant, distantMG: AU.distantMG,
    siren: AU.siren, chanOpen: AU.chanOpen, chanClose: AU.chanClose, sceneTick: AU.sceneTick, extraTick: AU.extraTick,
    tankgun: AU.tankgun, howitzer: AU.howitzer, rocket: AU.rocket, missile: AU.missile, autocannon: AU.autocannon, bushmaster: AU.bushmaster, mg: AU.mg, rifle: AU.rifle, ricochet: AU.ricochet };
  // weapons: the recording carries the body of the shot; the synthesised one stays underneath, quieter, for the crack and the
  // sub-bass (and keeps its own throttle: when the synthesised shot is skipped, so is the recording)
  const SYN = .5;
  const layered = (name, key, rec) => function (...a) {
    const k = typeof key === 'function' ? key(...a) : key, before = this.last[k], o = this._trim, has = rec.ok ? rec.ok(...a) : SFX.has(rec.clip);
    if (has) this._trim = o * SYN;
    try { base[name].apply(this, a); } finally { this._trim = o; }
    if (!has || this.last[k] === before || !this.room(false, a[0])) return;
    rec.play.apply(this, a);
  };
  // one firing from a clip of several: a random hit, played to the next hit (or len seconds), never the same one twice running
  const lastHit = {};
  const shot = (k, dest, o = {}) => {
    const H = SFX_DATA[k].hits, B = SFX.buf[k]; if (!H || !B) return null;
    let i = randi(0, H.length - 1); if (H.length > 1 && i === lastHit[k]) i = (i + 1) % H.length; lastHit[k] = i;
    const end = i + 1 < H.length ? H[i + 1] : B.duration;
    return SFX.play(k, dest, Object.assign({ off: H[i], len: Math.min(o.len || 9, end - H[i]), fadeIn: .002, fadeOut: o.fadeOut ?? .06, rate: o.rate || rand(.95, 1.05) }, o.delay ? { delay: o.delay } : {}));
  };
  SFX.shot = shot;   // the animals use it too (06fa_animalsfx.js)
  const MSL = { tow: 'atgm', hellfire: 'atgm', shturm: 'atgm', kobra: 'atgm', law: 'rpg', grad: 'rocket', rockets: 'rocket' };
  // a fake AudioParam, so loopTick can keep setting an oscillator's frequency on a bed that is now a recording
  const param = fn => ({ setTargetAtTime: (v, t, tc) => fn(v, t, tc) });
  const stopAll = L => { if (!L || !L.srcs) return; for (const s of L.srcs) { try { s.stop(); } catch (e) { } } try { L.g.disconnect(); } catch (e) { } };
  Object.assign(AU, {
    init() { base.init.call(this); SFX.load(this.ctx); },
    loopTick(dt) {
      // build the beds once the recordings are decoded (a moment after the first tap), so they start as recordings
      if (!this.loops && SFX.state === 1 && Date.now() - SFX.t0 < 3000) return;   /* never wait more than 3 s */
      base.loopTick.call(this, dt);
    },
    _mkLoops() {
      base._mkLoops.call(this);
      const L = this.loops, c = this.ctx;
      const bed = (old, mk) => { const g = c.createGain(); g.gain.value = 0; g.connect(old.p); const n = mk(g); if (!n) { try { g.disconnect(); } catch (e) { } return old; } stopAll(old); return Object.assign({}, old, n, { g }); };
      // tracked armour: the clank and squeal of tracks over a diesel; the diesel's pitch follows the column's size
      if (SFX.has('track') && SFX.has('diesel')) L.track = bed(L.track, g => {
        const tr = SFX.loop('track', g, 1.9), di = SFX.loop('diesel', g, 1.5); if (!tr || !di) return null;
        return { o: { frequency: param((v, t, tc) => di.playbackRate.setTargetAtTime(clamp(v / 38, .85, 1.15), t, tc)) }, srcs: [tr, di] };
      });
      // wheeled vehicles: a heavy diesel truck (picked 21 Dec) in place of the engine whine and tyre roar
      if (SFX.has('truck')) L.wheel = bed(L.wheel, g => { const s = SFX.loop('truck', g, 3.9); return s ? { srcs: [s] } : null; });
      // rotors: one recorded Huey for NATO helicopters, another played lower for the Soviet ones; the blade rate sets the speed
      for (const [k, clip, base0, lo, hi] of [['rotN', 'rotN', 10.8, .8, 1.45], ['rotS', 'rotS', 24, .72, 1.12]]) if (SFX.has(clip)) L[k] = bed(L[k], g => {
        const s = SFX.loop(clip, g, k === 'rotN' ? 2.8 : 2.7); if (!s) return null;
        return { lfo: { frequency: param((v, t, tc) => s.playbackRate.setTargetAtTime(clamp(Math.sqrt(v / base0), lo, hi), t, tc)) }, srcs: [s] };
      });
    },
    // ----- weapons -----
    tankgun: layered('tankgun', 'tank', { clip: 'tank', play(x, y) { shot('tank', this.out(x, .45, .7 * this._trim, y), { delay: this.sdelay ? this.sdelay(x, y) : 0 }); } }),
    howitzer: layered('howitzer', 'how', { clip: 'arty', play(x, big) { shot('arty', this.out(x, .6, (big ? 1.85 : 1.5) * this._trim), { rate: rand(.92, 1.02) * (big ? .9 : 1) }); } }),
    rocket: layered('rocket', 'rocket', { clip: 'rocket', play(x) { shot('rocket', this.out(x, .5, .85 * this._trim), { len: 2.2 }); } }),
    missile: layered('missile', (x, kind) => 'msl' + (kind || ''), { ok: (x, kind) => SFX.has(MSL[kind]), play(x, kind) {
      const k = MSL[kind]; shot(k, this.out(x, .4, (k === 'rocket' ? .5 : .32) * this._trim), { len: k === 'rocket' ? 1.4 : 2.2, rate: kind === 'grad' ? rand(1, 1.1) : undefined }); } }),
    autocannon: layered('autocannon', (x, low) => 'ac' + (low ? 1 : 0), { clip: 'cannon25', play(x, low) { shot('cannon25', this.out(x, .35, (low ? .33 : .44) * this._trim), { len: .3, rate: low ? rand(.85, .92) : rand(.98, 1.06) }); } }),
    bushmaster: layered('bushmaster', 'bush', { clip: 'cannon25', play(x) { SFX.play('cannon25', this.out(x, .35, .45 * this._trim), { off: 0, rate: rand(.97, 1.03), fadeOut: .3 }); } }),
    mg: layered('mg', 'mg', { clip: 'm60', play(x) { const k = SFX.has('hmg') && Math.random() < .3 ? 'hmg' : 'm60'; shot(k, this.out(x, .25, .23 * this._trim), { len: .16, fadeOut: .05 }); } }),
    rifle: layered('rifle', (x, sov) => sov ? 'ak' : 'rifle', { clip: 'rifle', play(x, sov) {
      if (sov && SFX.has('ak')) shot('ak', this.out(x, .3, .5 * this._trim), { len: .22, fadeOut: .05, rate: rand(.96, 1.04) });   /* a real Kalashnikov (picked 21 Dec) */
      else shot('rifle', this.out(x, .3, (sov ? .27 : .36) * this._trim), { len: .22, fadeOut: .05, rate: sov ? rand(.84, .9) : rand(.97, 1.05) });
      if (SFX.has('brass') && Math.random() < .12) shot('brass', this.out(x, .05, .1 * this._trim), { delay: rand(.15, .3), len: .3 }); } }),
    ricochet: layered('ricochet', 'ric', { clip: 'impact', play(x) { shot('impact', this.out(x, .3, .14 * this._trim), { len: .25 }); } }),
    // jets and transports: the recorded pass lined up with the moment the aircraft is overhead, over a quieter synthesised one
    jet(x0, x1, dur = 2.4) {
      const k = dur >= 4 ? 'jetT' : 'jetF';
      if (!SFX.has(k)) return base.jet.call(this, x0, x1, dur);
      const before = this.last.jet, o = this._trim; this._trim = o * .45;
      try { base.jet.call(this, x0, x1, dur); } finally { this._trim = o; }
      if (this.last.jet === before) return;   // throttled: no jet this time
      const c = this.ctx, t = c.currentTime, P = x => clamp(sX(x) / LW * 2 - 1, -1, 1), pk = SFX_DATA[k].peak, lead = Math.min(pk, dur * .5 + (k === 'jetT' ? 3 : 1.5));
      const out = c.createGain(); out.gain.value = (k === 'jetT' ? .28 : .3) * this._trim; out.connect(this.gFx); const sd = c.createGain(); sd.gain.value = .3; out.connect(sd); sd.connect(this.rev);
      let dest = out; if (c.createStereoPanner) { dest = c.createStereoPanner(); dest.pan.setValueAtTime(P(x0), t + lead - dur * .5); dest.pan.linearRampToValueAtTime(P(x1), t + lead + dur * .5); dest.connect(out); }
      SFX.play(k, dest, { off: pk - lead, len: lead + dur * .5 + (k === 'jetT' ? 5 : 2.5), fadeIn: .6, fadeOut: 1.5 });
    },
    // an incoming shell: the end of a recorded whistle, finishing on the impact
    whistle(x, dur) {
      if (!SFX.has('whistle')) return base.whistle.call(this, x, dur);
      if (!this.ok('whistle', .5) || !this.room(false, x)) return;
      const D = SFX.buf.whistle.duration, rate = dur > D ? D / dur : rand(.94, 1.06);
      SFX.play('whistle', this.out(x, .3, .26 * this._trim), { off: Math.max(0, D - dur * rate), rate, fadeIn: .15, fadeOut: .04 });
    },
    // the battle over the horizon: recorded distant guns and machine guns (each starts on a shot in the recording)
    distant() {
      if (!SFX.has('cannon')) return base.distant.call(this);
      if (!this.ctx || !this.on || !this.room(false)) return;
      const H = SFX_DATA.cannon.hits, x = wX(Math.random() * LW);
      SFX.play('cannon', this.out(x, .7, (.15 + Math.random() * .1) * this._trim, wY(-200)), { off: H[randi(0, H.length - 1)], len: rand(2.2, 3.4), rate: rand(.9, 1.06), fadeIn: .005, fadeOut: .9 });
    },
    distantMG() {
      if (!SFX.has('mg')) return base.distantMG.call(this);
      if (!this.ctx || !this.on || !this.room(false)) return;
      const x = wX(Math.random() * LW);
      SFX.play('mg', this.out(x, .6, .18 * this._trim, wY(-300)), { off: rand(0, SFX.buf.mg.duration - 4), len: rand(1.6, 3.5), rate: rand(.95, 1.05), fadeIn: .05, fadeOut: .5 });
    },
    // the civil-defence siren over the town on the first wave: a recorded Hörmann HLS 273
    siren() {
      if (!SFX.has('siren')) return base.siren.call(this);
      if (!this.ctx || !this.on) return;
      SFX.play('siren', this.out(wX(LW * .3), 1, .15), { delay: .2, fadeIn: .3, fadeOut: 1.5 });
    },
    // a spoken radio line: the odd recorded drop-out (James kept the synthesised hiss, 21 Dec)
    chanOpen(stress = 0) {
      base.chanOpen.call(this, stress);
      if (this.chan && SFX.has('radio') && Math.random() < .18) SFX.play('radio', this.gRadio, { delay: rand(.8, 2.2), off: rand(.2, 5.6), len: rand(.15, .35), gain: .05 + .02 * stress, fadeIn: .01, fadeOut: .03 });
    },
    chanClose(quiet) {
      const C = this.chan;
      base.chanClose.call(this, quiet);
      if (C && !quiet && SFX.has('radio') && Math.random() < .3) SFX.play('radio', this.gRadio, { off: SFX.buf.radio.duration - .45, gain: .05, fadeIn: .01, fadeOut: .05 });
    },
    // now and then, while it is quiet, a helicopter goes over somewhere off the map
    sceneTick(dt) {
      base.sceneTick.call(this, dt);
      const S = this.scene; if (!S || !SFX.has('heliFar')) return;
      S.heli = (S.heli ?? rand(40, 90)) - dt;
      if (S.heli <= 0) {
        S.heli = rand(90, 180); const fight = clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1); if (fight > .5) return;
        const c = this.ctx, t = c.currentTime, l2r = Math.random() < .5, pk = SFX_DATA.heliFar.peak, g = c.createGain(); g.gain.value = .26 * this._trim; g.connect(this.gFx);
        let dest = g; if (c.createStereoPanner) { dest = c.createStereoPanner(); dest.pan.setValueAtTime(l2r ? -.8 : .8, t); dest.pan.linearRampToValueAtTime(l2r ? .8 : -.8, t + pk * 2); dest.connect(g); }
        SFX.play('heliFar', dest, { fadeIn: 2, fadeOut: 3 });
      }
    },
    // the Abrams' gas turbine idling: a faint whine when you are looking at an Abrams position
    extraTick(dt, live, t) {
      base.extraTick.call(this, dt, live, t);
      if (!SFX.has('turbine')) return;
      const B = this.bed('turbine', (c, g) => { SFX.loop('turbine', g, 1); });
      let w = 0, x = 0; if (live) for (const tw of G.towers) if (tw.type === 'th' && tw.branch === 'A') { const n = this.listen(tw.x, tw.y).near ** 2; if (n > w) { w = n; x = tw.x; } }
      this.bedSet(B, Math.min(.06, w * .07), w ? sX(x) / LW * 2 - 1 : 0, t, .6);
      // the battle beyond the map edge, recorded: rises with the fight, under the synthesised murmur
      if (SFX.has('battle')) {
        const bb = this.bed('battle', (c, g) => { SFX.loop('battle', g, 1); });
        const fight = live && G ? clamp(G.enemies.filter(e => e.alive && !e.air).length / 22, 0, 1) : 0;
        this.bedSet(bb, fight * .12, 0, t, 2);
      }
    },
  });
})();
