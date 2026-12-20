# common9 (20 Dec; the 505th line reworded the same day: only the reinforced platoon has the gunner): records the adaptive-commander intercepts and the paratroopers' Stinger lines into voice/common9.js.
# Needs kokoro-onnx and the v1.0 int8 model and voices in /tmp/dl (kokoro-onnx GitHub release model-files-v1.0).
import sys, os, re, json, base64, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
import build_packs as bp
import numpy as np
bp.MODEL = '/tmp/dl/kokoro-v1.0.int8.onnx'; bp.VOICES = '/tmp/dl/voices-v1.0.bin'
src = open(bp.ROOT + '/src/07zt_adapt.js').read()
say = json.loads('[' + src[src.index('const AD_SAY = {'):src.index('};', src.index('const AD_SAY = {'))].split('{',1)[1].replace("'", '"').replace('soft:', '"soft":').replace('heavy:', '"heavy":').replace('air:', '"air":').replace('ground:', '"ground":').strip().rstrip(',').join(['{', '}']) + ']')[0]
lines = [('KEYHOLE', l) for v in say.values() for l in v]
lines += [('ALL AMERICAN', 'Blackhorse, All American Two-Six. Division has issued the 505th Stingers. Every reinforced platoon now jumps with its own gunner. Point us at the Hinds.'),
          ('ALL AMERICAN', 'Stinger away! Rotary wing on the road!'), ('ALL AMERICAN', 'Hind in range. Stinger out!')]
SPOKEN = {'505th': 'five-oh-fifth'}
bp.init(); K = bp.K; out = {}
for fam, line in lines:
    for s in re.split(r'(?<=[.!?])\s+', line):
        t = s
        for a, b in SPOKEN.items(): t = t.replace(a, b)
        mix, sp = bp.voice_of(fam); sty = sum(K.get_voice_style(n) * w for n, w in mix)
        a, sr = K.create(t, voice=sty, speed=sp * (1.12 if '!' in t else 1.0), lang='en-us'); a = np.asarray(a, dtype=np.float32)
        env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
        if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
        a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
        with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f: f.write(a.tobytes()); raw = f.name
        fn = raw + '.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn], check=True)
        out[f'{fam}|{s}'] = base64.b64encode(open(fn, 'rb').read()).decode(); print(fam, '|', s, flush=True)
js = "// Fulda Gap '86 radio voices, common9: Kokoro-82M (Apache-2.0); 20 Dec adaptive-commander intercepts and the paratroopers' Stinger; same render settings as tools/voice/build_packs.py\nVOX.addBank(" + json.dumps(out, sort_keys=True, separators=(',', ':')) + ");\n"
open(bp.ROOT + '/voice/common9.js', 'w').write(js); print('clips', len(out), 'bytes', len(js))
