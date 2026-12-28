# common16 (28 Dec): the radio lines of the five heavy upgrades (src/07zza_heavy.js). The German Milan team (LUCHS) and the two British crews
# (SCARLET, VIPER) have voices of their own; HAWKEYE and LONGBOW borrow the American air-defence and artillery recordings, pitched apart.
# Needs what extra_silent.py needs. Finished clips are kept in /tmp/vox/silent.  python3 tools/voice/extra_heavy.py
import base64, json, os
import extra_silent as es
from multiprocessing import Pool
bp = es.bp
bp.VOICE['LUCHS'] = bp.V(('bm_daniel', .5), ('am_onyx', .5), sp=1.0)
bp.VOICE['SCARLET'] = bp.V(('bm_george', .7), ('bm_lewis', .3), sp=1.04)
bp.VOICE['VIPER'] = bp.V(('bm_lewis', .7), ('bm_fable', .3), sp=1.03)
GUN = ['Taking 125 mil fire!', 'We are buttoned up!', 'Incoming main gun rounds!', 'Heads down!', 'We are suppressed, cannot return fire!']
SMOKE = ['Main gun laid on us!', 'Smoke, smoke, smoke!', 'Popping smoke!', 'Smoke out, screening the road.']
LINES = {
    'LUCHS': ['Milan team in position.', 'We see them long before they see us.', 'Achtung, tanks.', 'Milan away!', 'Target in the sight.', 'Missile is flying.', 'Treffer!', 'It is burning.', 'Direct hit.', 'Next one, please.', 'Man down!', 'Medic!', 'We have a casualty!', 'Lost one, we are pulling him back!',
              'Red smoke out, LZ is hot!', 'Wounded are ready.', 'Green smoke out!', 'Fresh legs!', 'Welcome to the party.', 'Got the new guys, putting them on the line.', 'Good to have you back!', 'They are back on the line.', 'Got one under the canopy!', 'Hosing the parachutes!', 'Green smoke out.', 'Civilians are ready.'] + GUN,
    'SCARLET': ['Striker is tucked in behind cover, sight well forward.', 'Swingfire away.', 'Steering it in.', 'They have no idea we are here.', 'Firing.', 'Good hit.', 'That one is finished.', 'Target destroyed.', 'Reloading the bin.'] + GUN + SMOKE,
    'VIPER': ['Giant Viper is hitched up and ready.', 'One shot a wave, so be patient.', 'Viper away!', 'Get your heads down!', 'Hose is flying.', 'Stand by for a very big bang.', 'That cleared the road nicely.', 'Good Lord.', 'Look at the state of that road.'] + GUN + SMOKE,
    'SKYGUARD': ['Hawk battery is up.', 'Three birds on the rail.', 'Transport on the scope.', 'Bird away!', 'Hinds on the scope, long way out.', 'Solid track.', 'Launching.'],
    'REDLEG': ['Lance is on the launcher.', 'Give us something worth it.', 'Lance is away.', 'Stand clear of the impact area.', 'Missile away.', 'Heads down out there!'],
}
POOL = {'LUCHS': ['LUCHS', 1], 'SCARLET': ['SCARLET', 1], 'VIPER': ['VIPER', 1], 'HAWKEYE': ['SKYGUARD', 1.03], 'LONGBOW': ['REDLEG', .97]}
es.SPOKEN += [(r'\bTreffer\b', 'Trefair'), (r'\bAchtung\b', 'Ahktoong'), (r'\bMilan\b', 'Meelahn'), (r'\b125\b', 'one two five'), (r'\bLZ\b', 'L Z')]

if __name__ == '__main__':
    os.makedirs(es.CACHE, exist_ok=True); jobs = [(f, t) for f, L in LINES.items() for t in L]
    with Pool(2, initializer=bp.init) as P: P.map(es.make, jobs, chunksize=4)
    clips = {f'{f}|{t}': base64.b64encode(open(es.path(f, t), 'rb').read()).decode() for f, t in jobs}
    out = "// Fulda Gap '86 radio voices, common16: Kokoro-82M (Apache-2.0); 28 Dec the five heavy upgrades; see tools/voice/extra_heavy.py\nVOX.addBank(" + json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + ',' + json.dumps(POOL) + ');\n'
    open(f'{bp.ROOT}/voice/common16.js', 'w', encoding='utf8').write(out); print('common16', len(clips), 'clips', len(out) // 1024, 'KB')
