# common17 (28 Dec): the radio lines of the British Lynx and its Milan team (src/07zzc_lynx.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent.  python3 tools/voice/extra_lynx.py
import base64, json, os
import extra_silent as es
from multiprocessing import Pool
bp = es.bp
bp.VOICE['KINGFISHER'] = bp.V(('bm_george', .45), ('bm_fable', .55), sp=1.03)
bp.VOICE['BUGLE'] = bp.V(('bm_lewis', .55), ('bm_daniel', .45), sp=1.05)
LINES = {
    'KINGFISHER': ['Kingfisher One, Lynx inbound with a Milan team.', 'We will put them down ahead of the tanks.', 'Morning, Blackhorse.', 'British Lynx, very low.', 'We have two chaps with a Milan for you.', 'Kingfisher One, Army Air Corps.', 'Dropping a Milan team, then we will cover them with TOW.',
                   'Kingfisher is coming back for you.', 'Hold on, chaps.', 'Kingfisher is hit, breaking off!', 'Somebody deal with that air defence!', 'Landing site is too hot.', 'Kingfisher is taking them home.', 'Team is out.', 'Kingfisher is pulling back to cover them.',
                   'Air defence over there.', 'Kingfisher is moving round.', 'It is getting too warm down there!', 'Kingfisher is coming in now!', 'Good shooting, Bugle.', 'Kingfisher is coming in for you.', 'Both men aboard.', 'One man aboard, and he needs a medic.',
                   'Kingfisher is going home.', 'That was rather good.', 'Kingfisher is off.', 'Tanks burning on the road behind us.', 'Good luck, Blackhorse.', 'TOW away.', 'Steady.', 'Missile away, guiding.',
                   'Defeated the missile, continuing.', 'I am hit, I am hit!', 'Pressing on but she is barely flying!', 'Took a SAM, half my systems are out.', 'Dropping what I can!', 'Hit!', 'Hydraulics going, I will do what I can!'],
    'BUGLE': ['Milan team set.', 'We can see the road.', 'Bugle Two in position.', 'Bring them on.', 'Man down!', 'I am still on the launcher.', 'The Lynx has gone!', 'We are staying put and fighting on.'],
    'BLACKHORSE': ['We have lost the British Milan team.'],
}
POOL = {'KINGFISHER': ['KINGFISHER', 1], 'BUGLE': ['BUGLE', 1]}
es.SPOKEN += [(r'\bMilan\b', 'Meelahn'), (r'\bLynx\b', 'Links'), (r'\bTOW\b', 'tow')]

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common17: Kokoro-82M (Apache-2.0); 28 Dec the British Lynx and its Milan team; see tools/voice/extra_lynx.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',' + json.dumps(POOL) + ');\n'
    open(f'{bp.ROOT}/voice/common17.js', 'w', encoding='utf8').write(out); print('common17', len(clips), 'clips', len(out) // 1024, 'KB')
