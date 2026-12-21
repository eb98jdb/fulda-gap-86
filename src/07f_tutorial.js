// ---------------------------------------------------------------------------
// TRAINING MISSION: a guided first fight on the Point Alpha map
// ---------------------------------------------------------------------------
const TUT_WAVES = [[[0, 'inf', 6, 1.4, 0]], [[0, 'inf', 8, 1.1, 0], [6, 'brdm', 2, 3, 0]], [[0, 'brdm', 4, 2, 0], [4, 'inf', 10, .9, 0]]];
function tutSlot() {
  // a slot close to the road, about a third of the way along
  const P = PATHS[0], q = pathAt(P, P.len * .55); let best = 0, bd = 1e9;
  SLOTS.forEach((s, i) => { const d = dist(s[0], s[1], q.x, q.y); if (d < bd) { bd = d; best = i; } }); return best;
}
const TUT_STEPS = [
  { text: 'Welcome to Blackhorse. Soviet columns will drive along this road towards the exit on the left. Stop them. Click the marked slot to build a position.', at: () => { const s = SLOTS[G.tut.slot]; return { w: [s[0], s[1]] }; }, done: () => G.menu && G.menu.kind === 'build' },
  { text: 'Choose the RIFLE TRENCH (at the top of the ring, 85 supply). Riflemen leave the trench and block the road, holding infantry and scout cars in place.', at: () => { const M = menuItems(); if (!M) return null; const [cx, cy] = menuPos(M); return { s: [cx - 46, cy - 46] }; }, done: () => G.towers.some(t => t.type === 'trench') },
  { text: 'Click your new trench. The flag button sets its rally point: the spot on the road where the riflemen stand. Try moving it, or press NEXT.', next: true, at: () => { const t = G.towers.find(t => t.type === 'trench'); return t ? { w: [t.x, t.y] } : null; }, done: () => G.tut.rallied },
  { text: 'Now build an ARTILLERY battery (bottom right of the build menu) on another slot. Its shells hit everything in a circle: perfect for columns held up by your riflemen.', done: () => G.towers.some(t => t.type === 'arty') },
  { text: 'Ready? Click WAVE in the top right, or the red marker on the road, to send the first wave.', at: () => ({ s: [LW - 12 - 86, 88] }), done: () => G.wave >= 1 },
  { text: 'Watch the riflemen pin the enemy on the road while the guns do the killing. Every kill earns supply. Click any enemy to see who it is.', next: true, done: () => G.wave >= 2 || (G.wave >= 1 && !G.spawning && !G.enemies.length && G.t > G.tut.t0 + 4) },
  { text: 'Spend that supply. Click one of your positions and press the arrow above it to upgrade it.', done: () => G.towers.some(t => t.level >= 2) },
  { text: 'You also have call-ins. Press 1 (or click the A-10 button at the bottom left), then click on the road to strafe it.', at: () => ({ s: [50, 666] }), done: () => G.abil.a10 > 0 },
  { text: 'That is the basics. Call the next waves early for bonus supply, and hold all three waves to finish training. Good luck, Blackhorse.', done: () => false },
];
function startTutorial() {
  loadLevel(0); UNL.abil.add('a10'); UNL.towers.add('arty');   /* the tutorial still teaches the battery, which campaign players meet in mission 2 */
  WAVES = TUT_WAVES; DIFF.supply = 400; DIFF.hpLevel = .7;   /* three short training waves and enough supply for every step (trench 85 + battery 125 + an upgrade 90-160) */
  newGame(); G.opa = null; G.ops = []; G.igb = null; G.hintQ = []; G.forecast = WAVES.map(() => 'clear'); G.tut = { step: 0, t0: 0, slot: tutSlot(), rallied: false };
  { const s = SLOTS[G.tut.slot]; camCentre(s[0], s[1] - 60); }
}
function restartMission() { if (G && G.tut) startTutorial(); else if (G && G.endless) startEndless(MAPSEED); else newGame(); }
function updTutorial() {
  const T = G.tut; if (!T) return;
  const S = TUT_STEPS[T.step]; if (!S) return;
  if (S.done()) { T.step++; T.t0 = G.t; AU.coin(); }
}
function drawTutorial() {
  const T = G.tut; if (!T) return; const S = TUT_STEPS[T.step]; if (!S) return;
  const lines = wrap(S.text, 560, 21), x = 340, y = 62, w = 600, h = 52 + lines.length * 22 + 40;
  panel(x, y, w, h, .98); ctx.fillStyle = '#3a6ab0'; ctx.fillRect(x + 2, y + 2, 4, h - 4);
  T_(`TRAINING  ·  STEP ${T.step + 1} OF ${TUT_STEPS.length}`, x + 18, y + 18, 16, '#90b8ff');
  lines.forEach((l, i) => T_(l, x + 18, y + 46 + i * 22, 21, '#f0e6c8', FU));
  button(x + w - 190, y + h - 40, 176, 32, 'SKIP TRAINING', () => goSelect(), 'tut_skip', 16, '#a8a088');
  if (S.next) button(x + 18, y + h - 40, 100, 32, 'NEXT', () => { T.step++; T.t0 = G.t; }, 'tut_next', 18, '#ffd84a');
  // pointer
  const a = S.at && S.at(); if (!a) return;
  const p = a.w ? [sX(a.w[0]), sY(a.w[1])] : a.s, bob = Math.sin(performance.now() / 160) * 6;
  if (p[0] < 0 || p[0] > LW || p[1] < 0 || p[1] > LH) return;
  ctx.save(); ctx.translate(p[0], p[1] - 40 + bob); ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = '#14130e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-12, 0); ctx.lineTo(-5, 0); ctx.lineTo(-5, -14); ctx.lineTo(5, -14); ctx.lineTo(5, 0); ctx.lineTo(12, 0); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  ctx.strokeStyle = `rgba(255,216,74,${.5 + .3 * Math.sin(performance.now() / 120)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[0], p[1], 30, 0, TAU); ctx.stroke();
}
function T_(s, x, y, size, col, font = FH) { T(s, x, y, size, col, 'left', font, 1); }
