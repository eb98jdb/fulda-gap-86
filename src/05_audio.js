// ---------------------------------------------------------------------------
// AUDIO: gritty WebAudio synthesis (noise, saturation, sub thumps, debris
// crackle, convolution reverb). Everything throttled per sound.
// ---------------------------------------------------------------------------
/* a damaged setting falls back to the default: it used to stop every sound */
function readVol(text) { const v = { music: .8, fx: 1, radio: .9, animal: .8 }; try { const s = JSON.parse(text || '{}') || {}; for (const k in v) if (Number.isFinite(s[k])) v[k] = clamp(s[k], 0, 1); } catch (e) { } return v; }
const AU = {
  ctx: null, on: true, last: {}, active: 0, MAXV: 36, VOL: .42,
  // music look-ahead: notes are queued this far ahead so a slow frame on a tablet never leaves a gap
  get AHEAD() { return this.LITE ? .5 : .25; },
  // phones and tablets (every iPad browser is Safari underneath): fewer simultaneous voices and a shorter
  // reverb tail so the audio thread never runs out of time, which is what makes sound crackle and stutter
  LITE: /iPad|iPhone|iPod|Android/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)),
  // iPad/iPhone: Safari only lets audio start inside a tap, mutes Web Audio when the silent switch is on,
  // and parks the context in 'interrupted' after the screen locks or the app is switched. Handle all three.
  unlock() {
    const c = this.ctx; if (!c) return;
    if (c.state !== 'running') { try { const p = c.resume(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
    if (!this.kicked) { try { const src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, c.sampleRate); src.connect(c.destination); src.start(0); this.kicked = true; } catch (e) { } }
  },
  init() {
    if (this.ctx) { this.unlock(); return; }
    // iPad/iPhone: ask for media playback (plays with the silent switch on) BEFORE the context exists; changing it
    // afterwards interrupts the running audio. Let Safari pick its own buffer size and sample rate.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    // a bigger output buffer ('playback') trades a few ms of latency for far fewer underruns, which is what
    // stutters on an iPad when the game is busy; older Safari ignores or rejects the option, so fall back
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.ctx = new C({ latencyHint: 'playback' }); } catch (e2) { this.ctx = new C(); } } catch (e) { this.ctx = null; return; }
    this.reaper();
    this.persist++;
    this.ctx.onstatechange = () => { this.state = this.ctx.state; };
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.on ? this.VOL : 0;
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -18; this.comp.knee.value = 10; this.comp.ratio.value = 4; this.comp.attack.value = .004; this.comp.release.value = .3;
    this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -4; this.lim.knee.value = 0; this.lim.ratio.value = 20; this.lim.attack.value = .001; this.lim.release.value = .12;
    this.post = c.createGain(); this.post.gain.value = .85;
    // speaker stage: flat for headphones; for small speakers (iPad, laptop) it cuts the bass they cannot play,
    // re-voices that bass as audible harmonics, and adds presence so guns and voices cut through
    this.spkHP = c.createBiquadFilter(); this.spkHP.type = 'highpass'; this.spkHP.Q.value = .7;
    this.spkPres = c.createBiquadFilter(); this.spkPres.type = 'peaking'; this.spkPres.frequency.value = 3200; this.spkPres.Q.value = .8;
    this.spkLo = c.createBiquadFilter(); this.spkLo.type = 'lowpass'; this.spkLo.frequency.value = 160;
    this.spkSat = c.createWaveShaper(); this.spkSat.curve = this.shaperCurve(6); this.spkSat.oversample = '2x';
    this.spkHarm = c.createBiquadFilter(); this.spkHarm.type = 'highpass'; this.spkHarm.frequency.value = 220;
    this.spkMix = c.createGain();
    this.master.connect(this.spkHP); this.spkHP.connect(this.spkPres); this.spkPres.connect(this.comp);
    this.master.connect(this.spkLo); this.spkLo.connect(this.spkSat); this.spkSat.connect(this.spkHarm); this.spkHarm.connect(this.spkMix); this.spkMix.connect(this.comp);
    // a gentle soft clip ahead of the limiter takes the edge off the biggest peaks so the limiter stops pumping
    this.soft = c.createWaveShaper(); this.soft.curve = this.softCurve(); this.soft.oversample = '2x';
    this.softIn = c.createGain(); this.softIn.gain.value = .5; this.softOut = c.createGain(); this.softOut.gain.value = 2;
    this.comp.connect(this.softIn); this.softIn.connect(this.soft); this.soft.connect(this.softOut); this.softOut.connect(this.lim); this.lim.connect(this.post); this.post.connect(c.destination);
    this.applySpeakers();
    // shared stereo buses (avoids a panner per sound)
    this.bus = [];
    // mix groups: effects, radio voices, animals, music, each with its own volume
    this.gFx = c.createGain(); this.gRadio = c.createGain(); this.gAnimal = c.createGain(); this.gMusic = c.createGain();
    /* weather, wind and passing jets: they follow the Effects slider but are not ducked under the radio */
    this.gBed = c.createGain();
    for (const g of [this.gFx, this.gRadio, this.gAnimal, this.gMusic, this.gBed]) g.connect(this.master);
    this.applyVol();
    for (let i = 0; i < 7; i++) { const g = c.createGain(); let n = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = (i / 3 - 1) * .7; g.connect(p); n = p; } n.connect(this.gFx); this.bus.push(g); }
    this.rev = c.createConvolver(); this.rev.buffer = this.LITE ? this.impulse(1.3, 2.6) : this.impulse(2, 2.5); this.MAXV = this.LITE ? 16 : 26;
    this.revG = c.createGain(); this.revG.gain.value = .55; this.rev.connect(this.revG); this.revG.connect(this.master);
    this.white = this.noise('white', 2); this.brown = this.noise('brown', 3); this.crk = this.crackle(2.5);
    this.dirt = this.shaperCurve(3); this.hard = this.shaperCurve(8);
    this.loopify(this.brown); this.loopify(this.white);
    this.ambient();
    this.persist--;
    this.unlock();
  },
  // Every sound builds its own little chain of filters and gains and never tore it down. Chrome tidies those
  // quickly; Safari keeps pulling every finished chain still wired to the mix until garbage collection runs,
  // so in a long fight the audio thread ran out of time and the sound stuttered. Now each source, when it
  // starts, takes ownership of the nodes built for it and disconnects them a moment after it ends.
  // Long-lived nodes (buses, beds, music sends) are built inside keep() and are never collected.
  persist: 0, _pend: [], reaped: 0, score: false, _trim: 1,
  keep(fn) { this.persist++; try { return fn(); } finally { this.persist--; } },
  reaper() {
    const c = this.ctx, A = this;
    for (const k of ['createGain', 'createBiquadFilter', 'createWaveShaper', 'createStereoPanner', 'createConvolver', 'createDelay']) {
      const f = c[k]; if (typeof f !== 'function') continue;
      c[k] = function (...a) { const n = f.apply(c, a); if (!A.persist) { A._pend.push(n); if (A._pend.length > 400) A._pend.splice(0, 200); } return n; };
    }
    for (const k of ['createOscillator', 'createBufferSource']) {
      const f = c[k]; if (typeof f !== 'function') continue;
      c[k] = function (...a) {
        const n = f.apply(c, a); if (A.persist) return n;
        A._pend.push(n); const st = n.start;
        n.start = function (...b) {
          const own = A._pend; A._pend = [];
          // a jet's crackle starts after its roar and outlasts it on the same panner: leave those wired in longer
          const late = own.some(x => x.pan) ? 1500 : 400;
          if (own.length) n.addEventListener('ended', () => setTimeout(() => { for (const x of own) { try { x.disconnect(); } catch (e) { } } A.reaped += own.length; }, late));
          if (!A.score) { A.parts++; n.addEventListener('ended', () => { if (A.ctx === c) A.parts = Math.max(0, A.parts - 1); }); }   // 05o_voices.js
          return st.apply(n, b);
        };
        return n;
      };
    }
  },
  // speaker mode: 'auto' picks small speakers on a touch device (iPad), full range elsewhere
  spk: (() => { try { return localStorage.getItem('fuldagap86_spk') || 'auto'; } catch (e) { return 'auto'; } })(),
  smallSpk() { return this.spk === 'small' || (this.spk === 'auto' && this.LITE); },
  applySpeakers() {
    if (!this.spkHP) return; const t = this.ctx.currentTime, sm = this.smallSpk();
    this.spkHP.frequency.setTargetAtTime(sm ? 130 : 18, t, .05); this.spkPres.gain.setTargetAtTime(sm ? 4 : 0, t, .05); this.spkMix.gain.setTargetAtTime(sm ? .55 : 0, t, .05);
  },
  cycleSpeakers() { this.spk = { auto: 'small', small: 'full', full: 'auto' }[this.spk] || 'auto'; try { localStorage.setItem('fuldagap86_spk', this.spk); } catch (e) { } this.applySpeakers(); },
  // runs between a x0.5 and a x2 gain, so the curve's -1..1 covers real levels of -2..2: linear to 0.6, then rounds off towards 1
  softCurve() { const n = 4096, a = new Float32Array(n); for (let i = 0; i < n; i++) { const r = (i / (n - 1) * 2 - 1) * 2, m = Math.abs(r); a[i] = (m < .6 ? r : Math.sign(r) * (.6 + .4 * Math.tanh((m - .6) / .4))) / 2; } return a; },
  TRIM: { fx: .66, music: .7, radio: 1, animal: 1 },   // headroom: these buses were driving the limiter 3-4 dB over
  vol: (() => { try { return readVol(localStorage.getItem('fuldagap86_vol')); } catch (e) { return readVol(''); } })(),
  applyVol() { if (!this.ctx) return; const t = this.ctx.currentTime; const T = this.TRIM; this.gBed.gain.setTargetAtTime(this.vol.fx / .8, t, .03);   /* 1 at the standard setting */
    this.gFx.gain.cancelScheduledValues(t);   /* a radio message has booked the old volume for when it ends: forget that, or the slider jumps back */
    this.gFx.gain.setTargetAtTime(this.vol.fx * T.fx, t, .03); this.gRadio.gain.setTargetAtTime(this.vol.radio * T.radio, t, .03); this.gAnimal.gain.setTargetAtTime(this.vol.animal * T.animal, t, .03); this.gMusic.gain.setTargetAtTime(this.vol.music * T.music, t, .03); },
  setVol(k, v) { this.vol[k] = clamp(v, 0, 1); this.applyVol(); try { localStorage.setItem('fuldagap86_vol', JSON.stringify(this.vol)); } catch (e) { } },
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? this.VOL : 0, this.ctx.currentTime, .05); },
  loopify(b) { const d = b.getChannelData(0), n = d.length, f = 4000; for (let i = 0; i < f; i++) { const t = i / f; d[n - f + i] = d[n - f + i] * (1 - t) + d[i] * t; } },
  impulse(dur, decay) { const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < 200 ? i / 200 : 1); } return b; },
  noise(kind, dur) { const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; },
  crackle(dur) { const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const t = i / n, p = .012 * Math.pow(1 - t, 2.2) + .0008; if (Math.random() < p) { const a = (Math.random() * .9 + .1) * (1 - t); const len = 20 + Math.random() * 120; for (let k = 0; k < len && i + k < n; k++) d[i + k] += (Math.random() * 2 - 1) * a * (1 - k / len); } } return b; },
  // world sounds (they have a position) vary a little every time, in pitch and length, so a rifle or a
  // shell whistle firing every second no longer sounds like the same sample on a loop; interface sounds stay fixed
  jit(o) {
    if (o.x === undefined || o.fixed) return o;
    const p = 1 + (Math.random() * 2 - 1) * .07, l = 1 + (Math.random() * 2 - 1) * .12, q = Object.assign({}, o);
    if (q.f) q.f *= p; if (q.f2) q.f2 *= p; if (q.rate) q.rate *= p; if (q.dec) q.dec *= l; if (q.sweep) q.sweep *= l; if (q.gain) q.gain *= 1 + (Math.random() * 2 - 1) * .1;
    return q;
  },
  shaperCurve(k) { const n = 2048, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; cv[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return cv; },
  ok(key, gap) { if (!this.ctx || !this.on) return false; const t = this.ctx.currentTime; if (this.LITE) gap *= 1.6; const busy = this.active / this.MAXV; if (busy > .45) gap *= 1 + (busy - .45) * 3; if (this.last[key] && t - this.last[key] < gap) return false; this.last[key] = t; return true; },
  out(x, rev = .2, gain = 1) { // returns input node routed to pan → master + reverb send
    const c = this.ctx, g = c.createGain();
    let sx = x === undefined ? LW / 2 : sX(x); const off = Math.max(0, -sx, sx - LW); g.gain.value = gain * clamp(1 - off / 900, .3, 1) * (1 - .35 * clamp(this.active / this.MAXV, 0, 1));   // pull each sound back a little in a crowded mix so the limiter doesn't crunch
    const bi = clamp(Math.round(sx / LW * 6), 0, 6);
    g.connect(this._dest || this.bus[bi]);
    if (rev > 0) { const s = c.createGain(); s.gain.value = rev; g.connect(s); s.connect(this.rev); }
    return g;
  },
  src(buf, rate = 1, off = 0) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s._off = off; return s; },
  filt(type, f, q = .7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; },
  env(g, t, a, peak, dec, curve = 'exp') { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); else g.gain.linearRampToValueAtTime(0, t + a + dec); },
  shaper(curve) { const s = this.ctx.createWaveShaper(); s.curve = curve; s.oversample = 'none'; return s; },
  // voice budget: in a big fight, off-screen sounds give way first so the action you're looking at stays clear
  room(pri, x) { if (pri) return true; if (this.active >= this.MAXV) return false; if (x !== undefined && this.active > this.MAXV * .5) { const sx = sX(x); if (sx < -200 || sx > LW + 200) return false; } return true; },
  track(node) { this.active++; node.onended = () => { this.active = Math.max(0, this.active - 1); }; },
  chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; },
  noiseHit(o) { // generic filtered-noise burst
    if (!this.ctx || !this.on || !this.room(o.pri, o.x)) return;
    o = this.jit(o);
    const c = this.ctx, t = c.currentTime + (o.delay || 0), s = this.src(o.buf || this.white, o.rate || 1), g = c.createGain();
    const f = this.filt(o.type || 'bandpass', o.f || 1000, o.q || .7);
    const nodes = [s, f]; if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.dec));
    if (o.hp) nodes.push(this.filt('highpass', o.hp));
    if (o.drive) nodes.push(this.shaper(o.drive));
    nodes.push(g, this.out(o.x, o.rev ?? .2, (o.gain ?? 1) * this._trim)); this.chain(...nodes);
    this.env(g, t, o.a || .002, 1, o.dec || .1);
    this.track(s); s.start(t, Math.random() * Math.max(0, s.buffer.duration - ((o.a || .002) + (o.dec || .1)) * (o.rate || 1) - .1)); s.stop(t + (o.a || .002) + (o.dec || .1) + .05);
  },
  tone(o) {
    if (!this.ctx || !this.on || !this.room(o.pri, o.x)) return;
    o = this.jit(o);
    const c = this.ctx, t = c.currentTime + (o.delay || 0), os = c.createOscillator(), g = c.createGain();
    os.type = o.wave || 'sine'; os.frequency.setValueAtTime(o.f, t); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.dec));
    const nodes = [os]; if (o.lp) nodes.push(this.filt('lowpass', o.lp)); if (o.drive) nodes.push(this.shaper(o.drive));
    nodes.push(g, this.out(o.x, o.rev ?? .1, (o.gain ?? 1) * this._trim)); this.chain(...nodes);
    this.env(g, t, o.a || .005, 1, o.dec || .2, o.curve);
    this.track(os); os.start(t); os.stop(t + (o.a || .005) + (o.dec || .2) + .05);
  },
  // ---------------- game sounds ----------------
  rifle(x) { if (!this.ok('rifle', .07)) return; this.noiseHit({ x, f: 2400, q: .9, hp: 700, dec: .07, drive: this.dirt, gain: .22, rev: .35 }); this.noiseHit({ x, f: 500, q: 1, dec: .05, gain: .12, rev: 0 }); },
  mg(x) { if (!this.ok('mg', .06)) return; this.noiseHit({ x, f: 1800, q: .8, hp: 500, dec: .05, drive: this.hard, gain: .2, rev: .25 }); },
  vulcan(x) { if (!this.ok('vulcan', .12)) return; this.noiseHit({ x, f: 2600, q: .9, hp: 900, dec: .1, drive: this.dirt, gain: .16, rev: .15 }); this.tone({ x, wave: 'sawtooth', f: 95, f2: 75, dec: .11, gain: .06, lp: 700 }); },
  autocannon(x, low) { if (!this.ok('ac' + (low ? 1 : 0), .12)) return; this.noiseHit({ x, f: low ? 900 : 1400, q: .8, dec: .12, drive: this.hard, gain: .3, rev: .35 }); this.tone({ x, f: low ? 120 : 160, f2: 45, dec: .14, gain: .35, drive: this.dirt }); },
  howitzer(x, big) {
    if (!this.ok('how', .16)) return;
    const k = big ? 1.35 : 1;
    // muzzle crack and pressure slap
    this.noiseHit({ x, f: 2600, hp: 900, dec: .07, drive: this.hard, gain: .6 * k, rev: .3, pri: true });
    this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 2200, f2: 260, dec: .25, drive: this.hard, gain: 1.2 * k, rev: .2, pri: true });
    // the boom body
    this.noiseHit({ x, buf: this.brown, rate: .8, type: 'lowpass', f: big ? 900 : 1200, f2: 70, dec: big ? 2.2 : 1.7, sweep: 1.4, drive: this.dirt, gain: 1.6 * k, rev: .9, pri: true });
    // chest thump: deep sine with a little grit
    this.tone({ x, f: big ? 46 : 56, f2: 24, dec: big ? 1.4 : 1.1, gain: 1.4 * k, drive: this.dirt, rev: .2, pri: true });
    this.tone({ x, f: big ? 92 : 110, f2: 40, dec: .35, gain: .6 * k, rev: 0, pri: true });
    // valley echoes rolling back off the hills
    for (const [d, g] of [[.38, .45], [.85, .3], [1.5, .18]]) this.noiseHit({ x: x + (d > .8 ? -400 : 400), delay: d, buf: this.brown, type: 'lowpass', f: 500, f2: 120, a: .03, dec: 1.1, gain: g * k, rev: .9, pri: true });
  },
  tankgun(x) {
    if (!this.ok('tank', .15)) return;
    this.noiseHit({ x, f: 2600, hp: 1000, dec: .06, drive: this.hard, gain: .5, rev: .3 });
    this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 1400, f2: 150, dec: .7, drive: this.dirt, gain: 1, rev: .55 });
    this.tone({ x, f: 85, f2: 35, dec: .45, gain: .8, drive: this.dirt });
  },
  // continuous M163 Vulcan "buzz saw": one sustained voice per gun while it fires
  buzzes: {},
  buzzOn(id, x) {
    if (!this.ctx || !this.on) return;
    const v = this.buzzes[id]; if (v) { v.ttl = .16; return; }
    if (Object.keys(this.buzzes).length >= 4) return;
    const c = this.ctx, t = c.currentTime, rate = 50 + Math.random() * 6;
    const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = rate;
    const os2 = c.createOscillator(); os2.type = 'square'; os2.frequency.value = rate * 2.01;
    const n = this.src(this.white); n.loop = true;
    const am = c.createGain(); am.gain.value = 0; const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = rate; const lg = c.createGain(); lg.gain.value = .5; lfo.connect(lg); lg.connect(am.gain);
    const nb = this.filt('bandpass', 2600, .8); n.connect(nb); nb.connect(am);
    const mix = c.createGain(); const g2 = c.createGain(); g2.gain.value = .35; os.connect(mix); os2.connect(g2); g2.connect(mix); am.connect(mix);
    const sh = this.shaper(this.hard), bp = this.filt('bandpass', 1300, .6), lp = this.filt('lowpass', 4200), env = c.createGain();
    this.chain(mix, sh, bp, lp, env, this.out(x, .25, .3));
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + .03);
    os.start(t); os2.start(t); lfo.start(t); n.start(t, Math.random());
    this.buzzes[id] = { ttl: .16, env, nodes: [os, os2, lfo, n] };
  },
  buzzTick(dt) {
    if (!this.ctx) return;
    for (const id in this.buzzes) {
      const v = this.buzzes[id]; v.ttl -= dt;
      if (v.ttl <= 0) { const t = this.ctx.currentTime; v.env.gain.cancelScheduledValues(t); v.env.gain.setValueAtTime(v.env.gain.value, t); v.env.gain.linearRampToValueAtTime(0, t + .07); for (const n of v.nodes) n.stop(t + .1); delete this.buzzes[id]; }
    }
  },
  whistle(x, dur) { if (!this.ok('whistle', .5)) return; this.tone({ x, wave: 'sine', f: 1900, f2: 700, a: dur * .5, dec: dur * .5, sweep: dur, gain: .045, rev: .3, curve: 'lin' }); },
  rocket(x) { if (!this.ok('rocket', .07)) return; this.tone({ x, f: 70, f2: 35, dec: .5, gain: .7, drive: this.dirt, pri: true }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 900, f2: 150, dec: .9, gain: .8, rev: .7, drive: this.dirt }); this.noiseHit({ x, f: 500, f2: 2600, q: 2.2, dec: .55, sweep: .5, gain: .4, drive: this.dirt, rev: .35 }); this.noiseHit({ x, f: 300, type: 'lowpass', dec: .25, gain: .5, rev: .2 }); },
  missile(x) { if (!this.ok('missile', .12)) return; this.noiseHit({ x, f: 2200, hp: 800, dec: .06, drive: this.hard, gain: .4 }); this.noiseHit({ x, delay: .03, f: 1800, f2: 700, q: 3, dec: .9, sweep: .9, gain: .3, rev: .3 }); },
  explosion(x, p = 1) {
    if (!this.ok('exp' + (p > 1.4 ? 'b' : 's'), p > 1.4 ? .07 : .045)) return;
    const big = clamp(p, .3, 3.5);
    // crack
    this.noiseHit({ x, f: 3500, hp: 1500, dec: .04 + .02 * big, drive: this.hard, gain: .35 + .15 * big, rev: .25 });
    // body
    this.noiseHit({ x, buf: this.brown, rate: 1.1 - big * .12, type: 'lowpass', f: 1800 + 400 * big, f2: 90, dec: .6 + .45 * big, sweep: .5 + .4 * big, drive: this.dirt, gain: .7 + .35 * big, rev: .7 });
    // sub thump
    this.tone({ x, f: 95 - 10 * big, f2: 28, dec: .35 + .25 * big, gain: .6 + .35 * big, drive: this.dirt });
    // debris crackle tail
    if (big > .5) { const c = this.ctx, t = c.currentTime + .05, s = this.src(this.crk, .9 + Math.random() * .3), f = this.filt('bandpass', 2200, .6), g = c.createGain(); this.chain(s, f, this.shaper(this.dirt), g, this.out(x, .5, .25 + .12 * big)); this.env(g, t, .01, 1, 1.2 + .6 * big); s.start(t); s.stop(t + 2.2); }
  },
  thud(x, p = .6) { if (!this.ok('thud', .05)) return; this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 900, f2: 120, dec: .35 + .2 * p, drive: this.dirt, gain: .5 + .3 * p, rev: .5 }); this.tone({ x, f: 80, f2: 35, dec: .3, gain: .4 + .2 * p }); },
  ricochet(x) { if (!this.ok('ric', .15)) return; this.tone({ x, wave: 'triangle', f: 2600 + Math.random() * 1500, f2: 900, dec: .18, gain: .08, rev: .3 }); this.noiseHit({ x, f: 4000, hp: 2000, dec: .03, gain: .15 }); },
  brrrt(x) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime, dur = 1.25;
    const os = c.createOscillator(), g = c.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(72, t); os.frequency.linearRampToValueAtTime(78, t + dur);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'square'; lfo.frequency.value = 65; lg.gain.value = 18; lfo.connect(lg); lg.connect(os.frequency);
    this.chain(os, this.shaper(this.hard), this.filt('lowpass', 2400), g, this.out(x, .6, .4));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + .03); g.gain.setValueAtTime(1, t + dur - .12); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    os.start(t); lfo.start(t); os.stop(t + dur + .05); lfo.stop(t + dur + .05);
    const s = this.src(this.white), f = this.filt('bandpass', 700, .6), g2 = c.createGain(); this.chain(s, f, this.shaper(this.dirt), g2, this.out(x, .4, .28)); g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(1, t + .02); g2.gain.setValueAtTime(1, t + dur - .1); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t); s.stop(t + dur + .05);
    // the rolling roar arriving after the gun
    this.noiseHit({ x, delay: dur * .6, buf: this.brown, type: 'lowpass', f: 600, f2: 150, dec: 1.4, gain: .6, rev: .7 });
  },
  jet(x0, x1, dur = 2.4) {
    if (!this.ok('jet', .5)) return;
    const c = this.ctx, t = c.currentTime, s = this.src(this.white), f = this.filt('bandpass', 2400, .9), lp = this.filt('lowpass', 5000), g = c.createGain();
    f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(500, t + dur);
    let pan = null; if (c.createStereoPanner) { pan = c.createStereoPanner(); pan.pan.setValueAtTime(clamp((sX(x0)) / LW * 2 - 1, -1, 1), t); pan.pan.linearRampToValueAtTime(clamp((sX(x1)) / LW * 2 - 1, -1, 1), t + dur); }
    const o = c.createGain(); o.gain.value = .7; o.connect(this.gBed); const sd = c.createGain(); sd.gain.value = .4; o.connect(sd); sd.connect(this.rev);
    this.chain(s, f, lp, g); if (pan) { g.connect(pan); pan.connect(o); } else g.connect(o);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + dur * .45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t); s.stop(t + dur + .1);
    this.noiseHit({ x: x1, buf: this.brown, type: 'lowpass', f: 400, dec: dur * .8, a: dur * .3, gain: .5, rev: .4 });
  },
  click() { if (!this.ok('click', .04)) return; this.tone({ wave: 'square', f: 1200, f2: 800, dec: .04, gain: .08, lp: 3000, rev: 0 }); this.noiseHit({ f: 3000, dec: .015, gain: .08, rev: 0 }); },
  build(x) { if (!this.ok('build', .1)) return; this.tone({ x, f: 140, f2: 60, dec: .25, gain: .5, drive: this.dirt }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 700, dec: .3, gain: .5 }); this.noiseHit({ x, delay: .12, f: 2500, dec: .03, gain: .2 }); this.noiseHit({ x, delay: .2, f: 2200, dec: .03, gain: .15 }); },
  coin() { if (!this.ok('coin', .08)) return; this.tone({ wave: 'square', f: 988, dec: .06, gain: .06, lp: 4000, rev: .1 }); this.tone({ wave: 'square', f: 1318, delay: .06, dec: .12, gain: .06, lp: 4000, rev: .1 }); },
  horn() {
    if (!this.ok('horn', 1)) return;
    for (const [f, d] of [[110, 0], [165, 0], [220.5, 0]]) this.tone({ wave: 'sawtooth', f, f2: f * .97, sweep: 1.4, a: .08, dec: 1.4, gain: .14, lp: 900, drive: this.dirt, rev: .6, delay: d });
  },
  alarm() { if (!this.ok('alarm', .8)) return; for (let i = 0; i < 3; i++) this.tone({ wave: 'square', f: i % 2 ? 660 : 880, delay: i * .14, dec: .12, gain: .07, lp: 2500, curve: 'lin', rev: .2 }); },
  suppress(x) { this.tankgun(x); },
  radio(...a) { this._dest = this.gRadio; try { this._radio(...a); } finally { this._dest = null; } },
  _radio(len = 40, voice = 0) {
    if (!this.ctx || !this.on || !this.ok('radio', .25)) return;
    const c = this.ctx, t0 = c.currentTime + .05, dur = clamp(len / 30, .7, 2.6), pitch = 95 + (voice % 7) * 12;
    // squelch open
    this.noiseHit({ f: 1600, q: .7, hp: 500, dec: .06, gain: .07, rev: 0, pri: true });
    // a synthetic muffled voice: buzz source → two moving formants → radio band
    const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(pitch, t0);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.5; vg.gain.value = pitch * .03; vib.connect(vg); vg.connect(os.frequency);
    const f1 = this.filt('bandpass', 600, 4), f2 = this.filt('bandpass', 1500, 5), mix = c.createGain(), amp = c.createGain();
    os.connect(f1); os.connect(f2); f1.connect(mix); f2.connect(mix);
    const hp = this.filt('highpass', 380), lp = this.filt('lowpass', 2900);
    this.chain(mix, amp, hp, lp, this.shaper(this.dirt), this.out(undefined, 0, .13));
    amp.gain.setValueAtTime(0, t0);
    let t = t0;
    while (t < t0 + dur) {
      const syl = rand(.08, .17), pause = Math.random() < .2 ? rand(.06, .14) : rand(.01, .03);
      amp.gain.setTargetAtTime(rand(.55, 1), t, .018); amp.gain.setTargetAtTime(0, t + syl, .02);
      f1.frequency.setTargetAtTime(rand(300, 850), t, .03); f2.frequency.setTargetAtTime(rand(900, 2300), t, .03);
      os.frequency.setTargetAtTime(pitch * rand(.9, 1.15), t, .05);
      t += syl + pause;
    }
    amp.gain.setTargetAtTime(0, t0 + dur, .02);
    this.track(os); os.start(t0); vib.start(t0); os.stop(t0 + dur + .2); vib.stop(t0 + dur + .2);
    // band-limited hiss under the voice
    const s = this.src(this.white), hg = c.createGain(); this.chain(s, this.filt('bandpass', 2400, .5), hg, this.out(undefined, 0, .025));
    hg.gain.setValueAtTime(0, t0); hg.gain.setTargetAtTime(1, t0, .01); hg.gain.setTargetAtTime(0, t0 + dur, .02); s.start(t0, Math.random()); s.stop(t0 + dur + .2);
    // squelch tail + roger beep
    this.noiseHit({ delay: dur + .07, f: 2000, q: .7, hp: 700, dec: .1, gain: .06, rev: 0, pri: true });
    this.tone({ delay: dur + .05, wave: 'sine', f: 1250, dec: .06, gain: .03, rev: 0, pri: true });
  },
  thunder(x, p = 1) {
    if (!this.ctx || !this.on) return;
    this.noiseHit({ x, f: 3000, hp: 900, dec: .08, drive: this.hard, gain: .3 * p, rev: .4 });
    this.noiseHit({ x, buf: this.brown, rate: .6, type: 'lowpass', f: 700, f2: 60, a: .05, dec: 3.2, sweep: 3, drive: this.dirt, gain: 1.1 * p + .3, rev: .9 });
    const c = this.ctx, t = c.currentTime + .1, s = this.src(this.crk, .5), f = this.filt('lowpass', 900), g = c.createGain(); this.chain(s, f, g, this.out(x, .8, .5)); this.env(g, t, .05, 1, 2.4); s.start(t); s.stop(t + 2.6);
  },
  weather(rain, storm) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime; if (this.rainG && now - (this._wxT || 0) < .25) return; this._wxT = now;   // was 60 automation events a second
    if (!this.rainG) this.keep(() => {
      const c = this.ctx;
      const s = this.src(this.white, 1); s.loop = true; const hp = this.filt('highpass', 1400), lp = this.filt('lowpass', 7000); this.rainG = c.createGain(); this.rainG.gain.value = 0; this.chain(s, hp, lp, this.rainG, this.gBed); s.start();
      const s2 = this.src(this.brown, .7); s2.loop = true; const lp2 = this.filt('lowpass', 380); this.windG = c.createGain(); this.windG.gain.value = 0; this.chain(s2, lp2, this.windG, this.gBed); s2.start();
    });
    const t = this.ctx.currentTime;
    this.rainG.gain.setTargetAtTime(rain * .11, t, .5);
    this.windG.gain.setTargetAtTime(storm * (.22 + .1 * Math.sin(t * .7)), t, .8);
  },
  ambient() {
    const c = this.ctx, s = this.src(this.brown, .5); s.loop = true; const f = this.filt('lowpass', 260), g = c.createGain(); g.gain.value = .12; this.chain(s, f, g, this.gBed); s.start();
    const s2 = this.src(this.white, .3); s2.loop = true; const f2 = this.filt('bandpass', 500, .4), g2 = c.createGain(); g2.gain.value = .015; this.chain(s2, f2, g2, this.gBed); s2.start();
  },
  distant() { if (!this.ctx || !this.on) return; const x = wX(Math.random() * LW); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 300, f2: 80, a: .02, dec: 1.6, gain: .25 + Math.random() * .2, rev: .8 }); },
};
