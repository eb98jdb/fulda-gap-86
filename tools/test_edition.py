#!/usr/bin/env python3
"""Turns this branch's voices build into a test page served beside the live game: site/<name>/index.html -> fuldagap.cc/<name>/ (James, 28 Dec).
Build first (./build.sh), then:  python3 tools/test_edition.py heavy "HEAVY UPGRADES TEST" [folder to write to, default site/]

The page is the whole game in one file. It borrows the live game's voice packs (../voice/), carries any pack the live game does not have inside
itself, keeps its own saved campaign (copied from the live one the first time it is opened), counts no visits and never installs itself offline."""
import os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); name, label = sys.argv[1], sys.argv[2]; out = os.path.join(sys.argv[3] if len(sys.argv) > 3 else R + '/site', name)
OWN = ['common16', 'common17']   # packs that only this edition has
s = open(R + '/out/voices/index.html', encoding='utf-8').read()


def sub(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit(f'expected {n} of {a[:60]!r}, found {s.count(a)}')
    s = s.replace(a, b)


sub("const SAVE_KEY = 'fuldagap85_campaign';", f"const SAVE_KEY = 'fuldagap85_campaign_{name}';\n/* test edition: its own campaign, starting from a copy of the live one, which it never writes to */\ntry {{ if (localStorage.getItem(SAVE_KEY) === null) {{ const live = localStorage.getItem('fuldagap85_campaign'); if (live) localStorage.setItem(SAVE_KEY, live); }} }} catch (e) {{ }}")
sub("const GAME_VERSION = 'v1.7.0'", f"const GAME_VERSION = '{label}'")
# the release that carries this page is one build on from the code it is made from (release.yml), so the page shows that number
b = int(re.search(r'GAME_BUILD = (\d+);', s).group(1)); sub(f'GAME_BUILD = {b};', f'GAME_BUILD = {b + 1};')
sub("s.src = 'voice/'", "s.src = '../voice/'"); sub("fetch('voice/'", "fetch('../voice/'")
sub("due: host => /^(www\\.)?fuldagap\\.cc$/.test(host)", "due: host => false")
sub("fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' })", "Promise.resolve({ ok: false })")
sub('href="icon-180.png"', 'href="../icon-180.png"')
sub("<title>Fulda Gap '86", f"<meta name=\"robots\" content=\"noindex\">\n<title>{label} · Fulda Gap '86")
for p in OWN:
    s, n = re.subn(rf',?"{p}"(?!:)', '', s, count=1)
    if n != 1: sys.exit('pack list')
    js = open(f'{R}/voice/{p}.js', encoding='utf-8').read()
    if '</script' in js: sys.exit('script end inside a pack')
    sub('</body>', f'<script>\n{js}</script>\n</body>') if '</body>' in s else sys.exit('no </body>')
os.makedirs(out, exist_ok=True); open(out + '/index.html', 'w', encoding='utf-8').write(s); print(out + '/index.html', len(s) // 1024, 'KB')
