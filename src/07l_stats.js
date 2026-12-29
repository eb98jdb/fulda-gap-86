// ---------------------------------------------------------------------------
// CAMPAIGN STATISTICS: tracked through every mission and saved with progress,
// for the after-action report at the end of the campaign.
// ---------------------------------------------------------------------------
const STRIKE_N = { a10: 'A-10 Thunderbolt II', b52: 'B-52 Arc Light', f111: 'F-111 Aardvark', tornado: 'RAF Tornado', f19: 'F-19 Ghostrider', b1: 'B-1B nuclear strike', ac130: 'AC-130 Spectre', apache: 'AH-1F Cobra', f15: 'Fighter cover', jeep: 'Jeep (M60 and TOW)', ah64: 'AH-64 Apache', f4: 'F-4 Phantom firebombs', harrier: 'AV-8B Harrier', gb: 'Green Berets', partisan: 'Partisans', fo: 'Forward observers', sas: 'SAS trooper', fac: 'Forward air controller', opa: 'OP Alpha battery', navy: 'Naval gunfire', m198: 'M198 howitzer', sniper: 'US snipers', tsar: 'Tsar Bomba' };
const strikeName = s => s.spr === 'tornado' ? STRIKE_N.tornado : s.ah64 ? STRIKE_N.ah64 : STRIKE_N[s.k] || s.k;
function weaponName(b) {
  if (!b) return 'Other';
  if (b.mine) return 'Minefields';
  if (b.strike) return strikeName(b.strike);
  if (b.type === 'para') return 'Paratroopers';
  if (b.type && TDEF[b.type]) return b.branch && TDEF[b.type].br && TDEF[b.type].br[b.branch] ? TDEF[b.type].br[b.branch].name : TDEF[b.type].name;
  if (b.num !== undefined && b.hp !== undefined) return STRIKE_N.jeep;
  return 'Other';
}
function statKill(e) { const w = weaponName(e.by); G.killsW = G.killsW || {}; G.killsW[w] = (G.killsW[w] || 0) + 1; }
/* damage (James, 23 Dec): the strength really knocked off an enemy, after armour, counted per weapon, per enemy type and on the position */
function statDamage(by, type, d) {
  if (!(d > 0)) return; const w = weaponName(by), W = G.dmgW || (G.dmgW = {}), B = G.dmgBy || (G.dmgBy = {}); W[w] = (W[w] || 0) + d; B[type] = (B[type] || 0) + d; G.dmgAll = (G.dmgAll || 0) + d;
  if (by && !by.mine && !by.strike) by.dealt = (by.dealt || 0) + d; const z = dzOf(by); if (z) z.dealt = (z.dealt || 0) + d;
}
/* the Drop Zone whose specialist did it, or called it in (James, 28 Dec: "credit it to the drop Zone"). The tables by weapon still name the weapon */
function dzOf(b) { return (b && (b.strike ? b.strike.dz : b.dz)) || null; }
const REP = { dmg: false };   // what both after-action reports count: kills, or damage
const fmtDmg = n => n < 1000 ? String(Math.round(n)) : n < 99950 ? (n / 1000).toFixed(1) + 'k' : n < 999500 ? Math.round(n / 1000) + 'k' : (n / 1e6).toFixed(2) + 'M';
/* the KILLS / DAMAGE switch: two halves, the one in use lit */
function repToggle(x, y, w, h) {
  [['KILLS', false], ['DAMAGE', true]].forEach(([l, d], i) => { const bx = x + i * w / 2; button(bx, y, w / 2, h, l, () => { REP.dmg = d; }, d ? 'rep_dmg' : 'rep_kills', 18, REP.dmg === d ? '#ffd84a' : '#8a8a74'); if (REP.dmg === d) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(bx + 8, y + h - 6, w / 2 - 16, 3); } });
}
function statCombo(k) {
  G.combos = G.combos || []; const src = k.src && k.src.k ? strikeName(k.src) : k.src && k.src.mine ? 'Minefields' : k.src && k.src.type ? weaponName(k.src) : 'Strike';
  G.combos.push({ n: k.n, src });
}
function campaignStats() {
  const C = PROGRESS.cs || (PROGRESS.cs = csNew());
  return C;
}
// fold this mission's numbers into the campaign record (wins and losses both count; practice lessons and endless don't)
function statRecord(r) {
  if (!G || G.tut || G.endless || G.statDone) return; G.statDone = true;
  const C = campaignStats(), add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  C.played++; if (r === 'win') C.won++; else C.lost++;
  C.kills += G.kills; for (const k in G.killsBy) add(C.killsBy, k, G.killsBy[k]); for (const k in G.killsW || {}) add(C.killsW, k, G.killsW[k]);
  C.dmg = (C.dmg || 0) + Math.round(G.dmgAll || 0); C.dmgN = (C.dmgN || 0) + 1; C.dmgW = C.dmgW || {}; C.dmgBy = C.dmgBy || {}; C.calls = C.calls || {}; C.favD = C.favD || [];
  for (const k in G.dmgW || {}) add(C.dmgW, k, Math.round(G.dmgW[k])); for (const k in G.dmgBy || {}) add(C.dmgBy, k, Math.round(G.dmgBy[k])); for (const k in G.callN || {}) add(C.calls, k, G.callN[k]);
  for (const k in G.builtN || {}) add(C.built, k, G.builtN[k]); for (const k in G.abilN || {}) add(C.abil, k, G.abilN[k]);
  for (const c of G.combos || []) { C.combos++; C.comboKills += c.n; if (!C.best || c.n > C.best.n) C.best = { n: c.n, src: c.src, m: LV + 1 }; }
  C.livesLost += 20 - G.lives; C.secs += Math.round(G.t); if (G.atomUsed) C.nukes++;
  for (const t of G.towers.concat(G.sold || [], G.lostPos || [])) if ((t.kills || 0) > 0 || t.dealt > 0) { const f = { call: towerCall(t), name: towerName(t), kills: t.kills || 0, dealt: Math.round(t.dealt || 0), rank: RANKS[t.rank || 0].name, m: LV + 1 }; if (f.kills) C.fav.push(f); if (f.dealt) C.favD.push(f); }
  C.fav.sort((a, b) => b.kills - a.kills); C.fav = C.fav.slice(0, 12); C.favD.sort((a, b) => b.dealt - a.dealt); C.favD = C.favD.slice(0, 12);
  C.missions[LV] = { kills: G.kills, lives: G.lives, r };
  saveProgress(PROGRESS);
}
// ---------------------------------------------------------------------------
// the report itself: four panels of the campaign, opened from the finale or the title screen
function drawCampaignReport() {
  const C = campaignStats(); dim(); panel(40, 20, 1200, 680, .97);
  T('CAMPAIGN AFTER-ACTION REPORT', 64, 52, 34, '#ffd84a', 'left', FH, 2);
  T(`11th Armored Cavalry Regiment  ·  ${C.played} mission${C.played === 1 ? '' : 's'} fought, ${C.won} won  ·  ${plu(Math.round(C.secs / 60), 'minute')} in the line`, 64, 84, 20, '#a8a088', 'left');
  repToggle(960, 32, 244, 44); const D = REP.dmg, dW = C.dmgW || {}, dB = C.dmgBy || {};
  const col = (x, y, title) => { T(title, x, y, 18, '#90b8ff', 'left', FH, 1); ctx.fillStyle = 'rgba(144,184,255,.35)'; ctx.fillRect(x, y + 12, 540, 1); };
  const bars = (x, y, rows, max, colr) => rows.forEach(([lab, n, sub], i) => { const yy = y + i * 24; T(lab, x, yy, 18, '#f0e6c8'); const bw = 200 * n / Math.max(1, max); ctx.fillStyle = colr; ctx.fillRect(x + 250, yy - 7, bw, 12); T((D ? fmtDmg(n) : String(n)) + (sub || ''), x + 258 + bw, yy, 17, '#d8d0b8'); });
  // headline numbers
  const big = [D ? ['DAMAGE DONE', fmtDmg(C.dmg || 0)] : ['ENEMY DESTROYED', C.kills], ['STRIKE COMBOS', C.combos], ['LIVES LOST', C.livesLost], ['NUCLEAR RELEASES', C.nukes]];
  big.forEach(([l, n], i) => { const x = 64 + i * 290; panel(x, 104, 270, 64, .9); T(l, x + 16, 120, 14, '#a8a088', 'left', FH, 1); T(String(n), x + 16, 148, 32, i === 2 ? '#ff8a6a' : '#ffd84a', 'left', FH, 2); });
  // weapons
  col(64, 194, D ? 'DAMAGE BY WEAPON' : 'KILLS BY WEAPON');
  const W = Object.entries(D ? dW : C.killsW).sort((a, b) => b[1] - a[1]).slice(0, 9); bars(64, 228, W.map(([k, n]) => [STRIKE_N[k] || k, n, `  (${Math.round(n / Math.max(1, D ? C.dmg : C.kills) * 100)}%)`]), W.length ? W[0][1] : 1, '#c8a850');
  // units destroyed
  col(660, 194, D ? 'DAMAGE BY ENEMY TYPE' : 'ENEMY DESTROYED BY TYPE');
  const KB = D ? dB : C.killsBy, K = KILL_ORDER.filter(k => KB[k]).map(k => [SOVJET[k] ? SOVJET[k].name.split(' "')[0] : k === 'an12' ? 'An-12 transport' : k === 'tu95' ? 'Tu-95 Bear' : EDEF[k] ? EDEF[k].name : k, KB[k]]).sort((a, b) => b[1] - a[1]).slice(0, 9);
  bars(660, 228, K, K.length ? K[0][1] : 1, '#c86a50');
  // favourites
  col(64, 466, 'FAVOURITE UNITS');
  const fav = (D ? C.favD || [] : C.fav).slice(0, 5); fav.forEach((f, i) => { const yy = 500 + i * 24; T(`${f.call}`, 64, yy, 18, '#ffd84a', 'left', FH, 1); T(`${f.name} · ${f.rank} · mission ${f.m}`, 200, yy, 17, '#d8d0b8'); T(D ? fmtDmg(f.dealt) : plu(f.kills, 'kill'), 600, yy, 18, '#f0e6c8', 'right'); });
  const B = Object.entries(C.built).sort((a, b) => b[1] - a[1])[0], A = Object.entries(Object.keys(C.calls || {}).length ? C.calls : C.abil).sort((a, b) => b[1] - a[1])[0];
  T(`Most built: ${B ? TDEF[B[0]].name + ' (' + B[1] + ')' : 'none'}    Favourite call-in: ${A ? (ABIL[A[0]] ? ABIL[A[0]].name : A[0]) + ' (' + A[1] + ')' : 'none'}`, 64, 628, 17, '#a8b090');
  if (D && (C.dmgN || 0) < C.played) T(`Damage counted in ${C.dmgN || 0} of ${plu(C.played, 'mission')}: it began with this version`, 64, 656, 16, '#8a8a74');
  // combos
  col(660, 466, 'COMBOS');
  const lines = [C.best ? `Best single strike: ${C.best.n} kills with the ${C.best.src}, mission ${C.best.m}` : 'No multi-kill strikes recorded yet', `${plu(C.combos, 'strike')} killed three or more at once: ${C.comboKills} kills in all`, C.kills ? `${Math.round(C.comboKills / C.kills * 100)}% of all kills came from combo strikes` : ''];
  lines.forEach((l, i) => T(l, 660, 500 + i * 26, 18, i === 0 ? '#ffd84a' : '#d8d0b8'));
  const rate = C.played ? Math.round(C.kills / C.played) : 0; T(`Average ${plu(rate, 'kill')} a mission  ·  ${plu(C.lost, 'mission')} lost and fought again`, 660, 590, 17, '#a8b090');
  button(850, 636, 180, 48, 'MEDALS', () => { UI.medals = true; }, 'rep_med', 22);
  if (UI.medals) { drawMedalCabinet(); return; }
  button(1040, 636, 180, 48, SCREEN === 'report' && FIN.fromFinale ? 'CREDITS' : 'BACK', () => { if (FIN.fromFinale) startCredits(); else titleInit('title'); }, 'rep_back', 22);
}
