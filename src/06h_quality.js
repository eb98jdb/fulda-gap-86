// ============================================================================
// AUTOMATIC GRAPHICS QUALITY: watches how long frames take during play and
// steps the drawing down when the game is dropping frames, then back up once
// there is headroom again. Game logic is never changed, only how it is drawn.
//   0 full
//   1 night darkness drawn at half resolution, fewer small lights, no pixel smoother when zoomed
//   2 + canvas capped at 1.5x pixel density, simpler winter / dusk colour grading
//   3 + canvas at 1x pixel density, no fire glow pass, flat fog
// ============================================================================
const QUAL = {
  lv: (() => { try { return clamp(+localStorage.getItem('fuldagap86_q') || 0, 0, 2); } catch (e) { return 0; } })(),   // start where this device last settled, except level 3 (the lowest detail): a device that ended up there starts at 2 and earns its way back down, so one bad session never locks it at the bottom (deliberate; test/qualsave.py)
  MAX: 3, iv: 16.7, work: 5, jit: 0, prev: 16.7, bad: 0, good: 0, warm: 0, lastDown: -1e9, noUp: false, t: 0,
  dprCap() { return this.lv >= 3 ? 1 : this.lv >= 2 ? 1.5 : 4; },
  pxCap() { return [3.7e6, 2.8e6, 2.1e6, 1.4e6][this.lv]; },   // canvas pixels: 2560x1440, then down to about 1440x960
  set(lv, why) {
    lv = clamp(lv, 0, this.MAX); if (lv === this.lv) return;
    const down = lv > this.lv; this.lv = lv; this.bad = this.good = 0; this.warm = 1.5;
    if (down) { if (this.t - this.lastUp < 20) this.noUp = true; this.lastDown = this.t; } else this.lastUp = this.t;
    try { localStorage.setItem('fuldagap86_q', String(lv)); } catch (e) { }
    resize(); console.info(`[quality] level ${lv} (${why})`);
  },
  lastUp: -1e9,
  // iv: real time between frames, work: time spent in our own update + draw (both ms)
  tick(iv, work, playing) {
    if (!playing || document.hidden || iv > 250) { this.warm = Math.max(this.warm, .5); return; }
    const dt = iv / 1000; this.t += dt;
    if (this.warm > 0) { this.warm -= dt; return; }   // ignore the first moments after loading or switching screens
    this.iv += (iv - this.iv) * .08; this.work += (work - this.work) * .08;
    this.jit += (Math.abs(iv - this.prev) - this.jit) * .08; this.prev = iv;
    // slow when frames are late AND either our own work is a real share of the frame, or frames are uneven.
    // Uneven matters on tablets: the graphics chip does the drawing after our code has returned, so an overloaded
    // GPU shows as frames stuttering between 16 and 33 ms with little work measured here. A phone or iPad in
    // low-power mode is different: a steady 30 fps with almost no work, where dropping quality would not help.
    // A very late frame counts on its own.
    /* aiming at 60: frames averaging under about 54 fps while our own work fills most of the 16.7 ms budget also count (frame-rate review, 1 Dec) */
    /* on a PC (no touchscreen) a steady 30 fps with little of our own work means the graphics chip is the bottleneck: that counts too.
       Tablets are left out, as a steady 30 there is usually low-power mode, where lowering quality would not help */
    const desk = !(typeof UI !== 'undefined' && UI.touch);
    const slow = (this.iv > 22 && (this.work > 10 || this.jit > 6)) || (this.iv > 18.5 && this.work > 12) || (desk && this.iv > 24) || this.iv > 40;
    this.bad = slow ? this.bad + dt : Math.max(0, this.bad - dt * 2);
    this.good = this.iv < 18 && this.work < 6 && this.jit < 4 ? this.good + dt : 0;
    if (this.bad > 2 && this.lv < this.MAX) this.set(this.lv + 1, `${this.iv.toFixed(0)} ms frames`);
    else if (this.good > 15 && this.lv > 0 && !this.noUp && this.t - this.lastDown > 30) this.set(this.lv - 1, 'headroom');
  }
};
// soft round light, drawn scaled instead of building a fresh gradient for every light every frame
const LIGHT_SPR = {};
function lightSpr(col = '0,0,0') {
  if (LIGHT_SPR[col]) return LIGHT_SPR[col];
  const c = mkCanvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (LIGHT_SPR[col] = c);
}

// ---------------------------------------------------------------------------
// GPU CANVAS LOSS. When the graphics driver resets, the machine wakes from sleep or video memory runs out,
// the browser can throw away the contents of every accelerated canvas. The terrain, the sprite sheets and the
// icons then come back blank: the map turns to streaks of whatever is still drawn each frame, the HUD icons
// vanish, and panels show black bars. Chrome says so with 'contextlost'/'contextrestored'; other browsers do
// not, so a painted sentinel canvas is also sampled every few seconds. Either way everything is rebuilt.
// ---------------------------------------------------------------------------
const CANVAS_GUARD = { s: null, probe: null, t: 3, n: 0, busy: false, pending: null, last: -1e9, hooked: false,
  soon(why) { this.pending = this.pending || why; this.t = 0; },
  init() {
    this.s = mkCanvas(320, 320); const x = this.s.getContext('2d'); x.fillStyle = '#2a8a5a'; x.fillRect(0, 0, 320, 320);   // big enough to be GPU-backed, like the sprite sheets
    try { this.probe = mkCanvas(1, 1).getContext('2d', { willReadFrequently: true }); this.probe2 = mkCanvas(16, 16).getContext('2d', { willReadFrequently: true }); } catch (e) { this.probe = null; }
    if (!this.hooked && typeof cvs !== 'undefined' && cvs.addEventListener) { this.hooked = true; cvs.addEventListener('contextrestored', () => this.soon('screen restored')); }
  },
  check(dt) {
    if (!this.s || !this.probe) return; this.t -= dt; if (this.t > 0) return; this.t = 3;
    if (this.pending) { if (performance.now() - this.last < 4000) { this.t = .5; return; } const w = this.pending; this.pending = null; this.rebuild(w); return; }
    let ok = true; try { const p = this.probe; p.clearRect(0, 0, 1, 1); p.drawImage(this.s, 160, 160, 1, 1, 0, 0, 1, 1); const d = p.getImageData(0, 0, 1, 1).data; ok = d[3] > 200 && d[1] > 100; this.err = 0; } catch (e) { /* a read that throws twice running counts as lost too, but at most one rebuild a minute so a browser that always refuses reads can't loop (ChatGPT review, build 123) */ this.err = (this.err || 0) + 1; ok = !(this.err >= 2 && performance.now() - this.last > 60000); if (!ok) this.err = 0; }
    if (!ok) this.rebuild('sentinel');
    else { /* a second sentinel: one of the real icons. Some drivers drop only part of the canvases */
      try { const ic = typeof ICONS !== 'undefined' && ICONS.pause; if (ic && ic.width && this.probe2) { const p = this.probe2, w = Math.min(ic.width, 16), h = Math.min(ic.height, 16); p.clearRect(0, 0, 16, 16); p.drawImage(ic, 0, 0, w, h, 0, 0, w, h); const d = p.getImageData(0, 0, w, h).data; let k = 0; for (let i = 3; i < d.length; i += 4) k += d[i] > 0; if (!k) this.rebuild('icons'); } this.err2 = 0; } catch (e) { /* a read that throws twice running counts as lost, like the main sentinel; logged, not ignored */ if ((this.err2 = (this.err2 || 0) + 1) >= 2) { console.warn('icon sentinel read failed twice: ' + e); this.err2 = 0; this.rebuild('icons unreadable'); } }
    }
  },
  rebuild(why) {
    const now = performance.now(); if (this.busy || now - this.last < 4000) return; this.busy = true; this.n++; this.last = now; this.why = why;
    try { console.warn('Canvas contents were lost (' + why + '); rebuilding the terrain, sprites and icons.');
      KEPT.air = KEPT.ships = null; buildBlobs(); buildLights(); buildSprites(); buildWeatherTex(); buildUI();
      const P = FX.P; FX.init(); if (P) FX.P = P;   // the scorch marks are gone; the live smoke and fire carry on
      /* the terrain is restored from the pixels kept when it was built: rebuilding it from scratch took seconds (the freeze James saw)
         and reset the map's trees and burn marks with it */
      if (typeof TERRAIN !== 'undefined' && TERRAIN.pm) TERRAIN.canvas = TERRAIN.pm.canvas(); else if (typeof TERRAIN !== 'undefined' && PATHS && PATHS.length) buildTerrain();
      FX.ground();   // the new, empty decal layer starts from the restored terrain
      if (typeof UI !== 'undefined') { UI.briefMap = null; CRT.pic = null; }
      /* the smaller caches that are built on first use: forget them so they are drawn again */
      if (typeof panel !== 'undefined') panel.pat = null;
      if (typeof THERM !== 'undefined') { THERM.lut = null; THERM.fc = null; THERM.nz = null; }
      if (typeof SILH !== 'undefined') for (const k in SILH) delete SILH[k];
      if (typeof FX !== 'undefined') FX.stC = null;
      HD.forget();
      for (const k in LIGHT_SPR) delete LIGHT_SPR[k];
      EAGLE.pix.clear(); for (const k in DOORS) DOORS[k].set = null; if (G) for (const a of G.air) FALLS.delete(a);
      if (typeof NIGHT_CV !== 'undefined') NIGHT_CV = null;
      if (typeof MM !== 'undefined') MM.img = null;
      if (typeof FOW !== 'undefined' && FOW.reset) FOW.reset();
    } catch (e) { console.error('rebuild', e); }
    this.busy = false; this.init();
  },
};
/* reduce flashing (accessibility, 7 Dec): caps the white-out of nuclear, SADM and Tu-95 flashes, lightning and screen shake */
let CALM = (() => { try { return localStorage.getItem('fuldagap86_calm') === '1'; } catch (e) { return false; } })();
