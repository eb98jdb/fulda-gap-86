// ---------------------------------------------------------------------------
// LESSONS (James, 26 Dec: "point out major game mechanics when they're introduced"; approved from a playable mock-up).
// The first time a mechanic turns up in the campaign the battle stops, one thing is lit, the player does it once, the
// battle runs on and a card gives the rule. Each plays once (PROGRESS.lessons), never in a mission already won, and not
// with the field manual off. TRAINING on the mission list plays any of them again on a staged battle (G.tut).
// They replaced the old training mission and the field manual cards on the same subjects (`hints`).
//   G.les   the lesson being played: { k, L, step, t: seconds on screen, st, live, end }
//   st      what the lesson knows: st.t = battle seconds in this step, st.live, st.slot (building site), st.who (enemies)
//   steps   text; at: what is lit; done: when to go on; next: a button instead of an action; run: the battle runs;
//           need: what must still be so (a menu closed by mistake goes back a step); live: where a real battle starts
// Off under test robots (navigator.webdriver), which would sit at a card for ever: window.__LESSONS = true switches them on.
// ---------------------------------------------------------------------------
const lesTap = () => UI.touch ? 'Tap' : 'Click', lesBuy = () => UI.touch ? ', then tap it again to buy' : '';
const lesNew = S => !S.live || LV === G.les.L.m ? 'New this mission: ' : 'New: ';
const lesAlive = ty => G.enemies.filter(e => e.alive && (!ty || e.type === ty));
const lesWho = S => S.who.filter(e => e.alive);
const lesTower = ty => G.towers.find(t => t.type === ty && !t.staged);
const lesMid = (l, r) => l.length ? { w: [l.reduce((a, e) => a + e.x, 0) / l.length, l.reduce((a, e) => a + e.y, 0) / l.length], r } : null;
const lesOne = (l, r, dy = 0) => l[0] ? { w: [l[0].x, l[0].y - dy], r } : null;
const lesHit = id => { const h = UI.prev.find(q => q.id === id); return h ? { s: [h.cx, h.cy], r: h.r + 12 } : null; };
const lesSlot = i => ({ w: SLOTS[i], r: 44 });
const lesMenu = kind => !!G.menu && G.menu.kind === kind;
/* how far along road P a building site lies */
function lesAlong(P, i) { let b = 0, bd = 1e9; for (let d = 0; d < P.len; d += 6) { const q = pathAt(P, d), e = dist(q.x, q.y, SLOTS[i][0], SLOTS[i][1]); if (e < bd) { bd = e; b = d; } } return b; }
/* the free site nearest (x, y) and between min and max from road P, and at least `ahead` along it; -1 if there is none within reach */
function lesSite(P, x, y, min, max, reach = 1e9, ahead = -1) {
  let b = -1, bd = reach;
  SLOTS.forEach((s, i) => { if (slotTower(i)) return; const n = nearestOnPath(P, s[0], s[1]).d, d = dist(s[0], s[1], x, y); if (n < min || n > max || d >= bd || (ahead >= 0 && lesAlong(P, i) < ahead)) return; bd = d; b = i; });
  return b;
}
const lesAt = (f, max) => { const P = PATHS[0], q = pathAt(P, P.len * f); return lesSite(P, q.x, q.y, 0, max); };
const lesStage = (i, type, lv = 1) => { G.supply = 9999; const t = build(i, type); while (t.level < lv) upgrade(t); t.staged = true; return t; };
const lesColumn = (type, n, d, gap) => { for (let k = 0; k < n; k++) spawnEnemy(type, 0, Math.max(0, d - k * gap)); };
const lesPay = type => G.supply >= towerCost(type, 1);
const lesGround = () => lesAlive().filter(e => !e.air && e.vis !== false && e.x > 60 && e.x < WW - 60 && e.y > 60 && e.y < WH - 60);
const lesHeld = (S, wait, max) => { if (!S.hold && lesAlive().some(e => e.blocker)) S.hold = S.t; return S.hold ? S.t > S.hold + wait : S.t > max; };
/* the two steps every "build one of these" lesson shares */
const lesBuild = (type, name, text) => [
  { text, at: S => lesSlot(S.slot), done: () => lesMenu('build') },
  { text: () => `${lesTap()} the ${name}${lesBuy()}.`, need: S => lesMenu('build') && G.menu.slot === S.slot, at: () => lesHit('b_' + type), done: () => !!lesTower(type) }];

const LESSONS = [
  { k: 'trench', m: 0, seed: 11, name: 'Block the road', icon: () => UI.icon.trench, supply: 200, hints: ['trench'], known: () => !!lesTower('trench'),
    stage(S) { S.slot = lesAt(.5, 100); const d = lesAlong(PATHS[0], S.slot); lesColumn('inf', 7, d - 150, 17); S.cam = SLOTS[S.slot]; },
    when(S) { if (G.t < 1.2 || !lesPay('trench')) return false; S.slot = lesAt(.5, 100); if (S.slot < 0) return false; const P = PATHS[0], q = pathAt(P, Math.max(0, lesAlong(P, S.slot) - 100)); S.road = [q.x, q.y]; return true; },
    steps: [
      { text: S => S.live ? 'Soviet columns will come down this road to the exit. Every man who gets there costs you a life. The dug-outs are where you can build.' : 'Soviet riflemen are walking to the exit. Every man who gets there costs you a life. The dug-outs are where you can build.', next: 'SHOW ME', at: S => S.live ? { w: S.road, r: 80 } : lesMid(lesAlive(), 80) },
      ...lesBuild('trench', 'RIFLE TRENCH', () => `${lesTap()} this one. It is right beside the road.`),
      { run: true, text: S => S.live ? `Your men stand in the road and make the enemy stop and fight. ${lesTap()} WAVE when you are ready.` : 'Your men leave the trench and stand in the road. The enemy has to stop and fight.', done: S => S.live ? S.t > 7 || G.wave > 0 : lesHeld(S, 4, 18) }],
    learn: ['Trenches hold the enemy. Other positions do most of the killing.', 'Three men can only hold so many. The rest walk past.'] },

  { k: 'arty', m: 1, seed: 5, name: 'Hit them while they bunch up', icon: () => UI.icon.arty, supply: 260, live: 1, hints: ['arty'], known: () => !!lesTower('arty'),
    stage(S) { const i = lesAt(.45, 100), P = PATHS[0]; lesStage(i, 'trench', 3); S.slot = lesSite(P, ...SLOTS[i], 45, 170); lesColumn('inf', 18, lesAlong(P, i) - 20, 9); S.who = lesAlive(); S.cam = SLOTS[i]; },
    when(S) {
      if (!lesPay('arty')) return false; const g = lesGround();
      for (const e of g) { if (!e.blocker) continue; const l = g.filter(o => dist(o.x, o.y, e.x, e.y) < 90); if (l.length < 4) continue; const i = lesSite(e.P, e.x, e.y, 45, 190, 175); if (i >= 0) { S.slot = i; S.who = l; return true; } }
      return false; },
    steps: [
      { run: true, text: () => 'Your trench is holding the road, and the column is piling up behind it.', done: S => lesHeld(S, 1.6, 9) },
      { text: S => `${lesNew(S)}ARTILLERY. One shell hits everyone inside its circle, so a crowd is the best target.`, next: 'SHOW ME', at: S => lesMid(lesWho(S), 90) },
      ...lesBuild('arty', 'M109 BATTERY', () => `${lesTap()} this site. Guns can sit back from the road.`),
      { run: true, text: () => `Watch the shells land. Killed by your guns: ${(lesTower('arty') || {}).kills || 0}`, done: S => (S.t > 5 && ((lesTower('arty') || {}).kills >= 4 || !lesAlive().length)) || S.t > (S.live ? 12 : 24) }],
    learn: ['Put guns behind a trench: it bunches them up, the shells do the rest.', 'Guns are slow and cannot hit helicopters.'] },

  { k: 'th', m: 2, seed: 7, name: 'Thick armour needs missiles', icon: () => UI.icon.th, supply: 260, live: 1, hints: ['th'], known: () => !!lesTower('th'),
    stage(S) { const i = lesAt(.45, 100), P = PATHS[0]; lesStage(i, 'trench', 2); S.slot = lesSite(P, ...SLOTS[i], 0, 140); lesColumn('bmp', 3, lesAlong(P, i) - 40, 42); S.who = lesAlive('bmp'); S.cam = SLOTS[i]; },
    when(S) {
      if (!lesPay('th')) return false;
      for (const e of lesGround()) { if (e.type !== 'bmp') continue; const q = pathAt(e.P, Math.min(e.P.len, e.d + 120)), i = lesSite(e.P, q.x, q.y, 0, 140, 170); if (i >= 0) { S.slot = i; S.who = [e]; return true; } }
      return false; },
    steps: [
      { run: true, text: () => 'BMP-2s. Your riflemen are firing at them. Watch how little it does.', done: S => S.t > 5 },
      { text: S => `${S.live ? 'A BMP-2 is on the road. ' : ''}${lesTap()} the BMP to see what it is made of.`, at: S => lesOne(lesWho(S), 40), done: () => !!G.sel && G.sel.kind === 'enemy' },
      { text: () => 'Armour: medium. Rifles lose most of their punch against it. Missiles do not.', next: 'WHAT DO I USE?', at: S => lesOne(lesWho(S), 40), info: true },
      ...lesBuild('th', 'M901 ITV', S => `${lesNew(S)}TANK-HUNTERS. ${lesTap()} this site.`),
      { run: true, text: () => 'TOW missiles. The launcher picks the heaviest armour in range first.', done: S => (S.t > 4 && lesAlive('bmp').length <= (S.live ? 0 : 1)) || S.t > (S.live ? 10 : 20) }],
    learn: [() => `${lesTap()} any enemy to see its armour before you spend.`, 'Rifles for men on foot, missiles for armour.'] },

  { k: 'aa', m: 3, seed: 9, name: 'Hinds ignore your trenches', icon: () => UI.icon.enemy.hind, supply: 220, live: 1, hints: ['aa', 'noAA'], known: () => !!lesTower('aa'),
    broke: () => !!lesAlive('hind').length && !lesPay('aa'),   /* a Hind is here and he cannot buy a Vulcan: the manual tells him now */
    stage(S) { const i = lesAt(.42, 100), P = PATHS[0], d = lesAlong(P, i); lesStage(i, 'trench', 2); S.slot = lesSite(P, ...SLOTS[i], 0, 95, 1e9, d + 90); const e = spawnEnemy('hind', 0, Math.max(0, d - 230)); e.hp = Math.round(e.max * .5); /* one new Vulcan must win this one */ S.who = [e]; S.cam = SLOTS[i]; },
    when(S) {
      if (!lesPay('aa')) return false;
      for (const e of lesAlive('hind')) { if (e.vis === false || e.d < 60) continue; const q = pathAt(e.P, Math.min(e.P.len, e.d + 260)), i = lesSite(e.P, q.x, q.y, 0, 110, 260, e.d + 120); if (i >= 0) { S.slot = i; S.who = [e]; return true; } }
      return false; },
    steps: [
      { run: true, text: () => 'That sound is a Mi-24 Hind.', at: S => lesOne(lesWho(S), 50, 20), done: S => S.t > 2.6 },
      { text: () => 'A Hind flies straight over trenches, and artillery cannot touch it. Let it through and you lose two lives.', next: 'WHAT CAN?', at: S => lesOne(lesWho(S), 60, 20) },
      ...lesBuild('aa', 'M163 VULCAN', S => `${lesNew(S)}AIR DEFENCE. ${lesTap()} a site further along its route.`),
      { run: true, text: () => 'The Vulcan opens fire as soon as the Hind comes into range.', at: S => lesOne(lesWho(S), 50, 20), done: S => { if (!S.gone && !lesWho(S).length) S.gone = S.t; return S.gone ? S.t > S.gone + 1.5 : S.t > (S.live ? 10 : 22); } }],
    learn: ['Build air defence on the route before the Hinds arrive, not after.', 'A warning comes over the radio when a big raid is next.'] },

  { k: 'a10', m: 3, seed: 9, name: 'Call in the A-10', icon: () => UI.icon.badge_a10, supply: 120, hints: ['a10'], known: () => G.abil.a10 > 0,
    stage(S) { const P = PATHS[0], d = lesAlong(P, lesAt(.45, 120)), q = pathAt(P, d - 10); lesColumn('inf', 10, d + 60, 13); lesColumn('brdm', 3, d - 130, 36); S.who = lesAlive(); S.cam = [q.x, q.y]; },
    when(S) {
      if (!has('abil', 'a10') || G.abil.a10 > 0 || !wx().a10) return false; const g = lesGround().filter(e => !offRoad(e) && e.P.len - e.d > 350);
      for (const e of g) { const l = g.filter(o => dist(o.x, o.y, e.x, e.y) < 100); if (l.length >= 5) { S.who = l; return true; } }
      return false; },
    steps: [
      { text: S => S.live ? 'A column in the open. You now have aircraft on call.' : 'A column on an open road and no positions near it. You now have aircraft on call.', next: 'CALL ONE', at: S => lesMid(lesWho(S), 110) },
      { text: () => `${lesTap()} the A-10.`, at: () => lesHit('ab_a10'), done: () => G.aim === 'a10' },
      { text: () => UI.touch && G.aimAt ? 'Drag the marker to move it. Tap it again to call the strike in.' : `${lesTap()} the road where the column is. The run follows the road by itself.`, need: () => G.aim === 'a10' || G.abil.a10 > 0,
        at: S => UI.touch && G.aimAt ? { w: [G.aimAt.x, G.aimAt.y], r: 70 } : lesMid(lesWho(S), 110), done: () => G.abil.a10 > 0 },
      { run: true, text: S => { const n = S.who.length - lesWho(S).length; return n > 2 && !S.live ? `${n} destroyed in one pass.` : 'Here it comes. It takes a few seconds to arrive.'; }, done: S => S.t > (S.live ? 7 : 9) }],
    learn: ['The A-10 costs no supply. It is ready again after 35 seconds.', 'Fog, storms and night ground the A-10. The button says so.'] },

  { k: 'spec', m: 4, seed: 3, name: 'Choose a specialisation', icon: () => UI.icon.trenchA, supply: 240, live: 1, hints: ['maxLv4', 'trenchA', 'trenchB'], known: () => G.towers.some(t => t.level >= 4),
    stage(S) { const i = lesAt(.45, 100); S.tw = lesStage(i, 'trench', 3); lesColumn('t72', 2, lesAlong(PATHS[0], i) - 80, 75); S.cam = SLOTS[i]; },
    when(S) { const c = Math.max(towerCost('trench', 4, 'A'), towerCost('trench', 4, 'B')); S.tw = G.towers.find(t => t.type === 'trench' && t.level === 3 && !t.lifted); return !!S.tw && G.supply >= c && has('branches', 'trenchA') && has('branches', 'trenchB'); },
    steps: [
      { run: true, text: () => 'T-72s. No rifleman can stop a tank, so it will drive straight through your men.', done: S => S.t > 4 },
      { text: () => `This trench is at level 3, so it can now specialise. ${lesTap()} it.`, miny: 440, at: S => ({ w: [S.tw.x, S.tw.y], r: 44 }), done: () => lesMenu('tower') },
      { text: () => 'Two choices, and you cannot change your mind later. DRAGON TEAMS (left) stop tanks. The M60 NEST (right) slows men on foot. Which do you need?', need: S => (lesMenu('tower') && G.menu.tower === S.tw) || S.tw.level > 3,
        at: () => { const a = lesHit('brA'), b = lesHit('brB'); return a && b ? { s: [(a.s[0] + b.s[0]) / 2, a.s[1] + 4], r: 92 } : null; }, ok: h => !!h && /^br[AB]$/.test(h.id), done: S => S.tw.level >= 4 },
      { run: true, text: S => S.tw.branch === 'A' ? 'Dragon gunners can stand in front of a tank and fire missiles into it.' : S.live ? 'The machine gun slows everyone it hits on that stretch.' : 'Good against infantry, but the tanks drive on. Watch.', done: S => S.live ? S.t > 5 : (S.t > 7 && (!lesAlive('t72').length || S.tw.branch === 'B')) || S.t > 26 }],
    learn: ['After level 3, a position goes one of two ways. Look at what is coming before you pick.', 'Only Dragon teams can block tanks and Shilkas.'] },

  { k: 'fow', m: 5, seed: 4, name: 'You cannot shoot what you cannot see', icon: () => UI.icon.badge_sr71, supply: 120, hints: ['fow', 'sat'], known: () => G.abil.sat > 0,
    stage(S) { const P = PATHS[0], i = lesAt(.5, 150), t = lesStage(i, 'arty', 3); let d = lesAlong(P, i); while (d > 60) { const q = pathAt(P, d); if (dist(q.x, q.y, t.x, t.y) > 198) break; d -= 4; } lesColumn('t72', 1, d, 1); lesColumn('inf', 9, d - 8, 7); S.who = lesAlive(); S.tw = t; const q = pathAt(P, d); S.cam = [(q.x + t.x) / 2, (q.y + t.y) / 2]; },
    when(S) {
      if (!FOW.on || !has('abil', 'sat') || G.abil.sat > 0 || G.satT > 0 || G.thermT > 0) return false; const h = lesAlive().filter(e => !e.air && e.vis === false && e.d > 150);
      for (const e of h) { const l = h.filter(o => dist(o.x, o.y, e.x, e.y) < 110); if (l.length < 4) continue; let t = null; for (const o of G.towers) if (!t || dist(o.x, o.y, e.x, e.y) < dist(t.x, t.y, e.x, e.y)) t = o; if (!t) return false; S.who = l; S.tw = t; return true; }
      return false; },
    steps: [
      { text: () => 'The dark ground is fog of war. You see only what your men can see.', next: 'GO ON', at: S => ({ w: [S.tw.x, S.tw.y], r: 120 }), ghosts: true },
      { text: S => S.live ? 'There is a column in there. Your positions will not fire at what they cannot see.' : 'There is a column in there. Your battery could reach it, but will not fire blind.', next: 'HOW DO I LOOK?', at: S => lesMid(lesWho(S), 70), ghosts: true },
      { text: () => `${lesTap()} the SR-71 BLACKBIRD. It photographs the whole map.`, at: () => lesHit('ab_sat'), done: () => G.abil.sat > 0, ghosts: true },
      { run: true, text: () => G.satT > 0 ? `You can see the whole map for ${Math.ceil(G.satT)} seconds.` : 'The pictures are fading.', done: S => S.t > (S.live ? 6 : 10) }],
    learn: ['Trenches further forward see for the guns behind them.', 'No sight, no shot. Save the SR-71 for when you are blind.'] },
];

const LES = {
  on: !navigator.webdriver, load: null, nudge: -1e9, scan: 0, FALL: 6,   /* FALL: the wave from which a lesson that has not come up is left to the field manual */
  get(k) { return LESSONS.find(L => L.k === k); },
  /* will this lesson still be given in the campaign? */
  due(L) { return (this.on || !!window.__LESSONS) && !HINTS_OFF && !!G && !G.tut && !G.endless && LV >= L.m && !(PROGRESS.lessons || {})[L.k] && !(PROGRESS.stars[L.m] > 0); },
  /* the field manual leaves a subject to its lesson, until the lesson has had its chance */
  covers(key) { return LESSONS.some(L => L.hints.includes(key) && this.due(L) && !this.fell(L)); },
  /* left to the field manual in this mission, so not taught a second time here */
  fell(L) { return !!(G.lesFell && G.lesFell[L.k]); },
  leave(L) { G.lesFell = G.lesFell || {}; G.lesFell[L.k] = true; for (const h of L.hints) if (h !== 'noAA') HINTS.add(h, 1); },
  frozen() { const l = G && G.les; if (!l || SCREEN !== 'play') return false; const s = l.L.steps[l.step]; return l.end || !s.run; },
  busy() { return !!(G && G.les && SCREEN === 'play' && !G.paused); },
  begin(L, st, live) { G.les = { k: L.k, L, step: live ? L.live || 0 : 0, t: 0, st: Object.assign(st, { t: 0, live }), live, end: false }; if (live) { G.sel = null; UI.radioLog = false; AU.sting('clear'); } },
  mark(k) { PROGRESS.lessons = PROGRESS.lessons || {}; if (!PROGRESS.lessons[k]) { PROGRESS.lessons[k] = true; saveProgress(PROGRESS); } },
  /* once a frame in a battle that is not paused; dt is real time */
  frame(dt) {
    if (!G || SCREEN !== 'play' || G.paused) return;
    const l = G.les; if (!l) { this.scan -= dt; if (this.scan <= 0) { this.scan = .4; this.look(); } return; }
    if (G.endT !== null || G.over) { G.les = null; return; }   /* the mission ended under it */
    l.t += dt; if (l.end) return; if (!this.frozen()) l.st.t += dt * G.speed;
    const s = l.L.steps[l.step];
    if (s.done && s.done(l.st)) { this.next(); return; }
    if (s.need && !s.need(l.st)) { l.step--; l.t = 0; return; }
    /* keep what the card is about in view, below the card, unless a finger is moving the map or the player is fighting */
    if (DRAG.down || (l.live && s.run)) return;
    const a = s.at && s.at(l.st), w = a && a.w; if (!w) return;
    const x = sX(w[0]), y = sY(w[1]), k = Math.min(1, dt * 4), lo = s.miny || (s.run ? 230 : Math.min(420, 312 + a.r)), ex = x < 380 ? x - 380 : x > 1020 ? x - 1020 : 0, ey = y < lo ? y - lo : y > 560 ? y - 560 : 0;
    CAM.x += ex * k / ZOOM; CAM.y += ey * k / ZOOM; camClamp();
  },
  /* can what the lesson points at be brought clear of the status screen, the call-ins and the top buttons? If not, it waits */
  clear(L, st) {
    for (const s of L.steps.slice(L.live || 0)) {
      const a = !s.run && s.at && s.at(st); if (!a || !a.w) continue;
      const x = a.w[0], y = a.w[1], cx = clamp(x - vw() / 2, 0, Math.max(0, WW - vw())), cy = clamp(y - vh() / 2, 0, Math.max(0, WH - vh())), px = (x - cx) * ZOOM, py = (y - cy) * ZOOM;
      if (py < 130 || (px < 370 && py > 560)) return false;
    }
    return true;
  },
  /* the overview map gives way when it would cover what is lit */
  overMap() { if (!this.frozen()) return false; const a = this.lit(); return !!a && !G.les.end && a[0] + a[2] > MM.x - 6 && a[1] + a[2] > MM.y - 6; },
  /* has something new turned up? Not while the player is in the middle of something */
  look() {
    if (G.tut || G.endless || G.endT !== null || G.over || DRAG.down) return;
    for (const L of LESSONS) if (L.m === LV && this.due(L) && !this.fell(L) && !L.known() && (G.wave >= this.FALL || (L.broke && L.broke()))) this.leave(L);
    if (G.menu || G.aim || G.rally || G.ceSel || G.t < (G.lesNext || 0)) return;
    for (const L of LESSONS) {
      if (!this.due(L) || this.fell(L)) continue; if (L.known()) { this.mark(L.k); continue; }   /* worked it out alone */
      const st = {}; if (L.when(st) && this.clear(L, st)) { this.begin(L, st, true); return; }
    }
  },
  next() {
    const l = G.les; l.step++; l.t = 0; l.st.t = 0; UI.armed = null; const s = l.L.steps[l.step];
    if (!s) { l.end = true; l.step = l.L.steps.length - 1; G.menu = null; G.aim = null; G.sel = null; aimClear(); this.mark(l.k); AU.sting('clear'); return; }
    if (s.run) G.menu = null; if (!s.info) G.sel = null; AU.coin();
  },
  close() { G.les = null; G.lesNext = G.t + 12; },
  skip() { const l = G.les; this.mark(l.k); G.menu = null; G.sel = null; G.aim = null; aimClear(); if (l.live) this.close(); else { l.step = l.L.steps.length - 1; l.t = 0; l.end = true; } },
  /* only the thing in the light answers a tap while the battle waits; anything else makes the light pulse. True: the tap is dealt with */
  tap(x, y) {
    if (this.load !== null) return true; if (!this.busy()) return false;
    const h = hitAt(x, y), l = G.les, s = l.L.steps[l.step];
    if (h && /^les_/.test(h.id || '')) { AU.click(); h.fn(); return true; }
    if (!this.frozen() || (h && (h.id === 'sound' || h.id === 'pause'))) return false;
    const a = !l.end && !s.next && this.lit(); if (a && (s.ok ? s.ok(h) : dist(x, y, a[0], a[1]) <= a[2] + (UI.touch ? 14 : 0))) return false;
    this.nudge = performance.now(); return true;
  },
  lit() { const l = G.les, s = l.L.steps[l.step], a = !l.end && s.at && s.at(l.st); if (!a) return null; return a.s ? [a.s[0], a.s[1], a.r] : [sX(a.w[0]), sY(a.w[1]), a.r * Math.max(1, ZOOM / 1.6)]; },
  // ------------------------------ practice, from TRAINING on the mission list ------------------------------
  open() { if (ENDLESS) loadLevel(LV); titleInit('training'); },
  practice(k) { this.load = k; setTimeout(() => { this.load = null; this.stage(this.get(k)); }, 60); },   /* one frame first, to say what is loading */
  stage(L) {
    loadLevel(L.m, L.seed); WAVES = [0, 1, 2].map(() => [[0, 'inf', 1, 1, 0]]); DIFF.hpLevel = 1; newGame();
    G.tut = true; G.opa = null; G.igb = null; G.ops = []; G.hintQ = []; G.wave = 1; G.forecast = WAVES.map(() => 'clear');
    const st = {}; setZoom(1.6); L.stage(st); G.supply = L.supply; this.begin(L, st, false); this.keep(); G.floaters = []; camCentre(...st.cam); for (let i = 0; i < 3; i++) FOW.update(1);
  },
  /* a staged battle has no waves, no radio and no end */
  keep() { G.cards = []; G.radio = []; G.banner = null; G.countdown = null; G.spawning = false; G.supply = Math.min(G.supply, 900); G.lives = Math.max(G.lives, 10); },
};
// ------------------------------ drawing ------------------------------
function drawLesson() {
  const l = G.les; if (!l) return; const s = l.L.steps[l.step], a = LES.lit(), now = performance.now();
  const gh = []; if (s.ghosts && !l.end) for (const e of G.enemies) { if (e.vis !== false || gh.some(q => dist(q[0], q[1], sX(e.x), sY(e.y)) < 34)) continue; gh.push([sX(e.x), sY(e.y)]); T('?', sX(e.x), sY(e.y), 34, `rgba(255,140,110,${CALM ? .7 : .45 + .3 * Math.sin(now / 260 + e.id)})`, 'center', FH, 2); }
  if (LES.frozen()) {
    ctx.fillStyle = `rgba(6,8,4,${Math.min(1, l.t * 4) * (l.end ? .72 : FOW.on ? .42 : .6)})`; ctx.beginPath(); ctx.rect(0, 0, LW, LH); if (a) { ctx.moveTo(a[0] + a[2], a[1]); ctx.arc(a[0], a[1], a[2], 0, TAU, true); } ctx.fill('evenodd');
  }
  (UI.late || (UI.late = [])).push(() => { if (l.end) drawLearned(l); else { if (a) drawLesRing(a, s, now); drawLesCard(l, s, a); if (!l.live) button(362, 12, 190, 46, 'ALL LESSONS', () => LES.open(), 'les_menu', 20, '#c8c0a8'); } });   /* above the menus */
}
function drawLesRing(a, s, now) {
  const n = Math.max(0, 1 - (now - LES.nudge) / 500), r = a[2] + 3 + (CALM ? 0 : Math.sin(now / 200) * 3) + n * 26;
  for (const [w, c] of [[9, 'rgba(10,10,6,.55)'], [4 + n * 4, s.run ? '#ff8a6a' : '#ffd84a']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(a[0], a[1], r, 0, TAU); ctx.stroke(); }
}
function drawLesIcon(img, x, y, fit) { const k = fit / Math.max(img.width, img.height); ctx.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k / 2), img.width * k, img.height * k); }
const LESC = { x: 362, w: 660, fs: 30, lh: 32 };   /* big enough to read on a phone; between the status screen and the buttons */
function drawLesCard(l, s, a) {
  const L = l.L, run = s.run, { x, w, fs, lh } = LESC, lines = wrap(s.text(l.st), run ? w - 44 : w - 152, fs), foot = !run && (s.next || l.live);
  const h = run ? 26 + lines.length * lh : 50 + Math.max(lines.length * lh, 84) + (foot ? 80 : 14);
  /* top middle, or bottom middle when the lit thing or the open menu is up there */
  const M = G.menu && menuItems(), mp = M && menuPos(M), up = mp ? mp[1] - (M.build ? 130 : 110) : a ? a[1] - a[2] : 999, dn = mp ? mp[1] + 130 : a ? a[1] + a[2] : 0, low = LH - 14 - h;
  const top = up < 78 + h && low > dn && !s.info && !G.aim ? low : 70, e = Math.min(1, l.t * 5), y = Math.round(top - (1 - e) * 14); ctx.globalAlpha = e;
  panel(x, y, w, h, 1); ctx.fillStyle = run ? '#7a8264' : '#3a6ab0'; ctx.fillRect(x + 2, y + 2, 6, h - 4);
  hitR(x, y, w, h, () => { if (run && l.live) LES.next(); }, null, { id: 'les_card' });   /* a tap on a card in a running battle puts it away */
  if (run) lines.forEach((t, i) => T(t, x + 24, y + 29 + i * lh, fs, '#f0e6c8'));
  else {
    T(L.name.toUpperCase(), x + 24, y + 26, fitFont(L.name.toUpperCase(), 500, 22, FH), '#ffd84a', 'left', FH, 1);
    const from = l.live ? L.live || 0 : 0, n = L.steps.length; for (let i = from; i < n; i++) { ctx.fillStyle = i <= l.step ? '#ffd84a' : '#4a4630'; ctx.fillRect(x + w - 20 - (n - i) * 16, y + 20, 11, 11); }
    ctx.fillStyle = '#12150d'; ctx.fillRect(x + 24, y + 48, 92, 84); drawLesIcon(L.icon(), x + 70, y + 90, 76);
    const o = Math.max(0, (84 - lines.length * lh) / 2); lines.forEach((t, i) => T(t, x + 132, y + 65 + o + i * lh, fs, '#f0e6c8'));
    if (foot) button(x + 18, y + h - 62, 210, 50, 'SKIP LESSON', () => LES.skip(), 'les_skip', 20, '#a8a088');
    if (s.next) button(x + w - 274, y + h - 62, 256, 50, s.next, () => LES.next(), 'les_next', 24, '#ffd84a');
  }
  ctx.globalAlpha = 1;
}
function drawLearned(l) {
  const L = l.L, w = 760, x = (LW - w) / 2, B = L.learn.map(t => wrap(typeof t === 'function' ? t() : t, w - 220, 32)), n = B.reduce((q, b) => q + b.length, 0), h = 212 + n * 34, y = Math.round(Math.max(150, (LH - h) / 2 - 10)), nm = L.name.toUpperCase();
  ctx.globalAlpha = Math.min(1, l.t * 4); panel(x, y, w, h, 1); ctx.fillStyle = '#a8d070'; ctx.fillRect(x + 2, y + 2, w - 4, 6);
  T('YOU KNOW THIS NOW', x + 170, y + 36, 18, '#a8d070', 'left', FH, 1); T(nm, x + 170, y + 68, fitFont(nm, w - 200, 30, FH), '#ffd84a', 'left', FH, 2);
  ctx.fillStyle = '#12150d'; ctx.fillRect(x + 26, y + 30, 122, 112); drawLesIcon(L.icon(), x + 87, y + 86, 100);
  let yy = y + 112; B.forEach((b, i) => { for (const t of b) { T(t, x + 170, yy, 32, i ? '#b8b89a' : '#f0e6c8'); yy += 34; } yy += 12; });
  const by = y + h - 72, nx = LESSONS[LESSONS.indexOf(L) + 1];
  if (l.live) button(x + w - 306, by, 280, 56, 'CARRY ON', () => LES.close(), 'les_go', 26, '#ffe9a0');
  else {
    button(x + 26, by, 200, 56, 'ALL LESSONS', () => LES.open(), 'les_all', 21); button(x + 240, by, 170, 56, 'AGAIN', () => LES.practice(L.k), 'les_again', 21);
    button(x + w - 306, by, 280, 56, nx ? 'NEXT LESSON' : 'FINISH', () => nx ? LES.practice(nx.k) : LES.open(), 'les_go', 26, '#ffe9a0');
  }
  ctx.globalAlpha = 1;
}
function drawTraining() {
  dim(); ctx.fillStyle = 'rgba(8,10,6,.45)'; ctx.fillRect(0, 0, LW, LH);
  T('FIELD TRAINING', 60, 62, 54, '#e8dcb0', 'left', FH, 4); T('Each lesson also comes up in the campaign, the first time you need it.', 62, 112, 30, '#e8e0c8'); T(`${lesTap()} one to practise it.`, 62, 144, 30, '#ffd84a');
  const w = 280, h = 236, g = 14, at = i => [60 + (i % 4) * (w + g), 176 + (i >> 2) * (h + g)];
  LESSONS.forEach((L, i) => {
    const [x, y] = at(i), id = 'les_t_' + L.k, hv = isHover(id); panel(x, y, w, h, hv ? 1 : .94); if (hv) { ctx.fillStyle = 'rgba(240,200,90,.12)'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }
    ctx.fillStyle = '#12150d'; ctx.fillRect(x + 14, y + 14, w - 28, 102); drawLesIcon(L.icon(), x + w / 2, y + 65, 94); T(`Mission ${L.m + 1}`, x + 16, y + 136, 25, '#90b8ff');
    if ((PROGRESS.lessons || {})[L.k]) T('Done', x + w - 16, y + 136, 25, '#a8d070', 'right');
    wrap(L.name.toUpperCase(), w - 32, 21, FH).forEach((t, k) => T(t, x + 16, y + 164 + k * 24, 21, '#f0e6c8', 'left', FH, 1)); hitR(x, y, w, h, () => LES.practice(L.k), null, { id });
  });
  { const [x, y] = at(LESSONS.length); button(x, y, w, 110, 'BACK', () => goSelect(), 'tr_back', 30); if (!PROGRESS.stars.some(s => s > 0)) button(x, y + 126, w, 110, 'MISSION 1', () => selectLevel(0), 'tr_m1', 30, '#ffe9a0'); }
  if (LES.load !== null) { const L = LES.get(LES.load); panel(-4, -4, LW + 8, LH + 8, 1); T(`MISSION ${L.m + 1}`, LW / 2, 330, 28, '#a8a088', 'center', FH, 2); T(L.name.toUpperCase(), LW / 2, 376, 40, '#ffd84a', 'center', FH, 3); }
}
function restartMission() { if (G && G.tut && G.les) LES.practice(G.les.k); else if (G && G.endless) startEndless(MAPSEED); else newGame(); }
