# Render the radio voice bank: Kokoro-82M (q8 ONNX) -> trimmed, levelled, 11 kHz mono MP3 -> src/07pb_voxdata.js
# usage: build_bank.py capture.json [more.json ...]
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', '..', 'test'))   # for fgpaths
from fgpaths import ROOT, CHROME
import hashlib, json, sys, os, re, base64, subprocess, collections, tempfile
import numpy as np
from multiprocessing import Pool
MODEL = '/tmp/dl/kokoro-q8.onnx'; VOICES = '/tmp/vox/voices.bin'
OUT = f'{ROOT}/src/07pb_voxdata.js'; CACHE = '/tmp/vox/c11'
# speaker voices: a Kokoro voice or a blend of two, and a base speed
VOICE = {
  'cmd':   ([('am_michael', .7), ('am_onyx', .3)], 1.0),    # squadron commander: steady, lower
  'scout': ([('am_puck', 1.0)], 1.1),                        # scout: quick
  'r1':    ([('am_fenrir', 1.0)], 1.06),
  'r2':    ([('am_eric', .5), ('am_michael', .5)], 1.06),
  'r3':    ([('am_liam', .6), ('am_puck', .4)], 1.08),
  'a1':    ([('am_adam', .6), ('am_fenrir', .4)], 1.0),
  'a2':    ([('am_onyx', .5), ('am_echo', .5)], 1.02),
  'met':   ([('af_heart', 1.0)], 1.0),                       # weather officer
}
FAM = {'BLACKHORSE': ['cmd'], 'SABRE': ['scout'], 'RIFLES': ['r1', 'r2', 'r3'], 'REDLEG': ['a1', 'a2'], 'MET': ['met']}
W = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = ['', '', 'twenty', 'thirty']
def num(n): return W[n] if n < 20 else TENS[n // 10] + ('-' + W[n % 10] if n % 10 else '')
def say(cs): return ' '.join(w.capitalize() if not w.isdigit() else num(int(w)).capitalize() for w in cs.split())

def gather(files):
    need = collections.defaultdict(set); places = set(); fams_num = set()
    for f in files:
        for r in json.load(open(f)).values():
            places |= set(r['places'])
            for c in r['lines']:
                for n in c['need']:
                    if not n: continue
                    fam = [k for k, v in FAM.items() if n['v'] in v][0]
                    for v in FAM[fam]:                      # every voice of the family can say it
                        for w in n['whole']: need[v].add(w)
                        for P in n['parts']:
                            for p in P: need[v].add(p)
    for v in list(need):                                     # slots: places with each punctuation, counts 1-30
        for pl in places:
            pl = pl.replace('Wenigentaft', 'Wennigen-taft')
            for e in ['', '.', ',', '!']: need[v].add(pl + e)
        for i in range(1, 31): need[v].add(num(i))
        need[v].add('Over.')
    for fam, vs in FAM.items():                              # call-ups for callsign numbers 1-6
        for i in range(1, 7):
            cs = say(f'{fam} {i}'); v = vs[i % len(vs)]
            if fam == 'BLACKHORSE': need[v].add('All stations, Blackhorse Six.'); continue
            need[v].add(f'Blackhorse Six, {cs}.'); need[v].add(f'{cs}!')
    for t in ['Missile launch!', 'Rocket launch!', 'Take cover!', 'Incoming!', 'Breach!', 'Spetsnaz!', 'Atomic demolition!', 'Heads down!', 'Nuclear strike inbound!',
              'Command vehicle sighted!', 'We are about to lose the line!', 'Key calls on.', 'All radio traffic on.']:
        need['cmd'].add(t)
    return need

K = None; STY = {}
def init():
    global K
    from kokoro_onnx import Kokoro
    K = Kokoro(MODEL, VOICES)
    for v, (mix, sp) in VOICE.items(): STY[v] = sum(K.get_voice_style(n) * w for n, w in mix)

def render(job):
    v, t = job
    fn = os.path.join(CACHE, re.sub(r'[^A-Za-z0-9]+', '_', f'{v}_{t}')[:90] + f'_{hashlib.md5(t.encode()).hexdigest()[:8]}.mp3')
    if os.path.exists(fn): return v, t, fn
    sp = VOICE[v][1] * (1.12 if '!' in t else 1.0)
    a, sr = K.create(t, voice=STY[v], speed=sp, lang='en-us')
    a = np.asarray(a, dtype=np.float32)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]     # trim silence, keep 20 ms lead, 40 ms tail
    rms = np.sqrt(np.mean(a ** 2)) + 1e-9; a = a * (.12 / rms); a = np.clip(a, -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f: f.write(a.tobytes()); raw = f.name
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn], check=True)
    os.unlink(raw); return v, t, fn

if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    need = gather(sys.argv[1:])
    jobs = sorted((v, t) for v, S in need.items() for t in S)
    print('clips', len(jobs), {v: len(S) for v, S in need.items()}, flush=True)
    out = {}
    with Pool(2, initializer=init) as P:
        for i, (v, t, fn) in enumerate(P.imap_unordered(render, jobs, chunksize=4)):
            out[f'{v}|{t}'] = base64.b64encode(open(fn, 'rb').read()).decode()
            if i % 100 == 0: print(i, flush=True)
    js = '// generated by tools/voice/build_bank.py: Kokoro-82M voices (Apache-2.0), 11 kHz 16 kbps MP3\nVOX.addBank(' + json.dumps(out, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + ');\n'
    open(OUT, 'w').write(js); print('wrote', OUT, len(js), 'bytes')
