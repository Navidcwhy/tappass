import sys; sys.path.insert(0,'../bord')
from ljudmotor import *
import random
# chords: k = plucked, c = held, r = bass root, f = the other bass note. d and c are bare fifths for the old dance
CH=dict(d='{k:[62,69,74,69],c:[57,62,69],r:38,f:45}',c='{k:[60,67,72,67],c:[55,60,67],r:36,f:43}',m='{k:[60,62,65,69],c:[57,60,65,69],r:38,f:33}',G='{k:[59,62,65,67],c:[55,59,62,67],r:31,f:38}',C='{k:[60,64,67,72],c:[55,60,64,67],r:36,f:31}',F='{k:[60,65,69,72],c:[57,60,65,69],r:29,f:36}')
H=1.2; nb=int(T['dur']/H)+4; stu=st['studie']; ga=o('studie','gått')-.04; mob=st['mobil']; hem=int((T['dur']-2.6)/2.4); seq=[]
for i in range(nb):
    t=i*H+.3; b=i//2
    seq.append((['d','d'],['d','c'],['d','c'],['d','d'])[b%4][i%2] if t<stu else 'mmGG'[i%4] if t<ga-.6 else 'FCGm'[i%4])
data='const BAR=['+','.join(CH[x] for x in seq)+'];\n'
de=o('regel','de')-.1; B_=lambda t:int(t/2.4)
MUS="""
const tva = f => [0, 1].forEach(f);
// the old dance: a recorder over a drone, lute and drums in three-three-two
const LAT = [[[0,74,3],[3,77,3],[6,76,2],[8,74,3],[11,69,3],[14,72,2]], [[0,74,3],[3,76,3],[6,77,2],[8,79,3],[11,77,3],[14,76,2]], [[0,81,3],[3,79,3],[6,77,2],[8,76,3],[11,72,3],[14,76,2]], [[0,74,3],[3,76,1.5],[5,72,1],[6,74,2],[8,74,6]]];
const flojt = (p, b, v, ins = 'flute', u = 0) => p('lead', ins, LAT[b % 4].map(([s, m, d]) => [s, m + u, d * .9, s % 8 ? .8 : 1]), v);
const luta = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k; p('keys', 'harp', [[s, k[0], 2.4], [s + 2, k[1], 2, .7], [s + 3, k[2], 2, .85], [s + 5, k[1], 1.6, .65], [s + 6, k[2] + 3, 1.6, .75], [s + 7, k[1], 1, .5]], v); });
const bordun = (p, b, v) => { p('pad', 'strings', [[0, [50, 57], 15.4]], v); tva(i => { const h = BAR[2 * b + i], s = i * 8; p('bass', 'upright', [[s, h.r, 2.6], [s + 3, h.f, 2.4, .8], [s + 6, h.r + 12, 1.6, .7]], v * 1.6); }); };
const dans = (hit, v) => { hit('tom', 'X..x..x.X..x..x.', v * .9); hit('tamb', '..x...xo..x...xo', v * .62); hit('big', 'X.......x.......', v * .8); };
const klapp = (hit, v) => { hit('woodblock', 'x...x...x...x...', v); hit('tock', '..x...x...x...x.', v * .9); };
// today: bass, ukulele and brushes, with the same tune
const bom = (p, b, v) => tva(i => { const h = BAR[2 * b + i], q = BAR[2 * b + i + 1] || h, s = i * 8; p('bass', 'upright', [[s, h.r + (h.r < 31 ? 12 : 0), 2.6], [s + 3, h.f + (h.f < 31 ? 12 : 0), 2, .8], [s + 6, h.r + 12, 1.4, .8], [s + 7, q.r + 11, .8, .5]], v); });
const tjick = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'uke', [[s + 2, h.k, .9], [s + 4, h.k.slice(1), .7, .5], [s + 6, h.k, .9, .9], [s + 7, h.k.slice(2), .7, .5]], v); });
const lagg = (p, b, v, ins = 'pad') => tva(i => p('pad', ins, [[i * 8, BAR[2 * b + i].c, 7.6]], v));
const smyg = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k; p('bass', 'upright', [[s, h.r + (h.r < 31 ? 12 : 0), 1.4], [s + 6, h.f + (h.f < 31 ? 12 : 0), 1.2, .7]], v); p('lead', 'pizz', [[s + 1, k[1] + 12, .6, .8], [s + 3, k[2] + 12, .6, .7], [s + 4, k[3] + 12, .8], [s + 6, k[1] + 12, .6, .6]], v * .85); });
const sving = (hit, v) => { hit('brush', 'x.X.x.X.x.X.x.X.', v); hit('kick', 'X..x..X.X..x..X.', v * 1.05); hit('clap', '....x.......x...', v * .6); };
play('start', (b, p, hit) => { bordun(p, b, .34); luta(p, b, .5); flojt(p, b, .5); dans(hit, .6); klapp(hit, .55); });
play('straff', (b, p, hit) => { bordun(p, b, .4); luta(p, b, .5); flojt(p, b, .5); dans(hit, .72); });
play('bok', (b, p, hit) => { p('pad', 'strings', [[0, [50, 57, 62], 15.6]], .4); luta(p, b, .44); hit('tick', 'x...x...x...x...', .16); });
play('regel', (b, p, hit) => { if (b < %DE%) { smyg(p, b, .74); luta(p, b, .3); hit('tick', 'x..x..x.x..x..x.', .26); hit('snap', '....x.......x...', .3); } else { bordun(p, b, .36); luta(p, b, .5); flojt(p, b, .52); tjick(p, b, .34); dans(hit, .72); hit('clap', '....x.......x...', .3); } });
play('studie', (b, p, hit) => { if (b < %FO%) { lagg(p, b, .4, 'strings'); hit('tick', 'xxxxxxxxxxxxxxxx', .2); } else if (b < %GA%) { smyg(p, b, .78); lagg(p, b, .16); hit('tick', 'x..x..x.x..x..x.', .3); hit('snap', '....x.......x...', .36); if (b >= %LI%) { hit('kick', 'X..x..X.X..x..X.', .4); hit('brush', 'x.x.x.x.x.x.x.x.', .3); } } else { bom(p, b, .82); tjick(p, b, .5); lagg(p, b, .22); sving(hit, .52); flojt(p, b, .4, 'vibes'); } });
play('mobil', (b, p, hit) => { bom(p, b, .84); tjick(p, b, .54); lagg(p, b, .2); sving(hit, .56); flojt(p, b, .36, 'vibes'); if (b % 2) flojt(p, b, .16, 'glock', 12); });
play('slut', (b, p, hit) => { if (b < %HEM%) { bom(p, b, .84); tjick(p, b, .54); lagg(p, b, .18); sving(hit, .56); flojt(p, b, .4, 'vibes'); hit('tamb', '..x...x...x...x.', .24); } else if (b === %HEM%) { p('keys', 'uke', [[0, [60, 64, 67, 72], 4]], .6); p('lead', 'vibes', [[0, [72, 76, 79, 84], 12]], .5); lagg(p, b, .3); p('bass', 'upright', [[0, 36, 10]], .8); hit('kick', 'X...............', .7); hit('tamb', 'X...............', .4); } });
"""
for k,v in dict(DE=round(de/2.4),FO=B_(o('studie','forskare')),LI=B_(o('studie','men')),GA=round(ga/2.4),HEM=hem).items(): MUS=MUS.replace('%'+k+'%',str(v))
# effects at the moments where film.js moves something
q=dict(med=o('start','med')-.06,hans=o('start','hans')-.1,bro=o('start','brödet')-.04,lite=o('start','för')+.02,a2=st['straff'],sk=o('straff','skampålen')+.06,a3=o('straff','tredje')-.08,h1=o('straff','slog')+.06,h2=o('straff','sönder')+.12,och=o('straff','och')-.06,ald=o('straff','aldrig')+.02,bok=st['bok'],nej=o('bok','nej')+.02,det=o('bok','det')-.12,ar=o('bok','fjortonhundranitton')-.02,men=o('regel','men')-.1,sma=o('regel','smart')-.04,de=de,bet=o('regel','betalade')-.06,tolv=o('regel','tolv')+.04,tr=o('regel','tretton')+.06,stu=stu,fo=o('studie','forskare')-.08,ni=o('studie','nitton')-.05,li=o('studie','men')-.06,bo=o('studie','börjar')-.06,vad=o('studie','vad')-.08,ga=ga,klu=o('studie','kundklubb')-.04,mob=mob,t12=o('mobil','tolv')-.06,den=o('mobil','den')-.06,bul=o('mobil','bullen')+.04)
class Q: pass
z=Q(); z.__dict__.update(q); R_=random.Random(5)
FX=[(0,'thump',.8,0),(.01,'metal',.16,60)]+[(.25+i*.62,'creak',.2,70+i%3*3) for i in range(6)]+[(z.med-.18,'whoosh',.35,0),(z.med+.4,'thump',.5,0),(z.hans-.14,'whoosh',.45,0),(z.hans+.14,'metal',.3,72),(z.hans+.2,'thump',.5,0),(z.lite+.12,'swipe',.35,0),(z.lite+.26,'thump',.95,0),(z.lite+.28,'metal',.42,64),(z.lite+.46,'metal',.2,69)]
FX+=[(z.a2-.18,'whoosh',.45,0),(z.a2+.1,'thump',.5,0),(z.sk-.26,'swipe',.3,0),(z.sk,'puff',.7,0),(z.sk,'thump',.9,0),(z.sk+.16,'swipe',.3,0),(z.sk+.42,'puff',.6,0),(z.sk+.42,'thump',.7,0),(z.sk+1.0,'thump',.3,0)]
FX+=[(z.a3-.16,'whoosh',.42,0),(z.h1-.2,'swipe',.5,0),(z.h1,'thump',1.1,0),(z.h1,'metal',.34,55),(z.h1+.02,'boom',.3,0),(z.h2-.18,'swipe',.5,0),(z.h2,'impact',.45,0),(z.h2,'boom',.24,0),(z.h2,'thump',1.1,0),(z.h2+.05,'puff',.4,0)]+[(z.h2+.12+1.05*R_.random()**1.3,'click',.24*R_.uniform(.4,1),0) for _ in range(22)]+[(z.h2+.2+.9*R_.random(),'china',.1,60+R_.randrange(12)) for _ in range(9)]+[(z.ald-.2,'fall',.14,0),(z.ald+.14,'puff',.55,0),(z.ald+.14,'thump',.45,0)]
FX+=[(z.bok-.24,'whoosh',.36,0),(z.bok+.04,'thump',.3,0),(z.nej,'thump',.85,0),(z.nej,'boom',.2,0),(z.det,'page',.6,0),(z.det+.04,'creak',.24,64),(z.det+.5,'thump',.45,0),(z.ar,'bell',.34,74),(z.men+.14,'page',.75,0),(z.men+.4,'page',.4,0),(z.sma,'swipe',.32,0),(z.sma+.27,'swipe',.32,0)]
FX+=[(z.de-.2,'whoosh',.42,0),(z.de+.3,'thump',.6,0)]+[(z.bet+.1+i*(z.tolv-z.bet-.14)/11,'thump',.34,0) for i in range(12)]+[(z.bet+.1+i*(z.tolv-z.bet-.14)/11,'ping',.2,[62,64,65,67,69,71,72,74,76,77,79,81][i]) for i in range(12)]+[(z.tolv,'thump',.95,0),(z.tolv,'boom',.35,0),(z.tr,'thump',.5,0),(z.tr,'boom',.1,0),(z.tr+.42,'success',.5,74),(z.tr+.1,'thump',.2,0),(z.tr+.4,'shimmer',.3,86)]
FX+=[(z.stu-.04,'portal',.5,0),(z.stu+.02,'whoosh',.4,0),(z.stu+.2,'thump',.5,0),(z.stu+.5,'thump',.5,0),(z.stu+.8,'thump',.6,0),(z.fo+.02,'swipe',.3,0)]+[(z.stu+.06+1.1*(i/26)**.9,'tick',.3,0) for i in range(26)]+[(z.stu+1.18,'bell',.5,81),(z.stu+1.18,'thump',.8,0),(z.fo+.06,'thump',.95,0),(z.fo+.06,'metal',.12,76),(z.fo+.22,'thump',.95,0),(z.fo+.22,'metal',.12,79)]+[(z.ni-.4+1.5*R_.random(),'click',.2*R_.uniform(.5,1),0) for _ in range(46)]+[(z.ni-.38+1.5*i/16,'ping',.07,[62,65,69,74,67,71,74,79][i%8]) for i in range(16)]
D=(z.vad-.22-(z.bo-.12))/3
FX+=[(z.li+.06,'pop',.6,0),(z.li+.08,'ping',.36,81),(z.li+.16,'shimmer',.22,84)]+[(z.bo-.12+i*.1+(r+.5)*D,'ding',.2,[74,76,79][r]+[0,5][i]) for r in range(3) for i in range(2)]+[(z.bo+.34,'pop',.4,0),(z.bo+.46,'pop',.4,0),(z.vad-.16,'whoosh',.55,0),(z.vad+.1,'swell',.18,0),(z.vad+.34,'thump',.8,0),(z.vad+.36,'boing',.18,60),(z.ga+.02,'pop',.7,0),(z.ga+.12,'pop',.6,0),(z.ga+.05,'success',.5,76),(z.ga+.05,'puff',.4,0),(z.klu,'thump',.4,0),(z.klu+.03,'shimmer',.28,84)]
tap=z.t12+1.02
FX+=[(z.mob-.2,'whoosh',.45,0),(z.mob+.22,'thump',.65,0),(z.mob+.24,'page',.4,0),(z.t12+.2,'thump',.6,0)]+[(z.t12+.1+i*.068,'click',.26,0) for i in range(11)]+[(z.t12+.1+i*.068,'ping',.15,[62,64,65,67,69,71,72,74,76,77,79][i]) for i in range(11)]+[(tap,'thump',1.05,0),(tap,'click',.6,0),(tap+.03,'success',.42,81),(z.den-.08,'whoosh',.3,0),(z.bul,'thump',1.25,0),(z.bul,'boom',.6,0),(z.bul+.02,'puff',.4,0),(z.bul+.03,'success',.5,79)]
a=st['slut']; ta=o('slut','tappass')+.05; ko=o('slut','bulle')+.05; sk=o('slut','skickar')
FX+=[(a-.2,'whoosh',.3,0),(ta,'thump',1,0),(ta,'boom',.4,0),(o('slut','kommentera')-.25,'whoosh',.25,0),(ko,'thump',.8,0),(ko,'boom',.2,0),(sk-.05,'cloth',.3,0),(sk+.12,'notify',.5,76)]
if __name__=='__main__':
    print('tyst %.2f-%.2f %.2f-%.2f'%(o('regel','och')-.06,z.tr,z.vad-.04,z.ga)); kor('bageri3d',data,MUS,FX,lagen=sys.argv[1:] or ('alla','musik','fx'))
