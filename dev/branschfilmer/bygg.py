import json,re,sys,os,shutil,math,difflib
from pathlib import Path
B=60/106.6667; HERE=Path('/home/claude/reel/render/br'); R=HERE.parent
T=json.load(open(HERE/'manus.json')); norm=lambda s:re.sub(r'[^a-zåäöé0-9]','',s.lower())
LJ='var(--main)'; BF='var(--b)'
def kv(n,slut,sista='Belöning klar!'): return ['%d kvar till %s'%(n-i,slut) for i in range(n)]+[sista]
F={}
F['frisor']=dict(pal=('#5B3A66','#E9DBEE','#CDB4D6'),ord='KLIPP',dm='Så gör vi i en salong',take=1,tr=0,
 sc=[('ut','Nyklippt',dict(nykl='nyklippt',nojd='jättenöjd'),'brl'),('sen','Två månader senare',dict(boka=('bokar',-.05),tid=('tid',0)),'hemma'),
  ('kort','En stämpel varje gång',dict(ge=('ge',-.05),st=['stämpel','mobilen','varje','klippning','femte'],nagot=('något',-.05),bel=[('femte',.2)]),'br'),
  ('stapel','Nästan 30 procent',dict(prog='belöningsprogram',kund=('kunderna',-.05),mer='trettio',mer2=('mer',-.1)),'lime'),('slut','Kommentera klipp',None,'studio')],
 js="""kort:{ikon:'sax',namn:'Din salong',typ:'Frisör',n:5,pres:[5],kvar:%s,byt:[1,2,3,4,5],bel:[{t:'På köpet',u:'en behandling vid femte',y:1345,v:80}],txt:H=>[{ljus:1,r:[{t:'Det behöver inte bli så.',s:128}],ut:H.ge},{ljus:1,r:[{t:'En stämpel vid varje klippning.',s:112,at:H.ge}],ut:H.nagot},{ljus:1,r:[{t:'Något att se fram emot.',s:128,at:H.nagot}]}]},
 stapel:{k:1.29,tal:'nästan +30 %%',a:'Utan',b:'Med belöningar',kalla:'Källa: Marketing Science, 2021.<br>5 500 kunder hos en frisörkedja.',txt:H=>[{r:[{t:'En frisörkedja testade ett enkelt belöningsprogram.',s:88}],ut:H.kund},{r:[{t:'Kunderna blev värda',s:84,at:H.kund},{t:'nästan 30 %% mer',s:112,at:H.mer-.3},{t:'på fem år',s:58,sans:1,at:H.mer2}]}]}"""%json.dumps(kv(5,'en behandling på köpet'),ensure_ascii=False))
F['naglar']=dict(pal=('#A93A5E','#F6DCE3','#E3B3C1'),ord='NAGLAR',dm='Så gör vi på en salong',take=1,tr=3,
 sc=[('ut','Nya naglar',dict(alskar=('hon',-.05)),'brl'),('sen','Tre veckor senare',dict(men=('men',-.05),boka='bokar'),'hemma'),
  ('antal','Mer än varannan',dict(pa=('på',-.05),mer=('mer',-.05),ny=('ny',-.05),ga=('aldrig',-.1)),'studio'),
  ('kort','En stämpel redan första gången',dict(st=['stämpel'],s2=('en#2',-.05),fyra=('fyra',-.05),glod='fyra',bel=['gratis']),'br'),
  ('panel','Då ser du det',dict(ser=('då',-.05)),'rosa'),('slut','Kommentera naglar',None,'studio')],
 js="""kort:{ikon:'nagellack',namn:'Din salong',typ:'Naglar',n:5,pres:[5],glod:[2,3,4,5],kvar:%s,byt:[1,2,3,4,5],bel:[{t:'Gratis',u:'nageldekor',y:1345,h:90}],txt:H=>[{ljus:1,r:[{t:'Ge henne en anledning,',s:92},{t:'redan första gången.',s:104,at:.6,c:'var(--main)'}],ut:H.s2},{ljus:1,r:[{t:'En stämpel i mobilen.',s:124,at:H.s2}],ut:H.fyra},{ljus:1,r:[{t:'Bara fyra kvar.',s:140,at:H.fyra}]}]},
 antal:{d:148,takt:.05,ort:Array.from({length:20},(_,i)=>[76+i%%5*195,776+(i/5|0)*156]),ut:[0,2,3,6,8,9,11,13,15,16,19],kalla:'Källa: Boulevard (USA), 2023.<br>11 miljoner bokningar hos salonger.',txt:H=>[{ljus:1,r:[{t:'Du är inte ensam.',s:150}],ut:H.pa},{ljus:1,gap:8,r:[{t:'På en vanlig salong',s:56,sans:1,at:H.pa},{t:'Mer än varannan',s:106,c:'var(--main)',at:H.mer},{t:'ny kund kommer aldrig tillbaka.',s:72,at:H.ny}]}]}"""%json.dumps(kv(5,'gratis nageldekor'),ensure_ascii=False))
F['kaffe']=dict(pal=('#6A3F22','#EFDFCB','#D6BB9A'),ord='KAFFE',dm='Så gör vi på ett café',take=1,tr=-2,
 sc=[('ut','Klockan är åtta',dict(koper=('han',-.05),springer=('springer',-.1)),'brl'),('gata','Tre andra caféer',dict(varfor=('varför',-.05),valja='välja'),'hemma'),
  ('kort','Två stämplar kvar',dict(st=['han'],bara=('bara',-.05),glod='två',bel=['gratis']),'br'),('tatare','Desto tätare',dict(tio=('tiotusen',-.1),ju=('ju',-.05),tatare='tätare'),'lime'),
  ('ide','Samma idé i mobilen',dict(mobil=('mobilen',-.05)),'br'),('slut','Kommentera kaffe',None,'studio')],
 js="""kort:{ikon:'kaffe',namn:'Ditt café',typ:'Café',n:10,start:7,top:700,stampel:false,pres:[10],glod:[9,10],kvar:['3 kvar till en gratis kopp','2 kvar till en gratis kopp'],byt:[8],bel:[{t:'Gratis kopp',u:'vid tio stämplar',ikon:'kaffe',y:1412,v:80}],txt:H=>[{ljus:1,r:[{t:'Kanske för att',s:92},{t:'han bara har två kvar.',s:112,at:H.bara,c:'var(--main)'}]}]}""")
F['bulle']=dict(pal=('#A8591A','#F7E3C3','#E5C08A'),ord='BULLE',dm='Så gör vi i ett bageri',take=1,tr=2,
 sc=[('lordag','Lördag morgon',dict(kon=('det',-.05)),'brl'),('tisdag','Tisdag eftermiddag',dict(bullar=('bullarna',-.05),kvar='kvar'),'hemma'),
  ('vecka','Dubbla stämplar',dict(tis='tisdagen',dubbla='dubbla',lugnt='lugnt'),'brl'),('stapel','35 procent fler besök',dict(prog='belöning',kund=('besöken',-.05),mer='trettiofem',mer2=('procent',-.1)),'lime'),('slut','Kommentera bulle',None,'studio')],
 js="""kort:{ikon:'bulle'},stapel:{k:1.35,tal:'+35 %',a:'Kontrollgrupp',b:'Med belöning',kalla:'Källa: Paytronix, om Great Harvest Bread Co.<br>Stamkunders besök jämfört med en kontrollgrupp.',txt:H=>[{r:[{t:'En bagerikedja gav stamkunderna en belöning att sikta på.',s:84}],ut:H.kund},{r:[{t:'Besöken ökade med',s:88,at:H.kund},{t:'35 %',s:210,at:H.mer}]}]}""")
F['bukett']=dict(pal=('#2F6B4A','#D9EBDD','#A9CDB4'),ord='BUKETT',dm='Så gör vi i en butik',take=1,tr=-3,
 sc=[('mors','Mors dag',dict(bu=('buketterna',-.05)),'rosa'),('mars','En vanlig torsdag',dict(helt=('helt',-.05)),'hemma'),('halften','Nästan hälften',dict(nastan='nästan',svensk=('svenskarna',-.05),vardag='vardagen'),'brl'),
  ('kort','En stämpel för varje bukett',dict(en=('en#2',-.05),st=['stämpel','mobilen','varje','bukett',('bukett',.3)],sj=('den',-.05),bel=['sjätte']),'br'),('slut','Kommentera bukett',None,'studio')],
 js="""kort:{ikon:'blomma',namn:'Din butik',typ:'Blommor',n:5,pres:[5],kvar:%s,byt:[1,2,3,4,5],bel:[{t:'På huset',u:'den sjätte buketten',y:1345,v:80}],txt:H=>[{ljus:1,r:[{t:'De behöver bara en liten knuff.',s:116}],ut:H.en},{ljus:1,r:[{t:'En stämpel för varje bukett.',s:116,at:H.en}],ut:H.sj},{ljus:1,r:[{t:'Den sjätte är på huset.',s:128,at:H.sj}]}]}"""%json.dumps(kv(5,'en bukett på huset'),ensure_ascii=False))
F['lunch']=dict(pal=('#8E3B24','#EBCEC6','#DCB3A8'),ord='LUNCH',dm='Så gör vi på restaurang',take=1,tr=0,
 sc=[('bord','Han äter lunch',dict(mat='mat',service='service',nojd='nöjd'),'hemma'),('bredvid','Stället bredvid',dict(bredvid='bredvid',tankte='tänkte'),'hemma'),
  ('antal','8 av 10',dict(atta=.05,vuxna=('vuxna',-.05),ga=('med',0),fraga=('frågan',-.05)),'studio'),
  ('kort','En stämpel vid varje lunch',dict(st=['stämpel','lunch','tre',('samla',0),('samla',.2),('samla',.4),('samla',.6),('samla',.8),('samla',1.0)],tre=('efter',-.05),nio=('eller',-.05),fri=('gratis',-.1),bel=['rabatt',('gratis',0)]),'br'),('slut','Kommentera lunch',None,'studio')],
 js="""kort:{ikon:'bestick',namn:'Din restaurang',typ:'Lunch',n:9,top:700,pres:[3,9],kvar:['3 kvar till 10 %% rabatt','2 kvar till 10 %% rabatt','1 kvar till 10 %% rabatt','6 kvar till en gratis lunch','5 kvar till en gratis lunch','4 kvar till en gratis lunch','3 kvar till en gratis lunch','2 kvar till en gratis lunch','1 kvar till en gratis lunch','Belöning klar!'],byt:[1,2,3,4,5,6,7,8,9],bel:[{t:'10 %% rabatt',u:'efter tre luncher',ikon:'procent',y:1412,v:70,ut:1},{t:'Gratis lunch',u:'efter nio luncher',y:1412,h:80}],txt:H=>[{ljus:1,r:[{t:'En stämpel vid varje lunch.',s:120}],ut:H.tre},{ljus:1,r:[{t:'Efter tre kan han ta en',s:80,at:H.tre},{t:'rabatt.',s:150,at:H.bel[0],c:'var(--main)'}],ut:H.nio},{ljus:1,r:[{t:'Eller samla vidare till en',s:76,at:H.nio},{t:'gratis lunch.',s:150,at:H.fri,c:'var(--main)'}]}]},
 antal:{d:172,takt:.07,marke:1,ort:Array.from({length:10},(_,i)=>[82+i%%5*186,868+(i/5|0)*216]),ut:[3,8],kalla:'Källa: YouGov, 2020 (81 %%).',txt:H=>[{ljus:1,gap:10,r:[{t:'8 av 10',s:250,c:'var(--main)'},{t:'vuxna i Norden är redan med i ett lojalitetsprogram.',s:56,sans:1,at:H.vuxna}],ut:H.fraga},{ljus:1,r:[{t:'Är de med i ditt?',s:190,at:H.fraga}]}]}"""%())
SLUT=dict(vi=('vi',-.02),komm=('kommentera',-.05),ord=('@ord',0),dm=('skickar',-.1))
def hits(spec,toks,wt,t0of):
    def one(h):
        off=0
        if isinstance(h,(int,float)): return h
        if isinstance(h,tuple): h,off=h
        n=1
        if '#' in h: h,n=h.split('#'); n=int(n)
        k=[i for i,x in enumerate(toks) if norm(x)==norm(h)]
        assert len(k)>=n,(h,toks); return round(max(.02,t0of(wt[k[n-1]][0])+off),3)
    return {k:([one(x) for x in v] if isinstance(v,list) else one(v)) for k,v in spec.items()}
def bygg(f):
    c=F[f]; delar=[p.strip() for p in T[f].split('…')]; toks=[p.split() for p in delar]; allt=[x for p in toks for x in p]
    W=json.load(open(HERE/'rost'/('%s.json'%f)))['w']
    a=[norm(x) for x in allt]; b=[norm(x['w']) for x in W]; tid=[None]*len(a)
    for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
        if tag=='delete': continue
        for i in range(i1,i2):
            if tag=='equal': j=j1+i-i1; tid[i]=(W[j]['a'],W[j]['b'])
            else: s,e=W[j1]['a'],W[j2-1]['b']; n=i2-i1; tid[i]=(s+(e-s)*(i-i1)/n,s+(e-s)*(i-i1+1)/n)
    for i in range(len(tid)):
        if tid[i] is None:
            p=tid[i-1][1] if i else 0; q=next((x[0] for x in tid[i+1:] if x),p+.3); tid[i]=(p,max(p+.05,min(q,p+.4)))
    pau=json.load(open(HERE/'rost'/('%s.pau.json'%f)))   # quiet stretches in the take, found in the sound itself
    seg=[]; H={}; durs=[]; T0=0.0; pos=0
    for si,(id,namn,spec,st) in enumerate(c['sc']):
        n=len(toks[si]); wt=tid[pos:pos+n]; pos+=n; sp=dict(SLUT) if spec is None else spec
        if spec is None: sp['ord']=(c['ord'].lower(),0)
        A,Bb=wt[0][0],wt[-1][1]
        # the true edges: the end of the silence before, the start of the silence after
        inn=[p for p in pau if p[0]<A+.12 and p[1]>A-.35]; ute=[p for p in pau if p[1]>Bb-.1 and p[0]<Bb+.45]
        A=max(0,(inn[-1][1] if inn else A)-.03); Bb=(ute[0][0] if ute else Bb)+.05
        cut=[(A,Bb)]; 
        for p in pau:
            if p[0]>A+.1 and p[1]<Bb-.1 and p[1]-p[0]>.46: s,e=cut.pop(); cut+= [(s,p[0]+.05),(p[1]-.03,e)]
        pre=.16 if si==0 else .12; t=pre; mp=[]
        for s,e in cut: mp.append((s,e,t)); t+=e-s+.28
        end=t-.28
        def t0of(x,mp=mp):
            for s,e,q in mp:
                if x<=e+.02: return q+max(0,x-s)
            return mp[-1][2]+x-mp[-1][0]
        d=math.ceil((end+(1.75 if si==len(c['sc'])-1 else .14))/B)*B
        H[id]=hits(sp,toks[si],wt,t0of); durs.append((id,namn,d,st))
        seg+= [(round(s,3),round(e,3),round(T0+q,3)) for s,e,q in mp]; T0+=d
    ut=R/('br_'+f); shutil.rmtree(ut,ignore_errors=True); (ut/'modules').mkdir(parents=True); (ut/'assets').mkdir()
    for x in ('index.html','artifact-type'): os.symlink(R/'butik'/x,ut/x)
    for x in ('SchibstedGrotesk.woff2','hero.webp','slag.webp','logo.svg'): shutil.copy(R/'butik'/'assets'/x,ut/'assets'/x)
    M=ut/'modules'; shutil.copy(HERE/'lib'/'shared-1-kit.js',M); shutil.copy(HERE/'lib'/'shared-3-br.js',M)
    for id,*_ in durs:
        p=HERE/'filmer'/f/('scene-%s.js'%id); shutil.copy(p if p.exists() else HERE/'lib'/('scene-%s.js'%id),M)
    for p in (HERE/'filmer'/f).glob('shared-*.js'): shutil.copy(p,M)
    (M/'shared-2-tid.js').write_text('window.W ||= {};\nW.H = '+json.dumps(H)+';\nW.F = {ord:'+json.dumps(c['ord'])+',dm:'+json.dumps(c['dm'],ensure_ascii=False)+','+c['js']+'};\n')
    css=(R/'butik/modules/base.css').read_text().replace('--limedeep:#9FCB1E;','--limedeep:#9FCB1E; --b:%s; --bl:%s; --bd:%s;'%c['pal'])
    (M/'base.css').write_text(css.rstrip()+'\n'+(HERE/'lib/base.css').read_text())
    P=[((30,1420,1200,8),(1060,620,1080,-12)),((20,700,1120,-10),(1060,1460,1220,12)),((60,1520,1220,14),(1040,520,1020,-8))]
    KF=dict(hemma='second',studio='warm',lime='limedeep',rosa='rosedeep',kram='sand',rost='accent',br='b',brl='bd'); sc=[]
    for i,(id,namn,d,st) in enumerate(durs):
        h=H[id]; slag={'kort':lambda:h['st'][0],'stapel':lambda:h['mer'],'slut':lambda:h['vi'],'antal':lambda:h['ga']}.get(id); z=[[0,1.05,'outCubic'],[.6,1]] if not slag else [[slag(),1,'outExpo'],[slag()+.14,1.045,'inOutSine'],[slag()+.55,1,'hold']]
        th=[dict(id=n,label=l,kind='circle',at=[p[0],p[1],p[2],p[2]],color=KF[st],turn=p[3],depth=1,size=z) for n,l,p in zip(('kakavanster','kakahoger'),('Stor kaka vänster','Stor kaka höger'),P[i%3])]
        if st=='studio': th.append(dict(id='kakarost',label='Kaka i branschens färg',kind='circle',at=[1015,1700,760,760],color='b',turn=20,depth=.5,size=z))
        if id=='slut': th.append(dict(id='vag',label='Vågor',kind='circle',at=[540,1300,1900,1900],color='main',depth=0,**{'in':h['vi'],'out':h['vi']+1.3},show=[[h['vi'],.02,'outCubic'],[h['vi']+1.2,1]]))
        sc.append(dict(id=id,set=st,note=namn,cam=dict(zoom=1),things=th))
    (M/'shared.js').write_text('window.W ||= {};\nW.beat = 60 / 106.6667;\nW.plan = '+json.dumps(dict(v=1,palette=['ground','main','second','accent','warm','rose','rosedeep','sand','limedeep','b','bl','bd'],scenes=sc),ensure_ascii=False)+';\n')
    base=json.loads((R/'butik/modules/scenes.json').read_text()); base['scenes']=[dict(id=i,name=n,dur=round(d,4)) for i,n,d,_ in durs]; base['background']='#221A11'
    (M/'scenes.json').write_text(json.dumps(base,ensure_ascii=False))
    import score; (M/'score.js').write_text(score.score(f,durs,H,c['tr'],'alla')); (ut/'meta.json').write_text(json.dumps(dict(dur=T0,seg=seg,H=H,durs=durs)))
    print(f,'%.2f s'%T0,[(i,round(d,2)) for i,_,d,_ in durs]); return T0
if __name__=='__main__':
    sys.path.insert(0,str(HERE))
    for f in (sys.argv[1:] or F): bygg(f)
