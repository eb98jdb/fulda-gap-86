// ---------------------------------------------------------------------------
// VERSION PANEL (James, 28 Dec: "Within the options screen, include an option to toggle the test version or the Christmas
// version"): above the sound sliders, behind OPTIONS on the title screen. The installed app has no address bar, so this
// is its only way to the test page at heavy/ and back. The row for it shows only where that page is really served
// (fuldagap.cc and the home server; not itch.io, not a file opened from disk). The test page has the same panel: site/heavy/.
// ---------------------------------------------------------------------------
const EDITION = {
  test: /\/heavy\/(index\.html)?$/.test(location.pathname),   // is this the test page?
  there: null, busy: false, msg: '',   // there: null = not asked yet
  async reach() { try { return (await fetch('heavy/', { method: 'HEAD', cache: 'no-store' })).ok; } catch (e) { return false; } },
  look() { if (this.there !== null) return; this.there = this.test; if (!this.test && /^http/.test(location.protocol)) this.reach().then(ok => { this.there = ok; }); },
  open(url) { location.href = url; },
  /* the live game is kept for playing offline, the test page is not: ask before leaving, or the app would be stuck on an error page */
  async swap() {
    if (this.busy) return; if (this.test) { this.open('../'); return; }
    this.busy = true; this.msg = ''; const ok = await this.reach(); this.busy = false;
    if (ok) this.open('heavy/'); else this.msg = 'The test version needs an internet connection';
  },
};
function drawVersions(x, y) {   // y: the bottom edge, just above the sound panel
  EDITION.look(); const rows = [];
  if (EDITION.there) rows.push(['Game', EDITION.busy ? 'OPENING' : EDITION.test ? 'TEST' : 'LIVE', EDITION.test, () => EDITION.swap(),
    { title: 'Game version', sub: 'Click to switch: Live · Test', lines: ['Live is the finished game', 'Test has upgrades still being tried out, and its own saved campaign', 'The test version needs an internet connection'] }, 'v_test']);
  rows.push(['Christmas', XMAS.on ? 'ON' : 'OFF', XMAS.on, () => XMAS.choose(!XMAS.on),
    { title: 'Christmas version', sub: 'Click to switch: On · Off', lines: ['The snowy title screen, the carol and the radio greetings', 'It comes on by itself from 24 to 26 December'] }, 'v_xmas']);
  const h = 48 + rows.length * 34 + (EDITION.msg ? 20 : 0); y -= h; panel(x, y, 300, h, .96); T('VERSION', x + 16, y + 22, 24, '#ffd84a', 'left', FH, 1);
  rows.forEach(([name, lab, on, fn, tip, id], i) => {
    const yy = y + 56 + i * 34, hv = isHover(id); T(name, x + 16, yy, 20, '#e8e0c8'); ctx.fillStyle = hv ? '#3a3a2a' : '#22231a'; ctx.fillRect(x + 160, yy - 13, 122, 26);
    T(lab, x + 221, yy, fitFont(lab, 114, 18, FH), on ? '#a8e070' : '#c8c0a8', 'center', FH, 1); hitR(x + 154, yy - 16, 134, 32, fn, tip, { id });
  });
  if (EDITION.msg) T(EDITION.msg, x + 16, y + h - 16, fitFont(EDITION.msg, 270, 16, FU), '#ff9a6a');
}
