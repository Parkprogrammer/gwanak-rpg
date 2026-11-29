"""신축 건물 외벽 절차 텍스처 (신축, 누락 건물 스레드, 2026-11-29).
사진 픽셀을 쓰지 않고 코드로만 그린다. 형식은 tex/facades/facades.json(_format) 그대로:
가로 12 m x 세로 2개 층(층고 3.8 m), 위가 위층, 좌우, 상하 이음매 없이 반복, AO, 얼룩 구움, 노멀맵은 절반 해상도.
python3 tools/gen_newbldg_facade.py tex/facades
- 303 해동첨단공학관(2024): 공장 제작 유닛 외벽(OSC: 창, 마감, 단열 일체 모듈) → 층마다 은회색 금속 스팬드럴 띠 +
  1.5 m 간격 알루미늄 세로 핀 + 바닥까지 내려오는 유리, 칸 일부는 불투명 패널, 목구조(낙엽송 글루램) 건물이라 일부 핀은 나무색.
  재료, 색은 보도자료(외벽 OSC 모듈, 목구조)에서 온 '추정'이다(외벽 사진 미확인)."""
import sys,os,random,math
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
OUT=sys.argv[1] if len(sys.argv)>1 else 'tex/facades'
W,H=1024,648;FL=2;FH=H//FL;PXM=W/12.0;BAYS=8;BW=W/BAYS
def gen303():
  rnd=random.Random(303)
  img=Image.new('RGB',(W,H),'#9fb2bf');d=ImageDraw.Draw(img)
  hgt=np.zeros((H,W),np.float32)  # 높이(노멀맵용)
  spand=int(0.95*PXM)  # 스팬드럴(슬래브+창대) 높이
  for f in range(FL):
    y0=f*FH
    for i in range(BAYS):
      x0=int(i*BW);x1=int((i+1)*BW)
      solid=rnd.random()<0.22
      gy0=y0+spand;gy1=y0+FH
      if solid:  # 불투명 금속 패널(샴페인, 짙은 회색)
        c=rnd.choice([(196,190,176),(120,126,130),(204,200,190)])
        d.rectangle([x0,gy0,x1,gy1],fill=c)
        for k in range(3):d.line([x0,gy0+(gy1-gy0)*k//3,x1,gy0+(gy1-gy0)*k//3],fill=tuple(max(0,v-30) for v in c),width=2)
        hgt[gy0:gy1,x0:x1]=0.35
      else:  # 유리: 하늘 반사 그라디언트 + 아래 짙게 + 위 가로 창살(상부 고정창)
        for y in range(gy0,gy1):
          t=(y-gy0)/(gy1-gy0)
          r=int(128-62*t+rnd.randint(-2,2));g=int(146-64*t);b=int(158-56*t)
          d.line([x0,y,x1,y],fill=(r,g,b))
        ty=gy0+int(0.55*PXM)
        d.rectangle([x0,ty,x1,ty+5],fill=(70,76,80))
        # 사선 반사(옅게, 칸 안에서만)
        ov=Image.new('L',(x1-x0,gy1-gy0),0);od=ImageDraw.Draw(ov);sx=rnd.randint(30,int(BW)-10);ww=rnd.randint(18,40)
        od.polygon([(sx,0),(sx+ww,0),(sx+ww-60,gy1-gy0),(sx-60,gy1-gy0)],fill=38)
        img.paste((215,228,236),(x0,gy0,x1,gy1),ov)
        hgt[gy0:gy1,x0:x1]=0.0
      # 세로 핀(알루미늄 은색, 셋 중 하나는 낙엽송 나무색)
      wood=(i%3==1)
      fc=(176,124,78) if wood else (206,208,206)
      fw=int(0.16*PXM)
      d.rectangle([x0,y0,x0+fw,y0+FH],fill=fc)
      shm=Image.new('L',(14,FH-spand),0);sdm=ImageDraw.Draw(shm)
      for k in range(14):sdm.line([k,0,k,FH-spand],fill=int(110*(1-k/14)))
      img.paste((25,30,34),(x0+fw,y0+spand,x0+fw+14,y0+FH),shm)  # 핀 그림자
      if wood:
        for y in range(y0,y0+FH,3):d.line([x0,y,x0+fw,y],fill=(160+rnd.randint(-12,12),110+rnd.randint(-8,8),68),width=1)
      hgt[y0:y0+FH,x0:x0+fw]=1.0
    # 스팬드럴 띠: 은회색 금속 패널, 가로 줄눈, 아래 그림자
    for y in range(y0,y0+spand):
      t=(y-y0)/spand;v=int(214-14*t)
      d.line([0,y,W,y],fill=(v,v+2,v+2))
    d.line([0,y0+spand//2,W,y0+spand//2],fill=(168,170,170),width=2)
    for x in range(0,W,int(PXM*1.5)):d.line([x,y0,x,y0+spand],fill=(176,178,178),width=1)
    d.rectangle([0,y0,W,y0+4],fill=(232,234,234))
    hgt[y0:y0+spand,:]=0.7
    sh=Image.new('L',(W,40),0);sd=ImageDraw.Draw(sh)
    for k in range(40):sd.line([0,k,W,k],fill=int(120*(1-k/40)**2))
    img.paste((30,36,40),(0,y0+spand,W,y0+spand+40),sh)
  # 빗물 자국, 미세 노이즈
  a=np.asarray(img).astype(np.float32)
  rs=np.random.RandomState(303)
  a*=1+(rs.rand(H,W,1)-0.5)*0.05
  for k in range(40):
    x=rs.randint(0,W);y=rs.randint(0,H);L=rs.randint(30,140);w=rs.randint(1,3)
    for j in range(L):a[(y+j)%H,x:x+w]*=1-0.10*(1-j/L)
  img=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
  img.save(os.path.join(OUT,'303.jpg'),quality=80,optimize=True,progressive=True)
  # 노멀맵(절반 해상도, OpenGL +Y 위)
  h=Image.fromarray((hgt*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)).resize((W//2,H//2))
  hh=np.asarray(h).astype(np.float32)/255.0
  dx=(np.roll(hh,-1,1)-np.roll(hh,1,1))*3;dy=(np.roll(hh,-1,0)-np.roll(hh,1,0))*3
  n=np.dstack([-dx,dy,np.ones_like(hh)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
  Image.fromarray(((n*0.5+0.5)*255).astype(np.uint8)).save(os.path.join(OUT,'303_n.jpg'),quality=82,optimize=True)
  win=[0.11,(spand+2)/FH,0.98,0.995]
  wins=[[round((i+win[0])/BAYS,4),round((f+win[1])/FL,4),round((i+win[2])/BAYS,4),round((f+win[3])/FL,4)] for f in range(FL) for i in range(BAYS)]
  return win,wins
if __name__=='__main__':
  w,ws=gen303();print('win',[round(v,3) for v in w]);print(len(ws))
