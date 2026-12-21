"""Pages beside the game on fuldagap.cc (site/<name>/ copied into out/voices/, which the Unraid server serves):
Jo's birthday page at /joeyapples78/ (James, 20 Dec) is built, self-contained and links back to the game."""
import os, re, sys
from fgpaths import ROOT
F = []
p = f'{ROOT}/out/voices/joeyapples78/index.html'
if not os.path.exists(p): F.append('out/voices/joeyapples78/index.html missing: build.sh does not copy site/')
else:
    s = open(p, encoding='utf-8').read()
    if 'Happy Birthday' not in s or 'Jo' not in s: F.append('dedication missing')
    if 'Cold War-ness possible' not in s: F.append('thank-you message missing')
    if 'href="../"' not in s: F.append('no link back to the game')
    ext = [u for u in re.findall(r'(?:src|href)="(https?://[^"]+)"', s)]
    if ext: F.append('loads from other sites: ' + ', '.join(ext[:3]))
import zipfile
try:
    if 'joeyapples78/index.html' not in zipfile.ZipFile(f'{ROOT}/out/fulda-gap-86-voices.zip').namelist(): F.append('page missing from fulda-gap-86-voices.zip (what the server installs)')
except FileNotFoundError: F.append('no voices zip: build first')
wf = open(f'{ROOT}/.github/workflows/release.yml', encoding='utf-8').read()
if "'site/**'" not in wf: F.append('a change to site/ does not trigger a release, so it never reaches fuldagap.cc')
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
