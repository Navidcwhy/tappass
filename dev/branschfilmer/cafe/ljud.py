import json,os,shutil,subprocess,re
from pathlib import Path
R=Path('/home/claude/reel/render'); U=R/'cafe_ljud'; T=json.load(open('tid.json')); nm=lambda s:re.sub(r'[^a-zåäöé0-9]','',s.lower()); st={s:a for s,a,_ in T['scen']}
def o(s,w,n=1):
    for x in T['ord']:
        if x[0]==s and nm(x[1])==w:
            n-=1
            if not n: return x[2]
    raise KeyError((s,w))
shutil.rmtree(U,ignore_errors=True); (U/'modules').mkdir(parents=True); (U/'assets').mkdir()
for x in('index.html','artifact-type'): os.symlink(R/'butik'/x,U/x)
b=json.loads((R/'butik/modules/scenes.json').read_text()); b['fonts']={}; b['scenes']=[dict(id=s,name=s,dur=d) for s,_,d in T['scen']]; (U/'modules/scenes.json').write_text(json.dumps(b)); (U/'modules/base.css').write_text('')
for s,_,_ in T['scen']: (U/'modules'/('scene-%s.js'%s)).write_text("kit.scene('%s',{init(){},render(){}});"%s)
ju=o('kop','ju')+.1; TJ=o('kop','desto')+.1-ju; gap=[17*(1-.2*i/8) for i in range(9)]; kt=[ju+sum(gap[:i])/sum(gap)*TJ for i in range(10)]
z0=o('start','hundraåtta')+.05; av=o('start','av'); v=o('forskare','forskare')-.12; alla=o('forskare','alla')-.1; s1=o('kort','två')+.1; s2=max(s1+.34,o('kort','redan')+.08); al=o('kort','alltså'); el=o('skillnad','eller'); fel=st['lopp']+.06; d1=o('lopp','det')-.1; nA=o('lopp','sexton')+.12; nB=o('lopp','tretton')+.05; hq=o('lopp','varför')+.05; ko=o('slut','kaffe')+.05; tap=o('mobil','varje')+.1
FX=[(.0,'thump',.8,0),(.02,'boom',.35,0)]+[(.34+i*.075,'china',.2-.004*i,[72,76,79,84][i*3%4]) for i in range(19)]+[(z0-.3,'whoosh',.35,0),(z0,'thump',1,0),(z0,'boom',.45,0)]+[(o('start','stämpelkort')-.1+i*.06,'swipe',.2,0) for i in range(7)]
FX+=[(av-.15,'whoosh',.4,0),(av+.3,'cloth',.5,0),(o('start','låtsades'),'ping',.2,79),(v-.1,'swipe',.55,0),(v+.2,'thump',.85,0),(v+.22,'success',.3,72),(alla-.1,'whoosh',.35,0),(alla+.35,'page',.5,0),(alla+.5,'page',.5,0)]
FX+=[(st['kort']-.02,'page',.7,0),(st['kort']+.3,'click',.4,0),(o('kort','det',2)-.02,'page',.7,0),(o('kort','det',2)+.3,'click',.4,0)]+[(o('kort','tio')+i*.055,'drop',.15,72+[0,2,4,7,9][i%5]+12*(i//5)) for i in range(10)]+[(s1,'thump',.95,0),(s1+.01,'click',.5,0),(s2,'thump',.95,0),(s2+.01,'click',.5,0)]+[(al+.05+n*.1,'drop',.2,72+[0,2,4,7,9][(n-1)%5]+12*((n-1)//5)) for n in range(1,11)]
FX+=[(o('skillnad','skillnad')+.02,'thump',.7,0),(el-.02,'swipe',.3,0),(fel-.02,'whoosh',.3,0),(fel,'thump',1.2,0),(fel,'boom',.9,0),(fel+.02,'metal',.2,0)]
FX+=[(d1-.12,'whoosh',.35,0),(d1+.25,'swell',.25,0),(o('lopp','det',2)-.05,'swell',.25,0),(nA,'thump',.95,0),(nA,'boom',.35,0),(nB,'thump',.95,0),(nB,'boom',.35,0),(nB+.3,'success',.38,72),(hq,'thump',.8,0),(hq+.02,'ping',.3,76)]
FX+=[(st['kop']-.25,'whoosh',.35,0),(o('kop','tiotusen')+.15,'thump',1,0),(o('kop','tiotusen')+.15,'boom',.4,0),(ju-.25,'whoosh',.25,0)]+[(t,'thump',.42+.03*i,0) for i,t in enumerate(kt)]+[(kt[9]+.1,'swipe',.3,0),(kt[9]+.4,'swipe',.3,0),(kt[9]+.6,'thump',.7,0),(st['slutsats']-.45,'portal',.4,0)]
FX+=[(o('slutsats','stämplar')+.1,'ping',.34,76),(o('slutsats','målet')-.05,'shimmer',.3,79),(st['mobil']-.4,'whoosh',.4,0),(o('mobil','vet')-.05,'click',.4,0),(tap-.4,'cloth',.3,0),(tap,'thump',.6,0),(tap+.02,'success',.5,72)]
FX+=[(st['slut']-.25,'whoosh',.25,0),(o('slut','tappass')+.05,'thump',1,0),(o('slut','tappass')+.05,'boom',.4,0),(o('slut','kommentera')-.25,'whoosh',.25,0),(ko,'thump',1,0),(ko,'boom',.35,0),(o('slut','skickar')-.05,'cloth',.3,0),(o('slut','skickar')+.12,'notify',.5,76)]
CH=dict(F='{c:[57,60,65],k:[57,60,65,67],r:29}',G='{c:[55,59,62],k:[55,59,62,69],r:31}',A='{c:[57,60,64],k:[57,60,64,67],r:33}',C='{c:[55,60,64],k:[55,60,64,67],r:36}',D='{c:[57,62,65],k:[57,60,62,65],r:38}')
nb=int(T['dur']/T['B']/4)+2; seq=[('FGAC'if i<17 else 'FGDC')[i%4] for i in range(nb)]; hem=int((T['dur']-3.4)/T['B']/4)
for i in range(hem,nb): seq[i]='C'
def score(mode):
    s="""kit.score(function (S, T) {
S.tempo(100);
const play = (id, f) => S.scene(T[id], n => { const V = Object.values(T), i = Object.keys(T).indexOf(id), a = Math.round(S.toBeat(V[i])), z = Math.round(S.toBeat(V[i + 1]));
  for (let b = Math.max(0, a >> 2); b * 4 < z; b++) { const put = (tr, s, ...r) => b * 4 + s / 4 >= a && b * 4 + s / 4 < z && n(tr, b * 4 + s / 4 - a, ...r);
    f(b, (tr, ins, list, v, sw = 0) => list.forEach(([s, m, d = 1, k = 1]) => put(tr, s + s % 2 * sw * 4, d / 4, m, v * k, ins)), (ins, pat, v, sw = 0) => [...pat].forEach((c, s) => c !== '.' && put('drums', s + s % 2 * sw * 4, .25, null, v * (c === 'X' ? 1 : c === 'x' ? .7 : .25), ins))); } });
"""+'const BAR=['+','.join(CH[x] for x in seq)+'];\n'
    if mode!='fx': s+="""
const ost = (p, h, v) => p('keys', 'mute', [[0, h.k[0], 1.4], [3, h.k[2], 1, .7], [4, h.k[1], 1, .55], [6, h.k[3], 1.4, .9], [8, h.k[1], 1.2, .8], [11, h.k[2], 1, .7], [12, h.k[0], 1, .55], [14, h.k[3], 1.4, .85]], v);
const bas = (p, h, v) => p('bass', 'upright', [[0, h.r, 3], [6, h.r + 12, 1.6, .7], [8, h.r + 7, 2.6, .85], [14, h.r + 12, 1.6, .7]], v), puls = (p, h, v) => p('bass', 'ebass', [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, s % 8 === 6 ? h.r + 12 : h.r, 1.5, s % 4 ? .72 : 1]), v);
const lagg = (p, h, v) => p('pad', 'pad', [[0, h.c, 15.6]], v), slag = (p, h, v) => p('lead', 'rhodes', [[0, h.k, 3.4], [6, h.k, 1.6, .7], [10, h.k, 3, .85]], v);
play('start', (b, p, hit) => { const h = BAR[b]; ost(p, h, .7); puls(p, h, .6); hit('kick', 'X..x....X..x....', .72); hit('snap', '....X.......X...', .5); hit('shaker', 'x.o.x.o.x.o.x.o.', .3); });
play('forskare', (b, p, hit) => { const h = BAR[b]; ost(p, h, .66); bas(p, h, .7); lagg(p, h, .3); hit('kick', 'X..x....X..x....', .72); hit('snap', '....X.......X...', .55); hit('shaker', 'x.o.x.o.x.o.x.o.', .32); });
play('kort', (b, p, hit) => { const h = BAR[b]; ost(p, h, .7); bas(p, h, .55); hit('kick', 'X.......X.......', .6); hit('snap', '....X.......X...', .5); hit('tick', 'x...x...x...x...', .22); });
play('skillnad', (b, p, hit) => { const h = BAR[b]; lagg(p, h, .34); hit('tick', 'x.x.x.x.x.x.x.x.', .26); });
play('lopp', (b, p, hit) => { const h = BAR[b]; ost(p, h, .7); puls(p, h, .66); lagg(p, h, .34); hit('kick', 'X...X...X...X...', .76); hit('shaker', 'x.xox.xox.xox.xo', .34); hit('clap', '....x.......x.x.', .42); });
play('kop', (b, p, hit) => { const h = BAR[b]; ost(p, h, .66); slag(p, h, .56); bas(p, h, .74); hit('kick', 'X..x..X.X..x....', .8); hit('clap', '....X.......X...', .52); hit('hat', '..x...x...x...x.', .32); hit('shaker', 'x.o.x.o.x.o.x.o.', .3); });
play('slutsats', (b, p, hit) => { const h = BAR[b]; lagg(p, h, .5); p('keys', 'felt', [[0, h.k, 7], [8, h.k.slice(1), 7, .75]], .56); p('bass', 'sub', [[0, h.r + 12 > 40 ? h.r : h.r + 12, 14]], .5); });
play('mobil', (b, p, hit) => { const h = BAR[b]; ost(p, h, .66); lagg(p, h, .34); bas(p, h, .66); hit('kick', 'X..x....X..x....', .7); hit('snap', '....X.......X...', .5); hit('shaker', 'x.o.x.o.x.o.x.o.', .3); });
play('slut', (b, p, hit) => { const h = BAR[b]; if (b < %d) { ost(p, h, .66); slag(p, h, .54); bas(p, h, .74); hit('kick', 'X..x..X.X..x....', .78); hit('clap', '....X.......X...', .5); hit('hat', '..x...x...x...x.', .3); } else if (b === %d) { p('lead', 'rhodes', [[0, [55, 60, 64, 67], 14]], .6); lagg(p, h, .4); p('bass', 'upright', [[0, 36, 12]], .66); hit('kick', 'X...............', .7); } });
""".replace('%d',str(hem))
    if mode!='musik':
        for i,(sc,a,d) in enumerate(T['scen']):
            L=[(t-a,n,v,m) for t,n,v,m in FX if v and a<=t<a+d]
            s+="S.scene(T['%s'], (n, at) => { %s });\n"%(sc,' '.join("n('fx',at(%.3f),%s,%s,%.2f,'%s');"%(max(0,t),'1.4' if n in('success','boom','whoosh','swell','shimmer','portal','ping') else '.5',m or 'null',v,n) for t,n,v,m in L))
    return s+"S.master({ fadeOut: 1, loudness: -14, pump: 3 });\n});\n"
G={}
for m in('alla','musik','fx'):
    (U/'modules/score.js').write_text(score(m)); r=subprocess.run(['node','drv/r.mjs','cafe_ljud','audio','/home/claude/reel/cafe/ljud_%s.wav'%m],cwd=R,capture_output=True,text=True).stdout
    j=re.search(r'\{"wav.*\}',r); print(m,(j[0] if j else r)[:230]); G[m]=json.loads(j[0])['gain']
json.dump(G,open('gain.json','w'))
