#!/bin/bash
# Two versions of the game:
#   out/fulda-gap-86.html (+ out/fulda-gap-86-ipad.zip)   one self-contained page, no recorded radio voices
#   out/voices/ (+ out/fulda-gap-86-voices.zip)            the same game with recorded voices for every mission,
#                                                          loaded per mission from voice/*.js beside the page
cd "$(dirname "$0")"; export LC_ALL=C; mkdir -p out
B=$(grep -o "GAME_BUILD = [0-9]*" src/09_ui.js | grep -o "[0-9]*$")
page() {  # $1 = output file, $2 = 1 to include the voice runtime
  { cat src/head.html
    if [ "$2" != 1 ]; then echo "/* global VOX */  // recorded voices are only in the voices version; every use checks for them"; fi
    if [ "$2" = 1 ]; then echo "var VOX_PACKS = [$(ls voice/*.js 2>/dev/null | sed 's#voice/\(.*\)\.js#"\1"#' | paste -sd,)];"; fi
    if [ "$2" = 1 ]; then echo "var VOX_VER = {$(for f in voice/*.js; do n=$(basename "$f" .js); echo "\"$n\":\"$(sha1sum "$f" | cut -c1-10)\""; done | paste -sd,)};"; fi
    for f in src/0*.js; do
      if [ "$2" != 1 ] && [ "$f" = src/07pa_vox.js ]; then continue; fi
      echo "/* ==== $f ==== */"; cat "$f"; done
    cat src/foot.html; } > "$1"
}
page out/fulda-gap-86.html 0
echo built $(wc -c < out/fulda-gap-86.html) bytes
rm -rf out/voices; mkdir -p out/voices/voice; page out/voices/index.html 1; cp voice/*.js out/voices/voice/ 2>/dev/null
# extra pages served beside the game at fuldagap.cc (site/<name>/index.html -> https://fuldagap.cc/<name>/)
[ -d site ] && cp -r site/. out/voices/
echo voices build $(wc -c < out/voices/index.html) bytes, $(ls out/voices/voice | wc -l) packs, $(du -sk out/voices/voice | cut -f1) KB
# iPad / offline packages: the page plus a manifest, icons and an offline cache
python3 - "$B" <<'PY'
import sys, shutil, os
b = sys.argv[1]
def pack(src, d, zipname, voices):
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    shutil.copy(src, d + '/index.html')  # the game registers the offline cache itself when it finds the manifest beside it
    vs = sorted(os.listdir('out/voices/voice')) if voices else []
    if vs: shutil.copytree('out/voices/voice', d + '/voice')
    import hashlib
    ver = {v: hashlib.sha1(open('out/voices/voice/' + v, 'rb').read()).hexdigest()[:10] for v in vs}
    url = lambda v: f"'./voice/{v}?v={ver[v]}'"
    # only the shared packs go into the cache at install; each mission's pack is cached when it is first used (and the next one is fetched ahead)
    sw = open('pwa/sw.js').read().replace('__BUILD__', b).replace('__VOICE__', ','.join(url(v) for v in vs if v.startswith('common'))).replace('__VOICEALL__', ','.join(url(v) for v in vs))
    open(d + '/sw.js', 'w').write(sw)
    for f in ['manifest.webmanifest', 'README.txt', 'LICENSES.txt']: shutil.copy('pwa/' + f, d + '/' + f)
    for n in [180, 192, 512]: shutil.copy(f'assets/icon-{n}.png', f'{d}/icon-{n}.png')
    shutil.copy('assets/favicon.ico', d + '/favicon.ico')   # for browsers that ask the server for /favicon.ico
    if voices and os.path.isdir('site'): shutil.copytree('site', d, dirs_exist_ok=True)   # extra pages served beside the game (site/<name>/ -> fuldagap.cc/<name>/)
    shutil.make_archive(zipname, 'zip', d)
pack('out/fulda-gap-86.html', 'out/ipad', 'out/fulda-gap-86-ipad', False)
pack('out/voices/index.html', 'out/ipad-voices', 'out/fulda-gap-86-voices', True)
PY
echo ipad package build $B
