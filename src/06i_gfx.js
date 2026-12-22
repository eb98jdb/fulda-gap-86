// ---------------------------------------------------------------------------
// GRAPHICS PASS (22 Dec 2026): the drawing helpers behind the softer smoke, the rounder trees, the hedges and
// banks, and the headlights. Everything here only draws. None of it may call Math.random or fxRand, because the
// battle (and the golden replays) take their dice from those: where a pattern is needed it comes from hash2.
// One sun for every mission: it stands in the north-west, so light falls on the upper left of things.
// ---------------------------------------------------------------------------
const GFX = { VAR: 3, RMAX: 16, shapes: null, cone: null };
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
// ------------------------------ smoke, dust and fire puffs ------------------------------
/* the shape of a puff: a few lobes swelling out of a ball. For each pixel, how it faces the sun (l), how thick the
   puff is there (z) and how solid (a). Worked out once and then coloured for every shade in the ramps */
function puffShapes() {
  if (GFX.shapes) return GFX.shapes; const out = [];
  for (let v = 0; v < GFX.VAR; v++) for (let r = 1; r <= GFX.RMAX; r++) {
    const S = r * 2 + 2, c = S / 2, lobes = [[0, 0, r > 3 ? .8 : 1]], px = [];
    if (r > 3) for (let i = 0; i < 6; i++) { const a = (i + hash2(i, v, 301) * .8) / 6 * TAU, d = .42 + hash2(i, v, 302) * .16; lobes.push([Math.cos(a) * d, Math.sin(a) * d, .4 + hash2(i, v, 303) * .16]); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x + .5 - c) / r, dy = (y + .5 - c) / r; let z = 0, nx = 0, ny = 0;
      for (const [lx, ly, R] of lobes) { const q = R * R - (dx - lx) ** 2 - (dy - ly) ** 2; if (q <= 0) continue; const h = Math.sqrt(q); if (h > z) { z = h; nx = (dx - lx) / R; ny = (dy - ly) / R; } }
      if (z <= 0) continue;
      nx = nx * .6 + dx * .5; ny = ny * .6 + dy * .5;
      px.push({ x, y, z, l: -nx * .62 - ny * .7 + z * .35, a: r > 2 && z < .3 ? 130 : 255 });
    }
    out.push({ v, r, S, px });
  }
  return (GFX.shapes = out);
}
/* one sheet per shade instead of a canvas for every size: rows are sizes, columns are the three shapes */
function puffSheet(base, hotter, glow) {
  const M = GFX.RMAX * 2 + 2; let H = 0; const oy = []; for (let r = 1; r <= GFX.RMAX; r++) { oy[r] = H; H += r * 2 + 2; }
  const pm = new PM(M * GFX.VAR, H), edge = cmix(base, hexc('#a02c10'), .4), core = hotter ? cmix(base, hotter, .6) : base;
  const tone = [cdark(base, .34), cdark(base, .17), base, clight(base, .13), clight(base, .26)];
  for (const s of puffShapes()) for (const p of s.px) {
    const b = (bayer(p.x, p.y) - .5) * .22; let col;
    if (glow) col = p.z + b > .68 ? core : p.z + b < .34 ? edge : base;
    else col = s.r === 1 ? base : tone[clamp(Math.floor((p.l + b) * 2.6 + 2.1), 0, 4)];
    pm.d[(oy[s.r] + p.y) * pm.w + s.v * M + p.x] = calpha(col, p.a);
  }
  return { cv: pm.canvas(), M, oy };
}
function drawPuff(c, col, r, v, x, y) { if (c === HD.c) { hdPuff(c, col, r, v, x, y); return; } const B = BLOB[col], S = r * 2 + 2; c.drawImage(B.cv, v * B.M, B.oy[r], S, S, Math.round(x - r - 1), Math.round(y - r - 1), S, S); }
// ------------------------------ the ground ------------------------------
/* how far shadows reach on this map: long early and late in the day, short at noon */
function sunReach() { const t = ENDLESS ? [10, 14] : LVLTOD[LV] || [10, 14], h = clamp((t[0] + t[1]) / 2, 6, 19); return .75 + clamp(Math.abs(h - 12.5) / 5.5, 0, 1) * .75; }
/* finishing touches once the fields, roads and rivers are painted: hedgerows instead of ruled lines, shaded river banks,
   deeper water in midstream, broad drifts of warmer and cooler ground, a worn crown on the roads */
function polishGround(pm, roadD, rv, fid, TH) {
  const SN = TH.snow, src = pm.d.slice(), d = pm.d, xEnd = MAP.igb ? PW - 90 : MAP.border ? PW - 25 : PW - 2, warm = hexc(SN ? '#e8e0d4' : '#a89a58'), cool = hexc(SN ? '#a4b4cc' : '#38583a');
  const hedge = TH.hedge.map(h => hexc(h)), leaf = SN ? hexc('#f2f6f8') : clight(hedge[0], .2);
  for (let y = 2; y < PH - 2; y++) for (let x = 2; x < xEnd; x++) {
    const k = y * PW + x, dw = rv[k], dr = roadD[k];
    if (dw < 7.5) {
      if (dr < 13.5 || (COAST && y * 2 < coastY(x * 2) + 4)) continue;
      let c = cdark(src[k], .2 * (1 - dw / 7.5));
      if (rv[k - PW * 2 - 2] >= 7.5) c = cdark(c, .34); else if (rv[k - PW * 3 - 3] >= 7.5 && bayer(x, y) > .4) c = cdark(c, .2);   // the near bank's shadow on the water
      else if (rv[k + PW + 1] >= 7.5 && hash2(x, y, 311) > .35) c = clight(c, .2);   // light catching the far edge
      d[k] = c; continue;
    }
    if (dr < 8.5) { if (dw < 12) continue; if (dr > 1.2 && dr < 3.4 && hash2(x, y, 312) > .4) d[k] = clight(src[k], .05); else if (dr > 7) d[k] = cmix(src[k], hexc(TH.verge[1]), hash2(x, y, 313) * .4); continue; }
    if (dr < 12 || dw < 10.5) continue;
    const t = fbm(x * .02, y * .02, 88) - .5; d[k] = t > 0 ? cmix(d[k], warm, t * .42) : cmix(d[k], cool, -t * .42);
  }
  /* hedges and field banks: broken and bushy, lit on top and throwing a little shade to the south-east */
  for (let y = 2; y < PH - 2; y++) for (let x = 2; x < xEnd; x++) {
    const k = y * PW + x, f = fid[k]; if (f < 0 || roadD[k] < 13 || rv[k] < 11.5 || (fid[k + 1] === f && fid[k + PW] === f)) continue;
    if (TH.patch && lum(src[k]) > .7) continue;   // under a snowdrift
    const n = vnoise(x * .16, y * .16, 44);
    if (n < .36) { d[k] = cmix(d[k], src[k - PW - 1], .8); continue; }   // a gap, or only a grass bank
    const h = hash2(x, y, 314); d[k] = h > .5 ? hedge[0] : hedge[1]; HD.hedge[k] = n > .5 ? 2 : 1;
    if (n > .5) { HD.hedge[k - PW] = HD.hedge[k - PW] || 3; if (n > .66) HD.hedge[k - PW - 1] = HD.hedge[k - PW - 1] || 3; d[k - PW] = h > .4 ? hedge[0] : hedge[1]; if (h > .45) d[k - PW] = cmix(d[k - PW], leaf, .55); if (n > .66) d[k - PW - 1] = h > .55 ? leaf : hedge[0]; }
    if (roadD[k + PW + 1] > 12) { const q = k + PW + 1; if (!HD.hedge[q]) HD.hedge[q] = 3; if (fid[q] >= 0 && fid[q + 1] === fid[q]) d[q] = cdark(d[q], SN ? .14 : .24); }
  }
}
/* trees: crowns made of clumps, lit from the north-west, each a slightly different green; firs are pointed stars.
   All the shadows go into one mask first, so a wood has one pool of shade instead of a dark patch for every overlap */
function paintTrees(pm, trees, SN) {
  const M = new Uint8Array(PW * PH), reach = sunReach(), shade = hexc(SN ? '#56688e' : '#12161e');
  for (const t of trees) {
    const R = t.r + .4, L = t.r * reach * (t.conifer ? 1.5 : 1.1) + 1.5, x0 = Math.max(0, Math.floor(t.x - R)), x1 = Math.min(PW - 1, Math.ceil(t.x + R + L)), y0 = Math.max(0, Math.floor(t.y - R)), y1 = Math.min(PH - 1, Math.ceil(t.y + R + L));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + .5 - t.x, dy = y + .5 - t.y, s = clamp((dx + dy * .8) / 1.64, 0, L), w = R * (t.conifer ? 1 - s / L * .75 : 1 - s / L * .2), q = Math.hypot(dx - s, dy - s * .8) / w; if (q > 1) continue;
      const a = t.bare ? 1 : q > .8 || s > L * .85 ? 2 : 3, k = y * PW + x; if (a > M[k]) M[k] = a;
    }
  }
  for (let k = 0; k < M.length; k++) if (M[k]) pm.d[k] = cmix(pm.d[k], shade, [0, .18, .28, .42][M[k]]);
  for (const t of trees) paintTree(pm, t, SN);
}
function paintTree(pm, t, SN) {
  const R = t.r, S = Math.ceil(R * 2 + 5), tp = new PM(S, S), c0 = S / 2, sx = Math.floor(t.x), sy = Math.floor(t.y), tint = hash2(sx, sy, 321), P = t.pal;
  const tone = [P[0], cmix(P[0], P[1], .7), cmix(P[1], P[2], .4), P[2], cmix(P[2], P[3], .6), SN ? P[3] : clight(P[3], .1)].map(c => SN ? c : tint > .5 ? cmix(c, hexc('#8a8a3a'), (tint - .5) * .3) : cmix(c, hexc('#1e4a34'), (.5 - tint) * .34));
  const lobes = []; if (!t.conifer) for (let i = 0; i < 5; i++) { const a = (i + hash2(sx, i, 322) * .7) / 5 * TAU; lobes.push([Math.cos(a) * .5, Math.sin(a) * .5, .5 + hash2(i, sy, 323) * .14]); } lobes.push([0, 0, .74]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + .5 - c0) / R, dy = (y + .5 - c0) / R, h = hash2(x + sx, y + sy, 324); let z = 0, l = 0;
    if (t.conifer) {   // branches in a star, rising to the point in the middle
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), arm = Math.cos(a * 7 + tint * 6); if (d > .92 + arm * .16) continue;
      z = 1 - d; l = -(dx * .62 + dy * .7) * .9 + arm * .22 + z * .3 - (d > .75 ? .2 : 0);
    } else {
      let nx = 0, ny = 0; for (const [lx, ly, q] of lobes) { const w = q * q - (dx - lx) ** 2 - (dy - ly) ** 2; if (w <= 0) continue; const v = Math.sqrt(w) + (lx || ly ? 0 : .12); if (v > z) { z = v; nx = (dx - lx) / q; ny = (dy - ly) / q; } }
      if (z <= 0) continue; if (t.bare && h > .45 && dx * dx + dy * dy > .1) continue;   // bare winter branches
      l = -(nx * .5 + dx * .45) * .62 - (ny * .5 + dy * .45) * .7 + z * .25;
    }
    tp.set(x, y, tone[clamp(Math.floor((l + (h - .5) * .3) * 3.2 + 2.5), 0, 5)]);
  }
  tp.outline(calpha(cdark(P[0], .5), t.bare ? 150 : 215)); const ox = Math.round(t.x - c0), oy = Math.round(t.y - c0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = tp.d[y * S + x], a = cA(c); if (a) pm.set(ox + x, oy + y, a === 255 ? c : cmix(pm.get(ox + x, oy + y), calpha(c, 255), a / 255)); }   /* the outline is mixed into the ground, which stays solid */
}
// ------------------------------ night ------------------------------
/* a soft beam pointing right from its left edge, stretched to suit each vehicle */
function headCone() {
  if (GFX.cone) return GFX.cone; const W = 96, H = 64, cv = mkCanvas(W, H), x = cv.getContext('2d'), id = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i + .5) / W, v = Math.abs((j + .5) / H - .5) * 2 / (.16 + u * .84); if (v >= 1) continue; const o = (j * W + i) * 4; id.data[o] = 255; id.data[o + 1] = 232; id.data[o + 2] = 178; id.data[o + 3] = 255 * (1 - v * v) ** 1.5 * (1 - u) ** 1.4 * Math.min(1, u * 9); }
  x.putImageData(id, 0, 0); return (GFX.cone = cv);
}
/* after the darkness is laid down: a little moonlight, so the dark is blue rather than black, and headlights. Soviet columns
   drive on slit blackout lamps, a short dim pool; the refugees' cars have theirs full on. Only vehicles already in sight */
function drawNightLamps() {
  if (!G || SCREEN === 'title' || G.thermT > 0 || QUAL.lv >= 3) return; const n = Math.max(WXV.night, todGrade().dark); if (n < .12 || satFalseK() > .5) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${Math.round(1 * n)},${Math.round(4 * n)},${Math.round(11 * n)},1)`; ctx.fillRect(0, 0, LW, LH);
  if (n > .3) {
    const img = headCone(), cx = camX(), cy = camY(); let left = QUAL.lv ? 10 : 24;
    const lamp = (x, y, ang, nose, len, a) => {
      const sx = (x + Math.cos(ang) * nose - cx) * ZOOM, sy = (y + Math.sin(ang) * nose - cy) * ZOOM, L = len * ZOOM; if (left <= 0 || sx < -L || sy < -L || sx > LW + L || sy > LH + L) return; left--;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.globalAlpha = a * Math.min(1, n * 1.4); ctx.drawImage(img, 0, -L * .3, L, L * .6); ctx.restore();
    };
    for (const e of G.enemies) if (e.alive && !e.air && e.vis !== false && e.def.r > 6) lamp(e.x, e.y, e.ang, e.def.r + 1, 74, .3);
    for (const q of CIV.L) if (q.st === 'drive' && q.x !== undefined) lamp(q.x, q.y, q.ang, 12, 120, .5);
    for (const j of G.jeeps || []) if (j.alive) lamp(j.x, j.y, j.ang, 10, 84, .34);
  }
  ctx.restore();
}
