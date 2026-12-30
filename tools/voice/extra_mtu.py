# common30 (30 Dec): the radio lines the MTU-20 bridging tank brings (src/07zzl_mtu.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent. After a change of words: ./build.sh, python3 test/mtu.py voices (it names what is missing),
# change LINES here, then  python3 tools/voice/extra_mtu.py
import base64, json, os, re
import extra_silent as es
from extra_heavy import bp   # the voices of LUCHS and SCARLET
from multiprocessing import Pool
KILL = 'Bridging tank destroyed. Scratch one bridging tank.'
LINES = {
    'SABRE': 'Bridging tank on the riverbank! It is sliding its bridge across! Their bridging tank is at our ditch! Their tank bridge is down! Traffic is crossing it! Bridging tank destroyed! They have no bridge now. '
             'That tank has no gun! It has a bridge folded on its back! bridging tank.',
    'KEYHOLE': 'bridging tank.', 'SNOOPY': 'bridging tank.',   # after a number in the wave calls
    'BLACKHORSE': 'Kill that bridging tank before its bridge is down! A bridging tank broke through!',
    'SAPPER': 'A bridging tank is burning.',
    'RIFLES': f'There is a tank with a bridge on its back. {KILL}', 'LUCHS': 'There is a tank with a bridge on its back.',
    'REDLEG': f'Fire mission on the bridging tank. Shot, over. {KILL}', 'HAMMER': f'Bridging tank in sight. {KILL}', 'SCARLET': 'Bridging tank in sight.',
    'SKYGUARD': f'Turning our guns on the bridging tank. {KILL}',
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!?]+[.!?]', t)] for f, t in LINES.items()}
LINES['SAPPER'] += ['Mine got a bridging tank']   # the place name follows

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(3, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common30: Kokoro-82M (Apache-2.0); 30 Dec the bridging tank; see tools/voice/extra_mtu.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{});\n'
    open(f'{bp.ROOT}/voice/common30.js', 'w', encoding='utf8').write(out); print('common30', len(clips), 'clips', len(out) // 1024, 'KB')
