"""Pack Blender renders into the HD game's asset files.

    python3 tools/blender/pack_hd.py units RENDERS          units rendered by m1.py --k 3 -> hd/units.js
    python3 tools/blender/pack_hd.py map MAPDIR N           a map rendered by terrain.py   -> hd/mN.js

Each file calls HD_ASSET(name, data) when loaded (src/00_hd.js), so it works opened from disk, on itch.io and on
the web alike. Sprites: renders are 12x the game's sprite density; they are shrunk 2x (premultiplied Lanczos) to
HK = 6 image pixels per buffer pixel and keep soft edges, with a faint dark rim so they read on any ground. One strip
per set, 32 headings; shadows are the silhouette; wrecks are the hull charred."""
import base64, io, json, math, os, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'hd'); os.makedirs(OUT, exist_ok=True)
HK = 6


def shrink(im):
    a = np.asarray(im.convert('RGBA'), np.float32) / 255; pm = a.copy(); pm[..., :3] *= a[..., 3:]
    img = Image.fromarray((pm * 255).astype(np.uint8), 'RGBA'); w, h = img.size
    s = np.asarray(img.resize((w // 2, h // 2), Image.LANCZOS), np.float32) / 255
    al = np.clip(s[..., 3:], 1e-4, 1); rgb = np.clip(s[..., :3] / al, 0, 1); out = np.concatenate([rgb, s[..., 3:]], 2)
    return Image.fromarray((out * 255).astype(np.uint8), 'RGBA')


def grade(im):
    """Renders come out a little pale beside the ground: a touch richer and darker, as the pixel art is."""
    al = im.split()[3]; rgb = im.convert('RGB')
    rgb = ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(rgb).enhance(1.18)).enhance(1.1)).enhance(.86)
    out = rgb.convert('RGBA'); out.putalpha(al); return out


def rim(im, r=2.0, a=.45):
    """A faint dark rim just outside the silhouette, so a vehicle reads on dark or light ground alike."""
    al = im.split()[3]; halo = al.filter(ImageFilter.GaussianBlur(r)).point(lambda v: int(min(255, v * 1.6) * a))
    base = Image.new('RGBA', im.size, (12, 12, 8, 0)); base.putalpha(halo); base.alpha_composite(im); return base


def shadow(im):
    al = im.split()[3].filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: int(v * .42)); s = Image.new('RGBA', im.size, (6, 8, 4, 0)); s.putalpha(al); return s


def char(im):
    rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(.2)).enhance(.38)
    r, g, b = rgb.split(); rgb = Image.merge('RGB', (r.point(lambda v: min(255, int(v * 1.2))), g, b.point(lambda v: int(v * .75))))
    out = rgb.convert('RGBA'); out.putalpha(im.split()[3]); return out


def fit(frames):
    """Pad frames to S*HK pixels (S whole buffer pixels), keeping every frame's centre on the centre."""
    m = max(max(f.size) for f in frames); S = math.ceil(m / HK)
    if (S * HK - m) % 2: S += 1 if (S * HK + HK - m) % 2 == 0 else 0
    D = S * HK; out = []
    for f in frames:
        c = Image.new('RGBA', (D, D)); c.alpha_composite(f, ((D - f.width) // 2, (D - f.height) // 2)); out.append(c)
    return out, S


def strip(frames):
    D = frames[0].width; st = Image.new('RGBA', (D * len(frames), D))
    for i, f in enumerate(frames): st.alpha_composite(f, (i * D, 0))
    return st


def url(im, q=88):
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


def info(d):
    out = {}
    for line in open(os.path.join(d, 'info.txt')):
        k, v = line.strip().split('='); out[k] = v
    return out


def units(src):
    sets, img = {}, {}
    def add(key, frames, **meta):
        frames, S = fit(frames); st = strip(frames); img[key] = url(st); sets[key] = dict(S=S, n=len(frames), **meta)
        img[key + '_sh'] = url(strip([shadow(f) for f in frames]), 80)
        return frames
    for unit, parts in [('bmp', ['hull', 'tur']), ('brdm', ['hull']), ('btr70', ['hull', 'tur']), ('ace', ['hull']), ('m109', ['hull', 'tur']), ('itv', ['hull', 'tur']), ('a10', ['hull'])]:
        inf = info(os.path.join(src, unit)); ppm = float(inf['ppm']) / 2   # image px per metre after the 2x shrink
        for p in parts:
            frames = [rim(grade(shrink(Image.open(os.path.join(src, unit, f'{p}_{i:02d}.png'))))) for i in range(32)]
            fr = add(f'{unit}_{p}', frames, tox=round(float(inf['pivot']) * ppm / HK, 2) if p == 'tur' else 0)
            if p == 'hull' and unit in ('bmp', 'brdm', 'btr70'): add(f'{unit}_wreck', [char(f) for f in frames])
    for k in ('c130', 'uh60'):
        if os.path.exists(os.path.join(src, k)): add(k + '_hull', [rim(grade(shrink(Image.open(os.path.join(src, k, f'hull_{j:02d}.png')))), 1.5, .3) for j in range(32)])
    for who in ('sol', 'inf', 'spz'):   # two walking phases each
        for ph in (0, 1): add(f'{who}{ph}', [rim(grade(shrink(Image.open(os.path.join(src, f'{who}{ph}', f'hull_{i:02d}.png')))), 1.2, .35) for i in range(32)])
    # civilians (2 walking phases each), their cars and tractors, farm animals (2 phases)
    for i in range(4):
        for ph in (0, 1): add(f'civ{i}_{ph}', [rim(grade(shrink(Image.open(os.path.join(src, f'civ{i}_{ph}', f'hull_{j:02d}.png')))), 1.0, .3) for j in range(32)])
    for k in [f'car{i}' for i in range(6)] + ['carW', 'tr0', 'tr1', 'trW', 'teeth']:
        if not os.path.exists(os.path.join(src, k)): continue
        add(k, [rim(grade(shrink(Image.open(os.path.join(src, k, f'hull_{j:02d}.png')))), 1.5, .4) for j in range(32)])
    for k in ('cow', 'cowb', 'cowk', 'sheep', 'horse', 'horsew', 'pig', 'deer', 'boar'):
        for ph in (0, 1): add(f'an_{k}_{ph}', [rim(grade(shrink(Image.open(os.path.join(src, f'an_{k}_{ph}', f'hull_{j:02d}.png')))), .8, .3) for j in range(32)])
    for k in ('trench1', 'trench2', 'trench3', 'empl', 'slot', 'mine', 'loco', 'boxcar', 'flatcar'):
        if not os.path.exists(os.path.join(src, k, 'static.png')): continue
        im = grade(shrink(Image.open(os.path.join(src, k, 'static.png')))); w, h = im.size
        if k == 'slot': im.putalpha(im.split()[3].point(lambda v: int(v * .55)))   # an empty slot is a hint, not a hole
        img[k] = url(im); sets[k] = dict(static=True, w=w, h=h)
    for k in ('gt', 'gt_stump', 'opa_tower', 'opa_stump', 'opa_base'):   # towers.py: side-on towers and OP Alpha's compound
        f = os.path.join(src, 'towers', k + '.png')
        if os.path.exists(f): im = grade(shrink(Image.open(f))); img[k] = url(im); sets[k] = dict(static=True, w=im.width, h=im.height)
    data = dict(hk=HK, sets=sets, img=img)
    path = os.path.join(OUT, 'units.js'); open(path, 'w').write('HD_ASSET("units", ' + json.dumps(data) + ');\n')
    print(f'{path}: {len(sets)} sets, {os.path.getsize(path) / 1e6:.2f} MB')


def map_(d, n):
    M = json.load(open(os.path.join(d, 'meta.json'))); im = Image.open(os.path.join(d, 'terrain.png')).convert('RGB')
    data = dict(name=M['name'], WW=M['WW'], WH=M['WH'], w=im.width, h=im.height, img=url(im, 84))
    path = os.path.join(OUT, f'm{n}.js'); open(path, 'w').write(f'HD_ASSET("m{n}", ' + json.dumps(data) + ');\n')
    print(f'{path}: {im.width}x{im.height}, {os.path.getsize(path) / 1e6:.2f} MB')


if sys.argv[1] == 'units': units(sys.argv[2])
else: map_(sys.argv[2], int(sys.argv[3]))
