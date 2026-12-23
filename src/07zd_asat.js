// ---------------------------------------------------------------------------
// ASAT: a Soviet reconnaissance satellite guides their missile strikes and artillery onto your best positions.
// Now and then, outside your control, Space Command sends an F-15 up in a zoom climb to fire a Vought ASM-135
// anti-satellite missile at it. A hit leaves FROG, Scud and artillery fire scattered for the rest of the mission.
// ---------------------------------------------------------------------------
HINT_TXT.asat = ['Anti-satellite strike', 'A Soviet reconnaissance satellite is photographing your positions for their missile and artillery planners. Now and then Space Command sends an F-15 to fire an ASAT missile at it. If it hits, Soviet missile strikes and artillery are less accurate for the rest of the mission.'];
const ASAT = { chance: .7, first: [60, 120], retry: [70, 100], hit: .75, shot: .12, dud: .15, warn: 7 };
/* each launch can now go wrong three ways (James, 1 Dec): a Soviet long-range SAM gets the Eagle in its climb (12%),
   the old motor breaks up after launch (15%: cracked propellant), or the kill vehicle misses (25% of the rest). One roll decides
   the first two, so 73% fly true and about 55% of launches kill the satellite; with a second window about 79.5% when an attempt is made, 55.7% a mission */
// true once the Soviet satellite is gone: their long-range fire loses its aim
function sovBlind() { return !!(G && G.asat && G.asat.dead) && !sovRecon(); }   /* fresh Foxbat photographs make up for the lost satellite */
// where a blind strike actually lands: well off the aim point, in a random direction
function blindOffset(r0, r1) { const a = rand(0, TAU), r = rand(r0, r1); return [Math.cos(a) * r, Math.sin(a) * r * .8]; }
function updAsat(dt) {
  if (!G || G.tut || !feat('asat')) return;
  let S = G.asat;
  if (!S) S = G.asat = { st: Math.random() < ASAT.chance ? 'wait' : 'none', t: rand(ASAT.first[0], ASAT.first[1]), tries: 0, dead: false, told: false, jet: null, msl: null, flash: 0 };
  if (!S.told && G.wave >= 1) { S.told = true; RADIO.say('KEYHOLE', pick(['Soviet reconnaissance satellite is passing over the sector. They can see our positions.', 'Be advised, a Soviet recon satellite is overhead. Expect their missiles and guns to find us.']), { pri: 1, delay: 6 }); }
  S.flash = Math.max(0, S.flash - dt);
  const fight = G.spawning || G.enemies.some(e => e.alive);
  if (S.st === 'wait') {
    if (G.wave >= 2 && fight) S.t -= dt;
    if (S.t <= 0) { S.st = 'warn'; S.t = ASAT.warn; S.tries++; RADIO.say('KEYHOLE', 'Space Command has a firing window on the Soviet recon satellite. An ASAT Eagle is inbound.', { pri: 2 }); HINTS.add('asat', 2);
      if (S.tries === 1) RADIO.say('KEYHOLE', 'Be advised, a lot of those missiles were pulled out of storage. Some of them have cracks in the propellant.', { pri: 1, delay: 5 }); }
  } else if (S.st === 'warn') {
    S.t -= dt;
    if (S.t <= 0) {
      S.st = 'run'; const y = rand(WH * .3, WH * .75), r = Math.random();
      S.fate = r < ASAT.shot ? 'shot' : r < ASAT.shot + ASAT.dud ? 'dud' : Math.random() < ASAT.hit ? 'hit' : 'miss'; S.dudT = rand(.8, 1.6); S.sam = null;
      S.jet = { x: -160, y, z: 0, ang: 0, t: 0, fired: false, said: false };
      AU.jet(-100, WW * .5, 3);
    }
  } else if (S.st === 'run') {
    const J = S.jet; J.t += dt;
    J.x += 470 * dt * (J.t < 2.6 ? 1 : .7);
    // the zoom climb: pull up hard after crossing the edge of the sector and climb out of sight
    if (J.t > 1.6) J.z = Math.min(520, 92 * (J.t - 1.6) ** 2);
    if (!J.lit && J.t > 1.3) { J.lit = true; AU.jet(J.x, J.x + 500, 2.6); }
    if (J.lit && J.z < 420 && Math.random() < dt * 20) FX.light(J.x - 30, J.y - J.z * .22, 90, .1, 'hot', .6);
    if (!J.said && J.t > 1.8) { J.said = true; RADIO.say('CELESTIAL 1', pick(['Celestial One, in the zoom climb. Sixty-five degrees nose up, passing thirty thousand.', 'Celestial One, pulling up. Burners on, climbing through thirty thousand.']), { col: '#9ad0ff', pri: 2 }); }
    if (S.fate === 'shot' && !S.sam && J.t > 1.9) {   /* an SA-5 Gammon from deep in East Germany comes up after the Eagle */
      S.sam = { x: WW + 60, y: clamp(J.y + rand(-220, 220), 40, WH - 40), t: 0, trail: [] }; S.sam.x0 = S.sam.x; S.sam.y0 = S.sam.y;
      RADIO.say('CELESTIAL 1', 'SAM launch! SAM launch! Defending!', { col: '#9ad0ff', pri: 3, must: 'cut' });
    }
    if (S.sam) {
      const Q = S.sam; Q.t += dt; const k = Math.min(1, Q.t / 1.3), tx = J.x, ty = J.y - J.z * .22;
      if (!J.dead) { Q.x = Q.x0 + (tx - Q.x0) * k; Q.y = Q.y0 + (ty - Q.y0) * k; if (Math.random() < dt * 50) Q.trail.push({ x: Q.x, y: Q.y, a: 1 }); }
      for (const p of Q.trail) p.a -= dt * .5; Q.trail = Q.trail.filter(p => p.a > 0);
      if (k >= 1 && !J.dead) {
        J.dead = true; J.deadT = G.t; FX.explode(tx, ty, 1.5, { air: true }); AU.explosion(tx, 1.3); G.shake = Math.min(14, G.shake + 3);
        floater(tx, ty - 20, 'ASAT EAGLE SHOT DOWN', '#ff6a4a', 2.4, 18); S.again = S.tries < 2;
        RADIO.say('KEYHOLE', pick(['Celestial One is down! The Soviets got him with a long-range SAM.', 'We have lost Celestial One. A Gammon got him in the climb.']) + (S.again ? ' Space Command will try again.' : ' That was the last launch window today.'), { col: '#ff6a4a', pri: 2, delay: 1 });
      }
    }
    if (J.dead) {   /* nothing more from this attempt: wait for the smoke to clear */
      if (G.t - J.deadT > 4) { S.jet = null; S.msl = null; S.sam = null; if (S.again) { S.st = 'wait'; S.t = rand(ASAT.retry[0], ASAT.retry[1]); } else S.st = 'done'; }
      return;
    }
    if (!J.fired && J.t > 3.4) {
      J.fired = true; S.msl = { x: J.x + 10, y: J.y, z: J.z * .22, h: J.z * .22, t: 0, trail: [] };
      AU.missile(J.x, 'aam'); RADIO.say('CELESTIAL 1', 'Missile away! Missile away!', { col: '#9ad0ff', pri: 2, delay: .4 });
    }
    const M = S.msl;
    if (M) {
      // seen from above, the missile climbs away from the camera: it rises a little on screen, shrinks and fades
      M.t += dt; M.h = M.z + 150 * (1 - Math.exp(-M.t / 1.6));
      if (!M.done && Math.random() < dt * 40) M.trail.push({ x: M.x + rand(-2, 2), y: M.y, z: M.h, a: 1, s: Math.max(.6, 2.6 - M.t * .3) });
      for (const p of M.trail) p.a -= dt * .35;
      M.trail = M.trail.filter(p => p.a > 0);
      if (S.fate === 'dud' && M.t > S.dudT && !M.done) {   /* the old motor breaks up: a fireball low in the sky and a falling smoke trail */
        M.done = true; FX.explode(M.x, M.y - M.h, 1.1, { air: true }); AU.explosion(M.x, .9); S.again = S.tries < 2;
        RADIO.say('CELESTIAL 1', 'Motor failure! The missile has blown up!', { col: '#9ad0ff', pri: 2 });
        RADIO.say('KEYHOLE', 'Missile lost. Cracked propellant, just as we feared.' + (S.again ? ' Space Command will try again.' : ' That was the last launch window today.'), { col: '#ff6a4a', pri: 2, delay: 2.5 });
      }
      if (M.t > 7.5 && !M.done) {
        M.done = true;
        if (S.fate === 'hit') {
          S.dead = true; S.flash = 1.6; S.fx = M.x; S.fy = Math.max(40, M.y - M.h - 30); AU.distant(); floater(M.x, Math.max(80, M.y - M.h + 20), 'SOVIET SATELLITE DESTROYED', '#a8e070', 2.4, 20);
          RADIO.say('KEYHOLE', pick(['Direct hit! The Soviet recon satellite is destroyed. Their missiles and guns are aiming blind now.', 'Kill confirmed. The Soviet satellite is gone. They have lost their eye over the sector.']), { col: '#ff6a4a', pri: 2 });
          RADIO.say('cmd', 'All stations, Blackhorse Six. They have lost their eye in the sky. Their missiles will be wild from now on.', { pri: 1, delay: 3 });
        } else {
          const again = S.tries < 2;
          RADIO.say('KEYHOLE', again ? 'Miss. The kill vehicle went wide and the satellite is still up. Space Command will try again.' : 'Miss. The satellite is still up, and that was the last launch window today.', { col: '#ff6a4a', pri: 2 });
          S.again = again;
        }
      }
    }
    if (J.x > WW + 200 && M && M.done && !M.trail.length) { S.jet = null; S.msl = null; if (S.dead) S.st = 'done'; else if (S.again) { S.st = 'wait'; S.t = rand(ASAT.retry[0], ASAT.retry[1]); } else S.st = 'done'; }
  }
}
function drawAsat(c) {
  const S = G && G.asat; if (!S) return;
  const J = S.jet, M = S.msl;
  if (M) {   // the climbing missile: a white-hot point and a long smoke column straight up out of the picture
    if (c === HD.c) for (const p of M.trail) trailPuff(c, p.x / 2, (p.y - p.z) / 2, (p.s + (1 - p.a) * 2.5) / 2, p.a * .5, '232,232,224');
    else for (const p of M.trail) { c.fillStyle = `rgba(232,232,224,${(p.a * .55).toFixed(3)})`; const sz = p.s + (1 - p.a) * 2.5; c.fillRect(Math.round(p.x / 2 - sz / 2), Math.round((p.y - p.z) / 2), Math.ceil(sz), 2); }
    if (!M.done && c === HD.c) { c.globalAlpha = clamp(1.3 - M.t / 7.5, .35, 1); glowPoint(c, M.x / 2, (M.y - M.h) / 2, M.t < 3 ? 2.6 : 1.6, 1, '255,190,90'); c.globalAlpha = 1; }
    else if (!M.done) { const mx = Math.round(M.x / 2), my = Math.round((M.y - M.h) / 2), w = M.t < 3 ? 2 : 1; c.globalAlpha = clamp(1.3 - M.t / 7.5, .35, 1); c.fillStyle = '#fff6c0'; c.fillRect(mx - 1, my - 1, w, w + 1); c.fillStyle = 'rgba(255,190,90,.6)'; c.fillRect(mx - 1, my + w, w, 2); c.globalAlpha = 1; }
  }
  if (S.sam && c === HD.c) { const Q = S.sam; for (const p of Q.trail) trailPuff(c, p.x / 2, p.y / 2 + .5, .7 + (1 - p.a) * .5, p.a * .5); if (!(J && J.dead)) glowPoint(c, Q.x / 2, Q.y / 2, 2.2, .95, '255,220,140'); }
  else if (S.sam) { const Q = S.sam; for (const p of Q.trail) { c.fillStyle = `rgba(236,232,220,${(p.a * .6).toFixed(3)})`; c.fillRect(Math.round(p.x / 2) - 1, Math.round(p.y / 2), 2, 2); } if (!(J && J.dead)) { c.fillStyle = '#fff4c0'; c.fillRect(Math.round(Q.x / 2) - 1, Math.round(Q.y / 2) - 1, 2, 2); } }
  if (J && !J.dead && J.x > -120 && J.x < WW + 120) {
    // the zoom climb seen from above: the jet pulls up toward the camera, so it grows, its planform foreshortens
    // as the nose comes round to point at us, the burners shrink to two blazing rings, and it sweeps past and out of frame
    const k = clamp((J.t - 1.6) / 2.4, 0, 1), pitch = k * 1.2, head = J.ang ?? 0;
    const s = 1 + 2.6 * k ** 1.7 + (k > .82 ? (k - .82) * 14 : 0), fore = Math.max(.42, Math.cos(pitch));
    const px = J.x / 2 + (k > .82 ? (k - .82) * 60 : 0), py = (J.y - J.z * .22) / 2;
    const al = k < .82 ? 1 : clamp(1 - (k - .82) / .18, 0, 1);
    if (J.z < 300) { c.save(); c.globalAlpha = clamp(1 - J.z / 300, 0, 1) * .9; drawRotSh(c, SPR.f15, J.x / 2 + J.z * .18, J.y / 2 + J.z * .26, head); c.restore(); }   // the shadow stays on the ground and falls away
    c.save(); c.globalAlpha = al; c.translate(px, py); c.rotate(head); c.scale(s * fore, s);
    if (J.t > 1.3) {   // twin afterburners: white-hot cores, pixel-block plumes that shorten as they point away from us, a glow that grows
      const L = (34 + Math.sin(G.t * 47) * 4 + Math.random() * 5) * Math.max(.25, fore), burn = clamp((J.t - 1.3) * 3, 0, 1);
      c.globalCompositeOperation = 'lighter';
      const gr = 18 + 10 * k, gl = c.createRadialGradient(-20, 0, 0, -20, 0, gr); gl.addColorStop(0, `rgba(255,200,110,${(.65 + .3 * k) * burn})`); gl.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = gl; c.fillRect(-20 - gr, -gr, gr * 2, gr * 2); c.globalCompositeOperation = 'source-over';
      const COL = ['#ffffff', '#fff4c0', '#ffe070', '#ffc040', '#ff9a30', '#ff7a28', '#e85a20', '#c04018'];
      for (const sd of [-2.4, 2.4]) {
        const n = Math.max(2, Math.round(L * burn / 2));
        for (let q = 0; q < n; q++) {
          const f = q / Math.max(1, n - 1), d = q * 2, w = Math.max(1, Math.round(4.2 * (1 - f * .75) + (q % 3 === 1 ? .8 : 0)));
          c.fillStyle = COL[Math.min(COL.length - 1, Math.floor(f * COL.length))]; c.globalAlpha = al * (1 - f * .55);
          c.fillRect(Math.round(-20 - d - w / 2), Math.round(sd - w / 2), w, w);
        }
        c.globalAlpha = al; c.fillStyle = '#ffffff'; c.fillRect(-21, Math.round(sd - 1), 2, 2);   // nozzle rings
      }
    }
    if (k > .15 && J.t > 1.3) {   /* vapour off the wingtips as it hauls into the climb, and a brief cloud over the wings at peak g */
      for (const sd of [-1, 1]) for (let q = 0; q < 6; q++) { c.globalAlpha = al * (.5 - q * .08) * clamp((k - .15) * 4, 0, 1); c.fillStyle = '#f4f6f8'; c.fillRect(Math.round(-7 - q * 5 - Math.random() * 2), Math.round(sd * 15 - .5), 5, 1); }
      if (k > .3 && k < .75) { const v = Math.sin((k - .3) / .45 * Math.PI); c.globalAlpha = al * .28 * v; c.fillStyle = '#ffffff'; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(-2, sd * 7, 9, 5, sd * .5, 0, TAU); c.fill(); } }
      c.globalAlpha = al;
    }
    if (s * fore > 1.5 && SPR.f15hi) { const hi = SPR.f15hi; c.save(); c.scale(.25, .25); c.drawImage(hi, -hi.width / 2, -hi.height / 2); c.restore(); }   /* close up: the detailed Eagle */
    else drawRot(c, SPR.f15, 0, 0, 0);
    c.restore();
    if (k > .82 && !J.passed) { J.passed = true; G.shake = Math.min(10, (G.shake || 0) + 4); }   // it goes over the top of us
  }
  if (S.flash > 0) {   // the kill, high above the battlefield: a small bright star and a ring of debris glints
    const k = S.flash / 1.6, fx = Math.round(S.fx / 2), fy = Math.round(S.fy / 2);
    c.save(); c.globalAlpha = k;
    const gr = c.createRadialGradient(fx, fy, 0, fx, fy, 16); gr.addColorStop(0, 'rgba(255,255,240,.9)'); gr.addColorStop(.4, 'rgba(255,220,150,.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = gr; c.fillRect(fx - 16, fy - 16, 32, 32);
    c.fillStyle = '#ffffff'; c.fillRect(fx - 1, fy - 7, 2, 15); c.fillRect(fx - 7, fy - 1, 15, 2); c.fillRect(fx - 2, fy - 2, 4, 4);
    c.fillStyle = 'rgba(255,240,200,.85)'; for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + .2, r = (1 - k) * 26 + 5; c.fillRect(Math.round(fx + Math.cos(an) * r), Math.round(fy + Math.sin(an) * r * .7), 1, 1); }
    c.restore();
  }
}
// HUD: whether the Soviet satellite is still watching
// a row for the status terminal (top left): the Soviet satellite
function crtRowSat() {
  const S = G && G.asat; if (!S || !feat('asat')) return null; const inb = S.st === 'run' || S.st === 'warn';
  return { id: 'sovsat', label: 'SOVIET SAT', text: S.dead ? 'DESTROYED' : inb ? 'ASAT UP' : 'WATCHING', ok: S.dead, warn: !S.dead && !inb, flash: inb,
    info: { title: 'Soviet reconnaissance satellite', sub: S.dead ? 'Destroyed by an ASAT missile' : 'Photographing your positions', lines: S.dead ? ['FROG and Scud strikes now land well off target', 'Soviet artillery barrages spread wider and pick targets at random'] : ['Its photographs guide FROG, Scud and artillery onto your strongest positions', 'Now and then an F-15 fires an ASAT missile at it: you do not control it'] } };
}
