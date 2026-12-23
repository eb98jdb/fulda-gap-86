// ---------------------------------------------------------------------------
// CREDITS AND LICENCES (James, 20 Dec): who made the game, and the open-source work it uses or was made with,
// with the notices their licences ask for. Opened from the title screen (ABOUT). The joke credits roll after the
// finale ends with the same real credits. The full licence texts ship beside the game as LICENSES.txt.
// ---------------------------------------------------------------------------
const ABOUT = [
  ['MADE BY', ['James Brown, with Claude (Anthropic).', 'Every sprite, tune and line of code is the game\'s own, and most sound effects are made by the game itself; the recorded ones are credited below.', 'The Christmas Day music is "In the Bleak Midwinter" by Gustav Holst (1906, out of copyright), in the game\'s own arrangement.']],
  ['FONTS', ['VT323 by Peter Hull. Copyright 2011, The VT323 Project Authors.', 'Black Ops One by James Grieshaber and Eben Sorkin. Copyright 2011-2012, Sorkin Type Co, with Reserved Font Names "Black Ops" and "Black Ops One".', 'Both are used under the SIL Open Font License, version 1.1 (scripts.sil.org/OFL).']],
  ['RADIO VOICES', ['Spoken by Kokoro-82M, an open-weight text-to-speech model by hexgrad, used under the Apache License, version 2.0 (apache.org/licenses/LICENSE-2.0).', 'Run with kokoro-onnx and ONNX Runtime; trimmed and encoded with FFmpeg and LAME.']],
  ['RECORDED SOUNDS', ['From Freesound (freesound.org), cut, filtered and looped for the game. Under Creative Commons Attribution (creativecommons.org/licenses/by/4.0 and /by/3.0): "UH-1 \"Huey\" Iroquois Helicopter" by OroborosNZ (CC BY 4.0); "Leopard 2A4 engine, throttle" by JoniHeinonen (CC BY 3.0); "Tank crew gunnery exercise audio" by Baelphazoar (CC BY 4.0); "Incoming Artillery" by bendodge (CC BY 3.0); "HLS273 Sirene Signal: Warnung" by dcf77 (CC BY 4.0); "Military exercise" by juskiddink (CC BY 4.0).',
    'In the public domain (CC0): recordings by Rmutt, TSP-Talk, Headphaze, greatmganga, craigsmith (USC Sunset Editorial library), DRFX, klangfabrik, FranklinRook1984, InMotionAudio, GryffDavid and qubodup (weapons from US government videos); the animals and birds by felix.blume, JosephSardin, Yuval, foxen10, tompallant, evsecrets, Rudmer_Rotteveel, EpicWizard, Kinoton, TRP, TheKingOfGeeks360, ken788, Jofae, csaszi, raoul_slayer, Garuda1982, bruno.auzet, Jaturo, Sacha.Julien, hoshisato, Defelozedd94, Soojay, Elanor1995 and v23; rain and thunder by kvgarlic; the foghorn by Elwood P. Dowd. Also: a heartbeat by InspectorJ and a printing press by Work With Sounds / Museum of Municipal Engineering (both CC BY 4.0); church bells by natalie (PDSounds), in the public domain; and, from US government video on DVIDS (public domain; no DoD endorsement implied), a Phalanx gun by Jesse Monford, Defense Media Activity - Navy Production, and LCAC hovercraft by Sgt. Ned Johnson, 1st Marine Division. From the overnight search: fires, snow, bricks and a rifle breech by Hssmusic, 32cheeseman32, Benboncan and beerbelly38 (CC BY 4.0); and in the public domain (CC0), florianreichelt, iliyabylich04, kyles, greyfeather, mshahen, crashoverride6, SamsterBirdies, bmacphail, Danjocross, LukaCafuka, JovianSounds and ReadeOnly, with a dive klaxon by the United States Navy. From the evening search: an explosion by CGEffex, a Chinook by Benboncan and a tractor by YleArkisto (CC BY 4.0), a freight train by Hazmattproductions (CC BY 3.0); and in the public domain (CC0), explosions by craigsmith and florianreichelt, a cockerel by Garuda1982 and freight trains by dendolder and felix.blume.']],
  ['MADE WITH', ['ESLint, Playwright, Chromium, Firefox and WebKit for checking and testing; Python, NumPy and Pillow for the tools. Built on GitHub, served through Cloudflare.']],
  ['THE WAR', ['A work of fiction. The units, places and equipment are real; the war of 1986, its events and its people are invented.']],
];
function drawAbout() {
  dim(); panel(140, 26, 1000, 668, .95);
  T('CREDITS AND LICENCES', 170, 64, 40, '#ffd84a', 'left', FH, 3);
  T(`${GAME_VERSION}  ·  build ${GAME_BUILD}`, 1110, 64, 18, '#a8a088', 'right');
  /* the text shrinks a step at a time until it all fits above the footer (the recorded-sound credits made it longer) */
  const height = sz => ABOUT.reduce((h, [, paras]) => h + sz + 4 + paras.reduce((n, p) => n + wrap(p, 930, sz).length * sz, 0) + sz * .55, 0);
  let sz = 22; while (sz > 15 && 108 + height(sz) > 626) sz--;
  let y = 108;
  for (const [h, paras] of ABOUT) {
    T(h, 170, y, sz, '#ff9a5a', 'left', FH, 1); y += sz + 4;
    for (const p of paras) for (const l of wrap(p, 930, sz)) { T(l, 170, y, sz, '#e8e0c8'); y += sz; }
    y += sz * .55;
  }
  T('Full licence texts: LICENSES.txt, beside the game.', 170, 662, 18, '#98a084');
  button(990, 630, 130, 48, 'BACK', () => titleInit('title'), 'ab_back', 24);
}
function startAbout() { AU.init(); SCREEN = 'about'; }
