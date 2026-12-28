# sprites.py <namn ...>: the salon's things. Same camera, sun and materials as the café table (cafe/sprites.py).
import sys, math, os; sys.path.insert(0, '/home/claude/reel/cafe')
import bpy, sprites as B
from sprites import mat, svarv, mjuk, lada, siffra, tpstampel, telefon, nollstall
B.OUT = '/home/claude/reel/frisor3d/sp/'
rad = math.radians
def lagg(o, m):
    bpy.context.scene.collection.objects.link(o); o.data.materials.append(m); return o
def platta(pts, z, tj, m, runt=.06, hal=None):
    """flat shape cut from sheet: pts = outline (x, y)"""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = tj / 2 - runt; c.bevel_depth = runt; c.bevel_resolution = 3
    for q in [pts] + (hal or []):
        s = c.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
        for i, (x, y) in enumerate(q): s.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new('p', c); o.location = (0, 0, z + tj / 2); return lagg(o, m)
def ror(q, r, m, cyk=False):
    c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 10; c.use_fill_caps = True; c.resolution_u = 24; s = c.splines.new('NURBS'); s.points.add(len(q) - 1); s.use_endpoint_u = not cyk; s.use_cyclic_u = cyk; s.order_u = 4
    for i, p in enumerate(q): s.points[i].co = (*p, 1)
    return lagg(bpy.data.objects.new('r', c), m)
def torus(x, y, z, R, r, m, rx=0, sy=1):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24, location=(x, y, z), rotation=(rx, 0, 0)); o = bpy.context.object; o.scale = (1, sy, 1)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); return o
KROM = lambda: mat('krom', '#DADCDD', .2, .5, metal=1)
def sax(v):
    """scissors, v = degrees each half is opened"""
    S = mat('stal', '#E4E6E8', .24, .5, metal=1); G = mat('gummi', '#E0482B', .35, .4, coat=.2)
    for sp, z in ((1, .1), (-1, .42)):
        blad = [(0, -.55), (.62, -.3), (.62, .5), (.5, 1.2), (.12, 10.2), (-.02, 10.5), (-.12, 10.2), (-.36, 1.0), (-.5, .2), (-.75, -1.2), (-1.35, -4.2), (-1.1, -4.7), (-.62, -4.4), (-.2, -1.6)]
        o = platta([(sp * x, y) for x, y in blad][::sp], z, .3, S, .05); rg = torus(sp * -2.15, -6.1, z + .2, 1.5, .36, G, 0, 1.25)
        if sp < 0: t = ror([(3.6, -7.4, z + .2), (4.3, -8.2, z + .2), (4.7, -9.2, z + .25)], .24, G)
        for q in [o, rg] + ([t] if sp < 0 else []):
            a = rad(v) * -sp; x, y, h = q.location; q.location = (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), h); q.rotation_euler = (0, 0, a)
    svarv([(0, .7), (.42, .7), (.46, .76), (.46, .9), (.36, .98), (0, .98)], KROM())
TAND = .36
def kam(farg='#1D1613'):
    """comb with fifty teeth: one tooth, one day"""
    M = mat('kam', farg, .3, .5, coat=.35); n = 50; L = n * TAND
    platta([(-L / 2 - .75, .1), (-L / 2 - .75, 1.25), (-L / 2 - .45, 1.6), (L / 2 + .45, 1.6), (L / 2 + .75, 1.25), (L / 2 + .75, .1)], .12, .5, M, .1)
    for x in (-1, 1): platta([(x * (L / 2 + .75), .2), (x * (L / 2 + .75), -2.35), (x * (L / 2 + .6), -2.6), (x * (L / 2 + .3), -2.6), (x * (L / 2 + .12), .2)][::x], .12, .5, M, .08)
    for i in range(n):
        x = -L / 2 + (i + .5) * TAND; platta([(x - .085, .2), (x - .06, -2.3), (x, -2.55), (x + .06, -2.3), (x + .085, .2)][::-1], .2, .3, M, .03)
def stolpe(fas=0):
    """barber's pole; fas 0–1 turns the stripes"""
    K = KROM(); svarv(mjuk([(0, .02), (3.3, 0), (3.3, 0), (3.4, .2), (3.35, .7), (2.9, 1.0), (2.5, 1.5), (2.5, 2.0), (2.75, 2.2), (2.75, 2.7), (2.4, 2.9)], 8), K)
    svarv(mjuk([(2.4, 16.8), (2.75, 17.0), (2.75, 17.5), (2.5, 17.7), (2.45, 18.2), (2.1, 19.1), (1.2, 19.8), (.55, 20.0), (.5, 20.2)], 8), K)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.95, location=(0, 0, 20.9)); o = bpy.context.object; o.data.materials.append(K)
    for p in o.data.polygons: p.use_smooth = True
    m = mat('rand', '#FFFFFF', .22, .5, coat=.7); N = m.node_tree.nodes; k = m.node_tree.links.new; g = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); k(g.outputs['Object'], s.inputs[0])
    def M(op, a, b=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: k(v, n.inputs[i])
        return n.outputs[0]
    u = M('FRACT', M('ADD', M('ADD', M('DIVIDE', M('ARCTAN2', s.outputs[1], s.outputs[0]), 2 * math.pi), M('MULTIPLY', s.outputs[2], 1 / 9.4)), fas + 5))
    r = N.new('ShaderNodeValToRGB'); k(u, r.inputs[0]); r.color_ramp.interpolation = 'CONSTANT'; lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = lin('#D2301C'); e[1].position = .3; e[1].color = lin('#FBF6EC')
    for p, c in ((.5, '#22409E'), (.8, '#FBF6EC')): q = e.new(p); q.color = lin(c)
    k(r.outputs[0], N['Principled BSDF'].inputs['Base Color']); svarv([(2.3, 2.8), (2.3, 16.9)], m)
def stol():
    """barber's chair, facing us"""
    K = KROM(); L = mat('lader', '#C5301C', .38, .5, coat=.3); D = mat('mork', '#2A1712', .5, .4)
    svarv(mjuk([(0, .02), (4.3, 0), (4.3, 0), (4.4, .2), (4.2, .55), (2.0, .95), (1.2, 1.3), (1.05, 2.0), (1.05, 4.4), (0, 4.4)], 8), K)
    lada(7.4, 7.2, 1.0, .3, D, (0, 0, 4.2)); lada(7.2, 7.4, 1.7, .7, L, (0, -.2, 4.9))
    b = lada(6.8, 1.7, 7.6, .75, L, (0, 0, -3.8)); b.rotation_euler = (rad(-13), 0, 0); b.location = (0, 3.9, 10.1)
    h = lada(3.7, 1.5, 2.3, .62, L, (0, 0, -1.15)); h.rotation_euler = (rad(-13), 0, 0); h.location = (0, 5.2, 15.7)
    ror([(0, 4.6, 13.0), (0, 4.9, 14.0), (0, 5.1, 15.2)], .35, K)
    for x in (-1, 1):
        lada(1.35, 6.2, .95, .42, L, (x * 4.35, -.3, 8.1)); ror([(x * 4.35, -2.4, 8.1), (x * 4.4, -2.6, 6.6), (x * 4.1, -2.0, 5.2), (x * 3.4, -1.6, 4.8)], .26, K); ror([(x * 4.35, 1.8, 8.1), (x * 4.4, 2.0, 6.6), (x * 3.6, 2.0, 5.0)], .26, K)
        ror([(x * 2.3, -3.4, 4.7), (x * 2.3, -5.0, 3.9), (x * 2.3, -5.9, 2.4), (x * 2.3, -6.4, 1.7)], .26, K)
    p = lada(5.6, 2.1, .45, .18, K, (0, 0, -.22)); p.rotation_euler = (rad(24), 0, 0); p.location = (0, -6.6, 1.5)
def nycklar():
    S = mat('stal', '#D9C08A', .28, .5, metal=1); K = KROM(); torus(0, 0, .3, 1.7, .14, K)
    for a, lx in ((-28, 1), (14, .92)):
        r = rad(a); c = [(1.35 * math.cos(t) * .95, -3.2 + 1.35 * math.sin(t)) for t in [2 * math.pi * i / 48 for i in range(48)] if not (-1.8 < t - 2 * math.pi < -1.3)]
        i0 = [i for i, t in enumerate([2 * math.pi * i / 48 for i in range(48)]) if -1.8 < t - 2 * math.pi < -1.3][0]
        kant = c[:i0] + [(-.36, -4.5), (-.36, -8.9), (0, -9.3), (.36, -8.9), (.36, -8.3), (.72, -8.0), (.36, -7.7), (.36, -7.2), (.8, -6.9), (.36, -6.6), (.36, -4.5)] + c[i0:]
        hal = [(.42 * math.cos(-t), -2.6 + .42 * math.sin(-t)) for t in [2 * math.pi * i / 24 for i in range(24)]]
        o = platta(kant, .12 + (.3 if lx < 1 else 0), .26, S, .05, [hal]); o.rotation_euler = (0, 0, r)
def planbok():
    L = mat('lader', '#7A4524', .55, .4); lada(11.2, 8.6, 1.3, .5, L); lada(10.7, .1, .1, .04, mat('sm', '#D8A06A', .8), (0, -3.75, 1.27)); lada(10.7, .1, .1, .04, mat('sm2', '#D8A06A', .8), (0, 3.75, 1.27)); lada(.1, 7.5, .1, .04, mat('sm3', '#D8A06A', .8), (5.0, 0, 1.27))
def dorr(v):
    """the salon's door, v degrees open"""
    R = mat('ram', '#F4EADA', .5, .4); D = mat('dorr', '#C5301C', .4, .5, coat=.2); G = mat('glas', '#A9D8D4', .1, .6, coat=.6); M = mat('massing', '#D8A94A', .25, .5, metal=1); H = 18.4
    for x in (-5.2, 5.2): lada(1.1, 1.7, H + 1, .15, R, (x, 0, 0))
    lada(12.6, 1.9, 1.5, .2, R, (0, 0, H + .9)); lada(11.4, 2.6, .3, .1, mat('troskel', '#5A3A22', .6), (0, 0, 0))
    a = rad(-v); hx = -4.6
    def del_(x, z, b, h, m, tj=.75, y=0, r=.12):
        o = lada(b, tj, h, r, m, (0, 0, -h / 2)); cx = x; o.location = (hx + cx * math.cos(a) - y * math.sin(a), cx * math.sin(a) + y * math.cos(a), z + h / 2); o.rotation_euler = (0, 0, a); return o
    del_(.75, .4, 1.5, H - .2, D); del_(8.45, .4, 1.5, H - .2, D); del_(4.6, .45, 9.0, 4.5, D, .66); del_(4.6, H - 1.8, 9.0, 1.55, D, .66); del_(4.6, 4.9, 6.3, H - 6.5, G, .3, 0, .05); del_(4.6, 10.6, 4.4, 2.2, R, .2, -.32, .08); del_(8.45, 8.4, .5, 1.9, M, .5, -.6, .2)
def borste():
    svarv(mjuk([(1.5, 0), (1.5, 0), (1.55, .15), (1.5, .9), (1.1, 1.6), (.95, 2.3), (1.15, 3.2), (1.5, 4.0), (1.55, 4.5), (1.4, 4.8)], 8), mat('skaft', '#1D1613', .25, .5, coat=.5)); svarv(mjuk([(1.4, 4.7), (1.46, 4.8), (1.46, 5.3), (1.35, 5.4)], 6), KROM())
    svarv(mjuk([(1.3, 5.3), (1.5, 6.2), (1.95, 7.8), (2.2, 9.2), (1.9, 10.2), (1.1, 10.8), (0, 11.0)], 8), mat('har', '#E9D6B4', .95, .2))
def utan_skugga(n, b, h, cx, cy, cz):   # the pole's stripes turn, its shadow doesn't
    s = bpy.context.scene; riktig = bpy.ops.render.render
    cam = bpy.data.cameras.new('k'); cam.type = 'ORTHO'; cam.ortho_scale = max(b, h); cam.clip_end = 500; co = bpy.data.objects.new('k', cam); s.collection.objects.link(co)
    d = B.Vector((0, math.cos(B.EL), -math.sin(B.EL))); co.location = B.Vector((cx, cy, cz)) - d * 120; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    s.render.resolution_x = int(b * B.PX * B.S); s.render.resolution_y = int(h * B.PX * B.S); s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    bpy.ops.mesh.primitive_plane_add(size=400); g = bpy.context.object; g.data.materials.append(mat('bord', '#C9B79C', .9)); g.visible_camera = False
    s.render.filepath = B.OUT + n + '.png'; bpy.ops.render.render(write_still=True)
ALLA = dict(
 sax0=(lambda: sax(1.5), 20, 26, 1.5, 0, .5), sax1=(lambda: sax(11), 20, 26, 1.5, 0, .5), sax2=(lambda: sax(21), 20, 26, 1.5, 0, .5), kam=(kam, 24, 8, .6, -.6, .3), stol=(stol, 30, 32, 5.5, -2, 6), nycklar=(nycklar, 18, 14, 1, -3, .4), planbok=(planbok, 16, 12, .6, 0, .5), borste=(borste, 18, 18, 3.5, -1, 4),
 dorr0=(lambda: dorr(0), 44, 34, 9, -4, 6), dorr1=(lambda: dorr(24), 44, 34, 9, -4, 6), dorr2=(lambda: dorr(48), 44, 34, 9, -4, 6), dorr3=(lambda: dorr(70), 44, 34, 9, -4, 6),
 **{'stolpe%d' % i: ((lambda i=i: stolpe(i / 12)), 34, 30, 8, -2, 8) for i in range(12)},
 fraga2=(lambda: siffra('?', '#FFF8EA', '#7E1A0B', 12, 3.4, mellan=1.0), 20, 22, 4, -1, 4), p30=(lambda: siffra('+30 %', '#FFF8EA', '#17443A', 11, 3.4, mellan=1.04), 60, 21, 4, -1, 4), t5544=(lambda: siffra('5 544', '#FFF8EA', '#D03A1E', 9, 2.8, mellan=1.0), 44, 17, 3.5, -1, 3), kvar=(lambda: siffra('kvar.', '#FFF8EA', '#17302B', 13, 4.0, mellan=1.0), 54, 26, 4, -1, 5), klipp=(lambda: siffra('KLIPP', '#D3F05E', '#7C9E22', 8, 2.6, mellan=1.0), 42, 16, 3.5, -1, 3), fraga=(lambda: siffra('?', '#F2583A', '#A82C14', 12, 3.4), 20, 22, 4, -1, 4))
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALLA):
        f, b, h, cx, cy, cz = ALLA[n]; nollstall(); f(); utan_skugga(n, b, h, cx, cy, cz) if n[:6] == 'stolpe' and n != 'stolpe0' else B.rendera(n, b, h, cx, cy, cz); print('KLAR', n, flush=True)
