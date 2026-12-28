# sprites.py <namn ...>: a doctor, a giant thumb, a lacquered nail that grows, customers, a stair and three salons
import sys, os; sys.path.insert(0, '/home/claude/reel/bord')
from figurer import *
SKINN = lambda n='skinn', f='#EDB58F': mat(n, f, .46, .4, coat=.12, sss=.06)
def yta(rader, m, stang=False, cyk=True):
    """a skin over rows of points"""
    V, F = [], []; n = len(rader[0])
    for r in rader: V += r
    for j in range(len(rader) - 1): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n if cyk else n - 1)]
    me = bpy.data.meshes.new('y'); me.from_pydata(V, [], F); me.update(); o = bpy.data.objects.new('y', me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    o.data.materials.append(m); return o
sg = lambda v, n: math.copysign(abs(v) ** n, v)
class Finger:
    """a finger lying on the table with the nail up: tip at y = tip, cuticle at y = 0. b/h = half width and half height, l/w = the nail"""
    def __init__(s, b=9, h=5.6, bak=-20, tip=13.2, l=14.5, w=12.4, utanfor=0, form='rak', valv=.045, led=-9):
        s.b, s.h, s.bak, s.tip, s.l, s.w, s.form, s.valv, s.led = b, h, bak, tip, l, w, form, valv, led
    def matt(s, y):   # half width, half height and centre height at y
        t = max(0, (y - (s.tip - s.b * .82)) / (s.b * .82)); r = max(.0, 1 - t ** 2.7) ** (1 / 2.2); j = 1 + .055 * math.exp(-((y - s.led) / 4.2) ** 2) - .03 * math.exp(-((y - s.led - 9) / 4) ** 2); b = s.b * j * r; h = s.h * (1 + .04 * math.exp(-((y - s.led) / 4.2) ** 2)) * (.35 + .65 * r if r > 0 else 0); return b, h * (1 if r > 0 else 0), s.h * (.98 - .2 * t * t)
    def topp(s, x, y):
        b, h, c = s.matt(y); q = min(.999, abs(x) / max(b, .01)); return c + h * (1 - q ** 2.35) ** (1 / 2.35)
    def kropp(s, m):
        ys = [s.bak + (s.tip - s.b * .82 - s.bak) * i / 110 for i in range(110)] + [s.tip - s.b * .82 + s.b * .82 * math.sin(math.pi / 2 * i / 40) for i in range(41)]; R = []
        for y in ys:
            b, h, c = s.matt(y); r = []
            for a in [2 * math.pi * i / 192 for i in range(192)]:   # a shallow bed where the nail lies
                x, z = b * sg(math.cos(a), 2 / 2.35), max(.02, c + h * sg(math.sin(a), 2 / 2.35)); w = s.halv(y, s.l) if 0 < y < s.l else 0
                r.append((x, y, z - (1.15 * min(1, max(0, (w - abs(x)) / .7)) * min(1, y / .9) if z > c and w else 0)))
            R.append(r)
        yta(R, m)
        for d in (-1.5, 0, 1.5): L = .62 - .1 * abs(d) / 1.5; ror([(x * s.b * L, s.led + d + .5 * (1 - x * x) * (1 if d >= 0 else -1), s.topp(x * s.b * L, s.led + d) - .02) for x in [-1 + i / 5 for i in range(11)]], .11, mat('veck', '#CF8E68', .7), fin=4, steg=6)
    def halv(s, t, l):   # half width of the nail t cm from the cuticle, for a nail l cm long
        w = s.w / 2; r0, r1 = s.w * .42, s.w * (.17 if s.form == 'rak' else .3)
        if t < r0: w *= max(0, 1 - (1 - t / r0) ** 2.15) ** (1 / 2.15)
        if s.form != 'rak': w *= 1 - .34 * max(0, (t - l * .5) / (l * .5)) ** 1.9
        if t > l - r1: w *= max(0, 1 - ((t - l + r1) / r1) ** 2.6) ** (1 / 2.6)
        return w
    def z(s, x, y): z0 = s.h * 1.98 + .16; return z0 - s.valv * x * x - .0016 * max(0, y) ** 2
    def platta(s, l, y0, m, lyft=0, tj=.22, t0=0, t1=None, nx=25, ny=90):
        t1 = t1 if t1 is not None else l; T = [t0 + (t1 - t0) * (.5 - .5 * math.cos(math.pi * i / ny)) for i in range(ny + 1)]
        o = yta([[(x, y0 + t, s.z(x, y0 + t) + lyft) for x in [s.halv(t, l) * (2 * i / (nx - 1) - 1) for i in range(nx)]] for t in T], m, cyk=False); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = tj; q.offset = -1; b = o.modifiers.new('b', 'BEVEL'); b.width = tj * .4; b.segments = 3; return o
    def vall(s, l, m, r=.62, till=.72):   # the fold of skin round the nail
        r0, w = s.w * .42, s.w / 2; e = 2 / 2.15; H = [(w, t) for t in [till * l + (r0 - till * l) * i / 10 for i in range(10)]] + [(w * abs(math.cos(q)) ** e, r0 * (1 - abs(math.sin(q)) ** e)) for q in [math.pi / 2 * i / 22 for i in range(23)]]
        p = [(x + .3 * x / w, t - .32 * (1 - x / w)) for x, t in H]; p = p + [(-x, t) for x, t in reversed(p[:-1])]; ror([(x, y, s.z(x * .97, max(y, 0)) - .1) for x, y in p], r, m, fin=8, steg=6); [kula(q * p[0][0], p[0][1], s.z(p[0][0] * .97, p[0][1]) - .1, r, m, (1, 1.8, 1), seg=24) for q in (-1, 1)]
def manschett(y0, y1, b, h, c, m, ut=1.0, rander=None, knapp=None, vag=0):
    """a cuff round the finger"""
    R = []
    for y, k in ((y0, -.6), (y0, 0), (y0 + .4, .12), (y1 - .5, .2), (y1, .05), (y1 + .05, -.35), (y1 - .4, -.6), (y1 - 2.4, -.7)): R.append([((b + ut + k) * (1 + vag * math.cos(a * 34)) * sg(math.cos(a), .85), y, max(.02, c + (h + ut + k) * (1 + vag * math.cos(a * 34)) * sg(math.sin(a), .85))) for a in [2 * math.pi * i / 408 for i in range(408)]])
    yta(R, m); n = len(R[0]); me = bpy.data.meshes.new('lock'); me.from_pydata([(x * .995, y0 + .5, z) for x, y, z in R[1]], [], [list(range(n))]); me.update(); o = bpy.data.objects.new('lock', me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
    if rander:
        for i in range(-7, 8): a = rad(90 + i * 12.5); ror([((b + ut + .19) * sg(math.cos(a), .85), y, c + (h + ut + .19) * sg(math.sin(a), .85)) for y in (y0, (y0 + y1) / 2, y1 - .5)], .13, rander, fin=4, steg=4)
    if knapp: a = rad(62); kula((b + ut + .3) * sg(math.cos(a), .85), y1 - 2.6, c + (h + ut + .3) * sg(math.sin(a), .85), .8, knapp, (1, 1, .55), (0, rad(28), 0))
NAG = lambda: mat('nagel', '#F7C6B6', .22, .5, coat=.7, sss=.08)
def tumme():
    """the doctor's own left thumb, in a shirt cuff"""
    f = Finger(); S = SKINN(); f.kropp(S); f.platta(14.5, 0, NAG()); f.vall(14.5, S); T = f.platta(14.5, 0, mat('spets', '#FFF7EC', .3, .5, coat=.6), .03, .2, t0=13.0)
    M = mat('mane', '#FCE9DF', .25, .5, coat=.6); X = [-4.7 + 9.4 * i / 40 for i in range(41)]; lo = lambda x: 5.2 * (1 - (1 - (abs(x) / 6.2) ** 2.15) ** (1 / 2.15)) + .12; hi = lambda x: max(lo(x) + .02, .2 + 3.9 * math.sqrt(max(0, 1 - (x / 5.0) ** 2))); yta([[(x, lo(x) + (hi(x) - lo(x)) * j / 10, f.z(x, lo(x) + (hi(x) - lo(x)) * j / 10) + .05) for x in X] for j in range(11)], M, cyk=False)
    manschett(-27, -17.5, 9.4, 5.8, 5.6, mat('skjorta', '#FFFFFF', .75, .3), 1.0, mat('rand', '#4F7FD6', .75, .3), mat('knapp', '#F2EADB', .3, .5, coat=.5)); manschett(-34, -23.5, 9.4, 5.8, 5.6, mat('kavaj', '#2E3A5E', .8, .25), 2.2)
def finger(glipa=0, farg='#E8245C', dekor=False):
    """a customer's finger: the lacquer moves out with the nail and leaves a gap (glipa, cm) at the cuticle"""
    f = Finger(b=6.6, h=4.7, bak=-21, tip=12.6, l=15.5, w=9.4, form='mandel', valv=.062, led=-9.5); S = SKINN('skinn2', '#F0BC98'); f.kropp(S); f.platta(15.5 + glipa, 0, NAG()); f.vall(15.5, S, .5, .6); f.platta(15.5, glipa + .34, mat('lack', farg, .12, .6, coat=1), .2, .3)
    G = mat('guld', '#EBB64A', .2, .5, metal=1); R = [[((6.95 + .34 * math.cos(q)) * sg(math.cos(a), .87), -15.6 + .75 * math.sin(q), max(.05, 4.6 + (5.05 + .34 * math.cos(q)) * sg(math.sin(a), .87))) for a in [2 * math.pi * i / 128 for i in range(128)]] for q in [2 * math.pi * j / 16 for j in range(17)]]; yta(R, G); kula(0, -15.6, 9.95, 1.15, mat('sten', '#7FE3E0', .06, .8, coat=1), (1, 1, .75), seg=10); svarv([(1.0, 9.5), (1.25, 9.7), (1.2, 9.95)], G).location.y = -15.6
    manschett(-34, -21, 7.0, 5.0, 4.8, mat('mudd', '#8E6BE8', .9, .2), 1.4, vag=.022)
    if dekor: g = nya(lambda: blomma('prast', 2.0, '#FFFFFF')); flytta(g, .2, 6.6 + glipa, f.z(0, 6.6) + .35); [kula(x, y + glipa, f.z(x, y) + .35, r, mat('sten%d' % i, c, .08, .8, coat=1), (1, 1, .7), seg=10) for i, (x, y, r, c) in enumerate(((-1.6, 10.4, .5, '#FFFFFF'), (1.7, 10.2, .42, '#9FF0EA'), (.2, 11.8, .36, '#FFFFFF'), (-2.2, 3.6, .4, '#9FF0EA'), (2.4, 3.4, .5, '#FFFFFF')))]
def dok(alder=0, tapp=False, glad=False):
    """white coat, round glasses, head mirror; the hair goes grey and then goes away. He holds a long file with both hands"""
    H = ('#4A2A18', '#A9A6A2', '#F2EFEA')[alder]; gubbe('#FAFAF7', mun='glad' if alder == 0 else 'o' if tapp else 'glad', bryn=1 if tapp else 0, mustasch=H, glas=True, lut=38)
    svarv([(1.62, 2.6), (1.36, 3.4), (1.13, 4.05)], mat('skj', '#7FB2E8', .7, .3)).scale = (.55, 1.03, 1); o = kula(0, -1.42, 3.3, .3, mat('slips', '#D6402F', .6), (.8, .5, 2.6), (rad(-15), 0, 0), seg=24)
    def ha():
        o = kula(0, .12, .08, 1.55, mat('harr' + H, H, .7, .3), seg=64); bm_bort(o, [v.index for v in o.data.vertices if (v.co.y < -.32 and v.co.z < .74 + .18 * v.co.x) or v.co.z < -.35 or (alder == 2 and v.co.z > .62)]); torus(0, .02, .92, 1.17, .1, mat('rem', '#33241C', .7)); m = kula(.0, -1.3, 1.12, .52, mat('spegel', '#E6EBEE', .1, .6, metal=1), (1, .28, 1), (rad(-12), 0, 0), seg=40); kula(0, -1.46, 1.12, .12, mat('hal', '#20242A', .4), (1, .5, 1), seg=16)
    flytta(nya(ha), 0, 0, 5.65, rx=rad(-38))
    if glad: [arm('#FAFAF7', (q * 1.1, -.2, 3.6), (q * 2.6, -.7, 4.6), (q * 3.1, -1.1, 7.0)) for q in (-1, 1)]; return
    if tapp: arm('#FAFAF7', (1.05, -.2, 3.7), (2.3, -.9, 4.3), (1.5, -1.9, 6.4)); arm('#FAFAF7', (-1.05, -.2, 3.7), (-1.95, -.8, 2.6), (-1.8, -1.2, 1.8)); return
    [arm('#FAFAF7', (q * 1.1, -.2, 3.5), (q * 2.3, -1.3, 2.5), (q * 2.5, -2.7, 1.45)) for q in (-1, 1)]; M = mat('fil', '#AEB6BB', .3, .5, metal=1); lada(11.5, .75, .42, .08, M, (1.0, -2.85, .85)); [lada(.12, .8, .46, .03, mat('raffla', '#6F787E', .5, .5, metal=1), (x, -2.85, .85)) for x in [-4.4 + .45 * i for i in range(25)]]; ror([(-4.7, -2.85, 1.06), (-6.6, -2.85, 1.06), (-8.4, -2.85, 1.06)], .55, TRA('skaft', '#C2703A'), fin=8)
def kv(i):   # a customer: no face, so that a hundred of them stay calm to look at
    farg, h = (('#F4729B', '#4A2A18'), ('#F7C948', '#1F1A1C'), ('#7FD1C8', '#8A4B22'), ('#A58BF0', '#E3B04B'), ('#FF9E6B', '#B8452C'))[i]; gubbe(farg, mun=None, ogon=False, har=h)
def kvinna(mun='o', bryn=1):
    gubbe('#F4729B', mun=mun, bryn=bryn, har='#4A2A18', lut=36); [arm('#F4729B', (q * 1.05, -.2, 3.7), (q * 2.1, -1.1, 3.3), (q * 1.75, -2.0, 4.3)) for q in (-1, 1)]; [kula(q * 1.75 + d * .3, -2.38, 4.62 - abs(d) * .06, .17, mat('lk', '#E8245C', .15, .6, coat=1), (1, .6, 1.3), seg=16) for q in (-1, 1) for d in (-1, 0, 1)]
def trappa(vilka):
    """a stair of three blocks: the height of each step is the share of customers that is lost before it"""
    M = mat('sten', '#FFC2D2', .6, .3, coat=.1)
    for i in vilka: lada(39, 7.5, (11, 17.1, 21.4)[i], .5, M, (0, 3.75 + 7.5 * i, 0))
def bod(vagg, mark, skylt):
    """a small salon with an awning"""
    lada(13, 5, 12.4, .35, mat('vagg', vagg, .6, .3, coat=.1), (0, 0, 0)); lada(13.9, 5.9, .8, .3, mat('tak', mark, .5, .3), (0, 0, 12.2)); lada(3.3, .3, 5.9, .12, mat('dorr', mark, .5, .4), (-3.7, -2.55, 0)); lada(2.1, .3, 2.4, .1, mat('ruta', '#BFE6F5', .08, .6, coat=1), (-3.7, -2.66, 2.8)); kula(-2.5, -2.8, 2.3, .22, mat('guld', '#EBB64A', .25, .5, metal=1), seg=16)
    lada(5.8, .3, 3.9, .12, mat('ruta2', '#BFE6F5', .08, .6, coat=1), (2.4, -2.55, 1.5)); [lada(6.2, .4, .34, .08, mat('karm', '#FFFFFF', .5), (2.4, -2.6, z)) for z in (1.25, 5.3)]; [flytta(nya(lambda: flaska(c)), x, -2.95, 1.55, k=.3) for x, c in ((.6, '#E8245C'), (2.4, '#7A35C9'), (4.2, '#F7A93B'))]
    def tygs(): [lada(1.68, 2.5, .22, .08, mat('rand%d' % (i % 2), mark if i % 2 == 0 else '#FFFFFF', .7, .2), (-5.88 + 1.68 * i, 0, 0)) for i in range(8)]; [kula(-5.88 + 1.68 * i, -1.25, .06, .84, mat('rund%d' % (i % 2), mark if i % 2 == 0 else '#FFFFFF', .7, .2), (1, .7, .14), seg=24) for i in range(8)]
    flytta(nya(tygs), 0, -3.5, 7.4, rad(30)); lada(11.4, .5, 3.0, .15, mat('sky', skylt, .5, .3), (0, -2.7, 8.9)); skrift('NAGLAR', 2.15, '#FFFFFF', 0, -2.98, 9.33)
def paket(farg='#C6E74C', band='#7A35C9', b=9, d=8, h=5.2):
    P_, B_ = mat('ask', farg, .45, .4, coat=.25), mat('band', band, .35, .4, coat=.3); lada(b, d, h, .3, P_, (0, 0, 0)); lada(b + .5, d + .5, 1.3, .25, P_, (0, 0, h - .9)); lada(1.5, d + .62, h + .5, .1, B_, (0, 0, 0)); lada(b + .62, 1.5, h + .5, .1, B_, (0, 0, 0))
    for q in (-1, 1): o = torus(q * 1.35, 0, h + 1.35, 1.05, .34, B_, rad(90)); o.scale = (1.25, .8, 1.9); o.rotation_euler = (rad(90), rad(q * 28), 0)
    kula(0, 0, h + .75, .62, B_, (1, .9, .8), seg=24)
def flaska(farg):
    svarv(mjuk([(0, .03), (2.2, .03), (2.5, .2), (2.65, 1.4), (2.5, 3.2), (1.7, 4.2), (1.05, 4.5), (1.0, 4.9), (0, 4.9)], 8), mat('glas', farg, .06, .6, coat=1)); svarv(mjuk([(1.15, 4.8), (1.2, 4.9), (1.12, 7.4), (.95, 10.2), (.8, 10.5), (0, 10.6)], 8), mat('kork', '#1B1420', .3, .5, coat=.5))
# name, builder, width, height, centre x y z (cm), sharpness
LISTA = [
 ('tumme', tumme, 40, 50, 3, -9, 5, 1.0), *[('dok%d' % i, (lambda a: lambda: dok(a))(i), 26, 17, 2.4, -1.4, 3.6, 1.3) for i in range(3)], ('dokt', lambda: dok(2, True), 18, 16, 2.6, -1.2, 4.2, 1.2), ('dokg', lambda: dok(2, glad=True), 19, 17, 2.4, -1.2, 4.6, 1.3),
 *[('fing%d' % i, (lambda g: lambda: finger(g))(i * .42), 34, 50, 3, -9, 5, .8) for i in range(7)], ('fingd', lambda: finger(0, '#7A35C9', True), 34, 50, 3, -9, 5, .8),
 *[('kv%d' % i, (lambda a: lambda: kv(a))(i), 13, 13, 2.2, -.7, 3.4, .7) for i in range(5)], ('kvinna', kvinna, 17, 16, 2.6, -1, 4.2, 1.3),
 *[(n, (lambda v: lambda: trappa(v))(v), 64, 46, 9, 5, 8, .62) for n, v in (('tr1', (0,)), ('tr2', (0, 1)), ('tr3', (0, 1, 2)), ('trB', (1,)), ('trC', (2,)))], ('bod0', lambda: bod('#FFE3EC', '#E8245C', '#C3144A'), 30, 25, 5.4, -2, 6, .95), ('bod1', lambda: bod('#DFF5F0', '#1F9C8E', '#14766B'), 30, 25, 5.4, -2, 6, .95), ('bod2', lambda: bod('#FFF1CC', '#F2932B', '#C96F10'), 30, 25, 5.4, -2, 6, .95),
 ('paket', paket, 24, 19, 3.6, -1.4, 3.8, 1.1), *[('flaska%d' % i, (lambda c: lambda: flaska(c))(c), 18, 18, 4, -1.6, 5, .8) for i, c in enumerate(('#E8245C', '#7A35C9', '#F7A93B', '#1FA79A'))],
 ('ord', lambda: siffra('NAGLAR', '#D3F05E', '#7C9E22', 8, 2.6, mellan=1.0), 48, 16, 3.5, -1, 3, .8)]
if __name__ == '__main__':
    S0 = B.S; vill = sys.argv[1:]
    for n, f, b, h, cx, cy, cz, sk in LISTA:
        if vill and n not in vill and n.rstrip('0123456789') not in vill: continue
        ut = os.environ.get('UT', '/home/claude/reel/naglar3d/sp/'); samma = n[:4] == 'fing' and n[4:] in '123456'   # the seven fingers share one shadow
        B.S = S0 * sk; sys.argv = ['x', n]; kor({n: (f, b, h, cx, cy, cz)}, ut, (n,) if samma else ())
        if samma: import shutil; shutil.copy(ut + 'fing0_s.png', ut + n + '_s.png')
