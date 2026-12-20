"""Fulda Gap '86: mission 1 in Blender. Scripted models of everything mission 1 shows that is bigger than a
soldier: BMP-2, BRDM-2 (enemies), the M9 ACE and its emplacement, the trench at levels 1 and 2 (your positions),
and the A-10 that Nail calls in. Each is rendered straight down with the game's light, at 4x the game's sprite
size; tools/blender/pack.py shrinks them to the game's exact sprite sizes.

    /tmp/bl/bin/python tools/blender/m1.py -- OUT UNIT [--frames 32] [--ppm 13] [--samples 48]
    UNIT: bmp, brdm, ace, a10, trench1, trench2, empl, or all
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import lib
from lib import P, box, cyl, sphere, poly, tracks, group

A = sys.argv[sys.argv.index('--') + 1:]
OUT, UNIT = A[0], A[1]
def arg(k, d): return type(d)(A[A.index(k) + 1]) if k in A else d
FRAMES, SAMPLES = arg('--frames', 32), arg('--samples', 48)
# render density: 4x each sprite's own pixels per metre in the game (sizes from the current sprites)
PPM = {'bmp': 13.0, 'brdm': 13.9, 'ace': 15.4, 'a10': 10.8, 'trench1': 12.8, 'trench2': 12.8, 'empl': 12.8}
os.makedirs(OUT, exist_ok=True)
# At game size (about 3 pixels a metre) a true-scale 30 mm barrel is a tenth of a pixel and vanishes; the pixel art
# exaggerates guns, so the sprite renders do too. Use --gun 1 for true scale (close-ups).
GUN = arg('--gun', 2.6)
HERE = os.path.dirname(os.path.abspath(__file__))


# ------------------------------------------------------------------------------------------------ BMP-2 (hull as the BMP-1)
def bmp():
    tracks(1.2, -3.25, 2.75, .32, z1=.8)
    # hull: the sharp ribbed nose, flat roof, the troop compartment behind the turret
    nose = [(3.35, -.55), (3.35, .55), (1.85, 1.08), (-3.32, 1.08), (-3.32, -1.08), (1.85, -1.08)]
    poly(nose, .45, 1.42, 'paint', top=[.72, .72, 1.42, 1.38, 1.38, 1.42], bevel=.03)
    for k in range(6):   # ribs across the glacis
        x = 2.0 + k * .22; w = .55 + (1.08 - .55) * (3.35 - x) / 1.5
        box(x, x + .05, -w + .05, w - .05, .7 + (3.35 - x) * .46 - .04, .7 + (3.35 - x) * .46 + .02, 'paint', bevel=.01, seg=1)
    box(2.55, 2.72, -.9, .9, 1.0, 1.08, 'paint2', bevel=.02)   # folded trim vane
    # driver (front left) and commander behind him; engine grille front right
    cyl((1.35, -.55, 1.42), (1.35, -.55, 1.5), .26, 'paint', bevel=.015); box(1.6, 1.7, -.7, -.4, 1.42, 1.52, 'glass', bevel=0)
    cyl((.75, -.6, 1.42), (.75, -.6, 1.58), .3, 'paint2', bevel=.02); box(.98, 1.12, -.72, -.48, 1.55, 1.65, 'redglass', bevel=.01)
    box(.95, 1.95, .1, .95, 1.42, 1.45, 'dark', bevel=0)
    for k in range(9): y = .14 + k * .09; box(1.0, 1.9, y, y + .04, 1.43, 1.48, 'steel', bevel=0)
    # rear roof: four hatches, the rear doors with their fuel tanks
    for x in (-1.4, -2.35):
        for sd in (-1, 1): box(x - .4, x + .4, sd * .48 - .3, sd * .48 + .3, 1.38, 1.44, 'paint2', bevel=.02)
    for sd in (-1, 1): box(-3.42, -3.3, sd * .52 - .38, sd * .52 + .38, .7, 1.3, 'paint2', bevel=.02)
    for sd in (-1, 1): cyl((-.6, sd * 1.0, 1.42), (2.2, sd * 1.0, 1.42), .02, 'steel', verts=8)   # tow cables
    # BMP-2 turret: two-man cone, long 30 mm 2A42 with its muzzle brake, Konkurs launcher on the roof, smoke dischargers
    T = lambda x, y, z: (.3 + x, y, z)
    cyl(T(0, 0, 1.42), T(0, 0, 1.9), .95, 'paint', 'tur', r1=.62, verts=48, bevel=.03)
    cyl(T(.55, 0, 1.72), T(3.35, 0, 1.72), GUN * .045, 'steel', 'tur', verts=12); cyl(T(3.2, 0, 1.72), T(3.45, 0, 1.72), GUN * .065, 'steel', 'tur', verts=12)
    cyl(T(.55, 0, 1.72), T(1.2, 0, 1.72), .1, 'paint2', 'tur', verts=16)
    cyl(T(-.35, .42, 2.08), T(.95, .42, 2.08), .09, 'paint2', 'tur', verts=16); box(.3 - .15, .3 + .15, .3, .54, 1.9, 2.05, 'steel', 'tur', bevel=.01)
    cyl(T(-.2, -.35, 1.9), T(-.2, -.35, 1.98), .28, 'paint2', 'tur', bevel=.015); cyl(T(-.2, .3, 1.9), T(-.2, .3, 1.96), .24, 'paint2', 'tur', bevel=.015)
    for sd in (-1, 1):
        for k in range(3): a = sd * (1.25 + k * .18); cyl(T(math.cos(a) * .8, math.sin(a) * .8, 1.7), T(math.cos(a) * .95, math.sin(a) * .95, 1.8), .045, 'steel', 'tur', verts=10)
    return dict(hull=group('hull', lib.PARTS['hull']), tur=group('tur', lib.PARTS['tur'], (.3, 0)), pivot=.3, size=(8.0, 8.0), tsize=(7.6, 7.6))   # the turret frame must hold the whole barrel at every angle (tip 3.45 m from the pivot)


# ------------------------------------------------------------------------------------------------ BRDM-2
def brdm():
    # big tyres just inside the hull sides
    for x in (-1.55, 1.45):
        for sd in (-1, 1): cyl((x, sd * .98, .52), (x, sd * 1.22, .52), .52, 'rubber', verts=32, bevel=.03)
    hull = [(2.9, -.62), (2.9, .62), (2.25, 1.14), (-2.5, 1.14), (-2.85, .95), (-2.85, -.95), (-2.5, -1.14), (2.25, -1.14)]
    poly(hull, .5, 1.58, 'paint', top=[1.05, 1.05, 1.58, 1.42, 1.38, 1.38, 1.42, 1.58], bevel=.04)
    for sd in (-1, 1):   # the front armoured windscreen covers, propped up
        box(1.82, 2.2, sd * .32 - .27, sd * .32 + .27, 1.5, 1.62, 'paint2', bevel=.02)
        box(1.55, 1.8, sd * .32 - .22, sd * .32 + .22, 1.52, 1.6, 'glass', bevel=0)
    for sd in (-1, 1): cyl((1.2, sd * .55, 1.58), (1.2, sd * .55, 1.66), .25, 'paint2', bevel=.015)   # crew hatches
    box(-2.6, -1.25, -.8, .8, 1.38, 1.41, 'dark', bevel=0)   # engine deck grilles
    for k in range(14): x = -2.55 + k * .095; box(x, x + .045, -.76, .76, 1.39, 1.44, 'steel', bevel=0)
    for sd in (-1, 1): box(-.6, .6, sd * 1.14 - .04, sd * 1.14 + .04, 1.0, 1.3, 'paint2', bevel=.01)   # side hatches
    # BPU-1 turret with the KPVT and coaxial PKT
    cyl((0, 0, 1.58), (0, 0, 2.05), .74, 'paint', r1=.46, verts=48, bevel=.03)
    cyl((.45, 0, 1.86), (2.05, 0, 1.86), GUN * .055, 'steel', verts=12); cyl((1.9, 0, 1.86), (2.1, 0, 1.86), GUN * .07, 'steel', verts=12)
    cyl((.45, .16, 1.82), (1.2, .16, 1.82), .025, 'steel', verts=8); cyl((-.1, -.2, 2.05), (-.1, -.2, 2.1), .14, 'paint2', bevel=.01)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(7.0, 7.0))


# ------------------------------------------------------------------------------------------------ M9 ACE
def ace():
    tracks(1.33, -3.0, 2.15, .46, z1=.72)
    body = [(2.2, -1.1), (2.2, 1.1), (-3.05, 1.1), (-3.05, -1.1)]
    poly(body, .4, 1.25, 'nato', bevel=.04)
    # the open scraper bowl in front, half full of earth, and the dozer apron across the nose
    box(-.3, 2.1, -.9, .9, 1.0, 1.27, 'dark', bevel=.02)
    box(-.2, 2.0, -.85, .85, 1.0, 1.12, 'earth', bevel=.15, seg=3)
    box(2.2, 2.55, -1.62, 1.62, .25, 1.15, 'nato2', bevel=.04); box(2.5, 2.62, -1.62, 1.62, .25, .45, 'steel', bevel=.01)
    for sd in (-1, 1): box(1.0, 2.3, sd * 1.4 - .08, sd * 1.4 + .08, .9, 1.05, 'steel', bevel=.02)   # blade arms
    # engine deck at the rear, driver's armoured cupola at the left rear
    box(-2.95, -1.4, -.95, .95, 1.25, 1.28, 'dark', bevel=0)
    for k in range(16): x = -2.9 + k * .095; box(x, x + .045, -.9, .9, 1.26, 1.3, 'steel', bevel=0)
    cyl((-1.05, -.55, 1.25), (-1.05, -.55, 1.55), .42, 'nato', verts=8, bevel=.03); cyl((-1.05, -.55, 1.55), (-1.05, -.55, 1.62), .3, 'nato2', bevel=.02)
    for k in range(6):
        a = k / 6 * math.tau; box(-1.05 + math.cos(a) * .37 - .05, -1.05 + math.cos(a) * .37 + .05, -.55 + math.sin(a) * .37 - .04, -.55 + math.sin(a) * .37 + .04, 1.48, 1.56, 'glass', bevel=0)
    box(-2.0, -1.5, .4, .95, 1.25, 1.5, 'nato2', bevel=.03)   # stowage
    return dict(hull=group('hull', lib.PARTS['hull']), size=(7.6, 7.6))


# ------------------------------------------------------------------------------------------------ A-10A
A10_FUS = [(8.15, 0), (8.05, -.4), (7.6, -.58), (6.4, -.68), (4.8, -.72), (3.2, -.8), (1.2, -.78), (-1.9, -.74), (-4.5, -.6), (-6.4, -.42), (-7.9, -.24), (-8.05, 0), (-7.9, .24), (-6.4, .42), (-4.5, .6), (-1.9, .74), (1.2, .78), (3.2, .8), (4.8, .72), (6.4, .68), (7.6, .58), (8.05, .4)]
def a10_wing(sd): return [(1.2, sd * .7), (1.2, sd * 3.0), (.98, sd * 8.35), (.82, sd * 8.62), (.55, sd * 8.77), (-.32, sd * 8.77), (-.55, sd * 8.45), (-1.85, sd * 3.0), (-1.85, sd * .7)]
CAMO_BOX = (-8.4, 8.4, -9.0, 9.0)
def a10_camo(path):
    """European I wraparound: dark green and dark grey patches over medium green, painted in plan (game coords)."""
    from PIL import Image, ImageDraw, ImageFilter
    x0, x1, y0, y1 = CAMO_BOX; W, H = 1024, 1096; im = Image.new('RGB', (W, H), (75, 90, 60)); d = ImageDraw.Draw(im)
    tr = lambda p: [((x - x0) / (x1 - x0) * W, (y - y0) / (y1 - y0) * H) for x, y in p]
    D, G = (47, 58, 43), (63, 68, 70)
    patches = [(D, [(8.2, -1), (5.2, -1), (4.4, .2), (5.6, 1), (8.2, 1)]), (G, [(4.4, -1), (2.0, -1), (1.0, .1), (2.6, 1), (4.4, .3)]), (D, [(1.4, 2.6), (1.4, 5.6), (-.4, 6.4), (-1.9, 5.0), (-1.9, 3.2), (-.2, 2.2)]),
               (G, [(1.4, 6.0), (1.4, 9), (-1, 9), (-.3, 7.2)]), (D, [(1.4, -1.8), (1.4, -4.6), (-.6, -5.2), (-1.9, -3.6), (-1.9, -1.6)]), (G, [(1.4, -5.2), (1.4, -7.6), (-.4, -8.2), (-1.4, -6.4)]),
               (D, [(-.9, -9), (-1.9, -7.6), (-.2, -6.9), (.8, -9)]), (D, [(-2.2, -1), (-4.6, -1), (-5.4, .4), (-3.6, 1), (-2.0, .2)]), (G, [(-5.5, -1), (-8.3, -1), (-8.3, .6), (-6.6, .3)]),
               (D, [(-6.2, 1.0), (-6.2, 3.2), (-8.2, 3.2), (-8.2, 1.6)]), (G, [(-6.2, -1.2), (-6.2, -3.2), (-7.4, -3.2), (-7.0, -1.4)]), (D, [(-2.0, 1.0), (-2.0, 2.2), (-5.6, 2.2), (-5.6, 1.0)]), (G, [(-2.0, -1.0), (-2.0, -2.2), (-5.6, -2.2), (-5.6, -1.4)])]
    for c, p in patches: d.polygon(tr(p), fill=c)
    im = im.filter(ImageFilter.GaussianBlur(1.2)); im.save(path)
def a10():
    camo = os.path.join(OUT, 'a10_camo.png'); a10_camo(camo)
    lib.mat('camo', (0, 0, 0), .55, dirt=.5, noise=.06, image=camo, img_box=CAMO_BOX)
    poly(A10_FUS, 1.0, 2.6, 'camo', bevel=.6, seg=6)
    for sd in (-1, 1): poly(a10_wing(sd), 1.45, 1.75, 'camo', bevel=.1, seg=3)
    poly([(-6.3, -2.95), (-6.3, 2.95), (-7.98, 2.95), (-7.98, -2.95)], 2.2, 2.4, 'camo', bevel=.06)
    for sd in (-1, 1): poly([(-5.75, sd * 2.95 - .12), (-5.9, sd * 2.95 + .12), (-8.15, sd * 2.95 + .1), (-8.15, sd * 2.95 - .1)], 1.4, 4.0, 'camo', bevel=.05)
    for sd in (-1, 1):   # TF34 nacelles on pylons, intake lips and exhausts
        y = sd * 1.55; cyl((-2.3, y, 3.0), (-5.85, y, 3.0), .64, 'camo', verts=40, bevel=.08); box(-5.0, -3.0, sd * .55 - .1, sd * .55 + .1, 2.3, 3.0, 'camo', bevel=.03)
        cyl((-2.25, y, 3.0), (-2.38, y, 3.0), .62, 'steel', verts=40); cyl((-5.85, y, 3.0), (-6.0, y, 3.0), .42, 'dark', verts=32)
    for sd in (-1, 1): cyl((.8, sd * 4.45, 1.3), (2.15, sd * 4.45, 1.3), .15, 'white', verts=16)   # Mavericks ahead of the wing
    cyl((.6, -7.2, 1.3), (2.45, -7.2, 1.3), .17, 'nato2', verts=16)   # ECM pod
    sphere((4.6, 0, 2.55), (1.0, .5, .42), 'glass', seg=32)   # canopy
    cyl((8.0, -.12, 1.8), (8.3, -.12, 1.8), .18, 'dark', verts=16)   # GAU-8 muzzles
    box(6.25, 7.3, -.12, .12, 2.58, 2.62, 'steel', bevel=.01)   # refuelling receptacle
    return dict(hull=group('hull', lib.PARTS['hull']), size=(19.0, 19.0), air=True)


# ------------------------------------------------------------------------------------------------ trench and emplacement
def oval_mound(rx, ry, h, m, part='hull', seed=1):
    """An earth mound: a flattened, noise-displaced disc; outside it the render stays transparent."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1); o = bpy.context.object
    o.scale = (rx, ry, h); bpy.ops.object.transform_apply(scale=True)
    t = bpy.data.textures.new(f'clump{seed}', 'CLOUDS'); t.noise_scale = .6
    md = o.modifiers.new('d', 'DISPLACE'); md.texture = t; md.strength = .25
    sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = 2; sub.render_levels = 2
    o.modifiers.move(1, 0)
    bpy.ops.object.shade_smooth(); lib.done(o, m, part)
    # the dug-out floor under the mound: what the trench cuts reveal
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1, depth=.05); f = bpy.context.object; f.scale = (rx * .97, ry * .97, 1); f.location.z = -.35
    bpy.ops.object.transform_apply(scale=True); lib.done(f, 'earth_d', part)
    return o
def cutter(segs, w, depth, part='cut'):
    for (x0, y0), (x1, y1) in segs:
        L = math.hypot(x1 - x0, y1 - y0); bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object
        o.scale = (L + w, w, depth * 2); o.location = P((x0 + x1) / 2, (y0 + y1) / 2, depth - .3); o.rotation_euler.z = -math.atan2(y1 - y0, x1 - x0)
        lib.PARTS.setdefault(part, []).append(o)
    return lib.PARTS[part]
def boolean_cut(target, cutters):
    for c in cutters:
        md = target.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; md.solver = 'EXACT'; c.hide_render = True; c.display_type = 'WIRE'
def sandbags(pts, m='sandbag', z=0., rows=1, size=(.5, .28, .16), seed=3, part='hull'):
    import random; R = random.Random(seed)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); n = max(1, int(L / size[0]))
        for r in range(rows):
            for k in range(n):
                t = (k + .5 + (r % 2) * .5) / n
                if t > 1: continue
                x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (size[0] * .95, size[1], size[2]); bpy.ops.object.transform_apply(scale=True)
                o.location = P(x, y, z + size[2] * (r + .5)); o.rotation_euler.z = -a + R.uniform(-.12, .12)
                md = o.modifiers.new('b', 'BEVEL'); md.width = .06; md.segments = 3; bpy.ops.object.shade_smooth(); lib.done(o, m, part)
def soldier(x, y, z, part='hull'):
    sphere((x, y, z + .12), (.16, .16, .1), 'helmet', part, seg=12); box(x - .18, x + .05, y - .2, y + .2, z - .15, z + .05, 'nato2', part, bevel=.05)
def trench(level):
    lib.mat('ground', lib.srgb('#5e5a38'), .95, noise=.5, nscale=.9, dirt=.4)
    m = oval_mound(7.0, 6.0, .55, 'earth', seed=level)
    zig = [(-5.2, 1.2), (-3.2, -.6), (-1.2, 1.0), (.8, -.6), (2.8, 1.0), (4.8, -.4)]
    boolean_cut(m, cutter(list(zip(zig, zig[1:])), 1.0, 1.6))
    for (x0, y0), (x1, y1) in zip(zig, zig[1:]):
        for off in (-.95, .95):
            L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); nx, ny = -math.sin(a) * off, math.cos(a) * off
            bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (L + .6, .7, .35); bpy.ops.object.transform_apply(scale=True)
            o.location = P((x0 + x1) / 2 + nx, (y0 + y1) / 2 + ny, .45); o.rotation_euler.z = -a
            md = o.modifiers.new('b', 'BEVEL'); md.width = .25; md.segments = 4; bpy.ops.object.shade_smooth(); lib.done(o, 'spoil', 'hull')
    # spoil heaped along the front lip, sandbags on the firing line, soldiers in the trench
    sandbags([(x, y - .62) for x, y in zig], z=.55, rows=level, seed=level)
    for (x, y) in [(-4.2, .25), (-.2, .2), (3.8, .3)] + ([(-2.2, .2), (1.8, .2)] if level >= 2 else []): soldier(x, y, .15)
    if level >= 2:   # a dug-in MG nest on the right and camouflage netting over the left bay
        sandbags([(4.6, -2.6), (5.6, -2.0), (5.8, -1.0), (5.2, -.2)], z=.3, rows=2, seed=9)
        bpy.ops.mesh.primitive_plane_add(size=1); n = bpy.context.object; n.scale = (2.4, 1.8, 1); n.location = P(-3.6, 1.6, .9); bpy.ops.object.transform_apply(scale=True)
        md = n.modifiers.new('s', 'SUBSURF'); md.levels = 3; t = bpy.data.textures.new('netn', 'CLOUDS'); t.noise_scale = .3; d = n.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .4; lib.done(n, 'net', 'hull')
    return dict(hull=group('hull', lib.PARTS['hull']), size=(14.4, 12.5), static=True)
def empl():
    m = oval_mound(6.6, 5.6, .7, 'earth', seed=5)
    inner = [(.0, .0)]
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1); c = bpy.context.object; c.scale = (4.6, 3.6, 1.2); c.location = P(.3, .3, .9)
    boolean_cut(m, [c])
    bpy.ops.mesh.primitive_cube_add(size=1); g = bpy.context.object; g.scale = (4, 2.6, 2); g.location = P(-5.4, .3, .7); boolean_cut(m, [g])   # the way in at the rear
    pts = [(math.cos(a) * 4.9 + .3, math.sin(a) * 3.9 + .3) for a in [i / 20 * math.tau for i in range(3, 18)]]
    sandbags(pts, z=.5, rows=2, seed=4)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(14.4, 12.5), static=True)


MODELS = dict(bmp=bmp, brdm=brdm, ace=ace, a10=a10, trench1=lambda: trench(1), trench2=lambda: trench(2), empl=empl)


def render(unit):
    lib.reset(); lib.std_materials(); spec = MODELS[unit](); cam = lib.rig(SAMPLES)
    ppm = PPM[unit]; d = os.path.join(OUT, unit); os.makedirs(d, exist_ok=True)
    hull, tur = spec['hull'], spec.get('tur')
    if spec.get('static'):
        lib.shoot(cam, f'{d}/static.png', *spec['size'], ppm); return
    if tur:
        for o in lib.PARTS['tur']: o.hide_render = True
    for i in range(FRAMES):
        hull.rotation_euler.z = -i / FRAMES * math.tau   # clockwise on screen, like the game's angles
        lib.shoot(cam, f'{d}/hull_{i:02d}.png', *spec['size'], ppm)
    if tur:
        for o in lib.PARTS['hull']: o.hide_render = True
        for o in lib.PARTS['tur']: o.hide_render = False
        hull.rotation_euler.z = 0
        for i in range(FRAMES):
            tur.rotation_euler.z = -i / FRAMES * math.tau
            lib.shoot(cam, f'{d}/tur_{i:02d}.png', *spec['tsize'], ppm, cx=spec['pivot'])
    with open(f'{d}/info.txt', 'w') as f: f.write(f"pivot={spec.get('pivot', 0)}\nppm={ppm}\nair={spec.get('air', False)}\n")


for u in (MODELS if UNIT == 'all' else [UNIT]):
    render(u)
