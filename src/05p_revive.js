// ---------------------------------------------------------------------------
// SOUND THAT COMES BACK (James, 28 Dec: "Lost sound on iPad after removing AirPods and then coming back to the game. Had
// to restart"). When the headphones change or the app is left, Safari can hand back an audio context that is broken for
// good: it will not resume, or it says 'running' with its clock stopped, or its clock runs and nothing is heard (WebKit
// bugs 263627, 276016, 283419, 291892). The last of these cannot be seen from here, so on an iPad or iPhone the first tap
// after coming back builds the sound afresh, which is what restarting the game did. The game is paused then, so nothing
// is cut short. On any device a context found stuck is rebuilt at the next tap, and so is the sound when it is switched on.
// ---------------------------------------------------------------------------
{
  const KEEP = new Set(['on', 'vol', 'spk', 'LITE', 'VOL', 'TRIM', 'reaped', 'stale', 'clk', 'APPLE']);   // the player's settings outlive a rebuild
  let first = null, tries = 0;
  const data = k => { const d = Object.getOwnPropertyDescriptor(AU, k); return !d.get && typeof d.value !== 'function' && !KEEP.has(k); };
  Object.assign(AU, {
    APPLE: AU.LITE && !/Android/.test(navigator.userAgent), stale: false, STUCK: 1500,
    init: (init => function () { if (!first) { first = {}; for (const k of Object.keys(this)) if (data(k)) first[k] = this[k]; } init.call(this); })(AU.init),   // first: as it stands before any sound is made
    clk: { t: -1, at: 0 },   // the context's clock when it last moved, and when that was
    watch() { const c = this.ctx, k = this.clk; if (!c || document.hidden) return; if (c.currentTime !== k.t) { k.t = c.currentTime; k.at = performance.now(); tries = 0; } },
    stuck() { this.watch(); return !!this.ctx && tries < 3 && performance.now() - this.clk.at > this.STUCK; },
    /* a tap or a key: the only moments Safari lets sound start */
    tap() { if (this.ctx && !document.hidden && (this.stale || this.stuck())) this.rebuild(); else this.init(); },
    away() { if (this.ctx && this.APPLE) this.stale = true; },
    back() { this.clk.at = performance.now(); if (this.ctx) this.unlock(); },
    /* a new context, with everything that was wired to the old one forgotten. The decoded recordings are kept: they play in any context */
    rebuild() {
      const old = this.ctx; this.stale = false; tries++; if (!old) { this.init(); return; }
      const tunes = [MUSIC, SYNTHW, BATTLE, MIDWINTER].filter(m => m.playing).map(m => [m, m.step]);
      try { VOX.stop(); } catch (e) { }
      if (typeof VOX !== 'undefined') { VOX.until = VOX.hold = 0; if (VOX.dec === old) VOX.dec = null; }
      if (this.chan) clearInterval(this.chan.pops);
      for (const [m] of tunes) try { m.stop(); } catch (e) { m.playing = false; }
      old.onstatechange = null;
      const close = () => { if (SFX.state === 1) { setTimeout(close, 1000); return; } try { const p = old.close(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }; close();   // not while the recordings are still being decoded in it
      for (const k of Object.keys(this)) if (data(k)) { if (!(k in first)) delete this[k]; else { const v = first[k]; this[k] = Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : v; } }
      XMAS.bell = 0;
      this.init(); this.clk = { t: -1, at: performance.now() };
      if (this.ctx && this.on) for (const [m, step] of tunes) { m.start(); if (m !== MIDWINTER) m.step = step - step % (m === MUSIC ? 13 : 16); }   // the battle music goes on from the same bar; the carol starts again
    },
    setOn: (set => function (v) { const was = this.on; if (v && !was) { this.on = true; this.rebuild(); } set.call(this, v); })(AU.setOn),
  });
  setInterval(() => AU.watch(), 500);
}
