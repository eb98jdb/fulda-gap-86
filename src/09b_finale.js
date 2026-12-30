// ---------------------------------------------------------------------------
// FINALE: after Frankfurt holds, a sunrise over the Federal Republic, then the
// credits roll. Pixel art painted at 320×180 and blown up 4× for that 1986 look.
// ---------------------------------------------------------------------------
const FIN = { t: 0, cv: null, bg: null, ct: 0 };
function startFinale() { FIN.t = 0; FIN.lt = 0; FIN.bg = null; SCREEN = 'finale'; UI.aar = false; AU.horn && AU.horn(); }
function startCredits() { FIN.ct = 0; FIN.fromFinale = false; SCREEN = 'credits'; }

// static backdrop: dithered synthwave sky, the Frankfurt skyline, a town of gables and a church spire
function finaleBG() {
  const W = 320, H = 180, sk = new PM(W, H), pm = new PM(W, H), HZ = 118;
  const sky = ['#140826', '#1e0a36', '#2c0c46', '#4a1258', '#6e1a66', '#9a2a6a', '#c8406a', '#f0645a', '#ff8a48', '#ffb048'];
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {
    const f = Math.pow(y / HZ, 1.25) * (sky.length - 1), i = Math.floor(f), fr = f - i, b = BAYER[(y & 3) * 4 + (x & 3)];
    sk.d[y * W + x] = hexc(sky[Math.min(sky.length - 1, i + (fr > b ? 1 : 0))]);
  }
  for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) sk.d[y * W + x] = hexc('#1a0a24');
  const sil = hexc('#1a0a24'), sil2 = hexc('#2a1036'), win = hexc('#ffd860'), win2 = hexc('#ff9a48');
  // far hills
  for (let x = 0; x < W; x++) { const h = 6 + Math.round(4 * Math.sin(x / 23) + 3 * Math.sin(x / 9 + 2)); for (let y = HZ - h; y < HZ + 2; y++) pm.set(x, y, sil2); }
  // Frankfurt skyline: Europaturm, the cathedral tower, Silberturm and the twin bank towers
  const lit = (x0, y0, w, h, p) => { for (let y = y0 + 2; y < y0 + h - 1; y += 3) for (let x = x0 + 1; x < x0 + w - 1; x += 2) if (hash2(x, y, 7) < p) pm.set(x, y, hash2(x, y, 9) < .7 ? win : win2); };
  pm.rect(52, 58, 3, 60, sil); pm.rect(49, 66, 9, 5, sil); pm.rect(50, 64, 7, 2, sil); pm.set(53, 52, sil); pm.rect(53, 53, 1, 5, sil); pm.set(53, 50, hexc('#ff3030'));   // TV tower with its red light
  pm.rect(96, 82, 10, 36, sil); pm.rect(98, 74, 6, 8, sil); pm.rect(100, 64, 2, 10, sil); pm.set(101, 62, sil); for (let k = 0; k < 4; k++) pm.set(97 + k * 3, 81, sil);              // Kaiserdom spire
  pm.rect(222, 72, 14, 46, sil); pm.rect(223, 70, 12, 2, sil); lit(222, 72, 14, 46, .22);                                                                                 // Silberturm
  for (const [x0, top] of [[246, 60], [262, 64]]) { pm.rect(x0, top, 12, 118 - top, sil); for (let k = 0; k < 6; k++) pm.rect(x0 + k * 2, top - 6 + k, 2, 6 - k, sil); lit(x0, top, 12, 118 - top, .25); } // twin towers
  pm.rect(180, 88, 18, 30, sil); lit(180, 88, 18, 30, .2); pm.rect(284, 84, 16, 34, sil); lit(284, 84, 16, 34, .18); pm.rect(130, 92, 14, 26, sil); lit(130, 92, 14, 26, .2);
  // town of gabled houses and a church with an onion spire
  let x = 0; const TOWN = HZ + 14; pm.rect(0, TOWN - 2, W, H - TOWN + 2, sil);
  while (x < W) {
    const w = 10 + Math.floor(hash2(x, 1, 3) * 10), h = 8 + Math.floor(hash2(x, 2, 3) * 8), c = hash2(x, 4, 3) < .5 ? sil : sil2;
    pm.rect(x, TOWN - h, w, h + 30, c); for (let k = 0; k < w / 2; k++) pm.rect(x + k, TOWN - h - k, w - 2 * k, 1, c);
    for (let yy = TOWN - h + 3; yy < TOWN; yy += 4) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (hash2(xx, yy, 11) < .45) { pm.set(xx, yy, win); pm.set(xx + 1, yy, win); }
    x += w + (hash2(x, 5, 3) < .3 ? 3 : 0);
  }
  const cx = 150; pm.rect(cx, TOWN - 34, 8, 40, sil); pm.ell(cx + 4, TOWN - 37, 4, 4, sil); pm.rect(cx + 3, TOWN - 46, 2, 7, sil); pm.set(cx + 4, TOWN - 48, sil); pm.set(cx + 3, TOWN - 47, sil); pm.set(cx + 5, TOWN - 47, sil); // church
  pm.set(cx + 4, TOWN - 24, win); pm.set(cx + 4, TOWN - 23, win);
  // foreground hill with a magenta rim of light
  for (let x2 = 0; x2 < W; x2++) { const top = 150 + Math.round(5 * Math.sin(x2 / 40) + 2 * Math.sin(x2 / 13)); for (let y = top; y < H; y++) pm.set(x2, y, y === top ? hexc('#c8407a') : y === top + 1 ? hexc('#5a1a46') : hexc('#100616')); }
  return { sky: sk.canvas(), fg: pm.canvas() };
}
function drawFinaleScene(c, t) {
  if (!FIN.bg) FIN.bg = finaleBG();
  c.drawImage(FIN.bg.sky, 0, 0);
  // stars
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash2(i, 1, 21) * 320), y = Math.floor(hash2(i, 2, 21) * 50); if (Math.sin(t * 2 + i) > -.3) { c.fillStyle = Math.sin(t * 3 + i * 2) > .8 ? '#ffffff' : '#c8a8ff'; c.fillRect(x, y, 1, 1); } }
  // the striped synthwave sun, rising behind the skyline
  const sy = 120 - Math.min(1, t / 6) * 26, R = 30;
  c.save(); c.beginPath(); c.rect(0, 0, 320, 118); c.clip();
  for (let y = -R; y <= R; y++) {
    const yy = Math.round(sy + y), hw = Math.round(Math.sqrt(R * R - y * y)); if (yy >= 118) continue;
    const gap = y > -4 && ((y + Math.floor(t * 6)) % 7 + 7) % 7 < Math.max(1, Math.round((y + 4) / 8)); if (gap) continue;
    const k = (y + R) / (2 * R); c.fillStyle = k < .35 ? '#fff27a' : k < .6 ? '#ffc24a' : k < .8 ? '#ff8a3a' : '#ff5a4a'; c.fillRect(160 - hw, yy, hw * 2, 1);
  }
  c.restore();
  { const g = c.createRadialGradient(160, sy, 4, 160, sy, 70); g.addColorStop(0, 'rgba(255,200,120,.35)'); g.addColorStop(1, 'rgba(255,120,120,0)'); c.fillStyle = g; c.fillRect(80, sy - 70, 160, 140); }   // glow
  c.drawImage(FIN.bg.fg, 0, 0);   // skyline and town in front of the sun
  // birds
  for (let i = 0; i < 5; i++) { const x = ((t * 14 + i * 47) % 380) - 30, y = 40 + i * 7 + Math.sin(t + i) * 3, f = Math.sin(t * 8 + i) > 0 ? 1 : 0; c.fillStyle = '#1a0a24'; c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x) - 1, Math.round(y) - f, 1, 1); c.fillRect(Math.round(x) + 1, Math.round(y) - f, 1, 1); }
  // searchlights sweeping from the town, celebrating
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [bx, ph] of [[70, 0], [270, 2]]) { const a = -Math.PI / 2 + Math.sin(t * .6 + ph) * .5; c.fillStyle = 'rgba(120,200,255,.07)'; c.beginPath(); c.moveTo(bx, 134); c.lineTo(bx + Math.cos(a - .05) * 220, 134 + Math.sin(a - .05) * 220); c.lineTo(bx + Math.cos(a + .05) * 220, 134 + Math.sin(a + .05) * 220); c.fill(); }
  c.restore();
  // M1 Abrams on the hill, crew stood up in the hatch waving
  const tx = 34, ty = 146; c.fillStyle = '#0a0410';
  c.fillRect(tx, ty, 40, 6); c.fillRect(tx + 2, ty + 6, 36, 4); c.fillRect(tx + 10, ty - 5, 20, 5); c.fillRect(tx + 30, ty - 3, 22, 2); c.fillRect(tx + 16, ty - 8, 4, 3);
  c.fillStyle = '#c8407a'; c.fillRect(tx, ty, 40, 1); c.fillRect(tx + 10, ty - 5, 20, 1); c.fillRect(tx + 30, ty - 3, 22, 1);
  c.fillStyle = '#0a0410'; const wv = Math.sin(t * 6) > 0 ? 1 : 0; c.fillRect(tx + 17, ty - 11, 2, 3); c.fillRect(tx + 19, ty - 13 + wv, 1, 3);
  // family on the hill, waving
  for (const [fx, h, ph] of [[112, 12, 0], [118, 8, 1], [124, 11, 2], [130, 7, 3]]) { const fy = 152; c.fillStyle = '#0a0410'; c.fillRect(fx, fy - h, 3, h); c.fillRect(fx, fy - h - 3, 3, 3); const up = Math.sin(t * 5 + ph) > 0; c.fillRect(fx + 3, fy - h - (up ? 4 : 1), 1, 4); }
  // the flag of the Federal Republic, waving on its pole
  const px = 236, py = 112; c.fillStyle = '#0a0410'; c.fillRect(px, py, 2, 42); c.fillStyle = '#ffd860'; c.fillRect(px, py - 1, 2, 1);
  const cols = ['#101010', '#dd1e1e', '#ffce00'];
  for (let x = 0; x < 30; x++) { const off = Math.round(Math.sin(t * 4 - x * .35) * (x / 30) * 3); for (let b = 0; b < 3; b++) { c.fillStyle = cols[b]; c.fillRect(px + 2 + x, py + 1 + b * 6 + off, 1, 6); } }
}
function chromeTitle(text, x, y, size) {
  ctx.save(); ctx.font = `${size}px ${FH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a0a24'; ctx.fillText(text, x + 5, y + 6);
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#9ad8ff'); g.addColorStop(.5, '#2a3a8a'); g.addColorStop(.55, '#ff7ad0'); g.addColorStop(1, '#ffe8a0');
  ctx.fillStyle = g; ctx.fillText(text, x, y); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.strokeText(text, x, y); ctx.restore();
}
function drawFinale() {
  const now = performance.now(), dt = Math.min(.05, (now - (FIN.lt || now)) / 1000); FIN.lt = now; FIN.t += dt; const t = FIN.t;
  if (!FIN.cv) { FIN.cv = mkCanvas(320, 180); }
  const c = FIN.cv.getContext('2d'); c.imageSmoothingEnabled = false; drawFinaleScene(c, t);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(FIN.cv, 0, 0, LW, LH);
  for (let y = 0; y < LH; y += 4) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, y, LW, 2); }   // scanlines
  ctx.restore();
  const a1 = clamp((t - .8) / 1.2, 0, 1); ctx.globalAlpha = a1; chromeTitle('THE LINE HELD', LW / 2, 86, 92); ctx.globalAlpha = 1;
  if (t > 2.6) {
    const msg = 'Because of your efforts, the people of the Federal Republic of Germany are safe from the Soviet Menace.', n = Math.floor((t - 2.6) * 34), L = wrap(msg, 900, 30);
    ctx.fillStyle = 'rgba(16,6,26,.72)'; ctx.fillRect(170, 160, 940, 40 + L.length * 34); ctx.strokeStyle = '#ff7ad0'; ctx.lineWidth = 2; ctx.strokeRect(170.5, 160.5, 939, 39 + L.length * 34);
    let left = n; L.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; T(s, LW / 2, 186 + i * 34, 30, '#f0f0ff', 'center', FU, 2); });
  }
  if (t > 7.2) { const fl = t < 7.8 ? Math.floor(t * 20) % 2 : 1; if (fl) { ctx.save(); ctx.font = `64px ${FH}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#300'; ctx.fillText('FOR NOW.', LW / 2 + 4, 634); ctx.fillStyle = '#ff2a2a'; ctx.fillText('FOR NOW.', LW / 2, 630); ctx.restore(); } }
  if (t > 9.5 && Math.floor(t * 2) % 2) T(UI.touch ? 'tap to continue' : 'click to continue', LW / 2, 694, 22, '#ffd0f0', 'center', FU, 2);
  hitR(0, 0, LW, LH, () => { if (FIN.t > 2) { FIN.fromFinale = true; SCREEN = 'report'; } }, null, { id: 'fin' });
}

// ------------------------------- credits ---------------------------------------
const CREDITS = [
  ['FULDA GAP \'86', '@title'], ['HOLD THE LINE', '@sub'], ['', ''],
  ['EXECUTIVE PRODUCER', 'Chad "The Chadster" Kowalski'],
  ['PRODUCER', 'Brandi Lynn Sparkles'],
  ['DIRECTED BY', 'Brock Hammersmith III'],
  ['LEAD GAME DESIGNER', 'Rusty Steele'],
  ['ADDITIONAL DESIGN', 'Trent Maverick', 'Candi Kincaid'],
  ['LEAD PROGRAMMER', 'Chip "Bitwise" Lazer'],
  ['PROGRAMMING', 'Todd Thrasher', 'Stacy Moonbeam', 'Kip Danger'],
  ['PIXEL ART DIRECTOR', 'Misty Starr'],
  ['PIXEL ARTISTS', 'Lance Diamond', 'Tammy Jo Hollister', 'Randy "Rad" Rodriguez'],
  ['TANK SPRITES', 'Buck Stallion'],
  ['EXPLOSIONS', 'Dirk Thunderbolt'],
  ['MORE EXPLOSIONS', 'Dirk Thunderbolt'],
  ['SYNTHESIZER, KEYTAR AND SAXOPHONE', 'Jet Johnson'],
  ['GATED REVERB SNARE', 'Ace McCoy'],
  ['RADIO VOICES', 'Duke Rockwell', 'Crystal Ventura', 'Bubba Earl Washington Jr.'],
  ['BRITISH ACCENT COACH', 'Nigel'],
  ['MILITARY ADVISER (RETIRED, MOSTLY)', 'Col. Rex Powers'],
  ['TANK WRANGLER', 'Hank "Treads" Dudley'],
  ['HELICOPTER STUNT COORDINATOR', 'Cody Blaze'],
  ['MULLET CONSULTANT', 'Skip Jenkins'],
  ['HAIRSPRAY SUPERVISOR', 'Bambi Tremaine'],
  ['NEON LIGHTING', 'Sonny Vegas'],
  ['VHS TAPE OPERATOR', 'Biff Ramirez'],
  ['ARCADE CABINET TESTERS', 'Joey Pizzarelli', 'Dustin Funk', 'Kimberly "Kimmy" Chang', 'Ricky Bobbins'],
  ['CATERING', 'Pizza Rolls, Inc.'],
  ['LEGAL', 'William "Bill" Billingsley, Esq.'],
  ['', ''],
  ['NO SOVIET TANKS WERE HARMED', 'in the making of this game'],
  ['', '(that is a lie)'],
  ['', ''],
  ['ACTUALLY MADE BY', 'James Brown', 'with Claude (Anthropic)'],   /* the real credits (20 Dec; see ABOUT in 09e_about.js) */
  ['FONTS', 'VT323 by Peter Hull', 'Black Ops One by James Grieshaber and Eben Sorkin', 'SIL Open Font License 1.1'],
  ['RADIO VOICES (REALLY)', 'Kokoro-82M by hexgrad', 'Apache License 2.0'],
  ['RECORDED SOUNDS', 'From Freesound, under CC BY:', 'OroborosNZ, JoniHeinonen, Baelphazoar,', 'bendodge, dcf77 and juskiddink', 'and in the public domain:', 'Rmutt, TSP-Talk, Headphaze, greatmganga,', 'craigsmith, DRFX, qubodup,', 'klangfabrik, FranklinRook1984,', 'InMotionAudio and GryffDavid,', 'and the animals and birds by', 'felix.blume, JosephSardin, Yuval,', 'foxen10, tompallant, evsecrets,', 'Rudmer_Rotteveel, EpicWizard, Kinoton,', 'TRP, TheKingOfGeeks360, ken788, Jofae,', 'csaszi, raoul_slayer, Garuda1982,', 'bruno.auzet, Jaturo, Sacha.Julien,', 'hoshisato, Defelozedd94, Soojay,', 'Elanor1995 and v23,', 'kvgarlic, Elwood P. Dowd, InspectorJ,', 'Work With Sounds, natalie (PDSounds),', 'and US government video (DVIDS):', 'Jesse Monford, Ned Johnson,', 'and Hssmusic, Benboncan, beerbelly38,', '32cheeseman32 (CC BY), florianreichelt,', 'iliyabylich04, kyles, greyfeather, mshahen,', 'crashoverride6, SamsterBirdies, bmacphail,', 'Danjocross, LukaCafuka, JovianSounds,', 'ReadeOnly, the United States Navy,', 'CGEffex, YleArkisto (CC BY),', 'Hazmattproductions (CC BY), dendolder,', 'felix.blume, editoredr401, Ali_6868,', 'ycbcr, nicStage, Sclolex', 'and GowlerMusic (CC BY)'],
  ['', ''],
  ['SPECIAL THANKS', 'Our moms', 'The 11th Armored Cavalry Regiment', 'The people of the Federal Republic of Germany', 'And YOU, Commander'],
  ['', ''], ['', ''],
  ['THE END', '@end'],
  ['', '?'],
];
function drawCredits() {
  const now = performance.now(), dt = Math.min(.05, (now - (FIN.lt || now)) / 1000); FIN.lt = now; FIN.ct += dt; const t = FIN.ct;
  ctx.fillStyle = '#08020e'; ctx.fillRect(0, 0, LW, LH);
  // starfield and a scrolling neon grid floor
  for (let i = 0; i < 90; i++) { const x = hash2(i, 3, 5) * LW, y = (hash2(i, 4, 5) * LH * .62 + t * (4 + hash2(i, 6, 5) * 8)) % (LH * .62); ctx.fillStyle = hash2(i, 7, 5) < .3 ? '#ff9ae0' : '#c8d8ff'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
  const HZ = LH * .64; ctx.fillStyle = '#2a0a3a'; ctx.fillRect(0, HZ, LW, LH - HZ);
  ctx.strokeStyle = 'rgba(255,90,200,.7)'; ctx.lineWidth = 2;
  for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(LW / 2 + i * 30, HZ); ctx.lineTo(LW / 2 + i * 260, LH); ctx.stroke(); }
  for (let k = 0; k < 10; k++) { const f = ((k + (t * .8) % 1) / 10), y = HZ + Math.pow(f, 2.2) * (LH - HZ); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(LW, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,120,60,.9)'; ctx.fillRect(0, HZ - 2, LW, 3);
  // the roll
  let y = LH + 40 - t * 52;
  for (const [role, ...names] of CREDITS) {
    if (names[0] === '@title') { if (y > -120 && y < LH + 120) chromeTitle(role, LW / 2, y, 84); y += 90; continue; }
    if (names[0] === '@sub') { if (y > -60 && y < LH + 60) T(role, LW / 2, y, 40, '#ff4a6a', 'center', FH, 3); y += 70; continue; }
    if (names[0] === '@end') { if (y > -120 && y < LH + 120) chromeTitle(role, LW / 2, y, 96); y += 90; continue; }
    if (role) { if (y > -40 && y < LH + 40) T(role, LW / 2, y, 22, '#ff7ad0', 'center', FH, 2); y += 32; }
    for (const n of names) { if (y > -40 && y < LH + 40) T(n, LW / 2, y, 34, '#e8f4ff', 'center', FU, 2); y += 36; }
    y += 30;
  }
  const done = y < LH * .45;
  T(done ? (UI.touch ? 'tap to return to the title' : 'click to return to the title') : (UI.touch ? 'tap to skip' : 'click to skip'), LW - 20, LH - 20, 18, done && Math.floor(t * 2) % 2 ? '#ffd0f0' : '#8a6a9a', 'right', FU, 1);
  hitR(0, 0, LW, LH, () => { if (FIN.ct > .5) titleInit('title'); }, null, { id: 'cred' });
}
