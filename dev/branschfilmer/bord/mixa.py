# python3 ../bord/mixa.py [from-till ...]  the times (s) where the music falls silent before a big moment
import json,subprocess,numpy as np,sys
sys.path.insert(0,'/home/claude/reel/render')
from scipy.io import wavfile
UNDER=float(__import__('os').environ.get('UNDER',15)); m=json.load(open('tid.json')); DUR=m['dur']; SR=48000; N=int(round(DUR*SR)); G=json.load(open('gain.json'))
exec(open('/home/claude/reel/render/mix.py').read().split('PLAN={')[0].replace('N=18*SR',''))
x=rd('rost/rost.wav'); v=np.zeros(N); sp=[]; lev=lambda s:np.sqrt((s[np.abs(s)>.01]**2).mean()); hel=lev(x)
for a,b,t in m['seg']:
    b=min(b,len(x)/SR-.005); s=x[int(a*SR):int(b*SR)].copy(); n=int(.012*SR); s[:n]*=np.linspace(0,1,n); s[-n:]*=np.linspace(1,0,n); s*=10**(-19/20)/(lev(s)**.7*hel**.3); i=int(t*SR); e=min(N,i+len(s)); v[i:e]+=s[:e-i]; sp.append((t,t+b-a))
v=ff(v,'highpass=f=80,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=2.5,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=2')[:N]; L,_=lufs(v); v*=10**((-15.5-L)/20)
K=[(0,-12),(sp[0][0],-14)]
for (a,b),(c,d) in zip(sp,sp[1:]):
    if c-b>.45: K+=[(b,-14),(b+.12,-10.5),(c-.12,-10.5),(c,-14)]
K+=[(sp[-1][1],-14),(sp[-1][1]+.4,-5),(DUR,-5)]
g=10**(np.interp(np.arange(N)/SR,[k[0] for k in K],[k[1] for k in K])/20); z=np.arange(N)/SR
for q in sys.argv[1:]: e0,f0=map(float,q.split('-')); g=g*np.interp(z,[e0,e0+.12,f0-.01,f0],[1,.0,.0,1])
mus=rd('ljud_musik.wav')[:N]*(G['alla']/G['musik']); fx=rd('ljud_fx.wav')[:N]*(G['alla']/G['fx']); r=lambda y:20*np.log10(np.sqrt((y**2).mean())); talk=np.abs(v)>.01
mus*=10**((r(v[talk])-r((mus*g[:,None]).mean(1)[talk])-UNDER)/20); fxg=.24/np.percentile(np.abs(fx),99.95); print('effekter topp',np.abs(fx).max(),'skala',fxg); fx*=min(1.6,fxg)
mix=mus*g[:,None]+fx+v[:,None]; q=np.ones(N); n=int(.5*SR); q[-n:]=np.linspace(1,0,n); mix*=q[:,None]; L,_=lufs(mix); wavfile.write('ra.wav',SR,(mix*10**((-14-L)/20)).astype(np.float32))
subprocess.run(['ffmpeg','-v','error','-y','-i','ra.wav','-af','aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000','-c:a','pcm_s16le','slut.wav'],check=True)
print('%.2f s'%DUR,lufs(rd('slut.wav')),'röst över musik %.1f dB'%(r(v[talk])-r((mus*g[:,None]).mean(1)[talk])))
hp=lambda y:ff(y if y.ndim==1 else y.mean(1),'highpass=f=300')[:N]; h=lambda y:20*np.log10(np.sqrt((hp(y)[talk]**2).mean())); print('röst över musik i det som hörs i en telefon (över 300 Hz) %.1f dB'%(h(v)-h(mus*g[:,None])))
f=lambda t:20*np.log10(np.sqrt((x[max(0,int((t-.02)*SR)):int((t+.02)*SR)]**2).mean())+1e-6); print('kanter',' '.join('%d/%d'%(f(a+.012),f(b-.02)) for a,b,_ in m['seg']))
# the loudest effects against the voice, to find one that hides a word
w=int(.1*SR); E=[(20*np.log10(np.sqrt((fx[i:i+w]**2).mean())+1e-6)-20*np.log10(np.sqrt((v[i:i+w]**2).mean())+1e-6),i/SR) for i in range(0,N-w,w) if np.abs(v[i:i+w]).max()>.05]; print('effekter över rösten:',' '.join('%.1fs:%+.0f'%(t,d) for d,t in sorted(E,reverse=True)[:8]))
