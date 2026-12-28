// ---------------------------------------------------------------------------
// TITLE MUSIC: original dark 80s synth score, 13/16 industrial pulse
// (metal-clang percussion, detuned saw pads, a brooding lead with tape delay).
// All notes and patterns are original. Sequenced live in WebAudio.
// ---------------------------------------------------------------------------
const MUSIC = {
  playing: false, step: 0, next: 0, timer: null, out: null, BPM: 92,
  N: n => 440 * Math.pow(2, (n - 69) / 12),
  // chords (MIDI roots and pad voicings), two 13-step bars each
  CH: [{ r: 38, pad: [62, 65, 69] }, { r: 34, pad: [58, 62, 65] }, { r: 36, pad: [60, 64, 67] }, { r: 33, pad: [57, 60, 64] },
       { r: 38, pad: [62, 65, 69] }, { r: 34, pad: [58, 62, 65] }, { r: 41, pad: [60, 65, 69] }, { r: 40, pad: [59, 64, 67] }],
  HITS: [0, 3, 6, 9, 11], // 13-step pulse
  // lead phrase: [chord index, start step within the 26-step chord, midi, length in steps]
  LEAD: [[0, 0, 69, 9], [0, 9, 65, 4], [0, 13, 67, 4], [0, 17, 69, 9], [1, 0, 74, 9], [1, 9, 72, 4], [1, 13, 70, 4], [1, 17, 65, 9],
         [2, 0, 67, 9], [2, 9, 64, 4], [2, 13, 65, 4], [2, 17, 67, 9], [3, 0, 64, 13], [3, 13, 69, 6], [3, 19, 72, 7],
         [4, 0, 74, 9], [4, 9, 77, 4], [4, 13, 76, 4], [4, 17, 74, 9], [5, 0, 70, 9], [5, 9, 69, 4], [5, 13, 67, 4], [5, 17, 65, 9],
         [6, 0, 72, 6], [6, 6, 69, 7], [6, 13, 65, 13], [7, 0, 64, 9], [7, 9, 67, 4], [7, 13, 71, 13]],
  start() { AU.keep(() => this._start()); },
  _start() {
    const c = AU.ctx; if (!c || this.playing) return;
    this.playing = true; this.step = 0; this.next = c.currentTime + .15;
    this.out = c.createGain(); this.out.gain.setValueAtTime(0.0001, c.currentTime); this.out.gain.exponentialRampToValueAtTime(.9, c.currentTime + 2.5);
    this.out.connect(AU.gMusic); this.widen();
    this.rs = c.createGain(); this.rs.gain.value = .7; this.out.connect(this.rs); this.rs.connect(AU.rev); // reverb return is shared
    // tape delay for the lead (dotted eighth)
    const sd = 60 / this.BPM / 4;
    this.dl = c.createDelay(2); this.dl.delayTime.value = sd * 3; this.fb = c.createGain(); this.fb.gain.value = .38; this.dlf = AU.filt('lowpass', 2200);
    this.dl.connect(this.dlf); this.dlf.connect(this.fb); this.fb.connect(this.dl); this.dl.connect(this.out);
    this.timer = setInterval(() => this.sched(), AU.LITE ? 50 : 30);
  },
  stop() {
    if (!this.playing) return; this.playing = false; clearInterval(this.timer);
    const c = AU.ctx, o = this.out, d = this.dl; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0.0001, c.currentTime, .35);
    const w = this.wid; setTimeout(() => { try { o.disconnect(); d.disconnect(); if (w) w.forEach(n => n.disconnect()); } catch (e) { } }, 2500);
  },
  update(want) { if (!AU.ctx) return; if (this.rs) this.rs.gain.value = .7 * AU.vol.music; if (want && AU.on && !this.playing) this.start(); else if ((!want || !AU.on) && this.playing) this.stop(); },
  sched() {
    const c = AU.ctx, sd = 60 / this.BPM / 4;
    while (this.next < c.currentTime + AU.AHEAD) { this.play(this.step, this.next, sd); this.step++; this.next += sd; }
  },
  play(s, t, sd) {
    const bar = Math.floor(s / 13), pos = s % 13, sec = bar % 32, ci = Math.floor(bar / 2) % 8, ch = this.CH[ci], cp = s % 26;
    const hit = this.HITS.includes(pos);
    if (hit) { this.clang(t, pos === 0 ? 1 : .62); if (bar % 32 >= 2) this.bass(t, this.N(ch.r + (pos === 9 ? 12 : 0)), sd * (pos === 11 ? 2 : 3)); }
    if (pos === 0 && bar % 4 === 3) this.snare(t + sd * 6);
    if (sec >= 4 && pos % 2 === 1) this.hat(t, pos === 7 ? .9 : .5);
    if (sec >= 6 && pos === 6) this.ohat(t, 1);
    if (sec >= 12 && sec < 28 && (pos === 0 || pos === 9) && bar % 2 === 0) this.bell(t, this.N(ch.pad[pos ? 2 : 0] + 24), .8);
    if (cp === 0) this.pad(t, ch.pad.map(this.N), sd * 26);
    if (sec >= 8 && sec < 24) for (const [k, st, m, len] of this.LEAD) if (k === ci && st === cp) this.lead(t, this.N(m), sd * len);
    if (sec >= 16 && pos % 2 === 0 && pos < 12) { const ar = [ch.pad[0] + 12, ch.pad[1] + 12, ch.pad[2] + 12, ch.pad[1] + 24]; this.arp(t, this.N(ar[(pos / 2) % 4]), sec >= 24 ? .5 : .32); }
  },
  // the music was nearly mono: a 14 ms copy panned right against a slightly left dry signal opens it out
  widen() {
    const c = AU.ctx; if (!c.createStereoPanner) return;
    const d = c.createDelay(.05), p = c.createStereoPanner(), g = c.createGain(); d.delayTime.value = .014; p.pan.value = .7; g.gain.value = .45;
    this.out.connect(d); d.connect(g); g.connect(p); p.connect(AU.gMusic); this.wid = [d, p, g];
  },
  // an open hat and a high bell sparkle put some air on top of a mix that was nearly all below 2 kHz
  ohat(t, a) { const c = AU.ctx, n = AU.src(AU.white), f = AU.filt('bandpass', 6200, .9), g = c.createGain(); n.connect(f); f.connect(g); g.connect(this.out); g.gain.setValueAtTime(a * .14, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); n.start(t, Math.random()); n.stop(t + .25); },
  bell(t, f, a) { const c = AU.ctx, g = c.createGain(); g.connect(this.out); const s2 = c.createGain(); s2.gain.value = .9; g.connect(s2); s2.connect(AU.rev);
    for (const [m, v] of [[1, 1], [2.76, .35], [5.4, .15]]) { const [, og] = this.osc('sine', f * m, t, 1.2, 0, g); og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(a * v * .05, t + .008); og.gain.exponentialRampToValueAtTime(.0001, t + 1.1); } },
  osc(type, f, t, dur, g0, dest, det = 0) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05); return [o, g]; },
  clang(t, acc) {
    const c = AU.ctx, g = c.createGain(), hp = AU.filt('bandpass', 900, .6); g.connect(this.out);
    for (const [f, a] of [[173, .5], [241, .4], [389, .35], [517, .3], [811, .2]]) { const [, og] = this.osc('square', f, t, .5, 0, hp); og.gain.setValueAtTime(a * acc * .12, t); og.gain.exponentialRampToValueAtTime(.0001, t + .45); }
    hp.connect(g); g.gain.value = 1;
    const n = AU.src(AU.white), nf = AU.filt('bandpass', 2600, 1.2), ng = c.createGain(); n.connect(nf); nf.connect(ng); ng.connect(this.out); ng.gain.setValueAtTime(.35 * acc, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .09); n.start(t, Math.random()); n.stop(t + .12);
    const [k, kg] = this.osc('sine', 90, t, .35, 0, this.out); k.frequency.exponentialRampToValueAtTime(38, t + .25); kg.gain.setValueAtTime(.9 * acc, t); kg.gain.exponentialRampToValueAtTime(.0001, t + .32);
  },
  snare(t) { const c = AU.ctx, n = AU.src(AU.white), f = AU.filt('bandpass', 1800, .8), g = c.createGain(); n.connect(f); f.connect(g); g.connect(this.out); const s = c.createGain(); s.gain.value = 1.2; g.connect(s); s.connect(AU.rev); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); n.start(t, Math.random()); n.stop(t + .35); },
  hat(t, a) { const c = AU.ctx, n = AU.src(AU.white), f = AU.filt('highpass', 7500), g = c.createGain(); n.connect(f); f.connect(g); g.connect(this.out); g.gain.setValueAtTime(a * .25, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); n.start(t, Math.random()); n.stop(t + .07); },
  bass(t, f, dur) {
    const c = AU.ctx, lp = AU.filt('lowpass', 300, 5), g = c.createGain(); lp.connect(g); g.connect(this.out);
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + dur);
    this.osc('sawtooth', f, t, dur, 0, lp, -8); this.osc('sawtooth', f, t, dur, 0, lp, 8);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.32, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  },
  pad(t, fs, dur) {
    const c = AU.ctx, lp = AU.filt('lowpass', 700, 1), g = c.createGain(); lp.connect(g); g.connect(this.out);
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1300, t + dur * .5); lp.frequency.linearRampToValueAtTime(600, t + dur);
    for (const f of fs) for (const d of AU.LITE ? [-8, 8] : [-9, 0, 9]) this.osc('sawtooth', f, t, dur + 1.2, 0, lp, d);   /* two voices a note on a tablet, at the same loudness */
    const a = AU.LITE ? .092 : .075; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(a, t + 1.1); g.gain.setValueAtTime(a, t + dur - .2); g.gain.exponentialRampToValueAtTime(.0001, t + dur + 1.2);
  },
  lead(t, f, dur) {
    const c = AU.ctx, lp = AU.filt('lowpass', 1600, 3), g = c.createGain(); lp.connect(g); g.connect(this.out); g.connect(this.dl);
    const [o1] = this.osc('sawtooth', f, t, dur + .4, 0, lp, -5), [o2] = this.osc('square', f / 2, t, dur + .4, 0, lp, 5);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(9, t + Math.min(dur, .6)); lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune); lfo.start(t); lfo.stop(t + dur + .45);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16, t + .06); g.gain.setValueAtTime(.14, t + Math.max(.07, dur - .05)); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .4);
  },
  arp(t, f, a) {
    const c = AU.ctx, lp = AU.filt('lowpass', 2600, 6), g = c.createGain(); lp.connect(g); g.connect(this.out); g.connect(this.dl);
    this.osc('square', f, t, .18, 0, lp); lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + .15);
    g.gain.setValueAtTime(a * .1, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
  },
};

// ---------------------------------------------------------------------------
// BATTLE SCORE: sparse and tense during waves; layers build as the line weakens
// ---------------------------------------------------------------------------
const BATTLE = Object.assign(Object.create(MUSIC), {
  playing: false, BPM: 84, lvl: 0,
  CH: [{ r: 38, pad: [62, 65, 69] }, { r: 38, pad: [62, 65, 70] }, { r: 34, pad: [58, 62, 65] }, { r: 33, pad: [57, 61, 64] }],
  LEAD: [[0, 74, 12], [12, 72, 4], [16, 70, 16], [32, 69, 12], [44, 70, 4], [48, 73, 16]],
  start() { AU.keep(() => this._start()); },
  _start() {
    const c = AU.ctx; if (!c || this.playing) return;
    this.playing = true; this.step = 0; this.next = c.currentTime + .1;
    this.out = c.createGain(); this.out.gain.setValueAtTime(.0001, c.currentTime); this.out.connect(AU.gMusic); this.widen();
    const sd = 60 / this.BPM / 4; this.dl = c.createDelay(2); this.dl.delayTime.value = sd * 3; this.fb = c.createGain(); this.fb.gain.value = .3; this.dlf = AU.filt('lowpass', 1800);
    this.dl.connect(this.dlf); this.dlf.connect(this.fb); this.fb.connect(this.dl); this.dl.connect(this.out);
    this.timer = setInterval(() => this.sched(), AU.LITE ? 50 : 30);
  },
  stop() { MUSIC.stop.call(this); },
  update(want) {
    if (!AU.ctx) return;
    if (want && AU.on && !this.playing) this.start(); else if ((!want || !AU.on) && this.playing) { this.stop(); return; }
    if (!this.playing || !G) return;
    const active = G.spawning || G.enemies.length > 0, talk = G.radio && G.radio.some(m => m.t >= 0 && m.t < 2.5);
    const crowd = G.enemies.reduce((n, e) => n + (e.alive && !e.left ? (e.def.r > 6 ? 1.5 : .5) : 0), 0);   // a big push builds the music even when you are holding
    this.lvl = clamp(1 - G.lives / 20, 0, 1) + (G.boss ? .35 : 0) + (active ? .15 : 0) + clamp(crowd / 40, 0, .5);
    const g = (active ? .75 : .35) * (talk ? .55 : 1) * (G.paused ? .4 : 1);
    this.out.gain.setTargetAtTime(Math.max(.0001, g), AU.ctx.currentTime, .6);
  },
  play(s, t, sd) {
    const pos = s % 16, bar = Math.floor(s / 16), ci = Math.floor(bar / 2) % 4, ch = this.CH[ci], cp = s % 32, L = this.lvl, active = G && (G.spawning || G.enemies.length > 0);
    if (cp === 0) this.pad(t, ch.pad.map(this.N).map(f => f / 2), sd * 32);
    if (!active) return;
    if (pos % 4 === 0) this.bass(t, this.N(ch.r - 12), sd * 3);                                // low pulse
    if (L >= .25 && (pos === 0 || pos === 10)) this.thump(t, pos === 0 ? 1 : .6);              // heartbeat
    if (L >= .35 && pos === 8) this.ohat(t, .8);
    if (L >= .55 && pos === 0 && bar % 2 === 0) this.bell(t, this.N(ch.pad[2] + 24), .6);
    if (L >= .45) { if (pos % 2 === 1) this.hat(t, .55); if (pos % 2 === 0) this.arp(t, this.N(ch.pad[(pos / 2) % 3] + 12), .22); }
    if (L >= .7) { if (pos === 4 || pos === 12) this.snare(t); for (const [st, m, len] of this.LEAD) if (cp + (bar % 4 >= 2 ? 32 : 0) === st) this.lead(t, this.N(m), sd * len); }
  },
  thump(t, a) { const [k, kg] = this.osc('sine', 70, t, .4, 0, this.out); k.frequency.exponentialRampToValueAtTime(34, t + .3); kg.gain.setValueAtTime(.9 * a, t); kg.gain.exponentialRampToValueAtTime(.0001, t + .38); },
});
