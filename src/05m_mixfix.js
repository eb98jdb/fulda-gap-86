// ---------------------------------------------------------------------------
// MIX FIX (James, 28 Dec: "Ship the sound mix fix"), from the 28 Dec sound review, which measured every sound in the
// game: a building coming down was as loud as the battleship firing, the battleship sat 3 dB from clipping, and the
// tank gun, heard more than almost anything, was quieter than an ordinary shell landing. Each is scaled as a whole
// (recording and the synthesised layer under it) through _trim, after every file that redefines it. The farm
// animals, which were louder than a tank gun close up, are turned down in 06fa_animalsfx.js. test/loudness.py
// holds the new balance.
// ---------------------------------------------------------------------------
const MIX_FIX = {
  collapse: .4,   // -8 dB
  big16: .63,     // -4 dB
  tankgun: 1.41,  // +3 dB
};
(() => {
  const trim = (fn, k) => function (...a) { const p = this._trim; this._trim = p * k; try { return fn.apply(this, a); } finally { this._trim = p; } };
  for (const [k, m] of Object.entries(MIX_FIX)) if (typeof AU[k] === 'function') AU[k] = trim(AU[k], m);
})();
