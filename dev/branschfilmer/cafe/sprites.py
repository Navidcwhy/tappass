# sprites.py <namn ...>: the things on the table, rendered one by one in Cycles.
# Orthographic camera at a fixed tilt and one hard sun, so every sprite fits anywhere on the table by moving it only.
# Each thing gives two pictures: <n>.png (the thing, straight alpha) and <n>_s.png (its shadow, as black with alpha).
import bpy, math, sys, os
from mathutils import Vector
EL = math.radians(52)            # camera height above the table
PX = 56                         # pixels per centimetre at zoom 1
OUT = '/home/claude/reel/cafe/sp/'
S = float(os.environ.get('SKALA', 1)); SPP = int(os.environ.get('SPP', 24))

def nollstall():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True; s.cycles.max_bounces = 8
    try: s.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.93, .95, 1, 1); bg.inputs[1].default_value = .62
    # sun from the upper left, low enough for long shadows to the lower right
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 3.3; l.angle = math.radians(1.3); l.color = (1, .95, .86); o = bpy.data.objects.new('sol', l); s.collection.objects.link(o)
    d = Vector((.72, -.52, -.82)); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    # a soft card light on the right so that dark sides keep their shape
    a = bpy.data.lights.new('kort', 'AREA'); a.energy = 2600; a.size = 36; ao = bpy.data.objects.new('kort', a); s.collection.objects.link(ao); ao.location = (14, -44, 24); ao.rotation_euler = (Vector((0, 0, 0)) - ao.location).to_track_quat('-Z', 'Y').to_euler()
    return s

def mat(namn, farg, rough=.5, spec=.5, coat=0, metal=0, sss=0):
    m = bpy.data.materials.new(namn); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = tuple(((int(farg[i:i + 2], 16) / 255) / 12.92 if int(farg[i:i + 2], 16) / 255 <= .04045 else ((int(farg[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4) for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in (('Specular IOR Level', spec), ('Coat Weight', coat), ('Coat Roughness', .08), ('Subsurface Weight', sss)):
        if k in b.inputs: b.inputs[k].default_value = v
    return m

def svarv(prof, m, seg=128, bevel=0):
    """turned body: prof = [(r, z), …]"""
    v, f = [], []; prof = [(max(0, r), max(.015, z)) for r, z in prof]
    for r, z in prof: v += [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for i in range(seg)]
    for j in range(len(prof) - 1): f += [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for i in range(seg)]
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    o.data.materials.append(m); return o

def mjuk(pts, n=10):
    """rounded path through points: Catmull–Rom; repeat a point for a sharp corner"""
    o = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for k in range(n):
            t = k / n; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return o + [pts[-1]]

def lada(x, y, z, r, m, loc=(0, 0, 0), seg=8):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(loc[0], loc[1], loc[2] + z / 2)); o = bpy.context.object; o.scale = (x, y, z); bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = seg; b.limit_method = 'NONE'
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); return o

def rendera(namn, bredd, hojd, cx=0, cy=0, cz=0):
    """bredd, hojd in cm on screen; the centre of the picture is the table point (cx, cy, cz)"""
    s = bpy.context.scene; cam = bpy.data.cameras.new('k'); cam.type = 'ORTHO'; cam.ortho_scale = max(bredd, hojd); cam.clip_end = 500; co = bpy.data.objects.new('k', cam); s.collection.objects.link(co)
    d = Vector((0, math.cos(EL), -math.sin(EL))); co.location = Vector((cx, cy, cz)) - d * 120; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    s.render.resolution_x = int(bredd * PX * S); s.render.resolution_y = int(hojd * PX * S); s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '8'
    saker = [o for o in s.objects if o.type in ('MESH', 'FONT', 'CURVE')]
    # the table: only seen as shadow in the second picture, and as a light bounce in the first
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0)); g = bpy.context.object
    g.data.materials.append(mat('bord', '#C9B79C', .9)); g.visible_camera = False
    s.render.filepath = OUT + namn + '.png'; bpy.ops.render.render(write_still=True)
    g.visible_camera = True; g.is_shadow_catcher = True
    for o in saker: o.visible_camera = False
    s.cycles.samples = 14; s.render.resolution_percentage = 50
    s.render.filepath = OUT + namn + '_s.png'; bpy.ops.render.render(write_still=True)

VIT = lambda: mat('porslin', '#F6F2EA', .16, .5, coat=.5)
def kopp(kaffe=True, fat=True, vrid=-35):
    v = VIT()
    if fat: svarv(mjuk([(0, .35), (2.6, .32), (3.4, .42), (5.6, .85), (7.1, 1.32), (7.35, 1.42), (7.3, 1.52), (7.05, 1.5), (5.5, 1.08), (3.3, .66), (2.9, .62), (0, .62)], 8), v); z = .62
    else: z = 0
    p = [(0, z), (2.4, z), (2.5, z + .1), (2.45, z + .4), (3.0, z + 1.0), (3.9, z + 2.5), (4.3, z + 4.2), (4.42, z + 5.6), (4.46, z + 5.85), (4.36, z + 5.95), (4.22, z + 5.85), (4.1, z + 4.4), (3.7, z + 2.7), (2.8, z + 1.3), (1.4, z + .75), (0, z + .7)]
    svarv(mjuk(p, 8), v)
    # handle
    a = math.radians(vrid); c = bpy.data.curves.new('h', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .36; c.bevel_resolution = 10; c.resolution_u = 24; sp = c.splines.new('NURBS'); q = [(3.6, 4.9), (4.9, 5.2), (6.5, 5.0), (7.0, 3.6), (5.9, 2.2), (4.4, 1.9), (3.2, 1.9)]; sp.points.add(len(q) - 1); sp.use_endpoint_u = True; sp.order_u = 4
    for i, (r, h) in enumerate(q): sp.points[i].co = (r * math.cos(a), r * math.sin(a), z + h, 1)
    o = bpy.data.objects.new('h', c); bpy.context.scene.collection.objects.link(o); o.data.materials.append(v)
    if kaffe:
        k = mat('kaffe', '#2A1206', .22, .25); cr = mat('crema', '#A8662B', .35, .4)
        svarv([(0, z + 4.95), (3.86, z + 4.95), (4.02, z + 5.0)], k)
        svarv([(3.52, z + 4.965), (3.86, z + 4.975), (4.06, z + 5.02)], cr)
def mugg():
    """paper cup with lid"""
    svarv(mjuk([(2.9, 0), (2.9, 0), (2.95, .1), (3.9, 9.6), (4.0, 9.8), (4.0, 9.8)], 6), mat('papp', '#F3EDE1', .75))
    svarv([(3.24, 2.9), (3.27, 2.88), (3.74, 7.2), (3.7, 7.22)], mat('hylsa', '#B98554', .92))
    svarv(mjuk([(4.0, 9.55), (4.18, 9.6), (4.2, 9.95), (4.1, 10.1), (3.95, 10.2), (3.8, 10.9), (3.6, 11.05), (3.3, 11.0), (3.2, 10.75), (3.0, 10.7), (0, 10.7)], 6), mat('lock', '#24140D', .5, .25))
def bona(m1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        x, y, z = v.co; t = math.exp(-((y - .13 * math.sin(x * 2.4)) / .11) ** 2) if z > 0 else 0; v.co = (x * .62, y * .43, max(-.05, z) * .34 + .05 - .1 * t * max(0, 1 - x * x * .9))
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m1); return o
def tpstampel():
    L = mat('lime', '#C2E34A', .34, .5, coat=.25); D = mat('morkt', '#24170F', .38, .35, coat=.1)
    svarv(mjuk([(2.9, 0), (2.9, 0), (3.0, .12), (3.0, .95), (2.85, 1.15), (2.2, 1.25), (1.5, 1.5), (1.18, 2.2), (1.08, 3.6), (1.08, 6.6), (1.12, 7.0)], 8), L)
    svarv(mjuk([(1.12, 6.7), (1.5, 7.0), (1.8, 7.45), (1.84, 7.65), (1.8, 7.9), (1.6, 8.05), (1.2, 8.1)], 8), D)
    svarv(mjuk([(1.2, 7.95), (1.4, 8.05), (1.42, 8.2), (1.5, 8.6), (1.85, 9.8), (2.12, 10.9), (2.16, 11.6), (2.12, 12.0)], 8), L)
    svarv(mjuk([(2.12, 11.95), (2.14, 12.1), (2.08, 12.7), (1.85, 13.1), (1.5, 13.3), (1.1, 13.32), (0, 13.28)], 8), D)
def tradstampel():
    """the café's old wooden stamp"""
    T = mat('tra', '#B4713A', .42, .5, coat=.35); G = mat('gummi', '#7E1F17', .7); M = mat('massing', '#C99A45', .25, .5, metal=1)
    svarv([(0, 0), (1.55, 0), (1.6, .05), (1.6, .35), (0, .35)], G)
    svarv(mjuk([(1.72, .35), (1.72, .35), (1.76, .5), (1.76, 1.15), (1.6, 1.35), (1.0, 1.55), (.72, 2.0)], 8), T); svarv(mjuk([(.72, 1.95), (.8, 2.0), (.8, 2.25), (.72, 2.3)], 6), M)
    svarv(mjuk([(.7, 2.25), (.66, 2.8), (.8, 3.6), (1.15, 4.6), (1.42, 5.6), (1.45, 6.3), (1.2, 7.0), (.7, 7.35), (0, 7.42)], 10), T)
def siffra(txt, farg, sida=None, h=9, djup=2.6, font='/home/claude/reel/cafe/font/tal.ttf', mellan=.94):
    """standing block numerals"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.font = bpy.data.fonts.load(font); c.size = h / .7; c.extrude = djup / 2; c.bevel_depth = .12; c.bevel_resolution = 3; c.align_x = 'CENTER'; c.space_character = mellan; c.resolution_u = 24
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, 0, .12)
    # light front, coloured sides: readable at a glance
    fram = mat('fram', farg, .6, .2); b = fram.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = .5
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(mat('sida', sida or farg, .45, .4)); o.data.materials.append(fram)
    for f in o.data.polygons: f.use_smooth = False; f.material_index = 1 if f.normal.z > .97 else 0
def telefon():
    """lying phone; the screen is drawn later"""
    lada(8.4, 17.2, .9, .42, mat('ram', '#17120F', .35, .3)); lada(7.9, 16.7, .06, .03, mat('glas', '#0B0908', .4, .2), (0, 0, .87))
def tarning(farg='#F4EFE6', n=1):
    m = mat('socker', farg, .85, .3, sss=.1); lada(1.6, 1.6, 1.6, .12, m);
def sked():
    M = mat('stal', '#D8D8D6', .18, .5, metal=1); v = [];
    c = bpy.data.curves.new('s', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .2; c.bevel_resolution = 8; sp = c.splines.new('NURBS'); q = [(-6.5, 0, .3, 1.5), (-4, 0, .42, 1.2), (0, 0, .75, .8), (2.4, 0, .62, .8)]; sp.points.add(3); sp.use_endpoint_u = True; sp.order_u = 4
    for i, (x, y, z, r) in enumerate(q): sp.points[i].co = (x, y, z, 1); sp.points[i].radius = r
    o = bpy.data.objects.new('s', c); bpy.context.scene.collection.objects.link(o); o.data.materials.append(M)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1, location=(4, 0, .55)); o = bpy.context.object; o.scale = (1.9, 1.15, .38)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(M)

ALLA = dict(
 kopp=(lambda: kopp(), 22, 18, 1.5, 0, 1), koppliten=(lambda: kopp(fat=False), 16, 15, 1, 0, 1), tomkopp=(lambda: kopp(kaffe=False), 22, 18, 1.5, 0, 1), mugg=(mugg, 26, 22, 5.5, -1.5, 3.4),
 tpstampel=(tpstampel, 22, 22, 4.5, -1, 4.6), trastampel=(tradstampel, 14, 14, 2.6, -.5, 2.4), telefon=(telefon, 14, 18, .6, 0, 0),
 t156=(lambda: siffra('15,6', '#FFF8EA', '#D03A1E', mellan=1.0), 34, 17, 3.5, -1, 3), t127=(lambda: siffra('12,7', '#FFF8EA', '#7FA61C', mellan=1.0), 34, 17, 3.5, -1, 3), t108=(lambda: siffra('108', '#FFD25A', '#D98A14', 12, 3.4, mellan=1.0), 36, 22, 4, -1, 4), t10000=(lambda: siffra('10 000', '#FFFAF0', '#8A4B27', 8, 2.4, mellan=1.0), 44, 15, 3.5, -1, 3),
 t20=(lambda: siffra('20 %', '#FFF8EA', '#D03A1E', 8, mellan=1.06), 40, 16, 3.5, -1, 3), ord=(lambda: siffra('KAFFE', '#D3F05E', '#7C9E22', 8, 2.6, mellan=1.0), 42, 16, 3.5, -1, 3), fraga=(lambda: siffra('?', '#F2583A', '#A82C14', 12, 3.4), 20, 22, 4, -1, 4),
 fel=(lambda: siffra('Fel.', '#FFF8EA', '#7E1A0B', 14, 4.2, mellan=1.0), 44, 26, 4, -1, 5), lika=(lambda: siffra('=', '#FFF8EA', '#D98A14', 10, 3, mellan=1.0), 22, 16, 3.5, -1, 3),
 kub=(tarning, 6, 5, .6, 0, .5), sked=(sked, 16, 6, .3, 0, .2))
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALLA):
        f, b, h, cx, cy, cz = ALLA[n]; nollstall(); f(); rendera(n, b, h, cx, cy, cz); print('KLAR', n, flush=True)
