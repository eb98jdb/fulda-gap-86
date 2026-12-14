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
PPM = {'bmp': 13.0, 'brdm': 13.9, 'ace': 15.4, 'a10': 10.8, 'trench1': 12.8, 'trench2': 12.8, 'trench3': 12.8, 'empl': 12.8,
       'btr70': 12.3, 'm109': 16.2, 'itv': 16.5, 'sol0': 25.7, 'sol1': 25.7, 'inf0': 25.7, 'inf1': 25.7, 'slot': 12.4, 'mine': 31.0}
KMUL = arg('--k', 1.0)   # HD: 3 (12x the game's sprite density, shrunk 2x afterwards)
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


# ------------------------------------------------------------------------------------------------ BTR-70 (enemy, mission 2 on)
def btr70():
    # eight big tyres, the boat-shaped hull, the BPU-1 turret over the second axle
    for x in (-2.35, -.95, .75, 2.15):
        for sd in (-1, 1): cyl((x, sd * 1.08, .55), (x, sd * 1.36, .55), .55, 'rubber', verts=32, bevel=.03)
    hull = [(3.75, -.55), (3.75, .55), (3.0, 1.2), (-3.4, 1.2), (-3.75, .9), (-3.75, -.9), (-3.4, -1.2), (3.0, -1.2)]
    poly(hull, .55, 1.62, 'paint', top=[1.05, 1.05, 1.62, 1.5, 1.45, 1.45, 1.5, 1.62], bevel=.04)
    for sd in (-1, 1): box(2.35, 2.75, sd * .4 - .3, sd * .4 + .3, 1.55, 1.66, 'paint2', bevel=.02); box(2.1, 2.35, sd * .4 - .25, sd * .4 + .25, 1.58, 1.64, 'glass', bevel=0)
    for x in (-.3, -1.4):
        for sd in (-1, 1): box(x - .35, x + .35, sd * .55 - .3, sd * .55 + .3, 1.6, 1.68, 'paint2', bevel=.02)   # roof hatches
    box(-3.55, -2.2, -.95, .95, 1.44, 1.47, 'dark', bevel=0)
    for k in range(13): x = -3.5 + k * .1; box(x, x + .05, -.9, .9, 1.45, 1.5, 'steel', bevel=0)   # engine deck grilles
    for sd in (-1, 1): box(-1.0, .2, sd * 1.2 - .04, sd * 1.2 + .04, 1.0, 1.4, 'paint2', bevel=.01)   # side doors
    for sd in (-1, 1): cyl((-.5, sd * 1.15, 1.55), (2.6, sd * 1.15, 1.55), .02, 'steel', verts=8)
    T = lambda x, y, z: (1.0 + x, y, z)
    cyl(T(0, 0, 1.62), T(0, 0, 2.05), .72, 'paint', 'tur', r1=.45, verts=48, bevel=.03)
    cyl(T(.45, 0, 1.88), T(2.0, 0, 1.88), GUN * .055, 'steel', 'tur', verts=12); cyl(T(1.85, 0, 1.88), T(2.05, 0, 1.88), GUN * .07, 'steel', 'tur', verts=12)
    cyl(T(.45, .16, 1.84), T(1.2, .16, 1.84), GUN * .025, 'steel', 'tur', verts=8)
    return dict(hull=group('hull', lib.PARTS['hull']), tur=group('tur', lib.PARTS['tur'], (1.0, 0)), pivot=1.0, size=(8.4, 8.4), tsize=(4.8, 4.8))


# ------------------------------------------------------------------------------------------------ M109 155 mm howitzer (artillery position)
def m109():
    tracks(1.35, -3.05, 2.85, .42, z1=.8)
    poly([(3.05, -1.25), (3.05, 1.25), (-3.05, 1.25), (-3.05, -1.25)], .45, 1.25, 'nato', top=[1.0, 1.0, 1.25, 1.25], bevel=.04)
    for sd in (-1, 1): box(-3.0, 2.9, sd * 1.35 - .2, sd * 1.35 + .2, 1.0, 1.05, 'nato2', bevel=.01)   # fenders over the tracks
    cyl((1.8, -.7, 1.2), (1.8, -.7, 1.3), .28, 'nato2', bevel=.02); box(2.05, 2.15, -.85, -.55, 1.22, 1.3, 'glass', bevel=0)   # driver
    box(1.1, 2.7, .1, 1.05, 1.2, 1.24, 'dark', bevel=0)
    for k in range(9): y = .15 + k * .1; box(1.15, 2.65, y, y + .05, 1.21, 1.27, 'steel', bevel=0)   # engine grille, front right
    box(2.95, 3.2, -.25, .25, 1.0, 1.3, 'steel', bevel=.02)   # travel lock
    for sd in (-1, 1): box(-3.2, -3.0, sd * .7 - .35, sd * .7 + .35, .6, 1.2, 'nato2', bevel=.02)   # rear spades
    # the big boxy turret toward the rear, the 155 mm barrel reaching well past the bow
    T = lambda x, y, z: (-.75 + x, y, z)
    poly([(.8, -1.45), (.8, 1.45), (-2.4, 1.45), (-2.4, -1.45)], 1.2, 2.5, 'nato', 'tur', top=[2.3, 2.3, 2.5, 2.5], bevel=.06)   # centred on the pivot (-0.75)
    box(-.75 + 1.5, -.75 + 1.85, -.38, .38, 1.65, 2.05, 'nato2', 'tur', bevel=.04)   # mantlet
    cyl(T(1.8, 0, 1.85), T(6.4, 0, 1.85), GUN * .085, 'nato2', 'tur', verts=20); cyl(T(3.3, 0, 1.85), T(3.9, 0, 1.85), GUN * .13, 'nato2', 'tur', verts=20)   # barrel, bore evacuator
    box(-.75 + 6.3, -.75 + 6.7, -GUN * .16, GUN * .16, 1.7, 2.0, 'steel', 'tur', bevel=.03)   # muzzle brake
    cyl(T(-.5, .75, 2.5), T(-.5, .75, 2.65), .42, 'nato2', 'tur', bevel=.02); cyl(T(-.2, .75, 2.75), T(.9, .75, 2.75), GUN * .03, 'steel', 'tur', verts=8)   # cupola and M2
    cyl(T(-.6, -.7, 2.5), T(-.6, -.7, 2.58), .3, 'nato2', 'tur', bevel=.015)
    box(-.75 - 1.95, -.75 - 1.65, -1.2, 1.2, 1.4, 2.2, 'nato2', 'tur', bevel=.04)   # turret bustle stowage
    return dict(hull=group('hull', lib.PARTS['hull']), tur=group('tur', lib.PARTS['tur'], (-.75, 0)), pivot=-.75, size=(7.2, 7.2), tsize=(15.0, 15.0))


# ------------------------------------------------------------------------------------------------ M901 ITV (anti-tank position): M113 with the TOW hammerhead
def itv():
    tracks(1.1, -2.45, 2.35, .38, z1=.75)
    poly([(2.45, -1.32), (2.45, 1.32), (-2.45, 1.32), (-2.45, -1.32)], .45, 1.75, 'nato', top=[1.2, 1.2, 1.75, 1.75], bevel=.05)
    box(1.95, 2.35, -1.25, 1.25, 1.2, 1.32, 'nato2', bevel=.02)   # trim vane on the nose
    cyl((1.4, -.75, 1.7), (1.4, -.75, 1.8), .28, 'nato2', bevel=.02)   # driver
    box(.7, 1.5, .15, 1.1, 1.62, 1.66, 'dark', bevel=0)
    for k in range(8): y = .2 + k * .11; box(.75, 1.45, y, y + .05, 1.63, 1.68, 'steel', bevel=0)
    box(-2.5, -2.4, -.8, .8, .7, 1.7, 'nato2', bevel=.02)   # ramp
    for sd in (-1, 1): box(-1.6, -.3, sd * 1.05 - .2, sd * 1.05 + .2, 1.75, 1.95, 'nato2', bevel=.03)   # stowage on the roof
    # the cupola and raised hammerhead launcher: two TOW tubes and the sight
    cyl((0, 0, 1.75), (0, 0, 1.92), .55, 'nato2', 'tur', bevel=.02)
    box(-.15, .55, -.62, -.18, 1.95, 2.4, 'nato', 'tur', bevel=.03)   # erector arm
    box(.05, 1.25, -.88, .02, 2.3, 2.75, 'nato', 'tur', bevel=.05)   # hammerhead
    for y in (-.66, -.24): cyl((1.2, y, 2.52), (1.45, y, 2.52), .17, 'steel', 'tur', verts=16); cyl((1.44, y, 2.52), (1.46, y, 2.52), .11, 'dark', 'tur', verts=16)
    box(1.1, 1.3, -.88, -.7, 2.4, 2.65, 'glass', 'tur', bevel=0)
    return dict(hull=group('hull', lib.PARTS['hull']), tur=group('tur', lib.PARTS['tur'], (0, 0)), pivot=0, size=(6.0, 6.0), tsize=(4.0, 4.0))


# ------------------------------------------------------------------------------------------------ soldiers: US rifleman (in positions) and Soviet motor rifleman (enemy), two walking phases
def soldier_model(phase, side):
    lib.mat('uni', lib.srgb({'us': '#5c6440', 'ru': '#7a6e4a', 'spz': '#5e6a46'}[side]), .85, dirt=.5, noise=.45 if side == 'spz' else .2, nscale=14 if side == 'spz' else 8)
    lib.mat('kit', lib.srgb('#4a4c34' if side == 'us' else '#5e5638'), .85, dirt=.5)
    lib.mat('skin', lib.srgb('#c8946a'), .6)
    lib.mat('hel', lib.srgb({'us': '#4e5636', 'ru': '#4a5634', 'spz': '#3c4430'}[side]), .5 if side == 'ru' else .8, dirt=.3)
    st = .22 if phase else -.22
    for sd, sgn in ((-1, 1), (1, -1)):   # legs: one ahead, one behind
        box(-.15 + sgn * st, .25 + sgn * st, sd * .14 - .09, sd * .14 + .09, 0, .55, 'uni', bevel=.04, seg=3)
        box(.2 + sgn * st, .36 + sgn * st, sd * .14 - .08, sd * .14 + .08, 0, .12, 'kit', bevel=.03)   # boots
    sphere((0, 0, .95), (.22, .34, .32), 'uni')   # torso and shoulders
    box(-.32, -.12, -.2, .2, .8, 1.15, 'kit', bevel=.05, seg=3)   # pack
    sphere((.05, 0, 1.35), (.16, .16, .15), 'skin', seg=16); sphere((.05, 0, 1.42), (.2, .2, .1) if side != 'spz' else (.16, .16, .07), 'hel', seg=20)   # head and helmet (Spetsnaz: a soft cap)
    for sd in (-1, 1): box(.0, .38, sd * .27 - .07, sd * .27 + .07, .95, 1.08, 'uni', bevel=.03)   # arms forward to the rifle
    box(.05, .95, -.03 + .12, .03 + .12, 1.06, 1.12, 'dark', bevel=.01); box(.6, .95, .07, .17, 1.04, 1.1, 'steel', bevel=0)   # rifle
    return dict(hull=group('hull', lib.PARTS['hull']), size=(2.4, 2.4))


# ------------------------------------------------------------------------------------------------ the third trench level, build slot marker, anti-tank mine
def slot():
    lib.mat('stake', lib.srgb('#e8e4d8'), .7); lib.mat('tip', lib.srgb('#c8281e'), .6); lib.mat('tape', lib.srgb('#e8e4d8'), .6); lib.mat('cross', lib.srgb('#f08a2a'), .6)
    oval_mound(4.4, 3.6, .05, 'earth_d', seed=2)
    pts = [(math.cos(a) * 5.2, math.sin(a) * 4.4) for a in [i / 12 * math.tau for i in range(12)]]
    for x, y in pts: cyl((x, y, 0), (x, y, .9), .09, 'stake', verts=8); cyl((x, y, .9), (x, y, 1.1), .1, 'tip', verts=8)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]): cyl((x0, y0, .75), (x1, y1, .72), .035, 'tape', verts=6)
    for sd in (-1, 1): box(-1.1, 1.1, -.08, .08, .05, .12, 'cross', bevel=0).rotation_euler.z = sd * .785
    return dict(hull=group('hull', lib.PARTS['hull']), size=(11.0, 9.6), static=True)
def mine():
    cyl((0, 0, 0), (0, 0, .12), .32, 'paint', verts=32, bevel=.03); cyl((0, 0, .12), (0, 0, .17), .12, 'steel', verts=24, bevel=.01)
    for k in range(6): a = k / 6 * math.tau; box(math.cos(a) * .22 - .03, math.cos(a) * .22 + .03, math.sin(a) * .22 - .03, math.sin(a) * .22 + .03, .1, .14, 'steel', bevel=0)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(.9, .9), static=True)



# ------------------------------------------------------------------------------------------------ civilians, their cars and tractors
CIV_PALS = [('#6a4a8a', '#3a2a1a'), ('#3a5a8a', '#c8a060'), ('#8a3a2a', '#2a1a10'), ('#a89a6a', '#5a3a20')]   # src/07j_civ.js PALS
CIV_CARS = ['#c83a2a', '#3a6ab0', '#e8e4d8', '#e0b030', '#6a8a4a', '#8a8a90']
def person(pal, phase):
    coat, hair = CIV_PALS[pal]
    lib.mat('coat', lib.srgb(coat), .85, noise=.15, nscale=9); lib.mat('trou', lib.srgb('#34302c'), .8); lib.mat('skin', lib.srgb('#e0b898'), .6)
    lib.mat('hair', lib.srgb(hair), .8); lib.mat('case', lib.srgb('#6a4a2a'), .6, dirt=.3)
    st = .2 if phase else -.2
    for sd, sgn in ((-1, 1), (1, -1)):
        box(-.12 + sgn * st, .12 + sgn * st, sd * .12 - .08, sd * .12 + .08, 0, .55, 'trou', bevel=.03, seg=3)
        box(-.02 + sgn * st, .16 + sgn * st, sd * .12 - .07, sd * .12 + .07, 0, .08, 'dark', bevel=.02)
    sphere((0, 0, .95), (.2, .3, .36), 'coat'); box(-.18, .14, -.26, .26, .62, 1.0, 'coat', bevel=.08, seg=3)   # coat, to the knee
    sphere((.02, 0, 1.36), (.14, .14, .15), 'skin', seg=16); sphere((-.02, 0, 1.43), (.15, .15, .1), 'hair', seg=16)
    box(-.05 + st * .5, .05 + st * .5, .26, .34, .9, 1.15, 'coat', bevel=.03)   # one arm swinging
    box(-.22, .22, -.42, -.32, .3, .62, 'case', bevel=.03); box(-.04, .04, -.38, -.36, .62, .74, 'dark', bevel=0)   # suitcase in the other hand
    return dict(hull=group('hull', lib.PARTS['hull']), size=(2.0, 2.0))

def civ_car(col, wreck=False):
    """A late-70s West German saloon (Golf/Kadett sized): body, glasshouse, wheels, lights."""
    b = '#2a2622' if wreck else col
    lib.mat('body', lib.srgb(b), .35 if not wreck else .95, metal=0 if wreck else .3, dirt=.2 if not wreck else .8, noise=.1)
    lib.mat('glass', lib.srgb('#2a3a44' if wreck else '#8ab0c0'), .05, glass=False); lib.mat('tyre', lib.srgb('#181614'), .9)
    lib.mat('lamp', lib.srgb('#f0ecd8' if not wreck else '#3a3632'), .2); lib.mat('rear', lib.srgb('#a8201a' if not wreck else '#3a2a26'), .3)
    poly([(2.0, -.82), (2.0, .82), (-2.0, .82), (-2.0, -.82)], .28, .95, 'body', bevel=.12, top=[.88, .88, .95, .95])
    poly([(.75, -.72), (.75, .72), (-1.45, .72), (-1.45, -.72)], .95, 1.38, 'glass', bevel=.08, top=[1.32, 1.32, 1.38, 1.38])
    box(-1.2, .45, -.7, .7, 1.36, 1.42, 'body', bevel=.05)   # roof
    for x in (1.3, -1.3):
        for sd in (-1, 1): cyl((x, sd * .72, .3), (x, sd * .9, .3), .3, 'tyre', verts=16)
    for sd in (-1, 1): box(1.95, 2.03, sd * .6 - .14, sd * .6 + .14, .62, .78, 'lamp', bevel=.02); box(-2.03, -1.95, sd * .6 - .14, sd * .6 + .14, .62, .78, 'rear', bevel=.02)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(5.0, 3.2))

def tractor(col, wreck=False):
    lib.mat('body', lib.srgb('#2a2622' if wreck else col), .6 if not wreck else .95, dirt=.5); lib.mat('tyre', lib.srgb('#181614'), .9)
    lib.mat('rim', lib.srgb('#3a3632' if wreck else '#d8c040'), .5)
    box(.0, 1.7, -.42, .42, .55, 1.25, 'body', bevel=.08)   # bonnet
    box(-1.1, .1, -.6, .6, .7, 1.15, 'body', bevel=.06)    # body under the seat
    for sd in (-1, 1): cyl((-.7, sd * .62, .72), (-.7, sd * 1.05, .72), .72, 'tyre', verts=24); cyl((-.7, sd * 1.06, .72), (-.7, sd * 1.08, .72), .4, 'rim', verts=16)
    for sd in (-1, 1): cyl((1.25, sd * .45, .42), (1.25, sd * .72, .42), .42, 'tyre', verts=20)
    for x, y in ((-.2, -.55), (-.2, .55), (-1.25, -.55), (-1.25, .55)): cyl((x, y, 1.15), (x, y, 2.2), .04, 'dark', verts=6)
    box(-1.3, 0, -.6, .6, 2.15, 2.25, 'body', bevel=.03)   # cab roof
    cyl((1.2, -.2, 1.2), (1.2, -.2, 1.9), .05, 'dark', verts=8)   # exhaust
    return dict(hull=group('hull', lib.PARTS['hull']), size=(4.2, 3.0))


# ------------------------------------------------------------------------------------------------ farm animals and game (src/06f_ambient.js FAUNA)
ANIMALS = {   # body colour, head/leg colour, body length/width/height (m), legs, extra
    'cow': ('#ece6d8', '#2a2420', 2.2, .8, 1.35, 'patch'), 'cowb': ('#8a5a36', '#4a2e1a', 2.2, .8, 1.35, ''), 'cowk': ('#3a3028', '#1a1612', 2.2, .8, 1.35, ''),
    'sheep': ('#e8e2d2', '#2a2420', 1.3, .7, .85, 'wool'), 'horse': ('#6a4228', '#2a1a10', 2.3, .65, 1.6, 'mane'), 'horsew': ('#c8c0b0', '#6a6258', 2.3, .65, 1.6, 'mane'),
    'pig': ('#e0a8a0', '#c08880', 1.4, .65, .75, 'snout'), 'deer': ('#8a5a32', '#4a3020', 1.4, .45, 1.05, 'rump'), 'boar': ('#3a3028', '#1a1612', 1.4, .6, .85, 'bristle'),
}
def animal(kind, phase):
    body, head, L, W, H, extra = ANIMALS[kind]
    lib.mat('fur', lib.srgb(body), .9, noise=.35 if extra in ('wool', 'bristle') else .15, nscale=14 if extra == 'wool' else 6)
    lib.mat('head', lib.srgb(head), .85); lib.mat('hoof', lib.srgb('#1a1612'), .8)
    leg_h = H * .5; st = L * .08 * (1 if phase else -1)
    for fx in (L * .32, -L * .32):
        for sd in (-1, 1):
            s = st * (1 if (fx > 0) == (sd > 0) else -1)
            cyl((fx + s, sd * W * .28, 0), (fx, sd * W * .28, leg_h + .05), W * .1, 'head' if extra in ('mane', 'rump', 'bristle') else 'fur', verts=8)
    sphere((0, 0, leg_h + (H - leg_h) * .5), (L * .5, W * .5, (H - leg_h) * .55), 'fur', seg=20)
    if extra == 'patch':
        lib.mat('patchm', lib.srgb('#2a2420'), .9)
        for px, py in ((.4, .15), (-.5, -.1), (-.1, .25)): sphere((px, py, leg_h + (H - leg_h) * .75), (.35, .28, .2), 'patchm', seg=12)
    hx = L * .55; hz = leg_h + (H - leg_h) * (.95 if extra in ('mane',) else .7)
    if extra == 'mane': cyl((L * .35, 0, leg_h + (H - leg_h) * .7), (hx, 0, hz + .25), W * .22, 'fur', verts=12); hz += .25
    sphere((hx + L * .08, 0, hz), (L * .14 + .1, W * .22 + .02, .17), 'head', seg=14)
    if extra == 'snout': cyl((hx + L * .2, 0, hz - .02), (hx + L * .26, 0, hz - .02), .08, 'head', verts=10)
    if extra == 'rump': sphere((-L * .5, 0, leg_h + (H - leg_h) * .6), (.12, .2, .2), 'fur2' if False else 'hoof', seg=10); lib.mat('rumpw', lib.srgb('#f0e8d8'), .8); sphere((-L * .52, 0, leg_h + (H - leg_h) * .6), (.1, .18, .18), 'rumpw', seg=10)
    if kind in ('cow', 'cowb', 'cowk'):
        lib.mat('horn', lib.srgb('#e8e0c8'), .5)
        for sd in (-1, 1): cyl((hx + L * .05, sd * .1, hz + .12), (hx + L * .02, sd * .26, hz + .2), .03, 'horn', verts=6)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(L * 1.5, L * 1.5))

ANIMAL_PPM = {'cow': 9, 'cowb': 9, 'cowk': 9, 'sheep': 10, 'horse': 9, 'horsew': 9, 'pig': 10, 'deer': 10, 'boar': 10}   # FAUNA sizes: a cow is about 5 pixels long
for i in range(4):
    for ph in (0, 1): PPM[f'civ{i}_{ph}'] = 18.0
for i, c in enumerate(CIV_CARS): PPM[f'car{i}'] = 13.0
PPM['carW'] = 13.0; PPM['tr0'] = 14.0; PPM['tr1'] = 14.0; PPM['trW'] = 14.0
for k, v in ANIMAL_PPM.items():
    for ph in (0, 1): PPM[f'an_{k}_{ph}'] = float(v)


# ------------------------------------------------------------------------------------------------ Soviet military train (src/06f_ambient.js): drawn side-on along the line, so static
def loco():
    """A Deutsche Reichsbahn V 60 diesel (the yard and branch-line engine of the East): long and short hoods either
    side of a raised cab, red buffer beams. Short enough to sit in one wagon's length on the game's line."""
    lib.mat('lgreen', lib.srgb('#2e3a2a'), .55, dirt=.6, noise=.15); lib.mat('lred', lib.srgb('#b02a1a'), .5, dirt=.4); lib.mat('roof', lib.srgb('#3a3a36'), .6, dirt=.7)
    lib.mat('win', lib.srgb('#1a2228'), .1); lib.mat('bogie', lib.srgb('#1a1a18'), .8, dirt=.6)
    box(-6.2, 6.2, -1.5, 1.5, .8, 1.25, 'bogie', bevel=.05)        # frame
    for x0 in (6.0, -6.4): box(x0, x0 + .4, -1.5, 1.5, .8, 1.3, 'lred', bevel=.03)   # buffer beams
    box(.6, 5.9, -1.05, 1.05, 1.25, 3.1, 'lgreen', bevel=.18, seg=3)  # long hood
    box(-5.9, -2.4, -1.05, 1.05, 1.25, 2.9, 'lgreen', bevel=.18, seg=3)  # short hood
    box(-2.4, .6, -1.5, 1.5, 1.25, 3.9, 'lgreen', bevel=.12, seg=3)   # cab
    box(-2.42, .62, -1.52, 1.52, 3.2, 3.6, 'win', bevel=.02)
    box(-2.6, .8, -1.6, 1.6, 3.9, 4.1, 'roof', bevel=.1, seg=3)
    cyl((4.6, 0, 3.1), (4.6, 0, 3.4), .25, 'dark', verts=12)   # exhaust
    for x in (-3.8, 3.4): box(x - 1.3, x + 1.3, -1.3, 1.3, .3, .85, 'bogie', bevel=.05)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(13.4, 4.0), static=True)

def boxcar():
    lib.mat('plank', lib.srgb('#5a4a36'), .85, dirt=.5, noise=.4, nscale=30); lib.mat('broof', lib.srgb('#4a463e'), .7, dirt=.6); lib.mat('bogie', lib.srgb('#1a1a18'), .8, dirt=.6)
    box(-6.5, 6.5, -1.45, 1.45, .9, 1.25, 'bogie', bevel=.04)
    box(-6.3, 6.3, -1.4, 1.4, 1.25, 3.9, 'plank', bevel=.06)
    for x in range(-6, 7, 2): box(x - .05, x + .05, -1.43, 1.43, 1.25, 3.9, 'bogie', bevel=0)   # ribs
    poly([(6.4, -1.5), (6.4, 1.5), (-6.4, 1.5), (-6.4, -1.5)], 3.9, 4.3, 'broof', bevel=.2, top=[4.0, 4.0, 4.0, 4.0])
    box(-1.0, 1.0, -1.46, 1.46, 1.4, 3.6, 'bogie', bevel=.02)   # sliding doors
    for x in (-4.6, 4.6): box(x - 1.3, x + 1.3, -1.3, 1.3, .3, .9, 'bogie', bevel=.05)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(13.4, 4.0), static=True)

def flatcar():
    lib.mat('deck', lib.srgb('#3a3226'), .9, dirt=.6, noise=.3, nscale=25); lib.mat('bogie', lib.srgb('#1a1a18'), .8, dirt=.6)
    box(-6.5, 6.5, -1.45, 1.45, .85, 1.2, 'bogie', bevel=.04); box(-6.4, 6.4, -1.4, 1.4, 1.2, 1.35, 'deck', bevel=.03)
    for x in range(-6, 7, 3):
        for sd in (-1, 1): cyl((x, sd * 1.35, 1.35), (x, sd * 1.35, 1.9), .05, 'bogie', verts=6)
    for x in (-4.6, 4.6): box(x - 1.3, x + 1.3, -1.3, 1.3, .3, .85, 'bogie', bevel=.05)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(13.4, 4.0), static=True)


# ------------------------------------------------------------------------------------------------ engineers' dragon's teeth across a road (src/07m_engineers.js drawObstacles)
def teeth():
    lib.mat('conc', lib.srgb('#c8c4b8'), .9, dirt=.6, noise=.3, nscale=20); lib.mat('spoil', lib.srgb('#5a4630'), .95, noise=.5, nscale=6)
    for sd in (-1, 1):   # ditch spoil either side
        for j in range(7): sphere((sd * 1.55 + (j % 2) * .1, -2.6 + j * .87, 0), (.45, .6, .32), 'spoil', seg=10)
    for j, y in enumerate([-2.45 + i * .92 for i in range(6)]):
        for r in (-.46, .46):
            yy = y + (.46 if r > 0 else 0)
            poly([(r + .32, yy - .32), (r + .32, yy + .32), (r - .32, yy + .32), (r - .32, yy - .32)], 0, .75, 'conc', bevel=.04, top=[.7, .7, .7, .7])
            sphere((r, yy, .78), (.14, .14, .06), 'conc', seg=8)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(6.0, 6.0))


# ------------------------------------------------------------------------------------------------ the aircraft seen over mission 1: a USAF C-130 and a US Army UH-60
def c130():
    """C-130H in USAFE 'Europe 1' green/grey: round fuselage, high straight wing, four nacelles, beaver tail, tall fin.
    The game draws the propellers itself (drawProps)."""
    lib.mat('herc', lib.srgb('#4a5240'), .6, dirt=.4, noise=.2, nscale=1.5); lib.mat('herc2', lib.srgb('#5a5e58'), .6, dirt=.3)
    cyl((-9.5, 0, 3.0), (10.5, 0, 3.0), 2.1, 'herc', verts=32)
    sphere((10.5, 0, 2.9), (2.6, 2.1, 2.0), 'herc', seg=24); box(11.3, 12.2, -.8, .8, 3.5, 4.1, 'glass', bevel=.2)
    cyl((-9.5, 0, 3.0), (-16.0, 0, 4.3), 2.1, 'herc', r1=.5, verts=24)   # upswept tail cone
    poly([(3.0, -20.2), (3.0, 20.2), (.6, 20.2), (-1.4, 2.0), (-1.4, -2.0), (.6, -20.2)], 4.9, 5.3, 'herc2', bevel=.12)   # wing
    for y in (-11.5, -5.5, 5.5, 11.5): cyl((4.8, y, 4.7), (-2.8, y, 4.7), .75, 'herc', verts=16); sphere((4.8, y, 4.7), (.7, .7, .7), 'dark', seg=12)
    poly([(-12.8, -8.0), (-12.8, 8.0), (-15.0, 8.0), (-16.0, 2.0), (-16.0, -2.0), (-15.0, -8.0)], 4.3, 4.55, 'herc2', bevel=.08)   # tailplane
    poly([(-11.5, -.2), (-11.5, .2), (-16.2, .2), (-16.2, -.2)], 4.5, 11.6, 'herc', bevel=.1, top=[6.0, 6.0, 11.6, 11.6])   # fin
    return dict(hull=group('hull', lib.PARTS['hull']), size=(42.0, 42.0), air=True)

def uh60():
    """UH-60A Black Hawk, olive drab: wide cabin, twin engines on top, long boom, stabilator, canted tail rotor fin.
    The game draws the main rotor disc itself."""
    lib.mat('od', lib.srgb('#3a4030'), .65, dirt=.4, noise=.15, nscale=3)
    poly([(4.0, -.6), (4.6, 0), (4.0, .6), (2.6, 1.15), (-2.6, 1.15), (-3.2, .7), (-3.2, -.7), (-2.6, -1.15), (2.6, -1.15)], .6, 2.6, 'od', bevel=.35, seg=4)   # cabin
    box(2.7, 4.1, -.9, .9, 1.7, 2.5, 'glass', bevel=.25)   # windscreen
    for sd in (-1, 1): cyl((1.4, sd * .7, 2.9), (-1.6, sd * .7, 2.9), .4, 'od', verts=16)   # engines
    box(-1.0, 1.0, -.45, .45, 2.6, 3.2, 'od', bevel=.15); cyl((0, 0, 3.2), (0, 0, 3.6), .25, 'dark', verts=12)   # rotor mast
    cyl((-3.0, 0, 1.9), (-10.8, 0, 2.3), .55, 'od', r1=.3, verts=16)   # tail boom
    poly([(-10.0, -2.2), (-10.0, 2.2), (-11.0, 2.2), (-11.0, -2.2)], 2.0, 2.15, 'od', bevel=.05)   # stabilator
    poly([(-10.6, -.12), (-10.6, .12), (-11.8, .12), (-11.8, -.12)], 2.1, 4.0, 'od', bevel=.05)   # tail fin
    cyl((-11.4, .2, 3.4), (-11.4, .25, 3.4), 1.2, 'dark', verts=20)   # tail rotor disc
    for sd in (-1, 1): cyl((2.6, sd * 1.4, .3), (2.6, sd * 1.5, .3), .3, 'dark', verts=12)
    return dict(hull=group('hull', lib.PARTS['hull']), size=(17.0, 17.0), air=True)

MODELS = dict(bmp=bmp, brdm=brdm, ace=ace, a10=a10, trench1=lambda: trench(1), trench2=lambda: trench(2), trench3=lambda: trench(3), empl=empl,
              btr70=btr70, m109=m109, itv=itv, sol0=lambda: soldier_model(0, 'us'), sol1=lambda: soldier_model(1, 'us'),
              inf0=lambda: soldier_model(0, 'ru'), inf1=lambda: soldier_model(1, 'ru'), slot=slot, mine=mine)
for _i in range(4):
    for _ph in (0, 1): MODELS[f'civ{_i}_{_ph}'] = (lambda i, ph: lambda: person(i, ph))(_i, _ph)
for _i, _c in enumerate(CIV_CARS): MODELS[f'car{_i}'] = (lambda c: lambda: civ_car(c))(_c)
MODELS['c130'] = c130; MODELS['uh60'] = uh60; MODELS['spz0'] = lambda: soldier_model(0, 'spz'); MODELS['spz1'] = lambda: soldier_model(1, 'spz')
PPM['c130'] = 6.5; PPM['uh60'] = 10.0; PPM['spz0'] = PPM['spz1'] = 25.7
MODELS['teeth'] = teeth; PPM['teeth'] = 13.0
MODELS['loco'] = loco; MODELS['boxcar'] = boxcar; MODELS['flatcar'] = flatcar; PPM['loco'] = PPM['boxcar'] = PPM['flatcar'] = 6.6   # one wagon fills the game's 23-pixel spacing
MODELS['carW'] = lambda: civ_car('#000', True); MODELS['tr0'] = lambda: tractor('#3a7a3a'); MODELS['tr1'] = lambda: tractor('#c83a2a'); MODELS['trW'] = lambda: tractor('#000', True)
for _k in ANIMALS:
    for _ph in (0, 1): MODELS[f'an_{_k}_{_ph}'] = (lambda k, ph: lambda: animal(k, ph))(_k, _ph)


def render(unit):
    lib.reset(); lib.std_materials(); spec = MODELS[unit](); cam = lib.rig(SAMPLES)
    ppm = PPM[unit] * KMUL; d = os.path.join(OUT, unit); os.makedirs(d, exist_ok=True)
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


for u in (MODELS if UNIT == 'all' else UNIT.split(',')):
    render(u)
