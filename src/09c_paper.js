const tankKills = () => ['t72', 't80', 't64', 'pt76', 'boss'].reduce((a, k) => a + (G.killsBy[k] || 0), 0);
// ---------------------------------------------------------------------------
// MISSION CODES, MEDALS and the NEWSPAPER FRONT PAGE
// ---------------------------------------------------------------------------
// a mission code pins down one exact battle: the mission and the layout seed. Share it and a friend gets the
// same roads, woods, positions and waves.
const missionCode = () => `${String(LV + 1).padStart(2, '0')}-${MAPSEED.toString(36).toUpperCase().padStart(4, '0')}`;
function enterCode() {
  let s; try { s = window.prompt('Enter a mission code (for example 07-K3F9):', ''); } catch (e) { s = null; }
  if (!s) return; const m = s.trim().toUpperCase().match(/^(\d{1,2})\s*-\s*([0-9A-Z]{1,6})$/);
  if (!m || +m[1] < 1 || +m[1] > LEVELS.length) { UI.codeMsg = { t: performance.now(), txt: 'That is not a valid mission code.' }; return; }
  const li = +m[1] - 1; if (!levelOpen(li)) { UI.codeMsg = { t: performance.now(), txt: `Mission ${li + 1} is not open yet. Win the missions before it first.` }; return; }
  loadLevel(li, parseInt(m[2], 36)); UI.fromCode = true; titleInit('brief');
}

// ------------------------------- medals ------------------------------------
const MEDALS = [
  { id: 'iron', name: 'Iron Line', desc: 'Win a mission without losing a single life', why: 'holding a mission without losing a single life', rib: ['#2a3a8a', '#e8e8e8', '#2a3a8a'], test: (r) => r === 'win' && G.lives >= 20 },
  { id: 'century', name: 'Century', desc: 'One position scores 100 kills in a single mission', why: 'a position scoring 100 kills in one mission', rib: ['#c8a030', '#2a2a2a', '#c8a030'], test: (r) => G.towers.some(t => (t.kills || 0) - (t.kills0 || 0) >= 100) },
  { id: 'devastator', name: 'Devastator', desc: 'Kill 10 or more with a single strike', why: 'killing 10 or more with a single strike', rib: ['#b02a1a', '#ffd84a', '#b02a1a'], test: () => G.bestStrike >= 10 },
  { id: 'tankbuster', name: 'Tank Buster', desc: 'Destroy 30 tanks in one mission', why: 'destroying 30 tanks in one mission', rib: ['#3a4a2a', '#c8c0a0', '#3a4a2a'], test: () => tankKills() >= 30 },
  { id: 'giant', name: 'Giant Killer', desc: 'Destroy a Soviet command vehicle', why: 'destroying a Soviet command vehicle', rib: ['#6a1a1a', '#e8e8e8', '#6a1a1a'], test: () => (G.killsBy.boss || 0) + (G.killsBy.bossCmd || 0) + (G.killsBy.bossSpot || 0) > 0 },
  { id: 'skies', name: 'Clear Skies', desc: 'Shoot down 5 aircraft in one mission', why: 'shooting down 5 aircraft in one mission', rib: ['#4a7ab0', '#e8e8e8', '#4a7ab0'], test: () => ['su25', 'su22', 'mig23', 'mig25', 'an12', 'tu95'].reduce((a, k) => a + (G.killsBy[k] || 0), 0) >= 5 },
  { id: 'canopy', name: 'Not One Landed', desc: 'Kill a whole stick of paratroopers before any of them land', why: 'wiping out a paratroop stick before it landed', rib: ['#6a8ab0', '#f0e6c8', '#6a8ab0'], test: () => (G.sticksWiped || 0) > 0 },
  { id: 'combined', name: 'Combined Arms', desc: 'Score kills with 8 different weapons in one mission', why: 'kills with 8 different weapons in one mission', rib: ['#2a6a3a', '#ffd84a', '#2a3a8a'], test: () => Object.keys(G.killsW || {}).length >= 8 },
  { id: 'shoestring', name: 'Shoestring', desc: 'Win a mission from 5 onwards, never holding more than 7 positions', why: 'winning with 7 positions or fewer', rib: ['#8a6a3a', '#3a2a1a', '#8a6a3a'], test: (r) => r === 'win' && LV >= 4 && Math.max(G.mostPos || 0, G.towers.length) <= 7   /* the most held at once: selling down at the end does not count */ },
  { id: 'eager', name: 'Eager Beaver', desc: 'Call five waves early in one mission', why: 'calling five waves early in one mission', rib: ['#e8a030', '#2a2a2a', '#e8a030'], test: () => (G.early || 0) >= 5 },
  { id: 'blizzard', name: 'Frostbite', desc: 'Win a mission that had a blizzard', why: 'winning through a blizzard', rib: ['#c8d8e8', '#4a6a8a', '#c8d8e8'], test: (r) => r === 'win' && (G.wxSeen || []).includes('blizzard') },
  { id: 'night', name: 'Night Owl', desc: 'Win a mission that had a night attack', why: 'winning through a night attack', rib: ['#1a1a3a', '#8a8ac8', '#1a1a3a'], test: (r) => r === 'win' && (G.wxSeen || []).includes('night') },
  { id: 'veteran', name: 'Old Hands', desc: 'A position reaches the top veterancy rank', why: 'raising a position to the top veterancy rank', rib: ['#5a3a6a', '#ffd84a', '#5a3a6a'], test: () => G.towers.some(t => (t.rank || 0) >= RANKS.length - 1) },
  { id: 'clean', name: 'Clean Hands', desc: 'Win a mission from 12 onwards without nuclear release', why: 'winning without a nuclear release', rib: ['#e8e8e8', '#3a8a4a', '#e8e8e8'], test: (r) => r === 'win' && LV >= 11 && !G.atomUsed },
  { id: 'shepherd', name: 'Good Shepherd', desc: 'Fly 10 civilians out by helicopter in one mission', why: 'flying 10 civilians out in one mission', rib: ['#ffc8a0', '#2a5a8a', '#ffc8a0'], test: () => (G.civSaved || 0) >= 10 },
  { id: 'mushroom', name: 'Release Authority', desc: 'Authorise a nuclear release', why: 'authorising a nuclear release', rib: ['#ffd84a', '#1a1a1a', '#ffd84a'], test: () => !!G.atomUsed },
  { id: 'engineer', name: 'Sapper', desc: 'Ditch two cross-country routes in one mission', why: 'ditching two cross-country routes in one mission', rib: ['#7a5a2a', '#c8a030', '#7a5a2a'], test: () => FLANKS.filter(f => f.ditched).length >= 2 },
  { id: 'code', name: 'Comrade in Arms', desc: 'Win a mission played from a mission code', why: 'winning a mission played from a mission code', rib: ['#2a8a8a', '#e8e8e8', '#2a8a8a'], test: (r) => r === 'win' && G.fromCode },
  { id: 'endless', name: 'Long Watch', desc: 'Hold 20 waves in Endless', why: 'holding 20 waves in Endless', rib: ['#3a3a3a', '#c83a2a', '#3a3a3a'], test: () => G.endless && (G.wave > 20 || G.wave === 20 && !G.spawning && !G.enemies.length) },
  { id: 'blackhorse', name: 'Blackhorse', desc: 'Win the final mission: the Rhine holds', why: 'holding the Rhine in the final mission', rib: ['#c8281e', '#ffd84a', '#1a1a1a'], test: (r) => r === 'win' && LV === LAST && !G.endless },
];
function awardMedals(r) {
  if (!G || G.tut) return []; PROGRESS.medals = PROGRESS.medals || {}; const got = [];
  for (const M of MEDALS) if (!PROGRESS.medals[M.id] && (G.endless ? M.id === 'endless' : M.id !== 'endless') && M.test(r)) { PROGRESS.medals[M.id] = { m: G.endless ? 'E' : LV + 1 }; got.push(M); }
  if (got.length) { saveProgress(PROGRESS); setTimeoutG(1.5, () => RADIO.say('cmd', `Decorations approved: ${got.map(m => m.name).join(', ')}.`, { col: '#ffd84a', pri: 2 })); for (const M of got) (G.medalPop = G.medalPop || []).push({ M, t: 0 }); if (got.length) medalFanfare(); }
  return (G.liveMedals || []).concat(got);   // everything earned this mission, during it or at the end
}
function ribbon(x, y, M, w = 54, h = 16, on = true) {
  ctx.save(); ctx.globalAlpha *= on ? 1 : .25; const n = M.rib.length, sw = w / (n * 2 - 1);
  for (let i = 0; i < n * 2 - 1; i++) { ctx.fillStyle = M.rib[i < n ? i : n * 2 - 2 - i]; ctx.fillRect(Math.round(x + i * sw), y, Math.ceil(sw), h); }
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1); ctx.restore();
}
function drawMedalCabinet() {
  ctx.fillStyle = 'rgba(4,6,3,.94)'; ctx.fillRect(0, 0, LW, LH); panel(120, 50, 1040, 620, .98);
  T('DECORATIONS', 150, 84, 32, '#ffd84a', 'left', FH, 2); const won = MEDALS.filter(M => PROGRESS.medals && PROGRESS.medals[M.id]).length; T(`${won} of ${MEDALS.length} awarded`, 1130, 86, 20, '#a8a088', 'right');
  const rows = Math.ceil(MEDALS.length / 2), RS = Math.min(58, Math.floor(530 / rows));   // ten rows must fit inside the panel
  MEDALS.forEach((M, i) => { const c = i % 2, r = Math.floor(i / 2), x = 150 + c * 500, y = 122 + r * RS, g = PROGRESS.medals && PROGRESS.medals[M.id];
    ribbon(x, y, M, 60, 18, !!g); T(M.name.toUpperCase(), x + 76, y + 6, 18, g ? '#ffd84a' : '#6a6a58', 'left', FH, 1);
    if (g) T(g.m === 'E' ? 'endless' : `mission ${g.m}`, x + 470, y + 6, 15, '#a8a088', 'right');                       // where it was won, on the name line
    T(M.desc, x + 76, y + 27, fitFont(M.desc, 400, 16, FU), g ? '#d8d0b8' : '#6a6a58'); });
  hitR(0, 0, LW, LH, () => { UI.medals = false; }, null, { id: 'medal_close' });
}

// ------------------------------ newspaper ----------------------------------
// the battlefield at the end of the mission, as a grainy halftone press photo
function pressPhoto() {
  const w = 300, h = 170, c = mkCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = true;
  if (HD.cur) { const on = HD.on; HD.on = false; try { renderWorld(); } finally { HD.on = on; } }   /* zoomed in, the full-size picture is out of date: draw it once for the photographer */
  x.drawImage(pbuf, camX() / 2 + (vw() / 2 - w * .8) / 2, camY() / 2 + (vh() / 2 - h * .8) / 2, w * .8, h * .8, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = (y * w + i) * 4, l = (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255, cl = clamp((l - .12) * 1.5, 0, 1), dot = ((i % 3) + (y % 3) * 3 + .5) / 9 > cl ? 34 : 232; d[k] = dot; d[k + 1] = dot - 4; d[k + 2] = dot - 12; }
  x.putImageData(id, 0, 0); return c;
}
function makePaper(r) {
  let head2 = null, date2 = null;
  const L = LEVELS[LV], place = (G.endless ? 'FULDA' : L.name.toUpperCase()), nuke = !!G.atomUsed;
  const ph = newsPhase(G.endless ? 15 : LV).name, win = r === 'win';
  const head = G.endless ? `BLACKHORSE HELD ${Math.max(0, G.wave - (win ? 0 : 1))} WAVES` : win
    ? (LV === LAST ? 'THE RHINE HOLDS' : nuke ? `NUCLEAR STRIKE AS ${place} HOLDS` : G.tsarRes ? `THE LINE HOLDS UNDER THE BOMB AT ${place}` : LV === 14 ? 'FRANKFURT SAVED ON CHRISTMAS EVE' : LV === 0 ? 'WAR: BORDER UNDER ATTACK' : pick([`BLACKHORSE HOLDS AT ${place}`, `SOVIET THRUST HALTED AT ${place}`, `${place}: THE LINE HOLDS`, `${place} STANDS FIRM`, `CAVALRY BLUNTS SOVIET ATTACK AT ${place}`, `RED ARMY STOPPED COLD AT ${place}`, `"WE HELD": CAVALRY STAND AT ${place}`]))
    : nuke ? `NUCLEAR WEAPON USED AS ${place} FALLS` : NEWS_LOSS[ph].head(place);
  const top = G.towers.slice().sort((a, b) => (b.kills || 0) - (a.kills || 0))[0], tanks = tankKills();
  // parse '28 SEPTEMBER 1986' by hand: Date() parsing of month names differs between browsers (Safari gives Invalid Date)
  const date = G.endless ? 'Late December 1986' : (() => { const M = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'], m = /^(\d+) (\w+) (\d+)$/.exec(L.date || ''), mi = m ? M.indexOf(m[2].toUpperCase()) : -1; if (mi < 0) return L.date; const dt = new Date(Date.UTC(+m[3], mi, +m[1] + 1, 12));   /* the paper comes out the morning after the battle */ return isNaN(dt) ? L.date : dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); })();
  const sub = r === 'win' ? `${G.kills} enemy destroyed${tanks ? `, ${tanks} of them tanks` : ''} · ${20 - G.lives ? (20 - G.lives === 1 ? '1 life' : 20 - G.lives + ' lives') + ' lost' : 'not one vehicle got through'}` : `Cavalry falls back after ${plu(G.wave, 'wave')} · ${G.kills} enemy destroyed`;
  const span = typeof isNightMission === 'function' && isNightMission() ? 'night' : 'day', dl = `${(G.endless ? 'FULDA GAP' : place)}, West Germany —`;
  const p1 = r === 'win' ? pick([
    `${dl} Troopers of the 11th Armored Cavalry Regiment held their ground yesterday against wave after wave of Soviet armour, destroying ${G.kills} vehicles and men in fighting that lasted all ${span}.`,
    `${dl} The Blackhorse held. After a ${span} of fighting that witnesses called the fiercest of the war so far, ${G.kills} Soviet vehicles and men lay wrecked along the roads, and the line was where it had been at dawn.`,
    `${dl} Soviet commanders threw ${G.wave > 1 ? plu(G.wave, 'wave') : 'everything they had'} at the 11th Armored Cavalry yesterday. ${G.lives >= 20 ? 'Not one broke through the main line' : 'The main line held'}, and ${G.kills} of the attackers were destroyed.`,
  ]) : pick([
    `${dl} The 11th Armored Cavalry was forced back yesterday after Soviet columns broke through its positions. ${G.kills} enemy were destroyed before the line gave way.`,
    `${dl} After a ${span} of fighting the cavalry's positions were overrun and the survivors pulled back to the west. They took ${G.kills} of the enemy with them.`,
  ]);
  const p2 = top && top.kills ? `The heaviest fighting fell on ${towerCall(top)}, ${/^(M\d|[AEIO8])/.test(towerName(top)) ? 'an' : 'a'} ${towerName(top)} crew credited with ${plu(top.kills, 'kill')}. ${newsQuote()}` : `Officers declined to name the units involved. ${newsQuote()}`;
  // lead, the campaign story (or the defeat), what happened, then the trooper's quote
  const body = [p1].concat(G.endless ? [] : [win ? MISSION_STORY[LV] : typeof NEWS_LOSS[ph].para === 'function' ? NEWS_LOSS[ph].para(place) : NEWS_LOSS[ph].para]).concat(newsEvents(r)).concat([p2]);
  if (body.length < 4) body.push('Refugees continued to stream west along the roads behind the front.');
  if (G.opa) {   // mission 1A has its own front page
    const O = G.opa; head2 = win ? (O.dead ? 'OP ALPHA LOST AS BORDER LINE HOLDS' : 'OP ALPHA HOLDS AS WAR BEGINS') : 'CAVALRY DRIVEN OFF THE BORDER AT POINT ALPHA';
    date2 = '1 OCTOBER 1986'; body.splice(1, 1, win ? `The war came first to Point Alpha. Through the dawn the watchtower above Rasdorf called fire onto the columns pouring over the border${O.dead ? ', until Soviet guns brought it down' : ', and at nightfall it was still standing'}. The covering force now falls back to the Rasdorf crossroads.` : 'Soviet armour overran the observation post at Point Alpha in the first hours of the war.');
  }
  G.paper = { head: head2 || head, sub, date: date2 || date, body, loss: !win, side: newsSidebar(r), inside: newsInside(), medals: G.newMedals || [], chart: newsChart(G.endless ? 90 : newsDay() + 1), trivia: newsTrivia(), photo: pressPhoto(), caption: r === 'win' ? `The battlefield ${(G.endless ? 'at Fulda' : 'near ' + (L.at || (L.names ? L.names[0] : place)))} after the fighting.` : 'Smoke rises over abandoned positions.', closed: false, t: 0, code: G.endless ? '' : missionCode() };
}
function drawNewspaper() {
  const P = G.paper; if (!P.snd) { P.snd = true; AU.press(); } P.t += 1 / 60; const s = Math.min(1, P.t * 3), x0 = 190, y0 = 30, W = 900, H = 660;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, LW, LH);
  ctx.save(); ctx.translate(LW / 2, LH / 2); ctx.rotate((-1.6 + (1 - s) * 30) * Math.PI / 180); ctx.scale(.4 + .6 * s, .4 + .6 * s); ctx.translate(-LW / 2, -LH / 2);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x0 + 10, y0 + 12, W, H); ctx.fillStyle = '#ece5cf'; ctx.fillRect(x0, y0, W, H);
  const SER = "Georgia, 'Times New Roman', serif", ink = '#1c1a16', tx = (t, x, y, sz, opt = {}) => { ctx.font = `${opt.b ? 'bold ' : ''}${opt.i ? 'italic ' : ''}${sz}px ${SER}`; ctx.fillStyle = opt.c || ink; ctx.textAlign = opt.a || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, x, y); };
  const wrapS = (t, w, sz, b) => { ctx.font = `${b ? 'bold ' : ''}${sz}px ${SER}`; const out = []; let l = ''; for (const wd of t.split(' ')) { const tt = l ? l + ' ' + wd : wd; if (ctx.measureText(tt).width > w && l) { out.push(l); l = wd; } else l = tt; } if (l) out.push(l); return out; };
  tx('THE EUROPEAN SENTINEL', x0 + W / 2, y0 + 62, 50, { b: true, a: 'center' });
  ctx.fillStyle = ink; ctx.fillRect(x0 + 24, y0 + 76, W - 48, 3); ctx.fillRect(x0 + 24, y0 + 104, W - 48, 1);
  tx(P.loss ? 'LATE EXTRA · SPECIAL EDITION' : 'OVERSEAS EDITION', x0 + 28, y0 + 96, 14, { b: true, c: P.loss ? '#a8201a' : ink }); tx(P.date, x0 + W / 2, y0 + 96, 15, { a: 'center', i: true }); tx('25¢', x0 + W - 28, y0 + 96, 15, { a: 'right', b: true });
  // the headline: one line if it will go at 34px or more, otherwise two
  let hs = 46; ctx.font = `bold ${hs}px ${SER}`; while (hs > 34 && ctx.measureText(P.head).width > W - 60) { hs -= 2; ctx.font = `bold ${hs}px ${SER}`; }
  const hl = wrapS(P.head, W - 60, hs, true); hl.forEach((l, i) => tx(l, x0 + W / 2, y0 + 152 + i * (hs + 2), hs, { b: true, a: 'center', c: P.loss ? '#7a1410' : ink }));
  const hy = y0 + 152 + (hl.length - 1) * (hs + 2); tx(P.sub, x0 + W / 2, hy + 32, 19, { a: 'center', i: true });
  ctx.fillRect(x0 + 24, hy + 46, W - 48, 1);
  // photo, left
  const py = hy + 60; ctx.drawImage(P.photo, x0 + 28, py, 330, 187); ctx.strokeStyle = ink; ctx.strokeRect(x0 + 28.5, py + .5, 329, 186);
  wrapS(P.caption, 330, 13).forEach((l, i) => tx(l, x0 + 28, py + 204 + i * 15, 13, { i: true }));
  // body text: two columns on the right, whole paragraphs only, most newsworthy first
  const bot = y0 + H - 70, colH = clamp(bot - py - 118, 170, 270), LH2 = 18;
  const cols = [[x0 + 378, 240], [x0 + 634, 240]], cap = Math.floor(colH / LH2); let ci = 0, row = 0;
  for (const para of P.body) {
    const ls = wrapS(para, 240, 15); const left = (cap - row) + (ci === 0 ? cap : 0); if (ls.length > left) continue;
    for (const l of ls) { if (row >= cap) { ci++; row = 0; } tx(l, cols[ci][0], py + 14 + row * LH2, 15); row++; }
    if (row < cap) row++; else { ci++; row = 0; } if (ci > 1) break;
  }
  // ELSEWHERE ON THE FRONT: the rest of the war, in a box under the columns
  const sy = py + colH + 6, sh = bot - sy; ctx.strokeRect(x0 + 378.5, sy + .5, 496, sh);
  tx('ELSEWHERE ON THE FRONT', x0 + 390, sy + 19, 14, { b: true }); let ly = sy + 38;
  for (const line of P.side || []) { const k = line.indexOf(':'), lab = line.slice(0, k + 1), rest = line.slice(k + 1).trim(); ctx.font = `bold 13px ${SER}`; const lw = ctx.measureText(lab + ' ').width; const ws = wrapS(rest, 472 - lw, 13); if (ly + (ws.length - 1) * 15 > sy + sh - 6) break; tx(lab, x0 + 390, ly, 13, { b: true }); ws.forEach((l, i) => tx(l, x0 + 390 + (i ? 0 : lw), ly + i * 15, 13)); ly += ws.length * 15 + 4; }
  // decorations box and the inside-pages strip
  const by = py + 214, nm = Math.min(3, P.medals.length), bh = Math.min(y0 + H - 70 - by, 40 + Math.max(1, nm) * 30); ctx.strokeRect(x0 + 28.5, by + .5, 330, bh); tx('DECORATIONS', x0 + 40, by + 20, 15, { b: true });
  if (P.medals.length) P.medals.slice(0, 3).forEach((M, i) => { const yy = by + 30 + i * 30; ribbon(x0 + 40, yy + 2, M, 40, 12); tx(M.name, x0 + 90, yy + 11, 14, { b: true }); let fs = 12; const d = 'For ' + (M.why || M.desc.charAt(0).toLowerCase() + M.desc.slice(1)); ctx.font = `italic ${fs}px ${SER}`; while (fs > 10 && ctx.measureText(d).width > 256) { fs -= .5; ctx.font = `italic ${fs}px ${SER}`; } let s = d; while (ctx.measureText(s).width > 256 && s.length > 8) s = s.slice(0, -2); tx(s === d ? s : s.trimEnd() + '…', x0 + 90, yy + 25, fs, { i: true }); });
  if (P.medals.length > 3) tx(`and ${P.medals.length - 3} more`, x0 + 346, by + 20, 12, { i: true, a: 'right' });
  else if (!P.medals.length) tx('No new awards announced.', x0 + 40, by + 42, 14, { i: true });   // only when there really are none
  { const ty = by + bh + 8, th = y0 + H - 70 - ty;   /* the 1986 box: this week's No. 1 and a fact from the year */
    if (th >= 34 && P.chart) { ctx.strokeRect(x0 + 28.5, ty + .5, 330, th); tx('1986', x0 + 40, ty + 18, 14, { b: true });
      let fs = 12; ctx.font = `italic ${fs}px ${SER}`; while (fs > 9.5 && ctx.measureText(P.chart).width > 262) { fs -= .5; ctx.font = `italic ${fs}px ${SER}`; } tx(P.chart, x0 + 82, ty + 18, fs, { i: true });
      if (th >= 50 && P.trivia) {   /* only a fact that fits whole: if this paper's will not, the next one along that does */
        const room = Math.floor((th - 26) / 14), fit = t => wrapS('Did you know? ' + t, 306, 12).length <= room;
        if (P.triviaFit === undefined) { const i0 = Math.max(0, NEWS_TRIVIA.indexOf(P.trivia)); P.triviaFit = null; for (let k = 0; k < NEWS_TRIVIA.length; k++) { const t = NEWS_TRIVIA[(i0 + k) % NEWS_TRIVIA.length]; if (fit(t)) { P.triviaFit = t; break; } } }
        if (P.triviaFit) { let yy = ty + 36; for (const l of wrapS('Did you know? ' + P.triviaFit, 306, 12)) { tx(l, x0 + 40, yy, 12); yy += 14; } } } } }
  ctx.fillRect(x0 + 24, y0 + H - 62, W - 48, 2);
  { let items = (P.inside && P.inside.length ? P.inside : ['VHS or Betamax? The debate rages, p.22']).slice(), str = '', fs = 14;
    for (;;) { str = 'INSIDE:  ' + items.join('  ·  '); ctx.font = `italic ${fs}px ${SER}`; if (ctx.measureText(str).width <= W - 56) break; if (fs > 12) fs--; else if (items.length > 1) items.pop(); else break; }
    tx(str, x0 + W / 2, y0 + H - 38, fs, { a: 'center', i: true }); }
  if (P.code) tx(`Mission code ${P.code}`, x0 + W - 28, y0 + H - 16, 13, { a: 'right', c: '#5a5448' });
  ctx.restore();
  if (P.t > .6) T(UI.touch ? 'tap to put the paper down' : 'click to put the paper down', LW / 2, LH - 14, 18, '#e8e0c8', 'center', FU, 2);
  hitR(0, 0, LW, LH, () => { if (G && G.paper && G.paper.t > .4) G.paper.closed = true; }, null, { id: 'paper' });
}

// ---- decorations announced the moment they are earned. Medals that depend on winning are announced on the end screen ----
function medalFanfare() { for (const [f, d] of [[392, 0], [523, .13], [659, .26], [784, .42], [659, .62], [784, .74]]) AU.tone({ wave: 'triangle', f, dec: d > .5 ? .7 : .35, gain: .085, delay: d, rev: .4, pri: true }); }
function updMedalsLive(dt) {
  if (!G || G.tut || SCREEN !== 'play' || G.over) return;
  G.medalScan = (G.medalScan || 0) - dt; if (G.medalScan > 0) return; G.medalScan = .5;
  PROGRESS.medals = PROGRESS.medals || {};
  for (const M of MEDALS) {
    if (PROGRESS.medals[M.id] || (G.endless ? M.id !== 'endless' : M.id === 'endless')) continue;
    let ok = false; try { ok = M.test('live'); } catch (e) { ok = false; }
    if (!ok) continue;
    PROGRESS.medals[M.id] = { m: G.endless ? 'E' : LV + 1 }; saveProgress(PROGRESS);
    (G.liveMedals = G.liveMedals || []).push(M); (G.medalPop = G.medalPop || []).push({ M, t: 0 }); medalFanfare();
    RADIO.say('cmd', `Decoration approved: ${M.name}, for ${M.why || M.desc}.`, { col: '#ffd84a', pri: 2 });
  }
}
const MEDAL_POP = { dur: 5.5, w: 600, h: 92 };
function drawMedalPop() {
  const Q = G && G.medalPop; if (!Q || !Q.length) return;
  const now = performance.now() / 1000, p = Q[0]; if (p.last === undefined) p.last = now; p.t += Math.min(.1, now - p.last); p.last = now;
  if (p.t > MEDAL_POP.dur) { Q.shift(); return; }
  const M = p.M, w = MEDAL_POP.w, h = MEDAL_POP.h + (wrap('Awarded for ' + (M.why || M.desc), w - 130, 17).length > 1 ? 19 : 0), a = clamp(Math.min(p.t / .35, (MEDAL_POP.dur - p.t) / .5), 0, 1), x = SCREEN === 'play' ? (LW - w) / 2 : 388, y = (SCREEN === 'play' ? (G.banner && G.boss && G.boss.alive ? 130 : 112) : 4) - (1 - a) * 20;   // on the end screens it sits above the results panel, clear of the HUD at top left   // on the end screens it sits above the results panel
  ctx.save(); ctx.globalAlpha = a;
  panel(x, y, w, h, 1);
  const fl = clamp(1 - p.t / .8, 0, 1); if (fl > 0) { ctx.fillStyle = `rgba(255,216,74,${(fl * .35).toFixed(2)})`; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); }   // the flash as it arrives
  ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ribbon(x + 22, y + 16, M, 70, 22);                                                                  // ribbon bar
  ctx.fillStyle = '#c8a030'; ctx.beginPath(); ctx.arc(x + 57, y + 62, 15, 0, TAU); ctx.fill();       // the medal itself
  ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(x + 57, y + 62, 11, 0, TAU); ctx.fill();
  icon(ICONS.star, x + 57, y + 62, 1.5);
  const tx0 = x + 112, tw = w - 130;
  T('DECORATION AWARDED', tx0, y + 26, 15, '#ffd84a', 'left', FH, 1);
  T(M.name.toUpperCase(), tx0, y + 54, fitFont(M.name.toUpperCase(), tw, 28, FH), '#f0e6c8', 'left', FH, 2);
  const L = wrap('Awarded for ' + (M.why || M.desc.charAt(0).toLowerCase() + M.desc.slice(1)), tw, 17).slice(0, 2); L.forEach((l, i) => T(l, tx0, y + 78 + i * 19, 17, '#d8d0b0', 'left', FU, 1));
  if (Q.length > 1) T(`+${Q.length - 1} more`, x + w - 14, y + 26, 14, '#a8a088', 'right');
  ctx.restore();
}
