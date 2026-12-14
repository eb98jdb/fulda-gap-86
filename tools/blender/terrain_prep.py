"""Turn an exported map (tools/blender/export_map.py) into high-resolution ground layers for Blender.

    python3 tools/blender/terrain_prep.py MAPDIR [--k 6]

K image pixels per world-buffer pixel (6 = 3 per game pixel). Writes into MAPDIR:
  albedo.png   ground colour: the game's fields and verges, roads redrawn smooth from their distance field (asphalt,
               worn wheel tracks, dashed centre line, kerbs), water and banks, the railway (ballast, sleepers, rails)
  bump.png     16-bit fine height for shading: kerbs, ruts, hedges, ballast and rails, river banks
  water.png    water mask (0-255), for the water shader
  height.npy   hill heights at buffer resolution (game units), for the 3D ground mesh
"""
import json, os, sys
import cv2
import numpy as np

D = sys.argv[1]; K = int(sys.argv[sys.argv.index('--k') + 1]) if '--k' in sys.argv else 6
M = json.load(open(f'{D}/meta.json')); PW, PH = M['PW'], M['PH']; W, H = PW * K, PH * K
f32 = lambda n: np.fromfile(f'{D}/{n}.f32', dtype=np.float32).reshape(PH, PW)
roadD, roadS, riverD, Hgt = f32('roadD'), f32('roadS'), f32('riverD'), f32('H')
rng = np.random.default_rng(1986)


def up(a, interp=cv2.INTER_CUBIC):   # buffer pixels -> K-scale, sampled at pixel centres
    return cv2.resize(a.astype(np.float32), (W, H), interpolation=interp)


def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def noise(scale, octaves=3, seed=0):
    """Smooth value noise, 0-1, at K-scale (scale = feature size in output pixels)."""
    r = np.random.default_rng(seed); out = np.zeros((H, W), np.float32); amp, tot = 1., 0.
    for o in range(octaves):
        s = max(1, int(scale / 2 ** o)); g = r.random((H // s + 2, W // s + 2)).astype(np.float32)
        out += amp * cv2.resize(g, (W + 2 * s, H + 2 * s), interpolation=cv2.INTER_CUBIC)[s:s + H, s:s + W]; tot += amp; amp *= .5
    return np.clip(out / tot, 0, 1)


# ---- ground: grass, then the fields redrawn as smooth shapes (furrows, stubble), hedgerows where fields meet
TH = M['TH']; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); bx, by = (xx + .5) / K, (yy + .5) / K   # buffer coords
gn = noise(K * 8, 3, 11)
gcol = [hexrgb(c) for c in TH['grass']]
alb = np.where(gn[..., None] > .6, gcol[1], np.where(gn[..., None] < .38, gcol[2], gcol[0])).astype(np.float32)
alb = cv2.GaussianBlur(alb, (0, 0), K * 1.5)
fid = np.full((H, W), -1, np.int16)
for i, f in enumerate(M['fields']):
    ca, sa = np.cos(f['a']), np.sin(f['a']); hw, hh = f['w'] / 2, f['h'] / 2
    corners = np.array([[f['x'] + ca * u - sa * v, f['y'] + sa * u + ca * v] for u, v in ((-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh))])   # logical coords
    cv2.fillPoly(fid, [np.round(corners / 2 * K).astype(np.int32)], int(i))
fn = noise(K * 3, 3, 12)
for i, f in enumerate(M['fields']):
    m = fid == i
    if not m.any(): continue
    ys, xs = np.nonzero(m); base = hexrgb(f['c'])
    proj = bx[ys, xs] * np.cos(f['fa']) + by[ys, xs] * np.sin(f['fa']); fur = .5 + .5 * np.cos(proj / 3 * 2 * np.pi)   # furrows every 3 buffer pixels
    if f['ploughed']:
        soil = base * .45 + hexrgb('#7a6240') * .55
        c = soil[None] * (1 - .2 * fur[:, None]) + hexrgb('#8a7048')[None] * .2 * (1 - fur[:, None])
    else:
        c = base[None] * (1 - .1 * fur[:, None])
    c = c * (.94 + .12 * fn[ys, xs, None])
    if f['stub']: c = c + (rng.random(len(ys)) > .85)[:, None] * 30
    alb[ys, xs] = c
# hedgerows on field edges: where the field changes, a band one game pixel wide, raised for shading
edge = np.zeros((H, W), np.uint8); edge[:, :-1] |= (fid[:, :-1] != fid[:, 1:]); edge[:-1] |= (fid[:-1] != fid[1:])
hedgeU = cv2.GaussianBlur(cv2.dilate(edge * 255, np.ones((K, K), np.uint8)).astype(np.float32) / 255, (0, 0), K * .35)
hn = noise(K * 1.5, 2, 13); hcol = hexrgb(TH['hedge'][0]) * (1 - hn[..., None]) + hexrgb(TH['hedge'][1]) * hn[..., None]
alb = alb * (1 - hedgeU[..., None]) + hcol * hedgeU[..., None]
# wild flowers in the grass
fl = (rng.random((PH, PW)) > .96) & (cv2.resize(fid, (PW, PH), interpolation=cv2.INTER_NEAREST) < 0)
for y, x in zip(*np.nonzero(fl)): cv2.circle(alb, (int((x + .5) * K), int((y + .5) * K)), max(1, K // 4), hexrgb(TH['flowers']).tolist(), -1, cv2.LINE_AA)
# the border strip (Point Alpha's border system, the border fence): the game's own drawing, upscaled
g = cv2.cvtColor(cv2.imread(f'{D}/ground.png', cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float32)
if M['igb'] or M['border']:
    x0 = (PW - 88 if M['igb'] else PW - 23) * K; gu = cv2.resize(g, (W, H), interpolation=cv2.INTER_NEAREST); gu = cv2.GaussianBlur(gu, (0, 0), K * .25)
    alb[:, x0:] = gu[:, x0:]
alb += ((rng.random((H, W), np.float32) - .5) * 10 + (noise(K * 1.5, 2, 1) - .5) * 14)[..., None]
bump = hedgeU * 2.2 * (.6 + .4 * hn)

# ---- river and banks from the river distance field (smooth edges at any scale)
dw = cv2.GaussianBlur(up(riverD, cv2.INTER_LINEAR), (0, 0), K * .4)
water = np.clip((7.5 - dw) / .8, 0, 1) * (M['river'] is not None)
if M['river'] is not None:
    deep = np.clip((5.0 - dw) / 3, 0, 1)
    wcol = hexrgb('#3f6f8a') * (1 - deep[..., None]) + hexrgb('#2b5268') * deep[..., None]
    alb = alb * (1 - water[..., None]) + wcol * water[..., None]
    bank = np.clip(1 - np.abs(dw - 8.4) / 1.6, 0, 1) * (1 - water)
    alb = alb * (1 - .45 * bank[..., None]) + hexrgb('#6a5a3a') * .45 * bank[..., None]
    bump -= np.clip((8.5 - dw) / 2.5, 0, 1) * 1.2

# ---- roads, redrawn smooth: asphalt with grain and patches, worn wheel tracks, dashed centre line, dark edge, kerb
dr = cv2.GaussianBlur(up(roadD, cv2.INTER_LINEAR), (0, 0), K * .3); rs = up(roadS, cv2.INTER_LINEAR)
asph = np.clip((8.5 - dr) / .5, 0, 1); edge = np.clip((10 - dr) / .5, 0, 1) - asph
n1 = noise(K * 1.2, 3, 3); patch = noise(K * 14, 2, 4)
road = hexrgb('#5c5a55')[None, None, :] * (.86 + .22 * n1[..., None]) * (1 - .1 * (patch[..., None] > .62))
ruts = np.clip(1 - np.abs(dr - 4.5) / 1.1, 0, 1) * .14
road = road * (1 - ruts[..., None])
dash = (dr < .75) & (np.floor(rs / 4) % 2 == 0); dashS = cv2.GaussianBlur(dash.astype(np.float32), (0, 0), K * .2)
road = road * (1 - dashS[..., None]) + hexrgb('#d8d0a0') * dashS[..., None]
alb = alb * (1 - asph[..., None]) + road * asph[..., None]
alb = alb * (1 - edge[..., None]) + hexrgb('#3a3a36') * edge[..., None]
bump += edge * .5 - ruts * 2
# bridges: where a road crosses water, a concrete deck with railings, raised above the water
if M['river'] is not None:
    bridge = (np.clip((12 - dw) / 1, 0, 1) * np.clip((10.5 - dr) / .5, 0, 1))
    deck = hexrgb('#8c8880') * (.9 + .15 * n1[..., None]); rail = np.clip(1 - np.abs(dr - 9.6) / .5, 0, 1) * bridge
    alb = alb * (1 - bridge[..., None]) + deck * bridge[..., None]; alb = alb * (1 - rail[..., None]) + hexrgb('#d0ccc0') * rail[..., None]
    bump += bridge * 3 + rail * 1.5; water = water * (1 - bridge)

# ---- railway along the south (ballast, sleepers, two rails), drawn as smooth lines at full resolution
if M['rail']:
    ys = np.array(M['rail'], np.float32) + .5; xs = np.arange(len(ys), dtype=np.float32) + .5
    xx = np.linspace(0, len(ys), len(ys) * K * 4); yy = np.interp(xx, xs, ys)   # the line, densely sampled
    line = np.stack([xx * K, yy * K], 1).astype(np.int32)
    lay = np.zeros((H, W), np.float32); cv2.polylines(lay, [line], False, 1., int(7.5 * K), cv2.LINE_AA)
    ball = hexrgb('#7e786c') * (.85 + .3 * noise(K * .6, 2, 6)[..., None])
    alb = alb * (1 - lay[..., None]) + ball * lay[..., None]; bump += lay * 1.2
    sl = np.zeros((H, W), np.float32)
    for x in np.arange(0, len(ys), .66):
        y = np.interp(x, xs, ys); cv2.line(sl, (int(x * K), int((y - 2.6) * K)), (int(x * K), int((y + 2.6) * K)), 1., max(2, int(K * .3)), cv2.LINE_AA)
    alb = alb * (1 - .9 * sl[..., None]) + hexrgb('#4a3a28') * .9 * sl[..., None]; bump += sl * .5
    for off in (-1.2, 1.2):
        rl = np.zeros((H, W), np.float32); cv2.polylines(rl, [np.stack([xx * K, (yy + off) * K], 1).astype(np.int32)], False, 1., max(2, int(K * .28)), cv2.LINE_AA)
        alb = alb * (1 - rl[..., None]) + hexrgb('#c0c0b6') * rl[..., None]; bump += rl * 1.4

alb = np.clip(alb, 0, 255).astype(np.uint8)
cv2.imwrite(f'{D}/albedo.png', cv2.cvtColor(alb, cv2.COLOR_RGB2BGR))
bump = cv2.GaussianBlur(bump, (0, 0), K * .15); b16 = np.clip((bump + 4) / 10 * 65535, 0, 65535).astype(np.uint16)
cv2.imwrite(f'{D}/bump.png', b16)
cv2.imwrite(f'{D}/water.png', (np.clip(water, 0, 1) * 255).astype(np.uint8))
# hills: the game's height field, smoothed (its distance-capped valleys have steps), lowered under the river
Hs = cv2.GaussianBlur(Hgt, (0, 0), 2.0)
if M['river'] is not None: Hs -= np.clip((9 - riverD) / 4, 0, 1) * 2.5
np.save(f'{D}/height.npy', Hs.astype(np.float32))
print(f'{D}: albedo {W}x{H}, water {float(water.mean()) * 100:.1f}%, hills {Hs.min():.1f} to {Hs.max():.1f}')
