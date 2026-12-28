# br/mix.py <film>: röst + musik + effekter till slutljud, sedan ihop med bilden
import sys,json,re,subprocess,numpy as np
sys.path.insert(0,'/home/claude/reel/render')
from scipy.io import wavfile
f=sys.argv[1]; m=json.load(open('br_%s/meta.json'%f)); DUR=m['dur']; SR=48000; N=int(round(DUR*SR))
src=open('mix.py').read().split('PLAN={')[0].replace('N=18*SR',''); exec(src)
G={k:json.loads(re.search(r'\{.*\}',open('br/gain_%s_%s.txt'%(f,k)).read())[0])['gain'] for k in('alla','musik','fx')}
x=rd('br/rost/%s.wav'%f); v=np.zeros(N); sp=[]
lev=lambda s:np.sqrt((s[np.abs(s)>.01]**2).mean())
hel=lev(x)
for a,b,t in m['seg']:
    b=min(b,len(x)/SR-.005); s=x[int(a*SR):int(b*SR)].copy(); n=int(.012*SR); s[:n]*=np.linspace(0,1,n); s[-n:]*=np.linspace(1,0,n)
    s*=10**(-19/20)/(lev(s)**.7*hel**.3); i=int(t*SR); e=min(N,i+len(s)); v[i:e]+=s[:e-i]; sp.append((t,t+b-a))
v=ff(v,'highpass=f=80,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=2.5,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=2')[:N]
L,_=lufs(v); v*=10**((-15.5-L)/20)
# musiken: lägre under rösten, lite upp i längre glapp, upp efter sista ordet
K=[(0,-13.5)]
for (a,b),(c,d) in zip(sp,sp[1:]):
    if c-b>.45: K+=[(b,-14),(b+.12,-11),(c-.12,-11),(c,-14)]
K+=[(sp[-1][1],-14),(sp[-1][1]+.4,-5),(DUR,-5)]
g=10**(np.interp(np.arange(N)/SR,[k[0] for k in K],[k[1] for k in K])/20)
mus=rd('br/ljud_%s_musik.wav'%f)[:N]*(G['alla']/G['musik']); fx=rd('br/ljud_%s_fx.wav'%f)[:N]*(G['alla']/G['fx'])
r=lambda y:20*np.log10(np.sqrt((y**2).mean())); talk=np.abs(v)>.01; mus*=10**((r(v[talk])-r((mus*g[:,None]).mean(1)[talk])-15)/20)   # samma avstånd i alla filmer
mix=mus*g[:,None]+fx*10**(-4/20)+v[:,None]; q=np.ones(N); n=int(.35*SR); q[-n:]=np.linspace(1,0,n); mix*=q[:,None]
L,_=lufs(mix); wavfile.write('br/ra.wav',SR,(mix*10**((-14-L)/20)).astype(np.float32))
subprocess.run(['ffmpeg','-v','error','-y','-i','br/ra.wav','-af','aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000','-c:a','pcm_s16le','br/slut_%s.wav'%f],check=True)
r=lambda y:20*np.log10(np.sqrt((y**2).mean())); talk=np.abs(v)>.01
print(f,'%.2f s'%DUR,'ljud',lufs(rd('br/slut_%s.wav'%f)),'röst över musik %.1f dB'%(r(v[talk])-r((mus*g[:,None]).mean(1)[talk])),'effekter topp %.2f'%np.abs(fx*10**(-4/20)).max())
