"""Review pack: line-numbered source (one file and parts of about 280 KB), a file map, and a table of player-facing text.
usage: python3 tools/review/source_pack.py OUTDIR BUILD"""
import os, re, csv, sys
OUT, BUILD = sys.argv[1], sys.argv[2]; S = 'src'
files = sorted(f for f in os.listdir(S) if f.endswith('.js'))
os.makedirs(OUT + '/source', exist_ok=True); os.makedirs(OUT + '/text', exist_ok=True)
def desc(f):
    for l in open(f'{S}/{f}').read().split('\n')[:8]:
        m = re.match(r'\s*//\s*(.*)', l)
        if m and m.group(1).strip('-= ') and not set(m.group(1).strip()) <= set('-=/'): return m.group(1).strip(' -=')
    return ''
def block(f):
    L = open(f'{S}/{f}').read().split('\n'); w = len(str(len(L)))
    return f'\n\n######## FILE: src/{f}  ({len(L)} lines) ########\n' + '\n'.join(f'{i + 1:>{w}}| {l}' for i, l in enumerate(L))
hdr = f"// Fulda Gap '86: Hold the Line, build {BUILD}. Every line is prefixed with its line number in that file: cite findings as src/<file>:<line>.\n// The files are concatenated in this order into one <script> in a single HTML page.\n"
parts, cur, size = [], [], 0
for f in files:
    sz = os.path.getsize(f'{S}/{f}')
    if cur and size + sz > 280_000: parts.append(cur); cur, size = [], 0
    cur.append(f); size += sz
parts.append(cur)
open(OUT + '/source/ALL_SOURCE_line_numbered.txt', 'w').write(hdr + ''.join(block(f) for f in files))
with open(OUT + '/source/FILE_MAP.md', 'w') as fh:
    fh.write(f"# Source file map (build {BUILD})\n\n| file | lines | part | what it is |\n|---|---|---|---|\n")
    for i, p in enumerate(parts, 1):
        open(f'{OUT}/source/source_part{i}_of_{len(parts)}.txt', 'w').write(hdr + f'// Part {i} of {len(parts)}: {p[0]} to {p[-1]}\n' + ''.join(block(f) for f in p))
        for f in p: fh.write(f"| src/{f} | {len(open(f'{S}/{f}').read().split(chr(10)))} | {i} | {desc(f).replace('|', '/')} |\n")
rx = re.compile(r"'((?:[^'\\]|\\.){20,}?)'|`((?:[^`\\]|\\.){20,}?)`|\"((?:[^\"\\]|\\.){20,}?)\"")
def ok(t):
    if re.search(r'[;{}]|\w\(|\)\s*[,;]|VXC|\bV\.|\$\{[^}]{25,}|\bnew \w+\(|\.push\(|===|rgba?\(|#[0-9a-f]{6}|=>|__TD|ctx\.', t): return False
    s = re.sub(r'\$\{[^}]*\}', '', t); a = sum(c.isalpha() or c in " ,.'!?-:—’" for c in s)
    return len(s) >= 18 and a / len(s) >= .85 and len(re.findall(r'[A-Za-zÄÖÜäöüß]{3,}', s)) >= 4
rows = []
for f in files:
    if f.startswith('02_sprites'): continue
    for i, l in enumerate(open(f'{S}/{f}').read().split('\n'), 1):
        for m in rx.finditer(l):
            t = next(g for g in m.groups() if g)
            if ok(t): rows.append([f'T{len(rows) + 1:05d}', f'src/{f}:{i}', t.replace("\\'", "'")])
with open(OUT + '/text/player_text.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['id', 'where', 'text']); w.writerows(rows)
print(len(files), 'files,', len(parts), 'parts,', len(rows), 'text rows')
