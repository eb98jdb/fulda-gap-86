# common24 (30 Dec): submarines, missile boats, the destroyer's helicopter (SUBSAY in src/07zzm_subs.js and 07zzn_whiskey.js, OSASAY in
# src/07zzo_osa.js). Needs what extra_silent.py needs. Finished clips are kept in /tmp/vox/silent. After a change of words: ./build.sh,
# python3 test/subs.py voices (it names what is missing), change LINES here, then  python3 tools/voice/extra_subs.py
import base64, json, os, re
import extra_silent as es
from extra_heavy import bp
from multiprocessing import Pool
bp.VOICE.setdefault('U', bp.V(('bm_lewis', .55), ('am_onyx', .45), sp=.97))                # U 23, a German commander speaking careful English
bp.VOICE.setdefault('PROVIDENCE', bp.V(('am_adam', .5), ('am_michael', .5), sp=.98))       # the Los Angeles
bp.VOICE.setdefault('GRAY CHECKER', bp.V(('am_puck', .5), ('am_eric', .5), sp=1.05))       # HSL-34
SEE = 'Submarine on the surface! Firing! Missile boat! Firing!'; KILL = 'We hit a submarine! Nobody will ever believe it. That boat is finished!'
LINES = {
    'CARON': 'Sonar contact! We have a submarine out there. We have a good fix on it. Standing by with ASROC. ASROC away! Torpedo in the water! Underwater explosion! We hit it! No joy. The torpedo has run out. Oil and wreckage on the surface! We got the submarine!',
    'SABRE': 'There is something coming up out of the sea. It is a submarine! Submarine on the surface! It is raising missile launchers! Missile launch from the submarine! It is diving! We are losing it! It is hurt and it is diving! The submarine has fired its missiles. '
             'It is leaving. The submarine is finished! It is going down! Periscope! There is a submarine right in front of us! A torpedo has run up the beach! The submarine is slipping away. Fast missile boats, coming in from the sea! Missiles away from those boats! '
             'They are turning back. They will come again. The missile boats are out of missiles. They are running for home. Missile boat destroyed!',
    'GRAY CHECKER': 'Gray Checker is airborne. Going after the submarine. Sonobuoys away. I have it. It is right below us. Torpedo away!',
    'U': 'This is U 23. We have the contact. Keep your ships clear. Torpedo running. Wire is good. Hit! Target is breaking up! Underwater explosion! We hit it! Torpedo has missed. Reloading. U 23, breaking off. Good hunting.',
    'PROVIDENCE': 'Tomahawks away. Look to the sea. Tomahawk on target.',
    'RIFLES': f'{SEE} {KILL}', 'LUCHS': f'{SEE} {KILL}', 'REDLEG': f'{SEE} {KILL}', 'HAMMER': f'{SEE} {KILL}', 'SCARLET': f'{SEE} {KILL}', 'SKYGUARD': f'{SEE} {KILL}',
}
SHIP = 'Torpedoes in the water! Hard over! It went for the decoy! We are hit below the waterline!'
for f in ('CARON', 'NASSAU', 'BARNSTABLE', 'IOWA'): LINES[f] = LINES.get(f, '') + ' ' + SHIP
LINES = {f: list(dict.fromkeys(x.strip().replace('U 23', 'U twenty-three') for x in re.findall(r'[^.!?]+[.!?]', t))) for f, t in LINES.items()}
es.SPOKEN += [(r'\bASROC\b', 'Azz-rock'), (r'\bU twenty-three', 'You twenty-three')]

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}'.replace('ASROC', 'Asroc'): base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common24: Kokoro-82M (Apache-2.0); 30 Dec submarines and missile boats; see tools/voice/extra_subs.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{"U":["U",1],"PROVIDENCE":["PROVIDENCE",1],"GRAY CHECKER":["GRAY CHECKER",1]});\n'
    open(f'{bp.ROOT}/voice/common24.js', 'w', encoding='utf8').write(out); print('common24', len(clips), 'clips', len(out) // 1024, 'KB')
