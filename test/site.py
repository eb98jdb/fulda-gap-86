"""Pages beside the game on fuldagap.cc (site/<name>/ copied into out/voices/, which the Unraid server serves):
Jo's birthday page at /joeyapples78/ (James, 20 Dec) is built, self-contained and links back to the game; the sound-check page
(/soundcheck.html, James, 22 Dec) is built, plays from inside itself, credits every clip and is in the server's zip; the heavy-upgrades
test edition (/heavy/, James, 28 Dec) is there, says it is a test, and keeps its own saved campaign."""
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
q = f'{ROOT}/out/voices/soundcheck.html'
if not os.path.exists(q): F.append('out/voices/soundcheck.html missing')
else:
    s = open(q, encoding='utf-8').read()
    n = s.count('<audio '); cr = s.count('<small>')
    if n < 100: F.append(f'sound-check page has only {n} clips')
    if 'src="http' in s: F.append('sound-check page loads audio or scripts from other sites')
    if cr != n: F.append(f'{n} clips but {cr} credit lines')
    if 'href="./"' not in s: F.append('sound-check page has no link back to the game')
h = f'{ROOT}/out/voices/heavy/index.html'   # the heavy-upgrades test edition at /heavy/ (James, 28 Dec): built by tools/test_edition.py on its own branch
if not os.path.exists(h): F.append('out/voices/heavy/index.html missing')
else:
    s = open(h, encoding='utf-8').read()
    if "const SAVE_KEY = 'fuldagap85_campaign_heavy'" not in s: F.append('the test edition writes to the live campaign')
    if 'HEAVY UPGRADES TEST' not in s: F.append('the test edition is not labelled as a test')
    if "'voice/'" in s.replace("'../voice/'", ''): F.append('the test edition looks for voice packs in its own folder')
u = f'{ROOT}/out/voices/units'   # the new units page at /units/ (James, 31 Dec: "check no info being included that shouldn't be")
if not os.path.exists(u + '/index.html'): F.append('out/voices/units/index.html missing')
else:
    s = open(u + '/index.html', encoding='utf-8').read()
    for w in ('James', 'Claude', 'claude', 'artifact', '/home/', '/mnt/', 'github.com/eb98', '@thebrown'):
        if w in s: F.append(f'units page says {w}')
    ext = [x for x in re.findall(r'(?:src|href)="(https?://[^"]+)"', s) + re.findall(r'url\((https?:[^)]+)', s) if 'creativecommons.org' not in x]
    if ext: F.append('units page loads from other sites: ' + ', '.join(ext[:3]))
    if 'href="../"' not in s: F.append('units page has no link back to the game')
    ids = re.findall(r"^\['(\w+)','", s, re.M)
    if len(ids) < 29: F.append(f'units page has only {len(ids)} units')
    for k in ids:
        for d in ('img/%s.webp', 'clip/%s.webp', 'clip/%s.mp4', 'snd/%s.mp3', 'vox/%s.mp3'):
            if k in ('support', 'heavy', 'allies', 'land', 'sea'): continue
            if not os.path.exists(f'{u}/{d % k}'): F.append('units page: no ' + d % k)
import zipfile
try:
    Z = zipfile.ZipFile(f'{ROOT}/out/fulda-gap-86-voices.zip').namelist()
    if 'joeyapples78/index.html' not in Z: F.append('page missing from fulda-gap-86-voices.zip (what the server installs)')
    if 'heavy/index.html' not in Z: F.append('heavy/index.html missing from fulda-gap-86-voices.zip')
    if 'units/index.html' not in Z: F.append('units/index.html missing from fulda-gap-86-voices.zip')
    if 'soundcheck.html' not in Z: F.append('soundcheck.html missing from fulda-gap-86-voices.zip')
except FileNotFoundError: F.append('no voices zip: build first')
wf = open(f'{ROOT}/.github/workflows/release.yml', encoding='utf-8').read()
if "'site/**'" not in wf: F.append('a change to site/ does not trigger a release, so it never reaches fuldagap.cc')
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
