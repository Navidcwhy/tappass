import sys; sys.path.insert(0,'../bord')
from ljudmotor import *
import random
# chords: k = plucked, c = held, r = bass root, f = the other bass note. F D7 G7 C7 is the turn that every 1920s dance band played
CH=dict(F='{k:[60,65,69,72],c:[57,60,65,69],r:41,f:36}',D='{k:[60,62,66,69],c:[57,60,66,69],r:38,f:45}',G='{k:[59,62,65,67],c:[55,59,62,65],r:43,f:38}',C='{k:[58,60,64,67],c:[55,58,60,64],r:36,f:43}',
 d='{k:[62,65,69,74],c:[57,62,65,69],r:38,f:45}',b='{k:[62,65,70,74],c:[58,62,65,70],r:34,f:41}',g='{k:[62,67,70,74],c:[55,58,62,67],r:43,f:38}',a='{k:[61,64,67,73],c:[57,61,64,67],r:45,f:40}')
H=1.2; nb=int(T['dur']/H)+4; va=st['vard']; blo=o('vard','blomsterhandlarna')-.47; hem=int((T['dur']-2.6)/2.4)
seq=['dbga'[i%4] if va-.1<=i*H+.3<blo-.2 else 'FDGC'[i%4] for i in range(nb)]
data='const BAR=['+','.join(CH[x] for x in seq)+'];\n'
B_=lambda t:int(t/2.4)
MUS="""
const tva = f => [0, 1].forEach(f);
// the tune climbs F, F sharp, G: heard as a clarinet in 1925, a music box in 1944 and vibes today
const LAT = [[[0,77,2.6],[3,81,2.6],[6,79,1],[7,77,1],[8,78,2.6],[11,81,2.6],[14,78,1.6]], [[0,79,2.6],[3,83,2.6],[6,81,1],[7,79,1],[8,82,2.6],[11,79,1.6],[13,76,1],[14,72,1.6]], [[0,77,2.6],[3,81,2.6],[6,84,1.8],[8,86,2.6],[11,84,2.6],[14,81,1.6]], [[0,83,1.6],[2,79,1],[3,83,2.6],[6,86,1.6],[8,84,2.6],[11,82,1],[12,79,1.6],[14,76,1.6]]];
const lat = (p, b, v, ins = 'clarinet', u = 0, sw = 0) => p('lead', ins, LAT[b % 4].map(([s, m, d]) => [s, m + u, d * .92, s % 8 ? .8 : 1]), v, sw);
// 1925: tuba, ukulele, woodblock and brushes, swung
const tuba = (p, b, v) => tva(i => { const h = BAR[2 * b + i], q = BAR[2 * b + i + 1] || h, s = i * 8; p('bass', 'tuba', [[s, h.r, 1.7], [s + 4, h.f, 1.7, .85], [s + 7, q.r + (q.r > h.r ? -1 : 1), .8, .5]], v); });
const plonk = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'uke', [[s + 2, h.k, .8], [s + 6, h.k, .8, .9], [s + 3, h.k.slice(2), .5, .45], [s + 7, h.k.slice(2), .5, .4]], v, W); });
const charl = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'brass', [[s, h.c, 1.2], [s + 3, h.c, 1.8, .9]], v); });
const jazz = (hit, v) => { hit('brush', 'x.xxx.xxx.xxx.xx', v * .8, W); hit('kick', 'x...x...x...x...', v * .7); hit('snap', '..x...x...x...x.', v * .55); hit('woodblock', 'X..X....X..X....', v * .75, W); };
// 1944: a music box over strings
const dosa = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k; p('lead', 'box', [[s, k[3] + 12, 3], [s + 2, k[1] + 12, 2, .6], [s + 3, k[2] + 12, 2, .7], [s + 5, k[1] + 12, 2, .55], [s + 6, k[2] + 12, 2, .65]], v); });
const strak = (p, b, v) => tva(i => p('pad', 'strings', [[i * 8, BAR[2 * b + i].c, 7.8]], v));
// today: the same turn over a four-on-the-floor beat
const bas = (p, b, v) => tva(i => { const h = BAR[2 * b + i], q = BAR[2 * b + i + 1] || h, s = i * 8; p('bass', 'ebass', [[s, h.r, 1.8], [s + 3, h.r + 12, .9, .7], [s + 4, h.f, 1.4, .8], [s + 6, h.r + 12, .8, .7], [s + 7, q.r + (q.r > h.r ? -1 : 1), .8, .55]], v); });
const tra = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'marimba', [[s + 2, h.k, .9], [s + 3, h.k.slice(1), .7, .55], [s + 6, h.k, .9, .9], [s + 7, h.k.slice(2), .7, .5]], v); });
const matta = (p, b, v, ins = 'organ') => tva(i => p('pad', ins, [[i * 8, BAR[2 * b + i].c, 7.6]], v));
const nu = (hit, v) => { hit('kick', 'X...X...X...X..x', v * 1.05); hit('clap', '....X.......X...', v * .72); hit('hat', '..x...x...x...x.', v * .6); hit('shaker', 'xoxoxoxoxoxoxoxo', v * .4); };
const smyg = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k; p('bass', 'upright', [[s, h.r, 1.4], [s + 6, h.f, 1.2, .7]], v); p('lead', 'pizz', [[s + 1, k[1] + 12, .6, .8], [s + 3, k[2] + 12, .6, .7], [s + 4, k[3] + 12, .8], [s + 6, k[1] + 12, .6, .6]], v * .85); });
play('start', (b, p, hit) => { tuba(p, b, .8); plonk(p, b, .5); jazz(hit, .62); if (b) lat(p, b - 1, .42, 'clarinet', 0, W); else p('lead', 'clarinet', [[0, 65, .8], [1, 69, .8], [2, 72, .8], [3, 77, 4.5], [8, 78, 2.6], [11, 81, 2.6], [14, 78, 1.6]], .46, W); });
play('nejlika', (b, p, hit) => { if (b < %MEN%) { smyg(p, b, .72); plonk(p, b, .22); hit('tick', 'x...x...x...x...', .2); lat(p, b, .26, 'celesta', 0, W); } else { tuba(p, b, .78); plonk(p, b, .46); jazz(hit, .5); lat(p, b, .3, 'clarinet', 0, W); } });
play('krig', (b, p, hit) => { tuba(p, b, .86); plonk(p, b, .5); jazz(hit, .68); charl(p, b, .22); lat(p, b, .4, 'clarinet', 0, W); });
play('vard', (b, p, hit) => { if (b * 2.4 < %BLO% - 1.4) { strak(p, b, .36); dosa(p, b, .42); hit('tock', 'x.......x.......', .2); } else { tuba(p, b, .85); plonk(p, b, .5); jazz(hit, .66); charl(p, b, .26); lat(p, b, .4, 'clarinet', 0, W); } });
play('idag', (b, p, hit) => { bas(p, b, .72); tra(p, b, .46); matta(p, b, .13); nu(hit, .56); lat(p, b, .36, 'vibes'); if (b % 2) lat(p, b, .13, 'glock', 12); });
play('torsdag', (b, p, hit) => { if (b < %NV%) return; if (b < %FO%) { smyg(p, b, .6); hit('tick', 'x..x..x.x..x..x.', .24); } else { bas(p, b, .62); tra(p, b, .42); matta(p, b, .14, 'strings'); lat(p, b, .3, 'vibes'); hit('kick', 'X...X...X...X...', .48); hit('shaker', 'xoxoxoxoxoxoxoxo', .22); hit('snap', '....x.......x...', .36); } });
play('mobil', (b, p, hit) => { bas(p, b, .74); tra(p, b, .5); matta(p, b, .14); nu(hit, .6); lat(p, b, .38, 'vibes'); lat(p, b, .13, 'glock', 12); });
play('slut', (b, p, hit) => { if (b < %HEM%) { bas(p, b, .74); tra(p, b, .5); matta(p, b, .14); nu(hit, .58); lat(p, b, .36, 'vibes'); lat(p, b, .2, 'clarinet'); } else if (b === %HEM%) { p('keys', 'marimba', [[0, [60, 65, 69, 72, 77], 4]], .6); p('lead', 'vibes', [[0, [72, 77, 81, 84], 12]], .5); matta(p, b, .1); p('bass', 'ebass', [[0, 41, 8]], .8); hit('kick', 'X...............', .7); hit('clap', 'X...............', .5); } });
"""
for k,v in dict(MEN=round((o('nejlika','men')-.06)/2.4),BLO='%.2f'%blo,NV=round((o('torsdag','nästan')-.06)/2.4),FO=round((o('torsdag','förgyller')-.1)/2.4),HEM=hem).items(): MUS=MUS.replace('%'+k+'%',str(v))
# effects at the moments where film.js moves something (the same times as in tider() there)
class Q: pass
z=Q(); z.__dict__.update(gr=o('start','greps')+.05,pol=o('start','polisen'),hon=o('start','hon')-.02,sto=o('start','stoppa')-.05,blm=o('start','blommor'),va=o('nejlika','varför')-.04,den=o('nejlika','den')-.05,nej=o('nejlika','nejlikan'),eg=o('nejlika','hennes'),mam=o('nejlika','mammas')-.16,men=o('nejlika','men')-.06,maj=o('nejlika','maj'),ho=o('nejlika','höjde')+.07,pr=o('nejlika','priset')-.04,
 da=o('krig','då')-.04,slu=o('krig','sluta')+.06,kop=o('krig','köpa')+.04,hk=o('krig','hon',2)-.06,ba=o('krig','banditer')-.02,pi=o('krig','pirater')-.16,te=o('krig','termiter')+.06,va2=va,ni=o('vard','nitton')-.08,ar=o('vard','är')-.04,gis=o('vard','gissa')-.06,blo=blo,id=st['idag'],mo=o('idag','mors'),sta=o('idag','största'),tv=o('idag','tvåan')-.14,hj=o('idag','hjärtans')-.05,ds=o('idag','då')-.06,nas=o('idag','nästan'),pa=o('idag','på')-.05,dag=o('idag','dag',4)-.06,
 me=st['torsdag'],nv=o('torsdag','nästan')-.06,bl=o('torsdag','blommor'),fo=o('torsdag','förgyller'),de=o('torsdag','de')-.05,an=o('torsdag','anledning')-.1,mob=st['mobil'],buk=o('mobil','bukett'),dn=o('mobil','den')-.05,sj=o('mobil','sjätte'),bj=o('mobil','bjuder')-.1)
R_=random.Random(5); U=R_.uniform; SK=[65,67,69,72,74,77,79,81,84,86,89,91]
kam=lambda t,v=1:[(t,'click',.8*v,0),(t+.02,'pop',.35*v,0),(t+.05,'metal',.1*v,84)]
FX=[(0,'thump',.5,0)]+kam(.6,.9)+kam(z.gr+.03,.7)+kam(z.pol,.8)+[(z.gr,'thump',1.15,0),(z.gr,'impact',.3,0),(z.gr+.17,'thump',1.05,0),(z.gr+.2,'whistle',.14,0),(z.pol,'thump',.6,0)]
FX+=[(z.hon-.2,'whoosh',.45,0)]+[(z.hon+.05+i*.14,'thump',.28,0) for i in range(3)]+[(z.sto,'thump',1.05,0),(z.sto,'boing',.2,62),(z.sto+.02,'puff',.35,0)]+[(z.sto+.05+.5*R_.random(),'pop',U(.1,.22),0) for _ in range(9)]+[(z.blm+.05+.4*R_.random(),'pop',U(.08,.16),0) for _ in range(5)]
FX+=[(z.va-.24,'whoosh',.4,0),(z.va+.12,'thump',1.1,0),(z.va+.12,'boom',.35,0),(z.nej+.1,'shimmer',.2,86)]+[(z.eg+.05*i,'ping',.13,SK[(i*2)%12]) for i in range(18)]+[(z.eg+.035*i,'pop',.09,0) for i in range(26)]+[(z.mam,'ding',.32,81),(z.mam+.02,'thump',.4,0),(z.mam+.35,'ding',.18,86)]
FX+=[(z.men-.2,'whoosh',.42,0),(z.men+.22,'pop',.3,0),(z.maj-.1,'thump',.45,0),(z.maj-.1,'page',.35,0)]+[(z.ho-.05+(i+.5)*(z.pr+.35-z.ho)/23,'click',.3,0) for i in range(23)]+[(z.ho-.05+(i+.5)*(z.pr+.35-z.ho)/23,'ping',.12+.004*i,60+i) for i in range(23)]
FX+=[(z.da-.2+i*(z.slu-z.da+.2)/3.5,'thump',.3,0) for i in range(1,4)]+[(z.slu,'thump',1.2,0),(z.slu,'impact',.34,0),(z.slu+.03,'coins',.5,0),(z.slu+.35,'coins',.3,0)]+[(z.slu+.1+.7*R_.random()**1.2,'metal',U(.05,.13),66+R_.randrange(18)) for _ in range(20)]+[(z.kop,'thump',.35,0)]
FX+=[(z.hk-.2,'whoosh',.42,0)]+[(z.hk+.14+i*.12,'thump',.55,0) for i in range(3)]+[(z.hk+.14+i*.12,'page',.3,0) for i in range(3)]+[x for i,t in enumerate((z.ba,z.pi,z.te)) for x in ((t-.02,'puff',.55,0),(t,'thump',.75,0),(t+.04,'boing',.2,[60,64,67][i]))]
FX+=[(z.va2-.2,'whoosh',.35,0),(z.va2-.02,'portal',.35,0)]+[(z.va2+.06+(z.ar-.38-z.va2)*(i/18)**.95,'tick',.34,0) for i in range(19)]+[(z.ar-.3,'bell',.36,74),(z.ar-.12,'click',.5,0),(z.ar+.25,'creak',.16,66),(z.gis+.16,'thump',.55,0),(z.gis+.14,'page',.5,0),(z.blo-.14,'swipe',.3,0)]+[(z.blo+i*.11,'thump',1.0-.1*i,0) for i in range(3)]+[(z.blo+.18,'thump',.7,0),(z.blo+.32,'coins',.4,0),(z.blo+.36,'boing',.22,69)]+[(z.blo+.1+.6*R_.random(),'pop',U(.08,.16),0) for _ in range(8)]
FX+=[(z.id-.2,'whoosh',.42,0),(z.mo,'pop',.4,0),(z.sta,'thump',1.15,0),(z.sta,'boom',.3,0),(z.sta+.04,'success',.42,77),(z.sta+.02,'puff',.3,0),(z.hj,'thump',.95,0),(z.hj+.03,'pop',.35,0),(z.ds-.2,'whoosh',.42,0)]+[(z.nas-.3+d*.036,'pop',.17,0) for d in range(1,29)]+[(z.nas-.3+d*.036,'ping',.08,SK[(d-1)%12]-(0 if d<13 else 0)) for d in range(1,29,2)]
FX+=[(z.pa-.02,'whoosh',.4,0),(z.pa+.12,'riser',.14,0)]+[(z.pa+.5+.02*i,'pop',.12,0) for i in range(12)]+[(z.dag,'thump',1.0,0),(z.dag,'boom',.3,0),(z.dag+.16,'success',.38,79),(z.dag+.02,'puff',.22,0)]
FX+=[(z.me-.18,'whoosh',.26,0),(z.me+.3,'wind',.42,0)]+[(z.me+.15+i*.6,'tock',.34 if i%2 else .26,0) for i in range(3)]+[(z.nv-.12,'drop',.3,72)]+[(z.nv+.12+.55*R_.random(),'click',U(.08,.2),0) for _ in range(44)]+[(z.bl-.1+i*.024,'pop',.1,0) for i in range(24)]+[(z.bl-.1+i*.048,'ping',.1,SK[i%12]) for i in range(12)]+[(z.fo-.06,'shimmer',.32,84),(z.fo,'swell',.2,0),(z.fo+.12,'pop',.3,0),(z.an-.14,'swipe',.3,0),(z.an,'thump',1.25,0),(z.an,'boom',.5,0),(z.an+.03,'success',.24,77)]
ti=[z.mob+.42+(z.buk+.1-z.mob-.42)*i/4 for i in range(5)]
FX+=[(z.mob-.2,'whoosh',.42,0),(z.mob+.16,'thump',.55,0)]+[x for i,t in enumerate(ti) for x in ((t,'thump',.55,0),(t,'click',.4,0),(t+.01,'ping',.24,[72,74,77,79,81][i]))]+[(z.sj+.02,'thump',1.0,0),(z.sj+.02,'click',.6,0),(z.sj+.05,'ding',.34,84),(z.bj-.24,'swipe',.28,0),(z.bj+.02,'thump',1.25,0),(z.bj+.02,'boom',.55,0),(z.bj+.04,'success',.46,77),(z.bj+.03,'puff',.35,0)]
a=st['slut']; ta=o('slut','tappass')+.05; ko=o('slut','bukett')+.05; sk=o('slut','skickar')
FX+=[(a-.2,'whoosh',.3,0),(ta,'thump',1,0),(ta,'boom',.4,0),(o('slut','kommentera')-.25,'whoosh',.25,0),(ko,'thump',.8,0),(ko,'boom',.2,0),(sk-.05,'cloth',.3,0),(sk+.12,'notify',.5,77)]
if __name__=='__main__':
    print('tyst %.2f-%.2f %.2f-%.2f %.2f-%.2f'%(z.va-.34,z.va+.1,z.blo-.34,z.blo,z.me-.12,z.nv+.05)); kor('blom3d',data,MUS,FX,lagen=sys.argv[1:] or ('alla','musik','fx'))
