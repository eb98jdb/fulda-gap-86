# common31 (30 Dec): the radio lines the Backfire and the Blackjack bring (src/07zzp_backfire.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent. After a change of words: ./build.sh, python3 test/backfire.py voices (it names what is
# missing), change LINES here, then  python3 tools/voice/extra_bombers.py
import base64, json, os, re
import extra_silent as es
import extra_support   # noqa: F401  the voices of the five support units
from extra_heavy import bp   # and of LUCHS and SCARLET
from multiprocessing import Pool
FOX = 'Fox two! Fox two on the Backfire! Splash one Backfire!'
LINES = {
    'SABRE': 'Big swing-wing bomber, coming in low and very fast! That is a Backfire! Get your heads down! Missiles away from the bomber! They are as big as fighters! It has broken off! It is running for home! '
             'You are not going to believe this! A huge white bomber, as big as an airliner! Four engines, swing wings, all white. Somebody get a photograph!',
    'BLACKHORSE': 'Backfire off the coast! It is going for the ships! All stations: that aircraft is not in any recognition book. Report everything you saw.',
    'MAGIC': 'Magic, early warning: a Backfire bomber, low and very fast. Eagles are on their way. Magic, unknown heavy, very high and very fast. It is not on any list we have.',
    'EAGLE FLIGHT': FOX, 'WOLFPACK': FOX, 'PHANTOM FLIGHT': FOX + ' Good shooting. Backfire down, burning in the trees.', 'COUGAR': 'Splash one Backfire!',
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!?]+[.!?]', t)] for f, t in LINES.items()}
for k in ('DESOTO', 'HAMMER', 'LOOKOUT', 'LUCHS', 'MUSTANG', 'PALADIN', 'PIONEER', 'PITSTOP', 'POWDER', 'REDLEG', 'RIFLES', 'SCARLET', 'SKYGUARD', 'STARLIGHT', 'TRACER', 'VIPER'): LINES[k] = ['Bombs!', 'Get down!']
LINES['SKYGUARD'] = LINES['SKYGUARD'] + ['Splash one Backfire!']

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in dict.fromkeys(L)]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common31: Kokoro-82M (Apache-2.0); 30 Dec the two Tupolev bombers; see tools/voice/extra_bombers.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{});\n'
    open(f'{bp.ROOT}/voice/common31.js', 'w', encoding='utf8').write(out); print('common31', len(clips), 'clips', len(out) // 1024, 'KB')
