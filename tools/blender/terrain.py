"""Fulda Gap '86 HD: build a mission's map in Blender and render it straight down.

    /tmp/bl/bin/python tools/blender/terrain.py -- MAPDIR [--scale 1] [--samples 24] [--crop x0,y0,x1,y1]

MAPDIR holds the export (export_map.py) and the ground layers (terrain_prep.py). Blender units are the game's
logical pixels (x right, y up = the game's -y), so every object lands where the game placed it. The hills are a
mesh from the game's height field; the ground is painted with albedo.png and shaded with bump.png; water.png
makes the river shine; trees, houses, the church, the windmill, telegraph poles and wires, hay bales, cars and
road signs are 3D models. Lit by the same sun as the unit sprites. Writes MAPDIR/terrain.png at 3 image pixels
per game pixel (--scale 0.25 for a quick look; --crop renders part of the map, in game pixels)."""
import math, os, sys, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector
import lib

A = sys.argv[sys.argv.index('--') + 1:]
D = A[0]
def arg(k, d): return type(d)(A[A.index(k) + 1]) if k in A else d
SCALE, SAMPLES, CROP = arg('--scale', 1.0), arg('--samples', 24), arg('--crop', '')
M = json.load(open(f'{D}/meta.json')); WW, WH, PW, PH = M['WW'], M['WH'], M['PW'], M['PH']
HZ = 2.4   # hill exaggeration: from straight above, height shows only through light and shade
SC = lib.reset(); R = random.Random(7)
Hgt = np.load(f'{D}/height.npy') * HZ


def hat(x, y):
    """Ground height under game point (x, y), bilinear."""
    fx, fy = min(max(x / 2 - .5, 0), PW - 1.001), min(max(y / 2 - .5, 0), PH - 1.001); i, j = int(fx), int(fy); u, v = fx - i, fy - j
    return float(Hgt[j, i] * (1 - u) * (1 - v) + Hgt[j, i + 1] * u * (1 - v) + Hgt[j + 1, i] * (1 - u) * v + Hgt[j + 1, i + 1] * u * v)


def G(x, y, z=0.): return (x, -y, z)


# ------------------------------------------------------------------ materials
def nodes(m): return m.node_tree.nodes, m.node_tree.links
def ground_material():
    m = bpy.data.materials.new('ground'); N, L = nodes(m); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .92
    tc = N.new('ShaderNodeTexCoord')
    alb = N.new('ShaderNodeTexImage'); alb.image = bpy.data.images.load(f'{D}/albedo.png'); alb.interpolation = 'Cubic'; L.new(tc.outputs['UV'], alb.inputs['Vector'])
    bmp = N.new('ShaderNodeTexImage'); bmp.image = bpy.data.images.load(f'{D}/bump.png'); bmp.image.colorspace_settings.name = 'Non-Color'; bmp.interpolation = 'Cubic'; L.new(tc.outputs['UV'], bmp.inputs['Vector'])
    wat = N.new('ShaderNodeTexImage'); wat.image = bpy.data.images.load(f'{D}/water.png'); wat.image.colorspace_settings.name = 'Non-Color'; L.new(tc.outputs['UV'], wat.inputs['Vector'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = 4.0; L.new(bmp.outputs['Color'], bu.inputs['Height'])
    # fine grass and soil grain, so close zoom has texture beyond the painted colour
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .9; nz.inputs['Detail'].default_value = 12; L.new(tc.outputs['Object'], nz.inputs['Vector'])
    bu2 = N.new('ShaderNodeBump'); bu2.inputs['Strength'].default_value = .18; bu2.inputs['Distance'].default_value = .5; L.new(nz.outputs['Fac'], bu2.inputs['Height']); L.new(bu.outputs['Normal'], bu2.inputs['Normal'])
    L.new(alb.outputs['Color'], b.inputs['Base Color']); L.new(bu2.outputs['Normal'], b.inputs['Normal'])
    # water: glossy, with a light ripple; mixed in by the water mask
    w = N.new('ShaderNodeBsdfPrincipled'); w.inputs['Roughness'].default_value = .06; w.inputs['Coat Weight'].default_value = .4
    L.new(alb.outputs['Color'], w.inputs['Base Color'])
    wn = N.new('ShaderNodeTexWave'); wn.inputs['Scale'].default_value = .35; wn.inputs['Distortion'].default_value = 6; L.new(tc.outputs['Object'], wn.inputs['Vector'])
    wb = N.new('ShaderNodeBump'); wb.inputs['Strength'].default_value = .08; L.new(wn.outputs['Fac'], wb.inputs['Height']); L.new(wb.outputs['Normal'], w.inputs['Normal'])
    mix = N.new('ShaderNodeMixShader'); L.new(wat.outputs['Color'], mix.inputs['Fac']); L.new(b.outputs['BSDF'], mix.inputs[1]); L.new(w.outputs['BSDF'], mix.inputs[2])
    L.new(mix.outputs['Shader'], N['Material Output'].inputs['Surface'])
    return m


def objcol_material(name, rough=.8, noise=.25, dark=.0):
    """Colour from each object's own colour (tree foliage, roofs, cars), varied by noise and darkened in crevices."""
    m = bpy.data.materials.new(name); N, L = nodes(m); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    oi = N.new('ShaderNodeObjectInfo'); tc = N.new('ShaderNodeTexCoord')
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'OVERLAY'; mx.inputs['Factor'].default_value = noise; L.new(oi.outputs['Color'], mx.inputs['A']); L.new(nz.outputs['Color'], mx.inputs['B'])
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 3; ao.samples = 6
    mm = N.new('ShaderNodeMix'); mm.data_type = 'RGBA'; mm.blend_type = 'MULTIPLY'; mm.inputs['Factor'].default_value = .7; L.new(mx.outputs['Result'], mm.inputs['A']); L.new(ao.outputs['AO'], mm.inputs['B'])
    L.new(mm.outputs['Result'], b.inputs['Base Color'])
    return m


def plain(name, hexc, rough=.8, metal=0.):
    m = bpy.data.materials.new(name); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lib.srgb(hexc), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m


def roof_material(name, axis):
    """Roof tiles: the house's own colour in rows running along the ridge, each tile a touch different."""
    m = objcol_material(name, .75, .2); N, L = nodes(m); b = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord')
    wv = N.new('ShaderNodeTexWave'); wv.bands_direction = axis; wv.wave_profile = 'SAW'; wv.inputs['Scale'].default_value = .45; wv.inputs['Distortion'].default_value = 0; wv.inputs['Detail'].default_value = 0; L.new(tc.outputs['Object'], wv.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (.55, .55, .55, 1); ramp.color_ramp.elements[1].color = (1, 1, 1, 1); L.new(wv.outputs['Fac'], ramp.inputs[0])
    mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = .9
    src = b.inputs['Base Color'].links[0].from_socket; L.new(src, mul.inputs['A']); L.new(ramp.outputs['Color'], mul.inputs['B']); L.new(mul.outputs['Result'], b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .3; L.new(wv.outputs['Fac'], bu.inputs['Height']); L.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m


GM = ground_material(); FOL = objcol_material('foliage', .9, .35); PAINT = objcol_material('paint', .55, .12)
ROOFX, ROOFY = roof_material('roofx', 'Y'), roof_material('roofy', 'X')
BARK = plain('bark', '#4a3a2a', .95); WALL = plain('wall', '#d8cfb8', .9); WALL2 = plain('wall2', '#c9bca0', .9); STONE = plain('stone', '#a8a496', .85)
DARK = plain('dark', '#1c1c1a', .7); GLASS = plain('glass', '#2a3846', .1); HAY = plain('hay', '#c8a85a', .95); WOOD = plain('wood', '#5a4430', .9)
METAL = plain('metal', '#6a6a64', .5, .6); SIGN = plain('sign', '#2a5a9a', .6); SIGNW = plain('signw', '#e8e4d8', .6); SLATE = plain('slate', '#5a606a', .7)


def link(mesh, mats, x, y, z, rot=0., s=(1, 1, 1), col=None, name='o'):
    o = bpy.data.objects.new(name, mesh); SC.collection.objects.link(o); o.location = G(x, y, z); o.rotation_euler.z = -rot; o.scale = s
    if col: o.color = (*lib.srgb(col), 1)
    return o


def mesh_from(build, name):
    """Make a mesh with temporary objects, join them, keep only the mesh data for linking."""
    before = set(bpy.data.objects); build(); new = [o for o in bpy.data.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    for o in new:
        for md in o.modifiers: bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.context.view_layer.objects.active = new[0]; bpy.ops.object.join(); o = bpy.context.object; me = o.data; me.name = name
    bpy.data.objects.remove(o); return me


def prim(kind, loc, scale=(1, 1, 1), rot=(0, 0, 0), mat=None, **kw):
    getattr(bpy.ops.mesh, f'primitive_{kind}_add')(location=loc, rotation=rot, **kw); o = bpy.context.object; o.scale = scale
    if mat: o.data.materials.append(mat)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); return o


# ------------------------------------------------------------------ ground mesh from the height field
def ground():
    me = bpy.data.meshes.new('ground'); xs = (np.arange(PW) + .5) * 2; ys = (np.arange(PH) + .5) * 2
    X, Y = np.meshgrid(xs, ys); V = np.stack([X.ravel(), -Y.ravel(), Hgt.ravel()], 1).astype(np.float32)
    # extend the outer ring of vertices to the map edges so the render has no gaps
    V[:, 0] = np.where(X.ravel() == xs[0], 0, np.where(X.ravel() == xs[-1], WW, V[:, 0])); V[:, 1] = np.where(Y.ravel() == ys[0], 0, np.where(Y.ravel() == ys[-1], -WH, V[:, 1]))
    i = np.arange(PW * PH).reshape(PH, PW); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    F = np.stack([a, d, c, b], 1)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4)); me.polygons.foreach_set('loop_total', np.full(len(F), 4))
    me.update(calc_edges=True); me.validate()
    uv = me.uv_layers.new(name='UVMap'); co = V[F.ravel()]; uvs = np.stack([co[:, 0] / WW, 1 + co[:, 1] / WH], 1)
    uv.data.foreach_set('uv', uvs.ravel().astype(np.float32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    me.materials.append(GM); o = bpy.data.objects.new('ground', me); SC.collection.objects.link(o)
    o.visible_shadow = False   # hills shade by slope but cast no long shadows across the fields (they read as dark smears from above)
    return o


# ------------------------------------------------------------------ trees: a few shapes, every tree a linked copy
def tree_meshes():
    T = {}
    for v in range(3):   # broadleaf: clumps of leaves on a short trunk; radius 1, height about 1.4
        def b(v=v):
            r = random.Random(v); prim('cylinder', (0, 0, .25), (.12, .12, .25), mat=BARK, vertices=8)
            for k in range(6 + v):
                a = r.random() * math.tau; d = r.random() * .45; s = .45 + r.random() * .3
                o = prim('ico_sphere', (math.cos(a) * d, math.sin(a) * d, .75 + r.random() * .35), (s, s, s * .85), mat=FOL, subdivisions=2)
                t = bpy.data.textures.new(f'leaf{v}{k}', 'CLOUDS'); t.noise_scale = .25; md = o.modifiers.new('d', 'DISPLACE'); md.texture = t; md.strength = .16
                bpy.ops.object.shade_smooth()
        T[f'broad{v}'] = mesh_from(b, f'broad{v}')
    for v in range(2):   # conifer: stacked tiers
        def c(v=v):
            prim('cylinder', (0, 0, .2), (.08, .08, .2), mat=BARK, vertices=6)
            for k in range(4): prim('cone', (0, 0, .45 + k * .38), (1 - k * .2, 1 - k * .2, .42), (0, 0, v * .4 + k * .7), mat=FOL, vertices=9, radius1=1, radius2=0, depth=1)
        T[f'conifer{v}'] = mesh_from(c, f'conifer{v}')
    for v in range(2):   # bare: trunk and branches
        def bb(v=v):
            r = random.Random(10 + v); prim('cylinder', (0, 0, .4), (.1, .1, .4), mat=BARK, vertices=8)
            for k in range(7):
                a = r.random() * math.tau; L_ = .5 + r.random() * .5; e = Vector((math.cos(a) * L_, math.sin(a) * L_, .9 + r.random() * .4)); s = Vector((0, 0, .5)); d = e - s
                bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.035, depth=d.length, location=(s + e) / 2); o = bpy.context.object
                o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.data.materials.append(BARK); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        T[f'bare{v}'] = mesh_from(bb, f'bare{v}')
    return T


def trees():
    T = tree_meshes()
    for i, t in enumerate(M['trees']):
        r = t['r'] * .95   # crown radius, as the game's pixel crowns
        kind = f"conifer{i % 2}" if t['conifer'] else f"bare{i % 2}" if t['bare'] else f"broad{i % 3}"
        col = (t['pal'][2] if len(t['pal']) > 2 else '#4a6a34') if not t['bare'] else '#5a5048'
        h = r * (1.15 if t['conifer'] else 1.0)
        link(T[kind], None, t['x'], t['y'], hat(t['x'], t['y']), R.random() * math.tau, (r, r, h), col, 'tree')


# ------------------------------------------------------------------ buildings and small things
def house(o):
    w, h = (o['h'], o['w']) if o['rot'] else (o['w'], o['h'])   # buffer pixels, as the game draws them
    cx, cy = (math.floor(o['x'] / 2) - 1 + w / 2) * 2, (math.floor(o['y'] / 2) - 1 + h / 2) * 2   # logical centre of the pixel house
    W_, H_ = w * 2, h * 2; z0 = hat(cx, cy); wall = min(W_, H_) * .55; along = 0 if (W_ >= H_) else 1   # ridge along the longer side
    def b():
        prim('cube', (0, 0, wall / 2), (W_ * .46, H_ * .46, wall / 2), mat=WALL if R.random() < .6 else WALL2)
        # gable roof as a triangular prism along the ridge, with an overhang
        L_, S_ = (W_, H_) if along == 0 else (H_, W_); bm = bmesh.new(); hw, hl, rh = S_ * .55, L_ * .52, S_ * .42
        vs = [bm.verts.new(v) for v in [(-hl, -hw, 0), (hl, -hw, 0), (hl, hw, 0), (-hl, hw, 0), (-hl, 0, rh), (hl, 0, rh)]]
        for f in [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]: bm.faces.new([vs[i] for i in f])
        me = bpy.data.meshes.new('roof'); bm.to_mesh(me); ro = bpy.data.objects.new('roof', me); SC.collection.objects.link(ro); ro.location = (0, 0, wall); ro.rotation_euler.z = 0 if along == 0 else math.pi / 2
        me.materials.append(ROOFX if along == 0 else ROOFY); bpy.context.view_layer.objects.active = ro; ro.select_set(True)
        prim('cube', (0, 0, wall + rh), (L_ * .53 if along == 0 else .35, .35 if along == 0 else L_ * .53, .3), mat=SLATE)   # ridge tiles
        if R.random() < .5: prim('cube', (L_ * .25 * (1 if along == 0 else 0), L_ * .25 * (1 if along == 1 else 0), wall + rh * .8), (.9, .9, 1.4), mat=STONE)
    me = mesh_from(b, 'house'); link(me, None, cx, cy, z0, 0, (1, 1, 1), o['c'], 'house')


def church(o):
    px, py = o['px'], o['py']; z0 = hat((px + 13) * 2, (py + 5) * 2)
    nave = ((px + 6) * 2, (py + 1) * 2, (px + 20) * 2, (py + 8) * 2); tower = ((px + 15) * 2, py * 2, (px + 21) * 2, (py + 9) * 2)
    def b():
        nx0, ny0, nx1, ny1 = nave; L_, S_ = nx1 - nx0, ny1 - ny0
        prim('cube', ((nx0 + nx1) / 2, -(ny0 + ny1) / 2, S_ * .5), (L_ / 2, S_ / 2, S_ * .5), mat=WALL)
        bm = bmesh.new(); hw, hl, rh = S_ * .56, L_ * .5, S_ * .5
        vs = [bm.verts.new(v) for v in [(-hl, -hw, 0), (hl, -hw, 0), (hl, hw, 0), (-hl, hw, 0), (-hl, 0, rh), (hl, 0, rh)]]
        for f in [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]: bm.faces.new([vs[i] for i in f])
        me = bpy.data.meshes.new('nroof'); bm.to_mesh(me); me.materials.append(SLATE); ro = bpy.data.objects.new('nroof', me); SC.collection.objects.link(ro); ro.location = ((nx0 + nx1) / 2, -(ny0 + ny1) / 2, S_)
        tx0, ty0, tx1, ty1 = tower; T_ = tx1 - tx0
        prim('cube', ((tx0 + tx1) / 2, -(ty0 + ty1) / 2, S_ * .9), (T_ / 2, (ty1 - ty0) / 2, S_ * .9), mat=WALL)
        prim('cone', ((tx0 + tx1) / 2, -(ty0 + ty1) / 2, S_ * 1.8 + T_ * .9), (T_ * .6, T_ * .6, T_ * .9), (0, 0, math.pi / 4), mat=SLATE, vertices=4, radius1=1, radius2=0, depth=2)
        prim('cube', ((px + 7) * 2, -(py + 12.5) * 2, .5), (14, .4, .5), mat=STONE)   # churchyard wall
        for gx, gy in [[3, 11], [6, 11], [9, 11], [3, 13], [6, 13], [9, 13]]: prim('cube', ((px + gx + .5) * 2, -(py + gy + .5) * 2, .6), (.7, .25, .6), mat=STONE)
    me = mesh_from(b, 'church'); o_ = link(me, None, 0, 0, z0, 0, (1, 1, 1), None, 'church')


def windmill(xy):
    x, y = xy; z0 = hat(x, y)
    def b():
        prim('cone', (0, 0, 7), (1, 1, 1), mat=WALL, vertices=24, radius1=8, radius2=5.5, depth=14)
        prim('uv_sphere', (0, 0, 14), (5.8, 5.8, 3.5), mat=WOOD, segments=24, ring_count=12); bpy.ops.object.shade_smooth()
        for k in range(4):
            a = k * math.pi / 2 + .4; prim('cube', (math.cos(a) * 8 - 3, math.sin(a) * 8, 15), (8, .9, .15), (0, 0, a), mat=WOOD)
    me = mesh_from(b, 'windmill'); link(me, None, x, y, z0, 0)


def poles(o):
    pts = [((p[0] + .5) * 2, (p[1] + .5) * 2) for p in o['pts']]
    for x, y in pts:
        z = hat(x, y); bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.5, depth=12, location=G(x, y, z + 6)); bpy.context.object.data.materials.append(WOOD)
        bpy.ops.mesh.primitive_cube_add(location=G(x, y, z + 11.4)); c = bpy.context.object; c.scale = (.3, 2.2, .25); c.data.materials.append(WOOD)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):   # two wires, sagging between the poles
        for off in (-1.8, 1.8):
            z0, z1 = hat(x0, y0) + 11.6, hat(x1, y1) + 11.6; n = 8
            for k in range(n):
                t0, t1 = k / n, (k + 1) / n; s0, s1 = -2.2 * 4 * t0 * (1 - t0), -2.2 * 4 * t1 * (1 - t1)
                a = Vector(G(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0 + off * .0, z0 + (z1 - z0) * t0 + s0)); b_ = Vector(G(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1, z0 + (z1 - z0) * t1 + s1))
                a.y += off; b_.y += off; d = b_ - a
                bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=.12, depth=d.length, location=(a + b_) / 2); w = bpy.context.object; w.rotation_mode = 'QUATERNION'; w.rotation_quaternion = d.to_track_quat('Z', 'Y'); w.data.materials.append(DARK)


def hay(o):
    for k in range(3):
        x, y = (o['px'] + k * 4 + (k % 2) + 1.5) * 2, (o['py'] + (k % 2) * 3 + 1.5) * 2
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=3.2, depth=3.4, location=G(x, y, hat(x, y) + 3.2), rotation=(math.pi / 2, 0, R.random() * 3))
        bpy.context.object.data.materials.append(HAY); bpy.ops.object.shade_smooth()


def car(o):
    x, y = (o['px'] + 4.5) * 2, (o['py'] + 3) * 2; z = hat(x, y)
    def b():
        prim('cube', (0, 0, 1.6), (6, 2.8, 1.1), mat=PAINT); prim('cube', (-.3, 0, 3.2), (3, 2.5, .9), mat=GLASS); prim('cube', (-.3, 0, 4.15), (3.1, 2.55, .08), mat=PAINT)
        for sx in (-3.8, 3.8):
            for sy in (-2.9, 2.9): prim('cylinder', (sx, sy, 1.1), (1.1, .4, 1.1), (math.pi / 2, 0, 0), mat=DARK, vertices=12)
    me = mesh_from(b, 'car'); link(me, None, x, y, z, 0, (1, 1, 1), o['c'], 'car')


def sign(s):
    x, y = s['x'], s['y'] + 4; z = hat(x, y)
    prim('cube', G(x, y, z + 9), (30, .8, 8), mat=SIGN); prim('cube', G(x, y + .6, z + 9), (31, .5, 9), mat=SIGNW)
    for dx in (-18, 18): prim('cube', G(x + dx, y + 1.2, z + 3), (1, 1, 3), mat=METAL)


# ------------------------------------------------------------------ build and render
ground(); trees()
for o in M['objs']:
    {'house': house, 'church': church, 'poles': poles, 'hay': hay, 'car': car}.get(o['k'], lambda o: None)(o)
if M.get('windmill'): windmill(M['windmill'])
for s in M.get('signs') or []: sign(s)
cam = lib.rig(SAMPLES)
SC.cycles.max_bounces = 3; SC.render.film_transparent = False
SC.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .35
SC.view_settings.exposure = 0   # the ground is light already; the sprites' extra exposure washes it out
x0, y0, x1, y1 = [float(v) for v in CROP.split(',')] if CROP else (0, 0, WW, WH)
w_, h_ = x1 - x0, y1 - y0; ppx = 3 * SCALE   # image pixels per game pixel
SC.render.resolution_x, SC.render.resolution_y = int(round(w_ * ppx)), int(round(h_ * ppx))
cam.data.ortho_scale = max(w_, h_); cam.location = ((x0 + x1) / 2, -(y0 + y1) / 2, 200); cam.data.clip_end = 400
SC.render.filepath = f"{D}/terrain{'_crop' if CROP else ''}{'' if SCALE == 1 else '_s' + str(SCALE)}.png"
SC.render.image_settings.color_mode = 'RGB'
n_obj = len(SC.objects); print(f'scene: {n_obj} objects; rendering {SC.render.resolution_x}x{SC.render.resolution_y}', flush=True)
import time; t0 = time.time(); bpy.ops.render.render(write_still=True); print(f'rendered in {time.time() - t0:.0f} s -> {SC.render.filepath}', flush=True)
