# common33 (31 Dec): the radio lines of the Blackjack's nuclear missile (KH15_SAY in src/07zzp_backfire.js). Needs what extra_silent.py needs.
# After a change of words: ./build.sh, python3 test/kh15.py voices (it names what is missing), change LINES here, then
#   python3 tools/voice/extra_kh15.py
import base64, json, os, re
import extra_silent as es
from extra_silent import bp
LINES = {
    'SABRE': 'Something has dropped out of the white bomber! It is a missile! It is going straight up! It is coming back down! Get in your holes!',
    'BLACKHORSE': 'All stations: the Soviets may use a nuclear missile today. A HAWK battery is the only thing here that can stop one. Nuclear missile in the air! '
                  'All stations, take cover! Take cover! The missile is down! It broke up high over the hills and did not go off! That ground is irradiated. Nobody digs in there again.',
}
LINES = {f: [x.strip() for x in re.findall(r'[^.!?]+[.!?]', t)] for f, t in LINES.items()}

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); bp.init(); jobs = [(f, t) for f, L in LINES.items() for t in dict.fromkeys(L)]
    for j in jobs: es.make(j)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common33: Kokoro-82M (Apache-2.0); 31 Dec the Blackjack's missile; see tools/voice/extra_kh15.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',{});\n'
    open(f'{bp.ROOT}/voice/common33.js', 'w', encoding='utf8').write(out); print('common33', len(clips), 'clips', len(out) // 1024, 'KB')
