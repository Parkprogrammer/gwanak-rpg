import sys,glob
from PIL import Image,ImageDraw
fs=[f for f in sorted(glob.glob('out/*.jpg')) if not f.endswith('_n.jpg')]
if len(sys.argv)>1: fs=[f'out/{k}.jpg' for k in sys.argv[1].split(',')]
cells=[]
for f in fs:
    im=Image.open(f);w,h=im.size
    t=Image.new('RGB',(w*2,h*2))
    for i in range(2):
        for j in range(2): t.paste(im,(i*w,j*h))
    t=t.resize((600,int(600*h/w)));d=ImageDraw.Draw(t);d.text((5,5),f,fill=(255,0,0))
    cells.append(t)
cols=3;W=600;rows=(len(cells)+cols-1)//cols;H=max(c.size[1] for c in cells)
S=Image.new('RGB',(W*cols,H*rows),'white')
for i,c in enumerate(cells):S.paste(c,((i%cols)*W,(i//cols)*H))
S.save('sheet.jpg',quality=85)
