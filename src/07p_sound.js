// ---------------------------------------------------------------------------
// SOUND HOOKS: how a radio call should sound, and optional spoken call-outs
// for the most urgent messages using the browser's own text-to-speech.
// ---------------------------------------------------------------------------
const STRESS_RE = /(incoming|hit|contact|missile|launch|pinned|under fire|breach|broke through|rockets|shells|spetsnaz|satchel|knocked out|taking fire|engag|brace|jink|we are)/i;
function radioMood(m) {
  const bangs = (m.text.match(/!/g) || []).length, hot = STRESS_RE.test(m.text);
  const stress = bangs >= 2 || (bangs && hot) ? 2 : bangs || hot ? 1 : 0;
  const unit = /\d/.test(m.from) && !['cmd', 'scout', 'hog', 'pig', 'arty', 'KEYHOLE', 'sapper'].includes(m.src) && !/^(SUPER|EAGLE|DUSTOFF|HOOK|SNAKE|GUNFIGHTER|BONE|BLACKBIRD|SPECTRE|ARC LIGHT)/.test(m.from);   // a ground unit on its own net
  return { stress, calm: m.src === 'cmd' && !bangs, gun: unit && stress > 0 };
}
// Spoken radio. Off, key calls only (short urgent warnings), or the whole radio net read out in voices that differ
// by callsign. Speech replaces the synthetic murmur for the lines it reads; the click and squelch stay.
// abbreviations said as words on the net (the text on screen keeps its capitals)
const SPOKEN = { LAW: 'law', LAWs: 'laws', SAM: 'sam', SAMs: 'sams', TOW: 'tow', FROG: 'frog', NATO: 'Nato', HOT: 'hot', ASAT: 'A-sat', ALL: 'All', SCUD: 'Scud', Scuds: 'Scuds', HALO: 'Halo', MOPP: 'mop', GEMSS: 'gems', SADM: 'sad-em', DPICM: 'dee-pick-em', REFORGER: 'Reforger', AWACS: 'Awacs', MILAN: 'Milan', LACE: 'lace' };
const SPOKEN_RE = new RegExp('\\b(' + Object.keys(SPOKEN).join('|') + ')\\b', 'g');
const TTS = {
  mode: (() => { try { const v = localStorage.getItem('fuldagap86_voice'); return v === '1' ? 1 : v === '2' ? 2 : v === '0' ? 0 : typeof VOX_PACKS !== 'undefined' ? 2 : 0; } catch (e) { return typeof VOX_PACKS !== 'undefined' ? 2 : 0; } })(),
  get on() { return this.mode > 0; },
  last: 0, voices: null,
  NAMES: ['Off', 'Key calls', 'All radio'],
  rules: [[/SAM launch|Gecko launch|Gopher launch|Heat-seeker|Missile launch|off the rail/i, 'Missile launch!'], [/Grad salvo|Rocket launch/i, 'Rocket launch! Take cover!'],
    [/^Incoming|Shell warning|Rounds inbound/i, 'Incoming!'], [/broke through|We have a breach|getting past us/i, 'Breach! Breach!'], [/Spetsnaz/i, 'Spetsnaz!'],
    [/atomic demolition in|Device armed/i, 'Atomic demolition! Heads down!'], [/nuclear strike/i, 'Nuclear strike inbound!'],
    [/Big one! Command T-80|artillery spotter!|regimental HQ/i, 'Command vehicle sighted!'], [/We are about to lose the line/i, 'We are about to lose the line!']],
  cycle() { this.mode = (this.mode + 1) % 3; if (typeof XMAS !== 'undefined') XMAS.quiet = !this.mode; try { localStorage.setItem('fuldagap86_voice', String(this.mode)); } catch (e) { } if (window.speechSynthesis) speechSynthesis.cancel(); if (typeof VOX !== 'undefined') VOX.stop(); if (this.mode) this.speak(this.mode === 1 ? 'Key calls on.' : 'All radio traffic on.', { from: 'cmd' }); },
  set(v) { if (!v) { this.mode = 2; this.cycle(); return; } this.mode = 0; this.cycle(); },
  pickVoice(from) {
    const S = window.speechSynthesis; if (!S) return null;
    if (!this.voices || !this.voices.length) this.voices = S.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    if (!this.voices.length) return null;
    let h = 0; for (const ch of from || '') h = (h * 31 + ch.charCodeAt(0)) | 0;
    const pref = this.voices.filter(v => /en[-_](US|GB)/i.test(v.lang)), L = pref.length ? pref : this.voices;
    return { v: L[Math.abs(h) % L.length], h: Math.abs(h) };
  },
  speak(txt, o) {
    const S = window.speechSynthesis; if (!AU.on) return false;
    // recorded radio voices first; the browser's voices only for lines the bank does not have
    if (typeof VOX !== 'undefined' && !(S && (S.speaking || S.pending) && !o.urgent)) { if (o.urgent && S) S.cancel(); if (VOX.speak(txt, o)) return true; }
    if (typeof VOX_PACKS !== 'undefined') return false;   // voices version: a line with no recording is left unspoken
    if (!S) return false;
    try {
      if (o.urgent) { S.cancel(); if (typeof VOX !== 'undefined') VOX.stop(); } else if (S.pending || (S.speaking && !o.queue) || (typeof VOX !== 'undefined' && VOX.busy())) return false;
      const u = new SpeechSynthesisUtterance(txt), V = this.pickVoice(o.from);
      if (V) { u.voice = V.v; u.pitch = .75 + (V.h % 9) * .06; } else u.pitch = .85;
      u.rate = (o.stress >= 2 ? 1.3 : o.stress ? 1.2 : o.calm ? 1.04 : 1.14); u.volume = clamp(AU.vol.radio * .9, 0, 1);
      u.onstart = () => AU.chanOpen(o.stress || 0); u.onend = u.onerror = () => AU.chanClose();
      S.speak(u); return true;
    } catch (e) { return false; }
  },
  clean(t) { let s = String(t).replace(/["“”]/g, '').replace(/\s+/g, ' ').trim(); if (s.length > 150) { const m = s.match(/^.{20,150}?[.!?](\s|$)/); s = m ? m[0] : s.slice(0, 150); } return s.replace(/\b([AM]?)C-130(s?)\b/g, (m, a, p) => (a ? a + '-' : '') + 'C one-thirt' + (p ? 'ies' : 'y')).replace(/\bmil\b/g, 'millimetre').replace(/\bATGM\b/g, 'A T G M').replace(SPOKEN_RE, w => SPOKEN[w]); },
  // callsigns read the way they are said on the net: SABRE 3 -> Sabre Three, ALL AMERICAN 2-6 -> All American Two-Six
  say(cs) { const D = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Niner']; return String(cs).toLowerCase().replace(/\d/g, d => ' ' + D[+d] + ' ').replace(/\s*-\s*/g, '-').replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\s+/g, ' ').trim(); },
  // net discipline: the full call-up opens an exchange; once the net is busy stations shorten it to
  // "Six, Rifles One" or just their own callsign, and sign off with Over, Out or nothing at all
  line(m, urgent) {
    const t = this.clean(m.text), cs = this.say(m.from), G0 = typeof G !== 'undefined' && G ? G : null, now = G0 ? G0.t : 0;
    const busy = now - (this.netT ?? -99) < 25, r = this.rnd ? this.rnd() : Math.random(); this.netT = now;
    // with recorded voices a short form is used only if it was recorded for that station
    const has = w => typeof VOX === 'undefined' || !VOX.n || (() => { const v = VOX.voiceFor(m.src === 'cmd' ? 'cmd' : m.from); return !!(v && VOX.bank[VOX.key(v, w)]); })();
    if (m.src === 'cmd') { if (/^all stations/i.test(t)) return t; return !busy || r < .3 ? `All stations, ${cs}. ${t}` : r < .6 && has('All stations, this is Six.') ? `All stations, this is Six. ${t}` : t; }
    if (/^(blackhorse six|six|all stations)\b/i.test(t) || t.toLowerCase().startsWith(cs.toLowerCase())) return t;   /* the text already carries its own call-up */
    if (urgent) return `${cs}! ${t}`;
    const full0 = `${this.say('BLACKHORSE 6')}, ${cs}.`, full = has(full0) ? full0 : has(`${cs}.`) ? `${cs}.` : '';   // a station whose call-up was never recorded just speaks
    const open = !busy || r < .25 ? full : r < .65 ? (has(`Six, ${cs}.`) ? `Six, ${cs}.` : full) : (has(`${cs}.`) ? `${cs}.` : full);
    const e = (r * 7.3) % 1, ov = has('Over.') ? ' Over.' : '', end = /\?$/.test(t) ? ov : e < .4 ? '' : e < .85 || !has('Out.') ? ov : ' Out.';
    return `${open ? open + ' ' : ''}${t}${/[.!?]$/.test(t) ? '' : '.'}${end}`;
  },
  // called when a radio line comes up on screen; returns true if it is being spoken
  show(m, mood) {
    if (!this.mode || typeof G === 'undefined' || !G || SCREEN !== 'play' || G.paused) return false;
    /* story lines that must be heard: spoken word for word, either cutting in ('cut') or queued behind whatever is playing ('queue') */
    if (m.must) return this.speak(this.clean(m.text), { from: m.from, stress: 2, urgent: m.must === 'cut', force: true });
    for (const [re, say] of this.rules) if (re.test(m.text)) {
      if (this.mode === 2) return this.speak(this.line(m, true), { from: m.from, stress: 2, urgent: true });
      if (performance.now() - this.last < 3500) return false;
      this.last = performance.now(); this.speak(say, { from: 'cmd', stress: 2, urgent: true }); return false;
    }
    if (this.mode < 2) return false;
    const rec = typeof VOX_PACKS !== 'undefined';
    if (!rec && (m.pri ?? 0) < 1 && Math.random() < .5) return false;     // thin out routine chatter (browser voices only: recorded voices queue up instead)
    return this.speak(this.line(m, mood.stress >= 2), { from: m.from, stress: mood.stress, calm: mood.calm, queue: rec || (m.pri ?? 0) >= 2 });
  },
};
if (window.speechSynthesis) try { speechSynthesis.onvoiceschanged = () => { TTS.voices = null; }; } catch (e) { }
