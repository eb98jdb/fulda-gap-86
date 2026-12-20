// ---------------------------------------------------------------------------
// CREDITS AND LICENCES (James, 20 Dec): who made the game, and the open-source work it uses or was made with,
// with the notices their licences ask for. Opened from the title screen (ABOUT). The joke credits roll after the
// finale ends with the same real credits. The full licence texts ship beside the game as LICENSES.txt.
// ---------------------------------------------------------------------------
const ABOUT = [
  ['MADE BY', ['James Brown, with Claude (Anthropic).', 'Every sprite, sound effect, tune and line of code is the game\'s own, drawn and played by the game itself.']],
  ['FONTS', ['VT323 by Peter Hull. Copyright 2011, The VT323 Project Authors.', 'Black Ops One by James Grieshaber and Eben Sorkin. Copyright 2011-2012, Sorkin Type Co, with Reserved Font Names "Black Ops" and "Black Ops One".', 'Both are used under the SIL Open Font License, version 1.1 (scripts.sil.org/OFL).']],
  ['RADIO VOICES', ['Spoken by Kokoro-82M, an open-weight text-to-speech model by hexgrad, used under the Apache License, version 2.0 (apache.org/licenses/LICENSE-2.0).', 'Run with kokoro-onnx and ONNX Runtime; trimmed and encoded with FFmpeg and LAME.']],
  ['MADE WITH', ['ESLint, Playwright, Chromium, Firefox and WebKit for checking and testing; Python, NumPy and Pillow for the tools. Built on GitHub, served through Cloudflare.']],
  ['THE WAR', ['A work of fiction. The units, places and equipment are real; the war of 1986, its events and its people are invented.']],
];
function drawAbout() {
  dim(); panel(140, 26, 1000, 668, .95);
  T('CREDITS AND LICENCES', 170, 64, 40, '#ffd84a', 'left', FH, 3);
  T(`${GAME_VERSION}  ·  build ${GAME_BUILD}`, 1110, 64, 18, '#a8a088', 'right');
  let y = 108;
  for (const [h, paras] of ABOUT) {
    T(h, 170, y, 22, '#ff9a5a', 'left', FH, 1); y += 26;
    for (const p of paras) for (const l of wrap(p, 930, 22)) { T(l, 170, y, 22, '#e8e0c8'); y += 22; }
    y += 12;
  }
  T('Full licence texts: LICENSES.txt, beside the game.', 170, 662, 18, '#98a084');
  button(990, 630, 130, 48, 'BACK', () => titleInit('title'), 'ab_back', 24);
}
function startAbout() { AU.init(); SCREEN = 'about'; }
