"""The review zip (tools/review/zip_pack.py) carries the build number that is in the code, the commit, the built
game and no voice clips (ChatGPT review FG-07, 21 Dec: a pack said 147 while the code said 146)."""
import os, re, subprocess, sys, tempfile, zipfile
from fgpaths import ROOT
F = []
with tempfile.TemporaryDirectory() as d:
    z = os.path.join(d, 'pack.zip')
    r = subprocess.run([sys.executable, f'{ROOT}/tools/review/zip_pack.py', z], cwd=ROOT, capture_output=True, text=True)
    if r.returncode: F.append('zip_pack failed: ' + (r.stderr or r.stdout).strip()[-200:])
    else:
        Z = zipfile.ZipFile(z); names = Z.namelist(); notes = Z.read('fulda-gap-86/REVIEW_NOTES.md').decode()
        code = int(re.search(r'GAME_BUILD = (\d+)', Z.read('fulda-gap-86/src/09_ui.js').decode()).group(1))
        m = re.search(r'at build (\d+) \(commit (\w+)\)', notes)
        if not m: F.append('notes carry no build and commit')
        elif int(m.group(1)) != code: F.append(f'notes say build {m.group(1)}, the code says {code}')
        if 'fulda-gap-86/fulda-gap-86.html' not in names: F.append('no built game in the pack')
        if any(n.startswith('fulda-gap-86/voice/') for n in names): F.append('voice clips in the pack')
for f in F: print('  -', f)
print('PASS' if not F else 'FAIL'); sys.exit(1 if F else 0)
