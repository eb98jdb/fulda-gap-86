"""Shared Blender helpers for the Fulda Gap '86 art trials: materials, parts in game coordinates, the camera and
light rig. Game coordinates: +x forward, +y the unit's right; Blender's +y is the unit's left (screen up when
seen from above), so y is flipped once in P(). Units: metres."""
import bpy, bmesh, math
from mathutils import Vector

SC = None
M = {}
PARTS = {}


def reset():
    global SC
    bpy.ops.wm.read_factory_settings(use_empty=True)
    SC = bpy.context.scene; M.clear(); PARTS.clear()
    return SC


def P(x, y, z=0): return (x, -y, z)
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))


def mat(name, col, rough=.7, metal=0., dirt=0., noise=0., dust=0., glass=False, image=None, img_box=None, nscale=2.2):
    """Principled material. noise: blotchy paint; dust: pale dust on upward faces; dirt: grime in crevices (AO);
    image: a plan-view picture (camouflage) mapped from object x/y over img_box = (x0, x1, y0, y1) in game coords."""
    m = bpy.data.materials.new(name); nt = m.node_tree; N = nt.nodes; Lk = nt.links
    b = N.get('Principled BSDF'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if image:
        tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'], sep.inputs[0])
        x0, x1, y0, y1 = img_box
        u = N.new('ShaderNodeMapRange'); u.inputs['From Min'].default_value = x0; u.inputs['From Max'].default_value = x1; Lk.new(sep.outputs['X'], u.inputs['Value'])
        v = N.new('ShaderNodeMapRange'); v.inputs['From Min'].default_value = -y1; v.inputs['From Max'].default_value = -y0; Lk.new(sep.outputs['Y'], v.inputs['Value'])
        cmb = N.new('ShaderNodeCombineXYZ'); Lk.new(u.outputs['Result'], cmb.inputs['X']); Lk.new(v.outputs['Result'], cmb.inputs['Y'])
        it = N.new('ShaderNodeTexImage'); it.image = bpy.data.images.load(image); it.extension = 'EXTEND'; Lk.new(cmb.outputs[0], it.inputs['Vector'])
        c = it.outputs['Color']
    else:
        base = N.new('ShaderNodeRGB'); base.outputs[0].default_value = (*col, 1); c = base.outputs[0]
    if noise:
        tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = nscale; nz.inputs['Detail'].default_value = 8
        Lk.new(tc.outputs['Object'], nz.inputs['Vector']); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'OVERLAY'; mx.inputs['Factor'].default_value = noise
        Lk.new(c, mx.inputs['A']); Lk.new(nz.outputs['Color'], mx.inputs['B']); c = mx.outputs['Result']
    if dust:
        geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(geo.outputs['Normal'], sep.inputs[0])
        nz2 = N.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 5; nz2.inputs['Detail'].default_value = 10
        mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; Lk.new(sep.outputs['Z'], mul.inputs[0]); Lk.new(nz2.outputs['Fac'], mul.inputs[1])
        ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .32; ramp.color_ramp.elements[1].position = .62; Lk.new(mul.outputs[0], ramp.inputs[0])
        f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = dust; Lk.new(ramp.outputs['Color'], f.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk.new(f.outputs[0], mx.inputs['Factor']); Lk.new(c, mx.inputs['A']); mx.inputs['B'].default_value = (.47, .40, .28, 1); c = mx.outputs['Result']
    if dirt:
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .25; ao.samples = 8
        pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6; Lk.new(ao.outputs['AO'], pw.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = dirt
        Lk.new(c, mx.inputs['A']); Lk.new(pw.outputs[0], mx.inputs['B']); c = mx.outputs['Result']
    Lk.new(c, b.inputs['Base Color'])
    if glass: b.inputs['Roughness'].default_value = .05; b.inputs['Coat Weight'].default_value = 1
    M[name] = m
    return m


def done(o, m, part, bevel=0., seg=2):
    o.data.materials.append(M[m])
    if bevel: md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
    PARTS.setdefault(part, []).append(o); return o


def box(x0, x1, y0, y1, z0, z1, m, part='hull', bevel=.02, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object
    o.location = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(scale=True)
    return done(o, m, part, bevel, seg)


def cyl(p0, p1, r, m, part='hull', r1=None, verts=24, bevel=0.):
    a, b = Vector(P(*p0)), Vector(P(*p1)); d = b - a
    if r1 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length)
    else: bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r1, depth=d.length)
    o = bpy.context.object; o.location = (a + b) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    bpy.ops.object.shade_smooth(); return done(o, m, part, bevel)


def sphere(c, scale, m, part='hull', seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1); o = bpy.context.object
    o.location = P(*c); o.scale = scale; bpy.ops.object.transform_apply(scale=True); bpy.ops.object.shade_smooth(); return done(o, m, part)


def poly(pts, z0, z1, m, part='hull', bevel=.02, top=None, seg=2):
    """Prism from a plan outline (game coords, counter-clockwise or not); top: optional per-vertex top heights."""
    me = bpy.data.meshes.new('p'); bm = bmesh.new(); n = len(pts)
    lo = [bm.verts.new(P(x, y, z0)) for x, y in pts]; hi = [bm.verts.new(P(x, y, (top[i] if top else z1))) for i, (x, y) in enumerate(pts)]
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(n): bm.faces.new([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); o = bpy.data.objects.new('poly', me); SC.collection.objects.link(o)
    return done(o, m, part, bevel, seg)


def group(name, objs, pivot=(0, 0)):
    e = bpy.data.objects.new(name, None); SC.collection.objects.link(e); e.location = P(*pivot, 0)
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted(); o.matrix_world = mw
    return e


def rig(samples=48, sun=3.4, sky=.4):
    """Sun from the top left of the screen (the same light as the vector art and the game), soft sky fill,
    orthographic camera looking straight down, Cycles with a transparent background."""
    el = math.radians(52); to_light = Vector((-.62 * math.cos(el), .78 * math.cos(el), math.sin(el))).normalized()
    bpy.ops.object.light_add(type='SUN'); s = bpy.context.object; s.data.energy = sun; s.data.angle = math.radians(4)
    s.rotation_mode = 'QUATERNION'; s.rotation_quaternion = to_light.to_track_quat('Z', 'Y')
    w = bpy.data.worlds.new('sky'); SC.world = w; w.node_tree.nodes['Background'].inputs['Color'].default_value = (.55, .62, .72, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = sky
    bpy.ops.object.camera_add(location=(0, 0, 40)); cam = bpy.context.object; cam.data.type = 'ORTHO'; SC.camera = cam; cam.data.clip_end = 100
    R = SC.render; R.engine = 'CYCLES'; SC.cycles.device = 'CPU'; SC.cycles.samples = samples; SC.cycles.use_denoising = True; SC.cycles.use_adaptive_sampling = True
    R.film_transparent = True; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Medium High Contrast'; SC.view_settings.exposure = .75   # brighter: at game size dark sprites sink into the map
    SC.cycles.max_bounces = 4
    return cam


def shoot(cam, path, w_m, h_m, ppm, cx=0., cy=0.):
    """Render a w_m by h_m metre window centred on game point (cx, cy) at ppm pixels a metre."""
    # sizes are rounded up to a multiple of 8 pixels (2x the 4x shrink), and the window widened to match, so the
    # centre of every frame lands exactly on a pixel boundary at game size and turning parts don't jitter
    R = SC.render; rx = -(-int(round(w_m * ppm)) // 8) * 8; ry = -(-int(round(h_m * ppm)) // 8) * 8
    R.resolution_x, R.resolution_y = rx, ry
    cam.data.ortho_scale = max(rx, ry) / ppm; cam.location = (cx, -cy, 40); R.filepath = path
    bpy.ops.render.render(write_still=True)


def std_materials():
    mat('paint', srgb('#5a6a38'), .62, dirt=.7, noise=.08, dust=.22); mat('paint2', srgb('#526234'), .65, dirt=.7, noise=.08, dust=.18)
    mat('rubber', srgb('#262620'), .92, dirt=.5, dust=.3); mat('track', srgb('#3a3730'), .55, metal=.6, dirt=.9, noise=.3, dust=.4)
    mat('steel', srgb('#3c3c36'), .45, metal=.8, dirt=.6); mat('dark', srgb('#1a1a16'), .8); mat('glass', srgb('#203040'), glass=True)
    mat('redglass', srgb('#4a1010'), glass=True); mat('white', srgb('#e4e0d0'), .7, dirt=.4)
    mat('nato', srgb('#5c6440'), .6, dirt=.7, noise=.1, dust=.2); mat('nato2', srgb('#4d5537'), .65, dirt=.7, noise=.1, dust=.15)
    mat('earth', srgb('#62573f'), .95, dirt=.6, noise=.4, nscale=1.4); mat('earth_d', srgb('#3f3626'), .95, dirt=.8, noise=.35)
    mat('grass', srgb('#55663a'), .95, noise=.5, nscale=1.1); mat('sandbag', srgb('#c2ae7a'), .9, dirt=.6, noise=.3, nscale=6); mat('spoil', srgb('#9c8658'), .95, dirt=.5, noise=.4, nscale=3)
    mat('helmet', srgb('#3f4630'), .7, dirt=.3); mat('net', srgb('#4d5a34'), .95, noise=.6, nscale=4)


def tracks(y_abs, x0, x1, width, z0=.08, z1=.85, pitch=.137, part='hull', top=None):
    """Two tracks with individual links along the top run (visible from above)."""
    zt = top or z1
    for ty in (-y_abs, y_abs):
        box(x0, x1, ty - width / 2, ty + width / 2, z0, z1, 'track', part, bevel=min(.2, (z1 - z0) / 2 - .01), seg=4)
        for k in range(int((x1 - x0 - .1) / pitch)):
            x = x0 + .05 + k * pitch; box(x, x + pitch * .62, ty - width / 2 + .01, ty + width / 2 - .01, zt - .02, zt + .04, 'track', part, bevel=.008, seg=1)
