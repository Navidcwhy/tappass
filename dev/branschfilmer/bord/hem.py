# hem.py <antal> <mapp>: joins the last <antal> saved k.py results and unpacks the voice
import glob,re,os,sys,base64,hashlib,tarfile,io
P={}
for f in sorted(glob.glob('/tmp/claude-tool-results/*/toolu_*.txt'),key=os.path.getmtime)[-int(sys.argv[1]):]:
    for l in open(f,encoding='utf-8'):
        m=re.match(r'@(\d+)@(.*)@@$',l.rstrip('\n'))
        if m: P[int(m[1])]=m[2]
d=base64.b85decode(''.join(P[i] for i in sorted(P))); print(len(P),len(d),hashlib.sha256(d).hexdigest()[:12])
os.makedirs(sys.argv[2],exist_ok=True); tarfile.open(fileobj=io.BytesIO(d)).extractall(sys.argv[2],filter='data')
