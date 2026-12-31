# common21 (29 Dec): the radio lines the four Soviet experimental units bring (src/07zzj_xsov.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent. After a change of words: ./build.sh, python3 test/xsov.py voices (it names what is missing),
# change LINES here, then  python3 tools/voice/extra_xsov.py
import base64, json, os, re
import extra_silent as es
from extra_heavy import bp   # the voices of LUCHS and SCARLET
from multiprocessing import Pool
KILL = 'Got it, whatever it was. Scratch one mystery.'; BLIND = 'We are blind! Something has burned out our sights! Everything went white! We cannot see to shoot!'
PIN = 'Rockets everywhere! We are pinned!'; TH = 'I have no idea what that is. Firing!'
LINES = {
    'SABRE': 'Am I seeing things? That cannot be right! Holy smoke, look at that thing! It has a great glass eye where the gun should be! Old T-fifty-fives with tubes bolted round the turret. Somebody tell me what those are for! A helicopter with two rotors, one above the other, and no tail rotor! '
             'A tank with a great box of rockets on top! The laser is dead. Sights are clearing. That tank just shot our missile out of the air! Its launchers are empty. Missiles will get through now. Missile launch from that helicopter! '
             'It is miles out! We hit it! One engine is gone and it is still flying! It is turning for home. I hope they only built the one. That strange helicopter is down! Somebody get a photograph! The rocket tank has stopped! '
             'Its launcher is coming up! Its rockets are going up! Stay well back!',
    'BLACKHORSE': 'It is a laser! Put smoke down or kill that vehicle! Use guns and mines on it, or hit it from the side. Fuel-air rockets inbound! Everybody under cover! A laser vehicle broke through! A T-55 broke through! A rocket tank broke through!',
    'SAPPER': 'A laser vehicle is burning. A T-55 is burning. A rocket tank is burning.',
    'RIFLES': f'Something new on the road. Engaging! {KILL} {PIN}', 'LUCHS': f'Something new on the road. Engaging! {PIN}',
    'REDLEG': f'Fire mission on the new vehicle. Shot, over. {KILL} {PIN}', 'HAMMER': f'{TH} {KILL} {BLIND} {PIN}', 'SCARLET': f'{TH} {BLIND} {PIN}',
    'SKYGUARD': f'Never seen one of those. Engaging! {KILL} {BLIND} {PIN}',
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!?]+[.!?]', t)] for f, t in LINES.items()}
LINES['SAPPER'] += [f'Mine got {n}' for n in ('a laser vehicle', 'a T-55', 'a rocket tank')]   # the place name follows
es.SPOKEN += [(r'\bT-55\b', 'T fifty-five'), (r'\bT-fifty', 'T fifty')]

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(3, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common21: Kokoro-82M (Apache-2.0); 29 Dec the four Soviet experimental units; see tools/voice/extra_xsov.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{});\n'
    open(f'{bp.ROOT}/voice/common21.js', 'w', encoding='utf8').write(out); print('common21', len(clips), 'clips', len(out) // 1024, 'KB')
