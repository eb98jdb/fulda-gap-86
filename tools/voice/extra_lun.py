# common22 (30 Dec): the radio lines the Lun ekranoplan brings (src/07zzk_lun.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent. After a change of words: ./build.sh, python3 test/lun.py voices (it names what is missing),
# change LINES here, then  python3 tools/voice/extra_lun.py
import base64, json, os, re
import extra_silent as es
from extra_heavy import bp   # the voices of LUCHS and SCARLET
from multiprocessing import Pool
HIT = 'Direct hit! Get those fires out!'
LINES = {
    'SABRE': 'What on earth is that? A ship with wings, eight engines, skimming over the waves! It is turning in! It is lining up on the shore! Missiles off the water! Big ones, coming ashore! '
             'It has broken off. It will be back for another run. It has fired everything it had. It is running for home. It is down! It went into the sea like a falling building!',
    **{k: HIT for k in ('RIFLES', 'LUCHS', 'REDLEG', 'HAMMER', 'SCARLET', 'SKYGUARD', 'SAPPER', 'PIONEER', 'VIPER')},
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!?]+[.!?]', t)] for f, t in LINES.items()}

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common22: Kokoro-82M (Apache-2.0); 30 Dec the Lun ekranoplan; see tools/voice/extra_lun.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{});\n'
    open(f'{bp.ROOT}/voice/common22.js', 'w', encoding='utf8').write(out); print('common22', len(clips), 'clips', len(out) // 1024, 'KB')
