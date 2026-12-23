// ---------------------------------------------------------------------------
// LABELS THAT KEEP OUT OF EACH OTHER'S WAY (James, 23 Dec: "a deep check for text going behind other text").
// Text on the map (road signs, unit names, tags, floating "+12" messages) used to be drawn wherever its owner stood, so it
// ran under the panels, showed through them while they faded, and piled up on other labels. Every panel now notes its box
// as it is drawn (LAB.add, from panel() and tagT()); the next frame's map text looks at those boxes and at the labels
// already placed, and moves up, moves aside or waits. Drawing only: it uses no random numbers and the battle never reads it.
// ---------------------------------------------------------------------------
const LAB = {
  box: [], next: [],      // the panels on the screen: last frame's, and this frame's so far
  put: [],                // labels placed so far this frame
  msg: [], msgB: [],      // aiming messages waiting to be drawn, and where they went
  hud: false,             // true once the map is drawn and the panels begin
  start() { this.box = this.next; this.next = []; this.put = this.msgB; this.msgB = []; this.msg = []; this.hud = false; },
  add(x0, y0, x1, y1) { if (this.hud) this.next.push([x0, y0, x1, y1]); },
  hit(L, b) { for (const q of L) if (q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]) return q; return null; },
  /* the shortest move, up to max pixels, that takes box b clear of the panels P and the placed labels; null if there is none */
  near(b, P, max) {
    if (!this.hit(P, b)) return b; let best = null, bd = max + .01;
    for (const q of P) for (const [dx, dy] of [[q[0] - b[2] - 4, 0], [q[2] - b[0] + 4, 0], [0, q[1] - b[3] - 4], [0, q[3] - b[1] + 4]]) {
      const d = Math.abs(dx + dy); if (d >= bd) continue; const n = [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy];
      if (n[0] < 2 || n[1] < 2 || n[2] > LW - 2 || n[3] > LH - 2 || this.hit(P, n) || this.hit(this.put, n)) continue;
      best = n; bd = d;
    }
    return best;
  },
  /* where a map label w wide, centred on x, y (all in map units), can go: its own spot, or up to `up` lines higher when another
     label is there. Null when a panel is over it or there is no room. The spot is then taken */
  spot(x, y, w, size, up = 4) {
    for (let k = 0; k <= up; k++, y -= size + 2) {
      const b = [sX(x - w / 2 - 2), sY(y - size * .5), sX(x + w / 2 + 2), sY(y + size * .5)]; if (this.hit(this.box, b)) return null;
      if (!this.hit(this.put, b)) { this.put.push(b); return y; }
    }
    return null;
  },
  /* a centred label on the map */
  map(s, x, y, size, col, font = FH, sh = 1, up = 4) { ctx.font = `${size}px ${font}`; const yy = this.spot(x, y, ctx.measureText(s).width, size, up); if (yy !== null) T(s, x, yy, size, col, 'center', font, sh); return yy; },
  /* floating messages first, oldest first: a new one goes above any it would land on, and keeps that offset as they rise together */
  floats() {
    const L = [];
    for (const f of G.floaters) {
      ctx.font = `${f.size}px ${FU}`; const w = ctx.measureText(f.text).width / 2 + 2, h = f.size * .42 + 1, X = sX(f.x); let Y = sY(f.y) + (f.dy || 0);
      const at = () => [X - w, Y - h, X + w, Y + h]; f.at = null;
      for (let k = 0; k < 12; k++) {
        const b = at(), i = L.findIndex(q => this.hit([q.b], b)); if (i >= 0 && L[i].f.text === f.text) { L[i].f.at = null; L.splice(i, 1); continue; }   /* the same words again: the newer replaces the older */
        const q = i >= 0 ? L[i].b : this.hit(this.put, b); if (!q) break; Y = q[1] - h - 1;
      }
      f.dy = Y - sY(f.y); L.push({ f, b: at() });
    }
    const set = (q, b) => { q.f.at = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; this.put.push(b); }, under = L.filter(q => this.hit(this.box, q.b));
    for (const q of L) if (!under.includes(q)) set(q, q.b);
    for (const q of under) { const b = this.near(q.b, this.box, 90); if (b) set(q, b); }   /* one that is under a panel steps out beside it, into free space, or is left out */
  },
  /* a message about the strike being aimed, at a map position: on a dark plate, above everything, moved clear of the panels */
  aim(s, x, y, size, col, font = FU) { this.msg.push({ s, x: sX(x), y: sY(y), size, col, font }); },
  drawAim() {
    this.put = [];
    for (const m of this.msg) {
      ctx.font = `${m.size}px ${m.font}`; const w = ctx.measureText(m.s).width / 2 + 7, h = m.size / 2 + 3, x = clamp(m.x, w + 4, LW - w - 4); let y = clamp(m.y, h + 4, LH - h - 4), q;
      for (let k = 0; k < 4 && (q = this.hit(this.put, [x - w, y - h, x + w, y + h])); k++) y = q[3] + h + 1;
      const b = this.near([x - w, y - h, x + w, y + h], this.next, 160); if (!b) continue;
      ctx.fillStyle = 'rgba(10,12,8,.78)'; ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); T(m.s, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2 + 1, m.size, m.col, 'center', m.font, 1); this.put.push(b);
    }
    this.msgB = this.put;
  },
};
const boxHit = (a, b) => !!(a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
