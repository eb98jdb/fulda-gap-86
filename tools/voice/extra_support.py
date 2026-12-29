# common18 (28 Dec): the radio lines of the five support units (src/07zze_support.js). Needs what extra_silent.py needs.
# Finished clips are kept in /tmp/vox/silent.  python3 tools/voice/extra_support.py
import base64, json, os, re
import extra_silent as es
from multiprocessing import Pool
bp = es.bp
bp.VOICE['POWDER'] = bp.V(('am_onyx', .5), ('am_puck', .5), sp=1.0)        # ammunition point: a big cheerful sergeant
bp.VOICE['TRACER'] = bp.V(('am_michael', .55), ('am_echo', .45), sp=1.05)  # Firefinder: quick and exact
bp.VOICE['LOOKOUT'] = bp.V(('af_sarah', .6), ('af_nicole', .4), sp=1.05)   # air-warning radar: a woman on the scope
bp.VOICE['PALADIN'] = bp.V(('am_adam', .5), ('am_onyx', .5), sp=.97)       # command post: the voice of the regiment
bp.VOICE['PITSTOP'] = bp.V(('am_puck', .6), ('am_eric', .4), sp=1.06)      # refuelling point
PIN = 'We are under cover. You are on your own for a moment. Heads down here. Nothing is moving until this stops.'
SAY = {
    'POWDER': 'Ammunition point is open. Come and get it. Rounds are stacked and the trucks are rolling. ' + PIN,
    'TRACER': 'Firefinder is up. We will see every shell they fire. Radar is level and radiating. Sending corrections to the guns. Shells in the air, tracked. Everybody down! We have their guns. Take cover, then hit back. ' + PIN,
    'LOOKOUT': 'Air-warning radar is turning. Nothing sneaks in under this. Scope is clear for now. We will shout when it is not. Aircraft low and fast. Everybody under cover! Hinds on the scope. Air defence, stand by. ' + PIN,
    'PALADIN': 'Regimental command post is set up. All stations, report to us. Maps are up and the radios are warm. Send your traffic. ' + PIN,
    'PITSTOP': 'Refuelling point is open. Fuel, rockets and coffee. Pads are marked and the pumps are primed. Send them in. ' + PIN,
    'BLACKHORSE': 'The ammunition point has gone up! Get away from it! We have lost the Firefinder. Watch for their artillery. The air-warning radar is down. We will not see the next ones coming. The command post is gone. All stations, hold where you are. The refuelling point is burning. Helicopters, stay clear.',
    'SNAKE': 'Winchester. Going down to rearm, back in a moment. Full tanks, full racks. Going back in.',
    'GUNFIGHTER': 'Winchester. Going down to rearm, back in a moment. Full tanks, full racks. Going back in.',
    'VAUTOUR': 'Vautour is out of missiles. We land to rearm, and then we come back. Vautour is full again. Allez, back to the tanks.',
}
LINES = {f: re.findall(r'[^.!]+[.!]', t) for f, t in SAY.items()}
LINES = {f: [x.strip() for x in L] for f, L in LINES.items()}
POOL = {k: [k, 1] for k in ('POWDER', 'TRACER', 'LOOKOUT', 'PALADIN', 'PITSTOP')}
es.SPOKEN += [(r'\bAllez\b', 'Allay'), (r'\bFirefinder\b', 'Fire Finder')]

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common18: Kokoro-82M (Apache-2.0); 28 Dec the five support units; see tools/voice/extra_support.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',' + json.dumps(POOL) + ');\n'
    open(f'{bp.ROOT}/voice/common18.js', 'w', encoding='utf8').write(out); print('common18', len(clips), 'clips', len(out) // 1024, 'KB')
