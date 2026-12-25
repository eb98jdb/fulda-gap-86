// ---------------------------------------------------------------------------
// CHRISTMAS ON THE NET (James, 24 Dec): the tank crew on the title screen and the other posts along the border wish each other a
// merry Christmas, as text and in recorded voices (voice/xmas.js, loaded only at Christmas, made by tools/voice/extra_xmas.py;
// change a word here and that sentence must be recorded again). The church clock shows the player's own time and strikes the hours.
// Like the scene, nothing here may call Math.random or fxRand.
// ---------------------------------------------------------------------------
XMAS.RADIO = [
  [['THUNDER 2', 'All posts, this is Thunder Two, up at the wire. Merry Christmas, everyone.'],
    ['OP ALPHA', 'Thunder Two, OP Alpha. Merry Christmas. The coffee is hot and the view is terrible.'],
    ['ROYAL ANGLIANS 2', 'Royal Anglians here, up north. Happy Christmas, chaps. We have saved you some pudding.'],
    ['GRENZSCHUTZ 4', 'Here is the Grenzschutz at Eschwege. Frohe Weihnachten, my friends. All quiet.'],
    ['BLACKHORSE 6', 'All stations, Blackhorse Six. Merry Christmas. Thank you for standing watch.']],
  /* as the contact with the red light crosses the stars */
  [['SKYGUARD 1', 'Six, Skyguard One. One slow mover over the wire, very low, with a red light. I count eight reindeer.'],
    ['BLACKHORSE 6', 'Skyguard, Six. Weapons hold. I say again, weapons hold.'],
    ['THUNDER 2', 'Thunder Two has eyes on. Tell him we have been good.']],
  /* after the watchtower's searchlight blinks */
  [['OP ALPHA', 'Six, OP Alpha. The tower across the wire just blinked his searchlight at us. Twice.'],
    ['BLACKHORSE 6', 'Alpha, Six. Then blink back.'],
    ['OP ALPHA', 'Done, Six. He is waving.']],
];
XMAS.CALLS = { THUNDER: '#ffd970', 'OP ALPHA': '#9fd08a', 'ROYAL ANGLIANS': '#f0a090', GRENZSCHUTZ: '#8fd8c8', BLACKHORSE: '#ffb060', SKYGUARD: '#9cc4ff' };
// ex and ln: the exchange and line that come next; wait: seconds until then; now: the line on the net; live: voices could be heard a moment ago
XMAS.net = { ex: 0, ln: 0, wait: 4, now: null, live: false, blink: -9 };
XMAS.off = 62; XMAS.SLEIGH = t => (t + XMAS.off) % 88;   // seconds into the contact's crossing, which takes 26 (xmDraw)
// can a line be spoken? null means not yet: the clips are still coming. The greetings play whatever the spoken radio setting was left at
// (James, 25 Dec, who had to switch it on to hear them); turning it to Off during Christmas silences them until the page is next opened
XMAS.quiet = false;
XMAS.voiced = function () {
  if (typeof VOX === 'undefined') return false;
  VOX.load('xmas'); if (!VOX.packs.xmas || this.quiet || !AU.on || !AU.ctx || AU.ctx.state !== 'running' || VOX.packs.xmas === -1) return false;
  return VOX.voiceFor('OP ALPHA') ? true : null;
};
XMAS.radio = function (dt) {
  const N = this.net, L = N.now;
  if (!this.scr(SCREEN)) { if (L) { if (L.spoken) VOX.stop(); } N.now = null; N.live = false; N.ex = N.ln = 0; N.wait = 4; return; }
  this.strike(new Date());
  const v = this.voiced();
  /* the sound has just come on, or come back after the phone was locked or another app used: begin again, so the greetings are heard */
  if (v && !N.live) { if (L && L.spoken) VOX.stop(); N.live = true; N.ex = N.ln = 0; N.now = null; N.wait = 3; return; }
  if (v === false) N.live = false;
  if (L) {
    L.t += dt; if (L.spoken && !v) L.spoken = false;   // muted half-way: the text stays for its reading time
    if (L.spoken ? L.t < .6 || VOX.busy() : L.t < L.read) return;
    N.now = null; const X = this.RADIO[N.ex]; if (++N.ln < X.length) { N.wait = .7; return; }
    if (N.ex === 2) N.blink = this.t; N.ln = 0; N.ex = (N.ex + 1) % this.RADIO.length; N.wait = N.ex ? 8 : 60; return;
  }
  N.wait -= dt; if (N.wait > 0 || v === null || this.bell > 0) return;
  if (!v && SCREEN !== 'title') return;   // text alone waits for the screen it is shown on
  if (N.ex === 1 && !N.ln) { const q = this.SLEIGH(this.t); if (q >= 26) this.off = 88 - this.t % 88; if (q < 3 || q > 9) return; }   // called up if it is not in the sky
  if (N.ex === 2 && !N.ln && this.t - N.blink > 9) { N.blink = this.t; N.wait = 2.4; return; }
  const [from, text] = this.RADIO[N.ex][N.ln];
  N.now = { from, text, t: 0, read: 2 + text.length * .055, spoken: !!v && VOX.speak(text, { from, force: true }) };
};
// the tower's searchlight goes dark twice
XMAS.dark = function (t) { const q = t - this.net.blink; return !CALM && ((q > 0 && q < .4) || (q > .85 && q < 1.25)); };
XMAS.radioText = function () {
  const m = this.net.now; if (!m || SCREEN !== 'title') return;
  const x = 24, y = 212, w = 520, L = wrap(m.text, w - 34, 22), h = 44 + L.length * 25; ctx.globalAlpha = Math.min(1, m.t * 5);
  ctx.fillStyle = 'rgba(4,8,20,.78)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = this.CALLS[m.from.replace(/[\s\d-]+$/, '')] || '#ffd970'; ctx.fillRect(x, y, 4, h);
  T(m.from, x + 18, y + 20, 20, ctx.fillStyle, 'left', FH, 1); L.forEach((l, i) => T(l, x + 18, y + 46 + i * 25, 22, '#eef4ff')); ctx.globalAlpha = 1;
};
// ------------------------------ the church clock ------------------------------
// where the hands point: the angles of the hour and the minute hand, clockwise from twelve
XMAS.hands = now => [(now.getHours() % 12 + now.getMinutes() / 60) / 12 * TAU, now.getMinutes() / 60 * TAU];
XMAS.CLOCK = [695, 414];
XMAS.clock = function (now) {   // on the screen's own pixels, twice as fine as the scene, or the time could not be read
  const [cx, cy] = this.CLOCK, [h, m] = this.hands(now), hand = (a, L, w, c) => { ctx.fillStyle = c; for (let k = 0; k <= L; k++) ctx.fillRect(Math.round(cx + Math.sin(a) * k - w / 2), Math.round(cy - Math.cos(a) * k - w / 2), w, w); };
  ctx.save(); ctx.fillStyle = '#1b1e34'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, TAU); ctx.fill(); ctx.fillStyle = '#f6e6b4'; ctx.beginPath(); ctx.arc(cx, cy, 11.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6a34'; for (let k = 0; k < 12; k++) { const s = k % 3 ? 1 : 2; ctx.fillRect(cx + Math.sin(k * TAU / 12) * 9.6 - s / 2, cy - Math.cos(k * TAU / 12) * 9.6 - s / 2, s, s); }
  hand(h, 5, 2, '#1b1e34'); hand(m, 8, 1, '#1b1e34'); ctx.restore();
};
// the bell counts the hour, softly, through the carol's own hall; only if the player was here to see the hour turn
XMAS.bell = 0; XMAS.hour = null;
XMAS.strike = function (now) {
  const h = now.getHours(), was = this.hour; this.hour = h; const c = AU.ctx;
  if (this.bell > 0 && (!c || c.currentTime > this.bell)) this.bell = 0;
  if (was === null || was === h || now.getMinutes() > 0 || !c || !AU.on || c.state !== 'running' || !MIDWINTER.playing) return 0;
  const n = h % 12 || 12; for (let k = 0; k < n; k++) MIDWINTER.toll(c.currentTime + .1 + k * 2.6, MIDWINTER.N(50), 1.1);
  this.bell = c.currentTime + n * 2.6 + 1; return n;   // the net keeps quiet until it has finished
};
