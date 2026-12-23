// ---------------------------------------------------------------------------
// RECORDED SOUNDS IV (22 Dec, James's picks from the evening search): shells landing close and the biggest blasts,
// the RAF Chinook for the CH-47 drop, an old Zetor for the civilian tractors, a village cockerel at dawn and three
// freight trains for the Soviet troop trains. All CC0 or CC BY (SFX_CREDITS, THIRD_PARTY_LICENSES.txt, the credits
// screen); each falls back to its synthesised sound when its clip is missing.
// ---------------------------------------------------------------------------
(() => {
  const base = { explosion: AU.explosion, extraTick: AU.extraTick };
  // level of each recording, matched to the synthesised sound it replaces (test/sfx.py checks they all play)
  const LV = { boom: .8, boomH: 1.8, chin: 2.5, tractor: 2.5, train: 2.5 };
  // play the synthesised version quieter underneath (k), keeping its own throttle; true when it played
  const under = (self, name, k, a) => { const o = self._trim, before = JSON.stringify(self.last); self._trim = o * k; try { base[name].apply(self, a); } finally { self._trim = o; } return JSON.stringify(self.last) !== before; };
  const take = k => { const H = SFX_DATA[k].hits, i = randi(0, H.length - 1); return [H[i], (i + 1 < H.length ? H[i + 1] : SFX.buf[k].duration) - H[i]]; };
  Object.assign(AU, {
    // shells and bombs: a recorded blast over the synthesised one; the biggest (3 and up) get the huge ones
    explosion(x, p = 1, y, kind = 'shell') {
      if (kind !== 'shell' || !SFX.has('boom')) return base.explosion.call(this, x, p, y, kind);
      if (!under(this, 'explosion', .45, [x, p, y, kind])) return;
      const k = p >= 2.5 && SFX.has('boomH') ? 'boomH' : 'boom', [off, len] = take(k), big = clamp(p, .4, 3.5);
      SFX.play(k, this.out(x, .45, LV[k] * Math.sqrt(big / (k === 'boomH' ? 3 : 1)) * this._trim, y),
        { off, len, delay: this.sdelay(x, y), fadeIn: .004, fadeOut: .7, rate: rand(.9, 1.06) * (k === 'boom' && big < .8 ? 1.08 : 1) });
    },
    extraTick(dt, live, t) {
      base.extraTick.call(this, dt, live, t);
      if (!this.ctx) return;
      // the CH-47: its own rotor bed in place of the Huey's
      if (SFX.has('chin')) {
        const B = this.bed('chin', (c, g) => { SFX.loop('chin', g, LV.chin); });
        let w = 0, px = 0;
        if (live) for (const a of G.air) if (a.k === 'chinook' && a.x !== undefined && a.st !== 'away') { const n = this.listen(a.x, a.y).near ** 2; if (n > w) { w = n; px = sX(a.x) / LW * 2 - 1; } }
        this.bedSet(B, Math.min(.5, w * .45), px, t, .3);
      }
      // civilian tractors on the roads: the nearest one driving
      if (SFX.has('tractor')) {
        const B = this.bed('tractor', (c, g) => { SFX.loop('tractor', g, LV.tractor); });
        let w = 0, px = 0;
        if (live && typeof CIV !== 'undefined' && CIV.L) for (const c of CIV.L) if (c.k === 'tractor' && c.st === 'drive' && c.x !== undefined) { const n = this.listen(c.x, c.y).near ** 2; if (n > w) { w = n; px = sX(c.x) / LW * 2 - 1; } }
        this.bedSet(B, Math.min(.12, w * .12), px, t, .6);
      }
      // the Soviet troop train: one of three freight trains, louder as the locomotive comes on screen
      if (SFX.has('train1')) {
        const T = live && typeof AMB !== 'undefined' ? AMB.train : null;
        if (T && !T.snd) T.snd = 'train' + randi(1, 3);
        for (const k of ['train1', 'train2', 'train3']) {
          if (!SFX.has(k) || (!T && !(this.beds && this.beds[k]))) continue;
          const B = this.bed(k, (c, g) => { SFX.loop(k, g, LV.train * (k === 'train3' ? 1.9 : 1)); });
          let v = 0, px = 0;
          if (T && T.snd === k) { const mid = T.x + T.load.length * 23, sx = mid / 2 / PW; v = .09 * clamp(1.6 - Math.abs(sx - .5) * 2, 0, 1); px = clamp(sx * 2 - 1, -1, 1); }
          this.bedSet(B, v, px, t, 1.2);
        }
      }
    },
  });
})();
