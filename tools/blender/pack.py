"""Turn the mission 1 Blender renders (tools/blender/m1.py) into game sprites and a test build of the game.

    python3 tools/blender/pack.py RENDERS [--no-outline]

1. Each frame is shrunk 4x to the game's own sprite size (Lanczos), its edge made hard like the rest of the pixel
   art (a pixel is solid once a quarter covered, so thin barrels survive), and given the game's 1-pixel dark outline. Frames go into one strip per set, 32 headings.
2. Shadow strips come from each frame's silhouette in the game's shadow colour; wrecks are the hull strip charred.
3. out/fulda-gap-86-blender-test.html is the normal build with these strips added and a small script that puts
   them in place of the mission 1 sprites every time the game builds its sprites. The normal build is untouched.
"""
import base64, io, json, os, sys
from PIL import Image, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = sys.argv[1]; OUTLINE = '--no-outline' not in sys.argv
OUT_DIR = os.path.join(ROOT, 'preview', 'mission1'); os.makedirs(OUT_DIR, exist_ok=True)
SHADOW = (8, 10, 6, 95); EDGE = (14, 12, 10, 235)
# A pixel becomes solid when at least this much of it is covered (0-255). Half (128) drops barrels under a pixel
# wide whenever they lie along a row or column, so they flicker in and out as a turret turns; a quarter keeps them.
CUT = 64


def shrink(im, k=4):
    im = im.convert('RGBA'); w, h = im.size
    # premultiply before resampling so transparent pixels don't bleed their colour into the edges
    r, g, b, a = im.split(); pm = Image.merge('RGBA', [Image.composite(ch, Image.new('L', im.size, 0), a) for ch in (r, g, b)] + [a])
    pm = pm.resize((round(w / k), round(h / k)), Image.LANCZOS)
    px = pm.load(); W, H = pm.size; out = Image.new('RGBA', (W, H)); o = out.load()
    for y in range(H):
        for x in range(W):
            R, G, B, A = px[x, y]
            if A >= CUT: o[x, y] = (min(255, R * 255 // A), min(255, G * 255 // A), min(255, B * 255 // A), 255)
    return out


def outline(im):
    if not OUTLINE: return im
    W, H = im.size; a = im.load(); out = im.copy(); o = out.load()
    for y in range(H):
        for x in range(W):
            if a[x, y][3]: continue
            if any(0 <= x + dx < W and 0 <= y + dy < H and a[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[x, y] = EDGE
    return out


def shadow(im):
    m = im.split()[3]; s = Image.new('RGBA', im.size, SHADOW); s.putalpha(m.point(lambda v: SHADOW[3] if v else 0)); return s


def char(im):
    """A burnt-out wreck: dark, brownish, a little soot."""
    rgb = ImageEnhance.Color(im.convert('RGB')).enhance(.25); rgb = ImageEnhance.Brightness(rgb).enhance(.45)
    r, g, b = rgb.split(); rgb = Image.merge('RGB', (r.point(lambda v: min(255, int(v * 1.15))), g, b.point(lambda v: int(v * .8))))
    out = rgb.convert('RGBA'); out.putalpha(im.split()[3]); return out


def strip(frames):
    S = max(max(f.size) for f in frames); st = Image.new('RGBA', (S * len(frames), S))
    for i, f in enumerate(frames): st.alpha_composite(f, (i * S + (S - f.width) // 2, (S - f.height) // 2))
    return st, S


def b64(im):
    buf = io.BytesIO(); im.save(buf, 'PNG', optimize=False); return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def info(unit):
    d = {}
    for line in open(os.path.join(SRC, unit, 'info.txt')):
        k, v = line.strip().split('='); d[k] = v
    return d


DATA, META = {}, {}
def add(key, frames, **meta):
    st, S = strip(frames); st.save(os.path.join(OUT_DIR, key + '.png'))
    DATA[key] = b64(st); META[key] = dict(S=S, n=len(frames), **meta)
    if meta.get('static'): return
    sh, _ = strip([shadow(f) for f in frames]); DATA[key + '_sh'] = b64(sh)


for unit, sets in [('bmp', ['hull', 'tur']), ('brdm', ['hull']), ('ace', ['hull']), ('a10', ['hull'])]:
    inf = info(unit); ppm = float(inf['ppm']) / 4
    for s in sets:
        frames = [outline(shrink(Image.open(os.path.join(SRC, unit, f'{s}_{i:02d}.png')))) for i in range(32)]
        add(f'{unit}_{s}', frames, tox=round(float(inf['pivot']) * ppm) if s == 'tur' else 0)
        if s == 'hull' and unit in ('bmp', 'brdm'): add(f'{unit}_wreck', [char(f) for f in frames])
for unit in ('trench1', 'trench2', 'empl'):
    im = outline(shrink(Image.open(os.path.join(SRC, unit, 'static.png'))))
    im.save(os.path.join(OUT_DIR, unit + '.png')); DATA[unit] = b64(im); META[unit] = dict(static=True, w=im.width, h=im.height)

PATCH = r"""
<script id="blender-mission1">
/* Blender test build (tools/blender/pack.py): mission 1's BMP-1, BRDM-2, M9 ACE, A-10, trenches and emplacement
   replaced by sprites rendered in Blender. The game builds its sprites again on some settings changes (winter,
   quality), so the swap is repeated after every buildSprites. */
(() => {
  const D = __DATA__, META = __META__, IM = {};
  const blank = (S) => { const c = document.createElement('canvas'); c.width = S * 32; c.height = S; return c; };
  const set = (k, old) => ({ n: 32, S: META[k].S, w: old ? old.w : META[k].S, h: old ? old.h : META[k].S, lazy: false, fr: [IM[k]], sh: [IM[k + '_sh'] || blank(META[k].S)] });
  function apply() {
    if (typeof SPR === 'undefined' || !SPR.bmp || !IM.bmp_hull) return;
    SPR.bmp.hull = set('bmp_hull', SPR.bmp.hull); SPR.bmp.tur = set('bmp_tur', SPR.bmp.tur); SPR.bmp.tox = META.bmp_tur.tox; SPR.bmp.wreck = set('bmp_wreck');
    SPR.brdm.hull = set('brdm_hull', SPR.brdm.hull); SPR.brdm.wreck = set('brdm_wreck');
    const A = SPR.veh.ace; A.hull = set('ace_hull', A.hull); A.tur = { n: 32, S: 2, w: 1, h: 1, lazy: false, fr: [blank(2)], sh: [blank(2)] }; A.tox = 0;
    SPR.a10 = set('a10_hull', SPR.a10);
    SPR.trench[1] = IM.trench1; SPR.trench[2] = IM.trench2; SPR.empl = IM.empl;
    window.__blender = true;
  }
  if (typeof buildSprites === 'function') { const orig = buildSprites; buildSprites = function () { const r = orig.apply(this, arguments); apply(); return r; }; }
  Promise.all(Object.entries(D).map(([k, src]) => new Promise(ok => { const i = new Image(); i.onload = () => {
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); IM[k] = c; ok(); }; i.src = src; })))
    .then(() => { apply(); if (typeof buildUI === 'function' && typeof UI !== 'undefined' && UI.icon) try { buildUI(); } catch (e) {} });
})();
</script>
"""
game = open(os.path.join(ROOT, 'out', 'fulda-gap-86.html'), encoding='utf-8').read()
patch = PATCH.replace('__DATA__', json.dumps(DATA)).replace('__META__', json.dumps(META))
i = game.rfind('</body>'); test = game[:i] + patch + game[i:] if i >= 0 else game + patch
dst = os.path.join(ROOT, 'out', 'fulda-gap-86-blender-test.html'); open(dst, 'w', encoding='utf-8').write(test)
print('sprites', {k: (v.get('S'), v.get('tox')) if not v.get('static') else (v['w'], v['h']) for k, v in META.items()})
print('test build', dst, round(len(test) / 1e6, 2), 'MB (normal build', round(len(game) / 1e6, 2), 'MB)')
