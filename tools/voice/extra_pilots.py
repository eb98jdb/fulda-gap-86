# common13 (22 Dec): pilots ejecting and being rescued (PILOT.say in src/07zz_eject.js) and Nail calling the F-104s (F104.say.nail), into voice/common13.js.
# The F-104 pilots' own Mayday calls are in extra_f104.py, with their accent. Needs ./build.sh first, playwright,
# kokoro-onnx and the v1.0 int8 model and voices in /tmp/dl (kokoro-onnx GitHub release model-files-v1.0).
import sys, os, json, base64, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
import build_packs as bp
import numpy as np
from playwright.sync_api import sync_playwright
bp.MODEL = '/tmp/dl/kokoro-v1.0.int8.onnx'; bp.VOICES = '/tmp/dl/voices-v1.0.bin'
bp.VOICE['JOLLY'] = bp.V(('am_michael', .4), ('am_onyx', .3), ('am_puck', .3), sp=1.04)   # the rescue helicopter: a new family
WHO = {'HOG': ['mayday'], 'PIG': ['mayday'], 'BLACKBIRD': ['mayday'], 'JOLLY': ['jolly', 'jollyOut'], 'KEYHOLE': ['linkS', 'linkI', 'hip', 'hipOut'],
       'STEEL': ['link'], 'NAIL': ['link', 'nail'], 'GRIZZLY': ['link']}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=bp.CHROME); pg = b.new_page()
    pg.goto('file://' + bp.ROOT + '/out/voices/index.html'); pg.wait_for_timeout(800)
    need = pg.evaluate("""(W) => __TD.ev(`(W => { const out = []; for (const f in W) for (const k of W[f]) for (const line of PILOT.say[k] || F104.say[k]) { const n = VOX.need(line, f + ' 2-1'); VOX.sentences(line).forEach((s, i) => out.push([f, n.whole[i], s])); }
      return out; })(${JSON.stringify(W)})`)""", WHO)
    b.close()
bp.init(); K = bp.K; out = {}
for f, key, s in need:
    if f'{f}|{key}' in out: continue
    mix, sp = bp.VOICE[f]; sty = sum(K.get_voice_style(n) * w for n, w in mix)
    a, sr = K.create(key.replace('Allgäu', 'Ahlgoy'), voice=sty, speed=sp * (1.1 if '!' in s else 1.0), lang='en-us'); a = np.asarray(a, dtype=np.float32)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
    a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as t: t.write(a.tobytes()); raw = t.name
    fn = raw + '.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn], check=True)
    out[f'{f}|{key}'] = base64.b64encode(open(fn, 'rb').read()).decode(); print(f'{len(a) / sr:.1f}s', f, key, flush=True)
js = "// Fulda Gap '86 radio voices, common13: Kokoro-82M (Apache-2.0); 22 Dec pilots ejecting and rescued; see tools/voice/extra_pilots.py\nVOX.addBank(" + json.dumps(out, sort_keys=True, separators=(',', ':')) + ',{"JOLLY":["JOLLY",1]});\n'
open(bp.ROOT + '/voice/common13.js', 'w').write(js); print('clips', len(out), 'bytes', len(js))
