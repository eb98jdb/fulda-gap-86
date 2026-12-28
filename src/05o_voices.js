// ---------------------------------------------------------------------------
// NO MORE SOUND THAN AN iPAD CAN MIX (James, 28 Dec, iPad Pro with AirPods: the sound stuttered, "like the too many
// sounds thing"). The limit on sounds at once counted about one part in four of what was playing: up to 103 parts
// against a limit of 16. Four causes, each fixed here (and in the reaper, 05_audio.js):
// - the continuous beds (engines, rotors, surf, snow, hovercraft, frogs ...) ran all the time, silent or not: a bed that
//   has faded out is now unplugged, and plugged in again when it is wanted;
// - big blasts, radio voices and the crackle of debris went round the limit: on a touch device there is now a second
//   limit on every part playing or booked, whoever started it. The echoes of a sound are asked for last, so they go first;
// - the filters of a finished sound stayed wired in for 1.5 s;
// - nothing noticed when the sound fell behind: the sound clock is now checked against the real one, and if it loses
//   time the limits come down for a minute.
// ---------------------------------------------------------------------------
{
  const PARTS = [34, 24, 16], MUST = [46, 34, 24];   // most parts at once by strain: ordinary sounds, and those marked as important (not kept on AU: a rebuild, 05p, empties its lists)
  const QUIET = 5, base = { ok: AU.ok, room: AU.room, setLoop: AU.setLoop, bed: AU.bed, bedSet: AU.bedSet, play: SFX.play };
  Object.assign(AU, {
    parts: 0,       // sounds started and not finished, music and beds left out
    strain: 0,      // 0 keeping up, 1 and 2: the sound clock has been losing time
    lost: 0,        // how much it has lost since the page opened, in ms (shown on the frame meter)
    full(pri) { return this.LITE && this.parts >= (pri ? MUST : PARTS)[this.strain]; },
    ok(key, gap) { return !this.full(true) && base.ok.call(this, key, gap); },   // every sound asks here first
    room(pri, x) { return !this.full(pri) && base.room.call(this, pri, x); },
    // ----- beds: unplugged when silent -----
    /* true: leave the bed alone, it is unplugged and stays so */
    asleep(B, v, t) {
      if (v > .0004) {
        B.heard = t;
        if (B.off) { B.off = false; B.g.gain.cancelScheduledValues(0); B.g.gain.setValueAtTime(0, t); B.p.connect(B.to || this.gFx); }
        return false;
      }
      if (B.off) return true;
      if (B.heard === undefined) B.heard = t;
      if (t - B.heard < QUIET + (B.tc || 0) * 5) return false;   // let it fade right out first
      B.p.disconnect(); return B.off = true;
    },
    setLoop(L, gain, pan, t) { if (!this.asleep(L, gain, t)) base.setLoop.call(this, L, gain, pan, t); },
    bedSet(B, v, pan, t, tc = .5) { if (!B) return; B.tc = tc; if (!this.asleep(B, v, t)) base.bedSet.call(this, B, v, pan, t, tc); },
    bed(name, make) { const had = this.beds && this.beds[name], B = base.bed.call(this, name, make); if (B && !had) { B.p.disconnect(); B.off = true; } return B; },
    // ----- is the sound keeping up? -----
    pace: null,
    keepUp(now = performance.now(), hidden = document.hidden) {
      const c = this.ctx, P = this.pace, t = c ? c.currentTime : 0;
      if (!c || c.state !== 'running' || hidden || !P || P.c !== c || now - P.now > 1500 || t === 0) { this.pace = c ? { c, now, t, now0: now, t0: t, bad: P && P.c === c ? P.bad : now } : null; return; }
      P.now = now; P.t = t;
      if (now - P.now0 < 4000) return;
      const late = now - P.now0 - (t - P.t0) * 1000; P.now0 = now; P.t0 = t;
      if (late > 120) { this.lost += Math.round(late); this.ease(this.strain + 1); P.bad = now; }
      else if (this.strain && now - P.bad > 60000) { this.ease(this.strain - 1); P.bad = now; }
    },
    /* at 2 the echo goes as well: it costs as much as a dozen guns */
    ease(v) {
      this.strain = clamp(v, 0, 2); const dry = this.strain === 2, R = this.rev, g = this.revG; if (!g || !!g.dry === dry) return;
      g.dry = dry; g.gain.setTargetAtTime(dry ? 0 : .55, this.ctx.currentTime, .1);
      if (!dry) R.connect(g); else setTimeout(() => { if (g.dry) R.disconnect(); }, 1000);
    },
  });
  // a recording is a part like any other
  SFX.play = function (...a) { return AU.full(true) ? null : base.play.apply(this, a); };
  // the music is not counted: it is steady, and must not crowd out the guns
  for (const m of [MUSIC, SYNTHW, BATTLE, MIDWINTER]) if (Object.prototype.hasOwnProperty.call(m, 'play')) { const f = m.play; m.play = function (...a) { AU.score = true; try { return f.apply(this, a); } finally { AU.score = false; } }; }
  setInterval(() => AU.keepUp(), 500);
}
