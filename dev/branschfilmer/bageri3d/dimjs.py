import re,json,os
s=open('sprites.py').read(); ns={}
a=s.index('LISTA = ['); b=s.index("if __name__"); 
# names and measures only: builders are never called here
class X:
    def __getattr__(s,n): return lambda *a,**k: None
import types
g=dict(HUS=[{}]*4,siffra=None,**{n:None for n in 'hast slade hus gubbe vag skampale kal ugn hog tegel slagga mossa bok brod bulle gumma butik kund kundl'.split()})
exec(s[a:b],g); D={n:[b_,h,cx,cy,cz] for n,f,b_,h,cx,cy,cz,sk in g['LISTA']}
D.update(ljus=[22,22,4,-1.5,4],fraga2=[20,22,4,-1,4]); open('dim.js','w').write('Object.assign(DIM, '+json.dumps(D)+');'); print(len(D))
