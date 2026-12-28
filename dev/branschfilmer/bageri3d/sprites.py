# sprites.py <namn ...>: a medieval toy town in painted wood, an old law book, and a modern bakery
import sys, random; sys.path.insert(0, '/home/claude/reel/bord')
from saker import *
import saker, sprites as B
V3 = B.Vector
TRA = lambda n='tra', f='#C08A4E', r=.5: mat(n, f, r, .4, coat=.12)
HUD = lambda: mat('hud', '#F0BE93', .5, .4, coat=.15)
BROD = lambda: mat('brod', '#C97A2B', .6, .35, coat=.1)
def flytta(foremal, dx=0, dy=0, dz=0, rx=0, ry=0, rz=0, k=1):
    """moves everything made since the last call as one body: turn first, then move"""
    M = B.bpy.data.objects.new('grupp', None); bpy.context.scene.collection.objects.link(M)
    for o in foremal: o.parent = M
    M.rotation_mode = 'XYZ'; M.rotation_euler = (rx, ry, rz); M.location = (dx, dy, dz); M.scale = (k, k, k); return M
def nya(f, *a, **k):
    fore = set(bpy.context.scene.objects); f(*a, **k); return [o for o in bpy.context.scene.objects if o not in fore and o.parent is None]
def klyfta(o, *m):
    for x in m: o.data.materials.append(x)
# ---- bread
def limpa(r=1.0, sn=True, m=None, z=0):
    """round country loaf with a floury cross"""
    m = m or BROD(); o = kula(0, 0, 0, 1, m, seg=96); mj = mat('mjol', '#F7E3BE', .85, .2)
    o.data.materials.append(mj); R = random.Random(3)
    for v in o.data.vertices:
        x, y, q = v.co; f = 1 + .02 * math.sin(3 * math.atan2(y, x) + 1) + .012 * math.sin(7 * math.atan2(y, x)); h = max(-.12, q) * .62
        for d in (x - y, x + y):
            t = math.exp(-((d / 1.414) / .075) ** 2) * (1 if q > 0 else 0) * max(0, 1 - ((x * x + y * y) / .72) ** 3)
            if sn: h -= .1 * t
        v.co = (x * f, y * f, h + .12)
    if sn:
        for p in o.data.polygons:
            c = p.center; a, b = abs(c.x - c.y) / 1.414, abs(c.x + c.y) / 1.414
            if c.z > .3 and min(a, b) < .085 and c.x ** 2 + c.y ** 2 < .62: p.material_index = 1
    o.scale = (r, r, r); o.location = (0, 0, z); return o
def brod(): limpa(3.1)
def bulle():
    """cinnamon bun: a rolled strip, glazed, with pearl sugar"""
    R = random.Random(6); D = mat('deg', '#D08A3C', .42, .4, coat=.35); K = mat('kanel', '#7A3E16', .6, .3); S = mat('parl', '#FFFFFF', .5, .4)
    svarv(mjuk([(0, .05), (2.7, .05), (3.05, .3), (3.15, .9), (2.95, 1.5), (2.4, 1.85), (0, 1.95)], 6), K)
    q = []; N = 120
    for i in range(N): t = i / (N - 1); a = t * 2 * math.pi * 2.6; r = 3.0 - 2.75 * t; q.append((r * math.cos(a), r * math.sin(a), 1.15 + .75 * t))
    ror(q, .62, D, fin=10, steg=4)
    for i in range(46):
        a = R.uniform(0, 6.28); r = 3.1 * math.sqrt(R.random()); z = 2.55 - .1 * r * r * .55 + (.05 if r < 1 else 0)
        lada(.3, .3, .3, .05, S, (r * math.cos(a), r * math.sin(a), max(1.3, z - .35)))
# ---- people of painted wood
def bm_bort(o, idx):
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); s = set(idx); bmesh.ops.delete(b, geom=[v for v in b.verts if v.index in s], context='VERTS'); b.to_mesh(o.data); b.free()
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .09
def huvud(mun='o', ogon=True, luva=None, mossa=None):
    """a head round the origin, face towards -y"""
    R = 1.42; kula(0, 0, 0, R, HUD(), seg=64); S = mat('ogon', '#1C120C', .3, .5); W = mat('glans', '#FFFFFF', .3)
    fr = lambda x, z, d=.01: (x, -math.sqrt(max(0, (R + d) ** 2 - x * x - z * z)), z); b = lambda x, z, u, w: [fr(x + w * math.cos(q), z + u * math.sin(q), .03) for q in [math.pi * i / 8 for i in range(9)]]
    if ogon:
        for x in (-.5, .5): kula(*fr(x, .1), .19, S, (1, .5, 1.25), seg=24); p = fr(x + .06, .2, .1); kula(*p, .055, W, seg=12)
        k = {'glad': 0, None: 0}.get(mun, 1)
        for q in (-1, 1): ror([fr(q * .26, .6 + .12 * k, .04), fr(q * .5, .74 - .12 * k, .04), fr(q * .74, .6 - .2 * k, .04)], .055, mat('bryn', '#5A331B', .7), fin=4, steg=6)
        for q in (-1, 1): kula(*fr(q * .86, -.3, -.05), .22, mat('kind', '#EE8F6E', .7, .2), (1, .3, .8), seg=20)
    if mun == 'o': kula(*fr(0, -.52), .2, mat('mun', '#7A2A1C', .4), (1, .5, 1.15), seg=24)
    elif mun == 'glad': ror(b(0, -.34, -.26, .4), .06, S, fin=4, steg=6)
    elif mun == 'ledsen': ror(b(0, -.66, .22, .38), .065, S, fin=4, steg=6)
    if luva: o = kula(0, .12, .07, 1.62, mat('luva' + luva, luva, .6, .35), seg=64); (bm_bort(o, [v.index for v in o.data.vertices if v.co.y < -.55 and math.hypot(v.co.x, v.co.z - .02) < 1.32]) if ogon else None)
    if mossa == 'bagare':
        V = mat('mossa', '#FFFFFF', .7, .3); svarv(mjuk([(1.24, .82), (1.32, .86), (1.32, 1.5), (1.26, 1.55)], 6), V); o = kula(0, 0, 2.05, 1.75, V, (1, 1, .55), seg=64)
        for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y) / 1.75; f = 1 + .06 * r * math.cos(a * 7); v.co.x *= f; v.co.y *= f
    if mossa == 'hatt': H = mat('hatt', '#7A3B1E', .8, .2); [svarv(p, H) for p in [mjuk([(1.95, .86), (1.98, .92), (1.25, 1.02), (1.1, 1.7), (.85, 2.2), (0, 2.3)], 6)]]; svarv([(1.27, 1.0), (1.22, 1.3)], mat('band', '#E3A92B', .6))
    if mossa == 'dok': o = kula(0, .1, .14, 1.6, mat('dok', '#F6EFE0', .7, .3), seg=64); bm_bort(o, [v.index for v in o.data.vertices if v.co.y < -.35 and v.co.z < .72 and abs(v.co.x) < 1.15])
def gubbe(farg, luva=None, mossa=None, mun='o', ogon=True, forklade=None, lut=30):
    """peg person facing the viewer, about 7.4 cm tall; lut turns the face up towards the camera"""
    K = mat('kropp' + farg, farg, .42, .45, coat=.2)
    svarv(mjuk([(0, .02), (1.75, .02), (1.9, .12), (1.85, .5), (1.6, 1.8), (1.35, 3.2), (1.12, 4.0), (.75, 4.45), (0, 4.6)], 8), K)
    if forklade: o = svarv(mjuk([(1.93, .3), (1.7, 1.8), (1.45, 3.2), (1.2, 4.0)], 8), mat('forkl', forklade, .7, .3)); bm_bort(o, [v.index for v in o.data.vertices if v.co.y > -.35 * abs(v.co.x) - .5])
    if luva: svarv(mjuk([(2.0, 3.35), (1.75, 3.9), (1.25, 4.6)], 8), mat('luva' + luva, luva, .6, .35))
    g = nya(huvud, mun, ogon, luva, mossa); flytta(g, 0, 0, 5.65, rx=rad(-lut))
def alla_nya(f, *a, **k):   # everything a builder makes, groups included, as one list of roots
    fore = set(bpy.context.scene.objects); f(*a, **k); bpy.context.view_layer.update(); return [o for o in bpy.context.scene.objects if o not in fore and o.parent is None]
def bagare(mun='ledsen', lut=30): gubbe('#FFFFFF', mossa='bagare', mun=mun, lut=lut)
def kal():
    """a cabbage: wrinkled leaves round a pale heart"""
    kula(0, 0, 1.3, 1.1, mat('kal', '#C4DE8A', .5, .4), seg=48)
    for i in range(9):
        a = i * 2.4; o = kula(0, 0, 0, 1, mat('k%d' % (i % 3), ('#8DB94C', '#A6CB63', '#76A53C')[i % 3], .55, .35), seg=64)
        for v in o.data.vertices: t = math.atan2(v.co.y, v.co.x); f = 1 + .05 * math.sin(t * 9 + i) * abs(v.co.z); v.co.x *= f * .8; v.co.y *= f * 1.05; v.co.z *= .98 + .05 * math.sin(t * 7)
        bm_bort(o, [v.index for v in o.data.vertices if v.co.x < .12 + .1 * math.sin(v.co.z * 6 + i)]); o.scale = (1.35, 1.25, 1.25); o.rotation_euler = (.25 * math.sin(i), .55 - .12 * (i % 4), a); o.location = (.1 * math.cos(a), .1 * math.sin(a), 1.3)

# ---- the horse on wheels and the baker on the sledge
def hast(tilt=0):
    def f():
        P = mat('hast', '#A9602C', .42, .45, coat=.25); M = mat('man', '#3A2014', .7, .3); L = mat('ljus', '#F6E7CC', .5, .4)
        o = kula(0, 0, 5.4, 1, P, seg=64)
        for v in o.data.vertices: v.co.x *= 3.3; v.co.y *= 1.55; v.co.z *= 1.62; v.co.z += .12 * v.co.x * (1 if v.co.x > 0 else -.6) * .3
        for x, dx in ((2.2, .35), (-2.2, -.35)):
            for y in (-.85, .85): ror([(x, y, 5.0), (x + dx * .4, y, 3.4), (x + dx, y, 1.5)], .52, P, fin=8)
            for y in (-.85, .85): svarv([(0, 0), (.62, 0), (.62, .5), (0, .5)], M).location = (x + dx, y, 1.25)
        ror([(2.4, 0, 5.8), (3.5, 0, 7.2), (4.3, 0, 8.9)], 1.05, P, fin=10); o = kula(5.1, 0, 9.0, 1, P, (1.55, .82, .88), (0, rad(28), 0)); kula(6.15, 0, 8.45, .74, L, (.95, .95, .9), seg=32)
        for y in (-.42, .42): kula(4.05, y, 9.95, .3, P, (.6, .6, 1.5), (0, rad(-14), 0), seg=24)
        for y in (-.74, .74): kula(5.25, y, 9.3, .2, mat('oga', '#120A06', .3, .5), seg=20)
        for i in range(18): t = i / 17; kula(1.9 + 1.95 * t, .06 * math.sin(i * 2), 6.75 + 3.35 * t + .12 * math.sin(i * 1.7), .56, M, (.9, .6, 1), seg=24)
        kula(4.6, 0, 10.15, .42, M, (1.5, .8, .7), (0, rad(30), 0), seg=24); [kula(5.32, y * 1.09, 9.38, .06, mat('glans', '#FFFFFF', .3), seg=12) for y in (-.74, .74)]
        ror([(-3.1, 0, 5.9), (-4.2, 0, 5.6), (-4.5, 0, 4.2), (-4.3, 0, 3.0)], .42, M, fin=8)
        S = mat('sadel', '#C7352A', .5, .4); torus(1.55, 0, 5.55, 1.62, .2, mat('sele', '#3B1D10', .5), 0, 1).rotation_euler = (0, rad(90), 0); ror([(1.55, -1.5, 5.9), (-1.6, -1.55, 5.2), (-6.3, -1.3, 2.0)], .13, mat('rep', '#D9B679', .8), fin=5)
    g = nya(f); flytta(g, dz=.95, rx=0, ry=rad(tilt)); T = TRA('platta', '#D9A860')
    lada(8.6, 3.4, .5, .2, T, (0, 0, .95))
    for x in (-3, 3):
        for y in (-1.95, 1.95): w = svarv(mjuk([(0, 0), (1.0, 0), (1.15, .1), (1.15, .45), (1.0, .55), (0, .55)], 5), mat('hjul', '#C7352A', .4, .45, coat=.2)); w.rotation_euler = (rad(90), 0, 0); w.location = (x, y + .27, 1.15)
def slade(tilt=0, lut=0):
    """the hurdle: a sledge of poles, with the baker sitting on it and the loaf on a rope round his neck"""
    T = TRA('stor', '#A9713A')
    for y in (-2.1, 2.1): ror([(-5.2, y, .45), (3.4, y, .45), (5.0, y, .8), (5.8, y, 1.9)], .4, T, fin=8)
    for i in range(8): ror([(-4.7 + i * 1.18, -2.5, .98 + (.02 if i % 2 else 0)), (-4.7 + i * 1.18, 2.5, .98)], .34, TRA('p%d' % (i % 3), ('#BB8246', '#A9713A', '#C99355')[i % 3]), fin=7)
    ror([(5.6, -2.1, 1.7), (5.6, 2.1, 1.7)], .22, T)
    def f():
        bagare('o', 34); K = mat('kropp#FFFFFF', '#FFFFFF', .42, .45, coat=.2)
        for s in (-1, 1): ror([(s * 1.05, -.2, 3.7), (s * 2.1, -.9, 3.0), (s * 2.25, -1.9, 3.35)], .42, K, fin=8); kula(s * 2.25, -2.1, 3.45, .48, HUD(), seg=24)
        ror([(-1.12, -.55, 4.5), (0, 1.15, 4.7), (1.12, -.55, 4.5)], .2, mat('rep2', '#8A5A2B', .8), fin=6)
        for s in (-1, 1): ror([(s * 1.12, -.55, 4.5), (s * 1.1, -1.5, 4.25), (s * .75, -2.1, 3.7), (s * .45, -2.55, 3.3)], .2, mat('rep2', '#8A5A2B', .8), fin=6)
    def l():
        limpa(1.95)
    g = flytta(nya(l), 0, -1.9, 2.45, rx=rad(66)); allt = [g] if False else [bpy.data.objects[g.name]]
    allt += alla_nya(f); flytta(allt, -.6, 0, 1.2, ry=rad(lut), k=1.0)
# ---- houses
def hus(vagg='#F4EAD6', tak='#B5452C', w=9.5, h=9.0, d=7, form=0, dorr='#5B2E16', skylt=None, forsk=.7):
    """half-timbered house, front towards the viewer (y = -d/2)"""
    V = mat('puts' + vagg, vagg, .8, .25); T = mat('virke', '#4A2816', .7, .3); R = mat('tak' + tak, tak, .7, .3); fy = -d / 2; h1 = h * .48
    lada(w - forsk, d - .3, h1, .06, V, (0, 0, 0)); lada(w, d, h - h1, .06, V, (0, -.35 * forsk, h1)); f2 = fy - .35 * forsk; gh = w * .62
    # gable towards the viewer
    me = bpy.data.meshes.new('g'); a, b = w / 2, d / 2; y0, y1 = -b - .35 * forsk, b - .35 * forsk
    me.from_pydata([(-a, y0, h), (a, y0, h), (0, y0, h + gh), (-a, y1, h), (a, y1, h), (0, y1, h + gh)], [], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (1, 4, 5, 2)]); lagg(bpy.data.objects.new('g', me), V)
    L = math.hypot(a, gh) + .9; v = math.atan2(gh, a)
    for s in (-1, 1): o = lada(L, d + 1.3, .42, .08, R, (0, 0, 0)); o.rotation_euler = (0, s * v, 0); o.location = (s * (a / 2 + .32 * math.cos(v) * .6), -.35 * forsk, h + gh / 2 - .3 * math.sin(v) + .24)
    for i in range(6):   # rows of tiles
        for s in (-1, 1): t = (i + .5) / 6; o = lada(.14, d + 1.34, .5, .05, mat('takm' + tak, tak, .9, .1), (0, 0, 0)); o.rotation_euler = (0, s * v, 0); o.location = (s * a * t * 1.08, -.35 * forsk, h + gh * (1 - t * 1.08) + .04)
    def bal(x0, z0, x1, z1, y=f2 - .02, b=.42): L_ = math.hypot(x1 - x0, z1 - z0); o = lada(L_ + b * .6, .22, b, .04, T, (0, 0, -b / 2)); o.rotation_euler = (0, -math.atan2(z1 - z0, x1 - x0), 0); o.location = ((x0 + x1) / 2, y, (z0 + z1) / 2)
    e = w / 2 - .25
    for z in (h1 + .2, h - .1): bal(-e, z, e, z, b=.5)
    for x in (-e, e): bal(x, h1, x, h)
    if form == 0: [bal(x, h1, x, h) for x in (-w / 6, w / 6)]; bal(-e, h1 + .3, -w / 6, h - .3); bal(e, h1 + .3, w / 6, h - .3)
    if form == 1: bal(-e, h1 + .3, 0, h - .3); bal(e, h1 + .3, 0, h - .3); bal(0, h1, 0, h)
    if form == 2: [bal(x, h1, x, h) for x in (-w / 4, 0, w / 4)]
    bal(0, h, 0, h + gh - .8); bal(-w * .24, h + .1, 0, h + gh * .5); bal(w * .24, h + .1, 0, h + gh * .5); [bal(s * (a - .2), h + .05, 0, h + gh - .25, b=.46) for s in (-1, 1)]
    G = mat('glas', '#F2C14E', .25, .5); e1 = (w - forsk) / 2
    def fonster(x, z, bb, hh, y): lada(bb, .12, hh, .03, G, (x, y - .05, z)); [lada(bb + .3, .2, .2, .03, T, (x, y - .08, q)) for q in (z - .1, z + hh - .1)]; [lada(.2, .2, hh, .03, T, (x + q, y - .08, z)) for q in (-bb / 2, 0, bb / 2)]
    if form == 0: fonster(0, h1 + 1.2, 1.9, 2.2, f2)
    if form == 1: fonster(-w * .25, h1 + .95, 1.5, 1.7, f2); fonster(w * .25, h1 + .95, 1.5, 1.7, f2)
    if form == 2: [fonster(x, h1 + 1.2, 1.5, 2.1, f2) for x in (-w * .125, w * .375)]
    fd = -(d - .3) / 2; dx = (-1.6, 1.8, -2.2)[form]; lada(2.2, .16, h1 - .7, .06, mat('dorr', dorr, .6, .3), (dx, fd - .05, 0)); fonster(dx + (3.4 if dx < 0 else -3.4), 1.5, 1.9, 1.5, fd)
    if skylt: ror([(w / 2 - 1.2, f2, h1 + 2.6), (w / 2 - 1.2, f2 - 1.9, h1 + 2.6)], .12, T); g = nya(lambda: limpa(1.0)); flytta(g, w / 2 - 1.2, f2 - 1.7, h1 + 1.2, rx=rad(80))
HUS = [dict(vagg='#F6EDDB', tak='#C2482B', form=0), dict(vagg='#F1C66A', tak='#7E3A22', form=1, w=8.4, h=10.6), dict(vagg='#F6EDDB', tak='#2F5E57', form=2, w=10.6, h=8.2), dict(vagg='#E79A7C', tak='#5A2A1C', form=1, w=8.8, h=9.6)]
# ---- the scale: the arm turns by v degrees (plus = the loaf goes up)
def vag(v=0, limpa_pa=True, vikt_pa=True):
    studio(); M = mat('massing', '#DDA63C', .24, .5, metal=1); T = mat('sockel', '#5B2A15', .38, .5, coat=.4); J = mat('jarn', '#2B2A2E', .5, .5, metal=.6)
    svarv(mjuk([(0, .02), (4.6, .02), (4.8, .15), (4.7, .9), (4.2, 1.25), (0, 1.3)], 6), T); svarv(mjuk([(1.7, 1.2), (1.5, 1.5), (.7, 2.2), (.55, 4), (.5, 13), (.8, 13.6), (.9, 14.2), (.6, 14.7)], 8), M); kula(0, 0, 15.4, .85, M, seg=40)
    a = rad(v); Lx = 8.4; cz = 14.2; E = lambda s: (s * Lx * math.cos(a), cz - s * Lx * math.sin(a))
    ror([(E(-1)[0], -.9, E(-1)[1]), (-4, -.9, cz + .55 + 4 * math.sin(a)), (0, -.9, cz + .25), (4, -.9, cz + .55 - 4 * math.sin(a)), (E(1)[0], -.9, E(1)[1])], .38, M, fin=10); kula(0, -1.1, cz + .2, .62, M, seg=32); ror([(0, -1.2, cz + .2), (2.6 * math.sin(a), -1.2, cz + .2 + 3.4 * math.cos(a))], .13, J, fin=6)
    for s in (-1, 1):
        x, z = E(s); zp = z - 8.6; svarv(mjuk([(0, 0), (1.6, .04), (3.0, .3), (3.9, .85), (4.0, .95), (3.85, 1.0), (2.9, .48), (0, .2)], 6), M).location = (x, -.9, zp)
        for k in range(3): b = math.pi / 2 + k * 2.094; ror([(x, -.9, z - .1), (x + 3.85 * math.cos(b), -.9 + 3.85 * math.sin(b), zp + .92)], .085, M, fin=5)
        if s < 0 and limpa_pa: g = nya(lambda: limpa(2.75)); flytta(g, x, -.9, zp + .2)
        if s > 0 and vikt_pa: g = nya(lambda: (svarv(mjuk([(0, 0), (2.0, 0), (2.1, .12), (2.1, 2.7), (1.9, 3.0), (.8, 3.15), (.62, 3.5), (.95, 3.9), (.9, 4.4), (0, 4.6)], 6), J))); flytta(g, x, -.9, zp + .2)
# ---- pillory, oven, bricks
def skampale():
    T = TRA('ek', '#8F5A2C', .6); lada(9.5, 7, 1.2, .1, TRA('golv', '#B27A40', .65), (0, .3, 0)); [lada(.08, 7.02, .06, .01, mat('fog', '#5B3517', .9), (x, .3, 1.17)) for x in (-3.2, -1.6, 0, 1.6, 3.2)]
    for x in (-4.0, 4.0): lada(1.0, 1.0, 11.2, .1, T, (x, 0, 1.1))
    fz = 6.6; K = mat('kropp#FFFFFF', '#FFFFFF', .42, .45, coat=.2); o = svarv(mjuk([(0, .02), (1.75, .02), (1.9, .12), (1.85, .5), (1.6, 1.8), (1.35, 3.2), (1.12, 4.2), (.75, 4.9), (0, 5.0)], 8), K); o.location = (0, 1.5, 1.2); o.rotation_euler = (rad(17), 0, 0)
    flytta(nya(huvud, 'ledsen', True, None, 'bagare'), 0, -1.75, fz + .1, rx=rad(-30)); [ror([(q * .9, 1.0, 5.2), (q * 2.3, .5, 6.0), (q * 2.75, -.4, fz)], .42, K, fin=8) for q in (-1, 1)]
    def ram():
        for z0, z1 in ((0, 1.35), (1.42, 3.1)): lada(9.4, .8, z1 - z0, .1, T, (0, -.55, z0))
    [setattr(o, 'location', (o.location.x, o.location.y, o.location.z + fz - 1.9)) for o in nya(ram)]
    for q in (-1, 1): kula(q * 2.85, -1.2, fz, .6, HUD(), (1, 1.1, 1), seg=32); kula(q * 2.4, -1.35, fz + .3, .22, HUD(), (1, 1, 1.4), seg=20)
    torus(0, -.96, fz, 1.05, .14, mat('hal', '#3A1D0C', .9), rad(90)); [torus(q * 2.85, -.96, fz, .64, .12, mat('hal', '#3A1D0C', .9), rad(90)) for q in (-1, 1)]
    J = mat('jarn', '#2B2A2E', .45, .5, metal=.6); [lada(.7, .2, 2.4, .05, J, (x, -1.0, fz - 1.5)) for x in (-4.2, 4.2)]
def ugn():
    """brick oven with a fire in it"""
    R = random.Random(9); T = [mat('t%d' % i, f, .8, .25) for i, f in enumerate(('#C2583A', '#B14A2E', '#D06A48', '#A5432B'))]; F = mat('fog', '#E8D3B4', .9, .2)
    o = kula(0, 0, 3.4, 1, F, seg=96)
    for v in o.data.vertices: v.co.x *= 6.0; v.co.y *= 5.0; v.co.z = max(-3.4, v.co.z * 5.6)
    lada(12.6, 10.2, 2.2, .12, F, (0, 0, 0))
    for z in range(3):
        for x in range(8): lada(1.42, .3, .62, .07, T[R.randrange(4)], (-5.6 + x * 1.6 + (.4 if z % 2 else 0) - .1, -5.1, .05 + z * .73));
        for y in range(6): lada(.3, 1.42, .62, .07, T[R.randrange(4)], (6.3, -4.2 + y * 1.6, .05 + z * .73)); lada(.3, 1.42, .62, .07, T[R.randrange(4)], (-6.3, -4.2 + y * 1.6, .05 + z * .73))
    for lv in range(9):   # rings of bricks on the dome
        f0 = lv * rad(9.6) + rad(4); r = math.cos(f0); n = max(5, int(23 * r))
        for i in range(n):
            b = 2 * math.pi * (i + (.5 if lv % 2 else 0)) / n; x, y, z = 6.0 * r * math.cos(b), 5.0 * r * math.sin(b), 3.4 + 5.6 * math.sin(f0)
            if y < -1 and abs(x) < 2.9 and z < 6.1: continue
            N = V3((x / 36, y / 25, (z - 3.4) / 31.4)).normalized(); o = lada(1.36, .74, .36, .08, T[R.randrange(4)], (0, 0, -.18)); q = N.to_track_quat('Z', 'Y').to_matrix(); X = V3((-math.sin(b) * 6, math.cos(b) * 5, 0)).normalized(); Y = N.cross(X); from mathutils import Matrix; M = Matrix((X, Y, N)).transposed(); o.rotation_euler = M.to_euler(); o.location = (x, y, z)
    S = mat('mork', '#1A0C07', .9, .1); o = lada(4.6, 1.2, 3.4, .1, S, (0, -4.75, 2.2)); o2 = kula(0, -4.75, 5.4, 1, S, (2.3, .62, 1.4), seg=48)
    for i in range(9): a = math.pi * (i + .5) / 9; o = lada(1.0, .9, .78, .08, T[R.randrange(4)], (0, 0, -.39)); o.rotation_euler = (0, -a + math.pi / 2, 0); o.location = (2.72 * math.cos(a), -5.3, 5.25 + 1.8 * math.sin(a))
    for s in (-1, 1): [lada(.8, .9, .74, .08, T[R.randrange(4)], (s * 2.72, -5.3, 2.25 + i * .82)) for i in range(4)]
    G = mat('glod', '#FF8A1E', .5); q = G.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = (1, .2, .02, 1); q.inputs['Emission Strength'].default_value = 1.5; [kula(x, -5.3, 2.5 + h, .62 + .1 * (i % 3), G, (1, .4, 1 + h), seg=24) for i, (x, h) in enumerate(((-1.4, .1), (-.6, .5), (.3, .25), (1.2, .4), (1.7, 0), (-.1, .9)))]
    lada(6.4, 1.1, .5, .1, mat('hyllа', '#8C8378', .7), (0, -5.75, 1.75)); svarv([(.9, 8.3), (1.05, 8.4), (1.05, 11.4), (1.25, 11.5), (1.25, 12.0), (.8, 12.0)], T[1]).location = (0, 1.6, 0)
def tegel(rz=20, rx=0, ry=0):
    g = nya(lambda: lada(2.6, 1.3, 1.0, .12, mat('t', '#BE5437', .8, .25), (0, 0, -.5))); flytta(g, 0, 0, .9, rad(rx), rad(ry), rad(rz))
def hog():
    """what is left of the oven"""
    R = random.Random(21); T = [mat('t%d' % i, f, .8, .25) for i, f in enumerate(('#C2583A', '#B14A2E', '#D06A48', '#A5432B', '#6E2B1B'))]; o = kula(0, 0, 0, 1, mat('damm', '#C9A98A', .95, .1), seg=64)
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); f = 1 + .1 * math.sin(a * 5) + .07 * math.sin(a * 9 + 1); v.co.x *= 7.4 * f; v.co.y *= 5.6 * f; v.co.z = max(0, v.co.z * 1.5)
    for i in range(190):
        a, r = R.uniform(0, 6.28), math.sqrt(R.random()); x, y = 7.4 * r * math.cos(a), 5.6 * r * math.sin(a); z = 3.6 * max(0, 1 - r) ** .8 + R.uniform(-.1, .5)
        o = lada(2.3 * R.choice((1, 1, .55)), 1.15, .9, .1, T[R.randrange(5)], (0, 0, -.45)); o.rotation_euler = (R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 3.14)); o.location = (x, y, z)
def slagga(v=0):
    """sledgehammer, handle to the right, turned v degrees"""
    def f(): ror([(0, 0, 0), (13, 0, 0)], .5, TRA('skaft', '#B07A41'), fin=10); o = lada(2.6, 2.6, 5.4, .3, mat('jarn', '#3A3A40', .4, .5, metal=.7), (0, 0, -2.7))
    g = nya(f); flytta(g, 0, 0, 3.2, 0, rad(-v), 0)
def mossa():
    """the baker's cap, lying a little on its side"""
    def f():
        V = mat('mossa', '#FFFFFF', .7, .3); svarv(mjuk([(1.24, 0), (1.32, .04), (1.32, .7), (1.26, .75)], 6), V); o = kula(0, 0, 1.2, 1.75, V, (1, 1, .55), seg=64)
        for v in o.data.vertices: t = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y) / 1.75; q = 1 + .06 * r * math.cos(t * 7); v.co.x *= q; v.co.y *= q
    flytta(nya(f), 0, -.5, .95, rad(-52), rad(9), 0)
# ---- the White Book
def bok(v=0):
    """v = how far the cover has turned: 0 shut, 180 lying open to the left. The spine is at x = 0."""
    L = mat('skinn', '#DFD0B0', .55, .4, coat=.1); S = mat('sidor', '#DCC798', .9, .2); M = mat('massing', '#D8A040', .28, .5, metal=1); w, h = 15, 20; a = rad(-v)
    lada(w, h, .55, .15, L, (w / 2, 0, 0)); tj = 2.6; lada(w - .9, h - 1.0, tj, .12, S, (w / 2 - .1, 0, .55)); [lada(w - .86, h - .96, .03, .005, mat('kant', '#C9AE76', .9), (w / 2 - .1, 0, .75 + i * .26)) for i in range(9)]
    if v < 95: o = svarv([(0, -h / 2), (1.85, -h / 2), (1.85, h / 2), (0, h / 2)], L); o.rotation_euler = (rad(90), 0, 0); o.scale = (.4, 1, 1); o.location = (.1, 0, 1.85)
    else: lada(3.4, h, .5, .15, L, (-.1, 0, 0))
    if True:
        def f():
            lada(w, h, .55, .15, L, (w / 2, 0, 0)); [svarv(mjuk([(0, .5), (1.0, .5), (1.05, .62), (.6, .85), (0, .95)], 5), M).__setattr__('location', (x, y, 0)) for x in (2.0, w - 1.6) for y in (-h / 2 + 1.6, h / 2 - 1.6)]
            for y in (-h / 2 + .06, h / 2 - .06): lada(w - 4.6, .18, .12, .04, M, (w / 2 + .2, y * .9, .52))
            lada(w - .9, h - 1.0, .06, .01, S, (w / 2 - .1, 0, -.05)); c = bpy.data.curves.new('t', 'FONT'); c.body = 'Liber\nAlbus'; c.font = bpy.data.fonts.load('/home/claude/reel/cafe/font/Fraktur.ttf'); c.size = 4.5; c.extrude = .04; c.align_x = 'CENTER'; c.space_line = .86; o = lagg(bpy.data.objects.new('t', c), mat('guldt', '#A8691A', .35, .5, metal=.6)); o.location = (w / 2 + .1, 1.0, .58)
        g = nya(f); u = max(0, (v - 90) / 90); flytta(g, -1.5 * u, 0, 3.15 - 2.6 * u ** .8, 0, a, 0)
# ---- market woman, today's shops and customers
def gumma():
    gubbe('#B5382C', mossa='dok', mun='glad', forklade='#F6EFE0', lut=30); K = mat('kropp#B5382C', '#B5382C', .42, .45, coat=.2)
    for s in (-1, 1): ror([(s * 1.05, -.2, 3.7), (s * 1.95, -1.1, 2.9), (s * 1.35, -2.3, 2.6)], .42, K, fin=8); kula(s * 1.3, -2.45, 2.55, .46, HUD(), seg=24)
    F = mat('korg', '#B98242', .7, .3)
    for i in range(5): torus(0, -3.0, .95 + i * .36, 1.75 + .1 * i, .2, F, 0, .8)
    svarv([(0, .8), (1.75, .8), (2.1, 2.3)], F).location = (0, -3.0, 0)
    for x, y, r in ((-.85, -3.0, .98), (.9, -3.1, .95), (0, -2.4, .95)): g = nya(lambda: limpa(r)); flytta(g, x, y, 2.15)
def butik(farg='#F2A93B'):
    """small modern bakery with an awning"""
    V = mat('vagg', '#FFF8EC', .7, .3); G = mat('glas', '#8FC9D6', .12, .5, coat=.6); D = mat('mork', '#2A1710', .5); F = mat('farg' + farg, farg, .5, .4); f = -2.6
    lada(17, 5, 14.5, .3, V, (0, 0, 0)); lada(17.8, 5.8, .9, .25, F, (0, 0, 14.5)); lada(17.1, 5.1, .8, .1, F, (0, 0, 0)); lada(9.4, .25, 6.6, .1, G, (-2.9, f, 1.9)); lada(10.0, .7, .5, .1, F, (-2.9, f - .1, 1.45)); lada(3.6, .3, 8.0, .1, F, (5.2, f, 0)); lada(2.4, .2, 4.4, .1, G, (5.2, f - .15, 3.0)); kula(4.0, f - .3, 3.4, .22, D, seg=20)
    for i in range(10):
        m = mat('m' + ('#FFFFFF', farg)[i % 2], ('#FFFFFF', farg)[i % 2], .6, .3); o = lada(1.72, 2.6, .22, .06, m, (0, 0, 0)); o.rotation_euler = (rad(40), 0, 0); o.location = (-7.74 + i * 1.72, f - 1.0, 8.9)
        k = svarv([(0, 0), (.86, 0), (.86, .2), (0, .2)], m); k.rotation_euler = (rad(90), 0, 0); k.location = (-7.74 + i * 1.72, f - 1.95, 8.05)
    lada(8.6, .1, .3, .05, TRA('hylla'), (-2.9, f - .35, 2.6))
    for i in range(4): flytta(nya(lambda: limpa(.95)), -6.1 + i * 2.15, f - .5, 3.2, rx=rad(50))
    kula(0, f, 12.2, 2.1, mat('skylt', '#FFFFFF', .5), (1, .14, 1)); flytta(nya(lambda: limpa(1.75)), 0, f - .2, 12.2, rx=rad(84))
def kund(): gubbe('#EFE7D8', mun=None, ogon=False)
def kundl():
    gubbe('#C2E34A', mun='glad'); K = mat('kropp#C2E34A', '#C2E34A', .42, .45, coat=.2); ror([(1.05, -.2, 3.7), (2.1, -.9, 3.6), (2.2, -1.7, 4.4)], .42, K, fin=8); kula(2.2, -1.85, 4.6, .48, HUD(), seg=24); o = lada(1.5, .22, 2.7, .1, mat('tele', '#17120F', .3), (2.2, -2.2, 4.4)); lada(1.26, .1, 2.4, .05, mat('skarm', '#17443A', .3), (2.2, -2.32, 4.55)); [svarv([(0, 0), (.17, 0), (.17, .06), (0, .06)], mat('prick', '#C6E74C', .4)).__setattr__('rotation_euler', (rad(90), 0, 0)) for _ in ()]
    for i in range(6): p = svarv([(0, 0), (.18, 0), (.18, .08), (0, .08)], mat('prick', '#C6E74C', .4)); p.rotation_euler = (rad(90), 0, 0); p.location = (1.85 + (i % 3) * .35, -2.38, 5.9 - (i // 3) * .45)
S_ = lambda t, f, s, h=9, d=2.6, m=1.0: (lambda: siffra(t, f, s, h, d, mellan=m))
LISTA = [   # name, builder, width, height, centre x y z (cm), sharpness
 *[('hast%d' % i, (lambda v: lambda: hast(v))(v), 28, 22, 5, -1.5, 4.6, .6) for i, v in enumerate((0, 5, -5))], *[('slade%d' % i, (lambda v: lambda: slade(0, v))(v), 22, 20, 3, -.5, 4.4, .65) for i, v in enumerate((0, 7, -7))],
 *[('hus%d' % i, (lambda q, k: lambda: hus(**q, **k))(HUS[i], dict(skylt=1) if i == 2 else {}), 34, 32, 8, -3, 6, .55) for i in range(4)],
 ('folk0', lambda: gubbe('#2F6B4F', luva='#2F6B4F'), 14, 14, 2.5, -.8, 3.4, .6), ('folk1', lambda: gubbe('#C7352A', mossa='hatt', lut=44), 14, 14, 2.5, -.8, 3.4, .6), ('folk2', lambda: gubbe('#E3A92B', mossa='dok'), 14, 14, 2.5, -.8, 3.4, .6), ('folk3', lambda: gubbe('#8A4C9A', luva='#E3A92B', mun='glad'), 14, 14, 2.5, -.8, 3.4, .6), ('folk4', lambda: gubbe('#2C6FA8', luva='#7A3B1E', mun='glad'), 14, 14, 2.5, -.8, 3.4, .6),
 ('rygg0', lambda: gubbe('#7A3B1E', luva='#C7352A', mun=None, ogon=False, lut=0), 14, 14, 2.5, -.8, 3.4, .6), ('rygg1', lambda: gubbe('#2F6B4F', luva='#E3A92B', mun=None, ogon=False, lut=0), 14, 14, 2.5, -.8, 3.4, .6), ('rygg2', lambda: gubbe('#E3A92B', luva='#2C6FA8', mun=None, ogon=False, lut=0), 14, 14, 2.5, -.8, 3.4, .6),
 *[('vag%d' % i, (lambda v: lambda: vag(v))(v), 40, 30, 6, -1.5, 7, .62) for i, v in enumerate((-4, -1, 2, 5, 8, 11, 14, 17))],
 ('skampale', skampale, 30, 26, 6, -2, 5.4, .7), ('kal', kal, 7, 6, .8, -.2, 1, .7), ('ugn', ugn, 32, 28, 5, -2.5, 5, .7), ('hog', hog, 26, 20, 2, -1, 1.6, .7), *[('tegel%d' % i, (lambda q: lambda: tegel(*q))(q), 6, 6, .5, 0, .8, .7) for i, q in enumerate(((20,), (-35, 40, 20), (70, -30, 50)))],
 *[('slagga%d' % i, (lambda v: lambda: slagga(v))(v), 40, 40, 6, 0, 3, .6) for i, v in enumerate((-78, -45, -12, 14))], ('mossa', mossa, 8, 7, .8, -.2, 1.0, .8),
 *[('bok%d' % i, (lambda v: lambda: bok(v))(v), 42, 36, 1, -1, 3, .8 if i in (0, 7) else .5) for i, v in enumerate((0, 20, 45, 72, 100, 128, 155, 180))],
 ('brod', brod, 9, 8, .6, -.2, .9, 1), ('bulle', bulle, 9, 8, .6, -.2, .9, 1.4), ('gumma', gumma, 15, 15, 2.5, -1.2, 3.2, .8),
 ('butik0', lambda: butik('#F2A93B'), 36, 32, 6, -3, 6, .6), ('butik1', lambda: butik('#E8604C'), 36, 32, 6, -3, 6, .6), ('kund', kund, 12, 12, 2, -.6, 3, .9), ('kundl', kundl, 13, 13, 2.4, -.7, 3.2, .9), ('kundg', lambda: gubbe('#C2E34A', mun=None, ogon=False), 12, 12, 2, -.6, 3, .9),
 ('t12', lambda: siffra('12', '#FFF8EA', '#8A3B1E', 12, 3.4, mellan=1.0), 28, 24, 4, -1, 4.5, .7), ('t13', lambda: siffra('13', '#D3F05E', '#7C9E22', 12, 3.4, mellan=1.0), 28, 24, 4, -1, 4.5, .7), ('t19', lambda: siffra('19 000', '#FFF8EA', '#C2482B', 9, 2.8, mellan=1.0), 48, 18, 3.5, -1, 3.4, .7), ('ord', lambda: siffra('BULLE', '#D3F05E', '#7C9E22', 8, 2.6, mellan=1.0), 42, 16, 3.5, -1, 3, .8)]
if __name__ == '__main__':
    import os; S0 = B.S; vill = sys.argv[1:]
    for n, f, b, h, cx, cy, cz, sk in LISTA:
        if vill and n not in vill and n.rstrip('0123456789') not in vill: continue
        B.S = S0 * sk; sys.argv = ['x', n]; kor({n: (f, b, h, cx, cy, cz)}, os.environ.get('UT', '/home/claude/reel/bageri3d/sp/'))
    json = __import__('json'); json.dump({n: [b, h, cx, cy, cz] for n, f, b, h, cx, cy, cz, sk in LISTA}, open('/home/claude/reel/bageri3d/dim.json', 'w'))
