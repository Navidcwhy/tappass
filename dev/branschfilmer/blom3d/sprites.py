# sprites.py <namn ...>: the woman behind Mother's Day, the police, florists in disguise, and a lot of flowers
import sys, os; sys.path.insert(0, '/home/claude/reel/bord')
from figurer import *
PLOMMON, HAR = '#5B2B5E', '#EDEAE4'
def brosch(z=3.55, y=-1.22): flytta(nya(lambda: blomma('nejlika', .5, '#FFFFFF', '#F4EFE6')), .62, y, z, rad(68))
def anna(mun='arg', bryn=-1, arm_=None, skylt=None, lut=32):
    """grey bun, plum dress, lace collar and a white carnation"""
    gubbe(PLOMMON, mun=mun, bryn=bryn, har=HAR, lut=lut, glas=True); svarv(mjuk([(1.2, 4.05), (1.08, 4.25), (.86, 4.46)], 6), mat('krage', '#F29CA8', .7)); brosch()
    if skylt == 'fang':   # the slate that prisoners hold
        [arm(PLOMMON, (q * 1.1, -.2, 3.6), (q * 2.3, -1.0, 2.7), (q * 2.35, -2.1, 2.55)) for q in (-1, 1)]
        def s(): lada(5.6, .22, 2.9, .1, mat('tavla', '#17171B', .55), (0, 0, -1.45)); skrift('MORS DAG', .72, '#FFFFFF', 0, -.13, .34); skrift('1925', .95, '#F7C948', 0, -.13, -1.05)
        flytta(nya(s), 0, -2.5, 2.35, rad(-34))
    if skylt and skylt != 'fang':   # a picket sign
        arm(PLOMMON, (1.05, -.2, 3.7), (2.6, -.8, 4.0), (3.6, -1.5, 5.0)); arm(PLOMMON, (-1.05, -.2, 3.7), (-2.1, -.9, 3.1), (-1.6, -1.9, 3.5))
        def s(): ror([(0, 0, -5.4), (0, 0, 2)], .17, TRA('pinne', '#C99355'), fin=6); lada(6.4, .25, 3.9, .12, mat('plakat', '#FFF8EA', .7), (0, -.1, 0)); [skrift(r, 1.32, '#C2281A', 0, -.24, z) for r, z in zip(skylt, (2.12, .5))]
        flytta(nya(s), 3.6, -1.35, 7.9, rad(-26), 0, 0)
def polis(sida=1):
    gubbe('#24386B', mossa='polis', mun='ledsen', bryn=0, mustasch='#5A331B', lut=34); G = mat('guld', '#E6B23C', .3, .5, metal=1); [kula(0, -1.0 - .27 * i, 3.75 - .72 * i, .15, G, seg=16) for i in range(4)]; svarv([(1.79, 1.0), (1.67, 1.45)], mat('balte', '#0F1830', .4)); lada(.6, .2, .55, .05, G, (0, -1.72, .98))
    arm('#24386B', (sida * 1.1, -.2, 3.6), (sida * 2.2, -.7, 3.5), (sida * 3.1, -.9, 3.7)); arm('#24386B', (-sida * 1.1, -.2, 3.6), (-sida * 1.9, -.6, 2.6), (-sida * 1.9, -1.0, 1.9))
def dam(farg, h1, h2, sida=1):
    gubbe(farg, mossa=('klocka', h1, h2), mun='o', bryn=1, lut=40); arm(farg, (sida * 1.05, -.2, 3.7), (sida * 2.0, -1.1, 3.4), (sida * 1.7, -2.0, 4.1)); g = nya(lambda: (ror([(0, 0, -2.6), (0, 0, 0)], .08, mat('stj', '#5E8F4B', .5), fin=4), blomma('nejlika', .95, '#FFFFFF', '#F4EFE6'))); flytta(g, sida * 1.75, -2.15, 6.0, rad(24), rad(8 * sida), 0)
def stand():
    """the sale: a table, three buckets of white carnations and a sign"""
    T = TRA('bord', '#C99355'); lada(17, 6, .6, .12, T, (0, 0, 4.4)); [lada(.8, .8, 4.4, .08, T, (x, y, 0)) for x in (-7.7, 7.7) for y in (-2.3, 2.3)]; lada(16.4, .16, 3.4, .05, mat('duk', '#EE8FA4', .75), (0, -3.02, 1.35)); skrift('NEJLIKOR', 1.75, '#FFFFFF', 0, -3.13, 2.15)
    for i, x in enumerate((-5.4, 0, 5.4)): flytta(alla_nya(lambda: hink('nejlika', '#FFFFFF', '#F4EFE6', '#8FB7C9', 11, 1.15, 7.4)), x, .2, 5.0, k=.86, rz=i)
def vas():
    """her mother's favourite: one white carnation in a vase"""
    svarv(mjuk([(0, .05), (1.7, .05), (1.95, .2), (2.5, 1.6), (2.45, 3.1), (1.5, 4.7), (.92, 5.8), (.9, 6.6), (1.25, 7.2), (1.15, 7.25), (.78, 6.6)], 8), mat('vas', '#EE6C4D', .22, .5, coat=.6)); G = mat('stj', '#5E8F4B', .5); ror([(0, 0, 3), (.1, 0, 8), (.25, -.3, 11.2)], .2, G, fin=6)
    for z, a, L in ((8.0, .5, 3.6), (8.4, 3.5, 3.3), (9.8, 5.6, 2.4), (9.9, 2.3, 2.3)): o = kula(0, 0, 0, 1, G, (L / 2, .2, .05), seg=24); M = flytta([o], .1 + L * .42 * math.cos(a), L * .42 * math.sin(a) - .1, z + L * .22, 0, rad(-28), a)
    flytta(nya(lambda: blomma('nejlika', 4.1, '#E4DDDF', '#EADFCB')), .3, -.6, 11.6, rad(33), 0, .3)
def florist(typ=None, sida=1):
    """straw hat, green apron, moustache; typ: the names she called them"""
    F = '#C98B4B' if typ == 'termit' else '#F4EBDD'; gubbe(F, mossa=None if typ == 'pirat' else 'halm', mun='glad' if typ is None else 'ledsen' if typ == 'termit' else 'arg' if typ == 'bandit' else 'glad', bryn=-1 if typ in ('bandit', 'pirat') else 0, mustasch='#6B3B1E' if typ != 'termit' else None, forklade='#3E8A57', lut=34); S = mat('svart', '#17131A', .6, .3)
    def pa(f): flytta(nya(f), 0, 0, 5.65, rx=rad(-34))
    if typ is None: arm(F, (1.05, -.2, 3.7), (2.0, -1.1, 3.3), (1.7, -2.0, 3.7)); arm(F, (-1.05, -.2, 3.7), (-1.95, -1.0, 2.9), (-1.7, -1.8, 2.7)); g = nya(lambda: (ror([(0, 0, -2.4), (0, 0, 0)], .08, mat('stj', '#5E8F4B', .5), fin=4), blomma('gerbera', .95, '#F2583A', '#F58B5C'))); flytta(g, 1.75, -2.1, 5.5, rad(30))
    if typ == 'bandit':
        def m(): o = kula(0, 0, .12, 1.5, S, seg=64); bm_bort(o, [v.index for v in o.data.vertices if abs(v.co.z) > .42 + .06 * math.cos(v.co.x * 4)]); [(kula(q * .5, -1.42, .12, .27, mat('vitt', '#FFFFFF', .4), (1.1, .4, .85), seg=24), kula(q * .5, -1.52, .12, .13, mat('ogon', '#1C120C', .3, .5), (1, .5, 1.1), seg=20)) for q in (-1, 1)]; [ror([(q * .2, 1.45, .12), (q * .9, 1.9, .5), (q * 1.4, 2.0, .1)], .17, S, fin=6) for q in (-1, 1)]
        pa(m); arm(F, (-1.05, -.2, 3.7), (-2.0, -.8, 3.0), (-2.1, -1.4, 2.2)); o = kula(-2.7, -1.6, 1.5, 1.45, mat('sack', '#D9C08A', .9, .1), (1, .9, 1.0), seg=48); skrift('$', 1.3, '#5B4420', -2.7, -2.92, 1.1); kula(-2.55, -1.55, 3.0, .45, mat('sack', '#D9C08A', .9, .1), (1, 1, .8), seg=24)
    if typ == 'pirat':
        def m():
            o = kula(0, .1, 1.0, 1, S, (2.5, 1.0, 1.35), seg=64)
            for v in o.data.vertices: v.co.z = max(v.co.z, -.35) - .35 * abs(v.co.x) ** 1.6 + (.42 * abs(v.co.x) ** 3)
            W = mat('vitt', '#FFFFFF', .5); kula(0, -.95, 1.55, .42, W, (1, .35, .95), seg=24); lada(.42, .2, .3, .06, W, (0, -1.0, 1.02)); [kula(q * .16, -1.12, 1.58, .11, S, seg=12) for q in (-1, 1)]; ror([(-2.2, -.5, .72), (-1.2, -.98, .86), (0, -1.08, .9), (1.2, -.98, .86), (2.2, -.5, .72)], .09, mat('guld', '#E6B23C', .3, .5, metal=1), fin=5)
            kula(.5, -1.38, .12, .4, S, (1, .35, 1), seg=24); torus(0, .02, .3, 1.47, .06, S, rad(16), 1)
        pa(m); arm(F, (1.05, -.2, 3.7), (2.1, -.9, 3.6), (2.3, -1.5, 4.3), hand=False); J = mat('jarn', '#D8DADC', .25, .5, metal=1); svarv([(.5, 0), (.42, .5), (.3, .6)], S).location = (2.3, -1.5, 4.2); ror([(2.3, -1.5, 4.7), (2.3, -1.5, 5.4), (2.75, -1.6, 5.9), (3.2, -1.6, 5.5), (3.0, -1.6, 5.1)], .13, J, fin=6)
    if typ == 'termit':
        M = mat('ben', '#8A5626', .5, .4)
        def m(): [ror([(q * .5, -.5, 1.5), (q * .9, -.8, 2.7), (q * 1.7, -1.1, 3.1)], .1, M, fin=5) for q in (-1, 1)]; [kula(q * 1.75, -1.12, 3.12, .24, M, seg=16) for q in (-1, 1)]; [ror([(q * .75, -1.3, -.65), (q * .85, -1.9, -.75), (q * .2, -2.1, -.8)], .15, mat('kake', '#5B2F12', .4), fin=6) for q in (-1, 1)]
        pa(m); [ror([(q * 1.2, -.6, z), (q * 2.5, -1.0, z + .5), (q * 3.1, -1.4, z - .6)], .17, M, fin=6) for q in (-1, 1) for z in (3.6, 2.5, 1.4)]
def sang():
    """an old woman in bed, seen from the foot end"""
    T = TRA('sang', '#9A6A3C'); lada(11.5, .9, 9.0, .3, T, (0, 9.4, 0)); lada(11.5, .9, 4.2, .3, T, (0, -9.4, 0)); [kula(x, y, z, .75, T, seg=32) for x in (-5.4, 5.4) for y, z in ((9.4, 9.3), (-9.4, 4.5))]; lada(10.6, 18.4, 2.6, .5, mat('madrass', '#F4EFE6', .8), (0, 0, 1.4))
    o = lada(8.4, 5.0, 1.7, .8, mat('kudde', '#FFFFFF', .8), (0, 6.2, 3.7)); q = mat('tacke', '#B79BE0', .8); q2 = mat('tacke2', '#8C6CC4', .8); q3 = mat('tacke3', '#F2A7B5', .8)
    o = kula(0, -2.6, 4.0, 1, q, (4.9, 6.9, 1.5), seg=64)
    for v in o.data.vertices: s = lambda c: math.copysign(abs(c) ** .45, c); v.co.x, v.co.y = s(v.co.x), s(v.co.y); v.co.z = max(v.co.z, -1.1) + .25 * math.exp(-(v.co.x * 2.4) ** 2)
    for i in range(3):
        for j in range(4): x, y = (i - 1) * 2.9, -7.0 + j * 2.75; kula(x, y, 5.42 + (.3 if i == 1 else 0), .72, (q2, q3)[(i + j) % 2], (1, 1, .16), seg=24)
    lada(9.9, 1.6, .5, .25, mat('lakan', '#FFFFFF', .8), (0, 3.6, 5.0)); flytta(nya(huvud, 'ledsen', True, har=HAR, bryn=1), 0, 6.1, 6.2, rad(-62), k=1.25); [arm('#F4EFE6', (q * 2.0, 3.0, 5.3), (q * 2.4, 1.2, 5.9), (q * .9, .2, 5.9)) for q in (-1, 1)]
def nattbord():
    T = TRA('natt', '#9A6A3C'); lada(6.4, 5.4, 6.6, .25, T, (0, 0, 0)); lada(7.0, 6.0, .5, .15, T, (0, 0, 6.6)); lada(5.0, .2, 1.8, .1, TRA('lad', '#B07F4C'), (0, -2.75, 3.9)); kula(0, -2.95, 4.8, .3, mat('guld', '#E6B23C', .3, .5, metal=1), seg=20)
    M = mat('guld', '#E6B23C', .3, .5, metal=1); svarv(mjuk([(0, 7.1), (1.3, 7.1), (1.35, 7.3), (.3, 7.7), (.24, 10.4)], 6), M).location = (1.4, .6, 0); L = mat('skarm', '#FFE2A0', .7); b = L.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .72, .3, 1); b.inputs['Emission Strength'].default_value = 1.1; o = svarv([(2.5, 9.6), (1.45, 12.4), (0, 12.42)], L); o.location = (1.4, .6, 0)
def rakning():
    """the hospital's bill, folded once"""
    lada(6.4, 8.6, .1, .03, mat('pap', '#FFFDF6', .8), (0, 0, .1))
def pall():
    W = mat('pall', '#FFF8EA', .5, .4, coat=.1)
    for x, h, n, f in ((0, 7.0, '1', '#C7352A'), (-8.2, 4.8, '2', '#5B2B5E'), (8.2, 3.2, '3', '#8A7F92')): lada(8.0, 7.2, h, .25, W, (x, 0, 0)); skrift(n, min(3.0, h * .55), f, x, -3.66, h * .5 - min(3.0, h * .55) * .5)
def kund(): gubbe('#EFE7D8', mun=None, ogon=False)
def kundglad(): gubbe('#F29CA8', mun='glad', lut=34)
def liten(typ, f1, f2):
    """a flower to wear on the head: facing the camera"""
    flytta(nya(lambda: blomma(typ, 1.9 if typ != 'tulpan' else 1.15, f1, f2)), 0, 0, .5, rad(26))
def vissen():
    """a vase with a flower that nobody bought"""
    svarv(mjuk([(0, .05), (1.5, .05), (1.75, .2), (2.1, 1.5), (1.9, 3.0), (1.1, 4.4), (.95, 5.2), (1.2, 5.6), (1.1, 5.6), (.8, 5.0)], 8), mat('vas', '#F4EFE6', .22, .5, coat=.6)); G = mat('stj', '#8C9150', .6); ror([(0, 0, 2), (0, 0, 7.4), (.8, -.6, 9.4), (2.6, -1.6, 9.0), (3.3, -2.0, 7.2)], .16, G, fin=6); g = nya(lambda: blomma('ros', 1.45, '#A8737A', '#8E5A62')); flytta(g, 3.35, -2.1, 6.9, rad(158), rad(14), 0)
RO, GU, LI, KO, VI = ('ros', '#E5405A', '#C92A45'), ('tulpan', '#F6C22E', '#EDA91E'), ('tulpan', '#A77BD8', '#8E5FC4'), ('gerbera', '#F2784B', '#F7A07A'), ('nejlika', '#FFFFFF', '#F4EFE6'); PI, PR = ('ros', '#F59BB4', '#EE7C9B'), ('prast', '#FFFFFF', None)
BUK = [([PI, PR], '#FFF4E2', '#E5405A'), ([GU, LI], '#E9CFA4', '#5B2B5E'), ([KO, PR, PI], '#CFE6DA', '#3E8A57'), ([RO], '#F9D9DF', '#8E1F33'), ([LI, PR], '#FFF4E2', '#A77BD8'), ([VI], '#C6E74C', '#17443A')]
# name, builder, width, height, centre x y z (cm), sharpness
LISTA = [
 ('annaf', lambda: anna(skylt='fang'), 20, 18, 3.4, -1.4, 3.4, 1.9), ('annap', lambda: anna(skylt=('KÖP', 'INTE!')), 26, 22, 5, -1.4, 5.2, .85), ('annas', lambda: anna(skylt=('STOPP', '!')), 26, 22, 5, -1.4, 5.2, .85), ('annag', lambda: anna('ledsen', 1), 15, 15, 2.6, -.9, 3.6, .8),
 ('polis1', lambda: polis(1), 18, 15, 3, -.9, 3.6, 1.8), ('polis2', lambda: polis(-1), 18, 15, 3, -.9, 3.6, 1.8), ('dam0', lambda: dam('#2F8F8A', '#24706C', '#F2C14E', 1), 17, 16, 3, -.9, 4, .75), ('dam1', lambda: dam('#E3A92B', '#B5562A', '#F4EBDD', -1), 17, 16, 3, -.9, 4, .75), ('dam2', lambda: dam('#7FA8D9', '#3B5C94', '#F29CA8', 1), 17, 16, 3, -.9, 4, .75),
 ('stand', stand, 36, 28, 5.5, -2.4, 5, .65), ('vas', vas, 30, 26, 5.6, -2.6, 6.6, 1.2), ('b_nej', lambda: liten('nejlika', '#FFFFFF', '#F4EFE6'), 7, 6, .5, -.2, .8, .9),
 *[('flo%d' % i, (lambda t: lambda: florist(t))(t), 19, 16, 2.6, -1, 4, 1.15) for i, t in enumerate((None, 'bandit', 'pirat', 'termit'))],
 ('sang', sang, 30, 32, 4, -1.6, 4, .75), ('nattbord', nattbord, 26, 24, 6, -2.4, 6, .7), ('pall', pall, 38, 22, 3.4, -1.6, 3.4, .7),
 *[('buk%d' % i, (lambda b: lambda: bukett(*b, seed=3))(b), 20, 18, 3.6, -1.2, 4.6, .85) for i, b in enumerate(BUK)],
 ('hink0', lambda: hink('tulpan', '#F6C22E', '#EDA91E'), 20, 18, 3.4, -1.4, 4.6, .6), ('hink1', lambda: hink('ros', '#F59BB4', '#EE7C9B', '#A9BFC9'), 20, 18, 3.4, -1.4, 4.6, .6), ('hink2', lambda: hink('gerbera', '#F2784B', '#F7A07A', '#B9C4C8', 11, 1.3), 20, 18, 3.4, -1.4, 4.6, .6),
 ('b_ros', lambda: liten('ros', '#E5405A', '#C92A45'), 7, 6, .5, -.2, .8, .7), ('b_pra', lambda: liten('prast', '#FFFFFF', None), 7, 6, .5, -.2, .8, .7), ('b_ger', lambda: liten('gerbera', '#F2784B', '#F7A07A'), 7, 6, .5, -.2, .8, .7), ('b_ro2', lambda: liten('ros', '#F59BB4', '#EE7C9B'), 7, 6, .5, -.2, .8, .7), ('b_lil', lambda: liten('gerbera', '#A77BD8', '#C3A2E8'), 7, 6, .5, -.2, .8, .7),
 ('kund', kund, 12, 12, 2, -.6, 3, .8), ('vissen', vissen, 18, 17, 3.6, -1.4, 4.4, .8), ('ord', lambda: siffra('BUKETT', '#D3F05E', '#7C9E22', 8, 2.6, mellan=1.0), 48, 16, 3.5, -1, 3, .8)]
if __name__ == '__main__':
    S0 = B.S; vill = sys.argv[1:]
    for n, f, b, h, cx, cy, cz, sk in LISTA:
        if vill and n not in vill and n.rstrip('0123456789') not in vill: continue
        B.S = S0 * sk; sys.argv = ['x', n]; kor({n: (f, b, h, cx, cy, cz)}, os.environ.get('UT', '/home/claude/reel/blom3d/sp/'))
