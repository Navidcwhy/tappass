import json,os,shutil,subprocess,re
from pathlib import Path
R=Path('/home/claude/reel/render'); U=R/'frisor_ljud'; T=json.load(open('tid.json')); nm=lambda s:re.sub(r'[^a-zåäöé0-9]','',s.lower()); st={s:a for s,a,_ in T['scen']}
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
ra=o('start','rabatten')+.06; an=o('start','ändå'); tr=o('start','trettio')+.05; ke=o('kedja','frisörkedja'); fo=o('kedja','forskare')-.1; ny=o('kedja','femtusen')+.1; kn=o('gissa','knappt')+.1; be=o('gissa','betalade')-.1; nej=o('gissa','nej')+.02; d2=o('svar','de',2); kv=o('svar','kvar')+.05
fv=o('fjarde','försvunnit')-.15; fj=o('fjarde','fjärde')+.05; me=o('fjarde','men')-.05; vf=o('fjarde','varför')+.05; md=o('kansla','medlem')-.03; ks=o('kansla','känsla')+.1; ga=o('dorr','går')-.1; va=o('dorr','vad'); ti=o('dorr','till')-.05; kl=o('dorr','klippning')+.06; ko=o('slut','klipp')+.05
klippljud=[(t,'click',.6,0) for t in (.17,.51,.85,1.19)]+[(t+.05,'metal',.16,88) for t in (.17,.51,.85,1.19)]
FX=[(.0,'thump',.8,0),(.02,'boom',.35,0)]+klippljud+[(ra-.3,'swipe',.35,0),(ra,'whoosh',.45,0)]+[(ra+.02+i*.035,'page',.2-.008*i,0) for i in range(10)]+[(ra+.3+i*.07,'ping',.24,[72,74,76,79,84][i]) for i in range(5)]
FX+=[(an-.18,'whoosh',.4,0),(an+.12,'swell',.2,0),(tr,'thump',1.1,0),(tr,'boom',.55,0),(tr+.05,'success',.35,72)]
FX+=[(st['kedja']-.18,'whoosh',.4,0),(st['kedja']+.16,'thump',.95,0),(st['kedja']+.17,'metal',.2,67)]+[(ke+.1+abs(x)*.012+(.06 if x>0 else 0),'thump',.6,0) for x in (-22,-11,11,22)]+[(ke+.1+abs(x)*.012+(.06 if x>0 else 0),'metal',.14,[67,71,74,79][k]) for k,x in enumerate((-22,-11,11,22))]+[(ny,'thump',1,0),(ny,'boom',.4,0),(o('kedja','kunder')-.05,'swipe',.35,0)]
FX+=[(st['gissa']-.18,'whoosh',.4,0),(st['gissa']+.1,'swipe',.35,0)]+[(st['gissa']+.3+i*.065,'click',.2,0) for i in range(10)]+[(kn-.12+i*.07,'click',.4,0) for i in range(3)]+[(kn,'thump',.9,0),(be-.14,'whoosh',.35,0),(be+.15,'page',.55,0),(be+.27,'page',.55,0),(be+.6,'ping',.2,72),(nej,'thump',1.05,0),(nej,'boom',.4,0)]
FX+=[(st['svar']-.18,'whoosh',.4,0),(o('svar','helt'),'swell',.2,0),(d2-.05,'swipe',.3,0),(kv,'thump',1.2,0),(kv,'boom',.9,0),(kv+.02,'metal',.18,60)]
FX+=[(st['fjarde']-.18,'whoosh',.4,0)]+[(fv+i*.1+.05,'whoosh',.24,0) for i in range(4)]+[(fj,'thump',1.05,0),(fj,'boom',.4,0),(fj+.04,'success',.42,72),(me-.15,'whoosh',.45,0),(vf,'thump',1.05,0),(vf,'boom',.45,0)]+[(o('fjarde','ingen'),'ping',.22,76),(st['kansla']-.4,'portal',.4,0)]
FX+=[(st['kansla']+.1+(ks-st['kansla']-.1)*i/11,'click',.3,0) for i in range(12)]+[(st['kansla']+.1+(ks-st['kansla']-.1)*i/11,'ping',.13,60+[0,2,4,7,9][i%5]+12*(i//5)) for i in range(12)]+[(md,'shimmer',.4,79),(md,'success',.4,72)]
FX+=[(st['dorr']-.3,'whoosh',.4,0),(ga+.1,'swipe',.4,0),(ga+.2,'metal',.22,88),(ga+.34,'metal',.2,84)]+[(o('dorr','ut')-.05+k*.085,'click',.28,0) for k in range(9)]+[(va-.1,'whoosh',.3,0),(va+.16,'thump',.5,0),(va+.17,'metal',.22,86),(o('dorr','den')+.06,'thump',.6,0),(o('dorr','sig')+.02,'thump',.85,0),(ti,'swipe',.35,0)]+[(o('dorr','stämpelkort')-.1+i*.1,'drop',.2,72+[0,2,4,7,9,12][i]) for i in range(6)]+[(o('dorr','fylls')+.05,'thump',.7,0),(kl,'thump',.7,0),(kl+.02,'success',.5,72)]
FX+=[(st['slut']-.2,'whoosh',.3,0),(o('slut','tappass')+.05,'thump',1,0),(o('slut','tappass')+.05,'boom',.4,0),(o('slut','kommentera')-.25,'whoosh',.25,0),(ko,'thump',1,0),(ko,'boom',.35,0),(o('slut','skickar')-.05,'cloth',.3,0),(o('slut','skickar')+.12,'notify',.5,76)]
CH=dict(F='{c:[57,60,63],k:[57,60,63,65],r:29}',G='{c:[58,62,65],k:[58,62,65,67],r:31}',A='{c:[58,60,63],k:[58,60,63,67],r:36}',C='{c:[58,62,65],k:[58,62,65,69],r:31}',D='{c:[57,60,63],k:[57,60,63,66],r:38}')
nb=int(T['dur']/T['B']/4)+2; seq=['GGAF'[i%4] if i%8<6 else 'AD'[i%2] for i in range(nb)]; hem=int((T['dur']-3.4)/T['B']/4)
for i in range(hem,nb): seq[i]='G'
def score(mode):
    s="""kit.score(function (S, T) {
S.tempo(100);
const play = (id, f) => S.scene(T[id], n => { const V = Object.values(T), i = Object.keys(T).indexOf(id), a = Math.round(S.toBeat(V[i])), z = Math.round(S.toBeat(V[i + 1]));
  for (let b = Math.max(0, a >> 2); b * 4 < z; b++) { const put = (tr, s, ...r) => b * 4 + s / 4 >= a && b * 4 + s / 4 < z && n(tr, b * 4 + s / 4 - a, ...r);
    f(b, (tr, ins, list, v, sw = 0) => list.forEach(([s, m, d = 1, k = 1]) => put(tr, s + s % 2 * sw * 4, d / 4, m, v * k, ins)), (ins, pat, v, sw = 0) => [...pat].forEach((c, s) => c !== '.' && put('drums', s + s % 2 * sw * 4, .25, null, v * (c === 'X' ? 1 : c === 'x' ? .7 : .25), ins))); } });
"""+'const BAR=['+','.join(CH[x] for x in seq)+'];\n'
    if mode!='fx': s+="""
const W = .04, ost = (p, h, v) => p('keys', 'rhodes', [[0, h.k, 1.2], [3, h.k, .8, .75], [6, h.k.slice(1), 1, .85], [10, h.k, .8, .7], [11, h.k.slice(1), 1.2, .8]], v, W);
const bas = (p, h, v) => p('bass', 'ebass', [[0, h.r, 2.4], [3, h.r + 12, .8, .7], [4, h.r + 10, 1, .6], [6, h.r, 1.4, .9], [10, h.r + 7, 1, .8], [11, h.r + 10, 1, .75], [13, h.r + 12, 1.4, .8]], v, W), puls = bas;
const lagg = (p, h, v) => p('pad', 'pad', [[0, h.c, 15.6]], v), slag = (p, h, v) => p('lead', 'mute', [[2, h.k[3] + 12, .8], [5, h.k[2] + 12, .8, .8], [8, h.k[1] + 12, .8, .7], [9, h.k[2] + 12, .8, .8], [14, h.k[3] + 12, 1, .9]], v, W);
play('start', (b, p, hit) => { const h = BAR[b]; ost(p, h, .5); bas(p, h, .74); hit('kick', 'X..x..X...x.....', .78, W); hit('snap', '....X.......X...', .6); hit('hat', 'x.xxx.xxx.xxx.xx', .26, W); });
play('kedja', (b, p, hit) => { const h = BAR[b]; ost(p, h, .56); bas(p, h, .76); slag(p, h, .4); hit('kick', 'X..x..X...x.....', .8, W); hit('snap', '....X.......X...', .6); hit('hat', 'x.xxx.xxx.xxx.xx', .3, W); hit('shaker', 'x.o.x.o.x.o.x.o.', .24); });
play('gissa', (b, p, hit) => { const h = BAR[b]; ost(p, h, .44); bas(p, h, .62); hit('snap', '....X.......X...', .55); hit('tick', 'x...x...x...x...', .3); hit('kick', 'X.......X.......', .66); });
play('svar', (b, p, hit) => { const h = BAR[b]; lagg(p, h, .34); bas(p, h, .5); hit('tick', 'x.x.x.x.x.x.x.x.', .26); hit('hat', 'x.xxx.xxx.xxx.xx', .24, W); });
play('fjarde', (b, p, hit) => { const h = BAR[b]; ost(p, h, .56); bas(p, h, .78); lagg(p, h, .24); slag(p, h, .36); hit('kick', 'X..x..X...x.....', .82, W); hit('clap', '....X.......X...', .55); hit('hat', 'x.xxx.xxx.xxx.xx', .3, W); });
play('kansla', (b, p, hit) => { const h = BAR[b]; lagg(p, h, .5); p('keys', 'felt', [[0, h.k, 7], [8, h.k.slice(1), 7, .75]], .56); p('bass', 'sub', [[0, h.r + 12 > 40 ? h.r : h.r + 12, 14]], .5); });
play('dorr', (b, p, hit) => { const h = BAR[b]; ost(p, h, .54); bas(p, h, .74); lagg(p, h, .24); hit('kick', 'X..x..X...x.....', .78, W); hit('snap', '....X.......X...', .58); hit('hat', 'x.xxx.xxx.xxx.xx', .28, W); });
play('slut', (b, p, hit) => { const h = BAR[b]; if (b < %d) { ost(p, h, .56); slag(p, h, .4); bas(p, h, .78); hit('kick', 'X..x..X...x.....', .82, W); hit('clap', '....X.......X...', .55); hit('hat', 'x.xxx.xxx.xxx.xx', .3, W); } else if (b === %d) { p('keys', 'rhodes', [[0, [55, 58, 62, 65, 69], 14]], .6); lagg(p, h, .4); p('bass', 'ebass', [[0, 31, 12]], .7); hit('kick', 'X...............', .7); } });
""".replace('%d',str(hem))
    if mode!='musik':
        for i,(sc,a,d) in enumerate(T['scen']):
            L=[(t-a,n,v,m) for t,n,v,m in FX if v and a<=t<a+d]
            s+="S.scene(T['%s'], (n, at) => { %s });\n"%(sc,' '.join("n('fx',at(%.3f),%s,%s,%.2f,'%s');"%(max(0,t),'1.4' if n in('success','boom','whoosh','swell','shimmer','portal','ping') else '.5',m or 'null',v,n) for t,n,v,m in L))
    return s+"S.master({ fadeOut: 1, loudness: -14, pump: 3 });\n});\n"
G={}
for m in('alla','musik','fx'):
    (U/'modules/score.js').write_text(score(m)); r=subprocess.run(['node','drv/r.mjs','frisor_ljud','audio','/home/claude/reel/frisor3d/ljud_%s.wav'%m],cwd=R,capture_output=True,text=True).stdout
    j=re.search(r'\{"wav.*\}',r); print(m,(j[0] if j else r)[:230]); G[m]=json.loads(j[0])['gain']
json.dump(G,open('gain.json','w'))
