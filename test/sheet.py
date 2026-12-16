import sys,glob
from PIL import Image
d,pat,out=sys.argv[1],sys.argv[2],sys.argv[3];h=int(sys.argv[4]) if len(sys.argv)>4 else 900
fs=sorted(glob.glob(d+'/'+pat));ims=[Image.open(f).convert('RGB') for f in fs]
ims=[i.resize((int(i.width*h/i.height),h),Image.LANCZOS) for i in ims]
o=Image.new('RGB',(sum(i.width for i in ims)+10*(len(ims)-1),h),'#888');x=0
for i in ims:o.paste(i,(x,0));x+=i.width+10
o.save(out);print(o.size,[f.split('/')[-1] for f in fs])
