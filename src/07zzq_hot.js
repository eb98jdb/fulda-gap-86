// ---------------------- ground a nuclear weapon has poisoned (James, 31 Dec) ----------------------
// "If a unit is destroyed by a nuke, that's permanently irradiated and can't be rebuilt". Any nuclear weapon, theirs or ours: the
// Bear's bomb, the Blackjack's missile, the B-1B's strike and the Green Berets' charge. The building site under a position that is
// lost to one is closed for the rest of the battle (G.hot, by site number). Empty sites and positions that live through it stay usable.
const slotHot = i => !!(G && G.hot && G.hot[i]);
/* recorded in voice/common33.js (tools/voice/extra_kh15.py) */
const HOT_SAY = 'That ground is irradiated. Nobody digs in there again.';
HINT_TXT.hot = ['Irradiated ground', 'A position destroyed by a nuclear weapon, theirs or yours, leaves its site irradiated. Yellow tape and a warning sign mark it. Nothing can be built there for the rest of this battle.'];
/* was: the positions that stood before the blast. Those that are gone now were lost to it */
function hotSites(was) {
  const L = was.filter(t => !G.towers.includes(t) && t.slot >= 0); if (!L.length) return;
  G.hot = G.hot || {}; for (const t of L) G.hot[t.slot] = true;
  if (G.menu && G.menu.kind === 'build' && slotHot(G.menu.slot)) G.menu = null;
  setTimeoutG(6.5, () => { RADIO.say('cmd', HOT_SAY, { col: '#ffd23a', pri: 2 }); HINTS.add('hot', 2); });
}
/* a tap on a closed site says why nothing happens */
function hotTap(i) { const [x, y] = SLOTS[i]; G.menu = null; floater(x, y - 34, 'IRRADIATED: NOTHING CAN BE BUILT HERE', '#ffd23a', 2, 18); AU.click(); }

// ---------------------------------- on the map ----------------------------------
/* the trefoil: three blades of 60 degrees round a small disc, all within r of the middle */
const trefoil = (x, y, r) => { const d = Math.hypot(x, y) / r, a = ((Math.atan2(y, x) + Math.PI / 2 + TAU + Math.PI / 6) / (Math.PI / 3) | 0) % 2; return d < .22 || (d > .34 && d <= 1 && a === 1); };
const HOT_C = { y: '#f0c820', yd: '#a88410', k: '#16150f', post: '#5a5246' };
const hotRing = () => { const P = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; P.push([Math.round(17 + Math.cos(a) * 14), Math.round(15 + Math.sin(a) * 11.5)]); } return P; };
function hotSprite() {
  const pm = new PM(34, 30), Y = hexc(HOT_C.y), K = hexc(HOT_C.k), P = hotRing();
  pm.ell(17, 15, 13, 10.5, (x, y) => { const n = hash2(x, y, 81); return n < .3 ? null : n < .62 ? rgba(52, 48, 44, 190) : n < .9 ? rgba(84, 80, 74, 170) : rgba(128, 124, 114, 180); });   /* burnt earth and ash */
  for (let i = 0; i < 8; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 8], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) pm.set(Math.round(lerp(x0, x1, k / n)), Math.round(lerp(y0, y1, k / n)), k % 4 < 2 ? Y : K); }
  for (const [x, y] of P) pm.rect(x, y - 2, 1, 3, hexc(HOT_C.post)); return pm;
}
function hotFine() {
  const R = new Rel(34, 30), Y = hx(HOT_C.y), K = hx(HOT_C.k), P = hotRing();
  R.shape(3, 3, 31, 27, (x, y) => ((x - 17) / 13) ** 2 + ((y - 15) / 10.5) ** 2 <= 1 ? .1 : NaN, (X, Y1, x, y) => { const n = vnoise(x * .7, y * .7, 81) * .65 + grit(X, Y1, 81) * .35; return n < .3 ? 0 : n < .58 ? calpha(hx('#34302c'), 190) : n < .8 ? calpha(hx('#54504a'), 170) : calpha(hx('#807c72'), 180); });
  for (let i = 0; i < 8; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 8], n = 14, S = t => [lerp(x0, x1, t) + .5, lerp(y0, y1, t) + Math.sin(t * Math.PI) * .7]; for (let k = 0; k < n; k++) { const [a, b] = S(k / n), [c, d] = S((k + 1) / n); R.bar(a, b, c, d, .32, 1.3, k % 2 ? K : Y, true); } }
  for (const [x, y] of P) R.rect(x, y - 2, .9, 3, 1.7, hx(HOT_C.post)); return R.done();
}
/* the warning sign on its post, 15 wide: a yellow triangle, black at the edge, with the trefoil */
const signAt = (x, y) => { const h = y - .5, w = h * .56; if (h < 0 || h > 13 || Math.abs(x - 7.5) > w + .6) return ''; return h > 11.9 || Math.abs(x - 7.5) > w - .75 || h < 1.6 ? 'k' : trefoil(x - 7.5, h - 8.7, 3) ? 'k' : 'y'; };
function hotSignSprite() {
  const pm = new PM(16, 20); pm.rect(7, 13, 1, 6, hexc(HOT_C.post));
  for (let y = 0; y < 14; y++) for (let x = 0; x < 16; x++) { const s = signAt(x + .5, y + .5); if (s) pm.set(x, y, hexc(HOT_C[s])); } return pm;
}
function hotSignFine() {
  const R = new Rel(16, 20); R.rect(7, 13, 1, 6, 1, hx(HOT_C.post));
  R.shape(0, 0, 16, 14, (x, y) => signAt(x, y) ? 2 : NaN, (X, Y, x, y) => { const s = signAt(x, y); return s ? hx(HOT_C[s]) : 0; }); return R.done();
}
function drawHotSlot(c, i) { drawImgC(c, SPR.hotSlot, SLOTS[i][0], SLOTS[i][1]); }
function hotItems(items, c) { if (G.hot) for (const i in G.hot) { const [x, y] = SLOTS[i]; items.push({ y: y + 14, f: () => drawImgC(c, SPR.hotSign, x, y + 2) }); } }   /* the sign stands in front of the wreck */
