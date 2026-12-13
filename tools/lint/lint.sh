#!/bin/bash
# Lint the game the way build.sh assembles it: once without the voice runtime (VOX is then only checked for),
# once with it. Run from anywhere: bash tools/lint/lint.sh   (needs `npm ci` once, for ESLint)
set -e
cd "$(dirname "$0")/../.."
W=$(mktemp -d)
{ echo "/* global VOX */"; for f in src/0*.js; do [ "$f" = src/07pa_vox.js ] && continue; echo "/* ==== $f ==== */"; cat "$f"; done; } > "$W/game.js"
{ echo "var VOX_PACKS = [], VOX_VER = {};"; for f in src/0*.js; do echo "/* ==== $f ==== */"; cat "$f"; done; } > "$W/game-voices.js"
cp tools/lint/eslint.config.mjs "$W/"
ln -s "$PWD/node_modules" "$W/node_modules"
( cd "$W" && npx --no-install eslint -c eslint.config.mjs game.js game-voices.js ) && echo "lint: clean"
rm -rf "$W"
