# figurer.py: painted wooden people and flowers for the table films (Blender)
import sys, random; sys.path.insert(0, '/home/claude/reel/bord')
from saker import *
import sprites as B
V3 = B.Vector
TRA = lambda n='tra', f='#C08A4E', r=.5: mat(n, f, r, .4, coat=.12)
HUD = lambda: mat('hud', '#F0BE93', .5, .4, coat=.15)
def flytta(foremal, dx=0, dy=0, dz=0, rx=0, ry=0, rz=0, k=1):
    """moves everything made since the last call as one body: turn first, then move"""
    M = B.bpy.data.objects.new('grupp', None); bpy.context.scene.collection.objects.link(M)
    for o in foremal: o.parent = M
    M.rotation_mode = 'XYZ'; M.rotation_euler = (rx, ry, rz); M.location = (dx, dy, dz); M.scale = (k, k, k); return M
def nya(f, *a, **k):
    fore = set(bpy.context.scene.objects); f(*a, **k); return [o for o in bpy.context.scene.objects if o not in fore and o.parent is None]
def klyfta(o, *m):
    for x in m: o.data.materials.append(x)
def bm_bort(o, idx):
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); s = set(idx); bmesh.ops.delete(b, geom=[v for v in b.verts if v.index in s], context='VERTS'); b.to_mesh(o.data); b.free()
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .09
def alla_nya(f, *a, **k):   # everything a builder makes, groups included, as one list of roots
    fore = set(bpy.context.scene.objects); f(*a, **k); bpy.context.view_layer.update(); return [o for o in bpy.context.scene.objects if o not in fore and o.parent is None]
def huvud(mun='o', ogon=True, luva=None, mossa=None, har=None, bryn=None, mustasch=None, blund=False, glas=False):
    """a head round the origin, face towards -y. bryn: 1 worried, 0 calm, -1 angry"""
    R = 1.42; kula(0, 0, 0, R, HUD(), seg=64); S = mat('ogon', '#1C120C', .3, .5); W = mat('glans', '#FFFFFF', .3)
    fr = lambda x, z, d=.01: (x, -math.sqrt(max(0, (R + d) ** 2 - x * x - z * z)), z); b = lambda x, z, u, w: [fr(x + w * math.cos(q), z + u * math.sin(q), .03) for q in [math.pi * i / 8 for i in range(9)]]
    if ogon:
        for x in (-.5, .5):
            if blund: ror(b(x, .16, -.14, .2), .055, S, fin=4, steg=6)
            else: kula(*fr(x, .1), .19, S, (1, .5, 1.25), seg=24); p = fr(x + .06, .2, .1); kula(*p, .055, W, seg=12)
        k = bryn if bryn is not None else 0 if mun in ('glad', None) else 1; fb = {None: '#5A331B'}.get(har, har) or '#5A331B'
        zi, zm, zy = (.72, .62, .4) if k > 0 else (.4, .56, .74) if k < 0 else (.6, .74, .6)
        for q in (-1, 1): ror([fr(q * .24, zi, .05), fr(q * .5, zm, .05), fr(q * .76, zy, .05)], .07 if k < 0 else .055, mat('bryn' + fb, fb if k >= 0 else '#6E6660', .7), fin=4, steg=6)
        for q in (-1, 1): kula(*fr(q * .86, -.3, -.05), .22, mat('kind', '#EE8F6E', .7, .2), (1, .3, .8), seg=20)
    if mun == 'o': kula(*fr(0, -.52), .2, mat('mun', '#7A2A1C', .4), (1, .5, 1.15), seg=24)
    elif mun == 'glad': ror(b(0, -.34, -.26, .4), .06, S, fin=4, steg=6)
    elif mun == 'ledsen': ror(b(0, -.66, .22, .38), .065, S, fin=4, steg=6)
    elif mun == 'arg': o = kula(*fr(0, -.62, -.02), .3, mat('mun', '#7A2A1C', .4), (1.15, .5, .8), seg=24); ror([fr(-.26, -.5, .08), fr(0, -.47, .08), fr(.26, -.5, .08)], .06, W, fin=4, steg=6)
    if mustasch: [kula(*fr(q * .3, -.32, .08), .3, mat('must', mustasch, .7), (1.15, .5, .5), (0, .35 * q, 0), seg=24) for q in (-1, 1)]
    if glas: G = mat('bage', '#C99A45', .3, .5, metal=1); [torus(q * .5, fr(.5, .1, .12)[1], .1, .32, .045, G, rad(90)) for q in (-1, 1)]; ror([(-.18, -1.55, .12), (0, -1.6, .16), (.18, -1.55, .12)], .04, G, fin=4)
    if luva: o = kula(0, .12, .07, 1.62, mat('luva' + luva, luva, .6, .35), seg=64); (bm_bort(o, [v.index for v in o.data.vertices if v.co.y < -.55 and math.hypot(v.co.x, v.co.z - .02) < 1.32]) if ogon else None)
    if har:   # hair with a parting and a bun
        H = mat('har' + har, har, .65, .3); o = kula(0, .1, .1, 1.58, H, seg=64); bm_bort(o, [v.index for v in o.data.vertices if v.co.y < -.3 and v.co.z < .78 - .32 * abs(v.co.x) and abs(v.co.x) < 1.28] + [v.index for v in o.data.vertices if v.co.z < -.42 + .5 * max(0, v.co.y)])
        kula(0, .35, 1.72, .72, H, (1, 1, .82), seg=40); torus(0, .3, 1.42, .5, .1, H)
    if mossa == 'bagare':
        V = mat('mossa', '#FFFFFF', .7, .3); svarv(mjuk([(1.24, .82), (1.32, .86), (1.32, 1.5), (1.26, 1.55)], 6), V); o = kula(0, 0, 2.05, 1.75, V, (1, 1, .55), seg=64)
        for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y) / 1.75; f = 1 + .06 * r * math.cos(a * 7); v.co.x *= f; v.co.y *= f
    if mossa == 'hatt': H = mat('hatt', '#7A3B1E', .8, .2); svarv(mjuk([(1.95, .86), (1.98, .92), (1.25, 1.02), (1.1, 1.7), (.85, 2.2), (0, 2.3)], 6), H); svarv([(1.27, 1.0), (1.22, 1.3)], mat('band', '#E3A92B', .6))
    if mossa == 'dok': o = kula(0, .1, .14, 1.6, mat('dok', '#F6EFE0', .7, .3), seg=64); bm_bort(o, [v.index for v in o.data.vertices if v.co.y < -.35 and v.co.z < .72 and abs(v.co.x) < 1.15])
    if mossa == 'halm':   # a straw boater with a red band
        H = mat('halm', '#F0D492', .75, .3); svarv([(0, .84), (2.05, .84), (2.12, .9), (2.05, .97), (1.3, .97), (1.3, 1.62), (1.24, 1.7), (0, 1.7)], H); svarv([(1.325, .97), (1.325, 1.32)], mat('band', '#C7352A', .5))
    if mossa == 'polis':
        N = mat('kepa', '#1B2A52', .5, .4, coat=.1); svarv(mjuk([(1.3, .72), (1.34, .78), (1.34, 1.12), (1.75, 1.5), (1.72, 1.72), (1.2, 1.86), (0, 1.9)], 6), N); svarv([(1.36, .8), (1.36, 1.02)], mat('band', '#0F1830', .4)); o = kula(0, -1.05, .82, 1, mat('skarm', '#0B0F1C', .2, .5, coat=.6), (1.0, .72, .1), (rad(14), 0, 0), seg=40); G = mat('guld', '#E6B23C', .3, .5, metal=1); kula(0, -1.5, 1.32, .26, G, (1, .4, 1.15), seg=24)
    if isinstance(mossa, tuple) and mossa[0] == 'klocka':   # a 1920s cloche hat
        H = mat('kl' + mossa[1], mossa[1], .75, .3); svarv(mjuk([(1.72, .5), (1.74, .58), (1.6, .82), (1.52, 1.15), (1.4, 1.55), (1.05, 1.98), (.5, 2.2), (0, 2.25)], 8), H); svarv([(1.6, .86), (1.55, 1.16)], mat('kb' + mossa[2], mossa[2], .5)); flytta(nya(lambda: blomma('ros', .55, mossa[2])), 1.3, -.85, 1.02, rad(70), 0, rad(40))
def gubbe(farg, luva=None, mossa=None, mun='o', ogon=True, forklade=None, lut=30, **k):
    """peg person facing the viewer, about 7.4 cm tall; lut turns the face up towards the camera"""
    K = mat('kropp' + farg, farg, .42, .45, coat=.2)
    svarv(mjuk([(0, .02), (1.75, .02), (1.9, .12), (1.85, .5), (1.6, 1.8), (1.35, 3.2), (1.12, 4.0), (.75, 4.45), (0, 4.6)], 8), K)
    if forklade: o = svarv(mjuk([(1.93, .3), (1.7, 1.8), (1.45, 3.2), (1.2, 4.0)], 8), mat('forkl', forklade, .7, .3)); bm_bort(o, [v.index for v in o.data.vertices if v.co.y > -.35 * abs(v.co.x) - .5])
    if luva: svarv(mjuk([(2.0, 3.35), (1.75, 3.9), (1.25, 4.6)], 8), mat('luva' + luva, luva, .6, .35))
    g = nya(huvud, mun, ogon, luva, mossa, **k); flytta(g, 0, 0, 5.65, rx=rad(-lut))
def arm(farg, *p, hand=True):
    ror(p, .42, mat('kropp' + farg, farg, .42, .45, coat=.2), fin=8); (kula(*p[-1], .48, HUD(), seg=24) if hand else None)
def skrift(t, h, farg, x=0, y=0, z=0, rx=90, font='/home/claude/reel/cafe/font/tal.ttf', rad_=1.0, djup=.02):
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.font = bpy.data.fonts.load(font); c.size = h / .7; c.extrude = djup; c.align_x = 'CENTER'; c.space_line = rad_; o = lagg(bpy.data.objects.new('t', c), mat('skrift' + farg, farg, .6)); o.rotation_euler = (rad(rx), 0, 0); o.location = (x, y, z); return o
# ---- flowers: petals are small curved sheets set in rings
def blomma(typ, r=1.0, farg='#FFFFFF', farg2=None):
    V, F, Mi = [], [], []; R = random.Random(hash((typ, farg)) % 999 if False else len(farg) + ord(typ[0]))
    def blad(l, w, tilt, rot, cup, form, mi=0, r0=.04, tand=0, amp=0, vag=0, z0=0, nu=9, nv=13):
        n0 = len(V); ct, st, cr, sr = math.cos(tilt), math.sin(tilt), math.cos(rot), math.sin(rot)
        for i in range(nu):
            u = i / (nu - 1)
            for j in range(nv):
                v = 2 * j / (nv - 1) - 1
                if form == 'sol': bw = w * (.2 + .8 * u ** .75); x = l * u * (1 - .1 * v * v) + amp * (abs(((v * tand / 2) % 1) - .5) * 2 - .5) * u ** 5
                elif form == 'rund': bw = w * max(.12, math.sin(math.pi * (.1 + .78 * u))) ** .62; x = l * u * (1 - .2 * v * v * u)
                else: bw = w * max(.1, math.sin(math.pi * (.08 + .86 * u))) ** .75; x = l * u
                y = bw * v; z = cup * l * u * u + vag * l * u * math.sin(v * 5 + rot * 3) + .1 * w * v * v * (1 if form != 'sol' else 0); x += r0
                V.append(((x * ct - z * st) * cr - y * sr, (x * ct - z * st) * sr + y * cr, x * st + z * ct + z0))
        for i in range(nu - 1):
            for j in range(nv - 1): F.append((n0 + i * nv + j, n0 + i * nv + j + 1, n0 + (i + 1) * nv + j + 1, n0 + (i + 1) * nv + j)); Mi.append(mi)
    ring = lambda n, t, l, w, c, form, mi=0, off=0, **k: [blad(l * r * R.uniform(.94, 1.05), w * r, rad(t + R.uniform(-4, 4)), 2 * math.pi * (i + off) / n + R.uniform(-.08, .08), c, form, mi, **k) for i in range(n)]
    f2 = farg2 or farg
    if typ == 'nejlika': [ring(n, t, l, w, .12, 'sol', 1 if q > 2 else 0, q * .5, tand=9, amp=.085 * r, vag=.07, z0=.05 * q * r, nv=19) for q, (n, t, l, w) in enumerate(((10, 2, 1.0, .5), (10, 17, .97, .49), (10, 32, .9, .45), (9, 47, .8, .41), (8, 62, .68, .36), (6, 78, .54, .3)))]
    if typ == 'ros': [ring(n, t, l, w, c, 'rund', 1 if q > 2 else 0, q * .5, r0=.02) for q, (n, t, l, w, c) in enumerate(((5, 12, 1.0, .66, .12), (5, 32, .92, .6, .25), (5, 50, .82, .52, .3), (5, 65, .68, .42, .3), (4, 77, .54, .32, .25), (3, 86, .42, .22, .2)))]
    if typ == 'tulpan': ring(3, 76, 1.75, .74, .2, 'rund', 0, 0, r0=.42 * r); ring(3, 80, 1.7, .7, .2, 'rund', 1, .5, r0=.3 * r)
    if typ == 'prast': ring(15, 8, 1.0, .15, -.06, 'smal', 0, 0, r0=.16 * r)
    if typ == 'gerbera': ring(17, 6, 1.0, .15, .05, 'smal', 0, 0, r0=.16 * r); ring(15, 20, .74, .13, .1, 'smal', 1, .5, r0=.14 * r)
    me = bpy.data.meshes.new('blomma'); me.from_pydata(V, [], F); me.update(); o = bpy.data.objects.new('blomma', me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat('bl' + farg, farg, .62, .3, sss=.08)); me.materials.append(mat('b2' + f2, f2, .62, .3, sss=.08))
    for p, m in zip(me.polygons, Mi): p.material_index = m; p.use_smooth = True
    s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .022 * r
    for m, f in zip(me.materials, (farg, f2)):   # petals let light through: a little of their own colour in the shade
        q = m.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = q.inputs['Base Color'].default_value; q.inputs['Emission Strength'].default_value = .2 if f.upper() in ('#FFFFFF', '#F4EFE6', '#F6F1E8') else .12
    if typ in ('prast', 'gerbera'): c = kula(0, 0, .06 * r, .34 * r, mat('mitt' + typ, '#F2B632' if typ == 'prast' else '#5B2A12', .8, .2), (1, 1, .5), seg=32); [kula(.24 * r * math.cos(a), .24 * r * math.sin(a), .16 * r, .05 * r, mat('kom', '#F9D36A', .8), seg=8) for a in [i * .52 for i in range(12)]]
    if typ in ('nejlika', 'ros'): kula(0, 0, -.16 * r, .3 * r, mat('foder', '#5E8F4B', .5), (1, 1, 1.4), seg=24)
def bukett(blommor, papper='#E9CFA4', band='#C7352A', gront='#4F8A4A', n=(1, 6, 8), r=1.42, seed=1):
    """a bouquet standing in its paper: blommor = [(kind, colour, colour2)]"""
    R = random.Random(seed); C = V3((0, 0, 6.0)); o = svarv([(.3, 0), (.55, .05), (1.0, 1.6), (1.45, 3.0), (2.35, 4.9), (3.7, 6.9)], mat('pap' + papper, papper, .8, .2), seg=96)
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); u = max(0, (v.co.z - 2.6) / 4.3); v.co.z += u * (.5 * math.sin(a * 3 + 1) + .2 * math.sin(a * 7)); f = 1 + .06 * u * math.sin(a * 9); v.co.x *= f; v.co.y *= f
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .07; torus(0, 0, 2.75, 1.42, .2, mat('band' + band, band, .4, .4)); [kula(q * .75, -1.5, 2.85, .62, mat('band' + band, band, .4, .4), (1, .45, .62), (0, q * .45, 0), seg=24) for q in (-1, 1)]; kula(0, -1.62, 2.8, .26, mat('band' + band, band, .4, .4), seg=20)
    i = 0; TU = any(b[0] == 'tulpan' for b in blommor); n = (3, 8, 10) if TU else n; kula(0, 0, 6.2, 2.75, mat('gront2' + gront, '#3B6B38', .7, .3), seg=32)
    for q, k in enumerate(n):
        for j in range(k):
            th, a = rad(((13, 41, 67) if TU else (0, 38, 66))[q]) + R.uniform(-.05, .05), 2 * math.pi * (j + .5 * q) / k + R.uniform(-.1, .1); d = V3((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th))); p = C + d * (2.75 + .25 * (q == 0)); typ, f1, f2 = blommor[i % len(blommor)]; i += 1
            g = flytta(nya(lambda: blomma(typ, r * ((.9 if not TU else .78) if typ != 'tulpan' else .74) * R.uniform(.92, 1.06), f1, f2)), *p); g.rotation_mode = 'QUATERNION'; g.rotation_quaternion = d.to_track_quat('Z', 'Y')
    G = mat('gront' + gront, gront, .5, .4)
    for j in range(16): a = j * .393 + .2; th = rad(R.uniform(58, 84)); d = V3((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th))); p = C + d * R.uniform(3.0, 3.5); o = kula(0, 0, 0, 1, G, (.95, .42, .06), seg=24); o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('X', 'Z')
def hink(typ, f1, f2, farg='#B9C4C8', n=12, r=1.15, hojd=9):
    """a bucket full of one kind of flower"""
    n = 19 if typ == 'tulpan' else n; R = random.Random(len(typ) + n); Z = mat('zink' + farg, farg, .35, .5, coat=.2); svarv(mjuk([(0, .05), (2.0, .05), (2.1, .15), (2.75, 4.6), (2.95, 4.7), (2.95, 4.95), (2.7, 4.95), (2.6, 4.6)], 6), Z); [svarv([(2.1 + .125 * z, z), (2.18 + .125 * z, z + .1), (2.1 + .125 * z, z + .2)], Z) for z in (1.4, 3.4)]
    G = mat('stjalk', '#5E8F4B', .5)
    for i in range(n):
        q = math.sqrt((i + .5) / n); a = i * 2.4; x, y = 2.9 * q * math.cos(a), 2.9 * q * math.sin(a); z = hojd - 1.9 * q * q + R.uniform(-.3, .3); ror([(x * .45, y * .45, 4.2), (x * .8, y * .8, z - 1.6), (x, y, z - .2)], .11, G, fin=4)
        d = V3((x * .16, y * .16, 1)).normalized(); g = flytta(nya(lambda: blomma(typ, r * (1 if typ != 'tulpan' else .8), f1, f2)), x, y, z); g.rotation_mode = 'QUATERNION'; g.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for i in range(10): a = i * .628; o = kula(2.5 * math.cos(a), 2.5 * math.sin(a), 5.6 + .5 * (i % 2), 1, G, (1.1, .35, .06), (0, rad(-35), a), seg=20)
