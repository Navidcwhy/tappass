import sys; sys.path.insert(0,'../bord')
from ljudmotor import *
# chords: k = ukulele, c = held, r = bass root, f = the bass note on the other beat
CH=dict(C='{k:[60,64,67,69],c:[55,60,64,69],r:36,f:31}',A='{k:[61,64,67,69],c:[55,61,64,69],r:33,f:40}',D='{k:[60,62,65,69],c:[57,60,65,69],r:38,f:33}',G='{k:[59,62,65,67],c:[55,59,65,69],r:31,f:38}',m='{k:[60,64,66,69],c:[57,60,64,66],r:33,f:28}',E='{k:[59,62,64,68],c:[56,59,62,64],r:28,f:35}',F='{k:[60,64,65,69],c:[57,60,64,67],r:29,f:36}',B='{k:[60,63,66,69],c:[57,60,63,66],r:30,f:36}')
GANG=dict(start='CADG',fest='CADG',gissa='mE',poang='mE',du='DG',mobil='DGCA',slut='DGCA'); H=1.2; nb=int(T['dur']/H)+4; hem=19; seq=[]; vand=o('poang','på',2)-.1
for i in range(nb):
    t=i*H+.3; sc=[s for s,a,d in T['scen'] if t>=a] or ['start']; g=GANG[sc[-1]]
    if sc[-1]=='poang': g='FB' if t<o('poang','på')-.1 else 'mE' if t<vand else 'DGCA'
    seq.append(g[i%len(g)])
data='const BAR=['+','.join(CH[x] for x in seq)+'];\n'
MUS="""
const tva = f => [0, 1].forEach(f);
// "boom-chick": upright bass on one and three, ukulele and brush on two and four
const bom = (p, b, v) => tva(i => { const h = BAR[2 * b + i], q = BAR[2 * b + i + 1] || h, s = i * 8, inn = q.r + (q.r > h.f ? -1 : 1); p('bass', 'upright', [[s, h.r + (h.r < 31 ? 12 : 0), 2.8], [s + 4, h.f, 2.2, .85], [s + 7, inn, .8, .55]], v, W); });
const tjick = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'uke', [[s + 2, h.k, .9], [s + 6, h.k, .9, .9], [s + 7, h.k.slice(1), .7, .5]], v, W); });
const slag = (p, b, v, ins = 'vibes') => tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k.map(x => x + 12); p('lead', ins, (b + i) % 2 ? [[s + 1, k[2], .8, .7], [s + 2, k[3], 2.2], [s + 5, k[1], .8, .65], [s + 6, k[2], 1.6, .8]] : [[s, k[3], 2], [s + 3, k[2], .8, .7], [s + 4, k[1], 1.6, .85], [s + 7, k[2], .8, .65]], v, W); });
const lagg = (p, b, v, ins = 'pad') => tva(i => p('pad', ins, [[i * 8, BAR[2 * b + i].c, 7.6]], v));
const vispar = (hit, v) => { hit('brush', 'x.X.x.X.x.X.x.X.', v, W); hit('ride', 'x.xox.xox.xox.xo', v * .34, W); };
const smyg = (p, b, v) => tva(i => { const h = BAR[2 * b + i], s = i * 8, k = h.k; p('bass', 'upright', [[s, h.r + (h.r < 31 ? 12 : 0), 1.4], [s + 4, h.f, 1.4, .8]], v); p('lead', 'pizz', [[s + 2, k[1] + 12, .6, .8], [s + 3, k[2] + 12, .6, .6], [s + 6, k[3] + 12, .8]], v * .8, W); });
play('start', (b, p, hit) => { bom(p, b, .8); tjick(p, b, .5); vispar(hit, .5); hit('kick', 'x...x...x...x...', .5); if (b > 0) slag(p, b, .34); });
play('fest', (b, p, hit) => { bom(p, b, .8); tjick(p, b, .52); vispar(hit, .52); slag(p, b, .42); lagg(p, b, .2); hit('kick', 'x...x...x...x...', .5); });
play('gissa', (b, p, hit) => { smyg(p, b, .78); hit('tick', 'x...x...x...x...', .34); hit('snap', '....x.......x...', .4); });
play('poang', (b, p, hit) => { if (b < %d) { lagg(p, b, .46); tva(i => { const h = BAR[2 * b + i], s = i * 8; p('keys', 'harp', [0, 1, 2, 3].map(j => [s + j * 2, h.k[j] + 12, 3, .9 - j * .1]), .4); p('bass', 'sub', [[s, h.r < 31 ? h.r + 12 : h.r, 7]], .42); }); hit('tick', 'x...x...x...x...', .26); }
  else { bom(p, b, .84); tjick(p, b, .54); vispar(hit, .54); slag(p, b, .44); lagg(p, b, .2); hit('kick', 'X...X...X...X...', .56); hit('clap', '....x.......x...', .3); } });
play('du', (b, p, hit) => { lagg(p, b, .44); tva(i => p('keys', 'felt', [[i * 8, BAR[2 * b + i].c, 6.5]], .52)); hit('brush', '..x...x...x...x.', .34); });
play('mobil', (b, p, hit) => { bom(p, b, .8); tjick(p, b, .52); vispar(hit, .52); slag(p, b, .3, 'glock'); lagg(p, b, .2); hit('kick', 'x...x...x...x...', .52); });
play('slut', (b, p, hit) => { if (b < %d) { bom(p, b, .82); tjick(p, b, .54); vispar(hit, .54); slag(p, b, .42); hit('kick', 'X...X...X...X...', .56); hit('clap', '....x.......x...', .3); } else if (b === %d) { p('keys', 'uke', [[0, [60, 64, 67, 69], 4]], .6); p('lead', 'vibes', [[0, [72, 76, 79, 81], 12], [2, 86, 10, .7]], .5); lagg(p, b, .36); p('bass', 'upright', [[0, 36, 10]], .8); hit('kick', 'X...............', .7); } });
""".replace('%d',str(int(vand/2.4)+1),1).replace('%d',str(hem))
# effects at the moments where film.js moves something
en=o('start','en',2); tr=o('start','ändring')+.12; se=o('start','senare'); FT=lambda i:se+.06+i*.0225; sl=FT(63)+.42
FX=[(.0,'thump',.8,0),(.01,'china',.5,92)]+[(q,'china',.3,int(88+14*i/70)) for i in range(0,70,4) for q in [-.35+2.8*((i+1)/70)**.85] if q>.04]+[(q,'china',.22,86+i//3) for i in range(3,19,4) for q in [-.4+1.15*((i+1)/19)**.85] if q>.04]+[(2.45,'thump',.6,0)]
FX+=[(en-.18,'whoosh',.4,0),(tr,'click',.7,0),(tr,'bell',.6,91),(tr,'metal',.2,95),(se+.02,'whoosh',.4,0)]+[(FT(i)+.42,'china',.34,int(84+18*i/64)) for i in range(0,64,4)]+[(FT(i),'cloth',.12,0) for i in range(0,64,12)]+[(sl,'thump',1.1,0),(sl,'boom',.5,0),(sl+.02,'puff',.5,0),(sl+.04,'success',.4,72)]
a=st['fest']; bo=o('fest','boka'); sj=o('fest','sju')-.06; sd=o('fest','sedan')-.06; v=o('fest','valde'); e2=o('fest','en',2)
FX+=[(a-.18,'whoosh',.4,0)]+[(a+.12+i*.1,'china',.45,90+2*i) for i in range(4)]+[(a+.12+i*.1,'thump',.4,0) for i in range(4)]+[(o('fest','hundraåttiofyra')+.14,'thump',1.0,0),(o('fest','hundraåttiofyra')+.14,'boom',.4,0),(a+.34,'thump',.5,0),(bo+.04,'thump',.7,0),(bo+.04,'click',.4,0)]+[(o('fest','väns')+i*.11,'ping',.16,[72,72,74,72,77][i]) for i in range(5)]
FX+=[(sj-.14,'whoosh',.4,0)]+[(sj+.12+i*.1,'metal',.15,84+i*2) for i in range(7)]+[(sj+.12+i*.1,'click',.26,0) for i in range(7)]+[(v+.1,'click',.3,0),(v+.2,'click',.3,0),(v+.36,'click',.3,0),(v+.1,'metal',.13,82),(v+.2,'metal',.13,80),(v+.36,'metal',.13,77)]+[(sd-.14,'whoosh',.4,0),(sd+.1,'swell',.25,0)]+[(e2+.05+k*.105,'china',.2,86+k%2*2) for k in range(int((o('fest','sak')+.5-e2)/.105))]
a=st['gissa']; go=o('gissa','var',2)-.08; n1=o('gissa','nej')+.02; n2=o('gissa','nej',2)+.02
FX+=[(a-.18,'whoosh',.4,0),(a+.1,'page',.5,0),(a+.22,'page',.5,0),(a+.66,'ping',.2,72),(n1,'thump',1.05,0),(n1,'boom',.4,0),(go-.14,'whoosh',.38,0),(go+.16,'china',.45,90),(go+.26,'china',.45,93),(go+.16,'thump',.5,0),(go+.26,'thump',.5,0),(go+.56,'ping',.2,72),(n2,'thump',1.05,0),(n2,'boom',.4,0)]
a=st['poang']; po=o('poang','poäng')+.02; to=o('poang','på')-.06; no=o('poang','ingenting')+.06; p1=o('poang','poängen')-.3; t1=o('poang','tisdagen')-.1; ti=o('poang','tio')+.06; sa=o('poang','så')-.05; fl=o('poang','flytta')-.05; ld=o('poang','födelsedag')+.04
FX+=[(a-.2,'whoosh',.4,0),(po-.1,'whoosh',.45,0),(po-.08,'metal',.24,76),(po,'shimmer',.45,84),(po+.02,'coins',.9,0),(to-.14,'whoosh',.4,0)]+[(p1+i*.07,'metal',.16,88+i*2) for i in range(5)]+[(p1+i*.07,'click',.3,0) for i in range(5)]+[(no,'thump',.95,0),(no+.02,'drop',.4,60)]+[(t1+i*.07,'metal',.2,91+i*2) for i in range(5)]+[(t1+i*.07,'click',.3,0) for i in range(5)]
FX+=[(ti,'thump',1.2,0),(ti,'boom',.9,0),(ti+.02,'coins',1.0,0),(ti+.05,'success',.35,72),(sa,'swipe',.4,0),(sa+.34,'thump',.4,0),(fl,'whoosh',.4,0),(fl+.02,'boing',.22,60),(ld,'thump',1.05,0),(ld+.02,'puff',.5,0),(ld+.03,'success',.45,76)]
a=st['du']; tm=o('du','tom')
FX+=[(a-.22,'whoosh',.4,0)]+[(a-.02+i*.05,'china',.24,86+i) for i in range(1,7)]+[(a+.3,'click',.4,0),(tm-.02,'thump',1.0,0),(tm-.02,'boom',.5,0),(tm+.02,'china',.4,84)]
a=st['mobil']; vj=o('mobil','väljer')-.06; sv=o('mobil','själv'); du=o('mobil','dubbla')-.1; tp=o('mobil','stämplar')+.1
FX+=[(a-.22,'whoosh',.4,0),(a+.05,'swipe',.3,0)]+[(vj+.1+i*.035,'click',.24,0) for i in range(7)]+[(sv,'drop',.4,79),(sv+.12,'ping',.22,84),(du-.05,'whoosh',.3,0),(du+.12,'thump',.7,0),(tp,'thump',1.0,0),(tp,'click',.6,0),(tp+.08,'ping',.3,79),(tp+.24,'ping',.3,84),(tp+.26,'success',.42,72)]
a=st['slut']; ta=o('slut','tappass')+.05; ko=o('slut','tisdag')+.05; sk=o('slut','skickar')
FX+=[(a-.2,'whoosh',.3,0),(ta,'thump',1,0),(ta,'boom',.4,0),(o('slut','kommentera')-.25,'whoosh',.25,0),(ko,'thump',1,0),(ko,'boom',.35,0),(sk-.05,'cloth',.3,0),(sk+.12,'notify',.5,76)]
if __name__=='__main__':
    print('tyst %.2f-%.2f'%(o('poang','på',2)-.05,o('poang','tio')+.05)); kor('rest',data,MUS,FX,lagen=sys.argv[1:] or ('alla','musik','fx'))
