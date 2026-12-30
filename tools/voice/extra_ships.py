# common23 (30 Dec): what is said when NATO ships are attacked (SHIPSAY in src/07zzl_shipwar.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent. After a change of words: ./build.sh, python3 test/shipwar.py voices (it names what is
# missing), change LINES here, then  python3 tools/voice/extra_ships.py
import base64, json, os, re
import extra_silent as es
from extra_heavy import bp
from multiprocessing import Pool
SHIP = 'Vampire, vampire! Missile inbound! Got it! Splash one missile! We are hit! Damage control parties to the fire! We are badly hurt. We have to pull off the line. The fires are out. We are still here. '
LINES = {
    'CARON': SHIP + 'Sea Sparrow away!', 'NASSAU': SHIP + 'Sea Sparrow away!', 'BARNSTABLE': SHIP, 'IOWA': SHIP + 'We took a hit. The armour held.',
    'SPADES': 'We have lost our deck. We are diverting.', 'SWIFT': 'We have lost our deck. We are diverting.',
    'SABRE': 'It is turning in! It is going for the ships! Missiles off the water! They are after the ships!',
    'BLACKHORSE': 'The landing ship is going down! The Caron is going down! The Nassau is going down! Boats in the water!',
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!?]+[.!?]', t)] for f, t in LINES.items()}

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common23: Kokoro-82M (Apache-2.0); 30 Dec ships under attack; see tools/voice/extra_ships.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{});\n'
    open(f'{bp.ROOT}/voice/common23.js', 'w', encoding='utf8').write(out); print('common23', len(clips), 'clips', len(out) // 1024, 'KB')
