// ---------------------------------------------------------------------------
// EVEN FRAMES (James, 30 Dec: "see if we can improve smoothness or better maintain 60fps"). Three habits:
//   PICS   pictures made in the middle of a frame (a tank at a heading nobody has seen yet, a falling aircraft turning over)
//          have a few milliseconds a frame between them. When that is spent, the nearest heading already made is shown instead,
//          and the right one is made in the next frame. Only in the game's own loop (HD.live), so tests see every picture.
//   baked  things that never move and used to be put on the map dot by dot in every frame (wire, dragon's teeth, minefield tape,
//          streaks of rain) are painted once on a small canvas. The dots are the same: test/smooth.py compares the pixels.
//   ready  the first look at a big model (a transport, a helicopter's wreck) takes 20 to 100 ms to work out. That is done while the
//          briefing is on the screen, for what this mission can bring, so it does not happen when the first one flies in.
//   spare  time spent on making pictures ahead is not counted as slowness by the automatic quality (06h_quality.js).
// ---------------------------------------------------------------------------
const PICS = { MS: 3, at: -1, ms: 0,
  full() { if (this.at !== HD.frame) { this.at = HD.frame; this.ms = 0; } return !!HD.live && this.ms > this.MS; },
  made(t0) { this.full(); this.ms += performance.now() - t0; },
  /* the heading to show for k: itself if it is made or there is time to make it, else the nearest one within three steps. PICS.p says of which
     phase: a phase nobody has seen is worked out a little a frame, and the model is shown in another one until it is there */
  heading(set, L, p, k) {
    this.p = p; if (L[p][k]) return k; const n = set.n;
    if (HD.live && set.vox && !set.bk[p] && set.S >= 48) { const o = set.bk.findIndex(Boolean); if (o >= 0 && !this.bake(set, p)) { p = this.p = o; if (L[p][k]) return k; } }
    if (this.full()) for (let q = 1; q <= 3; q++) for (const s of [q, n - q]) if (L[p][(k + s) % n]) return (k + s) % n;
    const t0 = performance.now(); rotFrame(set, p, k); this.made(t0); return k;
  },
  bake(set, p) {
    if (this.full()) return false; const M = set.mk || (set.mk = []), g = M[p] || (M[p] = vxBaking(set, p)), t0 = performance.now(), end = t0 + this.MS; let done; do done = g.next().done; while (!done && performance.now() < end);
    this.made(t0); if (done) M[p] = null; return done;
  },
  /* the big models mission li can bring: every aircraft, the enemy's only once he has them, ships on the coast, and the wrecks he leaves behind */
  list(li) {
    const U = unlockedAt(li).enemies, L = [], ships = ['dd', 'bb', 'lha', 'lst', 'lstBow']; for (const k in SPR) { const S = SPR[k], H = S && (S.vox ? S : S.hull), big = H && H.vox && H.S >= 48; if (!big || EDEF[k] && !U.has(k) || (ships.includes(k) || k === 'lun' || SPR[k].sail) && !COAST) continue;
      L.push(() => vxBaked(H, 0)); const down = EDEF[k] || ['su25', 'su22', 'mig23'].includes(k), n = down ? RUIN_N : 0;   // his aircraft are shot down in every battle: all the looks of their wrecks. Ours seldom are, and wait until it happens
      if (!ships.includes(k)) for (let p = 0; p < n; p++) L.push(() => { const R = S.wreck || planeRuin({ spr: k }); if (R.vox) vxBaked(R, p); }); }
    return L.reverse();
  },
  ready(li, ms) {
    if (this.li !== li || !this.todo) { this.li = li; this.todo = this.list(li); } const end = performance.now() + ms;
    while (this.todo.length && performance.now() < end) this.todo.pop()();
  } };
/* draw(c) once on a canvas of its own reaching r art pixels round (x, y), then the canvas. `like` is what the picture depends on */
let BAKED = new WeakMap();
function baked(c, own, like, x, y, r, draw) {
  let B = BAKED.get(own); const x0 = Math.round(x) - r, y0 = Math.round(y) - r;
  if (!B || B.like !== like || B.x0 !== x0 || B.y0 !== y0) { const cv = mkCanvas(r * 2 + 1, r * 2 + 1), k = cv.getContext('2d'); k.translate(-x0, -y0); draw(k); cv.fine = true; BAKED.set(own, B = { cv, like, x0, y0 }); }   /* fine: nobody needs a closer version, close up these are drawn another way */
  c.drawImage(B.cv, x0, y0);
}
/* a falling drop l pixels long: one picture for each shape the slant gives it */
const STREAK = new Map();
function streak(l, sl) {
  let k = l + ':'; for (let i = 0; i < l; i++) k += Math.round(i * sl); let cv = STREAK.get(k); if (cv) return cv;
  if (STREAK.size > 200) STREAK.clear(); cv = mkCanvas(Math.round((l - 1) * sl) + 1, l); const c = cv.getContext('2d'); c.fillStyle = 'rgba(196,212,230,.75)'; for (let i = 0; i < l; i++) c.fillRect(Math.round(i * sl), l - 1 - i, 1, 1);
  cv.fine = true; STREAK.set(k, cv); return cv;
}
