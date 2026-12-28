# names and measures only: the builders are never called here
import json
s=open('sprites.py').read(); a=s.index('RO, GU, LI'); b=s.index("if __name__"); g={n:None for n in 'anna polis dam stand vas florist sang nattbord pall kund vissen bukett hink liten siffra'.split()}
exec(s[a:b],g); D={n:[b_,h,cx,cy,cz] for n,f,b_,h,cx,cy,cz,sk in g['LISTA']}
D.update(mynt=[6,5,.4,0,.2],fraga2=[20,22,4,-1,4]); open('dim.js','w').write('Object.assign(DIM, '+json.dumps(D)+');'); print(len(D))
