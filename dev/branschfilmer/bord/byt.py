# byt.py <ut.mp4> <start-slut> ...: renders these frame ranges again and swaps them into d1.mp4 + d2.mp4 (kept), then encodes once
import sys,subprocess,json
ut,bitar=sys.argv[1],[tuple(map(int,a.split('-'))) for a in sys.argv[2:]]
n1=int(subprocess.run('ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 d1.mp4',shell=True,capture_output=True,text=True).stdout.strip().strip(',')); N=round(json.load(open('tid.json'))['dur']*30)
for i,(a,b) in enumerate(bitar): print(subprocess.run(['node','/home/claude/reel/bord/rita.mjs','film','%d-%d'%(a,b),'p%d.mp4'%i],capture_output=True,text=True).stdout.count('/'),end=' ',flush=True)
F=[];C=[];p=0
def fran(a,b):   # frames a..b from the two halves
    for k,(o,e) in enumerate(((0,n1),(n1,N))):
        x,y=max(a,o),min(b,e)
        if y>x: F.append('[%d:v]trim=start_frame=%d:end_frame=%d,setpts=PTS-STARTPTS[c%d]'%(k,x-o,y-o,len(C))); C.append('[c%d]'%len(C))
for i,(a,b) in enumerate(bitar): fran(p,a); C.append('[%d:v]'%(i+3)); p=b
fran(p,N)
subprocess.run(['ffmpeg','-v','error','-y','-i','d1.mp4','-i','d2.mp4','-i','slut.wav']+sum([['-i','p%d.mp4'%i] for i in range(len(bitar))],[])+['-filter_complex',';'.join(F)+';'+''.join(C)+'concat=n=%d:v=1[v]'%len(C),'-map','[v]','-map','2:a']+'-c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -r 30 -c:a aac -b:a 192k -ar 48000 -movflags +faststart'.split()+[ut],check=True)
