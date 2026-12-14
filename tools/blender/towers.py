"""Blender renders of the two towers of missions 1-3, seen side-on as the game draws them (src/07zi_igb.js
drawGuardTower, src/07zh_opalpha.js drawOpaTower): the East German BT-9 border guard tower and the US Army's
OP Alpha observation tower, each upright and as a broken stump, plus OP Alpha's compound seen from above.

    /tmp/bl/bin/python tools/blender/towers.py -- OUT [--samples 32] [--k 3]

The game draws a tower's base at its map point and its height straight up the screen, at the map's scale (about
3.4 buffer pixels a metre). The camera looks north, tilted 12 degrees down so the cab roofs show a little."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix
import lib
from lib import box, cyl, sphere, poly, group, mat, srgb

A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d): return type(d)(A[A.index(k) + 1]) if k in A else d
OUT = A[0]; SAMPLES = arg('--samples', 32); K = arg('--k', 3.0)
PPM = 3.4 * 4 * K   # 4x the game's density, times K (HD: 3, shrunk 2x by pack_hd.py to 6 image pixels a buffer pixel)
TILT = math.radians(12)
os.makedirs(OUT, exist_ok=True)


def side_shot(path, w_m, h_m, base_z=0.):
    """Render a w_m wide, h_m tall window whose bottom edge is the ground line at the base, looking north."""
    S = bpy.context.scene; R = S.render; cam = S.camera
    rx = -(-int(round(w_m * PPM)) // 8) * 8; ry = -(-int(round(h_m * PPM)) // 8) * 8
    R.resolution_x, R.resolution_y = rx, ry; cam.data.ortho_scale = max(rx, ry) / PPM
    # ortho camera tilted down by TILT: a height z shows as z*cos(TILT) on screen; centre the window on mid-height
    mid = h_m / 2 / math.cos(TILT)
    cam.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    cam.location = (0, -60 * math.cos(TILT) + mid * math.sin(TILT) * 0, base_z + mid)
    d = 60; cam.location = (0, -d * math.cos(TILT), mid + d * math.sin(TILT) * 0)
    # place the camera so the look ray through the window centre hits (0, 0, mid * cos^2)
    fwd = (0, math.cos(TILT), -math.sin(TILT)); tgt = (0, 0, h_m / 2)
    cam.location = (tgt[0] - fwd[0] * d, tgt[1] - fwd[1] * d, tgt[2] - fwd[2] * d)
    R.filepath = path; bpy.ops.render.render(write_still=True)


def top_shot(path, w_m, h_m):
    S = bpy.context.scene; R = S.render; cam = S.camera
    rx = -(-int(round(w_m * PPM)) // 8) * 8; ry = -(-int(round(h_m * PPM)) // 8) * 8
    R.resolution_x, R.resolution_y = rx, ry; cam.data.ortho_scale = max(rx, ry) / PPM
    cam.rotation_euler = (0, 0, 0); cam.location = (0, 0, 40); R.filepath = path; bpy.ops.render.render(write_still=True)


def materials():
    mat('conc', srgb('#b4b0a4'), .9, dirt=.5, noise=.25, nscale=12); mat('conc_d', srgb('#8e8a80'), .9, dirt=.6)
    mat('glass', srgb('#1a242e'), .08); mat('frame', srgb('#5e5a52'), .6); mat('roofs', srgb('#4a4840'), .8, dirt=.5)
    mat('rust', srgb('#7a5a3e'), .9); mat('steelg', srgb('#6a7262'), .55, metal=.4, dirt=.4); mat('steeld', srgb('#3e4438'), .6, metal=.4)
    mat('cabg', srgb('#5a6248'), .7, dirt=.4); mat('sand', srgb('#b8a878'), .95, noise=.4, nscale=10); mat('sand2', srgb('#a08e60'), .95, noise=.4)
    mat('earth', srgb('#7a6a48'), .95, noise=.5, nscale=5); mat('char', srgb('#2a2622'), .95, noise=.4); mat('emb', srgb('#c8c040'), .5)


def guard_tower(broken=False):
    """BT-9: a square shaft of cast concrete rings (2 m), a wider glazed cab, flat roof with a railing and searchlight."""
    box(-1.3, 1.3, -1.3, 1.3, 0, .5, 'conc_d', bevel=.05)   # plinth
    top = 2.4 if broken else 10.0
    box(-1.0, 1.0, -1.0, 1.0, .5, top, 'conc', bevel=.04)
    for z in range(2, int(top), 2): box(-1.03, 1.03, -1.03, 1.03, z - .06, z + .06, 'conc_d', bevel=0)   # ring joints
    box(-.45, .45, .98, 1.05, .5, 2.2, 'frame', bevel=0)   # steel door, facing the camera (game y points south)
    if broken:
        for x, z, h in ((-.6, top, .5), (.3, top, .8), (.7, top, .3)): box(x - .3, x + .3, -1.0, 1.0, z, z + h, 'conc', bevel=.03)
        for x in (-.4, .5): cyl((x, -.8, top), (x + .3, -.9, top + 1.1), .04, 'rust', verts=6)   # rebar
        return dict(hull=group('hull', lib.PARTS['hull']))
    box(.25, .45, 1.0, 1.02, 7.5, 10, 'rust', bevel=0)   # a rust streak from the cab
    box(-1.6, 1.6, -1.6, 1.6, 10.0, 10.3, 'conc_d', bevel=.05)   # corbel
    box(-2.6, 2.6, -2.6, 2.6, 10.3, 13.2, 'conc', bevel=.06)   # cab
    for sd in range(4):   # glazing band on every side with frames
        a = sd * math.pi / 2; c, s = math.cos(a), math.sin(a)
        o = cyl((c * 2.62, s * 2.62, 11.6), (c * 2.64, s * 2.64, 11.6), .01, 'glass', verts=4)
    box(-2.62, 2.62, -2.62, 2.62, 11.0, 12.4, 'glass', bevel=0)
    for k in (-2.6, -1.3, 0, 1.3, 2.6):
        box(k - .06, k + .06, -2.66, 2.66, 11.0, 12.4, 'frame', bevel=0); box(-2.66, 2.66, k - .06, k + .06, 11.0, 12.4, 'frame', bevel=0)
    box(-2.9, 2.9, -2.9, 2.9, 13.2, 13.6, 'roofs', bevel=.05)   # roof slab
    for x in (-2.8, 2.8):
        for y in (-2.8, -1.4, 0, 1.4, 2.8): cyl((x, y, 13.6), (x, y, 14.4), .04, 'frame', verts=6); cyl((y, x, 13.6), (y, x, 14.4), .04, 'frame', verts=6)
    for x in (-2.8, 2.8): box(x - .03, x + .03, -2.8, 2.8, 14.35, 14.45, 'frame', bevel=0); box(-2.8, 2.8, x - .03, x + .03, 14.35, 14.45, 'frame', bevel=0)
    box(-.5, .5, -.5, .5, 13.6, 14.4, 'steeld', bevel=.05); cyl((0, -.5, 14.0), (0, -.6, 14.0), .32, 'frame', verts=16)   # searchlight
    cyl((2.0, 1.0, 13.6), (2.0, 1.0, 16.4), .03, 'frame', verts=6)   # aerial
    box(-2.68, -2.0, -2.68, -2.64, 11.9, 12.4, 'emb', bevel=0)   # emblem plate
    return dict(hull=group('hull', lib.PARTS['hull']))


def opa_tower(broken=False):
    """OP Alpha: a steel lattice tower (2 m square), ladder, a glazed green cabin wider than the shaft, whip aerials."""
    top = 3.5 if broken else 13.0
    for x in (-1, 1):
        for y in (-1, 1): box(x - .09, x + .09, y - .09, y + .09, 0, top, 'char' if broken else 'steelg', bevel=.02)   # legs
    for z in [i * 1.8 for i in range(int(top / 1.8) + 1)]:
        for (x0, y0, x1, y1) in ((-1, -1, 1, -1), (-1, 1, 1, 1), (-1, -1, -1, 1), (1, -1, 1, 1)):
            cyl((x0, y0, z), (x1, y1, min(top, z + 1.8)), .04, 'char' if broken else 'steeld', verts=6); cyl((x1, y1, z), (x0, y0, min(top, z + 1.8)), .04, 'char' if broken else 'steeld', verts=6)
    if broken:
        for x, y, z in ((-1.8, -.5, 0), (1.5, .8, 0), (-.5, 1.6, 0)): box(x - .7, x + .7, y - .3, y + .3, z, z + .3, 'char', bevel=.03)
        return dict(hull=group('hull', lib.PARTS['hull']))
    for z in [i * .9 for i in range(1, 14)]: box(1.1, 1.5, .95, 1.05, z, z + .06, 'sand', bevel=0)   # ladder rungs
    for y in (-1.25, -.75): pass
    box(-2.6, 2.6, -2.2, 2.2, 13.0, 15.9, 'cabg', bevel=.06)   # cabin
    box(-2.62, 2.62, -2.22, 2.22, 13.9, 15.0, 'glass', bevel=0)
    for k in (-2.0, -.7, .6, 1.9): box(k - .05, k + .05, -2.25, 2.25, 13.9, 15.0, 'cabg', bevel=0)
    box(-2.9, 2.9, -2.5, 2.5, 15.9, 16.3, 'roofs', bevel=.06)
    cyl((-1.8, 0, 16.3), (-1.8, 0, 19.5), .03, 'frame', verts=6); cyl((2.0, 0, 16.3), (2.0, 0, 18.3), .03, 'frame', verts=6)
    return dict(hull=group('hull', lib.PARTS['hull']))


def opa_compound():
    """Seen from above: a sandbag ring round a beaten-earth pad, and the signals hut."""
    import random; rnd = random.Random(4)
    pts = 30
    for i in range(pts):
        a = i / pts * math.tau; x, y = math.cos(a) * 4.7, math.sin(a) * 3.0
        b = box(-.45, .45, -.28, .28, 0, .55, 'sand' if i % 2 else 'sand2', bevel=.12, seg=3)   # made at the origin, then turned and placed
        b.matrix_world = Matrix.Translation(lib.P(x, y, 0)) @ Matrix.Rotation(-(a + math.pi / 2 + rnd.uniform(-.15, .15)), 4, 'Z')
    poly([(math.cos(i / 24 * math.tau) * 4.5, math.sin(i / 24 * math.tau) * 2.9) for i in range(24)], -.05, .02, 'earth', bevel=0)
    bpy.context.view_layer.update()
    box(1.0, 3.1, .2, 1.5, 0, 1.6, 'cabg', bevel=.05); box(.9, 3.2, .1, 1.6, 1.6, 1.75, 'roofs', bevel=.03)   # hut
    return dict(hull=group('hull', lib.PARTS['hull']))


def scene():
    lib.reset(); lib.std_materials(); materials(); return lib.rig(SAMPLES)


for name, fn, w, h in (('gt', lambda: guard_tower(), 7.0, 17.0), ('gt_stump', lambda: guard_tower(True), 7.0, 5.0),
                       ('opa_tower', lambda: opa_tower(), 7.0, 20.0), ('opa_stump', lambda: opa_tower(True), 7.0, 5.0)):
    scene(); fn(); side_shot(f'{OUT}/{name}.png', w, h)
scene(); opa_compound(); top_shot(f'{OUT}/opa_base.png', 10.6, 7.0)
print('towers done')
