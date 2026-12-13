"""Fulda Gap '86 Blender trial: a T-72A modelled from a script, rendered straight down with world-fixed light.
# Needs Blender as a Python module: python3 -m venv /tmp/bl && /tmp/bl/bin/pip install bpy==5.3.1 (Python 3.13).
# Full set: /tmp/bl/bin/python tools/blender/t72.py -- out --frames 32 --ppm 48 --samples 32 (about 21 minutes on 2 CPU cores),
# then convert to WebP into preview/blender/. Close-up: add --hero --ppm 140 --samples 64.

    python t72.py OUT_DIR [--hero] [--frames N] [--ppm PX_PER_METRE] [--samples S]

Writes hull_00..NN.png and turret_00..NN.png (one frame per heading, the light fixed in the world, like the game's
sprites), and with --hero one large close-up of the whole tank. Coordinates follow the game: +x forward, +y the
tank's right; in Blender +y is the tank's left (screen up when seen from above), so y is flipped once in P().
"""
import bpy, bmesh, math, os, sys, time
from mathutils import Vector

A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = A[0]; HERO = '--hero' in A
def arg(k, d): return type(d)(A[A.index(k) + 1]) if k in A else d
FRAMES, PPM, SAMPLES = arg('--frames', 32), arg('--ppm', 64), arg('--samples', 48)
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
TURRET_PIVOT = (.35, 0)
DECK = 1.45   # hull roof height, metres


def P(x, y, z=0): return (x, -y, z)

# ---------------------------------------------------------------- materials
def mat(name, col, rough=.7, metal=0., dirt=0., noise=0., dust=0., emit=None, glass=False):
    m = bpy.data.materials.new(name); nt = m.node_tree; N = nt.nodes; Lk = nt.links
    b = N.get('Principled BSDF'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    base = N.new('ShaderNodeRGB'); base.outputs[0].default_value = (*col, 1); c = base.outputs[0]
    if noise:   # blotchy variation in the paint
        tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 8
        Lk.new(tc.outputs['Object'], nz.inputs['Vector']); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'OVERLAY'; mx.inputs['Factor'].default_value = noise
        Lk.new(c, mx.inputs['A']); Lk.new(nz.outputs['Color'], mx.inputs['B']); c = mx.outputs['Result']
    if dust:    # pale dust settles on surfaces facing up, broken up by noise
        geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(geo.outputs['Normal'], sep.inputs[0])
        nz2 = N.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 5; nz2.inputs['Detail'].default_value = 10
        mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; Lk.new(sep.outputs['Z'], mul.inputs[0]); Lk.new(nz2.outputs['Fac'], mul.inputs[1])
        ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .32; ramp.color_ramp.elements[1].position = .62; Lk.new(mul.outputs[0], ramp.inputs[0])
        f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = dust; Lk.new(ramp.outputs['Color'], f.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk.new(f.outputs[0], mx.inputs['Factor']); Lk.new(c, mx.inputs['A']); mx.inputs['B'].default_value = (.47, .40, .28, 1); c = mx.outputs['Result']
    if dirt:    # grime in the corners and crevices (ambient occlusion)
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .25; ao.samples = 8
        inv = N.new('ShaderNodeMath'); inv.operation = 'POWER'; inv.inputs[1].default_value = 1.6; Lk.new(ao.outputs['AO'], inv.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = dirt
        Lk.new(c, mx.inputs['A']); Lk.new(inv.outputs[0], mx.inputs['B']); c = mx.outputs['Result']
    Lk.new(c, b.inputs['Base Color'])
    if glass: b.inputs['Roughness'].default_value = .05; b.inputs['Coat Weight'].default_value = 1
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = .6
    return m

def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))
M = dict(paint=mat('paint', srgb('#4a5a30'), .62, dirt=.8, noise=.08, dust=.22), paint2=mat('paint2', srgb('#44532c'), .65, dirt=.8, noise=.08, dust=.18),
         turret=mat('turret', srgb('#4a5a30'), .55, dirt=.7, noise=.1, dust=.15), rubber=mat('rubber', srgb('#262620'), .92, dirt=.5, dust=.3),
         track=mat('track', srgb('#3a3730'), .55, metal=.6, dirt=.9, noise=.3, dust=.4), steel=mat('steel', srgb('#3c3c36'), .45, metal=.8, dirt=.6),
         dark=mat('dark', srgb('#1a1a16'), .8), glass=mat('glass', srgb('#203040'), glass=True), redglass=mat('redglass', srgb('#4a1010'), glass=True),
         wood=mat('wood', srgb('#4e3720'), .85, noise=.25, dirt=.5), drum=mat('drum', srgb('#4f4f2c'), .55, dirt=.7, noise=.08, dust=.15),
         fuel=mat('fuel', srgb('#4f5a34'), .6, dirt=.75, noise=.08, dust=.18), white=mat('white', srgb('#e4e0d0'), .7, dirt=.4))

# ---------------------------------------------------------------- building helpers
PARTS = {'hull': [], 'turret': []}
def done(o, m, part, bevel=0., seg=2):
    o.data.materials.append(M[m])
    if bevel: md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
    PARTS[part].append(o); return o
def box(x0, x1, y0, y1, z0, z1, m='paint', part='hull', bevel=.02, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object
    o.location = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(scale=True)
    return done(o, m, part, bevel, seg)
def cyl(p0, p1, r, m='paint', part='hull', r1=None, verts=32, bevel=0.):
    a, b = Vector(P(*p0)), Vector(P(*p1)); d = b - a
    if r1 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length)
    else: bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r1, depth=d.length)
    o = bpy.context.object; o.location = (a + b) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    bpy.ops.object.shade_smooth(); return done(o, m, part, bevel)
def poly(pts, z0, z1, m='paint', part='hull', bevel=.02, top=None):
    """Prism from a plan outline (game coords); top: optional per-vertex top heights."""
    me = bpy.data.meshes.new('p'); bm = bmesh.new(); n = len(pts)
    lo = [bm.verts.new(P(x, y, z0)) for x, y in pts]; hi = [bm.verts.new(P(x, y, (top[i] if top else z1))) for i, (x, y) in enumerate(pts)]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(n): bm.faces.new([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); o = bpy.data.objects.new('poly', me); SC.collection.objects.link(o)
    return done(o, m, part, bevel)

# ---------------------------------------------------------------- hull
for ty in (-1.395, 1.395):
    box(-3.35, 3.28, ty - .29, ty + .29, .08, .92, 'track', bevel=.25, seg=6)
    for k in range(int(6.6 / .137)):   # track links and their guide horns, along the top run and the ends
        x = -3.3 + k * .137; box(x, x + .085, ty - .28, ty + .28, .9, .96, 'track', bevel=.01, seg=1)
        if k % 2 == 0: box(x + .02, x + .06, ty - .03, ty + .03, .96, 1.04, 'steel', bevel=.005, seg=1)
for sd in (-1, 1):   # rubber skirt panels hanging off the fender edges
    for k in range(10):
        x = -2.6 + k * .56; box(x, x + .52, sd * 1.72 - .04, sd * 1.72 + .04, .62, 1.12, 'rubber', bevel=.01, seg=1)
    poly([(-3.25, sd * 1.1), (2.95, sd * 1.1), (3.12, sd * 1.25), (3.12, sd * 1.72), (-3.25, sd * 1.72)], 1.08, 1.14, 'paint2', bevel=.012)
poly([(-3.42, -1.12), (2.2, -1.12), (2.2, 1.12), (-3.42, 1.12)], .55, DECK, 'paint', bevel=.03)
poly([(2.2, -1.12), (3.18, -1.02), (3.3, -.7), (3.3, .7), (3.18, 1.02), (2.2, 1.12)], .55, DECK, 'paint', bevel=.03, top=[DECK, .95, .9, .9, .95, DECK])   # sloped glacis
for sd in (-1, 1):   # V splash board
    cyl((2.5, 0, 1.38), (3.1, sd * .98, 1.0), .035, 'paint', verts=8)
# engine deck: radiator louvres, access plates, air intake
box(-3.32, -2.25, -.95, .95, DECK - .02, DECK + .01, 'dark', bevel=0)
for k in range(13): x = -3.27 + k * .075; box(x, x + .035, -.92, .92, DECK, DECK + .05, 'paint', bevel=.006, seg=1)
box(-2.15, -1.05, -1.02, 1.02, DECK, DECK + .03, 'paint', bevel=.012)
for i in range(7):
    for y in (-.96, .96): cyl((-2.1 + i * .166, y, DECK + .03), (-2.1 + i * .166, y, DECK + .05), .02, 'steel', verts=6)
box(-1.0, -.72, -.8, .8, DECK, DECK + .04, 'dark', bevel=0)
for k in range(22): y = -.76 + k * .072; box(-.99, -.73, y, y + .03, DECK + .02, DECK + .05, 'steel', bevel=0)
# driver's hatch and periscope, headlights, tow hooks
cyl((1.95, 0, DECK), (1.95, 0, DECK + .08), .3, 'paint', bevel=.02); cyl((1.95, 0, DECK + .08), (1.95, 0, DECK + .11), .22, 'paint', bevel=.01)
box(2.2, 2.34, -.17, .17, DECK - .05, DECK + .08, 'dark', bevel=.01); box(2.31, 2.35, -.13, .13, DECK - .02, DECK + .06, 'glass', bevel=0)
for sd in (-1, 1):
    box(2.86, 3.02, sd * 1.5 - .1, sd * 1.5 + .1, 1.14, 1.3, 'paint2', bevel=.02); cyl((3.0, sd * 1.5, 1.22), (3.06, sd * 1.5, 1.22), .065, 'glass' if sd > 0 else 'redglass')
    cyl((3.28, sd * .55, .8), (3.45, sd * .55, .8), .05, 'steel', verts=10)
# stowage boxes (left fender), fuel cells (right fender), exhaust, tow cables
for x0, x1 in [(-2.9, -1.95), (-1.85, -.95), (1.0, 1.75), (1.85, 2.65)]: box(x0, x1, -1.68, -1.16, 1.14, 1.5, 'paint2', bevel=.03)
for x0, x1 in [(-1.0, .05), (.15, 1.2), (1.3, 2.4)]:
    box(x0, x1, 1.18, 1.68, 1.14, 1.55, 'fuel', bevel=.07, seg=3); cyl((x0 + .18, 1.43, 1.55), (x0 + .18, 1.43, 1.6), .06, 'steel', verts=12)
box(-1.88, -1.72, -1.72, -1.4, 1.14, 1.3, 'dark', bevel=.01)
for sd in (-1, 1): cyl((-.6, sd * 1.13, DECK + .03), (2.15, sd * 1.13, DECK + .03), .022, 'steel', verts=8)
# rear: two 200-litre drums under the unditching log
for sd in (-1, 1):
    y0, y1 = (-1.55, -.62) if sd < 0 else (.62, 1.55)
    cyl((-3.86, y0, 1.12), (-3.86, y1, 1.12), .29, 'drum', verts=40, bevel=.01)
    for yy in (.2, .5, .8): cyl((-3.86, y0 + yy * (y1 - y0) - .012, 1.12), (-3.86, y0 + yy * (y1 - y0) + .012, 1.12), .3, 'drum', verts=40)
cyl((-3.52, -1.6, 1.5), (-3.52, 1.6, 1.5), .14, 'wood', verts=20)

# ---------------------------------------------------------------- turret (pivot at TURRET_PIVOT)
tx, ty = TURRET_PIVOT
def T(x, y, z): return (tx + x, ty + y, z)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1)
tur = bpy.context.object; tur.location = P(tx - .05, ty, DECK); tur.scale = (1.17, 1.12, .62)
bm = bmesh.new(); bm.from_mesh(tur.data)   # cut the lower half away and flatten the rear a little
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.02], context='VERTS')
for v in bm.verts:
    if v.co.x < 0: v.co.x *= 1 - .12 * (-v.co.x) ** 3
bm.to_mesh(tur.data); bm.free(); bpy.ops.object.shade_smooth()
tex = bpy.data.textures.new('cast', 'CLOUDS'); tex.noise_scale = .15
md = tur.modifiers.new('cast', 'DISPLACE'); md.texture = tex; md.strength = .012
done(tur, 'turret', 'turret')
cyl(T(0, 0, DECK - .02), T(0, 0, DECK + .02), 1.18, 'paint', 'turret')   # turret ring collar
# 125 mm gun: mantlet cover, thermal sleeve with clamp bands, fume extractor, muzzle
box(*[a + b for a, b in zip((.85, 1.2, -.3, .3), (tx, tx, ty, ty))], 1.75, 2.1, 'rubber', 'turret', bevel=.06, seg=4)
cyl(T(1.15, 0, 1.92), T(5.66, 0, 1.92), .105, 'paint2', 'turret', r1=.085, verts=40)
for x in (1.9, 3.55, 4.45, 5.2): cyl(T(x, 0, 1.92), T(x + .06, 0, 1.92), .125, 'steel', 'turret', verts=32)
cyl(T(2.45, 0, 1.92), T(3.05, 0, 1.92), .17, 'paint2', 'turret', verts=40, bevel=.03)
cyl(T(5.62, 0, 1.92), T(5.72, 0, 1.92), .1, 'steel', 'turret', verts=32); cyl(T(5.7, 0, 1.92), T(5.73, 0, 1.92), .06, 'dark', 'turret', verts=24)
# L-4 searchlight on the right of the gun, gunner's hatch and sight (left), commander's cupola and NSVT (right)
box(tx + .75, tx + 1.13, ty + .45, ty + .79, 2.0, 2.3, 'paint2', 'turret', bevel=.03); cyl(T(1.12, .62, 2.15), T(1.15, .62, 2.15), .13, 'redglass', 'turret')
cyl(T(-.05, -.5, 2.0), T(-.05, -.5, 2.1), .3, 'turret', 'turret', bevel=.02); box(tx + .38, tx + .72, ty - .66, ty - .36, 2.0, 2.2, 'paint2', 'turret', bevel=.03)
box(tx + .69, tx + .73, ty - .6, ty - .42, 2.05, 2.17, 'glass', 'turret', bevel=0)
cyl(T(-.1, .46, 1.95), T(-.1, .46, 2.15), .42, 'paint', 'turret', bevel=.03)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.3); h = bpy.context.object; h.location = P(*T(-.15, .46, 2.15)); h.scale = (1, 1, .35); bpy.ops.object.shade_smooth(); done(h, 'paint', 'turret')
for k in range(5):
    a = -1.3 + k * .62; box(tx - .1 + math.cos(a) * .37 - .04, tx - .1 + math.cos(a) * .37 + .04, ty + .46 + math.sin(a) * .37 - .03, ty + .46 + math.sin(a) * .37 + .03, 2.1, 2.2, 'glass', 'turret', bevel=0)
box(tx + .18, tx + .48, ty + .68, ty + .82, 2.15, 2.3, 'steel', 'turret', bevel=.01)
cyl(T(.3, .58, 2.4), T(1.55, .58, 2.4), .03, 'steel', 'turret', r1=.025, verts=12); box(tx + .25, tx + .49, ty + .5, ty + .66, 2.25, 2.45, 'paint2', 'turret', bevel=.01)
for sd, n in ((-1, 8), (1, 4)):   # smoke grenade dischargers
    for k in range(n):
        a = sd * (.55 + k * .085); x, y = math.cos(a) * 1.07 - .05, math.sin(a) * 1.05
        cyl(T(x - .05 * math.cos(a), y - .05 * math.sin(a), 1.85), T(x + .12 * math.cos(a), y + .12 * math.sin(a), 2.0), .045, 'steel', 'turret', verts=12)
# rear stowage bin and snorkel, aerial base and whip, white tactical bands
box(tx - 1.36, tx - 1.02, ty - .66, ty + .66, 1.7, 2.05, 'paint2', 'turret', bevel=.03)
cyl(T(-1.47, -1.02, 1.95), T(-1.47, .1, 1.95), .1, 'paint', 'turret', verts=24)
cyl(T(-.7, .82, 2.05), T(-.7, .82, 2.15), .06, 'steel', 'turret', verts=12); cyl(T(-.7, .82, 2.15), T(-2.4, .95, 3.4), .01, 'dark', 'turret', verts=6)
for sd in (-1, 1): box(tx - .62, tx - .3, ty + sd * 1.0 - .08, ty + sd * 1.0 + .08, 1.62, 1.82, 'white', 'turret', bevel=.01)

# ---------------------------------------------------------------- groups, ground, light, camera, render settings
def group(name, objs, pivot):
    e = bpy.data.objects.new(name, None); SC.collection.objects.link(e); e.location = P(*pivot, 0)
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted(); o.matrix_world = mw
    return e
HULL, TUR = group('hull', PARTS['hull'], (0, 0)), group('turret', PARTS['turret'], TURRET_PIVOT)
bpy.ops.mesh.primitive_plane_add(size=40); ground = bpy.context.object; ground.is_shadow_catcher = True
el = math.radians(52); to_light = Vector((-.62 * math.cos(el), .78 * math.cos(el), math.sin(el))).normalized()   # same light as the vector art
bpy.ops.object.light_add(type='SUN'); sun = bpy.context.object; sun.data.energy = 3.4; sun.data.angle = math.radians(4)
sun.rotation_mode = 'QUATERNION'; sun.rotation_quaternion = to_light.to_track_quat('Z', 'Y')
w = bpy.data.worlds.new('sky'); SC.world = w; w.node_tree.nodes['Background'].inputs['Color'].default_value = (.55, .62, .72, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = .4
bpy.ops.object.camera_add(location=(0, 0, 30)); cam = bpy.context.object; cam.data.type = 'ORTHO'; SC.camera = cam; cam.data.clip_end = 100
R = SC.render; R.engine = 'CYCLES'; SC.cycles.device = 'CPU'; SC.cycles.samples = SAMPLES; SC.cycles.use_denoising = True
R.film_transparent = True; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Medium High Contrast'
SC.cycles.max_bounces = 4; SC.cycles.use_adaptive_sampling = True

def shoot(path, size_m, ppm):
    cam.data.ortho_scale = size_m; R.resolution_x = R.resolution_y = int(round(size_m * ppm)); R.filepath = path
    bpy.ops.render.render(write_still=True)

t0 = time.time()
if HERO:   # one big close-up of the whole tank, heading east
    cam.location = (1.0, 0, 30); cam.data.ortho_scale = 11; R.resolution_x, R.resolution_y = int(11 * PPM), int(5.5 * PPM); R.filepath = f'{OUT}/hero.png'; bpy.ops.render.render(write_still=True)
else:
    # hull frames: turret hidden, ground catches the hull's shadow
    TUR.hide_render = True
    for o in PARTS['turret']: o.hide_render = True
    for i in range(FRAMES):
        HULL.rotation_euler.z = -i / FRAMES * 2 * math.pi   # game angles run clockwise on screen
        cam.location = (0, 0, 30); shoot(f'{OUT}/hull_{i:02d}.png', 10.0, PPM)
    # turret frames: hull hidden, a catcher at deck height takes the turret's shadow onto the hull
    for o in PARTS['turret']: o.hide_render = False
    TUR.hide_render = False; HULL.hide_render = True
    for o in PARTS['hull']: o.hide_render = True
    ground.location.z = DECK
    for i in range(FRAMES):
        HULL.rotation_euler.z = 0; TUR.rotation_euler.z = -i / FRAMES * 2 * math.pi
        cam.location = (TUR.location.x, TUR.location.y, 30); shoot(f'{OUT}/turret_{i:02d}.png', 12.0, PPM)
print('rendered in', round(time.time() - t0), 's')
