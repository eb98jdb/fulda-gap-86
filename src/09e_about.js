// ---------------------------------------------------------------------------
// CREDITS AND LICENCES (James, 20 Dec): who made the game, and the open-source work it uses or was made with,
// with the notices their licences ask for. Opened from the title screen (ABOUT). The joke credits roll after the
// finale ends with the same real credits. The full licence texts ship beside the game as LICENSES.txt.
// ---------------------------------------------------------------------------
const ABOUT = [
  ['MADE BY', ['James Brown, with Claude (Anthropic).', 'Every sprite, tune and line of code is the game\'s own, and most sound effects are made by the game itself; the recorded ones are credited on the next pages.', 'The Christmas music is "In the Bleak Midwinter" by Gustav Holst (1906, out of copyright), in the game\'s own arrangement.']],
  ['FONTS', ['VT323 by Peter Hull. Copyright 2011, The VT323 Project Authors.', 'Black Ops One by James Grieshaber and Eben Sorkin. Copyright 2011-2012, Sorkin Type Co, with Reserved Font Names "Black Ops" and "Black Ops One".', 'Both are used under the SIL Open Font License, version 1.1 (scripts.sil.org/OFL).']],
  ['RADIO VOICES', ['Spoken by Kokoro-82M, an open-weight text-to-speech model by hexgrad, used under the Apache License, version 2.0 (apache.org/licenses/LICENSE-2.0).', 'Run with kokoro-onnx and ONNX Runtime; trimmed and encoded with FFmpeg and LAME.']],
  ['RECORDED SOUNDS, WITH ATTRIBUTION', ['Mostly from Freesound (freesound.org), cut, filtered and looped for the game, under Creative Commons Attribution (creativecommons.org/licenses/by/4.0 and /by/3.0).',
    'CC BY 4.0: "UH-1 \"Huey\" Iroquois Helicopter" by OroborosNZ; "Tank crew gunnery exercise audio" by Baelphazoar; "HLS273 Sirene Signal: Warnung" by dcf77; "Military exercise" by juskiddink; a heartbeat and ballast tanks by InspectorJ; a printing press by Work With Sounds / Museum of Municipal Engineering; fires, snow, bricks and a rifle breech by Hssmusic, 32cheeseman32, Benboncan and beerbelly38; an explosion by CGEffex; a Chinook and a parachute by Benboncan; a tractor by YleArkisto; an An-2 by ycbcr; a Chieftain crushing a car by nicStage; a nuclear rumble by GowlerMusic; ammunition boxes by JakLocke.',
    'CC BY 3.0: "Leopard 2A4 engine, throttle" by JoniHeinonen; "Incoming Artillery" by bendodge; a freight train by Hazmattproductions; "Torpedo launch" by jobro.']],
  ['MADE WITH', ['ESLint, Playwright, Chromium, Firefox and WebKit for checking and testing; Python, NumPy and Pillow for the tools. Built on GitHub, served through Cloudflare, whose Web Analytics counts the visits to fuldagap.cc.']],
  ['THE WAR', ['A work of fiction. The units, places and equipment are real; the war of 1986, its events and its people are invented.']],
  ['RECORDED SOUNDS, PUBLIC DOMAIN', ['Weapons and effects (CC0): Rmutt, TSP-Talk, Headphaze, greatmganga, craigsmith (USC Sunset Editorial library), DRFX, klangfabrik, FranklinRook1984, InMotionAudio, GryffDavid, qubodup (weapons from US government videos), florianreichelt, iliyabylich04, kyles, greyfeather, mshahen, crashoverride6, SamsterBirdies, Drummered64, phonoflora, bmacphail, Danjocross, LukaCafuka, JovianSounds, ReadeOnly, editoredr401 (a Tornado over Germany), Ali_6868 (digging), LeMudCrab (Drozd), Nox_Sound (the V-80), Qvantor (sonar), Sclolex (propellers), and for the support units JeffWojo, scivirus, tommy_mooney, Filmscore, Fission9 and hnhnh.',
    'Animals and birds (CC0): felix.blume, JosephSardin, Yuval, foxen10, tompallant, evsecrets, Rudmer_Rotteveel, EpicWizard, Kinoton, TRP, TheKingOfGeeks360, ken788, Jofae, csaszi, raoul_slayer, Garuda1982, bruno.auzet, Jaturo, Sacha.Julien, hoshisato, Defelozedd94, Soojay, Elanor1995 and v23.',
    'Also: rain and thunder by kvgarlic; the foghorn by Elwood P. Dowd; freight trains by dendolder and felix.blume; church bells by natalie (PDSounds); a dive klaxon by the United States Navy.',
    'From US government video on DVIDS (no DoD endorsement implied): a Phalanx gun by Jesse Monford, Defense Media Activity - Navy Production, and LCAC hovercraft by Sgt. Ned Johnson, 1st Marine Division, and a B-1B bomber by Senior Airman Timothy Kirchner, Secretary of the Air Force Public Affairs (heard for the Soviet bombers), an OH-58D Kiowa by Sgt. 1st Class Eric Pahon, 82nd Combat Aviation Brigade, and a destroyer\'s 5-inch gun by Petty Officer 1st Class Nikita Custer, US Navy.']],
];
// The text is laid out in pages at one readable size (James, 23 Dec: it had been shrunk to fit one page until the last
// lines ran into each other). A section that will not fit on what is left of a page starts the next one.
const ABT = { page: 0, sz: 22, lh: 24, top: 112, bottom: 612, w: 930 };
function aboutPages() {
  const pages = [[]]; let y = ABT.top; const turn = () => { pages.push([]); y = ABT.top; };
  for (const [h, paras] of ABOUT) {
    const P = paras.map(p => wrap(p, ABT.w, ABT.sz)), tall = 30 + P.reduce((n, L) => n + L.length * ABT.lh + 8, 0) - 8;
    if (y > ABT.top && y + tall > ABT.bottom) turn();
    pages[pages.length - 1].push({ h, y }); y += 30;
    for (const L of P) { for (const l of L) { if (y + ABT.lh > ABT.bottom) turn(); pages[pages.length - 1].push({ l, y }); y += ABT.lh; } y += 8; }
    y += 14;
  }
  return pages;
}
function drawAbout() {
  dim(); panel(140, 26, 1000, 668, .95);
  T('CREDITS AND LICENCES', 170, 64, 40, '#ffd84a', 'left', FH, 3);
  T(`${GAME_VERSION}  ·  build ${GAME_BUILD}`, 1110, 64, 18, '#a8a088', 'right');
  const P = aboutPages(); ABT.page = clamp(ABT.page, 0, P.length - 1);
  for (const o of P[ABT.page]) if (o.h) T(o.h, 170, o.y, 22, '#ff9a5a', 'left', FH, 1); else T(o.l, 170, o.y, ABT.sz, '#e8e0c8');
  T('Full licence texts: LICENSES.txt, beside the game.', 170, 654, 18, '#98a084');
  if (ABT.page > 0) button(586, 630, 130, 48, 'PREVIOUS', () => aboutTurn(-1), 'ab_prev', 18);
  T(`${ABT.page + 1} / ${P.length}`, 762, 654, 22, '#a8a088', 'center');
  if (ABT.page < P.length - 1) button(808, 630, 130, 48, 'NEXT', () => aboutTurn(1), 'ab_next', 24);
  button(990, 630, 130, 48, 'BACK', () => titleInit('title'), 'ab_back', 24);
}
function aboutTurn(d) { ABT.page = clamp(ABT.page + d, 0, aboutPages().length - 1); }
function startAbout() { AU.init(); ABT.page = 0; SCREEN = 'about'; }
