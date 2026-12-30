"""Recorded sound effects (21 Dec): every clip in SFX_DATA decodes; the armour and rotor beds are built from the
recordings and follow the battle; each sound that has a recording plays it without errors, and still plays its
synthesised version when the recording is missing; the animals, birdsong, gulls and crickets are recordings too, and so are James's overnight picks (fires, battleship, collapse, breech, wind, surf, snow, frogs, squelch, klaxon); every recording is credited on the credits screen and in
THIRD_PARTY_LICENSES.txt. Prints PASS or FAIL."""
from fgpaths import ROOT, CHROME
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

JS = r"""async () => {
  const F = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  AU.init(); await AU.ctx.resume();
  for (let i = 0; i < 80 && SFX.state !== 2; i++) await sleep(100);
  const keys = Object.keys(SFX_DATA);
  if (SFX.state !== 2) F.push('recordings still decoding after 8 s');
  if (SFX.failed) F.push(SFX.failed + ' recordings failed to decode');
  for (const k of keys) if (!SFX.has(k)) F.push('no buffer for ' + k);
  for (const k of keys) { const L = SFX_DATA[k].loop; if (L && !(L[0] > 0 && L[1] < SFX.buf[k].duration && L[1] - L[0] > 3)) F.push('bad loop points for ' + k + ': ' + L); }
  if (!(SFX_DATA.cannon.hits || []).length) F.push('no shots found in the distant cannon recording');
  // a battle with armour, Soviet and NATO helicopters and an Abrams position in view
  loadLevel(22, 5); newGame(); SCREEN = 'play'; G.hintQ = []; HINTS_OFF = true; G.lives = 99; G.supply = 99999; UNL = unlockedAt(LAST);
  SLOTS.slice(0, 10).forEach((s, i) => build(i, ['th', 'trench', 'arty', 'th'][i % 4]));
  for (const t of G.towers) if (t.type === 'th') { t.branch = 'A'; refreshTower(t); }
  startWave(); ['t72', 't64', 'bmp', 'hind', 'hip', 't72'].forEach((t, i) => spawnEnemy(t, i % PATHS.length, 150 + i * 40));
  const ab = G.towers.find(t => t.type === 'th'); if (ab) { CAM.x = ab.x - LW / 2; CAM.y = ab.y - LH / 2; }
  AU.loops = null;
  for (const e of G.enemies) e.vis = true;
  /* record the gains asked for, not the gains reached: without a sound card (CI) the audio clock may not move */
  const asked = new Map(), sl = AU.setLoop, bs = AU.bedSet;
  AU.setLoop = function (Lp, gain, ...a) { asked.set(Lp.g, Math.max(asked.get(Lp.g) || 0, gain)); return sl.call(this, Lp, gain, ...a); };
  AU.bedSet = function (B, v, ...a) { if (B) asked.set(B.g, Math.max(asked.get(B.g) || 0, v)); return bs.call(this, B, v, ...a); };
  for (let i = 0; i < 30 * 6; i++) { update(1 / 30); for (const e of G.enemies) e.vis = true; AU.loopTick(1 / 30); }
  const L = AU.loops;
  if (!L) F.push('the beds were never built');
  else {
    for (const k of ['track', 'rotN', 'rotS']) if (!L[k].srcs || !L[k].srcs.every(s => s.buffer && SFX_DATA && Object.values(SFX.buf).includes(s.buffer))) F.push(k + ' bed is not the recording');
    const tg = asked.get(L.track.g) || 0, rg = asked.get(L.rotS.g) || 0;
    if (!(tg > .01)) F.push('track bed silent with armour on the map: ' + tg.toFixed(3));
    if (!(rg > .001)) F.push('Soviet rotor bed silent with Hinds on the map: ' + rg.toFixed(3));
  }
  if (!(AU.beds && AU.beds.battle)) F.push('no recorded battle bed');
  const tb = AU.beds && AU.beds.turbine; if (!tb) F.push('no Abrams turbine bed'); else if (!((asked.get(tb.g) || 0) > 0)) F.push('Abrams turbine silent next to an Abrams');
  // every sound with a recording: once with it, once without (the synthesised fallback)
  const fire = () => { AU.last = {}; AU.tankgun(600, 300); AU.howitzer(600); AU.howitzer(600, true); AU.rocket(600); for (const k of ['tow', 'law', 'grad', 'kobra']) AU.missile(600, k);
    AU.autocannon(600); AU.autocannon(600, true); AU.bushmaster(600); AU.mg(600); AU.rifle(600); AU.rifle(600, true); AU.ricochet(600); AU.last = {}; AU.jet(0, 1280, 2.4); AU.last = {}; AU.jet(0, 1280, 6); AU.whistle(600, .85); AU.whistle(600, 2.6); AU.distant(); AU.distantMG(); AU.siren();
    AU.chanOpen(1); AU.chanClose(); AU.scene && (AU.scene.heli = 0); AU.sceneTick(1 / 30);
    for (const k of ANIMALS) { AU.last = {}; AU.animal(k, 600); AU.last = {}; AU.animal(k, 600, true); }
    AU.chirp(); AU.gull();
    /* the night and dawn calls: a quiet summer map at 2 am, then at 6 am with chickens about */
    const th = MAP.theme, tod = todHour; MAP.theme = 'summer'; AMB.animals.push({ alive: true, kind: 'chicken', x: 600, y: 300 });
    try {
      for (const h of [2, 6]) { todHour = () => h; Object.assign(AU.scene, { owl: 0, ngale: 0, cock: 0, dog: 0 }); AU.sceneTick(1 / 30); AU.extraTick(1 / 30, true, AU.ctx.currentTime); }
    } finally { MAP.theme = th; todHour = tod; AMB.animals.pop(); } };
  /* the second search (21 Dec): Vulcan, hovercraft, rain, thunder, foghorn, bells, press, heartbeat */
  const more = () => { AU.buzzes = {}; AU.buzzOn('t1', 600); AU.buzzTick(1); AU.thunder(600); AU.foghorn(); AU.bell(600); AU.press(); AU.heartbeat();
    AU.rainG = null; AU.windG = null; AU.weather(1, .5); if (AU.beds) delete AU.beds.aist; AU.extraTick(1 / 30, false, AU.ctx.currentTime); };
  /* the overnight search (21 Dec): fires, cook-off, battleship, collapse, breech, gust, klaxon, squelch; beds: trucks, wind, surf, snow, frogs */
  const picks3 = () => { for (const f of [() => AU.burn(600, .8), () => AU.cookoff(600), () => AU.big16(600, true), () => AU.collapse(600, 1), () => AU.collapse(600, 0), () => AU.breech(600), () => AU.gust(1), () => AU.alarm(), () => AU.sqTail(0)]) { AU.last = {}; f(); }
    AU.loops = null; AU._mkLoops();
    const th = MAP.theme, tod = todHour; if (AU.beds) for (const k of ['surf', 'snow', 'frogs']) delete AU.beds[k];
    try { MAP.theme = 'thaw'; todHour = () => 2; AU.extraTick(1 / 30, true, AU.ctx.currentTime); } finally { MAP.theme = th; todHour = tod; } };
  /* the evening search (22 Dec): close and huge explosions, the Chinook, a civilian tractor, a troop train, the second cockerel */
  const picks4 = () => { AU.last = {}; AU.explosion(600, 1); AU.last = {}; AU.explosion(600, 3);
    const th = MAP.theme, tod = todHour, tr = AMB.train, ch = { k: 'chinook', x: 600, y: 300, st: 'in' }, tc = { k: 'tractor', st: 'drive', x: 600, y: 300 };
    G.air.push(ch); CIV.L = CIV.L || []; CIV.L.push(tc); AMB.train = { x: PW, v: 60, load: ['troops', 'troops'] }; MAP.theme = 'summer'; AMB.animals.push({ alive: true, kind: 'chicken', x: 600, y: 300 });
    if (AU.beds) for (const k of ['chin', 'tractor', 'train1', 'train2', 'train3']) delete AU.beds[k];
    try { todHour = () => 6; Object.assign(AU.scene || {}, { cock: 0 }); AU.sceneTick(1 / 30); AU.extraTick(1 / 30, true, AU.ctx.currentTime); }
    finally { G.air.splice(G.air.indexOf(ch), 1); CIV.L.splice(CIV.L.indexOf(tc), 1); AMB.train = tr; MAP.theme = th; todHour = tod; AMB.animals.pop(); } };
  /* the ten additions (28 Dec): A-10 gun, crush, shell whine, ejection, parachute, nuke, Tornado, heavy-unit launches; beds: An-2, digging */
  const picks5 = () => { for (const f of [() => AU.brrrt(600), () => AU.crush(600), () => AU.freight(0, 600, 2.4), () => AU.eject(600, 300), () => AU.chute(600, 300), () => AU.nuke(600, 300),
      () => AU.tornado(0, 1280, 2.6), () => AU.hawkLaunch(600), () => AU.lanceLaunch(600), () => AU.viperLaunch(600)]) { AU.last = {}; f(); }
    const an = { type: 'an2', alive: true, air: true, x: 600, y: 300 }, ce = { type: 'ce', x: 600, y: 300, crew: { st: 'work', x: 600, y: 300 } };
    G.enemies.push(an); G.towers.push(ce); AU._dig = 0; if (AU.beds) delete AU.beds.an2;
    try { AU.extraTick(1 / 30, true, AU.ctx.currentTime); } finally { G.enemies.splice(G.enemies.indexOf(an), 1); G.towers.splice(G.towers.indexOf(ce), 1); } };
  const ANIMALS = ['cow', 'sheep', 'horse', 'pig', 'chicken', 'goose', 'duck', 'crow', 'pigeon', 'deer', 'boar', 'buzzard'];
  AU.setLoop = sl; AU.bedSet = bs;
  const played = new Set(), play0 = SFX.play; SFX.play = function (k, ...a) { const s = play0.call(this, k, ...a); if (s) played.add(k); return s; };
  AU.bedSet = function (B, v, ...a) { if (B) asked.set(B.g, Math.max(asked.get(B.g) || 0, v)); return bs.call(this, B, v, ...a); };
  const looped = new Set(), loop0 = SFX.loop; SFX.loop = function (k, ...a) { const s = loop0.call(this, k, ...a); if (s) looped.add(k); return s; };
  const picks6 = () => { for (const f of [() => AU.tosLaunch(600), () => AU.drozd(600), () => AU.m203(600), () => AU.moskit(600), () => AU.shipGroan(600)]) { AU.last = {}; f(); } const v = { type: 'v80', alive: true, air: true, x: 600, y: 300 }, l = { type: 'stilet', alive: true, x: 600, y: 300, las: { on: 9 } }, w = { type: 'lun', alive: true, air: true, x: 600, y: 300, lun: { st: 'run' } }; G.enemies.push(v, l, w); try { AU.extraTick(1 / 30, true, AU.ctx.currentTime); } finally { G.enemies.splice(-3, 3); } };
  G.enemies = []; AU.active = 0; const mv = AU.MAXV; AU.MAXV = 999; fire(); more(); picks3(); picks4(); picks5(); picks6(); AU.MAXV = mv; SFX.play = play0; SFX.loop = loop0; AU.bedSet = bs;
  for (const k of ['tosL', 'drozdR', 'm203', 'moskitL', 'hullG']) if (!played.has(k)) F.push('recording ' + k + ' never played'); for (const k of ['laserR', 'v80R', 'lunJet']) if (!looped.has(k)) F.push('bed ' + k + ' never played');
  for (const k of ['thunder', 'foghorn', 'bells', 'press', 'heart']) if (!played.has(k)) F.push('recording ' + k + ' never played');
  for (const k of ['vulcan', 'rain', 'aist']) if (!looped.has(k)) F.push('recording ' + k + ' never looped');
  for (const k of ['fire', 'cookoff', 'b16', 'collapse', 'bricks', 'breech', 'gust', 'klaxon', 'squelch', 'ak']) if (!played.has(k)) F.push('recording ' + k + ' never played');
  for (const k of ['truck', 'wind', 'surf', 'snowS', 'snowC', 'frogs', 'frogs2']) if (!looped.has(k)) F.push('recording ' + k + ' never looped');
  const fb = AU.beds && AU.beds.frogs; if (!fb) F.push('no frogs bed'); else if (!((asked.get(fb.g) || 0) > 0)) F.push('no frogs on a quiet thaw night');
  for (const k of ['boom', 'boomH', 'rooster2']) if (!played.has(k)) F.push('recording ' + k + ' never played');
  for (const k of ['chin', 'tractor']) { const B = AU.beds && AU.beds[k]; if (!looped.has(k) || !B || !((asked.get(B.g) || 0) > 0)) F.push('recording ' + k + ' silent next to its vehicle'); }
  for (const k of ['gau8', 'crushR', 'shellW', 'eject', 'chute', 'nukeR', 'tornado', 'miclic', 'dig']) if (!played.has(k)) F.push('recording ' + k + ' never played');
  { const B = AU.beds && AU.beds.an2; if (!looped.has('an2') || !B || !((asked.get(B.g) || 0) > 0)) F.push('recording an2 silent next to an An-2'); }
  /* the support units (28 Dec): each bed sounds beside a finished unit, a box of rounds and the burning fuel play, and all of it is silent with none on the map */
  { const p0 = SFX.play, l0 = SFX.loop, b0 = AU.bedSet, sh0 = SFX.shot, heard = {}, shots = new Set(), T0 = G.towers, A0 = G.air; SFX.shot = function (n) { shots.add(n); return sh0.apply(this, arguments); };
    AU.bedSet = function (B, v) { for (const k in AU.beds) if (AU.beds[k] === B && k.startsWith('sup_')) heard[k] = v; return b0.apply(this, arguments); };
    const U = ['ammo', 'rap', 'ffr', 'awr', 'cp', 'farp'].map(type => ({ type, x: 600, y: 300, built: 99, soldiers: [], st: {} })); AU._sup = false; AU._box = 0; AU.active = 0; G.towers = []; G.air = []; AU.extraTick(.05, true, AU.ctx.currentTime);
    if (Object.keys(heard).length) F.push('support unit sounds made with none on the map'); G.towers = U; G.air = [{ k: 'apache', st: 'pad', farp: U[5], pad: 0, z: 0, x: 600, y: 300 }]; const mv = AU.MAXV; AU.MAXV = 999; AU.extraTick(.05, true, AU.ctx.currentTime); AU.last = {}; AU.fuelUp(600, 300); AU.MAXV = mv;
    for (const k of ['gen', 'antenna', 'conv', 'staff', 'pump', 'heli']) if (!(heard['sup_' + k] > 0)) F.push('support unit bed ' + k + ' silent'); for (const k of ['ammobox', 'fuelup']) if (!shots.has(k)) F.push('recording ' + k + ' never played');
    G.towers = []; G.air = []; AU.extraTick(.05, true, AU.ctx.currentTime); for (const k in heard) if (heard[k] > 0) F.push(k + ' still sounding with the unit gone'); G.towers = T0; G.air = A0; SFX.play = p0; SFX.loop = l0; AU.bedSet = b0; SFX.shot = sh0; }
  if (!['train1', 'train2', 'train3'].some(k => AU.beds && AU.beds[k] && (asked.get(AU.beds[k].g) || 0) > 0)) F.push('the troop train is silent');
  for (const k of ANIMALS.concat(['song', 'gull', 'owl', 'nightingale', 'rooster', 'dog'])) if (!played.has(k)) F.push('recording ' + k + ' never played');
  const cb = AU.beds && AU.beds.crickets; if (!cb) F.push('no crickets bed'); else if (!((asked.get(cb.g) || 0) > 0)) F.push('no crickets on a quiet summer night');
  for (const k of ['jetF', 'jetT', 'whistle', 'cannon', 'mg', 'siren', 'heliFar', 'tank', 'arty', 'rocket', 'atgm', 'rpg', 'cannon25', 'rifle', 'impact']) if (!played.has(k)) F.push('recording ' + k + ' never played');
  const saved = SFX.buf; SFX.buf = {};
  try { fire(); more(); picks3(); picks4(); picks5(); } catch (e) { F.push('fallback threw: ' + e.message); }
  SFX.buf = saved;
  return { F, n: keys.length, srcs: Object.values(SFX_DATA).flatMap(d => [].concat(d.src)), credits: SFX_CREDITS, about: ABOUT.map(a => a[1].join(' ')).join(' ') };
}"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'file://{ROOT}/out/fulda-gap-86.html'); await pg.wait_for_timeout(800)
        r = await pg.evaluate(JS)
        await b.close()
    F = r['F'] + ['page error: ' + e for e in errs]
    lic = open(os.path.join(ROOT, 'THIRD_PARTY_LICENSES.txt')).read()
    if lic != open(os.path.join(ROOT, 'pwa', 'LICENSES.txt')).read(): F.append('pwa/LICENSES.txt differs from THIRD_PARTY_LICENSES.txt')
    for s in set(r['srcs']):
        c = r['credits'].get(str(s))
        if not c: F.append(f'recording {s} has no credit'); continue
        if c['url'] not in lic: F.append(f'recording {s} by {c["by"]} missing from THIRD_PARTY_LICENSES.txt')
        if c['by'] not in r['about']: F.append(f'{c["by"]} missing from the credits screen')
        if c['licence'] not in ('CC0', 'CC BY 3.0', 'CC BY 4.0', 'Public domain', 'Public domain (US government work)'): F.append(f'recording {s} has licence {c["licence"]}')   # James's rule: no NC, ND or SA
    print(f'{r["n"]} recordings from {len(set(r["srcs"]))} sources')
    for f in F: print('  ' + f)
    print('FAIL' if F else 'PASS')
    sys.exit(1 if F else 0)

asyncio.run(main())
