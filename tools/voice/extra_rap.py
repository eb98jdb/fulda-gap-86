# common20 (29 Dec): the radio lines of the Regimental Aid Post (src/07zze_support.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent.  python3 tools/voice/extra_rap.py
import base64, json, os, re
import extra_silent as es
from multiprocessing import Pool
bp = es.bp
bp.VOICE['STARLIGHT'] = bp.V(('bf_emma', .55), ('bf_isabella', .45), sp=1.02)   # the doctor: brisk, English, unflappable
SAY = {
    'STARLIGHT': 'Aid post is open. Send us your wounded. Stretchers are out and the kettle is on. Patched up and on his way back to you. This one is fit to fight. Sending him forward. We are under cover. You are on your own for a moment. Heads down here. Nothing is moving until this stops.',
    'BLACKHORSE': 'We have lost the aid post. The wounded are on their own.',
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!]+[.!]', t)] for f, t in SAY.items()}
POOL = {'STARLIGHT': ['STARLIGHT', 1]}

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common20: Kokoro-82M (Apache-2.0); 29 Dec the Regimental Aid Post; see tools/voice/extra_rap.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',' + json.dumps(POOL) + ');\n'
    open(f'{bp.ROOT}/voice/common20.js', 'w', encoding='utf8').write(out); print('common20', len(clips), 'clips', len(out) // 1024, 'KB')
