import sys; sys.path.insert(0,'../bord')
from ljudmotor import *
import random
# chords: k = plucked, c = held, r = bass root, f = the other bass note, u = steps up from the first key, m = which half bar of the tune
CH=dict(F=([60,65,69,72],[57,60,65,69],41,36),d=([62,65,69,74],[57,62,65,69],38,45),b=([62,65,70,74],[58,62,65,70],34,41),C=([60,64,67,70],[55,58,60,64],36,43),g=([62,67,70,74],[55,58,62,67],43,38),a=([61,64,67,73],[57,61,64,67],45,40))
H=1.2; nb=int(T['dur']/H)+4
MIN,DUR='daaadgad','FdbCFdgC'          # the doctor's tune in D minor, the salon's in F; the stair lifts it two steps with every block
I0=12; I1=round((o('trappan','av')-.17)/H); I2=round((o('trappan','och')-.12)/H)
def halv(i):
    if i<8: x,m,u=MIN[i],8+i,0
    elif i<I0: x,m,u=[('d',8,0),('a',11,0),('b',2,0),('C',3,0)][i-8]
    elif i<I2: x,m,u=DUR[(i-I0)%8],(i-I0)%8,2*(i>=I1)
    else: x,m,u=DUR[(i-I2)%8],(i-I2)%8,4
    k,c,r,f=CH[x]; n=lambda y:y-12 if y>46 else y
    return '{k:%s,c:%s,r:%d,f:%d,u:%d,m:%d}'%([y+u for y in k],[y+u for y in c],n(r+u),n(f+u),u,m)
data='const BAR=['+','.join(halv(i) for i in range(nb))+'];\n'
hem=int((T['dur']-2.6)/2.4)
MUS="""
const tva = f => [0, 1].forEach(f);
// 0-7: a run of three like the strokes of a file, answered by a long note. 8-15: the same run in minor, down where a bassoon lives
const MEL = [[[0,69,.9],[1,72,.9],[2,74,1.6],[4,72,1.6],[6,69,.9],[7,72,.9]], [[0,77,3.4],[4,74,1.6],[6,72,1.6]], [[0,74,.9],[1,77,.9],[2,79,1.6],[4,77,1.6],[6,74,.9],[7,77,.9]], [[0,79,3.4],[4,76,1.6],[6,72,1.6]], [[0,69,.9],[1,72,.9],[2,74,1.6],[4,72,1.6],[6,77,.9],[7,79,.9]], [[0,81,3.4],[4,77,1.6],[6,74,1.6]], [[0,74,.9],[1,77,.9],[2,79,1.6],[4,82,1.6],[6,81,.9],[7,79,.9]], [[0,79,2.4],[3,76,.9],[4,77,3.4]],
 [[0,50,.8],[1,53,.8],[2,57,1.2],[4,56,1.4],[6,57,.8],[7,53,.8]], [[0,52,3],[4,49,1.4],[6,52,1.4]], [[0,52,.8],[1,55,.8],[2,58,1.2],[4,57,1.4],[6,58,.8],[7,55,.8]], [[0,52,3],[4,49,1.4],[6,45,1.4]], [[0,50,.8],[1,53,.8],[2,57,1.2],[4,62,1.4],[6,60,.8],[7,57,.8]], [[0,58,3],[4,55,1.4],[6,58,1.4]], [[0,57,.8],[1,55,.8],[2,52,1.2],[4,49,1.4],[6,52,.8],[7,55,.8]], [[0,53,2.2],[3,52,.8],[4,50,3.2]]];
const lat = (p, b, v, ins, up = 0) => tva(i => { const h = BAR[2 * b + i]; p('lead', ins, MEL[h.m].map(([s, m, d]) => [s + i * 8, m + h.u + up, d, s ? .86 : 1]), v); });
// the doctor: upright bass, plucked strings between the beats, a clock of woodblock
const smyg = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('bass', 'upright', [[s, h.r, 1.5], [s + 4, h.f, 1.3, .75], [s + 7, h.r + 12, .5, .4]], v); });
const nyp = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'pizz', [[s + 2, h.k, .5], [s + 6, h.k, .5, .85], [s + 7, h.k.slice(2), .4, .4]], v); });
const ur = (hit, v) => { hit('woodblock', 'X...x...X...x...', v); hit('tock', '..x...x...x...x.', v * .7); };
// the salon: electric bass, marimba, electric piano, finger snaps
const bas = (p, b, v) => tva(i => { const h = BAR[2 * b + i], q = BAR[2 * b + i + 1] || h, s = i * 8; p('bass', 'ebass', [[s, h.r, 1.5], [s + 2, h.r + 12, .5, .55], [s + 3, h.r, .9, .75], [s + 5, h.r + 12, .7, .7], [s + 6, h.f, .9, .8], [s + 7, q.r + (q.r > h.r ? -1 : 1), .8, .55]], v); });
const tra = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'marimba', [[s, h.k.slice(1), .5, .55], [s + 2, h.k, .7], [s + 5, h.k, .8, .9], [s + 7, h.k.slice(2), .5, .5]], v); });
const pno = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'rhodes', [[s + 1, h.c, 1.3], [s + 4, h.c, 2.6, .8]], v); });
const matta = (p, b, v, ins = 'strings') => tva(i => p('pad', ins, [[i * 8, BAR[2 * b + i].c, 7.6]], v));
const nu = (hit, v) => { hit('kick', 'X..x..X...X..x..', v * 1.05); hit('snap', '....X.......X...', v * .95); hit('clap', '....x.......x...', v * .5); hit('hat', '..x...x...x...x.', v * .55); hit('shaker', 'xoxoxoxoxoxoxoxo', v * .38); };
play('start', (b, p, hit) => { smyg(p, b, .74); nyp(p, b, .42); ur(hit, .34); lat(p, b, .56, 'bassoon'); if (b >= 2) { lat(p, b, .3, 'clarinet', 24); hit('hat', 'xoxoxoxoxoxoxoxo', .22); hit('kick', 'x...x...x...x...', .4); } });
play('glomde', (b, p, hit) => { smyg(p, b, .74); nyp(p, b, .42); ur(hit, .34); lat(p, b, .54, 'bassoon'); lat(p, b, .28, 'clarinet', 24); hit('kick', 'x...x...x...x...', .4); });
play('varfor', (b, p, hit) => { if (b * 2.4 < %UN% - 1.4) { smyg(p, b, .62); lat(p, b, .3, 'celesta', 24); matta(p, b, .16); ur(hit, .24); } else { smyg(p, b, .66); nyp(p, b, .36); lat(p, b, .34, 'vibes'); lat(p, b, .12, 'glock', 12); hit('shaker', 'xoxoxoxoxoxoxoxo', .2); hit('snap', '....x.......x...', .3); } });
play('glipan', (b, p, hit) => { if (b * 2.4 < %ME% - 1.3) { bas(p, b, .7); tra(p, b, .44); pno(p, b, .2); nu(hit, .5); lat(p, b, .36, 'pan'); } else { tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k; p('lead', 'pizz', [[s, k[1] + 12, .6, .8], [s + 2, k[2] + 12, .6, .7], [s + 4, k[3] + 12, .6, .8], [s + 6, k[2] + 12, .6, .6]], .5); p('bass', 'upright', [[s, h.r, 1.2]], .6); }); ur(hit, .26); } });
play('hundra', (b, p, hit) => { bas(p, b, .66); nyp(p, b, .3); hit('kick', 'X..x..X...X..x..', .5); hit('shaker', 'xoxoxoxoxoxoxoxo', .24); hit('snap', '....X.......X...', .42); if (b * 2.4 > %FY% - 1.4) { lat(p, b, .32, 'pan'); tra(p, b, .3); } });
play('trappan', (b, p, hit) => { if (b < %B1%) { smyg(p, b, .64); lat(p, b, .24, 'celesta', 12); ur(hit, .28); } else { bas(p, b, .72); tra(p, b, .46); pno(p, b, .2); nu(hit, .56); lat(p, b, .36, 'pan'); if (b >= %B2%) { lat(p, b, .13, 'glock', 12); matta(p, b, .13); } } });
play('vinn', (b, p, hit) => { bas(p, b, .72); pno(p, b, .26); matta(p, b, .16); lat(p, b, .32, 'vibes'); hit('kick', 'X...X...X...X...', .56); hit('clap', '....X.......X...', .4); hit('snap', '....X.......X...', .4); hit('hat', '..x...x...x...x.', .3); if (b * 2.4 > %SA% - 1.3) { lat(p, b, .3, 'pan'); tra(p, b, .42); } });
play('mobil', (b, p, hit) => { bas(p, b, .74); tra(p, b, .48); pno(p, b, .2); nu(hit, .6); matta(p, b, .11); lat(p, b, .4, 'pan'); lat(p, b, .13, 'glock', 12); });
play('slut', (b, p, hit) => { if (b < %HEM%) { bas(p, b, .74); tra(p, b, .48); pno(p, b, .2); nu(hit, .58); lat(p, b, .36, 'pan'); lat(p, b, .2, 'vibes'); } else if (b === %HEM%) { p('keys', 'marimba', [[0, [64, 69, 73, 76, 81], 4]], .6); p('lead', 'pan', [[0, [76, 81, 85, 88], 10]], .42); p('lead', 'vibes', [[0, [76, 81, 85], 12]], .4); matta(p, b, .1); p('bass', 'ebass', [[0, 45, 8]], .8); hit('kick', 'X...............', .7); hit('snap', 'X...............', .5); hit('clap', 'X...............', .4); } });
"""
for k,v in dict(UN='%.2f'%o('varfor','ungefär'),ME='%.2f'%o('glipan','men'),FY='%.2f'%o('hundra','fyrtiofem'),B1=I1//2,B2=-(-I2//2),SA='%.2f'%o('vinn','så'),HEM=hem).items(): MUS=MUS.replace('%'+k+'%',str(v))
# effects at the moments where film.js moves something (the same times as in tider() there)
class Q: pass
z=Q(); s_=lambda n:st[n]
z.__dict__.update(tum=o('start','tumnagel')-.04,man=o('start','varje')-.16,tf=o('start','i',2)-.03,tr=o('start','trettiofem'),gl=st['glomde'],tva=o('glomde','två')-.02,gan=o('glomde','gånger')-.02,va=o('varfor','varför')-.04,sv=o('varfor','svaret')-.04,un=o('varfor','ungefär')-.04,mm=o('varfor','millimeter')-.02,vt=o('varfor','var')-.04,dg=o('varfor','dag')-.02,
 fi=st['glipan'],ef=o('glipan','efter')-.03,gp=o('glipan','glipan')-.02,tm=o('glipan','två')-.1,da=o('glipan','då')-.03,bo=o('glipan','boka')-.03,me=o('glipan','men')-.03,ve=o('glipan','vem')-.02,hu=st['hundra'],hun=o('hundra','hundra')-.04,fy=o('hundra','fyrtiofem')-.02,tb=o('hundra','tillbaka')-.03,
 b1=o('trappan','av')-.17,sju=o('trappan','sju')-.02,tre=o('trappan','tredje')-.03,b2=o('trappan','och')-.12,at=o('trappan','åtta')-.02,fj=o('trappan','fjärde')-.03,vi=st['vinn'],bs=o('vinn','besöket')-.02,nag=o('vinn','något')-.02,re=o('vinn','redan')-.02,mo=st['mobil'],t1=o('mobil','varje')+.01,t2=o('mobil','andra')-.06)
R_=random.Random(8); U=R_.uniform; SK=[65,67,69,72,74,77,79,81,84,86,89,91]
def tid(f,a,b,v):   # when a rising function passes v
    for _ in range(40): m=(a+b)/2; a,b=(m,b) if f(m)<v else (a,m)
    return a
io=lambda u:0 if u<=0 else 1 if u>=1 else 4*u**3 if u<.5 else 1-(-2*u+2)**3/2
seg=lambda t,a,b:min(1,max(0,(t-a)/(b-a)))
# the file: one stroke forth and one back
FX=[(i*.15,'cloth',.42 if i%2==0 else .3,0) for i in range(int(z.man/.15))]+[(i*.15,'creak',.05,72 if i%2 else 69) for i in range(0,int(z.man/.15),2)]+[(z.man+i*.1177,'cloth',.3 if i%2==0 else .2,0) for i in range(int((z.gl-.2-z.man)/.1177))]
FX+=[(z.tum-.08,'whoosh',.5,0),(z.tum+.22,'thump',1.1,0),(z.tum+.22,'boom',.4,0),(z.tum+.26,'boing',.2,57)]
FX+=[x for i in range(5) for x in ((z.man+i*.235,'click',.5,0),(z.man+i*.235,'page',.3,0),(z.man+i*.235,'ping',.16,[74,77,79,81,84][i]))]
FX+=[(tid(lambda t:35*io(seg(t,z.tf,z.tr+.95)),z.tf,z.tr+.95,n+.5),'tick',.3,0) for n in range(35)]+[(z.tr+.14,'puff',.45,0),(z.tr+.14,'pop',.35,0),(z.tr+.62,'puff',.5,0),(z.tr+.62,'pop',.4,0),(z.tr+.95,'bell',.3,74)]
FX+=[(z.gl-.2,'whoosh',.42,0),(z.gl+.2,'thump',.4,0)]+[(z.gl-.03+i/40*.85,'tick',.3,0) for i in range(40)]+[(z.gl-.03+i/14*.85,'ping',.1,SK[i%12]) for i in range(14)]+[x for t in (z.tva,z.gan) for x in ((t,'thump',.95,0),(t+.01,'error',.2,52),(t,'click',.4,0))]+[(z.gan+.28,'thump',.85,0),(z.gan+.34,'boing',.24,60),(z.gan+.56,'pop',.3,0)]
FX+=[(z.va-.26,'whoosh',.42,0),(z.va+.02,'thump',1.15,0),(z.va+.02,'boom',.4,0),(z.va+.1,'boing',.2,62),(z.sv-.1,'whoosh',.24,0),(z.sv,'pop',.45,0),(z.sv+.02,'ding',.34,81),(z.sv+.3,'thump',.45,0),(z.sv+.32,'click',.35,0)]+[(tid(lambda t:10*io(seg(t,z.un+.1,z.mm+.45)),z.un,z.mm+.45,n-.5),'tock',.34,0) for n in range(1,11)]+[(z.mm+.02,'pop',.3,0),(z.dg+.12,'tock',.5,0),(z.dg+.12,'ding',.22,79),(z.dg+.48,'tock',.5,0),(z.dg+.48,'ding',.22,84)]
FX+=[(z.fi-.2,'whoosh',.42,0)]+[x for j in range(3) for x in ((z.fi+.3+j*.1,'glass',.26,[76,79,83][j]),(z.fi+.3+j*.1,'thump',.4,0))]+[(z.ef+.1+(z.gp-z.ef-.05)*(n+.5)/21,'tick',.3,0) for n in range(21)]+[(z.gp+.02,'pop',.3,0),(z.tm+.0,'whoosh',.3,0),(z.tm+.2,'thump',.7,0),(z.tm+.22,'ding',.24,76),(z.da+.06,'whoosh',.22,0),(z.bo,'notify',.24,77)]
FX+=[(z.me-.2,'whoosh',.42,0)]+[(z.me+.08+i*.07,'thump',.75,0) for i in range(3)]+[(z.me+.08+i*.07,'boing',.09,[57,60,64][i]) for i in range(3)]+[(z.ve+.02,'pop',.4,0),(z.ve+.03,'thump',.4,0),(z.ve+.05,'boing',.2,67)]
FX+=[(z.hu-.04,'whoosh',.42,0)]+[(z.hu+.12+.4*R_.random(),'click',U(.08,.2),0) for _ in range(46)]+[(z.hu+.12+.4*R_.random(),'step',U(.1,.2),0) for _ in range(20)]+[(z.hun,'pop',.3,0)]+[(z.fy-.12+n*.012*1.6,'pop',.1,0) for n in range(28)]+[(z.fy-.1+n*.03,'ping',.11,60+n) for n in range(18)]+[(z.fy+.26+.5*R_.random(),'step',U(.1,.2),0) for _ in range(18)]+[(z.fy+.02,'thump',.5,0),(z.tb,'fall',.12,72)]+[(z.tb+.9*R_.random(),'step',U(.08,.18),0) for _ in range(34)]
FX+=[(z.b1-.3,'fall',.2,67),(z.b1,'thump',1.25,0),(z.b1,'boom',.55,0),(z.b1,'impact',.24,0),(z.b1+.02,'puff',.35,0)]+[(z.sju-.06+n*.015,'pop',.1,0) for n in range(32)]+[(z.sju-.04+n*.03,'ping',.11,64+n) for n in range(16)]+[(z.tre+.1+.7*R_.random(),'step',U(.08,.18),0) for _ in range(14)]
FX+=[(z.b2-.3,'fall',.2,71),(z.b2,'thump',1.25,0),(z.b2,'boom',.55,0),(z.b2,'impact',.24,0),(z.b2+.02,'puff',.35,0)]+[(z.at-.06+n*.018,'pop',.1,0) for n in range(25)]+[(z.at-.04+n*.032,'ping',.11,68+n) for n in range(14)]+[(z.at+.38,'success',.36,81),(z.at+.36,'puff',.25,0)]+[(z.fj+.05+.6*R_.random(),'step',U(.08,.16),0) for _ in range(8)]
FX+=[(z.vi+.02+.5*R_.random(),'click',U(.1,.22),0) for _ in range(14)]+[(z.vi+.5+i*.21,'boing',.06,[60,64,62,67,65,69,64,60,67][i]) for i in range(9)]+[(z.bs,'thump',.7,0),(z.bs,'shimmer',.22,85),(z.nag,'thump',1.25,0),(z.nag,'boom',.55,0),(z.nag+.02,'puff',.4,0),(z.nag+.06,'chime',.2,81)]+[x for m in range(6) for x in ((z.re-.06+m*.1,'pop',.3,0),(z.re-.06+m*.1,'ping',.2,[69,73,76,78,81,85][m]),(z.re+.54+m*.1,'step',.3,0))]
FX+=[(z.mo-.2,'whoosh',.42,0)]+[(z.mo+.18+i*.07,'glass',.2,[76,79,81,83,86][i]) for i in range(5)]+[(z.mo+.16,'thump',.6,0)]+[(z.t1,'thump',1.0,0),(z.t1,'click',.6,0),(z.t1+.03,'ding',.32,81),(z.t2,'thump',1.0,0),(z.t2,'click',.6,0),(z.t2+.03,'ding',.34,85),(z.t2+.1,'swipe',.26,0),(z.t2+.24,'thump',1.1,0),(z.t2+.24,'boom',.45,0),(z.t2+.26,'success',.44,81),(z.t2+.24,'puff',.35,0),(z.t2+.4,'shimmer',.2,88)]
a=st['slut']; ta=o('slut','tappass')+.05; ko=o('slut','naglar')+.05; sk=o('slut','skickar')
FX+=[(a-.2,'whoosh',.3,0),(ta,'thump',1,0),(ta,'boom',.4,0),(o('slut','kommentera')-.25,'whoosh',.25,0),(ko,'thump',.8,0),(ko,'boom',.2,0),(sk-.05,'cloth',.3,0),(sk+.12,'notify',.5,81)]
FX=[x for x in FX if x[0]>=0]
if __name__=='__main__':
    print('halvtakter',I0,I1,I2,'tyst %.2f-%.2f %.2f-%.2f %.2f-%.2f %.2f-%.2f'%(z.va-.36,z.va+.02,z.un-.34,z.un,z.me-.24,z.me+.06,z.nag-.22,z.nag)); kor('naglar3d',data,MUS,FX,lagen=sys.argv[1:] or ('alla','musik','fx'))
