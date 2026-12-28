import json,re,math,glob,os,difflib,sys
BPM=100; B=60/BPM
T="Två stämpelkort. Båda ger gratis kaffe efter tio köp. Men det ena blev fullt nästan tre dagar snabbare. Ser du vilket? … Det här är ett riktigt experiment. Hundraåtta gäster på ett amerikanskt café fick varsitt kort, helt slumpmässigt. … Det ena hade tio tomma rutor. Det andra hade tolv, men två var redan stämplade. Alltså exakt lika långt kvar. … Det tomma kortet tog i snitt femton komma sex dagar att fylla. Det andra, tolv komma sju. … Forskarna följde också tiotusen kaffeköp på samma café. Ju närmare gratiskoppen gästerna kom, desto tätare kom de tillbaka. … Så det är inte bara gratiskaffet som lockar. Det är känslan av att redan vara på väg. … Den känslan får plats i mobilen. Där ser gästen varje gång hur lite som är kvar. … Vill du veta mer? Vi på TapPass hjälper dig gärna. Kommentera kaffe, så skickar vi ett DM."
SC=['hook','test','kort','lopp','kop','slutsats','mobil','slut']
norm=lambda s:re.sub(r'[^a-zåäöé0-9]','',s.lower())
F=1.06   # rösten går lite snabbare (samma tonhöjd)
W=[dict(w=x['w'],a=x['a']/F,b=x['b']/F) for x in json.load(open('rost/fakta.json'))['w']]; pau=[[p/F,q/F] for p,q in json.load(open('rost/fakta.pau.json'))]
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
    A=max(0,(inn[-1][1] if inn else A)-.03); E=(ute[0][0] if ute else E)+.05; cut=[(A,E)]
    for p in pau:
        if p[0]>A+.1 and p[1]<E-.1 and p[1]-p[0]>.5: s,e=cut.pop(); cut+=[(s,p[0]+.05),(p[1]-.03,e)]
    t={0:.35}.get(si,.2); mp=[]
    for s,e in cut: mp.append((s,e,t)); t+=e-s+.36
    slut=t-.36
    def g(x):
        for s,e,q in mp:
            if x<=e+.02: return q+max(0,x-s)
        return mp[-1][2]+x-mp[-1][0]
    D=math.ceil((slut+{len(SC)-1:2.2,0:.35,3:1.6,4:.8}.get(si,.2))/B)*B
    scen.append((id,round(T0,3),round(D,3))); seg+=[(round(s,3),round(e,3),round(T0+q,3)) for s,e,q in mp]
    ord_+=[(id,x,round(T0+g(w[0]),3),round(T0+g(w[1]),3)) for x,w in zip(d,wt)]; T0+=D; pos+=n
json.dump(dict(dur=round(T0,3),scen=scen,seg=seg,ord=ord_,B=B),open('tid.json','w'),ensure_ascii=False,indent=0)
print('%.2f s'%T0,scen)
if len(sys.argv)>1: print(' '.join('%s@%.2f'%(x[1],x[2]) for x in ord_))
