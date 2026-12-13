# Build the radio voice packs for every mission.
#   inputs:  /tmp/vox/cap/mNN.json (bot play-throughs), /tmp/vox/scen_need.json (scenario tests)
#   outputs: voice/common.js and voice/mNN.js, each  VOX.addBank({ "FAMILY|text": base64 mp3 }, POOL)
# Voices: Kokoro-82M (Apache-2.0), q8 ONNX, rendered to 11 kHz 16 kbps mono MP3, cached in /tmp/vox/c2/.
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', 'test'))   # for fgpaths
from fgpaths import ROOT, CHROME
import hashlib, json, sys, os, re, base64, subprocess, collections, tempfile, glob, time
import numpy as np
from multiprocessing import Pool
MODEL = '/tmp/dl/kokoro-q8.onnx'; VOICES = '/tmp/vox/voices.bin'; CACHE = '/tmp/vox/c2'; OUTDIR = f'{ROOT}/voice'
# one voice per callsign family: a Kokoro voice or a blend, and a base speed
V = lambda *m, sp=1.05: (list(m), sp)
VOICE = {
  'BLACKHORSE': V(('am_michael', .7), ('am_onyx', .3), sp=1.0),     # squadron commander
  'SABRE': V(('am_puck', 1), sp=1.1),                                 # scouts
  'RIFLES': V(('am_fenrir', 1), sp=1.06),
  'REDLEG': V(('am_adam', .6), ('am_fenrir', .4), sp=1.0),
  'HAMMER': V(('am_onyx', .5), ('am_echo', .5), sp=1.04),
  'SKYGUARD': V(('am_eric', .5), ('am_michael', .5)),
  'PIONEER': V(('am_liam', .6), ('am_puck', .4)),
  'SAPPER': V(('am_echo', .6), ('am_liam', .4)),
  'DESOTO': V(('am_michael', .4), ('am_eric', .6)),
  'ALL AMERICAN': V(('am_fenrir', .5), ('am_puck', .5), sp=1.1),
  'HOG': V(('am_liam', 1), sp=1.05),
  'PIG': V(('am_eric', .7), ('am_echo', .3)),
  'HABU': V(('am_echo', .5), ('am_adam', .5)),
  'BLACKBIRD': V(('am_eric', .8), ('am_onyx', .2)),
  'MAGIC': V(('af_bella', 1), sp=1.02),                               # AWACS controller
  'DUSTOFF': V(('am_puck', .5), ('am_eric', .5), sp=1.1),
  'EAGLE': V(('am_michael', .5), ('am_liam', .5)),
  'EAGLE FLIGHT': V(('am_fenrir', .6), ('am_michael', .4), sp=1.08),
  'CELESTIAL': V(('am_michael', .5), ('am_fenrir', .5), sp=1.05),
  'MUSTANG': V(('am_onyx', .4), ('am_puck', .6)),
  'SNAKE': V(('am_eric', .6), ('am_fenrir', .4)),
  'GUNFIGHTER': V(('am_fenrir', .7), ('am_onyx', .3)),
  'HOOK': V(('am_onyx', .7), ('am_fenrir', .3)),
  'MET': V(('af_heart', 1), sp=1.0),                                  # weather officer
  'KEYHOLE': V(('af_sarah', .7), ('af_nicole', .3), sp=1.02),         # satellite intelligence
  'KING': V(('am_adam', .7), ('am_michael', .3)),
  'WOLFPACK': V(('am_liam', .5), ('am_echo', .5), sp=1.08),           # US Navy Tomcats
  'COUGAR': V(('am_puck', .6), ('am_eric', .4), sp=1.1),            # the Wolfpack lead's wingman
  'PANTHER': V(('am_michael', .6), ('am_echo', .4), sp=1.05),        # F-4E Phantom pair with firebombs, called by Nail
  'PHANTOM FLIGHT': V(('bm_george', 1), sp=1.02),                     # RAF Phantoms
  'ROYAL ANGLIANS': V(('bm_lewis', .5), ('bm_daniel', .5)),           # British infantry
  'SUPER': V(('am_echo', 1)), 'SNOOPY': V(('am_puck', .7), ('am_adam', .3)), 'DEVIL': V(('am_michael', .3), ('am_puck', .7)),
  'MOONSHINE': V(('am_echo', .4), ('am_liam', .6)), 'MORTAR': V(('am_adam', .4), ('am_puck', .6)), 'REACH': V(('am_eric', .4), ('am_adam', .6)),
  'NAIL': V(('am_liam', .7), ('am_onyx', .3)), 'GRIZZLY': V(('am_onyx', .8), ('am_adam', .2)), 'WOLVERINES': V(('am_fenrir', .6), ('am_puck', .4), sp=1.1), 'STEEL': V(('am_fenrir', .4), ('am_echo', .6)),
  'TALON': V(('am_puck', .6), ('am_echo', .4)), 'SPECTRE': V(('am_onyx', .6), ('am_liam', .4)), 'ARC LIGHT': V(('am_adam', .8), ('am_echo', .2), sp=1.0),
  'BONE': V(('am_puck', .4), ('am_michael', .6)), 'GHOST': V(('am_onyx', .9), ('am_eric', .1), sp=1.0), 'DELTA': V(('am_fenrir', .8), ('am_adam', .2), sp=1.0),
  'GREEN LIGHT': V(('am_echo', .7), ('am_onyx', .3), sp=1.0), 'IOWA': V(('am_adam', .5), ('am_onyx', .5), sp=1.0), 'NASSAU': V(('am_michael', .6), ('am_echo', .4)),
  'CARON': V(('am_eric', .6), ('am_liam', .4)), 'BARNSTABLE': V(('am_liam', .5), ('am_adam', .5)),
  'NIGHTHAWK': V(('am_liam', .5), ('am_eric', .5), sp=1.05),          # Canadian CF-18 pilots (accent by respelling in the game)
  'VAUTOUR': V(('ff_siwis', .55), ('am_onyx', .45), sp=1.0),          # French Gazelle crews: the French voice blended deeper, speaking English
}
AUTO = [(('am_michael', .5), ('am_echo', .5)), (('am_eric', .5), ('am_puck', .5)), (('am_liam', .5), ('am_adam', .5)), (('am_fenrir', .5), ('am_echo', .5)), (('am_onyx', .5), ('am_puck', .5))]
# branch callsigns speak with their parent's recordings, pitched apart
ALIAS = {'LANCER': ('RIFLES', .93), 'GUNNER': ('RIFLES', 1.07), 'BIG GUN': ('REDLEG', .94), 'STEEL RAIN': ('REDLEG', 1.06), 'STINGER': ('SKYGUARD', 1.06),
         'FALKE': ('SKYGUARD', .93), 'THUNDER': ('HAMMER', 1.06), 'WARHORSE': ('HAMMER', .93), 'DEMO': ('PIONEER', 1.06), 'SOWER': ('PIONEER', .94)}
KEYCALLS = ['Missile launch!', 'Rocket launch! Take cover!', 'Incoming!', 'Breach! Breach!', 'Spetsnaz!', 'Atomic demolition! Heads down!', 'Nuclear strike inbound!',
            'Command vehicle sighted!', 'We are about to lose the line!', 'Key calls on.', 'All radio traffic on.']
W = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
def num(n): return W[n] if n < 20 else (TENS[n // 10] + ('-' + W[n % 10] if n % 10 else '')) if n < 100 else str(n)
NUMS = list(range(1, 31)) + [35, 40, 45, 50, 60, 70, 75, 80, 90, 100, 120, 150, 200]
NUMW = {num(i) for i in range(0, 201)}
def say(cs): return '-'.join(' '.join(num(int(w)).capitalize() if w.isdigit() else w.capitalize() for w in part.split()) for part in re.sub(r'\s*-\s*', '-', cs).split('-'))
def bank(f): return ALIAS[f][0] if f in ALIAS else f
USE = collections.Counter()
ENDS = ['', '.', ',', '!']

NEWCALL = set()   # call-up and sign-off variants added in build 78
def gather():
    clips = collections.defaultdict(set)          # (bankfam, text) -> set of packs
    seen = collections.Counter(); fams = collections.defaultdict(lambda: [set(), set()])   # family -> [callsign numbers, missions]
    slotted = collections.defaultdict(lambda: collections.defaultdict(set))                # bankfam -> pack -> places spoken there
    pends = collections.defaultdict(set); nends = collections.defaultdict(set)              # punctuation seen after places / counts
    def add(need, pack, places):
        if not need: return
        b = bank(need['f'])
        for w, P in zip(need['whole'], need['parts']):
            seen[(b, w)] += 1
            for p in P: USE[(b, p)] += 1
            if len(P) == 1 and P[0] == w: clips[(b, w)].add(pack); continue
            clips.setdefault((b, '#whole:' + w), set()).add(pack)
            for p in P:
                core = p.rstrip('.,!?'); end = p[len(core):]
                if core in places: slotted[b][pack] |= set(places); pends[b].add(end); clips[(b, core + '.')].add(pack)   # places and counts: one take each
                elif core in NUMW: nends[b].add(end); clips[(b, core)].add('common')
                else: clips[(b, p)].add(pack)
    def callsign(fr):
        m = re.match(r'^(.*?)[\s]+(\d+(?:-\d+)?)$', fr.strip().upper()) if fr else None
        return (m.group(1), m.group(2)) if m else (fr.strip().upper() if fr else '', None)
    for fn in sorted(glob.glob('/tmp/vox/cap/m*.json')):
        pack = os.path.basename(fn)[:-5]
        for r in json.load(open(fn)).values():
            for c in r['lines']:
                for nd in c['need']: add(nd, pack, r['places'])
                f, n = callsign('BLACKHORSE 6' if c['src'] == 'cmd' else c['from']); fams[f][1].add(pack)
                if n: fams[f][0].add(n)
    if os.path.exists('/tmp/vox/scen_need.json'):
        for c in json.load(open('/tmp/vox/scen_need.json')):
            for nd in c['need']: add(nd, 'common', c['places'])
            f, n = callsign(c['from']); fams[f][1].add('common')
            if n: fams[f][0].add(n)
    for (b, w), n in list(seen.items()):              # a slotted sentence heard more than once is also recorded whole
        k = (b, '#whole:' + w)
        if k in clips: clips[(b, w)] = clips.pop(k) if n >= 3 else None
    for k in [k for k, v in clips.items() if v is None or k[1].startswith('#whole:')]: clips.pop(k, None)
    # slots: every place of the missions a family spoke in, and counts, each with the punctuation that can follow them
    for b, P in slotted.items():
        for pack, places in P.items():
            for pl in places: clips[(b, pl + '.')].add(pack)       # one take per place; the game falls back to it for other punctuation
    for b in nends:
        for i in NUMS: clips[(b, num(i))].add('common')
    for b in set(k[0] for k in clips): clips[(b, 'Over.')].add('common'); clips[(b, 'Out.')].add('common'); NEWCALL.add((b, 'Out.'))
    # call-ups: every family's callsign numbers 1-8 (and the ones heard), both ways a call opens
    for f, (ns, packs) in fams.items():
        if not f: continue
        b = bank(f); nums = set(ns) | ({str(i) for i in range(1, 9)} if ns else set())
        for n in nums:
            cs = say(f'{f} {n}')
            if f == 'BLACKHORSE': clips[(b, 'All stations, Blackhorse Six.')].add('common'); clips[(b, 'All stations, this is Six.')].add('common'); NEWCALL.add((b, 'All stations, this is Six.'))
            for w in (f'Blackhorse Six, {cs}.', f'{cs}!', f'Six, {cs}.', f'{cs}.'): clips[(b, w)].add('common')
            NEWCALL.update({(b, f'Six, {cs}.'), (b, f'{cs}.')})
        if not ns:
            cs = say(f)
            for w in (f'Blackhorse Six, {cs}.', f'{cs}!', f'Six, {cs}.', f'{cs}.'): clips[(b, w)].add('common')
            NEWCALL.update({(b, f'Six, {cs}.'), (b, f'{cs}.')})
    clips[('KING', 'Fire!')].add('common')          # the howitzer section chief, spoken only with all radio on
    for t in KEYCALLS:
        for s in re.split(r'(?<=[.!?])\s+', t): clips[('BLACKHORSE', s)].add('common')
    # anything used in three or more missions goes in the shared pack
    for k, v in clips.items():
        if 'common' in v or len(v) >= 3: clips[k] = {'common'}
    pool = {}
    for f in fams:
        if not f: continue
        pool[f] = [bank(f), ALIAS[f][1] if f in ALIAS else 1]
    for f, (b, r) in ALIAS.items(): pool[f] = [b, r]
    for b in set(k[0] for k in clips): pool.setdefault(b, [b, 1])
    return clips, pool

K = None; STY = {}
def voice_of(b):
    if b in VOICE: return VOICE[b]
    h = int(hashlib.md5(b.encode()).hexdigest(), 16); return (list(AUTO[h % len(AUTO)]), 1.05)
def init():
    global K
    from kokoro_onnx import Kokoro
    import onnxruntime as ort
    so = ort.SessionOptions(); so.intra_op_num_threads = 1; so.inter_op_num_threads = 1
    K = Kokoro.from_session(ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider']), VOICES)
def cname(b, t): return os.path.join(CACHE, re.sub(r'[^A-Za-z0-9]+', '_', f'{b}_{t}')[:80] + '_' + hashlib.md5(f'{b}|{t}|{voice_of(b)}'.encode()).hexdigest()[:10] + '.mp3')
def render(job):
    b, t = job; fn = cname(b, t)
    if os.path.exists(fn): return b, t, fn
    mix, sp = voice_of(b)
    if b not in STY: STY[b] = sum(K.get_voice_style(n) * w for n, w in mix)
    try: a, sr = K.create(t, voice=STY[b], speed=sp * (1.12 if '!' in t else 1.0), lang='en-us')
    except Exception as e: print('FAIL', b, t, e, flush=True); return b, t, None
    a = np.asarray(a, dtype=np.float32)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
    a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f: f.write(a.tobytes()); raw = f.name
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn + '.tmp.mp3'], check=True)
    os.replace(fn + '.tmp.mp3', fn); os.unlink(raw); return b, t, fn

if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True); os.makedirs(OUTDIR, exist_ok=True)
    clips, pool = gather()
    only = [a[5:].split(',') for a in sys.argv[1:] if a.startswith('only=')]
    if only: sys.argv = [a for a in sys.argv if not a.startswith('only=')]
    jobs = sorted(clips); todo = sorted([j for j in jobs if not os.path.exists(cname(*j))], key=lambda j: -(USE.get(j, 0) + (3 if 'common' in clips[j] else 0)))
    if only: todo = [j for j in todo if j[0] in only[0]]
    if 'newlines' in sys.argv:   # just the clips that the most recently added lines need (marked in scen_need.json)
        sys.argv.remove('newlines'); want = set()
        for c in json.load(open('/tmp/vox/scen_need.json')):
            if not c.get('fpf'): continue
            for nd in c['need']:
                if not nd: continue
                b = bank(nd['f'])
                for w, P in zip(nd['whole'], nd['parts']):
                    want.add((b, w))
                    for x in P: core = x.rstrip('.,!?'); want.add((b, core if core in NUMW else x))
        FAMN = collections.Counter(b for b, _ in clips)
        todo = [j for j in todo if j in want] + sorted([j for j in todo if j in NEWCALL and j not in want], key=lambda j: -FAMN[j[0]])   # (NEWCALL clips are cached after build 78)   # new lines first, then the shortened call-ups, busiest families first
    byb = collections.Counter(b for b, _ in jobs)
    print('clips', len(jobs), 'to render', len(todo), 'families', len(byb), flush=True)
    if sys.argv[1:] == ['plan']: print(byb.most_common()); sys.exit()
    limit = float(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1] != 'pack' else 1e9; t0 = time.time()
    if sys.argv[1:] == ['pack']: todo = []           # write packs from what is already recorded
    with Pool(2, initializer=init) as P:
        for i, _ in enumerate(P.imap_unordered(render, todo, chunksize=8)):
            if i % 200 == 0: print(i, round(time.time() - t0), 's', flush=True)
            if time.time() - t0 > limit: print('time limit, resume later'); P.terminate(); sys.exit(2)
    packs = collections.defaultdict(dict)
    for (b, t), ps in clips.items():
        fn = cname(b, t)
        if not os.path.exists(fn): continue
        d = base64.b64encode(open(fn, 'rb').read()).decode()
        for p in ps: packs[p][f'{b}|{t}'] = d
    for f in glob.glob(OUTDIR + '/*.js'): os.unlink(f)
    # the shared pack is split into files of about 8 MB (artifact hosting refuses files over 20 MB)
    com = packs.pop('common', {}); chunk, size, n = {}, 0, 1
    for k in sorted(com):
        chunk[k] = com[k]; size += len(com[k])
        if size > 8e6: packs['common' + ('' if n == 1 else str(n))] = chunk; chunk, size, n = {}, 0, n + 1
    if chunk: packs['common' + ('' if n == 1 else str(n))] = chunk
    for p, d in packs.items():
        js = '// Fulda Gap \'86 radio voices, ' + p + ': Kokoro-82M (Apache-2.0), generated by tools/voice/build_packs.py\nVOX.addBank(' + json.dumps(d, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + (',' + json.dumps(pool, sort_keys=True, separators=(',', ':')) if p == 'common' else '') + ');\n'
        open(f'{OUTDIR}/{p}.js', 'w').write(js)
    tot = sum(os.path.getsize(f) for f in glob.glob(OUTDIR + '/*.js'))
    print('packs', len(packs), 'total', tot // 1024, 'KB', {p: len(d) for p, d in sorted(packs.items())})
