// ---------------------------------------------------------------------------
// MIDWINTER: the Christmas Day title music (James, 23 Dec). "In the Bleak Midwinter", Gustav Holst's tune
// Cranham (1906, out of copyright), in a new arrangement for the game's own synths: 70 BPM, the major-key
// tune over dark minor chords. One pass is 64 bars, about 3 min 40 s, and loops:
//   intro 4 · verse one, glass bell alone 16 · verse two, drums and a warm lead 16 · interlude 8 ·
//   verse three, everything, and the only home chord in the piece 16 · outro 4
// ---------------------------------------------------------------------------
const MIDWINTER = {
  playing: false, step: 0, next: 0, timer: null, out: null, BPM: 70, BARS: 64,
  N: n => 440 * Math.pow(2, (n - 69) / 12),
  // the tune: [step within the verse in 16ths, midi, length]. -4 is the upbeat ("In | the bleak...")
  TUNE: [[-4, 69, 4], [0, 69, 6], [6, 70, 2], [8, 72, 4], [12, 69, 4], [16, 67, 8], [24, 65, 8],
         [32, 67, 6], [38, 69, 2], [40, 67, 4], [44, 62, 4], [48, 67, 12],
         [64, 69, 6], [70, 70, 2], [72, 72, 4], [76, 69, 4], [80, 67, 8], [88, 65, 8],
         [96, 67, 4], [100, 69, 4], [104, 67, 6], [110, 65, 2], [112, 65, 12],
         [128, 70, 6], [134, 69, 2], [136, 70, 4], [140, 72, 4], [144, 74, 4], [148, 74, 4], [152, 69, 8],
         [160, 72, 4], [164, 69, 4], [168, 67, 4], [172, 65, 4], [176, 64, 12], [188, 69, 4],
         [192, 69, 6], [198, 70, 2], [200, 72, 4], [204, 69, 4], [208, 67, 8], [216, 65, 8],
         [224, 67, 4], [228, 69, 4], [232, 67, 6], [238, 65, 2], [240, 65, 12]],
  // chords: bass note, then the pad's voicing
  C: { Dm: [38, 53, 57, 62], Dm9: [38, 53, 57, 60, 64], FA: [33, 53, 57, 60], Gm: [31, 53, 58, 62], Bb: [34, 53, 57, 62], Cs: [36, 53, 55, 60], C: [36, 52, 55, 60],
       C7: [36, 52, 58, 60], As: [33, 52, 57, 62], A: [33, 52, 57, 61], F: [29, 53, 57, 60, 67] },
  // two chords a bar under the tune, and under the passages between the verses
  VERSE: 'Dm FA Gm Bb Gm Gm Cs C Dm FA Gm Bb Bb Cs Dm9 Dm9 Bb C7 Bb Dm FA Gm As A Dm FA Gm Bb Bb Cs Dm9 Dm9'.split(' '),
  LINK: 'Dm9 Dm9 Bb Bb Gm Gm As A'.split(' '),
  // where bar b of the pass falls: which section, the step its verse began, and how full the arrangement is
  part(b) { return b < 4 ? ['intro', 0] : b < 20 ? ['v1', 4] : b < 36 ? ['v2', 20] : b < 44 ? ['link', 36] : b < 60 ? ['v3', 44] : ['outro', 60]; },
  chordAt(bar, half) {
    const [sec, b0] = this.part(bar), i = (bar - b0) * 2 + half;
    if (sec === 'v3' && i >= 30) return 'F';   // the last line comes home at last
    return sec[0] === 'v' ? this.VERSE[i] : sec === 'outro' && i < 2 ? 'F' : this.LINK[i % 8];
  },
  start() { AU.keep(() => this._start()); },
  _start() {
    const c = AU.ctx; if (!c || this.playing) return;
    this.playing = true; this.step = 0; this.next = this.t0 = c.currentTime + .15; this.last = 0; this.dk = 1;
    this.out = c.createGain(); this.out.gain.setValueAtTime(.0001, c.currentTime); this.out.gain.exponentialRampToValueAtTime(this.LEVEL, c.currentTime + 2); this.out.connect(AU.gMusic);
    /* a long, dark hall of its own (tablets share the game's shorter one) */
    this.wet = c.createGain(); this.wet.gain.value = 1;
    if (AU.LITE) { this.rs = c.createGain(); this.rs.gain.value = .8 * AU.vol.music; this.wet.connect(this.rs); this.rs.connect(AU.rev); }
    else { this.hall = c.createConvolver(); this.hall.buffer = this.ir = this.ir || AU.impulse(5, 2.4); const lp = AU.filt('lowpass', 3800); this.hg = c.createGain(); this.hg.gain.value = .75; this.wet.connect(this.hall); this.hall.connect(lp); lp.connect(this.hg); this.hg.connect(this.out); }
    /* a tape echo that bounces from side to side, a dotted eighth apart */
    const sd = 60 / this.BPM / 4, pan = v => { if (!c.createStereoPanner) return c.createGain(); const p = c.createStereoPanner(); p.pan.value = v; return p; };
    const a = this.dl = c.createDelay(2), b = this.dl2 = c.createDelay(2), f = AU.filt('lowpass', 2000), fb = c.createGain(), pa = pan(-.65), pb = pan(.65); a.delayTime.value = b.delayTime.value = sd * 3; fb.gain.value = .36;
    a.connect(f); f.connect(b); b.connect(fb); fb.connect(a); f.connect(pa); b.connect(pb); pa.connect(this.out); pb.connect(this.out); pa.connect(this.wet);
    this.L = pan(-.45); this.R = pan(.45); this.L.connect(this.out); this.R.connect(this.out);
    /* frosty wind made moan: noise through a slowly wandering narrow filter */
    const n = this.wind = AU.src(AU.brown), w = AU.filt('bandpass', 420, 7), g = c.createGain(), l1 = this.lfo = c.createOscillator(), l2 = this.lfo2 = c.createOscillator(), g1 = c.createGain(), g2 = c.createGain();
    n.loop = true; g.gain.value = .07; l1.frequency.value = .071; g1.gain.value = 190; l1.connect(g1); g1.connect(w.frequency); l2.frequency.value = .113; g2.gain.value = .045; l2.connect(g2); g2.connect(g.gain);
    n.connect(w); w.connect(g); g.connect(this.out); g.connect(this.wet); n.start(); l1.start(); l2.start();
    this.timer = setInterval(() => this.sched(), AU.LITE ? 50 : 30);
  },
  LEVEL: .8,
  stop() {
    if (!this.playing) return; this.playing = false; clearInterval(this.timer);
    const c = AU.ctx, o = this.out, held = [this.wind, this.lfo, this.lfo2], gone = [o, this.wet, this.dl, this.dl2, this.hall, this.hg, this.rs];
    o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(.0001, c.currentTime, .4); if (this.rs) this.rs.gain.setTargetAtTime(.0001, c.currentTime, .4);
    setTimeout(() => { for (const s of held) try { s.stop(); s.disconnect(); } catch (e) { } for (const x of gone) try { if (x) x.disconnect(); } catch (e) { } }, 2500);
  },
  update(want) {
    if (!AU.ctx) return;
    if (want && AU.on && !this.playing) this.start(); else if ((!want || !AU.on) && this.playing) this.stop();
    /* the carol drops back while somebody is speaking on the radio (08bb_xmasradio.js) and comes up again afterwards */
    const N = XMAS.net, dk = N.live && (N.now ? N.now.spoken : N.ln > 0) ? .5 : 1;   /* and stays back between the lines of one exchange */
    if (this.playing && dk !== this.dk) { this.dk = dk; const c = AU.ctx, g = this.out.gain; g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(this.LEVEL * dk, c.currentTime, dk < 1 ? .15 : .5); }
    if (this.playing && this.rs) this.rs.gain.value = .8 * AU.vol.music * this.dk;
  },
  // how many beats of the tune have been heard, for anything on screen that keeps time (the tree lights)
  beat() { return this.playing && AU.ctx.state === 'running' ? Math.max(0, (AU.ctx.currentTime - this.t0) * this.BPM / 60) : null; },
  sched() {
    const c = AU.ctx, sd = 60 / this.BPM / 4;
    if (this.next < c.currentTime - .5) { const late = Math.ceil((c.currentTime - this.next) / sd); this.step += late; this.next += late * sd; }   // after a stall carry on in time rather than play the backlog at once
    while (this.next < c.currentTime + AU.AHEAD) { this.play(this.step, this.next, sd); this.step++; this.next += sd; }
  },
  play(s, t, sd) {
    const all = this.BARS * 16; s %= all;
    const bar = Math.floor(s / 16), pos = s % 16, [sec, b0] = this.part(bar), half = pos >> 3, name = this.chordAt(bar, half), ch = this.C[name], v2 = sec === 'v2', v3 = sec === 'v3', full = v2 || v3, k = bar - b0;
    // ---- pads: one long chord, or two to the bar when the harmony moves
    const held = this.chordAt(bar, 0) === this.chordAt(bar, 1);
    if (pos === 0 || (pos === 8 && !held)) {
      const d = sd * (held ? 16 : 8);
      this.pad(t, ch.slice(1), d, v3 ? 1.1 : sec === 'v1' ? .8 : 1, full ? 2300 : 1500);
      if ((v3 || sec === 'link') && !AU.LITE) this.choir(t, ch.slice(1), d, v3 ? 1 : .8);
      if (!full) this.sub(t, this.N(ch[0]), d);
    }
    // ---- bass: a held breath in verse one, a pulse once the drums are in
    if (full && pos % 2 === 0) this.bass(t, this.N(ch[0] + (pos % 8 === 6 ? 12 : 0)), sd * 1.8, pos % 8 === 0 ? 1 : .7);
    // ---- arpeggio, brightening through each section
    if (sec !== 'v1' || k >= 8) {
      const up = [0, 1, 2, 1, 3, 2, 1, 2][pos % 8], nt = ch[1 + up % (ch.length - 1)] + 12 + (up >= ch.length - 1 ? 12 : 0) + (v3 && pos % 8 === 4 ? 12 : 0), lv = { intro: .3 + k * .12, v1: .3, v2: .55, link: .6, v3: .75, outro: .6 - k * .1 }[sec];
      this.pluck(t, this.N(nt), lv * (pos % 4 === 0 ? 1 : .7), 700 + (v3 ? 1500 : v2 ? 900 : 300) + Math.sin(s / 41) * 300, pos % 2 ? this.L : this.R);
    }
    // ---- drums: slow and heavy
    if (full) {
      if (pos === 0 || pos === 10 || (v3 && pos === 6 && k % 2)) this.kick(t, pos === 0 ? 1 : .75);
      if (pos === 8) this.snare(t, 1);
      if (pos % 4 === 2) this.hat(t, .5); else if (v3 && pos % 2) this.hat(t, .22);
      if (k % 4 === 3 && pos >= 12) this.tom(t, [150, 125, 100, 80][pos - 12], pos % 2 ? .5 : .8);
      if (v3 && pos % 4 === 0) this.sleigh(t, pos % 8 ? .7 : 1);
    } else if (sec === 'link') { if (pos === 0 || pos === 3) this.kick(t, pos ? .4 : .6); if (k === 7 && pos >= 8) this.snare(t, .15 + (pos - 8) * .07); }
    // ---- a bell tolls across the valley at the start of each part
    if (pos === 0 && k === 0 && sec !== 'v2') this.toll(t, this.N(50), 1);
    if (pos === 0 && sec === 'intro' && k === 2) this.toll(t, this.N(50), .6);
    // ---- the tune. Upbeats sound in the bar before the verse starts
    for (const [vb, how] of [[4, 1], [20, 2], [44, 3]]) {
      const at = s - vb * 16; if (at < -4 || at >= 256) continue;
      for (const [st, m, len] of this.TUNE) if (st === at) {
        const d = sd * len, f = this.N(m);
        if (how !== 2) this.glass(t, how === 1 ? f : f * 2, d, how === 1 ? 1 : .42);
        if (how !== 1) this.lead(t, f, d, how === 3 ? 1 : .9);
        if (how === 3) this.lead(t, this.N(this.under(m, ch)), d, .42, true);
      }
    }
    // ---- between verses the bell remembers "snow on snow"
    if (sec === 'link' && k % 4 === 2) for (const [st, m] of [[0, 84], [4, 81], [8, 79], [12, 77]]) if (st === pos) this.glass(t, this.N(m), sd * 4, .4);
    if (sec === 'link' && k % 4 === 3 && pos === 0) this.glass(t, this.N(76), sd * 12, .4);
  },
  // the second voice in verse three: the nearest note of the chord a third or more below the tune
  under(m, ch) { for (let n = m - 3; n > m - 12; n--) if (ch.slice(1).some(x => (x - n) % 12 === 0)) return n; return m - 12; },
  // ------------------------------ instruments ------------------------------
  osc(type, f, t, dur, dest, det = 0) { const o = AU.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + dur); return o; },
  env(peak, t, a, dur, r) { const g = AU.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, Math.max(t + a, t + dur)); g.gain.exponentialRampToValueAtTime(.0001, Math.max(t + a, t + dur) + r); return g; },
  to(g, ...d) { for (const x of d) if (x) g.connect(x); return g; },
  send(g, v) { const s = AU.ctx.createGain(); s.gain.value = v; g.connect(s); s.connect(this.wet); return g; },
  pad(t, notes, dur, a, open) {
    const lp = AU.filt('lowpass', 420, 1.2), g = this.env(.042 * a, t, Math.min(.9, dur * .4), dur, 1.3); lp.connect(g); this.to(g, this.out); this.send(g, .5);
    lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(open, t + dur * .6); lp.frequency.linearRampToValueAtTime(500, t + dur + 1);
    for (const n of notes) for (const d of AU.LITE ? [-7, 7] : [-11, 1, 10]) this.osc('sawtooth', this.N(n), t, dur + 1.4, lp, d);
  },
  // voices without words: saws through three vowel resonances, "ooh" opening towards "aah"
  choir(t, notes, dur, a) {
    const c = AU.ctx, src = c.createGain(), g = this.env(.06 * a, t, Math.min(1.1, dur * .5), dur, 1.2); src.gain.value = .5; this.to(g, this.out); this.send(g, .9);
    for (const [f0, f1, q, v] of [[380, 620, 6, 1], [900, 1080, 8, .55], [2400, 2500, 9, .16]]) { const f = AU.filt('bandpass', f0, q), vg = c.createGain(); vg.gain.value = v; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur * .7); src.connect(f); f.connect(vg); vg.connect(g); }
    for (const n of notes.slice(-3)) for (const d of [-13, 12]) this.osc('sawtooth', this.N(n), t, dur + 1.3, src, d);
  },
  sub(t, f, dur) { const lp = AU.filt('lowpass', 260, 1), g = this.env(.2, t, .12, dur - .1, .5); lp.connect(g); this.to(g, this.out); this.osc('triangle', f, t, dur + .5, lp); this.osc('sawtooth', f, t, dur + .5, lp, 6); },
  bass(t, f, dur, a) {
    const lp = AU.filt('lowpass', 200, 6), g = this.env(.17 * a, t, .008, dur * .55, dur * .5); lp.connect(g); this.to(g, this.out);
    lp.frequency.setValueAtTime(820 * a, t); lp.frequency.exponentialRampToValueAtTime(170, t + dur);
    this.osc('sawtooth', f, t, dur * 1.2, lp, -7); this.osc('sawtooth', f, t, dur * 1.2, lp, 7); const sg = AU.ctx.createGain(); sg.gain.value = .6; sg.connect(g); this.osc('sine', f, t, dur * 1.2, sg);
  },
  pluck(t, f, a, cut, side) { const lp = AU.filt('lowpass', cut * 2, 5), g = this.env(.05 * a, t, .004, 0, .26); lp.connect(g); this.to(g, side, this.dl); lp.frequency.setValueAtTime(cut * 2.4, t); lp.frequency.exponentialRampToValueAtTime(300, t + .2); this.osc('square', f, t, .28, lp); this.osc('sawtooth', f, t, .28, lp, 8); },
  // the frozen voice of verse one: an FM bell with a thin held tone behind it, so the long notes still sing
  glass(t, f, dur, a) {
    const c = AU.ctx, g = this.env(.21 * a, t, .006, 0, dur + 1.5), m = c.createGain(), o = this.osc('sine', f, t, dur + 1.5, g); this.to(g, this.out, this.dl); this.send(g, .7);
    m.gain.setValueAtTime(f * 4.2, t); m.gain.exponentialRampToValueAtTime(f * .35, t + 1.1); m.connect(o.frequency); this.osc('sine', f * 3.5, t, dur + 1.5, m);
    const h = this.env(.09 * a, t, .09, dur, .5); this.to(h, this.out); this.send(h, .8); const hi = this.env(.03 * a, t, .01, 0, 1.1); this.to(hi, this.out, this.dl); this.send(hi, .8); this.osc('sine', f * 2, t, 1.2, hi, 5); const s = this.osc('triangle', f, t, dur + .5, h, 4); this.vib(s, t, dur, 7);
  },
  vib(o, t, dur, depth) { const c = AU.ctx, l = c.createOscillator(), g = c.createGain(); l.frequency.value = 4.8; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + .18); g.gain.linearRampToValueAtTime(depth, t + Math.max(.3, Math.min(dur, .9))); l.connect(g); g.connect(o.detune); l.start(t); l.stop(t + dur + .5); },
  // the warm lead of verses two and three slides from note to note, as one voice would
  lead(t, f, dur, a, low) {
    const lp = AU.filt('lowpass', 900, 2), g = this.env(.15 * a, t, .05, dur - .04, .32), from = low ? 0 : this.last; if (!low) this.last = f; lp.connect(g); this.to(g, low ? this.L : this.out, this.dl); this.send(g, .5);
    lp.frequency.setValueAtTime(1100, t); lp.frequency.linearRampToValueAtTime(low ? 1700 : 3600, t + .14); lp.frequency.linearRampToValueAtTime(1700, t + dur + .3);
    const body = AU.ctx.createGain(); body.gain.value = .22; body.connect(lp);
    for (const [ty, mul, d] of [['sawtooth', 1, -6], ['sawtooth', 1, 6], ['square', .5, 0]]) { const o = this.osc(ty, from ? from * mul : f * mul, t, dur + .3, mul < 1 ? body : lp, d); if (from) o.frequency.exponentialRampToValueAtTime(f * mul, t + .07); this.vib(o, t, dur, 9); }
  },
  noise(t, dur, type, freq, q, g) { const n = AU.src(AU.white), f = AU.filt(type, freq, q); n.connect(f); f.connect(g); n.start(t, Math.random()); n.stop(t + dur); return f; },
  kick(t, a) { const g = this.env(.62 * a, t, .003, .03, .4), o = this.osc('sine', 120, t, .5, g); this.to(g, this.out); o.frequency.exponentialRampToValueAtTime(41, t + .13); },
  // gated the 1980s way: a long burst of hall, shut off dead
  snare(t, a) { const g = AU.ctx.createGain(); g.gain.setValueAtTime(.3 * a, t); g.gain.exponentialRampToValueAtTime(.12 * a, t + .24); g.gain.linearRampToValueAtTime(.0001, t + .28); this.to(g, this.out); this.send(g, .3); this.noise(t, .3, 'bandpass', 1500, .6, g); const b = this.env(.2 * a, t, .002, .01, .16); this.to(b, this.out); this.osc('triangle', 176, t, .2, b).frequency.exponentialRampToValueAtTime(130, t + .1); },
  tom(t, f, a) { const g = this.env(.32 * a, t, .003, .04, .3), o = this.osc('sine', f * 1.5, t, .4, g); this.to(g, this.out); this.send(g, .5); o.frequency.exponentialRampToValueAtTime(f, t + .08); },
  hat(t, a) { const g = this.env(.13 * a, t, .001, 0, .06); this.to(g, this.R); this.noise(t, .07, 'highpass', 7600, .7, g); },
  sleigh(t, a) { const g = this.env(.09 * a, t, .004, .01, .16); this.to(g, this.L); this.send(g, .5); this.noise(t, .2, 'bandpass', 8800, 6, g); this.noise(t, .2, 'bandpass', 6300, 9, g); },
  toll(t, f, a) { for (const [m, v, d] of [[.5, .5, 6], [1, 1, 4.5], [1.19, .6, 3.4], [1.5, .4, 2.6], [2, .7, 2.4], [2.74, .3, 1.4], [4.1, .15, .8]]) { const g = this.env(.05 * a * v, t, .005, 0, d); this.to(g, this.out); this.send(g, 1); this.osc('sine', f * m, t, d, g); } },
};
