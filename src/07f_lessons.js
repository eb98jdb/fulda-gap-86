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
// The tools can always be afforded: headquarters pays for the first battery, tank-hunter post and Vulcan (`grant`, James, 27 Dec),
// because a player who spends as he earns never had the price in hand when the enemy came, and so was never taught.
// PROGRESS.lessons[k]: true = done, 'owed' = its mission has begun and he has not had it yet, so later missions may still give it.
// Off under test robots (navigator.webdriver), which would sit at a card for ever: window.__LESSONS = true switches them on.
// ---------------------------------------------------------------------------
const lesLine = l => l.map(t => typeof t === 'function' ? t() : t);
const lesTap = () => UI.touch ? 'Tap' : 'Click', lesBuy = () => UI.touch ? ', then tap it again to buy' : '';
const lesNew = () => 'Released to you by Corps: ';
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
const lesBox = (id, r) => { const h = UI.prev.find(q => q.id === id); return h ? { s: [h.x + h.w / 2, h.y + h.h / 2], r, box: [h.x - 6, h.y - 6, h.w + 12, h.h + 12] } : null; };   /* a square button: the light has its shape */
/* what the next wave brings, in the words the lessons use */
function lesComing() {
  const w = WAVES[G.wave]; if (!w) return ''; const has = (...k) => w.some(g => k.includes(g[1]) || (EDEF[g[1]] && k.includes('tank') && EDEF[g[1]].arm >= 3));
  const l = [has('tank') && 'tanks', has('bmp', 'btr70', 'brdm') && 'light armour', has('inf') && 'men on foot', has('hind') && 'Hinds'].filter(Boolean);
  return l.length ? `The next wave brings ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]}. ` : '';
}
const lesGround = () => lesAlive().filter(e => !e.air && e.vis !== false && e.x > 60 && e.x < WW - 60 && e.y > 60 && e.y < WH - 60);
const lesHeld = (S, wait, max) => { if (!S.hold && lesAlive().some(e => e.blocker)) S.hold = S.t; return S.hold ? S.t > S.hold + wait : S.t > max; };
/* the other free sites close by, lit as well but not to be tapped */
const lesOthers = i => SLOTS.filter((s, k) => k !== i && !slotTower(k) && dist(s[0], s[1], ...SLOTS[i]) < 330).sort((a, b) => dist(a[0], a[1], ...SLOTS[i]) - dist(b[0], b[1], ...SLOTS[i])).slice(0, 4).map(s => [s[0], s[1], 34]);
/* can the camera show the map spot w, r wide, clear of the status screen, the call-ins and a card h high, at the top or at the bottom? */
function lesView(w, r, h) {
  const k = r * Math.max(1, ZOOM / 1.6), cx = clamp(w[0] - vw() / 2, 0, Math.max(0, WW - vw())), x = (w[0] - cx) * ZOOM, top = Math.max(0, WH - vh()), hi = w[1] * ZOOM, lo = (w[1] - top) * ZOOM;   /* hi, lo: lowest and highest the spot can be put on the screen */
  if (x - k < 0 || x + k > LW || (x < 370 && lo > 560)) return false; return hi - k >= 78 + h || lo + k <= LH - 22 - h;
}
/* the two steps every "build one of these" lesson shares */
const lesBuild = (type, name, text, others) => [
  { text, at: S => Object.assign(lesSlot(S.slot), others && { also: lesOthers(S.slot) }), done: () => lesMenu('build') },
  { text: S => `${S.grant ? 'Headquarters pays for this one. ' : ''}${lesTap()} the ${name}${lesBuy()}.`, need: S => lesMenu('build') && G.menu.slot === S.slot, at: () => lesHit('b_' + type), done: () => !!lesTower(type) }];

const LESSONS = [
  { k: 'trench', m: 0, seed: 11, name: 'Block the road', icon: () => UI.icon.trench, supply: 200, hints: ['trench'], known: () => !!lesTower('trench'),
    stage(S) { S.slot = lesAt(.5, 100); const d = lesAlong(PATHS[0], S.slot); lesColumn('inf', 7, d - 150, 17); S.cam = SLOTS[S.slot]; },
    when(S) {
      if (G.t < 1.2 || G.supply < towerCost('trench', 1)) return false; S.slot = lesAt(.5, 100); if (S.slot < 0) return false; const P = PATHS[0], d = lesAlong(P, S.slot);
      for (const o of [-100, -200, -40, 60, 160]) { const q = pathAt(P, clamp(d + o, 0, P.len)); S.road = [q.x, q.y]; if (lesView(S.road, 80, 230)) break; } return true; },
    steps: [
      { text: S => S.live ? 'Soviet columns will come down this road to the exit. Every man who gets there costs you a life.' : 'Soviet riflemen are walking to the exit. Every man who gets there costs you a life.', next: 'STOP THEM', at: S => S.live ? { w: S.road, r: 80 } : lesMid(lesAlive(), 80) },
      ...lesBuild('trench', 'RIFLE TRENCH', () => `The dug-outs are where you can build. ${lesTap()} this one, right beside the road.`, true),
      { text: () => `Your men will stand in the road. To move them, ${lesTap().toLowerCase()} their trench, then this flag, then the road.`, next: 'GOT IT', enter: () => { const t = lesTower('trench'); if (t) G.menu = { kind: 'tower', tower: t }; /* it may have been lost meanwhile */ }, at: () => lesHit('rally') },
      { run: true, text: S => S.live ? `Your men stand in the road and make the enemy stop and fight. ${lesTap()} WAVE when you are ready.` : 'Your men leave the trench and stand in the road. The enemy has to stop and fight.', done: S => S.live ? S.t > 7 || G.wave > 0 : lesHeld(S, 4, 18) }],
    learn: ['Trenches hold the enemy. Other positions do most of the killing.', 'Three men can only hold so many. The rest walk past.'] },

  { k: 'up', m: 0, seed: 11, name: 'Make a position stronger', icon: () => UI.icon.trench, supply: 160, hints: ['maxLv2'], fall: 4, known: () => G.towers.some(t => t.level >= 2 && !t.staged),
    stage(S) { const i = lesAt(.5, 100); S.tw = lesStage(i, 'trench'); lesColumn('inf', 9, lesAlong(PATHS[0], i) - 90, 14); S.cam = SLOTS[i]; },
    when(S) { if (G.wave < 1 || G.kills < 3) return false; S.tw = G.towers.find(t => t.level === 1 && !t.lifted && t.type === 'trench' && G.supply >= towerCost(t.type, 2)); return !!S.tw; },
    steps: [
      { text: () => `Every kill earns supply. You have enough to make this position stronger. ${lesTap()} it.`, miny: 440, at: S => ({ w: [S.tw.x, S.tw.y], r: 44 }), done: () => lesMenu('tower') },
      { text: () => `The arrow upgrades it. ${lesTap()} it${lesBuy()}.`, need: S => (lesMenu('tower') && G.menu.tower === S.tw) || S.tw.level > 1, at: () => { const a = lesHit('up'); if (a) a.r = 56; return a; }, ok: h => !!h && h.id === 'up', done: S => S.tw.level > 1 },
      { run: true, text: () => 'Level 2. Its men are tougher and hit harder.', done: S => S.t > (S.live ? 5 : 9) }],
    learn: ['Spend supply on new positions, or on making the ones you have stronger.', 'The green number over the arrow shows how much stronger it gets.'] },

  { k: 'wave', m: 0, seed: 11, name: 'Call the next wave early', icon: () => ICONS.wave, supply: 160, hints: ['wave'], fall: 6, known: () => (G.early || 0) > 0,
    stage(S) { const i = lesAt(.5, 100); lesStage(i, 'trench', 2); WAVES[1] = [[0, 'inf', 6, 1, 0]]; S.cd = true; S.cam = SLOTS[i]; },
    when(S) { const l = lesAlive(); S.n = l.length; return G.wave >= 2 && waveReady() && G.countdown > 6 && l.length <= 4 && !l.some(e => e.air || e.arm >= 3 || e.d > e.P.len * .6); },   /* quiet enough: a few left, none near the exit */
    steps: [
      { text: S => `${S.n ? `Only ${S.n} left on the road.` : 'The road is clear.'} The next wave comes by itself in ${Math.ceil(G.countdown || 0)} seconds. Call it now and you earn ${Math.round((G.countdown || 0) * 2)} supply.`, at: () => lesBox('waveBtn', 70), ok: h => !!h && h.id === 'waveBtn', later: () => 'NOT NOW', enter: S => { S.early = G.early || 0; S.w0 = G.wave; }, done: S => G.wave > S.w0 },
      { run: true, text: () => 'Supply in hand before the first man arrives. Spend it before he does.', done: S => S.t > 5 }],
    learn: ['The more seconds left, the more supply you earn.', 'Only call a wave early when you are ready for it.'] },

  { k: 'arty', m: 1, seed: 5, name: 'Hit them while they bunch up', icon: () => UI.icon.arty, supply: 260, live: 1, hints: ['arty'], grant: 'arty', fall: 4, known: () => !!lesTower('arty'),
    stage(S) { const i = lesAt(.45, 100), P = PATHS[0]; lesStage(i, 'trench', 3); S.slot = lesSite(P, ...SLOTS[i], 100, 200); if (S.slot < 0) S.slot = lesSite(P, ...SLOTS[i], 45, 170); lesColumn('inf', 18, lesAlong(P, i) - 20, 9); S.who = lesAlive(); S.cam = SLOTS[i]; },
    when(S) {
      const g = lesGround();
      for (const e of g) { if (!e.blocker) continue; const l = g.filter(o => dist(o.x, o.y, e.x, e.y) < 90); if (l.length < 4) continue; let i = lesSite(e.P, e.x, e.y, 100, 260, 185); if (i < 0) i = lesSite(e.P, e.x, e.y, 45, 190, 185, e.d + 40); if (i < 0) i = lesSite(e.P, e.x, e.y, 45, 190, 175);   /* set back from the road, or else behind the trench, if there is such a site in range */
        if (i >= 0) { S.slot = i; S.who = l; return true; } }
      return false; },
    steps: [
      { run: true, text: () => 'Your trench is holding the road, and the column is piling up behind it.', done: S => lesHeld(S, 1.6, 9) },
      { text: S => `${lesNew(S)}ARTILLERY. One shell hits everyone inside its circle, so a crowd is the best target.`, next: 'SHOW ME', at: S => lesMid(lesWho(S), 90) },
      ...lesBuild('arty', 'M109 BATTERY', () => `${lesTap()} this site. Guns fire over your own men, so they can sit back.`),
      { run: true, text: () => `Watch the shells land. Killed by your guns: ${(lesTower('arty') || {}).kills || 0}`, done: S => (S.t > 5 && ((lesTower('arty') || {}).kills >= 4 || !lesAlive().length)) || S.t > (S.live ? 12 : 24) }],
    learn: ['Put guns behind a trench: it bunches them up, the shells do the rest.', 'Guns are slow and cannot hit helicopters.'] },

  { k: 'th', m: 2, seed: 7, name: 'Thick armour needs missiles', icon: () => UI.icon.th, supply: 260, live: 1, hints: ['th'], grant: 'th', comes: 'bmp', known: () => !!lesTower('th'),
    stage(S) { const i = lesAt(.45, 100), P = PATHS[0]; lesStage(i, 'trench', 2); S.slot = lesSite(P, ...SLOTS[i], 0, 140); lesColumn('bmp', 3, lesAlong(P, i) - 40, 42); S.who = lesAlive('bmp'); S.cam = SLOTS[i]; },
    when(S) {
      for (const e of lesGround()) { if (e.type !== 'bmp') continue; if (e.d < 60) continue; const q = pathAt(e.P, Math.min(e.P.len, e.d + 190)); let i = lesSite(e.P, q.x, q.y, 0, 140, 170, e.d + 110); if (i < 0) i = lesSite(e.P, q.x, q.y, 0, 140, 260, e.d + 60);   /* down the road from it, not beside it */
        if (i >= 0) { S.slot = i; S.who = [e]; return true; } }
      return false; },
    steps: [
      { run: true, text: () => 'BMP-2s. Your riflemen are firing at them. Watch how little it does.', done: S => S.t > 5 },
      { text: S => `${S.live ? 'A BMP-2 is on the road. ' : ''}${lesTap()} the BMP to see what it is made of.`, at: S => lesOne(lesWho(S), 40), done: () => !!G.sel && G.sel.kind === 'enemy' },
      { text: () => 'Armour: medium. Rifles lose most of their punch against it. Missiles do not.', next: 'WHAT DO I USE?', at: S => lesOne(lesWho(S), 40), info: true },
      ...lesBuild('th', 'M901 ITV', S => `${lesNew(S)}TANK-HUNTERS. ${lesTap()} this site.`),
      { run: true, text: () => 'TOW missiles. The launcher picks the heaviest armour in range first.', done: S => (S.t > 4 && lesAlive('bmp').length <= (S.live ? 0 : 1)) || S.t > (S.live ? 10 : 20) }],
    learn: [() => `${lesTap()} any enemy to see its armour before you spend.`, 'Rifles for men on foot, missiles for armour. Every position chooses its own targets.'] },

  { k: 'aa', m: 3, seed: 9, name: 'Hinds ignore your trenches', icon: () => UI.icon.enemy.hind, supply: 220, live: 1, hints: ['aa', 'noAA'], grant: 'aa', comes: 'hind', known: () => !!lesTower('aa'),
    stage(S) { const i = lesAt(.42, 100), P = PATHS[0], d = lesAlong(P, i); lesStage(i, 'trench', 2); S.slot = lesSite(P, ...SLOTS[i], 0, 95, 1e9, d + 90); const e = spawnEnemy('hind', 0, Math.max(0, d - 230)); e.hp = Math.round(e.max * .5); /* one new Vulcan must win this one */ S.who = [e]; S.cam = SLOTS[i]; },
    when(S) {
      for (const e of lesAlive('hind')) { if (e.vis === false || e.d < 60 || e.x < 90 || e.y < 90 || e.x > WW - 90 || e.y > WH - 90) continue; const q = pathAt(e.P, Math.min(e.P.len, e.d + 260)), i = lesSite(e.P, q.x, q.y, 0, 110, 260, e.d + 120); if (i >= 0) { S.slot = i; S.who = [e]; return true; } }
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
      { text: S => S.live ? 'A column in the open. The Air Force has put A-10s on call for you.' : 'A column on an open road and no positions near it. The Air Force has put A-10s on call for you.', next: 'CALL ONE', at: S => lesMid(lesWho(S), 110) },
      { text: () => `${lesTap()} the A-10.`, at: () => lesHit('ab_a10'), done: () => G.aim === 'a10' },
      { text: () => UI.touch && G.aimAt ? 'Drag the marker to move it. Tap it again to call the strike in.' : `${lesTap()} the road where the column is. The run follows the road by itself.`, need: () => G.aim === 'a10' || G.abil.a10 > 0,
        at: S => UI.touch && G.aimAt ? { w: [G.aimAt.x, G.aimAt.y], r: 70 } : lesMid(lesWho(S), 110), done: () => G.abil.a10 > 0 },
      { run: true, text: S => { const n = S.who.length - lesWho(S).length; return n > (S.live ? 0 : 2) ? `${n} destroyed${S.live ? '' : ' in one pass'}.` : 'Here it comes. It takes a few seconds to arrive.'; }, done: S => S.t > (S.live ? 7 : 9) }],
    learn: ['The A-10 costs no supply. It is ready again after 35 seconds.', 'Fog, storms and night ground the A-10. The button says so.'] },

  { k: 'spec', m: 4, seed: 3, name: 'Choose a specialisation', icon: () => UI.icon.trenchA, supply: 240, live: 1, fall: 99, hints: ['specTrench'], known: () => G.towers.some(t => t.level >= 4),
    stage(S) { const i = lesAt(.45, 100); S.tw = lesStage(i, 'trench', 3); lesColumn('t72', 2, lesAlong(PATHS[0], i) - 80, 75); S.cam = SLOTS[i]; },
    when(S) { S.tw = G.towers.find(t => t.type === 'trench' && t.level === 3 && !t.lifted); return !!S.tw && has('branches', 'trenchA') && has('branches', 'trenchB'); },
    steps: [
      { run: true, text: () => 'T-72s. No rifleman can stop a tank, so it will drive straight through your men.', done: S => S.t > 4 },
      { text: () => `Corps has approved specialist weapons. This trench is at level 3, so it can go one of two ways. ${lesTap()} it.`, miny: 520, at: S => ({ w: [S.tw.x, S.tw.y], r: 44 }), done: () => lesMenu('tower') },
      { text: S => `${S.live ? lesComing() : ''}DRAGON TEAMS stop tanks. The M60 NEST slows men on foot. There is no changing it later.${S.live && G.supply < towerCost('trench', 4, 'A') ? ` You need ${towerCost('trench', 4, 'A')} supply.` : ''}`, need: S => (lesMenu('tower') && G.menu.tower === S.tw) || S.tw.level > 3,
        at: () => { const a = lesHit('brA'), b = lesHit('brB'); return a && b ? { s: [(a.s[0] + b.s[0]) / 2, a.s[1] + 4], r: 118 } : null; }, tags: { brA: 'DRAGON', brB: 'M60' }, later: S => S.live && (G.supply < towerCost('trench', 4, 'A') ? 'GOT IT' : 'DECIDE LATER'), ok: h => !!h && /^br[AB]$/.test(h.id), done: S => S.tw.level >= 4 },
      { run: true, text: S => S.tw.branch === 'A' ? 'Dragon gunners can stand in front of a tank and fire missiles into it.' : S.live ? 'The machine gun slows everyone it hits on that stretch.' : 'Good against infantry, but the tanks drive on. Watch.', done: S => S.live ? S.t > 5 : (S.t > 7 && (!lesAlive('t72').length || S.tw.branch === 'B')) || S.t > 26 }],
    learn: ['Every position goes one of two ways after level 3. Pick for what is coming next.', 'Only Dragon teams can block tanks and Shilkas.'] },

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
  on: !navigator.webdriver, load: null, nudge: -1e9, scan: 0, FALL: 6,   /* FALL: the wave from which a lesson that has not come up is left to the field manual (a lesson can have its own: `fall`) */
  get(k) { return LESSONS.find(L => L.k === k); },
  /* will this lesson still be given in the campaign? */
  due(L) { return (this.on || !!window.__LESSONS) && !HINTS_OFF && !!G && !G.tut && !G.endless && LV >= L.m && !this.did(L.k) && ((PROGRESS.lessons || {})[L.k] === 'owed' || !(PROGRESS.stars[L.m] > 0)); },
  did(k) { return (PROGRESS.lessons || {})[k] === true; },
  /* the field manual leaves a subject to its lesson, until the lesson has had its chance */
  covers(key) { return LESSONS.some(L => L.hints.includes(key) && this.due(L) && !this.fell(L)); },
  /* left to the field manual in this mission, so not taught a second time here */
  fell(L) { return !!(G.lesFell && G.lesFell[L.k]); },
  leave(L) { G.lesFell = G.lesFell || {}; G.lesFell[L.k] = true; for (const h of L.hints) if (h !== 'noAA') HINTS.add(h, 1, true); },
  frozen() { const l = G && G.les; if (!l || SCREEN !== 'play') return false; const s = l.L.steps[l.step]; return l.end || !s.run; },
  busy() { return !!(G && G.les && SCREEN === 'play' && !G.paused); },
  begin(L, st, live) { st.grant = live && L.grant ? towerCost(L.grant, 1) : 0; G.supply += st.grant;
    G.les = { k: L.k, L, step: live ? L.live || 0 : 0, t: 0, st: Object.assign(st, { t: 0, live }), live, end: false }; if (live) { G.sel = null; UI.radioLog = false; AU.sting('clear'); }
    const s = L.steps[G.les.step]; if (s.enter) s.enter(st); },
  mark(k) { PROGRESS.lessons = PROGRESS.lessons || {}; if (PROGRESS.lessons[k] !== true) { PROGRESS.lessons[k] = true; saveProgress(PROGRESS); } },
  /* he skipped it, or did it unprompted: its rule goes up as a field manual card, so nobody is told nothing */
  tell(L) { if (HINTS_OFF || !G || G.tut) return; const text = lesLine(L.learn).join(' '); G.hintQ.push({ title: L.name, text, t: -.5, life: hintLife(text), at: G.t || 0 }); },
  /* nothing on the lesson's subject is on the map or in the waves to come */
  past(L) { return !!L.comes && !lesAlive(L.comes).length && !G.spawning && !WAVES.slice(G.wave).some(w => w.some(g => g[1] === L.comes)); },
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
    { let n = 0; for (const L of LESSONS) if (L.m === LV && this.due(L) && !(PROGRESS.lessons || {})[L.k]) { PROGRESS.lessons = PROGRESS.lessons || {}; PROGRESS.lessons[L.k] = 'owed'; n++; } if (n) saveProgress(PROGRESS); }
    for (const L of LESSONS) if (L.m === LV && this.due(L) && !this.fell(L) && !L.known() && (G.wave >= (L.fall || this.FALL) || this.past(L))) this.leave(L);
    if (G.menu || G.aim || G.rally || G.ceSel || G.t < (G.lesNext || 0)) return;
    for (const L of LESSONS) {
      if (!this.due(L) || this.fell(L)) continue; if (L.known()) { this.mark(L.k); this.tell(L); continue; }   /* worked it out alone */
      const st = {}; if (L.when(st) && this.clear(L, st)) { this.begin(L, st, true); return; }
    }
  },
  next() {
    const l = G.les; l.step++; l.t = 0; l.st.t = 0; UI.armed = null; const s = l.L.steps[l.step];
    if (!s) { l.end = true; l.step = l.L.steps.length - 1; G.menu = null; G.aim = null; G.sel = null; aimClear(); this.mark(l.k); AU.sting('clear'); return; }
    if (s.run) G.menu = null; if (!s.info) G.sel = null; if (s.enter) s.enter(l.st); AU.coin();
  },
  close() { G.les = null; G.lesNext = G.t + 12; },
  /* chosen on the card itself: not now. The rule follows */
  later() { const l = G.les; l.step = l.L.steps.length - 1; this.next(); },
  skip() { const l = G.les; this.mark(l.k); if (l.st.grant && !lesTower(l.L.grant)) G.supply = Math.max(0, G.supply - l.st.grant); if (l.live) this.tell(l.L); G.menu = null; G.sel = null; G.aim = null; aimClear(); if (l.live) this.close(); else { l.step = l.L.steps.length - 1; l.t = 0; l.end = true; } },
  /* only the thing in the light answers a tap while the battle waits; anything else makes the light pulse. True: the tap is dealt with */
  tap(x, y) {
    if (this.load !== null) return true; if (!this.busy()) return false;
    const h = hitAt(x, y), l = G.les, s = l.L.steps[l.step];
    if (h && /^les_/.test(h.id || '')) { AU.click(); h.fn(); return true; }
    if (!this.frozen() || (h && (h.id === 'sound' || h.id === 'pause'))) return false;
    const a = !l.end && !s.next && this.lit(); if (a && (s.ok ? s.ok(h) : dist(x, y, a[0], a[1]) <= a[2] + (UI.touch ? 14 : 0))) return false;
    this.nudge = performance.now(); return true;
  },
  lit() { const l = G.les, s = l.L.steps[l.step], a = !l.end && s.at && s.at(l.st); if (!a) return null; const k = Math.max(1, ZOOM / 1.6), q = a.s ? [a.s[0], a.s[1], a.r] : [sX(a.w[0]), sY(a.w[1]), a.r * k]; q.box = a.box; q.button = !!a.s; q.also = (a.also || []).map(o => [sX(o[0]), sY(o[1]), o[2] * k]).filter(o => !boxHit([o[0] - o[2], o[1] - o[2], o[0] + o[2], o[1] + o[2]], l.card));   /* none half under the card */
    return q; },
  // ------------------------------ practice, from TRAINING on the mission list ------------------------------
  open() { if (ENDLESS) loadLevel(LV); titleInit('training'); },
  practice(k) { this.load = k; setTimeout(() => { this.load = null; this.stage(this.get(k)); }, 60); },   /* one frame first, to say what is loading */
  stage(L) {
    loadLevel(L.m, L.seed); WAVES = [0, 1, 2].map(() => [[0, 'inf', 1, 1, 0]]); DIFF.hpLevel = 1; newGame();
    G.tut = true; G.opa = null; G.igb = null; G.ops = []; G.hintQ = []; G.wave = 1; G.forecast = WAVES.map(() => 'clear');
    const st = {}; setZoom(1.6); L.stage(st); G.supply = L.supply; this.begin(L, st, false); this.keep(); G.floaters = []; camCentre(...st.cam); for (let i = 0; i < 3; i++) FOW.update(1);
  },
  /* a staged battle has no waves, no radio and no end */
  keep() { G.cards = []; G.radio = []; G.banner = null; const w = G.les && G.les.st.cd; G.countdown = w && !G.les.step && !G.les.end ? 15 : null; if (!w) G.spawning = false; G.supply = Math.min(G.supply, 900); G.lives = Math.max(G.lives, 10); },
};
// ------------------------------ drawing ------------------------------
function drawLesson() {
  const l = G.les; if (!l) return; const s = l.L.steps[l.step], a = LES.lit(), now = performance.now();
  const gh = []; if (s.ghosts && !l.end) for (const e of G.enemies) { if (e.vis !== false || gh.some(q => dist(q[0], q[1], sX(e.x), sY(e.y)) < 34)) continue; gh.push([sX(e.x), sY(e.y)]); T('?', sX(e.x), sY(e.y), 34, `rgba(255,140,110,${CALM ? .7 : .45 + .3 * Math.sin(now / 260 + e.id)})`, 'center', FH, 2); }
  if (LES.frozen()) {
    ctx.fillStyle = `rgba(6,8,4,${Math.min(1, l.t * 4) * (l.end ? .72 : FOW.on ? .42 : .6)})`; ctx.beginPath(); ctx.rect(0, 0, LW, LH); if (a) lesHole(a); ctx.fill('evenodd');
    if (a && a.button && !a.box) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(120,110,70,.42)'; ctx.beginPath(); ctx.arc(a[0], a[1], a[2] - 10, 0, TAU); ctx.fill(); ctx.restore(); }   /* a dark aircraft on a dark button, at night */
  }
  (UI.late || (UI.late = [])).push(() => { if (l.end) drawLearned(l); else { if (a) drawLesRing(a, s, now); drawLesCard(l, s, a); if (!l.live) button(362, 12, 190, 46, 'ALL LESSONS', () => LES.open(), 'les_menu', 20, '#c8c0a8'); } });   /* above the menus */
}
function lesHole(a) { if (a.box) ctx.rect(...a.box); else for (const q of [a, ...a.also]) { ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, TAU, true); } }
function drawLesRing(a, s, now) {
  if (s.run && !MM.hidden && a[0] + a[2] > MM.x - 6 && a[1] + a[2] > MM.y - 6) return;   /* never over the overview map */
  if (a.also.length) { ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,216,74,.55)'; for (const q of a.also) { ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, TAU); ctx.stroke(); } }
  const n = Math.max(0, 1 - (now - LES.nudge) / 500), r = a[2] + 3 + (CALM ? 0 : Math.sin(now / 200) * 3) + n * 26;
  for (const [w, c] of [[9, 'rgba(10,10,6,.55)'], [4 + n * 4, s.run ? '#ff8a6a' : '#ffd84a']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); if (a.box) { const g = r - a[2]; ctx.rect(a.box[0] - g, a.box[1] - g, a.box[2] + 2 * g, a.box[3] + 2 * g); } else ctx.arc(a[0], a[1], r, 0, TAU); ctx.stroke(); }
}
function drawLesIcon(img, x, y, fit) { const k = fit / Math.max(img.width, img.height); ctx.drawImage(img, Math.round(x - img.width * k / 2), Math.round(y - img.height * k / 2), img.width * k, img.height * k); }
const LESC = { x: 362, w: 660, fs: 30, lh: 32 };   /* big enough to read on a phone; between the status screen and the buttons */
/* where a card h high goes: the first place that covers neither what is lit nor the open menu, else the one that covers least */
function lesPlace(w, h, a, s) {
  const K = []; if (a) K.push(a.box ? [a.box[0], a.box[1], a.box[0] + a.box[2], a.box[1] + a.box[3]] : [a[0] - a[2] - 6, a[1] - a[2] - 6, a[0] + a[2] + 6, a[1] + a[2] + 6]);
  if (G.menu && menuItems()) { const M = menuItems(), p = menuPos(M); for (const it of M.items) K.push([p[0] + it.dx - 46, p[1] + it.dy - 42, p[0] + it.dx + 46, p[1] + it.dy + 46]); }
  if (s.info || G.aim) K.push([300, 500, 1040, LH]);   /* the information panel, or the CANCEL button */
  const low = LH - 14 - h, P = [[LESC.x, 70], [LESC.x, low]]; if (a) for (const y of [clamp(a[1] - h / 2, 170, low), 170]) P.push([LW - 14 - w, y], [14, y]);
  let b = P[0], bo = 1e12; for (const [x, y] of P) { const o = K.reduce((q, k) => q + Math.max(0, Math.min(x + w, k[2]) - Math.max(x, k[0])) * Math.max(0, Math.min(y + h, k[3]) - Math.max(y, k[1])), 0); if (o < bo - .5) { bo = o; b = [x, y]; } }
  return b;
}
function drawLesCard(l, s, a) {
  const L = l.L, run = s.run, { w, fs, lh } = LESC, later = s.later && s.later(l.st), lines = wrap(s.text(l.st), run ? w - 44 : w - 152, fs), foot = !run && (s.next || later || l.live);
  const h = run ? 26 + lines.length * lh : 50 + Math.max(lines.length * lh, 84) + (foot ? 80 : 14);
  const [x, top] = run ? [LESC.x, 70] : lesPlace(w, h, a, s), e = Math.min(1, l.t * 5), y = Math.round(top - (1 - e) * 14);
  l.card = [x, top, x + w, top + h];
  if (s.tags) for (const id in s.tags) { const b = UI.prev.find(q => q.id === id), t = s.tags[id]; if (b) { ctx.font = `16px ${FH}`; const tw = ctx.measureText(t).width + 12; panel(b.cx - tw / 2, b.cy + 43, tw, 20, 1); T(t, b.cx, b.cy + 53, 16, '#f0e6c8', 'center', FH, 0); } }
  ctx.globalAlpha = e;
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
    else if (later) button(x + w - 274, y + h - 62, 256, 50, later, () => LES.later(), 'les_later', 22, '#f0e6c8');
  }
  ctx.globalAlpha = 1;
}
function drawLearned(l) {
  const L = l.L, w = 760, x = (LW - w) / 2, B = lesLine(L.learn).map(t => wrap(t, w - 220, 32)), n = B.reduce((q, b) => q + b.length, 0), h = 212 + n * 34, y = Math.round(Math.max(150, (LH - h) / 2 - 10)), nm = L.name.toUpperCase();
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
  const w = 222, h = 236, g = 12, at = i => [60 + (i % 5) * (w + g), 176 + Math.floor(i / 5) * (h + g)];
  LESSONS.forEach((L, i) => {
    const [x, y] = at(i), id = 'les_t_' + L.k, hv = isHover(id); panel(x, y, w, h, hv ? 1 : .94); if (hv) { ctx.fillStyle = 'rgba(240,200,90,.12)'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }
    ctx.fillStyle = '#12150d'; ctx.fillRect(x + 14, y + 14, w - 28, 102); drawLesIcon(L.icon(), x + w / 2, y + 65, 94); T(`Mission ${L.m + 1}`, x + 16, y + 136, 25, '#90b8ff');
    if (LES.did(L.k)) T('Done', x + w - 16, y + 136, 25, '#a8d070', 'right');
    wrap(L.name.toUpperCase(), w - 26, 19, FH).forEach((t, k) => T(t, x + 14, y + 163 + k * 22, 19, '#f0e6c8', 'left', FH, 1)); hitR(x, y, w, h, () => LES.practice(L.k), null, { id });
  });
  { const [x, y] = at(LESSONS.length); button(x, y, w, 110, 'BACK', () => goSelect(), 'tr_back', 30); if (!PROGRESS.stars.some(s => s > 0)) button(x, y + 126, w, 110, 'MISSION 1', () => selectLevel(0), 'tr_m1', 30, '#ffe9a0'); }
  if (LES.load !== null) { const L = LES.get(LES.load); panel(-4, -4, LW + 8, LH + 8, 1); T(`MISSION ${L.m + 1}`, LW / 2, 330, 28, '#a8a088', 'center', FH, 2); T(L.name.toUpperCase(), LW / 2, 376, 40, '#ffd84a', 'center', FH, 3); }
}
function restartMission() { if (G && G.tut && G.les) LES.practice(G.les.k); else if (G && G.endless) startEndless(MAPSEED); else newGame(); }
