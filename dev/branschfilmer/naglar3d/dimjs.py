# names and measures only: the builders are never called here
import json
s=open('sprites.py').read(); a=s.index('LISTA = ['); b=s.index("if __name__"); g={n:None for n in 'tumme dok finger kv kvinna trappa bod paket flaska siffra'.split()}
exec(s[a:b],g); D={n:[b_,h,cx,cy,cz] for n,f,b_,h,cx,cy,cz,sk in g['LISTA']}
D.update(fraga2=[20,22,4,-1,4]); open('dim.js','w').write('Object.assign(DIM, '+json.dumps(D)+');'); print(len(D))
