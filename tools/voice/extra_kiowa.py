# common32 (30 Dec): the radio lines of the OH-58D Kiowa (KIOWA_SAY in src/07zzq_kiowa.js). Needs what extra_silent.py needs.
# After a change of words: ./build.sh, python3 test/kiowa.py voices (it names what is missing), change LINES here, then
#   python3 tools/voice/extra_kiowa.py
import base64, json, os, re
import extra_silent as es
from extra_silent import bp
bp.VOICE['OUTCAST'] = bp.V(('am_puck', .55), ('am_eric', .45), sp=1.05)
TEXT = ('Outcast is with the Apaches. We find them, Gunfighter kills them. Laser is on the lead tank. Gunfighter, send it. Target lased. You are clear to fire. '
        'Copperhead, Copperhead. Laser is on. Shot, over. Good hit. Next target. Shilka has seen us! Outcast is breaking off! Missile launch! Going down in the trees! '
        'We are hit! Outcast is going home! Outcast is heading home with the Apaches.')
LINES = {'OUTCAST': [x.strip() for x in re.findall(r'[^.!?]+[.!?]', TEXT)]}

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); bp.init(); jobs = [(f, t) for f, L in LINES.items() for t in dict.fromkeys(L)]
    for j in jobs: es.make(j)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common32: Kokoro-82M (Apache-2.0); 30 Dec the Kiowa; see tools/voice/extra_kiowa.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',' + json.dumps({'OUTCAST': ['OUTCAST', 1]}) + ');\n'
    open(f'{bp.ROOT}/voice/common32.js', 'w', encoding='utf8').write(out); print('common32', len(clips), 'clips', len(out) // 1024, 'KB')
