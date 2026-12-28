# kant.py <mapp>: lets every shadow fade out before the edge of its picture, so that no faint rectangle shows around a thing. Safe to run again.
import sys,glob,numpy as np
from PIL import Image,PngImagePlugin
for f in sorted(glob.glob(sys.argv[1]+'/*_s.png')):
    im=Image.open(f)
    if im.info.get('kant'): continue
    a=np.asarray(im.convert('RGBA')).astype(np.float32).copy(); h,w=a.shape[:2]; m=.075*min(h,w); y=np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]; x=np.minimum(np.arange(w),np.arange(w)[::-1])[None]; u=np.clip(np.minimum(x,y)/m,0,1)
    a[...,3]=np.clip(a[...,3]-5,0,250)*255/250*(u*u*(3-2*u)); i=PngImagePlugin.PngInfo(); i.add_text('kant','1'); Image.fromarray(a.round().astype(np.uint8)).save(f,pnginfo=i); print(f.split('/')[-1],end=' ')
print()
