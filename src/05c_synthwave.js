// ---------------------------------------------------------------------------
// SYNTHWAVE: the finale and end-credits theme. An original, uplifting 1986-style
// track: four-on-the-floor, gated-reverb snare, pumping octave bass, detuned saw
// pads, a sixteenth-note arpeggio and a big heroic lead. Am–F–C–G, 104 BPM.
// ---------------------------------------------------------------------------
const SYNTHW = {
  playing: false, step: 0, next: 0, timer: null, out: null, BPM: 104,
  N: n => 440 * Math.pow(2, (n - 69) / 12),
  CH: [{ r: 33, pad: [69, 72, 76], ar: [57, 60, 64, 69] }, { r: 29, pad: [69, 72, 77], ar: [53, 57, 60, 65] },
       { r: 36, pad: [67, 72, 76], ar: [60, 64, 67, 72] }, { r: 31, pad: [67, 71, 74], ar: [55, 59, 62, 67] }],
  // lead: [bar within the 8-bar phrase, 16th step, midi, length in 16ths]. Original melody.
  LEAD: [[0, 0, 76, 4], [0, 4, 74, 2], [0, 6, 72, 2], [0, 8, 76, 6], [0, 14, 79, 2],
         [1, 0, 77, 6], [1, 6, 76, 2], [1, 8, 72, 8],
         [2, 0, 72, 4], [2, 4, 74, 2], [2, 6, 76, 2], [2, 8, 79, 6], [2, 14, 76, 2],
         [3, 0, 74, 8], [3, 8, 71, 4], [3, 12, 67, 4],
         [4, 0, 76, 4], [4, 4, 79, 4], [4, 8, 81, 6], [4, 14, 79, 2],
         [5, 0, 77, 4], [5, 4, 81, 4], [5, 8, 84, 8],
         [6, 0, 84, 4], [6, 4, 83, 2], [6, 6, 81, 2], [6, 8, 79, 6], [6, 14, 76, 2],
         [7, 0, 79, 12], [7, 12, 83, 4]],
  start() { AU.keep(() => this._start()); },
  _start() {
    const c = AU.ctx; if (!c || this.playing) return;
    this.playing = true; this.step = 0; this.next = c.currentTime + .15;
    this.out = c.createGain(); this.out.gain.setValueAtTime(0.0001, c.currentTime); this.out.gain.exponentialRampToValueAtTime(.8, c.currentTime + 1.5); this.out.connect(AU.gMusic);
    const sd = 60 / this.BPM / 4;
    this.dl = c.createDelay(2); this.dl.delayTime.value = sd * 3; this.fb = c.createGain(); this.fb.gain.value = .35; this.dlf = AU.filt('lowpass', 2600);
    this.dl.connect(this.dlf); this.dlf.connect(this.fb); this.fb.connect(this.dl); this.dl.connect(this.out);
    this.rs = c.createGain(); this.rs.gain.value = .5; this.out.connect(this.rs); this.rs.connect(AU.rev);
    if (!this.gir) this.gir = AU.impulse(.7, 1.2);   // bright room for the gated snare
    this.timer = setInterval(() => this.sched(), AU.LITE ? 50 : 30);
  },
  stop() {
    if (!this.playing) return; this.playing = false; clearInterval(this.timer);
    const c = AU.ctx, o = this.out, d = this.dl; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0.0001, c.currentTime, .4);
    setTimeout(() => { try { o.disconnect(); d.disconnect(); } catch (e) { } }, 2500);
  },
  update(want) { if (!AU.ctx) return; if (want && AU.on && !this.playing) this.start(); else if ((!want || !AU.on) && this.playing) this.stop(); },
  sched() { const c = AU.ctx, sd = 60 / this.BPM / 4; while (this.next < c.currentTime + AU.AHEAD) { this.play(this.step, this.next, sd); this.step++; this.next += sd; } },
  play(s, t, sd) {
    const bar = Math.floor(s / 16), pos = s % 16, sec = bar % 64, ch = this.CH[bar % 4], drums = sec >= 8 && !(sec >= 32 && sec < 40), lead = (sec >= 16 && sec < 32) || sec >= 40;
    if (pos === 0) this.pad(t, ch.pad.map(this.N), sd * 16);
    this.arp(t, this.N(ch.ar[pos % 4] + (Math.floor(pos / 4) % 2 ? 12 : 0)), sec < 8 ? .18 + sec * .02 : .3);
    if (drums) {
      if (pos % 4 === 0) this.kick(t);
      if (pos === 4 || pos === 12) this.snare(t);
      this.hat(t, pos % 4 === 2 ? .55 : .25, pos % 4 === 2);
      this.bass(t, this.N(ch.r + (pos % 2 ? 12 : 0)), sd * .9);
    } else if (sec >= 32 && pos === 0) this.bass(t, this.N(ch.r), sd * 15);
    if (sec === 7 && pos >= 8 && pos % 2 === 0) this.snare(t, .4 + pos * .03);     // build-up roll into the drop
    if (lead) for (const [b, st, m, len] of this.LEAD) if (b === bar % 8 && st === pos) this.lead(t, this.N(m), sd * len);
  },
  osc(type, f, t, dur, dest, det = 0) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .1); return [o, g]; },
  kick(t) { const [o, g] = this.osc('sine', 130, t, .4, this.out); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(1.1, t); g.gain.exponentialRampToValueAtTime(.0001, t + .38); },
  // big 80s gated snare: noise and tone into a bright room, then the room is chopped off dead
  snare(t, a = 1) {
    const c = AU.ctx, n = AU.src(AU.white), f = AU.filt('bandpass', 1700, .7), g = c.createGain(); n.connect(f); f.connect(g); g.connect(this.out);
    g.gain.setValueAtTime(.45 * a, t); g.gain.exponentialRampToValueAtTime(.0001, t + .18); n.start(t, Math.random()); n.stop(t + .3);
    const [, tg] = this.osc('triangle', 190, t, .15, this.out); tg.gain.setValueAtTime(.35 * a, t); tg.gain.exponentialRampToValueAtTime(.0001, t + .12);
    if (AU.LITE) { const sd = c.createGain(); sd.gain.value = .6; g.connect(sd); sd.connect(AU.rev); return; }   // a convolver per hit is too much for a tablet
    const cv = c.createConvolver(), gate = c.createGain(); cv.buffer = this.gir; g.connect(cv); cv.connect(gate); gate.connect(this.out);
    gate.gain.setValueAtTime(1.6, t); gate.gain.setValueAtTime(1.6, t + .23); gate.gain.linearRampToValueAtTime(0, t + .26);
    setTimeout(() => { try { cv.disconnect(); gate.disconnect(); } catch (e) { } }, (t - c.currentTime + 1.2) * 1000);
  },
  hat(t, a, open) { const c = AU.ctx, n = AU.src(AU.white), f = AU.filt('highpass', 8000), g = c.createGain(); n.connect(f); f.connect(g); g.connect(this.out); g.gain.setValueAtTime(a * .18, t); g.gain.exponentialRampToValueAtTime(.0001, t + (open ? .16 : .04)); n.start(t, Math.random()); n.stop(t + .2); },
  bass(t, f, dur) {
    const c = AU.ctx, lp = AU.filt('lowpass', 700, 4), g = c.createGain(); lp.connect(g); g.connect(this.out);
    for (const det of [-6, 6]) this.osc('sawtooth', f, t, dur, lp, det);
    lp.frequency.setValueAtTime(1600, t); lp.frequency.exponentialRampToValueAtTime(300, t + Math.min(dur, .2));
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.22, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  },
  pad(t, fs, dur) {
    const c = AU.ctx, lp = AU.filt('lowpass', 1900, .5), g = c.createGain(); lp.connect(g); g.connect(this.out);
    for (const f of fs) for (const det of [-9, 0, 9]) this.osc('sawtooth', f, t, dur + .5, lp, det);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .35); g.gain.setValueAtTime(.05, t + dur - .1); g.gain.linearRampToValueAtTime(.0001, t + dur + .45);
  },
  arp(t, f, a) {
    const c = AU.ctx, lp = AU.filt('lowpass', 2800, 2), g = c.createGain(); lp.connect(g); g.connect(this.out); g.connect(this.dl);
    this.osc('square', f, t, .12, lp); g.gain.setValueAtTime(a * .1, t); g.gain.exponentialRampToValueAtTime(.0001, t + .11);
  },
  lead(t, f, dur) {
    const c = AU.ctx, lp = AU.filt('lowpass', 3400, 1), g = c.createGain(); lp.connect(g); g.connect(this.out); g.connect(this.dl);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + Math.min(dur, .35)); lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + .3);
    for (const [type, det] of [['sawtooth', -7], ['sawtooth', 7], ['square', 1200]]) { const [o, og] = this.osc(type, f, t, dur + .2, lp, det); og.gain.value = type === 'square' ? .25 : 1; lg.connect(o.detune); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.11, t + .02); g.gain.setValueAtTime(.1, t + dur - .03); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .2);
  },
};
