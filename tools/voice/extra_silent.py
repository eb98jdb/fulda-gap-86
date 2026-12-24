# common15 and additions to the mission packs (24 Dec): the radio lines that showed on screen but were never spoken.
# tools/voice/silent_need.json lists them as [station, clip, missions]: made by playing every mission twice with the soak bot and noting
# each sentence VOX.plan could not find. Clips one mission needs go into that mission's pack, the rest into voice/common15.js.
# Needs kokoro-onnx and the v1.0 int8 model and voices in /tmp/dl (kokoro-onnx GitHub release model-files-v1.0). Finished clips are kept in
# /tmp/vox/silent, so a second run only makes what is new.  python3 tools/voice/extra_silent.py
import sys, os, re, json, base64, subprocess, tempfile, hashlib, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
import build_packs as bp
import numpy as np
from multiprocessing import Pool
bp.MODEL = '/tmp/dl/kokoro-v1.0.int8.onnx'; bp.VOICES = '/tmp/dl/voices-v1.0.bin'
HERE = os.path.dirname(os.path.abspath(__file__)); CACHE = '/tmp/vox/silent'; MARK = '// added 24 Dec by tools/voice/extra_silent.py\n'
# stations that had no recordings at all until now
bp.VOICE.setdefault('ARCHANGEL', bp.V(('am_echo', .6), ('am_adam', .4), sp=.98))        # snipers: quiet and unhurried
bp.VOICE.setdefault('NIGHT STALKER', bp.V(('am_eric', .5), ('am_onyx', .5), sp=1.05))   # 160th Little Birds
bp.VOICE['JOLLY'] = bp.V(('am_michael', .4), ('am_onyx', .3), ('am_puck', .3), sp=1.04)   # as in extra_pilots.py
bp.VOICE['ALLGÄU'] = bp.V(('bm_daniel', .5), ('am_onyx', .5), sp=1.02)                # as in extra_f104.py
NEW = ['ARCHANGEL', 'NIGHT STALKER', 'BONE', 'DELTA']
# how a clip is read out, where that differs from its key
SPOKEN = [(r'\bKH-11\b', 'K H eleven'), (r'\bSu-17\b', 'Sue seventeen'), (r'\bMiG-27\b', 'Mig twenty-seven'), (r'\bB61\b', 'B sixty-one'), (r'\bPT-76\b', 'P T seventy-six'), (r'\bAT-5\b', 'A T five'), (r'\bSA-(\d+)\b', r'S A \1'), (r'\bBTR-70\b', 'B T R seventy'), (r'\bBMD-1\b', 'B M D one'), (r'\bR-145\b', 'R one forty-five')]


def path(f, t): return f'{CACHE}/{hashlib.md5(f"{f}|{t}|{bp.voice_of(f)}".encode()).hexdigest()}.mp3'


def make(job):
    f, t = job; fn = path(f, t)
    if os.path.exists(fn): return
    say = t
    for a, b in SPOKEN: say = re.sub(a, b, say)
    mix, sp = bp.voice_of(f); sty = sum(bp.K.get_voice_style(n) * w for n, w in mix)
    a, sr = bp.K.create(say, voice=sty, speed=sp * (1.1 if '!' in t else 1.0), lang='en-us'); a = np.asarray(a, dtype=np.float32)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
    a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as h: h.write(a.tobytes()); raw = h.name
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn + '.tmp.mp3'], check=True)
    os.replace(fn + '.tmp.mp3', fn); os.unlink(raw)


if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True); need = json.load(open(HERE + '/silent_need.json'))
    jobs = [(f, t) for f, t, _ in need]; todo = [j for j in jobs if not os.path.exists(path(*j))]; print('clips', len(jobs), 'to make', len(todo), flush=True)
    with Pool(os.cpu_count(), initializer=bp.init) as P:
        for i, _ in enumerate(P.imap_unordered(make, todo, chunksize=4)):
            if i % 200 == 0: print(i, flush=True)
    packs = collections.defaultdict(dict)
    for f, t, ms in need: packs['common15' if len(ms) != 1 else f'm{ms[0]:02d}'][f'{f}|{t}'] = base64.b64encode(open(path(f, t), 'rb').read()).decode()
    for name, clips in sorted(packs.items()):
        js = json.dumps(clips, sort_keys=True, separators=(',', ':'), ensure_ascii=False); fn = f'{bp.ROOT}/voice/{name}.js'
        if name == 'common15': out = "// Fulda Gap '86 radio voices, common15: Kokoro-82M (Apache-2.0); 24 Dec the lines that were never spoken; see tools/voice/extra_silent.py\nVOX.addBank(" + js + ',' + json.dumps({k: [k, 1] for k in NEW}) + ');\n'
        else: out = open(fn, encoding='utf8').read().split(MARK)[0].rstrip('\n') + '\n' + MARK + 'VOX.addBank(' + js + ');\n'
        open(fn, 'w', encoding='utf8').write(out); print(name, len(clips), 'clips', len(out) // 1024, 'KB')
