import json
BPM=106.6667
ROLL=dict(ut='A',lordag='A',mors='A',bord='A',sen='B',tisdag='B',mars='B',bredvid='B',gata='G',antal='C',stapel='C',tatare='C',halften='C',kort='D',panel='D',ide='D',vecka='D',slut='E')
# chords in F sharp: c = held triad, k = the coloured one, r = root
CH=dict(H="{c:[58,61,66],k:[58,61,64,68],r:30}",F="{c:[56,59,64],k:[56,59,64,66],r:28}",B="{c:[54,59,63],k:[59,63,66,73],r:35}",X="{c:[58,63,66],k:[58,61,66,70],r:27}",N="{c:[58,61,66],k:[58,61,65,68],r:30}",C="{c:[56,61,65],k:[56,61,65,68],r:25}",G="{c:[56,59,63],k:[56,59,63,66],r:32}",A="{c:[58,61,65],k:[58,61,65,68],r:34}")
STAB="[[2,h.k,1.4],[6,h.k,1.4,.8],[10,h.k,1.4],[14,h.k,1.2,.8]]"
ST=dict(
 frisor=dict(prog='HFBH',keys='rhodes',pad='organ',bas='ebass',k=STAB,b="[[0,h.r,2.4],[3,h.r,1,.7],[6,h.r+12,1.2,.85],[8,h.r,2],[11,h.r+7,1,.7],[14,h.r+12,1.6,.8]]",d=[('kick','X..x..X...X.x...',.8),('snare','....X.......X..o',.62),('clap','....X.......X...',.46),('tamb','o.x.o.x.o.x.o.xo',.36),('hat','..x...x...x...x.',.28)]),
 naglar=dict(prog='NXBC',keys='eguitar',pad='pad',bas='ebass',k="[[0,h.k,3],[7,h.k,2,.7],[10,h.k,3,.85]]",b="[[0,h.r,3],[6,h.r,1.4,.7],[8,h.r+12,1.6,.8],[12,h.r+7,1.4,.7],[14,h.r,1.4,.8]]",d=[('kick','X...X...X...X...',.72),('clap','....X.......X...',.56),('open','..x...x...x...x.',.2),('shaker','x.o.x.o.x.o.x.o.',.3)]),
 kaffe=dict(prog='NAGC',keys='rhodes',pad='organ',bas='upright',k="[[0,h.k,5],[6,h.k,1.2,.6],[9,h.k,5,.8]]",b="[[0,h.r+12,3.4],[4,h.r+19,3.2,.8],[8,h.r+12,3.2,.9],[12,h.r+16,3,.7]]",d=[('kick','X.....x.X.......',.56),('brush','....X.......X...',.62),('hat','..x...x...x..xx.',.3),('rim','.......x......x.',.24)],sw=.1),
 bulle=dict(prog='NBXC',keys='mute',pad='organ',bas='ebass',k="[[0,h.k,1],[2,h.k,.8,.6],[4,h.k,1,.85],[7,h.k,1,.8],[10,h.k,1],[12,h.k,.8,.6],[14,h.k,1,.8]]",b="[[0,h.r,3],[4,h.r+12,1.4,.7],[8,h.r,3,.9],[12,h.r+7,2.6,.7]]",d=[('kick','X.....X.X...X...',.72),('snare','....X.......X...',.5),('snap','....X.......X...',.5),('shaker','x.o.x.o.x.o.x.oo',.34)]),
 bukett=dict(prog='BNGC',keys='felt',pad='pad',bas='sub',k="[[0,h.k,7],[8,h.k.slice(1),7,.8]]",b="[[0,h.r+12,7],[8,h.r+12,6,.8]]",d=[('kick','X.......X.......',.44),('shaker','o...x...o...x...',.24),('snap','............x...',.3)]),
 lunch=dict(prog='HBFB',keys='piano',pad='organ',bas='ebass',k="[[0,h.k,2.4],[3,h.k,1.4,.7],[8,h.k,2.4,.9],[11,h.k,1.4,.7]]",b="[[0,h.r,2.6],[3,h.r+12,1,.7],[4,h.r,2,.8],[8,h.r,2.6],[11,h.r+7,1,.7],[14,h.r+12,1.6,.8]]",d=[('kick','X..x....X.x.....',.78),('snare','....X..o....X...',.6),('tamb','x.o.x.o.x.o.x.o.',.34),('hat','..x...x...x...x.',.26)]))
FX={
 ('frisor','ut'):[(.15,'cloth',.3,0),('nykl','ping',.34,74),('nojd','success',.4,76)],
 ('frisor','sen'):[(.3,'creak',.0,0),('boka','whoosh',.26,0),('tid','click',.6,0),('tid','ping',.3,74)],
 ('naglar','ut'):[(.55,'cloth',.3,0),('alskar','success',.42,76)],
 ('naglar','sen'):[('men','thump',.5,0),(('boka',-.55),'whoosh',.24,0),(('boka',-.2),'click',.5,0)],
 ('naglar','panel'):[(.3,'puff',.34,0),(.54,'puff',.34,0),(.78,'puff',.34,0),(('ser',.5),'click',.6,0),(('ser',.58),'success',.36,76)],
 ('kaffe','ut'):[('koper','thump',.4,0),(('koper',.45),'china',.4,78),('springer','whoosh',.34,0)],
 ('kaffe','gata'):[('varfor','thump',.6,0),('valja','puff',.5,0)],
 ('kaffe','tatare'):[('tio','thump',.6,0),(('ju',.5),'cloth',.3,0),(('tatare',.34),'success',.42,76)],
 ('kaffe','ide'):[(.05,'page',.4,0),('mobil','whoosh',.3,0),(('mobil',.25),'thump',.7,0)],
 ('bulle','lordag'):[('kon','puff',.4,0)],
 ('bulle','tisdag'):[(.25,'puff',.4,0),('kvar','thump',.4,0)],
 ('bulle','vecka'):[('tis','whoosh',.26,0),(('tis',.3),'thump',.5,0),('dubbla','thump',.9,0),(('dubbla',.05),'success',.42,76)],
 ('bukett','mors'):[('bu','cloth',.34,0),(('bu',.35),'coins',.26,0)],
 ('bukett','mars'):[(.2,'creak',.0,0),('helt','thump',.4,0)],
 ('bukett','halften'):[('nastan','swell',.26,0),('vardag','ping',.34,74)],
 ('lunch','bord'):[('mat','thump',.6,0),('mat','ping',.3,74),('service','thump',.6,0),('service','ping',.3,78)],
 ('lunch','bredvid'):[(('bredvid',.95),'thump',.4,0),('tankte','thump',.4,0)]}
def score(f,durs,H,tr,mode='alla'):
    s=ST[f]; o=[]; sw=s.get('sw',0); T0=0; tot=sum(d for *_,d,_ in durs)
    o.append("kit.score(function (S, T) {\nS.tempo(%s);\nconst TR = %d, up = x => Array.isArray(x) ? x.map(y => y + TR) : x + TR;"%(BPM,tr))
    o.append("""const play = (id, f) => S.scene(T[id], n => {
  const V = Object.values(T), i = Object.keys(T).indexOf(id), a = Math.round(S.toBeat(V[i])), z = Math.round(S.toBeat(V[i + 1]));
  for (let b = Math.max(0, a >> 2); b * 4 < z; b++) { const put = (tr, s, ...r) => b * 4 + s / 4 >= a && b * 4 + s / 4 < z && n(tr, b * 4 + s / 4 - a, ...r);
    f(b, (tr, ins, list, v, sw = 0) => list.forEach(([s, m, d = 1, k = 1]) => put(tr, s + s % 2 * sw * 4, d / 4, up(m), v * k, ins)),
      (ins, pat, v, sw = 0) => [...pat].forEach((c, s) => c !== '.' && put('drums', s + s % 2 * sw * 4, .25, null, v * (c === 'X' ? 1 : c === 'x' ? .7 : .25), ins))); }
});""")
    nb=int(tot*BPM/60/4)+2; seq=[s['prog'][i%4] for i in range(nb)]; slutbar=int((tot-2.4)*BPM/60/4)   # the last bar rings on the home chord
    hem=s['prog'][0] if s['prog'][0] in 'HN' else 'N'
    for i in range(slutbar,nb): seq[i]=hem
    o.append('const BAR = ['+','.join(CH[x] for x in seq)+'];')
    if mode!='fx':
        dr=lambda k,skip=():' '.join("hit('%s', '%s', %.3f, %s);"%(i,p,v*k,sw) for i,p,v in s['d'] if i not in skip)
        for id,_,d,_ in durs:
            r=ROLL[id]; v=dict(A=(.8,.4,.62,.8),B=(.5,.42,.5,0),G=(.7,.4,.62,.7),C=(.66,.46,.62,.62),D=(.86,.44,.7,.92),E=(.76,.42,.66,.8))[r]
            body="p('keys','%s',%s,%.2f,%s); p('pad','%s',[[0,h.c,15.5]],%.2f); p('bass','%s',%s,%.2f,%s);"%(s['keys'],s['k'] if r!='B' else '[[0,h.k,7],[8,h.k,6,.7]]',v[0],sw,s['pad'],v[1],s['bas'],s['b'] if r!='B' else '[[0,h.r%s,7]]'%('+12' if s['bas'] in('sub','upright') else ''),v[2],sw)
            if v[3]: body+=' '+dr(v[3],('clap','snare','snap') if r=='C' and f!='bukett' else ())
            if r=='B': body+=" hit('tick','x...x...x...x...',.2);"
            if r=='E': body="if (b < %d) { %s } else if (b === %d) { p('keys','%s',[[0,h.c.concat(h.c[0]+12),14]],.6); p('pad','%s',[[0,h.c,14]],.34); p('bass','%s',[[0,h.r%s,12]],.6); hit('kick','X...............',.6); }"%(slutbar,body,slutbar,s['keys'],s['pad'],s['bas'],'+12' if s['bas'] in('sub','upright') else '')
            o.append("play('%s', (b, p, hit) => { const h = BAR[b]; %s });"%(id,body))
    if mode!='musik':
        for id,_,d,_ in durs:
            h=H[id]; L=list(FX.get((f,id),[]))
            if id=='kort': L+=[(.05,'whoosh',.22,0)]+[((x,0),'thump',.85 if i==0 else .5,0) for i,x in enumerate(h['st'])]+[((x,.02),'success',.42,76) for x in h['bel']]+[((h['st'][0],0),'boom',.3,0)]
            if id=='stapel': L+=[('prog','whoosh',.22,0),('mer','thump',.85,0),(('mer',.1),'success',.4,76)]
            if id=='antal': L+=[(('ga',i*.1),'puff',.34,0) for i in range(8)]+[((h.get('mer',h.get('atta'))),'thump',.8,0)]
            if id=='slut': L+=[('vi','thump',.95,0),('vi','boom',.4,0),('komm','whoosh',.24,0),('ord','typing',.3,0),(('ord',.55),'click',.55,0),('dm','notify',.5,74)]
            ut=[]
            for a,n,v,m in L:
                if isinstance(a,tuple): a=(h[a[0]] if isinstance(a[0],str) else a[0])+a[1]
                elif isinstance(a,str): a=h[a]
                if v and 0<=a<d: ut.append("n('fx',at(%.3f),%s,%s,%.2f,'%s');"%(a,'1.2' if n in('success','ping','boom','whoosh','swell') else '.5',str(m+tr) if m else 'null',v,n))
            if ut: o.append("S.scene(T['%s'], (n, at) => { %s });"%(id,' '.join(ut)))
    o.append("S.master({ fadeOut: 1, loudness: -14, pump: 4 });\n});\n")
    return '\n'.join(o)
