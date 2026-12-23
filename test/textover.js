/* Text-over-text recorder. Installed once in the page (through __TD.ev, so it shares the game's scope), it notes everything
   the main canvas draws in one frame, in game pixels: each piece of text (its real ink, not its line height), each solid box, each
   picture. textOver() then draws a frame and returns the pairs where one text is drawn on another with nothing solid between
   them, and the texts partly cut off by a later box. Drawing only: it never touches the battle. */
(() => {
  if (window.textOver) return 1;
  const C = CanvasRenderingContext2D.prototype, F0 = C.fillText, R0 = C.fillRect, I0 = C.drawImage, S0 = safeDraw; let rec = null, part = '';
  const solid = s => typeof s === 'string' && (s[0] === '#' || +(/,\s*([\d.]+)\)$/.exec(s) || [0, 1])[1] >= .7);
  const box = (m, x0, y0, x1, y1) => { const k = VIEW.s * VIEW.dpr, ox = VIEW.ox * VIEW.dpr, oy = VIEW.oy * VIEW.dpr, P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [(m.a * x + m.c * y + m.e - ox) / k, (m.b * x + m.d * y + m.f - oy) / k]); return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]; };
  C.fillText = function (s, x, y) {
    if (rec && this === ctx && String(s).trim()) {
      const st = String(this.fillStyle), al = this.globalAlpha * (+(/,\s*([\d.]+)\)$/.exec(st) || [0, 1])[1]), q = this.measureText(s);
      rec.push({ k: 't', s: String(s), part, a: al, dark: /^rgba\(0, 0, 0|^#0/.test(st), m: this.getTransform(), l: [x - q.actualBoundingBoxLeft, y - q.actualBoundingBoxAscent, x + q.actualBoundingBoxRight, y + q.actualBoundingBoxDescent], b: box(this.getTransform(), x - q.actualBoundingBoxLeft, y - q.actualBoundingBoxAscent, x + q.actualBoundingBoxRight, y + q.actualBoundingBoxDescent) });
    }
    return F0.apply(this, arguments);
  };
  C.fillRect = function (x, y, w, h) { if (rec && this === ctx && w * h > 60 && Math.min(w, h) > 6 && this.globalAlpha > .5 && solid(this.fillStyle)) rec.push({ k: 'r', part, b: box(this.getTransform(), x, y, x + w, y + h) }); return R0.apply(this, arguments); };
  C.drawImage = function (im, x, y, w, h) { if (rec && this === ctx && arguments.length === 5 && this.globalAlpha > .5 && w < 400) rec.push({ k: 'i', part, b: box(this.getTransform(), x, y, x + w, y + h) }); return I0.apply(this, arguments); };
  safeDraw = function (n, f) { const p = part; part = n; try { return S0(n, f); } finally { part = p; } };
  const cut = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])], ar = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  window.textOver = () => {
    rec = []; try { draw(); } finally { var R = rec; rec = null; }
    const out = [], n = R.length, vis = b => b[2] > 2 && b[3] > 2 && b[0] < LW - 2 && b[1] < LH - 2;
    for (let i = 0; i < n; i++) {
      const A = R[i]; if (A.k !== 't' || A.dark || A.a < .15 || !vis(A.b)) continue; const aA = ar(A.b); let hid = 0; const boxes = [];
      for (let j = i + 1; j < n; j++) {
        const B = R[j]; if (B.b[0] >= A.b[2] || B.b[2] <= A.b[0] || B.b[1] >= A.b[3] || B.b[3] <= A.b[1]) continue; const c = cut(A.b, B.b);
        if (B.k === 'r') { boxes.push(c); const f = ar(c) / aA; if (f > hid) { hid = f; A.by = B.part; A.cb = B.b; } if (f > .97) break; continue; }
        if (B.k === 'i') { const f = ar(c) / aA; if (f > .25) out.push({ kind: 'PICTURE', a: A.s, b: '', pa: A.part, pb: B.part, f: +f.toFixed(2), at: c }); continue; }
        if (B.dark || B.a < .15 || c[2] - c[0] < 1.5 || c[3] - c[1] < 1.5) continue;
        if (A.m.b && ['a', 'b', 'c', 'd', 'e', 'f'].every(k => A.m[k] === B.m[k])) { const l = cut(A.l, B.l); if (l[2] - l[0] < 1.5 || l[3] - l[1] < 1.5) continue; }   /* a page drawn at a slant: compare the lines along the slant */
        if (B.s === A.s && Math.abs(A.b[0] - B.b[0]) < 7 && Math.abs(A.b[1] - B.b[1]) < 7) continue;   /* its own shadow or glow */
        if (boxes.some(q => ar(cut(q, c)) > .9 * ar(c))) continue;   /* the later text stands on its own box */
        out.push({ kind: 'TEXT', a: A.s, b: B.s, pa: A.part, pb: B.part, f: +(ar(c) / Math.min(aA, ar(B.b))).toFixed(2), at: c });
      }
      if (hid > .04 && hid <= .97) out.push({ kind: 'CUT', a: A.s, b: A.cb.map(Math.round).join(','), pa: A.part, pb: A.by, f: +hid.toFixed(2), at: A.b });
    }
    return out;
  };
  return 1;
})()
