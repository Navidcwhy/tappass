# saker.py: shared helpers for building the things on the table (Blender). Camera, sun and materials come from cafe/sprites.py.
import sys, math, os; sys.path.insert(0, '/home/claude/reel/cafe')
import bpy, sprites as B
from sprites import mat, svarv, mjuk, lada, siffra, tpstampel, telefon, nollstall
rad = math.radians
def lagg(o, m): bpy.context.scene.collection.objects.link(o); o.data.materials.append(m); return o
def platta(pts, z, tj, m, runt=.06, hal=None):
    """flat shape cut from sheet: pts = outline (x, y)"""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = tj / 2 - runt; c.bevel_depth = runt; c.bevel_resolution = 3
    for q in [pts] + (hal or []):
        s = c.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
        for i, (x, y) in enumerate(q): s.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new('p', c); o.location = (0, 0, z + tj / 2); return lagg(o, m)
def ror(q, r, m, cyk=False, fin=10, steg=24):
    c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = fin; c.use_fill_caps = True; c.resolution_u = steg; s = c.splines.new('NURBS'); s.points.add(len(q) - 1); s.use_endpoint_u = not cyk; s.use_cyclic_u = cyk; s.order_u = min(4, len(q))
    for i, p in enumerate(q): s.points[i].co = (*p, 1)
    return lagg(bpy.data.objects.new('r', c), m)
def torus(x, y, z, R, r, m, rx=0, sy=1):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24, location=(x, y, z), rotation=(rx, 0, 0)); o = bpy.context.object; o.scale = (1, sy, 1)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); return o
def kula(x, y, z, r, m, sk=(1, 1, 1), rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = sk
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); return o
def studio():
    """dark and bright strips that only polished metal sees: gives domes and cutlery their streaks"""
    for (x, y, z), (b, h), f, e in (((0, 46, 58), (150, 9), '#0C0A0A', 0), ((0, 20, 70), (150, 5), '#0C0A0A', 0), ((-52, 8, 44), (9, 110), '#100C0A', 0), ((50, 14, 40), (14, 120), '#0C0A0A', 0), ((26, 38, 60), (10, 90), '#FFFFFF', 2.2)):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (b, h, 1); o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler(); m = mat('remsa', f, 1, 0)
        if e: q = m.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = (1, .97, .92, 1); q.inputs['Emission Strength'].default_value = e
        o.data.materials.append(m); o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False; o['studio'] = 1
KROM = lambda: mat('krom', '#DADCDD', .2, .5, metal=1)
def utan_skugga(n, b, h, cx, cy, cz):   # only the picture; the shadow is shared with another frame
    s = bpy.context.scene; cam = bpy.data.cameras.new('k'); cam.type = 'ORTHO'; cam.ortho_scale = max(b, h); cam.clip_end = 500; co = bpy.data.objects.new('k', cam); s.collection.objects.link(co)
    d = B.Vector((0, math.cos(B.EL), -math.sin(B.EL))); co.location = B.Vector((cx, cy, cz)) - d * 120; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    s.render.resolution_x = int(b * B.PX * B.S); s.render.resolution_y = int(h * B.PX * B.S); s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    bpy.ops.mesh.primitive_plane_add(size=400); g = bpy.context.object; g.data.materials.append(mat('bord', '#C9B79C', .9)); g.visible_camera = False
    s.render.filepath = B.OUT + n + '.png'; bpy.ops.render.render(write_still=True)
def kor(alla, ut, bara_bild=()):
    B.OUT = ut
    for n in (sys.argv[1:] or alla):
        f, b, h, cx, cy, cz = alla[n]; nollstall(); f(); (utan_skugga if n in bara_bild else B.rendera)(n, b, h, cx, cy, cz); print('KLAR', n, flush=True)
