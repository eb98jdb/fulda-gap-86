# common12 (22 Dec): the F-104 Starfighter pilots (ALLGÄU), West Germans speaking English, into voice/common12.js.
# Kokoro has no German voice, so the accent is made in the phonemes: "th" becomes z or s, w becomes v, the r is a
# German one and the last consonant of a word loses its voice. Needs ./build.sh first, playwright, kokoro-onnx and
# the v1.0 int8 model and voices in /tmp/dl (kokoro-onnx GitHub release model-files-v1.0).
import sys, os, re, json, base64, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = ['x']
import build_packs as bp
import numpy as np
from playwright.sync_api import sync_playwright
bp.MODEL = '/tmp/dl/kokoro-v1.0.int8.onnx'; bp.VOICES = '/tmp/dl/voices-v1.0.bin'
FAM, MIX, SPEED = 'ALLGÄU', [('bm_daniel', .5), ('am_onyx', .5)], 1.02
SPOKEN = [('Allgäu', 'Ahlgoy'), ('Memmingen', 'Memmingen')]
# what any pilot under SAM fire may say (updSAM and updSamMissile in 07n_newunits.js)
SAM = ['SAM launch! SA-8 at my six, breaking!', 'Missile in the air, radar guided! Chaff, chaff!', 'Gecko launch, defending!', 'Heat-seeker! Gopher launch, flares!',
       'SA-13 off the rail, breaking hard!', 'Missile launch, IR! Flares, flares!', 'Defeated the missile, continuing.', 'I am hit, I am hit! Pressing on but she is barely flying!',
       'Took a SAM, half my systems are out. Dropping what I can!', 'Hit! Hydraulics going, I will do what I can!',
       'Mayday, mayday! She is not going to make it home. Ejecting!', 'I have lost the controls. Punching out!', 'Engine fire, she is going in. Ejecting, ejecting!']   # and PILOT.say.mayday (07zz_eject.js)
def accent(p):
    for a, b in [('ð', 'z'), ('θ', 's'), ('w', 'v'), ('ɹ', 'ʁ'), ('ɾ', 't'), ('ʤ', 'ʧ'), ('æ', 'ɛ'), ('ʌ', 'a')]: p = p.replace(a, b)
    return re.sub(r'([bdɡvz])(?=[\s,.!?;:]|$)', lambda m: {'b': 'p', 'd': 't', 'ɡ': 'k', 'v': 'f', 'z': 's'}[m.group(1)], p)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=bp.CHROME); pg = b.new_page()
    pg.goto('file://' + bp.ROOT + '/out/voices/index.html'); pg.wait_for_timeout(800)
    need = pg.evaluate("""([f, sam]) => { const out = []; for (const L of [...Object.keys(F104.say).filter(k => k !== 'nail').map(k => F104.say[k]), sam]) for (const line of L) { const n = VOX.need(line, f + ' 1'); VOX.sentences(line).forEach((s, i) => out.push([n.whole[i], s])); } return out; }""", [FAM, SAM])
    b.close()
bp.init(); K = bp.K; out = {}; sty = sum(K.get_voice_style(n) * w for n, w in MIX)
for key, s in need:
    if f'{FAM}|{key}' in out: continue
    t = key
    for a, c in SPOKEN: t = t.replace(a, c)
    ph = accent(K.tokenizer.phonemize(t, 'en-gb'))
    a, sr = K.create(ph, voice=sty, speed=SPEED * (1.1 if '!' in s else 1.0), is_phonemes=True); a = np.asarray(a, dtype=np.float32)
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.where(env > .012)[0]
    if len(on): a = a[max(0, on[0] - 480): on[-1] + 960]
    a = np.clip(a * (.12 / (np.sqrt(np.mean(a ** 2)) + 1e-9)), -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f: f.write(a.tobytes()); raw = f.name
    fn = raw + '.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', raw, '-ar', '11025', '-c:a', 'libmp3lame', '-b:a', '16k', fn], check=True)
    out[f'{FAM}|{key}'] = base64.b64encode(open(fn, 'rb').read()).decode(); print(f'{len(a) / sr:.1f}s', key, '|', ph, flush=True)
js = "// Fulda Gap '86 radio voices, common12: Kokoro-82M (Apache-2.0); 22 Dec F-104 Starfighter pilots (ALLGÄU, German accent); see tools/voice/extra_f104.py\nVOX.addBank(" + json.dumps(out, sort_keys=True, separators=(',', ':')) + "," + json.dumps({FAM: [FAM, 1]}, ensure_ascii=False) + ");\n"   # without its POOL entry a family is never spoken
open(bp.ROOT + '/voice/common12.js', 'w').write(js); print('clips', len(out), 'bytes', len(js))
