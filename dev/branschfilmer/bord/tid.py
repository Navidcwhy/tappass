import json,re,math,glob,os,difflib,sys
import numpy as np
from scipy.io import wavfile
SR_,X_=wavfile.read('rost/rost.wav'); X_=X_.astype(float)/(32768 if X_.dtype==np.int16 else 1); X_=X_ if X_.ndim==1 else X_.mean(1)
niva=lambda t:20*np.log10(np.sqrt((X_[max(0,int((t-.006)*SR_)):int((t+.006)*SR_)]**2).mean())+1e-6)
def bak(s):   # a cut that starts inside a word moves back to where the word begins
    f=0.
    while f<.4 and s-f>.02 and max(niva(s-f),niva(s-f-.02))>-46: f+=.01
    return round(f+.02,3) if f else 0.
M=json.load(open("manus.json")); GAP={(a,b):c for a,b,c in M.get("gap",[])}; EFTER_=M.get("efter",{})   # longer pauses inside and after a scene
BPM=100; B=60/BPM
T=' … '.join(x[1] for x in M['scener'])
SC=[x[0] for x in M['scener']]
norm=lambda s:re.sub(r'[^a-zåäöé0-9]','',s.lower())
F=M.get('fart',1.08)   # rösten går lite snabbare (samma tonhöjd)
W=[dict(w=x['w'],a=x['a']/F,b=x['b']/F) for x in json.load(open('rost/rost.json'))['w']]; pau=[[p/F,q/F] for p,q in json.load(open('rost/rost.pau.json'))]
delar=[p.split() for p in T.split('…')]; allt=[x for p in delar for x in p]; a=[norm(x) for x in allt]; b=[norm(x['w']) for x in W]; tid=[None]*len(a)
for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
    if tag=='delete': continue
    for i in range(i1,i2):
        if tag=='equal': j=j1+i-i1; tid[i]=(W[j]['a'],W[j]['b'])
        else: s,e=W[j1]['a'],W[j2-1]['b']; n=i2-i1; tid[i]=(s+(e-s)*(i-i1)/n,s+(e-s)*(i-i1+1)/n)
for i in range(len(tid)):
    if tid[i] is None: p=tid[i-1][1]; q=next((x[0] for x in tid[i+1:] if x),p+.3); tid[i]=(p,max(p+.05,min(q,p+.4)))
seg=[];ord_=[];scen=[];T0=0;pos=0
for si,(id,d) in enumerate(zip(SC,delar)):
    n=len(d); wt=tid[pos:pos+n]; A,E=wt[0][0],wt[-1][1]
    inn=[p for p in pau if p[0]<A+.12 and p[1]>A-.35]; ute=[p for p in pau if p[1]>E-.1 and p[0]<E+.45]
    A=max(0,(inn[-1][1] if inn else A)-.08); E=(ute[0][0] if ute else E)+.05; cut=[(A,E)]
    for p in pau:
        if p[0]>A+.1 and p[1]<E-.1 and p[1]-p[0]>.2: s,e=cut.pop(); cut+=[(s,p[0]+.05),(p[1]-.06,e)]
    t={0:.0}.get(si,.1); mp=[]
    for s,e in cut: mp.append((s,e,t)); t+=e-s+GAP.get((id,len(mp)),.13)
    fel=[bak(s) for s,e,q in mp]; mp=[(s-f,e,q-f) for (s,e,q),f in zip(mp,fel)]
    if any(fel): print('flyttad kant',id,fel)
    slut=t-.13 if (id,len(mp)) not in GAP else t-GAP[(id,len(mp))]
    def g(x):
        for s,e,q in mp:
            if x<=e+.02: return q+max(0,x-s)
        return mp[-1][2]+x-mp[-1][0]
    D=math.ceil((slut+EFTER_.get(id,2.0 if si==len(SC)-1 else .08))/(B/2))*(B/2)
    scen.append((id,round(T0,3),round(D,3))); seg+=[(round(s,3),round(e,3),round(T0+q,3)) for s,e,q in mp]
    ord_+=[(id,x,round(T0+g(w[0]),3),round(T0+g(w[1]),3)) for x,w in zip(d,wt)]; T0+=D; pos+=n
json.dump(dict(dur=round(T0,3),scen=scen,seg=seg,ord=ord_,B=B),open('tid.json','w'),ensure_ascii=False,indent=0)
print('%.2f s'%T0,scen)
if len(sys.argv)>1: print(' '.join('%s@%.2f'%(x[1],x[2]) for x in ord_))
