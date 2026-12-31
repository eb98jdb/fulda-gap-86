// ---------------------------------------------------------------------------
// SOUNDS OF THE SUBMARINES (30 Dec, 07zzm_subs.js): the destroyer's sonar, ballast tanks blowing, the diving alarm, P-6 and ASROC
// launches and charges going off under water. Recordings (SFX) are used where there are any; a missing clip leaves what is made here.
// ---------------------------------------------------------------------------
(() => {
  const LV = { ping: .32, ballast: .5, depthC: .9, torpL: .5 };
  const rec = (self, k, x, o = {}) => { if (!SFX.has(k)) return false; return !!SFX[SFX_DATA[k].hits ? 'shot' : 'play'](k, self.out(x, .4, LV[k] * self._trim), Object.assign({ rate: rand(.97, 1.03) }, o)); };   // a clip with no list of hits (the ballast tanks) plays whole
  Object.assign(AU, {
    /* a long clear note that hangs in the water, and its echo */
    sonar(x) { if (!this.ok('sonar', 2)) return; if (rec(this, 'ping', x, { rate: 1.95 })   /* 2.6 kHz, the lower of the real set's notes */) return; this.tone({ x, f: 1480, f2: 1460, dec: 1.1, a: .01, gain: .12, rev: 1 }); this.tone({ x, f: 1450, f2: 1440, dec: .9, delay: 1.5, gain: .035, rev: 1 }); },
    /* high-pressure air into the tanks, or the vents opening and the sea coming in */
    subBlow(x, down) { if (!this.ok('blow', 2)) return; if (rec(this, 'ballast', x, { rate: down ? .82 : 1 })) return; this.noiseHit({ x, type: 'bandpass', f: down ? 700 : 1500, f2: down ? 300 : 900, q: .5, a: .3, dec: 3.2, gain: .5, rev: .5 }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 400, a: .5, dec: 3.4, gain: .5, rev: .5 }); },
    /* the Soviet howler for a crash dive: three long blasts, no American klaxon */
    subAlarm(x) { if (!this.ok('subAl', 3)) return; for (let i = 0; i < 3; i++) this.tone({ x, wave: 'sawtooth', f: 330, f2: 420, a: .04, dec: .42, delay: i * .55, lp: 1500, gain: .12, rev: .7 }); },
    /* two solid boosters and a turbojet at full thrust */
    p6(x) { if (!this.ok('p6', .3)) return; if (SFX.has('moskitL')) SFX.shot('moskitL', this.out(x, .4, .45 * this._trim), { rate: .84 }); this.noiseHit({ x, f: 1900, hp: 700, dec: .1, drive: this.hard, gain: .5, rev: .5, pri: true }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 700, f2: 150, dec: 2.2, a: .05, drive: this.dirt, gain: .8, rev: .7 }); this.noiseHit({ x, type: 'bandpass', f: 2600, f2: 1500, q: 2, a: .4, dec: 2.2, gain: .1, rev: .6 }); },
    asroc(x) { if (!this.ok('asroc', .3)) return; this.noiseHit({ x, f: 3000, hp: 1100, dec: .07, drive: this.hard, gain: .4, rev: .5, pri: true }); this.noiseHit({ x, type: 'bandpass', f: 1700, f2: 500, q: .7, a: .03, dec: 1.5, drive: this.dirt, gain: .55, rev: .7 }); },
    /* a slug of compressed air, then the propellers winding up */
    torpGo(x) { if (!this.ok('torpGo', .3)) return; if (rec(this, 'torpL', x)) return; this.noiseHit({ x, type: 'bandpass', f: 520, f2: 180, q: .6, a: .04, dec: 1.1, gain: .8, rev: .6 }); this.tone({ x, wave: 'sawtooth', f: 70, f2: 190, a: .5, dec: 1.8, lp: 600, gain: .12, rev: .5 }); },
    splash(x) { if (!this.ok('splash', .2)) return; this.noiseHit({ x, type: 'bandpass', f: 1300, f2: 500, q: .6, a: .02, dec: .6, gain: .3, rev: .4 }); },
    /* a thump through the hull first, then the water coming down again */
    depthBoom(x) { if (!this.ok('dboom', .25)) return; if (rec(this, 'depthC', x)) return; this.tone({ x, f: 62, f2: 24, dec: 1.1, gain: 1.3, drive: this.dirt }); this.noiseHit({ x, buf: this.brown, type: 'lowpass', f: 420, f2: 60, dec: 1.6, drive: this.dirt, gain: 1.6, rev: .8, pri: true }); this.noiseHit({ x, delay: .5, type: 'bandpass', f: 1500, f2: 700, q: .4, a: .5, dec: 2, gain: .25, rev: .6 }); },
  });
})();
