# sprites.py <namn ...>: the restaurant's things
import sys, random; sys.path.insert(0, '/home/claude/reel/bord')
from saker import *
PORS = lambda: mat('porslin', '#F8F2E6', .2, .5, coat=.4)
def tallrik(rand='#C23A22'):
    svarv(mjuk([(0, .1), (3.2, .1), (3.4, .02), (3.8, .02), (4.0, .16), (5.4, .5), (7.3, 1.2), (7.5, 1.32), (7.44, 1.42), (7.2, 1.38), (5.3, .72), (4.6, .5), (0, .46)], 6), PORS())
    svarv([(6.52, 1.175), (6.72, 1.25), (6.98, 1.342)], mat('rand', rand, .3, .5, coat=.3))
def klocka(ner=0):
    studio()
    svarv(mjuk([(0, .02), (4.3, .02), (4.3, .02), (4.4, .15), (4.35, .7), (4.1, .95), (0, .95)], 6), mat('fot', '#1D1512', .35, .5, coat=.4))
    svarv(mjuk([(3.75, .95), (3.85, 1.0), (3.8, 1.35), (3.55, 2.3), (2.95, 3.2), (1.9, 3.85), (.8, 4.1), (0, 4.14)], 10), KROM()); d = -.5 * ner
    svarv([(.3, 4.0), (.3, 5.0 + d)], KROM()); svarv(mjuk([(0, 4.75 + d), (.75, 4.78 + d), (.95, 4.95 + d), (.9, 5.2 + d), (.5, 5.38 + d), (0, 5.42 + d)], 8), KROM())
def tarta():
    R = random.Random(4); G = mat('glasyr', '#FFF6E8', .38, .5, coat=.25, sss=.05); P = mat('tarta', '#F2A093', .6, .4); K = mat('kors', '#C41F22', .18, .5, coat=.6)
    svarv(mjuk([(0, .2), (3.0, .2), (3.2, .02), (3.6, .02), (4.2, .3), (7.0, .62), (7.3, .75), (7.25, .88), (4.2, .74), (0, .7)], 6), PORS()); svarv([(6.5, .822), (6.9, .868)], mat('guld', '#D8A94A', .25, .5, metal=1))
    svarv(mjuk([(0, .7), (5.2, .7), (5.35, .8), (5.4, 1.2), (5.4, 4.6), (5.2, 4.9), (0, 4.95)], 6), P); svarv(mjuk([(5.5, 4.0), (5.56, 4.3), (5.5, 4.8), (5.2, 5.14), (4.6, 5.2), (0, 5.2)], 6), G)
    for i in range(20):
        a = 2 * math.pi * (i + R.uniform(-.25, .25)) / 20; L = R.uniform(.5, 2.0); x, y = 5.36 * math.cos(a), 5.36 * math.sin(a); ror([(x, y, 4.6), (x, y, 4.1 - L * .5), (x, y, 4.1 - L)], .4, G, fin=6, steg=8); kula(x, y, 4.1 - L, .46, G, seg=24)
    for i in range(30): a = 2 * math.pi * i / 30; kula(5.45 * math.cos(a), 5.45 * math.sin(a), 1.05, .5, G, seg=24)
    for i in range(9): a = 2 * math.pi * (i + .5) / 9; kula(4.25 * math.cos(a), 4.25 * math.sin(a), 5.6, .62, K, seg=32); kula(4.25 * math.cos(a), 4.25 * math.sin(a), 5.22, .82, G, (1, 1, .45), seg=24)
    for i, (x, y) in enumerate(LJUS): svarv([(.27, 5.1), (.27, 8.4), (0, 8.42)], mat('ljus%d' % i, ['#C6E74C', '#F2B632', '#FFFFFF', '#C6E74C', '#F2B632'][i], .5, .4)).location = (x, y, 0); ror([(x, y, 8.4), (x + .03, y, 8.6), (x + .06, y, 8.75)], .05, mat('veke', '#1A120C', .9), fin=4, steg=6)
LJUS = [(2.0 * math.cos(2 * math.pi * i / 5 + math.pi / 2), 2.0 * math.sin(2 * math.pi * i / 5 + math.pi / 2)) for i in range(5)]
def ljus():
    M = mat('massing', '#D8A94A', .28, .5, metal=1); svarv(mjuk([(0, .02), (3.3, .02), (3.6, .1), (4.1, .7), (4.15, .85), (4.0, .85), (3.5, .32), (1.6, .3), (1.35, .5), (1.3, 1.7), (1.5, 1.85), (1.45, 2.0), (0, 2.0)], 6), M); torus(4.9, -.4, .75, .95, .2, M, rad(90))
    W = mat('stearin', '#F9EFD8', .45, .4, sss=.2); svarv(mjuk([(1.02, 1.8), (1.02, 1.8), (1.0, 8.2), (.94, 8.6), (.7, 8.5), (0, 8.3)], 6), W)
    for a, L in ((.4, 2.2), (2.2, 1.3), (-1.5, 3.0), (-2.4, 1.6)): x, y = 1.0 * math.cos(a), 1.0 * math.sin(a); ror([(x, y, 8.45), (x, y, 8.3 - L * .5), (x, y, 8.3 - L)], .2, W, fin=5, steg=8); kula(x, y, 8.3 - L, .25, W, seg=20)
    ror([(0, 0, 8.3), (.03, 0, 8.7), (.08, 0, 9.0)], .07, mat('veke', '#1A120C', .9), fin=4, steg=6)
def cloche():
    studio()
    svarv(mjuk([(6.3, .02), (6.5, .06), (6.5, .3), (6.3, .5), (6.2, 1.3), (5.75, 2.9), (4.7, 4.5), (3.1, 5.65), (1.4, 6.2), (.5, 6.32), (.4, 6.5), (.5, 6.7), (.95, 6.95), (1.05, 7.35), (.8, 7.8), (0, 7.95)], 8), KROM())
def blad(x, y, z, s, m, r): kula(x, y, z, s, m, (1, .5, .1), (rad(18) * math.sin(r * 3), rad(14) * math.cos(r * 2), r), seg=24)
def pasta():
    R = random.Random(11); tallrik('#5B7A2A'); S = mat('spagetti', '#F1C45E', .42, .45, coat=.15, sss=.05)
    for k in range(95):
        r0 = R.uniform(.5, 4.0); cx, cy, a0, sp, u = R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(0, 6.28), R.uniform(1.6, 4.2), R.uniform(.25, 1); q = []
        for j in range(9): a = a0 + sp * j / 8; r = r0 + .25 * math.sin(a * 3 + k); q.append((cx + r * math.cos(a), cy + r * math.sin(a), .72 + 2.3 * u * max(0, 1 - (r / 4.7) ** 2) + .1 * math.sin(a * 5 + k)))
        ror(q, .15, S, fin=4, steg=8)
    T = mat('sas', '#C32B17', .3, .5, coat=.35); o = kula(0, 0, 2.7, 1, T, seg=64)
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); f = 1 + .07 * math.sin(a * 5 + .6) + .06 * math.sin(a * 3 + 1) + .05 * math.sin(a * 8); v.co.x *= 2.5 * f; v.co.y *= 2.3 * f; v.co.z *= .62
    M = mat('bulle', '#74401F', .6, .4, coat=.15)
    for x, y, z in ((-.9, .4, 3.3), (.9, .8, 3.25), (.2, -.9, 3.3)): kula(x, y, z, .82, M, (1, 1, .9), seg=32)
    G = mat('basilika', '#3E8A2C', .45, .4); [blad(*p) for p in ((-.1, .25, 4.05, .95, G, .4), (.75, -.2, 3.95, .85, G, 2.2), (-.8, -.5, 3.6, .7, G, 4.1))]
    V = mat('ost', '#FFF4D6', .7, .3); [kula(R.uniform(-2.6, 2.6), R.uniform(-2.6, 2.6), 3.05, .16, V, (1.6, .8, .5), (0, 0, R.uniform(0, 6)), seg=12) for _ in range(26)]
def pizza():
    R = random.Random(5); tallrik('#5B7A2A'); D = mat('deg', '#DB9C50', .65, .3); o = torus(0, 0, 1.15, 5.7, .6, D)
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); v.co.z *= 1 + .18 * math.sin(a * 9); f = 1 + .008 * math.sin(a * 5 + 2) + .006 * math.sin(a * 11); v.co.x *= f; v.co.y *= f
    svarv([(0, 1.22), (5.35, 1.2), (5.5, 1.1)], mat('tomat', '#C7341C', .5, .4)); o = kula(0, 0, 1.18, 1, mat('mozz', '#F7D070', .45, .4, coat=.2), seg=96)
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); f = 4.95 + .28 * math.sin(a * 7 + 1) + .2 * math.sin(a * 11); v.co.x *= f; v.co.y *= f; v.co.z *= .2
    P = mat('salami', '#A92A1B', .4, .45, coat=.2)
    for x, y in ((0, 0), (2.7, .6), (1.2, 2.7), (-1.6, 2.4), (-3.1, .1), (-1.6, -2.4), (1.3, -2.7), (3.4, -1.8), (3.0, 3.0), (-3.4, -2.6)): kula(x, y, 1.42, .92, P, (1, 1, .16), seg=32)
    G = mat('basilika', '#3E8A2C', .45, .4); [blad(*p) for p in ((1.35, 1.0, 1.65, .85, G, .5), (-1.4, .6, 1.65, .8, G, 2.4), (.1, -1.5, 1.65, .8, G, 4.0), (2.2, -1.0, 1.65, .7, G, 5.2), (-.4, 3.6, 1.6, .7, G, 1.2))]
    [torus(x, y, 1.5, .3, .14, mat('oliv', '#241A18', .3, .5, coat=.4)) for x, y in ((2.0, 1.7), (-.4, 1.4), (-2.4, -1.2), (.3, -3.5), (-2.6, 3.0))]
def soppa():
    svarv(mjuk([(0, .1), (2.6, .1), (2.8, .02), (3.2, .02), (3.4, .3), (5.3, 1.9), (6.3, 3.5), (6.5, 3.95), (6.35, 4.1), (6.1, 3.9), (5.0, 2.2), (3.0, .9), (0, .8)], 8), PORS()); svarv([(6.28, 3.52), (6.42, 3.82)], mat('rand', '#C23A22', .3, .5))
    svarv([(0, 3.2), (5.62, 3.2), (5.8, 3.26)], mat('soppa', '#E77E22', .22, .5, coat=.3)); G = mat('gradde', '#FFF3DC', .4, .4); ror([(.18 * a * math.cos(a), .18 * a * math.sin(a), 3.24) for a in [i * .55 for i in range(34)]], .15, G, fin=5, steg=8)
    H = mat('persilja', '#3E8A2C', .5, .4); R = random.Random(2); [blad(R.uniform(-3, 3), R.uniform(-3, 3), 3.36, .42, H, R.uniform(0, 6)) for _ in range(16)]
def sallad():
    R = random.Random(8); tallrik('#C23A22'); F = [mat('g%d' % i, f, .5, .4) for i, f in enumerate(('#7FB23E', '#4B8A2F', '#A5CC58', '#2F6B2A'))]
    for k in range(78): a, r = R.uniform(0, 6.28), 4.3 * math.sqrt(R.random()); z = .9 + 2.2 * max(0, 1 - (r / 4.8) ** 2) * R.uniform(.4, 1); kula(r * math.cos(a), r * math.sin(a), z, R.uniform(.9, 1.5), F[k % 4], (1, .62, .13), (R.uniform(-.7, .7), R.uniform(-.7, .7), R.uniform(0, 6.28)), seg=24)
    T = mat('tomat', '#D22F1C', .2, .5, coat=.5)
    for x, y in ((1.8, 1.4), (-2.0, .9), (.4, -1.9), (-1.2, -2.6), (3.1, -.8)): kula(x, y, 2.9 - .2 * math.hypot(x, y), .85, T, seg=32)
    U = mat('gurka', '#D5E8A4', .4, .4); V = mat('skal', '#3E7A2E', .4, .4)
    for x, y, r in ((.2, 1.0, .3), (2.6, .6, -.4), (-.9, -.7, .2), (1.6, -2.4, .5), (-2.9, -1.0, -.3)): z = 3.25 - .2 * math.hypot(x, y); kula(x, y, z, .95, V, (1, 1, .13), (r, -r, 0), seg=32); kula(x, y, z + .06, .84, U, (1, 1, .13), (r, -r, 0), seg=32)
    L = mat('lok', '#9A3F78', .4, .4); [torus(x, y, 3.3 - .2 * math.hypot(x, y), .8, .08, L, .3) for x, y in ((-.2, .1), (1.2, .2), (-1.8, 2.0))]
STAL = lambda: mat('stal', '#E2E4E6', .22, .5, metal=1)
def gaffel():
    p = [(-.62, -8.7), (-.4, -9.0), (.4, -9.0), (.62, -8.7), (.3, -1.0), (.3, 2.0), (.7, 2.9), (1.28, 3.6), (1.34, 4.6)]
    for x in (1.0, .333, -.333, -1.0): p += [(x + .2, 4.9), (x + .14, 8.7), (x, 9.0), (x - .14, 8.7), (x - .2, 4.9)] + ([(x - .3, 4.65)] if x > -.9 else [])
    platta(p + [(-1.34, 4.6), (-1.28, 3.6), (-.7, 2.9), (-.3, 2.0), (-.3, -1.0)], .1, .3, STAL(), .09)
def kniv(): platta([(-.6, -8.7), (-.35, -9.0), (.35, -9.0), (.6, -8.7), (.45, -.6), (.95, 0), (1.0, 5.6), (.75, 7.8), (.2, 9.0), (-.15, 9.1), (-.3, 8.0), (-.35, 0)], .1, .3, STAL(), .09)
def kvarn():
    T = mat('tra', '#8A4B24', .38, .5, coat=.4); svarv(mjuk([(0, .02), (2.3, .02), (2.3, .02), (2.4, .2), (2.35, 1.0), (1.7, 1.8), (1.35, 3.2), (1.5, 5.0), (1.85, 6.6), (1.9, 7.4), (1.6, 7.9)], 8), T)
    svarv(mjuk([(1.55, 7.85), (1.7, 7.95), (1.7, 8.25), (1.55, 8.35)], 6), KROM()); svarv(mjuk([(1.5, 8.3), (1.9, 8.8), (2.15, 9.8), (1.95, 10.9), (1.2, 11.6), (.5, 11.8), (0, 11.82)], 8), T); kula(0, 0, 12.3, .6, KROM(), seg=32)
def skylt():
    K = mat('kort', '#FCF6EA', .7, .3)
    for sg in (1, -1): b = lada(10.4, .16, 5.8, .05, K, (0, 0, -2.9)); b.rotation_euler = (rad(-21) * sg, 0, 0); b.location = (0, -1.05 * sg, 2.75)
    c = bpy.data.curves.new('t', 'FONT'); c.body = 'RESERVERAD'; c.font = bpy.data.fonts.load('/home/claude/reel/cafe/font/tal.ttf'); c.size = 1.62; c.extrude = .02; c.align_x = 'CENTER'; o = lagg(bpy.data.objects.new('t', c), mat('text', '#8E1F33', .6)); o.rotation_euler = (rad(69), 0, 0); o.location = (0, -1.42, 2.15)
    for z, y in ((.75, -1.88), (4.35, -.5)): l = lada(8.6, .05, .1, .02, mat('linje', '#D8A94A', .5), (0, 0, 0)); l.rotation_euler = (rad(-21), 0, 0); l.location = (0, y, z)
def mynt():
    M = mat('guld', '#F0B73A', .26, .5, metal=1); svarv(mjuk([(0, .02), (1.6, .02), (1.72, .1), (1.72, .32), (1.62, .42), (1.42, .42), (1.36, .34), (0, .34)], 5), M)
    platta([((.95 if i % 2 == 0 else .42) * math.sin(math.pi * i / 5), (.95 if i % 2 == 0 else .42) * math.cos(math.pi * i / 5)) for i in range(10)], .33, .12, mat('stjarna', '#FFE08A', .3, .5, metal=1), .03)
ALLA = dict(
 tallrik=(tallrik, 20, 17, 1.5, -.5, .8), klocka0=(klocka, 18, 16, 2, -.8, 2), klocka1=(lambda: klocka(1), 18, 16, 2, -.8, 2), tarta=(tarta, 26, 24, 3.5, -1, 4), ljus=(ljus, 22, 22, 4, -1.5, 4), cloche=(cloche, 26, 22, 3, -1, 3.5), pasta=(pasta, 21, 18, 1.5, -.5, 1.6), pizza=(pizza, 20, 17, 1.5, -.5, 1), soppa=(soppa, 20, 18, 2, -.5, 2), sallad=(sallad, 20, 18, 1.5, -.5, 1.4),
 gaffel=(gaffel, 6, 17, .5, 0, .2), kniv=(kniv, 6, 17, .5, 0, .2), kvarn=(kvarn, 22, 22, 5, -2, 5), skylt=(skylt, 20, 14, 2.5, -1, 2.4), mynt=(mynt, 6, 5, .4, 0, .2),
 t184=(lambda: siffra('184', '#FFF8EA', '#8E1F33', 11, 3.2, mellan=1.0), 36, 21, 4, -1, 4), tio=(lambda: siffra('10 $', '#FFD25A', '#9A5E10', 12, 3.4, mellan=1.0), 50, 24, 4, -1, 4.5), noll=(lambda: siffra('0 $', '#FFF8EA', '#5A5148', 12, 3.4, mellan=1.0), 40, 24, 4, -1, 4.5), ord=(lambda: siffra('TISDAG', '#D3F05E', '#7C9E22', 8, 2.6, mellan=1.0), 48, 16, 3.5, -1, 3))
if __name__ == '__main__': kor(ALLA, '/home/claude/reel/rest3d/sp/', ('klocka1',))
