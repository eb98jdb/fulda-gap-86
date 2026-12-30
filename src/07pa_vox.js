// ---------------------------------------------------------------------------
// RADIO VOICES: pre-recorded neural speech for the radio net, played through a radio chain
// (band-pass, overdrive, hiss and squelch). Lines are cut into sentences; a sentence is played whole if it
// was recorded whole, otherwise stitched from pieces with numbers and place names as separate clips.
// A line with no recording is not spoken: it stays as text with the radio murmur.
// ---------------------------------------------------------------------------
const VOX = {
  bank: {}, buf: {}, n: 0, until: 0, packs: {},
  // recorded voices come in packs beside the game: one shared by every mission, and one per mission.
  POOL: {},             // filled by the packs
  WORDS: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  TENS: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'],
  RATE: [1, .955, 1.045, .93, 1.07, .975, 1.025],   // the same family's numbers differ a little in pitch and pace
  num(n) { n = +n; if (n < 20) return this.WORDS[n]; if (n < 100) return this.TENS[Math.floor(n / 10)] + (n % 10 ? '-' + this.WORDS[n % 10] : ''); return String(n); },
  addBank(o, pool) { Object.assign(this.bank, o); if (pool) Object.assign(this.POOL, pool); this.n = Object.keys(this.bank).length; },
  // load a pack once (a script tag works from a web server, an iPad home-screen copy and a file on disk alike)
  load(name) {
    if (this.packs[name] || typeof document === 'undefined' || typeof VOX_PACKS === 'undefined' || !VOX_PACKS.includes(name)) return;
    this.packs[name] = 1;
    /* ?v= carries a fingerprint of the pack, so the offline cache keeps packs across new builds and only fetches the ones that changed */
    const v = typeof VOX_VER !== 'undefined' && VOX_VER[name] ? '?v=' + VOX_VER[name] : '';
    try { const s = document.createElement('script'); s.src = 'voice/' + name + '.js' + v; s.async = true; s.onerror = () => { this.packs[name] = -1; }; document.head.appendChild(s); } catch (e) { }
  },
  forMission(lv) {
    if (typeof VOX_PACKS !== 'undefined') for (const p of VOX_PACKS) if (p.startsWith('common')) this.load(p); this.load('m' + String(lv + 1).padStart(2, '0'));
    /* fetch the next mission's pack quietly too, so an iPad that later goes offline still has it (the offline cache keeps what is fetched) */
    const nx = 'm' + String(lv + 2).padStart(2, '0');
    if (typeof VOX_PACKS !== 'undefined' && VOX_PACKS.includes(nx) && typeof fetch === 'function' && location.protocol.startsWith('http')) setTimeout(() => { try { fetch('voice/' + nx + '.js' + (typeof VOX_VER !== 'undefined' && VOX_VER[nx] ? '?v=' + VOX_VER[nx] : '')).catch(() => { }); } catch (e) { } }, 8000);
  },
  fam(from) {
    if (from === 'cmd') from = 'BLACKHORSE 6';
    const s = String(from || '').toUpperCase().trim(), m = s.match(/(\d+)(?:-(\d+))?\s*$/);
    return { f: s.replace(/[\s\d-]+$/, '').trim(), n: m ? (+m[1]) + (m[2] ? +m[2] : 0) : 0 };
  },
  // POOL: family -> [recordings to use, pitch]. Branch callsigns (LANCER, GUNNER...) borrow their parent's recordings, pitched apart.
  voiceFor(from) { const P = this.POOL[this.fam(from).f]; return P ? P[0] : null; },
  rateFor(from) { const F = this.fam(from), P = this.POOL[F.f]; return (P ? P[1] : 1) * this.RATE[F.n % this.RATE.length]; },
  // accents by respelling, per callsign family: the voices are American and British, so the Canadians and the
  // French crews get their sounds from how their words are spelled for the voice (the text on screen is unchanged)
  SAY: {
    NIGHTHAWK: [[/\babout\b/g, 'aboot'], [/\bAbout\b/g, 'Aboot'], [/\bout\b/g, 'oot'], [/\bOut\b/g, 'Oot'], [/\bsorry\b/g, 'sore-ee'], [/\bSorry\b/g, 'Sore-ee'], [/\bhouse\b/g, 'hoose'], [/Baden-Söllingen/g, 'Bahden Sullingen'], [/\bCRV-7s\b/g, 'C R V sevens']],
    VAUTOUR: [[/Vautour/g, 'Voh-tour'], [/Touché/g, 'Too-shay'], [/Magnifique/g, 'Man-yee-feek'], [/Allez/g, 'Ah-lay'], [/\bFeu\b/g, 'Fuh'], [/\bTir\b/g, 'Teer'], [/mes amis/g, 'may-zah-mee'],
      [/Bonne chance/g, 'Bun shonss'], [/\bchars\b/g, 'shar'], [/Force d'Action Rapide/g, 'Forss dak-see-on rah-peed']],
  },
  // what the voice actually reads: a few respellings so the American voices get the words right
  norm(s, v) {
    for (const [re, to] of this.SAY[v] || []) s = s.replace(re, to);
    return s.replace(/\b([AM]?)C-130(s?)\b/g, (m, a, p) => (a ? a + '-' : '') + 'C one-thirt' + (p ? 'ies' : 'y'))   /* "see one-thirty" (James, 22 Dec), not "one hundred thirty" */
      .replace(/\bBRDMs\b/g, 'B-R-D-Ms').replace(/\bBRDM\b/g, 'B-R-D-M').replace(/\bT-(\d\d)s\b/g, (m, d) => 'T-' + this.num(d).replace(/y$/, 'ie') + 's')
      .replace(/M203 grenades|M249 SAWs|LAW rockets/g, m => m.toLowerCase())   /* recorded that way */
      .replace(/\bTOWs\b/g, 'tows').replace(/\bASAT\b/g, 'A-sat').replace(/\bLACE\b/g, 'lace').replace(/Wenigentaft/g, 'Wennigen-taft').replace(/\b([A-Z])([A-Z]{4,})\b/g, (m, a, b) => a + b.toLowerCase()).replace(/\bare holding(?=\.)/, 'is holding')   /* recorded that way */
      .replace(/\s+/g, ' ').trim();
  },
  sentences(txt) { return String(txt).replace(/\s+/g, ' ').trim().split(/(?<=[.!?])(?<!\b(?:St|Hann)\.)\s+/).filter(Boolean); },
  // a sentence split at numbers and place names; punctuation after a place stays with the place
  parts(sen) {
    const names = (typeof PLACES !== 'undefined' ? PLACES : []).map(p => p[0]).filter(Boolean).sort((a, b) => b.length - a.length);
    const esc = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), re = new RegExp(`((?:^|\\s)\\d+(?=[\\s,.!?]|$)${esc.length ? '|' + esc.join('|') : ''})`);
    const out = [];
    for (let p of sen.split(re)) {
      p = p.trim(); if (!p) continue;
      const lead = p.match(/^[,.!?]+/);
      if (lead && out.length) { out[out.length - 1] += lead[0]; p = p.slice(lead[0].length).trim(); if (!p) continue; }
      out.push(/^\d+$/.test(p) ? this.num(p) : p);
    }
    return out;
  },
  key(v, t) { return v + '|' + this.norm(t.replace(/(^|\s)(\d+)(?=\s|[,.!?]|$)/g, (m, a, d) => a + this.num(d)), v); },
  // the clips needed for a line: each sentence whole, or failing that its pieces
  plan(txt, v) {
    const L = [];
    for (const s of this.sentences(txt)) {
      const w = this.key(v, s);
      if (this.bank[w]) { L.push([w]); continue; }
      // a place or a count recorded with different punctuation will do
      const P = this.parts(s).map(p => this.key(v, p)).map(k => this.bank[k] ? k : [k.replace(/[,.!?]+$/, '') + '.', k.replace(/[,.!?]+$/, '')].find(x => this.bank[x]) || k);
      if (!P.length || P.some(k => !this.bank[k])) return null;
      L.push(P);
    }
    return L.length ? L : null;
  },
  // every clip a line could use (for building the bank offline)
  need(txt, from) {
    const f = this.fam(from).f; if (!f) return null;
    const S = this.sentences(txt);
    return { f, whole: S.map(s => this.key(f, s).slice(f.length + 1)), parts: S.map(s => this.parts(s).map(p => this.key(f, p).slice(f.length + 1))) };
  },
  b64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; },
  // clips are decoded when first needed, at 16 kHz to keep memory small, and the most recent 160 are kept
  dec: null, pend: {}, live: [],
  get(k) {
    const B = this.buf[k]; if (B) { delete this.buf[k]; this.buf[k] = B; return Promise.resolve(B); }
    if (this.pend[k]) return this.pend[k];
    if (!this.dec) { try { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; this.dec = new O(1, 16000, 16000); } catch (e) { this.dec = AU.ctx; } }
    return this.pend[k] = new Promise(res => {
      const ok = b => { delete this.pend[k]; this.buf[k] = b; const K = Object.keys(this.buf); if (K.length > 160) delete this.buf[K[0]]; res(b); }, bad = () => { delete this.pend[k]; res(null); };
      try { const p = this.dec.decodeAudioData(this.b64(this.bank[k]), ok, bad); if (p && p.catch) p.catch(bad); } catch (e) { bad(); }
    });
  },
  busy() { return !!AU.ctx && AU.ctx.currentTime < this.until; },
  stop() {
    const L = this.live; this.live = []; this.until = 0;
    for (const C of L) { C.dead = true; clearTimeout(C.tm); clearTimeout(C.op); try { for (const s of C.src) s.stop(); } catch (e) { } this.unplug(C); }
    if (L.length && AU.chan) AU.chanClose(true);
  },
  unplug(C) { const R = C.R; if (!R) return; C.R = null; setTimeout(() => { try { R.out.disconnect(); R.wob.stop(); } catch (e) { } }, 400); },
  // radio processing for one transmission: thin band, presence lift, overdrive harder under stress
  rig(stress, from) {
    // every set sounds a little different: a hash of the callsign shifts the band edges and the presence peak,
    // so two stations of the same family sharing a voice are still told apart on the net
    let h = 7; for (const ch of String(from || '')) h = (h * 31 + ch.charCodeAt(0)) | 0; const u = k => ((h >>> k) & 255) / 255;
    const c = AU.ctx, inp = c.createGain(), hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), hp2 = c.createBiquadFilter(), out = c.createGain();
    hp.type = 'highpass'; hp.frequency.value = 300 + 80 * u(0); hp.Q.value = .9;
    pk.type = 'peaking'; pk.frequency.value = 1450 + 500 * u(8); pk.Q.value = 1.1; pk.gain.value = 7;
    lp.type = 'lowpass'; lp.frequency.value = 2700 + 600 * u(16); lp.Q.value = 1.2;
    const k = 3 + stress * 3, N = 1024, cv = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); }
    sh.curve = cv; sh.oversample = '2x';
    hp2.type = 'highpass'; hp2.frequency.value = 280;
    inp.gain.value = 1.4; out.gain.value = .14 / (1 + .25 * stress);
    inp.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(sh); sh.connect(hp2); hp2.connect(out); out.connect(AU.gRadio);
    // the signal fades and swells a little, like a real set
    const wob = c.createOscillator(), wg = c.createGain(); wob.frequency.value = rand(.3, .9); wg.gain.value = .02; wob.connect(wg); wg.connect(out.gain); wob.start();
    return { inp, wob, out };
  },
  // play a line if the bank has it; false means the caller should fall back. Decoding is quick, so the line
  // is accepted at once and starts as soon as its clips are ready.
  speak(txt, o = {}) {
    if (!AU.ctx || !AU.on || !this.n) return false;
    const v = this.voiceFor(o.from); if (!v) return false;
    const L = this.plan(txt, v); if (!L) return false;
    const rate = this.rateFor(o.from) * ((o.stress || 0) >= 2 ? 1.03 : 1);
    const c = AU.ctx, now = c.currentTime;
    if (o.urgent) this.stop(); else if (this.busy() && !o.force && (!o.queue || this.until - now > 8)) return false;
    if (!o.force && now < (this.hold || 0)) return false;   /* a must-hear exchange is under way: ordinary traffic waits */
    const after = this.busy() ? this.until + .35 : 0, est = L.flat().reduce((a, k) => a + this.bank[k].length * .75 / 3000 + .02, 0) + L.length * .13;
    const C = { src: [], tm: 0, op: 0, dead: false }; this.live.push(C); this.until = Math.max(now + .12, after) + est;
    if (o.force && o.urgent) this.hold = this.until + 3; else if (o.force) this.hold = 0;   /* keep the net clear for the answer, then release it */
    Promise.all(L.flat().map(k => this.get(k))).then(bs => {
      if (C.dead) return;
      if (bs.some(b => !b)) { this.live = this.live.filter(x => x !== C); return; }
      let n = 0, t = Math.max(c.currentTime + .06, after); const t0 = t, st = o.stress || 0, R = this.rig(st, o.from); C.R = R;
      L.forEach((u, i) => {
        if (i) t += .09 + Math.random() * .08;
        u.forEach((k, j) => { const b = bs[n++]; if (j) t += .015; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(R.inp); s.start(t); C.src.push(s); t += b.duration / s.playbackRate.value; });
      });
      R.wob.stop(t + .3); this.until = Math.max(this.until, t);
      // hiss and crackle under the voice, squelch tail when the speaker lets go of the key
      C.op = setTimeout(() => { if (!C.dead) AU.chanOpen(st); }, Math.max(0, (t0 - c.currentTime - .05) * 1000));
      C.tm = setTimeout(() => { if (C.dead) return; C.dead = true; this.live = this.live.filter(x => x !== C); this.unplug(C); if (!this.live.length) AU.chanClose(); }, (t - c.currentTime + .05) * 1000);
    });
    return true;
  },
};
