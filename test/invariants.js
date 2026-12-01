// Game rules that must always hold, checked every few frames while a test plays. Installed with __TD.ev(<this file>).
// Each broken rule is recorded once per kind (with a count and the first example) in window.__INV.
(() => {
  if (window.__INVON) { window.__INV = {}; return 'reset'; }
  window.__INVON = true; window.__INV = {};
  const V = (k, ex) => { const r = window.__INV[k] || (window.__INV[k] = { n: 0, first: null, lv: LV + 1 }); r.n++; if (!r.first) r.first = Object.assign({ t: +G.t.toFixed(1), wave: G.wave, lv: LV + 1 }, ex); };
  const fin = v => typeof v === 'number' && isFinite(v);
  const RX = 42, RY = 34;
  const seen = new WeakMap();   // object -> { t0, x, y, tStill }
  let frame = 0;
  const inner = update;
  update = function (dt) {
    inner(dt);
    if (!G || SCREEN !== 'play') return;
    if (++frame % 6) return;
    const t = G.t;
    // ----- numbers that must stay sane -----
    if (!fin(G.supply) || G.supply < -0.5) V('supply negative or broken', { supply: G.supply });
    if (!fin(G.lives)) V('lives broken', { lives: G.lives });
    for (const k in G.abil) { const c = G.abil[k]; if (!fin(c) || c > 600) V('call-in cooldown broken: ' + k, { cd: c }); }
    // ----- enemies -----
    for (const e of G.enemies) {
      if (!e.alive) continue;
      for (const k of ['x', 'y', 'd', 'hp', 'max', 'spd', 'ang']) if (e[k] !== undefined && !fin(e[k])) V('enemy number broken: ' + e.type + '.' + k, { v: String(e[k]) });
      if (e.hp <= 0 && !e.para) { const s = seen.get(e) || {}; s.dead = (s.dead || 0) + 1; seen.set(e, s); if (s.dead > 3) V('enemy alive with no hit points: ' + e.type, { hp: e.hp }); }
      if (e.hp > e.max * 1.6 + 1) V('enemy hit points above maximum: ' + e.type, { hp: Math.round(e.hp), max: Math.round(e.max) });
      if (e.P && (e.d < -1 || e.d > e.P.len + 60)) V('enemy off the end of its road: ' + e.type, { d: Math.round(e.d), len: Math.round(e.P.len) });
      if (e.x < -400 || e.x > WW + 400 || e.y < -400 || e.y > WH + 400) V('enemy far off the map: ' + e.type, { x: Math.round(e.x), y: Math.round(e.y) });
      // nothing drives or walks through a dug-in position (Spetsnaz go up to them on purpose; aircraft and parachutes are above)
      if (!e.air && !e.para && !e.aist && e.type !== 'spz' && e.type !== 'hind' && e.type !== 'hip' && e.type !== 'mi26') {
        for (const tw of G.towers) { if (tw.lifted) continue; const k = Math.hypot((e.x - tw.x) / RX, (e.y - tw.y) / RY); if (k < .85) { V('enemy inside a position: ' + e.type + (e.flank ? ' (cross-country)' : e.join ? ' (joining road)' : e.foot ? ' (on foot)' : ''), { k: +k.toFixed(2), tower: tw.type, x: Math.round(e.x), y: Math.round(e.y) }); break; } }
      }
      // stuck: has not moved for a long time while nothing is holding it
      const s = seen.get(e) || { t0: t, x: e.x, y: e.y, ts: t }; if (Math.hypot(e.x - s.x, e.y - s.y) > 3) { s.x = e.x; s.y = e.y; s.ts = t; }
      seen.set(e, s);
      if (t - s.ts > 60 && !e.para && e.type !== 'grad' && e.type !== 'sa8' && e.type !== 'sa13' && e.type !== 'r145' && e.type !== 'bossSpot' && e.type !== 'at5') V('enemy stuck for a minute: ' + e.type, { x: Math.round(e.x), y: Math.round(e.y), d: Math.round(e.d), stopped: !!e.stopped, blk: e.blocker ? (e.blocker.type || (e.blocker.soldiers ? 'squad' : e.blocker.tower ? 'soldier' : 'obj')) : null, why: Object.keys(e).filter(k => /wire|snag|teeth|block|fight|hold|wait|task|plant|stuck/.test(k)).map(k => k + '=' + (typeof e[k] === 'object' ? (e[k] ? 'obj' : 'null') : e[k])).join(' ') });
    }
    // ----- your side -----
    for (const tw of G.towers) {
      if (!fin(tw.thp) || tw.thp < -1 || tw.thp > tw.tmax + 1) V('position hit points broken: ' + tw.type, { thp: tw.thp, tmax: tw.tmax });
      if (tw.level < 1 || tw.level > 5) V('position level out of range: ' + tw.type, { level: tw.level });
    }
    for (const q of G.squads) for (const so of q.soldiers) if (so.alive && (!fin(so.x) || !fin(so.y) || !fin(so.hp))) V('soldier number broken', { x: so.x, hp: so.hp });
    for (const j of G.jeeps || []) if (j.alive && (!fin(j.x) || !fin(j.y))) V('jeep position broken', {});
    // aircraft leave in the end (deck-based Harriers and Super Stallions excepted while on deck; enemy jets have their own runs)
    for (const a of G.air) {
      if (a.x !== undefined && !fin(a.x)) V('aircraft position broken: ' + a.k, {});
      const s = seen.get(a) || { t0: t }; seen.set(a, s);
      const life = t - s.t0, long = a.k === 'e3' || a.k === 'tr1' || a.k === 'harrier' || a.k === 'ch53' || a.k === 'flareship' || a.title ? 900 : a.k === 'chinook' || a.k === 'ac130' ? 240 : 150;
      if (life > long) V('aircraft never left: ' + a.k + (a.st ? ' (' + a.st + ')' : ''), { life: Math.round(life), x: Math.round(a.x), y: Math.round(a.y) });
    }
    // ----- lists that must stay bounded -----
    if (G.radio.length > 8) V('radio queue over 8', { n: G.radio.length });
    if (G.radioNext - G.t > 40) V('radio backlog over 40 s', { s: Math.round(G.radioNext - G.t) });
    if (G.proj.length > 1500) V('too many projectiles', { n: G.proj.length });
    if (TIMERS.length > 400) V('too many timers', { n: TIMERS.length });
    if (G.enemies.length > 700) V('enemy list not being pruned', { n: G.enemies.length });
    if (G.wrecks.length > 300) V('wreck list not being pruned', { n: G.wrecks.length });
    // ----- the kill tally adds up -----
    const byType = Object.values(G.killsBy || {}).reduce((a, b) => a + b, 0);
    if (G.kills !== byType) { const s = seen.get(G) || {}; if (s.kills !== G.kills) { s.kills = G.kills; s.n = 0; } s.n = (s.n || 0) + 1; seen.set(G, s); if (s.n > 2) V('kill total does not match kills by type', { kills: G.kills, byType }); }
  };
  return 'installed';
})()
