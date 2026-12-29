# common19 (29 Dec): the SAS trooper (src/07zzg_sas.js), the Puma that brings Swingfire, and the Striker crew asking for it
# (src/07zzh_swingfire.js). Needs what extra_silent.py needs.  python3 tools/voice/extra_sas.py
import base64, json, os, re
import extra_heavy  # noqa: F401  (the Striker crew's voice)
import extra_silent as es
from multiprocessing import Pool
bp = es.bp
bp.VOICE['DAGGER'] = bp.V(('bm_george', .6), ('bm_lewis', .4), sp=1.0)    # quiet, unhurried, enjoying himself
bp.VOICE['TIGER'] = bp.V(('bm_daniel', .6), ('bm_fable', .4), sp=1.05)    # RAF, brisk
TEXT = open(f'{bp.ROOT}/src/07zzg_sas.js', encoding='utf8').read() + open(f'{bp.ROOT}/src/07zzh_swingfire.js', encoding='utf8').read()
def block(name): return re.search(r'const %s = \{(.*?)\n\};' % name, TEXT, re.S).group(1)
def lines(name, keys=None):
    out = []
    for k, L in re.findall(r"^  (\w+): \[(.*)\],$", block(name), re.M):
        if keys is None or k in keys: out += [s for t in re.findall(r"'([^']*)'", L) for s in re.findall(r'[^.!?]+[.!?]', t)]
    return [s.strip() for s in out]
LINES = {'DAGGER': lines('SAS_SAY') + ['They are onto me.', 'Displacing to a new OP.', 'Moving!', 'Breaking contact, new position in ten.', 'Back on the ground and patched up.', 'Moving out again.', 'Down at the DZ.', 'Heading back out for another go.', 'They are closing on me.', 'Requesting skyhook pickup.', 'Balloon kit ready.', 'I need out, but nothing can fly in this.', 'Holding on.'],
         'TIGER': lines('STK_SAY', ('in', 'gone', 'wx', 'hit')), 'SCARLET': lines('STK_SAY', ('low', 'dry', 'full', 'road'))}
POOL = {k: [k, 1] for k in ('DAGGER', 'TIGER')}
es.SPOKEN += [(r'\bSwingfire\b', 'Swing Fire'), (r'\bDZ\b', 'D Z'), (r'\bOP\b', 'O P')]

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in dict.fromkeys(L)]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common19: Kokoro-82M (Apache-2.0); 29 Dec the SAS trooper, the Puma and the Striker's missiles; see tools/voice/extra_sas.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',' + json.dumps(POOL) + ');\n'
    open(f'{bp.ROOT}/voice/common19.js', 'w', encoding='utf8').write(out); print('common19', len(clips), 'clips', len(out) // 1024, 'KB')
