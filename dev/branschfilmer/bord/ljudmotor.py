# Shared sound builder for the table films: writes a score for the Motion engine and renders it as 'alla', 'musik' and 'fx'.
# Run from the film's folder. ljud.py there holds the music (JavaScript), the chords and the list of effects.
import json,os,re,shutil,subprocess
from pathlib import Path
R=Path('/home/claude/reel/render'); T=json.load(open('tid.json')); nm=lambda s:re.sub(r'[^a-zåäöé0-9]','',s.lower()); st={s:a for s,a,_ in T['scen']}
def o(s,w,n=1):
    for x in T['ord']:
        if x[0]==s and nm(x[1])==w:
            n-=1
            if not n: return x[2]
    raise KeyError((s,w))
LANG=('success','boom','whoosh','swell','shimmer','portal','ping','bell','coins','impact','reverse','riser','fall','wind','ding','chime','creak')
START="""kit.score(function (S, T) {
S.tempo(%d);
const play = (id, f) => S.scene(T[id], n => { const V = Object.values(T), i = Object.keys(T).indexOf(id), a = Math.round(S.toBeat(V[i])), z = Math.round(S.toBeat(V[i + 1]));
  for (let b = Math.max(0, a >> 2); b * 4 < z; b++) { const put = (tr, s, ...r) => b * 4 + s / 4 >= a - .001 && b * 4 + s / 4 < z - .001 && n(tr, b * 4 + s / 4 - a, ...r);
    f(b, (tr, ins, list, v, sw = 0) => list.forEach(([s, m, d = 1, k = 1]) => put(tr, s + s %% 2 * sw * 4, d / 4, m, v * k, ins)), (ins, pat, v, sw = 0) => [...pat].forEach((c, s) => c !== '.' && put('drums', s + s %% 2 * sw * 4, .25, null, v * (c === 'X' ? 1 : c === 'x' ? .7 : .25), ins))); } });
const W = 1 / 12; // triplet swing: every second sixteenth comes a third of a sixteenth late
"""
def kor(namn,data,musik,FX,tempo=100,lagen=('alla','musik','fx')):
    U=R/(namn+'_ljud'); shutil.rmtree(U,ignore_errors=True); (U/'modules').mkdir(parents=True); (U/'assets').mkdir()
    for x in('index.html','artifact-type'): os.symlink(R/'butik'/x,U/x)
    b=json.loads((R/'butik/modules/scenes.json').read_text()); b['fonts']={}; b['scenes']=[dict(id=s,name=s,dur=d) for s,_,d in T['scen']]; (U/'modules/scenes.json').write_text(json.dumps(b)); (U/'modules/base.css').write_text('')
    for s,_,_ in T['scen']: (U/'modules'/('scene-%s.js'%s)).write_text("kit.scene('%s',{init(){},render(){}});"%s)
    G=json.load(open('gain.json')) if os.path.exists('gain.json') else {}; her=os.getcwd()   # a run of one part keeps the gain of the others
    for m in lagen:
        s=START%tempo+data
        if m!='fx': s+=musik
        if m!='musik':
            for sc,a,d in T['scen']:
                L=[(t-a,n,v,q) for t,n,v,q in FX if v and a<=t<a+d]; s+="S.scene(T['%s'], (n, at) => { %s });\n"%(sc,' '.join("n('fx',at(%.3f),%s,%s,%.2f,'%s');"%(max(0,t),'1.4' if n in LANG else '.5',q or 'null',v,n) for t,n,v,q in L))
        (U/'modules/score.js').write_text(s+"S.master({ fadeOut: 1, loudness: -14, pump: 3 });\n});\n"); r=subprocess.run(['node','drv/r.mjs',namn+'_ljud','audio','%s/ljud_%s.wav'%(her,m)],cwd=R,capture_output=True,text=True).stdout
        j=re.search(r'\{"wav.*\}',r); print(m,(j[0] if j else r)[:230],flush=True); G[m]=json.loads(j[0])['gain']
    json.dump(G,open('gain.json','w'))
