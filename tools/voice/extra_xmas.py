# voice/xmas.js (24 Dec): the Christmas greetings over the radio on the title screen (XMAS.RADIO in src/08c_xmasradio.js). The game
# loads this pack only at Christmas. Needs ./build.sh first, playwright, kokoro-onnx and the v1.0 int8 model and voices in /tmp/dl
# (kokoro-onnx GitHub release model-files-v1.0). A line whose words change must be recorded again, or it is not spoken.
import sys, os, re, json, base64, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
import build_packs as bp
import numpy as np
from playwright.sync_api import sync_playwright
bp.MODEL = '/tmp/dl/kokoro-v1.0.int8.onnx'; bp.VOICES = '/tmp/dl/voices-v1.0.bin'
VOICE = dict(bp.VOICE, **{'OP ALPHA': ([('am_liam', .5), ('am_adam', .5)], 1.03), 'GRENZSCHUTZ': ([('bm_daniel', .5), ('am_onyx', .5)], .98)})
SAY = [(r'\bOP Alpha\b', 'O P Alpha')]
GERMAN = [('Grenzschutz', 'ɡʁˈɛntsʃʊts'), ('Eschwege', 'ˈɛʃveːɡə'), ('Frohe Weihnachten', 'fʁˈoːə vˈaɪnaxtən')]   # said as a German says them
def accent(p):   # as in extra_f104.py
    for a, b in [('ð', 'z'), ('θ', 's'), ('w', 'v'), ('ɹ', 'ʁ'), ('ɾ', 't'), ('ʤ', 'ʧ'), ('æ', 'ɛ'), ('ʌ', 'a')]: p = p.replace(a, b)
    return re.sub(r'([bdɡvz])(?=[\s,.!?;:]|$)', lambda m: {'b': 'p', 'd': 't', 'ɡ': 'k', 'v': 'f', 'z': 's'}[m.group(1)], p)
def german(K, t):
    out = []
    for bit in re.split('(' + '|'.join(w for w, _ in GERMAN) + ')', t):
        if bit.strip(): out.append(dict(GERMAN).get(bit) or (accent(K.tokenizer.phonemize(bit, 'en-gb')) if re.search(r'\w', bit) else bit))
    return re.sub(r'\s+([,.!?])', r'\1', ' '.join(out))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=bp.CHROME); pg = b.new_page()
    pg.goto('file://' + bp.ROOT + '/out/voices/index.html'); pg.wait_for_timeout(800)
    need = pg.evaluate("""() => __TD.ev(`(() => { const out = []; for (const X of XMAS.RADIO) for (const [who, line] of X) { const n = VOX.need(line, who); VOX.sentences(line).forEach((s, i) => out.push([n.f, n.whole[i], s])); } return out; })()`)""")
    b.close()
bp.init(); K = bp.K; out = {}
for f, key, s in need:
    v = bp.bank(f)   # THUNDER speaks with HAMMER's voice, as in the battles
    if f'{v}|{key}' in out: continue
    mix, sp = VOICE[v]; sty = sum(K.get_voice_style(n) * w for n, w in mix); t = key
    for a, c in SAY: t = re.sub(a, c, t)
    if f == 'GRENZSCHUTZ': t = german(K, t); a, sr = K.create(t, voice=sty, speed=sp, is_phonemes=True)
    else: a, sr = K.create(t, voice=sty, speed=sp, lang='en-gb' if f == 'ROYAL ANGLIANS' else 'en-us')
    a = np.asarray(a, dtype=np.float32); env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
    a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as w: w.write(a.tobytes()); raw = w.name
    fn = raw + '.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn], check=True)
    out[f'{v}|{key}'] = base64.b64encode(open(fn, 'rb').read()).decode(); print(f'{len(a) / sr:.1f}s', f, '|', t, flush=True)
pool = {f: list(bp.ALIAS.get(f, (f, 1))) for f in sorted({f for f, _, _ in need})}   # every speaker, because no other pack may be loaded yet on the title screen
js = "// Fulda Gap '86 radio voices, xmas: Kokoro-82M (Apache-2.0); 24 Dec Christmas greetings on the title screen; see tools/voice/extra_xmas.py\nVOX.addBank(" + json.dumps(out, sort_keys=True, separators=(',', ':')) + "," + json.dumps(pool) + ");\n"
open(bp.ROOT + '/voice/xmas.js', 'w').write(js); print('clips', len(out), 'bytes', len(js))
