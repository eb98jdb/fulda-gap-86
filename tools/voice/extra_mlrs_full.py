# MLRS full salvo (20 Dec): records the STEEL RAIN full-salvo calls into voice/common11.js. STEEL RAIN borrows the
# REDLEG voice (ALIAS in build_packs.py), so the clips are keyed under REDLEG, the keys taken from the built page's
# own VOX.need so every line finds its clips. Needs ./build.sh first, playwright, kokoro-onnx and the v1.0 int8 model
# and voices in /tmp/dl (kokoro-onnx GitHub release model-files-v1.0).
import sys, os, re, json, base64, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
import build_packs as bp
import numpy as np
from playwright.sync_api import sync_playwright
bp.MODEL = '/tmp/dl/kokoro-v1.0.int8.onnx'; bp.VOICES = '/tmp/dl/voices-v1.0.bin'
FAM = 'REDLEG'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.goto('file://' + bp.ROOT + '/out/voices/index.html'); pg.wait_for_timeout(800)
    # every sentence of every plan call, with the key the game will look up and the text to speak
    need = pg.evaluate("""f => { const out = []; for (const L of Object.values(MLRS_FULL)) for (const line of L) { const n = VOX.need(line, f + ' 1'); VOX.sentences(line).forEach((s, i) => out.push([n.whole[i], s])); } return out; }""", FAM)
    b.close()
bp.init(); K = bp.K; out = {}
mix, sp = bp.voice_of(FAM); sty = sum(K.get_voice_style(n) * w for n, w in mix)
for key, s in need:
    if f'{FAM}|{key}' in out: continue
    a, sr = K.create(s, voice=sty, speed=sp * (1.12 if '!' in s else 1.0), lang='en-us'); a = np.asarray(a, dtype=np.float32)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
    a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f: f.write(a.tobytes()); raw = f.name
    fn = raw + '.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn], check=True)
    out[f'{FAM}|{key}'] = base64.b64encode(open(fn, 'rb').read()).decode(); print(FAM, '|', key, flush=True)
js = "// Fulda Gap '86 radio voices, common11: Kokoro-82M (Apache-2.0); 20 Dec MLRS full-salvo calls (STEEL RAIN, REDLEG voice); same render settings as tools/voice/build_packs.py\nVOX.addBank(" + json.dumps(out, sort_keys=True, separators=(',', ':')) + ");\n"
open(bp.ROOT + '/voice/common11.js', 'w').write(js); print('clips', len(out), 'bytes', len(js))
