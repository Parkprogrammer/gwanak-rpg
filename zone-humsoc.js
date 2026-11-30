/* 인문대, 사회대, 경영대, 법대 구역 건물 (zone-humsoc.js), 2026-11-29 구역 건물 에셋 작업
   일반 상자로만 있던 동을 사진(나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진, 참고만) 특징에 맞춘 절차 모델로 다시 짓는다.
   맡은 동: 인문관 1, 2, 3, 4(신양인문학술정보관), 5, 6, 7(인문대학), 8(두산인문관), 14(인문관 7), 사회과학관 16, 신양사회과학학술정보관 16-1,
            LG경영관 59(서쪽 끝 59-1 매니지먼트센터 포함, 58동은 sk-hall.js 몫), 동원생활관 113, 법학관 15, 법학관 2 17, 근대법학교육100주년기념관 84.
            자하연 옆 해방터(포장 광장, 게시판)와 아방궁(벽돌 기둥 퍼걸러 쉼터).
   외관(사진에서 읽은 것)
   - 인문관 1~3, 5~7: 1970년대 동. 흰 콘크리트 층 띠와 기둥 틀 사이에 짙은 갈색 벽돌, 벽돌 속 네모 창, 깊이 내민 지붕 처마. 5동은 1층 유리.
     1~8동은 안에서 이어져 있어(나무위키) 가까운 동끼리 2층 높이 유리 연결 통로를 놓는다.
   - 4동: 파랑, 청록, 회색 유리 모자이크 외벽, 1층 흰 기둥과 유리. 8동: 황갈색 벽돌과 좁은 세로 창 줄. 14동: 나무색 세로 루버, 맨 위 유리층, 1층 유리 필로티.
   - 16동: 흰 콘크리트와 네모 창 줄, 가운데 둥근 유리 원통. 16-1동: 흰 틀과 가로 띠창, 1층 유리.
   - 58동: 동쪽 구관 붉은 벽돌 6층, 서쪽 신관 밝은 회색 패널과 세로 창(1990 구관, 나무위키). 59동: 짙은 반사 유리 커튼월 7층(1998, 나무위키).
     59-1: 2019 서측 6층 신축, 연분홍 회색 석재와 좁은 세로 창, 2, 3층 58동 신관과 구름다리(나무위키).
   - 113동: 베이지 석재 격자와 청록 유리. 15동: 밝은 회색 패널과 세로 핀, 맨 위 유리 띠. 17동: 붉은 벽돌과 흰 틀, 가운데 유리 줄, 주황 처마. 84동: 2층 석재.
   추정: 층수(사진에서 센 값), 16동 유리 원통 위치, 59-1 경계(x 118), 해방터와 아방궁 자리(인문대 동 사이 빈터, 자하연 북동쪽 물가 빈터).
   구조: 동마다 b.mesh 의 geometry, material 만 바꾼다(재질 하나, 그리기 호출 1). b.p(충돌, 길찾기), 문, 건물 카드, 실내 진입, 이름표는 그대로.
         해방터와 아방궁은 같은 재질의 메시 하나(호출 1). 텍스처는 캔버스 아틀라스 한 장(데스크톱 1024, 휴대폰 512)과 발광, 거칠기 맵.
         시야 거리(700m, 휴대폰 450m) 안에서는 아무것도 숨기지 않는다. 밤 창은 NightLights.patch(world 칸).
   ?humsoc=0 이면 아무것도 하지 않는다(buildings.js 가 일반 상자로 짓는다).
   API: window.ZoneHumSoc = { ready, off, owns(b), stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.ZoneHumSoc={ready:false,off:QS.get("humsoc")==="0",stats:{},owns:()=>false};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 동별 설정 ─────────
   ty: 외벽 종류, nf: 지상 층수(사진에서 셈, 추정), fh: 층고, g: 1층 유리 */
const CFG={
 "1":{ty:"hum",nf:4,fh:3.7},"2":{ty:"hum",nf:4,fh:3.7},"3":{ty:"hum",nf:4,fh:3.7},"5":{ty:"hum",nf:4,fh:3.7,g:1},
 "6":{ty:"hum",nf:4,fh:3.7},"7":{ty:"hum",nf:4,fh:3.7},
 "4":{ty:"mosaic",nf:5,fh:3.8,g:1},"8":{ty:"tan",nf:7,fh:3.6},"14":{ty:"wood",nf:5,fh:4.0,g:1},
 "16":{ty:"punch",nf:7,fh:3.6,drum:1},"16-1":{ty:"ribbon",nf:4,fh:3.9,g:1},
 "59":{ty:"dark",nf:7,fh:4.0,split:{x:118,nf:6,ty:"mgmt"}},
// 57, 57-1, 83 은 zone-south.js 몫(겹치지 않게 뺌)
 "72":{ty:"lawlib",nf:5,fh:4.0,g:1},"@자하연식당":{ty:"jaha",nf:3,fh:4.2},
 "113":{ty:"beige",nf:4,fh:3.9,g:1},"15":{ty:"grayfin",nf:6,fh:3.8,g:1},"17":{ty:"redframe",nf:5,fh:3.8},"84":{ty:"stone",nf:2,fh:4.2}};
const HUM=new Set(["1","2","3","4","5","6","7","8"]);
API.owns=b=>!!(b&&!(b.dong==="72"&&window.LawLib&&!LawLib.off)&&((b.dong&&CFG[b.dong])||CFG["@"+b.name]));// 72동은 law-library.js 가 켜져 있으면 그쪽 몫

/* ───────── 지오메트리 도우미(b200.js 와 같은 방식) ───────── */
function Acc(){return {p:[],n:[],u:[],c:[]};}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function toGeo(A){const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(A.n,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(A.u,2));g.setAttribute("color",new T.Float32BufferAttribute(A.c,3));g.addGroup(0,A.p.length/3,0);
  g.computeBoundingSphere();g.computeBoundingBox();return g;}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return [Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz),[a[0]+dx*t,a[1]+dz*t]];}
function polyDist(x,z,P){let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length])[0]);return d;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function outN(a,c,P){const n=normRaw(a,c);const mx=(a[0]+c[0])/2+n[0]*0.2,mz=(a[1]+c[1])/2+n[1]*0.2;return pip(mx,mz,P)?[-n[0],-n[1]]:n;}
function area(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];}return s/2;}
// 다각형 정리: 겹친 점, 거의 일직선인 점 빼기
function clean(P){let Q=[];for(const q of P){const l=Q[Q.length-1];if(!l||Math.hypot(l[0]-q[0],l[1]-q[1])>0.4)Q.push([q[0],q[1]]);}
  if(Q.length>2&&Math.hypot(Q[0][0]-Q[Q.length-1][0],Q[0][1]-Q[Q.length-1][1])<0.4)Q.pop();
  for(let it=0;it<3;it++){const R=[];for(let i=0;i<Q.length;i++){const a=Q[(i-1+Q.length)%Q.length],b=Q[i],c=Q[(i+1)%Q.length];
      const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(cr>0.25||Q.length-(Q.length-R.length)<=3)R.push(b);}Q=R.length>=3?R:Q;}
  return Q;}
// 바깥으로 d 민 다각형(마이터, 날카로운 꼭짓점은 줄임)
function offsetPoly(p,d){const n=p.length,out=[];const s=area(p)>0?1:-1;
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const n1=normRaw(a,b).map(v=>v*s),n2=normRaw(b,c).map(v=>v*s);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.4,mx*n1[0]+mz*n1[1]),1,2.2);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}
  return out;}
// 반평면 x<X(keepLess) 또는 x>X 로 자르기
function clipX(P,X,keepLess){const inside=q=>keepLess?q[0]<=X:q[0]>=X;const out=[];
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const ia=inside(a),ic=inside(c);
    if(ia)out.push(a);if(ia!==ic){const t=(X-a[0])/(c[0]-a[0]);out.push([X,a[1]+(c[1]-a[1])*t]);}}
  return clean(out);}

/* ───────── 텍스처 아틀라스 4×4(한 칸 = 3.6m × 3.8m, 한 층 한 칸) ─────────
   0 인문 벽돌 띠 1 인문 1층 유리 2 유리 모자이크 3 황갈 벽돌 세로창 4 나무 루버 5 흰 네모창 6 흰 띠창 7 붉은 벽돌 창
   8 연회색 패널 세로창 9 짙은 반사 유리 10 베이지 석재 창 11 청록 유리 12 회색 핀 유리 13 석재 패널 14 1층 유리 15 마감 3×3 */
const TL={HUM:0,HUMG:1,MOS:2,TAN:3,WOOD:4,PUNCH:5,RIB:6,RED:7,PANEL:8,DARK:9,BEIGE:10,GREEN:11,FIN:12,STONE:13,GLASS:14,TRIM:15,METAL:16,STRIPE:17,ORANGE:18,JAHA:19};
const NR=5;// 아틀라스 4열 × 5행
// 마감 3×3: 0 흰 콘크리트 1 옥상 회색 2 짙은 금속 3 주황 처마 4 게시판 5 나무 6 붉은 벽돌 포장 7 밝은 회색 포장 8 붉은 벽돌 기둥
const TR={WHITE:0,ROOF:1,METAL:2,ORANGE:3,BOARD:4,WOOD:5,PAVR:6,PAVG:7,BRICK:8};
const BAY=3.6,FHT=3.8;
function tileUV(t,fu,fv){const flip=t&32;t&=31;if(flip)fu=1-fu;const col=t&3,row=t>>2;return [(col+0.004+fu*0.992)/4,1-(row+1)/NR+(0.004+fv*0.992)/NR];}
function trimUV(r,fu,fv){const col=r%3,row=(r/3)|0;const u0=3/4,v0=0;// 칸 15 = 4열 4행 마지막
  return [u0+(col+0.06+fu*0.88)/12,1-(v0+3)/NR-(row+1)/(3*NR)+(0.06+fv*0.88)/(3*NR)];}
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function atlas(S){
  const SH=S*NR/4,[c,g]=cv(S,SH),[ce,ge]=cv(S/2,SH/2),[cr,gr]=cv(S/4,SH/4);
  ge.fillStyle="#000";ge.fillRect(0,0,S/2,SH/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,S/4,SH/4);
  const TW=S/4,TH=S/4,mx=TW/BAY,my=TH/FHT;
  let x0=0,y0=0;
  const at=t=>{x0=(t&3)*TW;y0=(t>>2)*TH;};
  const Y=m=>y0+TH-m*my;
  // 미터 단위 사각형(x: 칸 왼쪽부터, y: 바닥부터)
  const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x0+x*mx,Y(y+h),w*mx,h*my);};
  const RM=(x,y,w,h,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect((x0+x*mx)/4,Y(y+h)/4,w*mx/4+0.5,h*my/4+0.5);};
  const EM=(x,y,w,h,col)=>{ge.fillStyle=col;ge.fillRect((x0+x*mx)/2,Y(y+h)/2,w*mx/2,h*my/2);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:240;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd()*0.6)})`;g.fillRect(x0+rnd()*TW,y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}};
  const grad=(x,y,w,h,c0,c1,c2)=>{const gd=g.createLinearGradient(0,Y(y+h),0,Y(y));gd.addColorStop(0,c0);gd.addColorStop(0.5,c1);gd.addColorStop(1,c2);g.fillStyle=gd;g.fillRect(x0+x*mx,Y(y+h),w*mx,h*my);};
  // 창: 들인 그늘, 유리, 블라인드, 틀, 밤 불빛
  const win=(x,y,w,h,o)=>{o=o||{};R(x,y,w,h,o.frame||"#2f3134");const f=o.f==null?0.06:o.f;
    grad(x+f,y+f,w-2*f,h-2*f,o.g0||"#8fa6b2",o.g1||"#4a5f6b",o.g2||"#26343c");
    if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${222+rnd()*30|0},${215+rnd()*25|0},${198+rnd()*20|0},0.75)`;g.fillRect(x0+(x+f)*mx,Y(y+h-f),(w-2*f)*mx,h*my*(0.1+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(x0+(x+f+w*0.1)*mx,Y(y+h-f),w*0.15*mx,(h-2*f)*my*0.7);
    if(o.mull)for(let k=1;k<o.mull;k++)R(x+w*k/o.mull-0.025,y,0.05,h,o.frame||"#2f3134");
    if(o.tr)R(x,y+o.tr,w,0.05,o.frame||"#2f3134");
    g.fillStyle="rgba(0,0,0,0.35)";g.fillRect(x0+x*mx,Y(y+h),w*mx,0.1*my);g.fillRect(x0+x*mx,Y(y+h),0.08*mx,h*my);
    RM(x+f,y+f,w-2*f,h-2*f,34,110);if(o.lit!==false)EM(x+f,y+f,w-2*f,h-2*f,o.em||"#ffd9a0");};
  const brick=(x,y,w,h,pal,ch,cw,mort)=>{g.fillStyle=mort;g.fillRect(x0+x*mx,Y(y+h),w*mx,h*my);const chp=ch*my,cwp=cw*mx;
    for(let r=0,yy=Y(y)-chp;yy>Y(y+h)-chp;r++,yy-=chp)for(let xx=x0+x*mx-(r%2)*cwp/2;xx<x0+(x+w)*mx;xx+=cwp){const q=rnd(),k=0.85+rnd()*0.28,col=pal[q<0.12?0:q<0.3?1:2];
      g.fillStyle=`rgb(${col[0]*k|0},${col[1]*k|0},${col[2]*k|0})`;const xa=Math.max(xx,x0+x*mx),xb=Math.min(xx+cwp-1,x0+(x+w)*mx);const ya=Math.max(yy+0.6,Y(y+h));if(xb>xa)g.fillRect(xa+0.4,ya,xb-xa-0.4,Math.min(chp-1,yy+chp-ya-0.5));}};
  const lineJ=(xs,ys,col)=>{g.fillStyle=col;for(const x of xs)g.fillRect(x0+x*mx-0.5,y0,1.2,TH);for(const y of ys)g.fillRect(x0,Y(y)-0.5,TW,1.2);};
  // 0 인문 벽돌 띠: 짙은 갈색 벽돌, 바닥 흰 슬래브 띠 0.5m, 창 1.8 × 1.45
  const BR_HUM=[[70,46,36],[112,74,56],[92,60,46]];
  sd=11;at(TL.HUM);brick(0,0,BAY,FHT,BR_HUM,0.075,0.23,"#9a8a7c");R(0,0,BAY,0.62,"#eceae4");R(0,0.62,BAY,0.04,"rgba(40,30,25,0.35)");RM(0,0,BAY,0.62,215,0);
  R(0.85,1.0,1.9,0.08,"#e3ded4");win(0.9,1.08,1.8,1.45,{mull:2,tr:1.0});noise(250,0.06);
  // 1 인문 1층 유리: 흰 슬래브 위 유리문 칸
  sd=12;at(TL.HUMG);R(0,0,BAY,FHT,"#e7e3dc");win(0.15,0.2,3.3,2.9,{mull:3,tr:2.3,g0:"#a8bcc4",g1:"#5e7580",g2:"#34434b",blind:false});R(0,3.2,BAY,0.6,"#ebe8e1");RM(0,3.2,BAY,0.6,215,0);
  // 2 유리 모자이크: 0.6m 네모, 파랑 청록 회색
  sd=13;at(TL.MOS);{const PAL=["#3a86a8","#5fb8d2","#b4cdd8","#8a9ca6","#5a7f95","#dce7ea","#2e5d78","#93d3df","#7a93a0","#c3dde4","#e9eff0"];
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){const x=i*0.6,y=j*0.6-0.4;const col=PAL[(rnd()*PAL.length)|0];R(x,y,0.6,0.6,col);
      g.fillStyle="rgba(255,255,255,"+(0.05+rnd()*0.12)+")";g.fillRect(x0+x*mx,Y(y+0.6),0.6*mx,0.2*my);RM(x,y,0.6,0.6,26+rnd()*30|0,120);
      if(y>0.6&&y<3.0&&rnd()<0.55)EM(x+0.04,y+0.04,0.52,0.52,"#ffe2b4");}
    lineJ([0,0.6,1.2,1.8,2.4,3.0,3.6],[0.2,0.8,1.4,2.0,2.6,3.2],"#c5ccd0");R(0,0,BAY,0.2,"#d8dcdc");}
  // 3 황갈 벽돌, 좁은 세로창 두 줄(넓은 것 하나, 좁은 것 하나)
  sd=14;at(TL.TAN);brick(0,0,BAY,FHT,[[184,124,82],[222,162,112],[206,144,98]],0.09,0.29,"#d6c6ae");
  win(0.45,0.35,0.75,3.1,{frame:"#232528",tr:1.1,g0:"#7b8f99",g1:"#394952",g2:"#1c262c"});win(2.35,0.35,0.42,3.1,{frame:"#232528",g0:"#7b8f99",g1:"#394952",g2:"#1c262c"});noise(200,0.05);
  // 4 나무 루버: 유리 위 0.45m 간격 나무색 세로 루버, 바닥 슬래브 띠
  sd=15;at(TL.WOOD);grad(0,0,BAY,FHT,"#6f8792","#33444d","#1e2a31");for(let k=0;k<8;k++)EM(k*0.45+0.12,0.7,0.24,2.8,"#ffe0b0");RM(0,0,BAY,FHT,30,110);
  for(let k=0;k<8;k++){const x=k*0.45+0.02;R(x,0.55,0.2,3.25,"#b8743f");R(x,0.55,0.06,3.25,"#d79560");R(x+0.16,0.55,0.04,3.25,"#7a4628");RM(x,0.55,0.2,3.25,190,0);}
  R(0,0,BAY,0.55,"#d9d6cf");R(0,0.55,BAY,0.04,"rgba(0,0,0,0.3)");RM(0,0,BAY,0.55,210,0);
  // 5 흰 네모창 두 개
  sd=16;at(TL.PUNCH);R(0,0,BAY,FHT,"#e6e1d6");noise(260,0.05);lineJ([0,1.8],[0.02],"rgba(120,115,105,0.35)");
  for(const x of [0.35,2.05]){R(x-0.05,1.0,1.3,0.07,"#d3cdc1");win(x,1.07,1.2,1.4,{mull:2});}
  // 6 흰 띠창
  sd=17;at(TL.RIB);R(0,0,BAY,FHT,"#ebe9e4");noise(200,0.04);win(0,1.0,BAY,1.95,{mull:4,f:0.04,g0:"#93a9b5",g1:"#4b6270",g2:"#2b3a43"});R(0,2.95,BAY,0.08,"#cfcbc4");
  // 7 붉은 벽돌 창
  sd=18;at(TL.RED);brick(0,0,BAY,FHT,[[120,52,38],[160,78,56],[142,64,46]],0.075,0.23,"#b7a596");R(0.9,2.62,1.8,0.18,"#cfc8bd");R(0.9,0.85,1.8,0.08,"#cfc8bd");win(1.0,0.93,1.6,1.68,{mull:2,tr:1.2});noise(200,0.05);
  // 8 연분홍 회색 석재 패널, 세로창
  sd=19;at(TL.PANEL);R(0,0,BAY,FHT,"#cdbfb5");for(let i=0;i<3;i++)for(let j=0;j<2;j++){const k=0.94+rnd()*0.1;g.fillStyle=`rgba(${205*k|0},${190*k|0},${180*k|0},1)`;g.fillRect(x0+i*1.2*mx+1,Y(j*1.9+1.9)+1,1.2*mx-2,1.9*my-2);}
  lineJ([0,1.2,2.4],[0,1.9],"#9c8f87");RM(0,0,BAY,FHT,175,10);win(1.35,0.45,0.55,2.9,{frame:"#3a3b3d",tr:2.1,blind:false});
  // 9 짙은 반사 유리
  sd=20;at(TL.DARK);grad(0,0,BAY,FHT,"#5d7487","#26323d","#141b22");for(let k=0;k<4;k++){g.fillStyle=`rgba(190,215,235,${0.05+rnd()*0.1})`;g.fillRect(x0+rnd()*TW,y0,4+rnd()*14,TH);}
  RM(0,0,BAY,FHT,18,160);for(let k=0;k<3;k++)EM(k*1.2+0.06,0.95,1.08,2.7,"#ffe7c4");lineJ([0,1.2,2.4],[0.9,0.02],"#202830");
  // 10 베이지 석재 격자 + 창
  sd=21;at(TL.BEIGE);R(0,0,BAY,FHT,"#dccfb6");for(let i=0;i<4;i++)for(let j=0;j<5;j++){const k=0.95+rnd()*0.08;g.fillStyle=`rgb(${220*k|0},${207*k|0},${182*k|0})`;g.fillRect(x0+i*0.9*mx+1,Y(j*0.76+0.76)+1,0.9*mx-2,0.76*my-2);}
  RM(0,0,BAY,FHT,190,0);win(0.9,1.0,1.8,1.55,{mull:2,frame:"#3d4a48",g0:"#88a8a4",g1:"#3f6461",g2:"#22383a"});
  // 11 청록 유리
  sd=22;at(TL.GREEN);grad(0,0,BAY,FHT,"#86b7ae","#3f7a72","#244a46");RM(0,0,BAY,FHT,22,130);for(let k=0;k<3;k++)EM(k*1.2+0.06,0.95,1.08,2.75,"#f4f0dc");
  R(0,0,BAY,0.85,"#3b5f5a");lineJ([0,1.2,2.4],[0.85,3.75],"#c9d6d2");
  // 12 회색 핀 + 유리
  sd=23;at(TL.FIN);R(0,0,BAY,FHT,"#c8c9c5");win(0.35,0.6,2.9,2.9,{mull:2,tr:2.2,frame:"#5a5e60",g0:"#9db1ba",g1:"#577080",g2:"#2f3e47"});R(0,0,0.3,FHT,"#dedfdb");R(3.3,0,0.3,FHT,"#dedfdb");R(0.3,0,0.06,FHT,"rgba(0,0,0,0.25)");noise(150,0.04);
  // 13 석재 패널(창 없음)
  sd=24;at(TL.STONE);for(let i=0;i<3;i++)for(let j=0;j<4;j++){const k=0.93+rnd()*0.1;g.fillStyle=`rgb(${200*k|0},${192*k|0},${176*k|0})`;g.fillRect(x0+i*1.2*mx,Y(j*0.95+0.95),1.2*mx,0.95*my);}lineJ([0,1.2,2.4],[0,0.95,1.9,2.85],"#8f877a");RM(0,0,BAY,FHT,200,0);noise(300,0.05);
  // 14 1층 유리(밝은 상점 유리, 짙은 틀)
  sd=25;at(TL.GLASS);R(0,0,BAY,FHT,"#d8d6d0");win(0.1,0.15,3.4,3.2,{mull:3,tr:2.6,frame:"#33373a",g0:"#b9ccd2",g1:"#6c8790",g2:"#3a4c54",blind:false,em:"#fff0d2"});R(0,3.35,BAY,0.45,"#dcd9d2");
  // 15 마감 3×3
  {at(TL.TRIM);const sw=TW/3,shh=TH/3;const sub=(r,fn)=>{const sx=x0+(r%3)*sw,sy=y0+((r/3)|0)*shh;g.save();g.beginPath();g.rect(sx,sy,sw,shh);g.clip();fn(sx,sy,sw,shh);g.restore();};
    const RMs=(r,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect((x0+(r%3)*sw)/4,(y0+((r/3)|0)*shh)/4,sw/4+0.5,shh/4+0.5);};
    sd=40;sub(TR.WHITE,(x,y,w,h)=>{g.fillStyle="#ecebe6";g.fillRect(x,y,w,h);for(let i=0;i<120;i++){g.fillStyle=`rgba(90,90,85,${0.03+rnd()*0.05})`;g.fillRect(x+rnd()*w,y+rnd()*h,1+rnd()*2,1+rnd()*2);}});RMs(TR.WHITE,215,0);
    sub(TR.ROOF,(x,y,w,h)=>{g.fillStyle="#8d8f8b";g.fillRect(x,y,w,h);for(let i=0;i<300;i++){const v=110+rnd()*80|0;g.fillStyle=`rgb(${v},${v},${v-4})`;g.fillRect(x+rnd()*w,y+rnd()*h,1.5,1.5);}});RMs(TR.ROOF,240,0);
    sub(TR.METAL,(x,y,w,h)=>{g.fillStyle="#404347";g.fillRect(x,y,w,h);g.fillStyle="rgba(255,255,255,0.08)";g.fillRect(x,y,w,h*0.3);});RMs(TR.METAL,110,150);
    sub(TR.ORANGE,(x,y,w,h)=>{g.fillStyle="#cf6e3c";g.fillRect(x,y,w,h);g.fillStyle="rgba(0,0,0,0.12)";for(let k=0;k<6;k++)g.fillRect(x+k*w/6,y,1,h);});RMs(TR.ORANGE,150,40);
    sub(TR.BOARD,(x,y,w,h)=>{g.fillStyle="#3f6a52";g.fillRect(x,y,w,h);for(let i=0;i<9;i++){const C=["#f4efe0","#f6d36b","#e9a0a0","#a7cbe8","#ffffff","#c9e3b0"];g.fillStyle=C[(rnd()*C.length)|0];g.fillRect(x+4+rnd()*(w-26),y+4+rnd()*(h-30),12+rnd()*12,16+rnd()*12);}});RMs(TR.BOARD,200,0);
    sub(TR.WOOD,(x,y,w,h)=>{g.fillStyle="#8a5a36";g.fillRect(x,y,w,h);for(let k=0;k<8;k++){g.fillStyle=k%2?"#7a4d2e":"#94633e";g.fillRect(x,y+k*h/8,w,h/8-1);}});RMs(TR.WOOD,210,0);
    sub(TR.PAVR,(x,y,w,h)=>{g.fillStyle="#7a4a3c";g.fillRect(x,y,w,h);const n=6;for(let i=0;i<n;i++)for(let j=0;j<n*2;j++){const k=0.85+rnd()*0.25;g.fillStyle=`rgb(${168*k|0},${90*k|0},${70*k|0})`;g.fillRect(x+i*w/n+((j%2)*w/n/2)%w+1,y+j*h/(n*2)+1,w/n-2,h/(n*2)-2);}});RMs(TR.PAVR,225,0);
    sub(TR.PAVG,(x,y,w,h)=>{g.fillStyle="#9b9a95";g.fillRect(x,y,w,h);const n=4;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=0.92+rnd()*0.12;g.fillStyle=`rgb(${196*k|0},${194*k|0},${188*k|0})`;g.fillRect(x+i*w/n+1,y+j*h/n+1,w/n-2,h/n-2);}});RMs(TR.PAVG,225,0);
    sub(TR.BRICK,(x,y,w,h)=>{g.fillStyle="#b9a796";g.fillRect(x,y,w,h);for(let j=0;j<12;j++)for(let i=-1;i<4;i++){const k=0.85+rnd()*0.25;g.fillStyle=`rgb(${150*k|0},${66*k|0},${46*k|0})`;g.fillRect(x+i*w/3+(j%2)*w/6+1,y+j*h/12+1,w/3-2,h/12-2);}});RMs(TR.BRICK,220,0);}
  // 16 회색 금속 가로 패널 + 작은 네모창(83동 곡면)
  sd=26;at(TL.METAL);for(let j=0;j<5;j++){const k=0.94+rnd()*0.08;R(0,j*0.76,BAY,0.76,`rgb(${150*k|0},${156*k|0},${162*k|0})`);R(0,j*0.76,BAY,0.03,"#6f757b");}RM(0,0,BAY,FHT,90,170);
  win(1.4,1.3,0.8,0.8,{frame:"#55595d",blind:false});
  // 17 연회색 금속 패널 + 파란 띠 + 둥근 창(57동)
  sd=27;at(TL.STRIPE);R(0,0,BAY,FHT,"#d3d6d8");lineJ([0,1.2,2.4],[1.27,2.54],"#a9aeb2");R(0,0.35,BAY,0.16,"#3d6fb0");RM(0,0,BAY,FHT,120,120);RM(0,0.35,BAY,0.16,150,60);
  win(0.25,1.0,1.9,1.7,{mull:2,frame:"#4c5257"});g.fillStyle="#3a4a52";g.beginPath();g.arc(x0+3.0*mx,Y(1.9),0.36*mx,0,7);g.fill();g.fillStyle="#7aa0b4";g.beginPath();g.arc(x0+3.0*mx,Y(1.9),0.28*mx,0,7);g.fill();
  // 18 주황 패널 + 네모창(57-1동)
  sd=28;at(TL.ORANGE);R(0,0,BAY,FHT,"#d88e52");for(let i=0;i<3;i++){const k=0.94+rnd()*0.1;R(i*1.2,0,1.2,FHT,`rgba(${226*k|0},${150*k|0},${92*k|0},0.6)`);}lineJ([0,1.2,2.4],[0.02],"#a8683a");RM(0,0,BAY,FHT,160,30);
  win(0.5,1.0,1.1,1.55,{frame:"#3c3e40"});win(2.0,1.0,1.1,1.55,{frame:"#3c3e40"});
  // 19 흰 격자 틀 + 파란 유리(자하연식당 위층)
  sd=29;at(TL.JAHA);grad(0,0,BAY,FHT,"#5a93d0","#2f6aa8","#1f4a7c");RM(0,0,BAY,FHT,22,130);EM(0.3,0.5,3.0,2.9,"#fff0d0");
  for(let k=0;k<4;k++)R(0.15+k*0.75*1.25,0.4,0.05,3.1,"#cfd8e0");R(0,0,BAY,0.45,"#eeeeea");R(0,3.45,BAY,0.35,"#eeeeea");R(0,0,0.3,FHT,"#f1f1ed");R(3.3,0,0.3,FHT,"#f1f1ed");RM(0,0,BAY,0.45,215,0);
  return {map:tx(c,true),emi:tx(ce,true),rmt:tx(cr,false)};}

/* ───────── 짓기 ───────── */
let G=null,gh=null;
function boxT(A,q,y0,w,h,d,ry,side,top,k){// side/top: 타일 번호(0~14) 또는 마감 칸(100+r)
  const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const tt=n[1]!==0?top:side;
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const t=tt>=100?trimUV(tt-100,UVQ[i][0],UVQ[i][1]):tileUV(tt,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.55:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}
const TRM=r=>100+r;
// 벽: 변마다 칸(약 3.6m) × 층. 칸 아래는 지면 - 0.6m 까지만
function walls(A,P,o){let n=0;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/BAY));const e={a,c,L,n:nn,i};
    for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
      for(let f=o.f0;f<o.f1;f++){const y0=o.Y0+f*o.fh,y1=y0+o.fh;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=o.tile(e,md,f,k,nb);if(tl<0)continue;
        const shade=(0.86+0.14*Math.abs(nn[0]))*(f<=0?0.92:1);
        const V=(p,y,fu)=>{const uv=tileUV(tl,fu,clamp((y-y0)/o.fh,0,1));return [p[0],y,p[1],nn[0],0,nn[1],uv[0],uv[1],shade*clamp(0.72+0.28*(y-Math.min(ga,gc))/3,0.72,1)];};
        quad(A,V(pa,Math.min(ba,y1),0),V(pc,Math.min(bc,y1),1),V(pc,y1,1),V(pa,y1,0));n++;}}}
  return n;}
// 띠(처마, 층 슬래브): 바깥으로 d, y0~y1. par>0 이면 안쪽 파라펫 면과 윗면까지
function ring(A,P,d,y0,y1,r,par){const Q=offsetPoly(P,d),I=par?offsetPoly(P,-0.3):null;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);const L=Math.hypot(qc[0]-qa[0],qc[1]-qa[1]);
    const TV=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(r,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,TV(qa,y0,no[0],0,no[1],0,0,0.92),TV(qc,y0,no[0],0,no[1],1,0,0.92),TV(qc,y1,no[0],0,no[1],1,1,0.95),TV(qa,y1,no[0],0,no[1],0,1,0.95));
    quad(A,TV(a,y0,0,-1,0,0,0,0.5),TV(qa,y0,0,-1,0,0,1,0.5),TV(qc,y0,0,-1,0,1,1,0.5),TV(c,y0,0,-1,0,1,0,0.5));
    if(par){const ia=I[i],ic=I[j];quad(A,TV(qa,y1,0,1,0,0,0,1),TV(qc,y1,0,1,0,1,0,1),TV(ic,y1,0,1,0,1,1,1),TV(ia,y1,0,1,0,0,1,1));
      quad(A,TV(ia,par,-no[0],0,-no[1],0,0,0.75),TV(ic,par,-no[0],0,-no[1],1,0,0.75),TV(ic,y1,-no[0],0,-no[1],1,1,0.8),TV(ia,y1,-no[0],0,-no[1],0,1,0.8));}
    else quad(A,TV(a,y1,0,1,0,0,0,1),TV(c,y1,0,1,0,1,0,1),TV(qc,y1,0,1,0,1,1,1),TV(qa,y1,0,1,0,0,1,1));}}
function roof(A,P,y,r,k){let ix;try{ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);}catch(e){return;}
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%6)+6)%6/6,((v[1]%6)+6)%6/6);return [v[0],y,v[1],0,1,0,t[0],t[1],k||0.92];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
// 다각형 안의 한 점(무게중심이 밖이면 가장 큰 삼각형 중심)
function inner(P){let cx=0,cz=0;for(const q of P){cx+=q[0];cz+=q[1];}cx/=P.length;cz/=P.length;if(pip(cx,cz,P)&&polyDist(cx,cz,P)>4)return [cx,cz];
  let best=null,bd=-1;try{for(const [i,j,l] of T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[])){const x=(P[i][0]+P[j][0]+P[l][0])/3,z=(P[i][1]+P[j][1]+P[l][1])/3;const d=polyDist(x,z,P);if(d>bd){bd=d;best=[x,z];}}}catch(e){}
  return best||[cx,cz];}
function longest(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={a,c,L,i,ry:Math.atan2(c[1]-a[1],c[0]-a[0])};}return best;}

/* 외벽 종류 → 칸 고르기 */
function tileFn(ty,cfg,P,nf){const L0=longest(P);
  return (e,md,f,k,nb)=>{const fl=hash(f+7,k,e.i)<0.5?32:0;
    switch(ty){
      case "hum":return (f===0&&cfg.g&&e.L>12&&k%4!==3)?TL.HUMG:TL.HUM|fl;
      case "mosaic":return f<=0?TL.GLASS:TL.MOS|fl;
      case "tan":return TL.TAN|fl;
      case "wood":return (f<=0||f===nf-1)?TL.GLASS:TL.WOOD;
      case "punch":return f<=0&&e.L>20&&k>=nb/2-1&&k<=nb/2?TL.GLASS:TL.PUNCH;
      case "ribbon":return f<=0?TL.GLASS:TL.RIB;
      case "sk":return md[0]<95?(f<=0?TL.GLASS:TL.PANEL|fl):TL.RED;// 서쪽 신관 회색 패널, 동쪽 구관 벽돌(나무위키: 구관 = 붉은 벽돌, 동측)
      case "dark":return TL.DARK;
      case "mgmt":return f<=0?TL.GLASS:TL.PANEL|fl;
      case "beige":return e.L<16?TL.GREEN:(f<=0&&k%3===1?TL.GLASS:TL.BEIGE);
      case "grayfin":return f===nf-1?TL.GLASS:(f<=0?TL.GLASS:TL.FIN);
      case "redframe":return (e.i===L0.i&&Math.abs(k-(nb-1)/2)<0.6)?TL.GLASS:(f<=0&&e.i===L0.i&&Math.abs(k-(nb-1)/2)<2)?TL.GLASS:TL.RED;
      case "lawlib":return f<=0?TL.GLASS:TL.GREEN;
      case "media":return md[0]>52?(f<=0&&k%3===1?TL.GLASS:TL.METAL):(f<=0?TL.GLASS:TL.GREEN);
      case "stripe":return f<=0&&k%3===1?TL.GLASS:TL.STRIPE|fl;
      case "orange":return e.L<14?TL.STRIPE:(f<=0?TL.GLASS:TL.ORANGE|fl);
      case "jaha":return f<=0?TL.DARK:TL.JAHA;
      case "stone":return (f===0&&e.i===L0.i&&Math.abs(k-(nb-1)/2)<1.6)?TL.GLASS:TL.STONE;}
    return TL.PUNCH;};}

function gRange(P){let mx=-1e9,mn=1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const n=outN(a,c,P);
    for(const t of [0,0.5]){const x=a[0]+(c[0]-a[0])*t+n[0]*1,z=a[1]+(c[1]-a[1])*t+n[1]*1;const h=gh(x,z);mx=Math.max(mx,h);mn=Math.min(mn,h);}}return [mn,mx];}

// 한 덩어리(다각형 P, 설정 c) 짓기 → 꼭대기 높이
function mass(A,P,c,Y0,gmin){const nf=c.nf,fh=c.fh;const FMIN=-Math.min(4,Math.max(0,Math.ceil((Y0-(gmin-0.6))/fh-0.02)));
  const YT=Y0+nf*fh;const nw=walls(A,P,{Y0,fh,f0:FMIN,f1:nf,tile:tileFn(c.ty,c,P,nf)});
  let top=YT;
  if(c.ty==="hum"){// 층마다 흰 슬래브 띠, 깊은 처마, 2칸마다 흰 기둥
    for(let f=Math.max(1,FMIN+1);f<nf;f++)ring(A,P,0.3,Y0+f*fh-0.08,Y0+f*fh+0.62,TR.WHITE,0);
    ring(A,P,1.35,YT,YT+0.6,TR.WHITE,YT+0.15);top=YT+0.6;
    for(let i=0;i<P.length;i++){const a=P[i],cc=P[(i+1)%P.length];const L=Math.hypot(cc[0]-a[0],cc[1]-a[1]);if(L<8)continue;const n=outN(a,cc,P);const nb=Math.max(1,Math.round(L/BAY));const ry=Math.atan2(cc[1]-a[1],cc[0]-a[0]);
      for(let k=2;k<nb;k+=2){const t=k/nb,p=[a[0]+(cc[0]-a[0])*t+n[0]*0.18,a[1]+(cc[1]-a[1])*t+n[1]*0.18];const g0=Math.max(Y0+FMIN*fh,gh(p[0]+n[0],p[1]+n[1])-0.4);boxT(A,p,g0,0.42,YT-g0,0.36,ry,TRM(TR.WHITE),TRM(TR.WHITE),0.97);}}}
  else if(c.ty==="wood"){ring(A,P,1.6,YT,YT+0.7,TR.WHITE,YT+0.2);top=YT+0.7;ring(A,P,0.3,Y0+fh-0.1,Y0+fh+0.35,TR.WHITE,0);ring(A,P,0.3,YT-fh-0.1,YT-fh+0.35,TR.WHITE,0);}
  else if(c.ty==="redframe"){ring(A,P,0.45,YT,YT+1.1,TR.ORANGE,YT+0.2);top=YT+1.1;
    for(let f=1;f<nf;f++)ring(A,P,0.12,Y0+f*fh-0.05,Y0+f*fh+0.25,TR.WHITE,0);
    const L0=longest(P),n=outN(L0.a,L0.c,P);for(const t of [0,0.5-1.4/L0.L*1,0.5+1.4/L0.L*1,1]){const p=[L0.a[0]+(L0.c[0]-L0.a[0])*clamp(t,0.01,0.99)+n[0]*0.2,L0.a[1]+(L0.c[1]-L0.a[1])*clamp(t,0.01,0.99)+n[1]*0.2];const g0=gh(p[0],p[1])-0.3;boxT(A,p,g0,0.6,YT+1.1-g0,0.5,L0.ry,TRM(TR.WHITE),TRM(TR.WHITE),1);}}
  else if(c.ty==="grayfin"){ring(A,P,0.35,YT,YT+0.9,TR.WHITE,YT+0.2);top=YT+0.9;
    for(let i=0;i<P.length;i++){const a=P[i],cc=P[(i+1)%P.length];const L=Math.hypot(cc[0]-a[0],cc[1]-a[1]);if(L<14)continue;const n=outN(a,cc,P);const nb=Math.round(L/BAY);const ry=Math.atan2(cc[1]-a[1],cc[0]-a[0]);
      for(let k=1;k<nb;k+=2){const t=k/nb,p=[a[0]+(cc[0]-a[0])*t+n[0]*0.4,a[1]+(cc[1]-a[1])*t+n[1]*0.4];boxT(A,p,Y0+fh,0.25,(nf-2)*fh,0.8,ry,TRM(TR.WHITE),TRM(TR.WHITE),1);}}}
  else if(c.ty==="dark"){ring(A,P,0.05,YT,YT+0.6,TR.METAL,YT+0.2);top=YT+0.6;}
  else if(c.ty==="stone"){ring(A,P,0.15,YT,YT+0.7,TR.WHITE,YT+0.2);top=YT+0.7;}
  else{ring(A,P,0.3,YT,YT+0.9,TR.WHITE,YT+0.2);top=YT+0.9;
    if(c.ty==="ribbon"||c.ty==="punch")for(let f=1;f<nf;f++)ring(A,P,0.1,Y0+f*fh-0.05,Y0+f*fh+0.2,TR.WHITE,0);}
  roof(A,P,YT+0.15,TR.ROOF,0.9);
  // 옥상: 계단실, 실외기
  const ip=inner(P),L0=longest(P);if(polyDist(ip[0],ip[1],P)>3.5){boxT(A,ip,YT+0.15,Math.min(7,polyDist(ip[0],ip[1],P)*1.4),3.1,4.5,L0.ry,TRM(TR.WHITE),TRM(TR.ROOF),0.97);
    sd=Math.abs(ip[0]*13+ip[1]*7)|0+3;for(let k=0;k<4;k++){const p=[ip[0]+Math.cos(L0.ry)*(5+k*1.6),ip[1]+Math.sin(L0.ry)*(5+k*1.6)];if(pip(p[0],p[1],P)&&polyDist(p[0],p[1],P)>1.5)boxT(A,p,YT+0.15,1.2,1.0,0.8,L0.ry,TRM(TR.METAL),TRM(TR.METAL),0.85);}}
  return {top,FMIN,YT,nw};}

function useMesh(b,geo,mats){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mats;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.humsoc=1;m.updateMatrixWorld(true);return m;}

function nightK(){const N=window.NightLights;try{if(N){if(typeof N.windowK==="function")return +N.windowK()||0;}}catch(e){}
  return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

// 두 다각형 사이 가장 가까운 점 쌍
function nearest(P,Q){let best={d:1e9};for(const [X,Y,sw] of [[P,Q,0],[Q,P,1]])for(const v of X)for(let i=0;i<Y.length;i++){const [d,p]=segDist(v[0],v[1],Y[i],Y[(i+1)%Y.length]);if(d<best.d)best=sw?{d,a:p,b:v}:{d,a:v,b:p};}return best;}
function bridge(A,pa,pb,y0,h,P,Q){const dx=pb[0]-pa[0],dz=pb[1]-pa[1],L=Math.hypot(dx,dz);const ux=dx/L,uz=dz/L;
  const a=[pa[0]-ux*0.6,pa[1]-uz*0.6],b=[pb[0]+ux*0.6,pb[1]+uz*0.6];const c=[(a[0]+b[0])/2,(a[1]+b[1])/2];const ry=Math.atan2(uz,ux);
  boxT(A,c,y0,L+1.2,0.45,3.6,ry,TRM(TR.WHITE),TRM(TR.WHITE),1);boxT(A,c,y0+0.45,L+1.2,h-0.9,3.2,ry,TL.GLASS,TRM(TR.WHITE),1);boxT(A,c,y0+h-0.45,L+1.2,0.45,3.6,ry,TRM(TR.WHITE),TRM(TR.ROOF),1);}

function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const S=MOBILE?512:1024;const at=atlas(S);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,roughness:1,metalness:1,roughnessMap:at.rmt,metalnessMap:at.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:at.emi,emissiveIntensity:0,envMapIntensity:0.9});
  if(env())MF.envMap=env();
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=em;MF.needsUpdate=true;}});
  if(window.NightLights){try{NightLights.patch(MF,{kind:"general",world:{w:BAY,h:3.8,y0:0},base:1,seed:1600});}catch(e){}}
  const built={};const meshes=[];let tris=0;
  for(const dong in CFG){if(dong==="72"&&window.LawLib&&!LawLib.off)continue;const b=dong[0]==="@"?G.B.find(o=>o.name===dong.slice(1)):(G.BYDONG&&G.BYDONG.get(dong));if(!b||(dong[0]!=="@"&&b.dong!==dong)){API.stats["miss_"+dong]=1;continue;}
    const c=CFG[dong];const P0=clean(b.p);if(P0.length<3)continue;
    const A=Acc();const [gmin,gmax]=gRange(P0);const Y0=gmax+0.1;let parts=[[P0,c]];
    if(c.split){const W=clipX(P0,c.split.x,true),E=clipX(P0,c.split.x,false);if(W.length>=3&&E.length>=3)parts=[[E,c],[W,Object.assign({},c,c.split,{split:null})]];}
    let top=-1e9,fmin=0,nw=0;const info=[];
    for(const [P,cc] of parts){const r=mass(A,P,cc,Y0,gmin);top=Math.max(top,r.top);fmin=Math.min(fmin,r.FMIN);nw+=r.nw;info.push({P,c:cc,YT:r.YT});}
    built[dong]={b,A,P:P0,Y0,parts:info,c};
    b.fl=c.nf;b.h=c.nf*c.fh+1;b.ground=gmin;b.top=top;b.H=top-gmin;if(b.labelS)b.labelS.position.y=top+5;
    API.stats[dong]={nf:c.nf,Y0:+Y0.toFixed(1),lower:-fmin,walls:nw};}
  /* 특징 부품 */
  // 16동 유리 원통: 가장 긴 변 가운데, 바깥으로 반쯤 나오게(추정)
  if(built["16"]){const B=built["16"],L0=longest(B.P),n=outN(L0.a,L0.c,B.P);const R0=8.5,cx=(L0.a[0]+L0.c[0])/2+n[0]*R0*0.45,cz=(L0.a[1]+L0.c[1])/2+n[1]*R0*0.45;
    const y0=gh(cx+n[0]*R0,cz+n[1]*R0)-0.5,y1=B.Y0+(B.c.nf-1)*B.c.fh,N=20;
    for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;const p0=[cx+Math.cos(a0)*R0,cz+Math.sin(a0)*R0],p1=[cx+Math.cos(a1)*R0,cz+Math.sin(a1)*R0];const am=(a0+a1)/2,nn=[Math.cos(am),Math.sin(am)];
      if(pip((p0[0]+p1[0])/2-nn[0]*0.3,(p0[1]+p1[1])/2-nn[1]*0.3,B.P)&&pip(p0[0],p0[1],B.P)&&pip(p1[0],p1[1],B.P))continue;
      for(let y=Math.max(y0,B.Y0-4*B.c.fh),f=0;y<y1-0.01;y+=B.c.fh,f++){const yy=Math.min(y+B.c.fh,y1);const t=TL.DARK;const V=(p,Y,fu)=>{const uv=tileUV(t,fu,(Y-y)/B.c.fh);return [p[0],Y,p[1],nn[0],0,nn[1],uv[0],uv[1],1];};quad(B.A,V(p0,y,0),V(p1,y,1),V(p1,yy,1),V(p0,yy,0));}
      const TV=(p,Y,ny,fu,fv)=>{const t=trimUV(TR.WHITE,fu,fv);return [p[0],Y,p[1],0,ny,0,t[0],t[1],1];};const cc=[cx,cz];
      tri(B.A,TV(cc,y1+0.6,1,0.5,0.5),TV(p0,y1+0.6,1,0,0),TV(p1,y1+0.6,1,1,0));
      const o0=[cx+Math.cos(a0)*(R0+0.5),cz+Math.sin(a0)*(R0+0.5)],o1=[cx+Math.cos(a1)*(R0+0.5),cz+Math.sin(a1)*(R0+0.5)];
      const W=(p,Y,fu,fv)=>{const t=trimUV(TR.WHITE,fu,fv);return [p[0],Y,p[1],nn[0],0,nn[1],t[0],t[1],0.95];};quad(B.A,W(o0,y1,0,0),W(o1,y1,1,0),W(o1,y1+0.6,1,1),W(o0,y1+0.6,0,1));
      tri(B.A,TV(cc,y1+0.6,1,0.5,0.5),TV(o0,y1+0.6,1,0,0),TV(o1,y1+0.6,1,1,0));quad(B.A,TV(p0,y1,-1,0,0),TV(o0,y1,-1,0,1),TV(o1,y1,-1,1,1),TV(p1,y1,-1,1,0));}
    API.stats.drum=[+cx.toFixed(1),+cz.toFixed(1)];}
  // 83동: 곡면 금속 정면 앞 높은 흰 원기둥 둘과 그 위 처마(사진 118)
  if(built["83"]){const B=built["83"];let be=null;for(let i=0;i<B.P.length;i++){const a=B.P[i],c=B.P[(i+1)%B.P.length];const n=outN(a,c,B.P),L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>5&&(!be||n[0]>be.n[0]))be={a,c,n,L};}
    if(be){const ry=Math.atan2(be.c[1]-be.a[1],be.c[0]-be.a[0]),yt=B.Y0+2*B.c.fh;const m=[(be.a[0]+be.c[0])/2,(be.a[1]+be.c[1])/2];
      for(const t of [-0.32,0.32]){const p=[m[0]+(be.c[0]-be.a[0])*t+be.n[0]*4.5,m[1]+(be.c[1]-be.a[1])*t+be.n[1]*4.5];const g0=gh(p[0],p[1])-0.3;
        const N=8;for(let i=0;i<N;i++){const a0=i/N*6.283,a1=(i+1)/N*6.283,am=(a0+a1)/2,r=0.55;const q0=[p[0]+Math.cos(a0)*r,p[1]+Math.sin(a0)*r],q1=[p[0]+Math.cos(a1)*r,p[1]+Math.sin(a1)*r];
          const V=(q,y,fu,fv)=>{const tt=trimUV(TR.WHITE,fu,fv);return [q[0],y,q[1],Math.cos(am),0,Math.sin(am),tt[0],tt[1],0.98];};quad(B.A,V(q0,g0,0,0),V(q1,g0,1,0),V(q1,yt,1,1),V(q0,yt,0,1));}}
      boxT(B.A,[m[0]+be.n[0]*2.6,m[1]+be.n[1]*2.6],yt,be.L+3,0.7,6.2,ry,TRM(TR.METAL),TRM(TR.ROOF),1);}}
  // 인문대 동끼리 2층 연결 통로(1~8동은 안에서 이어짐, 나무위키). 3~18m 떨어진 가장 가까운 쌍
  let nBr=0;const hk=Object.keys(built).filter(d=>HUM.has(d));
  for(let i=0;i<hk.length;i++)for(let j=i+1;j<hk.length;j++){const A1=built[hk[i]],B1=built[hk[j]];const nr=nearest(A1.P,B1.P);if(nr.d<3||nr.d>18)continue;
    const mid=[(nr.a[0]+nr.b[0])/2,(nr.a[1]+nr.b[1])/2];if(G.buildingAt&&(()=>{const o=G.buildingAt(mid[0],mid[1],0);return o&&o!==A1.b&&o!==B1.b;})())continue;
    if(window.Roads&&Roads.isRoad&&Roads.isRoad(mid[0],mid[1]))continue;
    const y0=Math.max(A1.Y0,B1.Y0)+Math.max(A1.c.fh,B1.c.fh);bridge(A1.A,nr.a,nr.b,y0,3.5);nBr++;}
  // 59-1 ↔ 58동 신관 구름다리(2, 3층)
  const b58=G.BYDONG&&G.BYDONG.get("58");if(built["59"]&&b58){const W=built["59"].parts[1]?built["59"].parts[1].P:built["59"].P;const nr=nearest(W,clean(b58.p));
    if(nr.d>1&&nr.d<30){bridge(built["59"].A,nr.a,nr.b,built["59"].Y0+built["59"].c.fh,2*3.8);nBr++;API.stats.skybridge=+nr.d.toFixed(1);}}
  for(const d in built){const B=built[d];const geo=toGeo(B.A);tris+=geo.attributes.position.count/3;meshes.push(useMesh(B.b,geo,[MF]));}
  API.stats.bridges=nBr;

  /* ───────── 해방터(인문대 동 사이 포장 광장, 게시판), 아방궁(퍼걸러 쉼터) ───────── */
  const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  const lifted=(x,z)=>{try{return !!(window.Roads&&Roads.lift&&Roads.lift(x,z)>0);}catch(e){return false;}};
  const bAt=(x,z,p)=>!!(G.buildingAt&&G.buildingAt(x,z,p||0));
  const WAT=(G.D.a||[]).filter(a=>a.t==="water"),water=WAT.map(a=>a.p);const jaha=(WAT.find(a=>a.n==="자하연")||{}).p;
  const wet=(x,z)=>water.some(p=>pip(x,z,p)||polyDist(x,z,p)<2.5);
  const clear=(x,z)=>{let d=99;for(const b of G.B){if(Math.abs(b.c[0]-x)>140||Math.abs(b.c[1]-z)>140)continue;if(pip(x,z,b.p))return 0;d=Math.min(d,polyDist(x,z,b.p));}return d;};
  const X=Acc();
  // 해방터 자리: 2, 3, 5, 7, 8동 사이에서 건물과 가장 먼 점(추정)
  const roadD=(x,z,R)=>{for(let r=2;r<=R;r+=2)for(let a=0;a<6.28;a+=0.52)if(isRoad(x+Math.cos(a)*r,z+Math.sin(a)*r))return r;return R+2;};
  let hb=null;for(let x=196;x<=262;x+=2)for(let z=160;z<=222;z+=2){if(isRoad(x,z)||lifted(x,z)||wet(x,z))continue;const d=Math.min(clear(x,z),roadD(x,z,16));if(!hb||d>hb.d)hb={x,z,d};}
  let nPave=0,nBoard=0;
  if(hb&&hb.d>6){const Rr=Math.min(22,hb.d+6),cell=2;
    // 가운데에서 차도, 인도, 건물에 막히지 않고 이어지는 칸만(길 건너편으로 번지지 않게)
    const ok=(x,z)=>Math.hypot(x+1-hb.x,z+1-hb.z)<=Rr&&!bAt(x+1,z+1,0.6)&&!isRoad(x+1,z+1)&&!lifted(x+1,z+1)&&!wet(x+1,z+1)&&!isRoad(x+1+1.5,z+1)&&!isRoad(x+1-1.5,z+1)&&!isRoad(x+1,z+1+1.5)&&!isRoad(x+1,z+1-1.5);
    const k0=[Math.round(hb.x/cell)*cell-1,Math.round(hb.z/cell)*cell-1],seen=new Set([k0.join()]),Qf=[k0],cells=[];
    while(Qf.length){const [x,z]=Qf.pop();if(!ok(x,z))continue;cells.push([x,z]);for(const [dx,dz] of [[cell,0],[-cell,0],[0,cell],[0,-cell]]){const q=[x+dx,z+dz],kk=q.join();if(!seen.has(kk)){seen.add(kk);Qf.push(q);}}}
    for(const [x,z] of cells){const xc=x+1,zc=z+1;
      const u=Math.round((xc-hb.x)/cell),v=Math.round((zc-hb.z)/cell);const red=((u+v)%6+6)%6===0||((u-v)%6+6)%6===0;const r=red?TR.PAVR:TR.PAVG;
      const C=[[x,z],[x+cell,z],[x+cell,z+cell],[x,z+cell]].map((p,i)=>{const t=trimUV(r,i===1||i===2?1:0,i>=2?1:0);return [p[0],gh(p[0],p[1])+0.07,p[1],0,1,0,t[0],t[1],1];});quad(X,C[0],C[1],C[2],C[3]);nPave++;}
    // 게시판 셋: 광장 가장자리, 가운데를 보게
    for(let k=0;k<3;k++){const a=-0.9+k*0.55,d=Rr-3;const p=[hb.x+Math.cos(a)*d,hb.z+Math.sin(a)*d];if(bAt(p[0],p[1],1.5)||isRoad(p[0],p[1]))continue;const ry=a+Math.PI/2,y=gh(p[0],p[1]);
      boxT(X,p,y+0.7,3.0,1.6,0.12,ry,TRM(TR.BOARD),TRM(TR.METAL),1);boxT(X,p,y+2.3,3.2,0.12,0.4,ry,TRM(TR.METAL),TRM(TR.METAL),1);
      for(const s of [-1.45,1.45])boxT(X,[p[0]+Math.cos(ry)*s,p[1]+Math.sin(ry)*s],y-0.2,0.1,2.6,0.1,ry,TRM(TR.METAL),TRM(TR.METAL),0.9);nBoard++;}
    // 해방터 중앙 석조 원형(팔각) 화단 단 + 4면 목재 벤치 쉼터 (보행로 난간 바깥 열린 광장, 추가 그리기 호출 0)
    {const hx=hb.x-4.2,hz=hb.z+2.2,cy=gh(hx,hz);
      if(!bAt(hx,hz,3.2)&&!isRoad(hx,hz)){
        boxT(X,[hx,hz],cy-0.2,4.4,0.68,4.4,0,TRM(TR.WHITE),TRM(TR.PAVG),0.96);
        boxT(X,[hx,hz],cy+0.48,3.2,0.34,3.2,Math.PI/4,TRM(TR.BRICK),TRM(TR.PAVR),0.95);
        for(const [dx,dz,ry] of [[0,2.55,0],[0,-2.55,0],[2.55,0,Math.PI/2],[-2.55,0,Math.PI/2]]){
          const bx=hx+dx,bz=hz+dz,by=gh(bx,bz);
          boxT(X,[bx,bz],by+0.4,2.8,0.08,0.52,ry,TRM(TR.WOOD),TRM(TR.WOOD),1);
          for(const s of [-1.05,1.05])boxT(X,[bx+Math.cos(ry)*s,bz+Math.sin(ry)*s],by-0.1,0.1,0.5,0.44,ry,TRM(TR.METAL),TRM(TR.METAL),0.9);}}}
    API.stats.haebang={x:hb.x,z:hb.z,r:Rr,cells:nPave,boards:nBoard};}
  // 아방궁: 자하연 북동쪽 물가 빈터(추정), 붉은 벽돌 기둥 넷과 짙은 금속 보, 반투명 지붕 판
  let ab=null;const JA=jaha?[jaha.reduce((s,q)=>s+q[0],0)/jaha.length,jaha.reduce((s,q)=>s+q[1],0)/jaha.length]:[97,151];
  for(let a=-1.4;a<=1.4;a+=0.1)for(let r=26;r<=44;r+=2){const x=JA[0]+Math.cos(a)*r,z=JA[1]+Math.sin(a)*r;if(isRoad(x,z)||lifted(x,z)||wet(x,z))continue;const d=clear(x,z);if(d>6&&(!ab||Math.abs(r-30)+Math.abs(a)*4<ab.s))ab={x,z,s:Math.abs(r-30)+Math.abs(a)*4,ry:a};}
  if(ab){const y=gh(ab.x,ab.z),ry=ab.ry,cs=Math.cos(ry),sn=Math.sin(ry);const P=(u,v)=>[ab.x+u*cs-v*sn,ab.z+u*sn+v*cs];
    for(const [u,v] of [[-2.2,-3.2],[2.2,-3.2],[-2.2,3.2],[2.2,3.2]]){const p=P(u,v);const g0=gh(p[0],p[1])-0.3;boxT(X,p,g0,0.6,y+2.9-g0,0.6,ry,TRM(TR.BRICK),TRM(TR.WHITE),1);}
    for(const u of [-2.2,2.2])boxT(X,P(u,0),y+2.9,0.25,0.35,7.4,ry,TRM(TR.METAL),TRM(TR.METAL),1);
    for(let v=-3.4;v<=3.41;v+=0.85)boxT(X,P(0,v),y+3.25,5.4,0.12,0.12,ry,TRM(TR.METAL),TRM(TR.METAL),1);
    boxT(X,P(0,0),y+3.37,5.6,0.05,7.6,ry,TL.GLASS,TRM(TR.ROOF),1);
    for(const v of [-1.5,1.5]){const p=P(0,v);const g0=gh(p[0],p[1]);boxT(X,p,g0+0.42,1.8,0.08,0.45,ry,TRM(TR.WOOD),TRM(TR.WOOD),1);for(const s of [-0.7,0.7])boxT(X,P(s,v),g0,0.08,0.42,0.4,ry,TRM(TR.METAL),TRM(TR.METAL),0.9);}
    API.stats.abang={x:+ab.x.toFixed(1),z:+ab.z.toFixed(1)};}
  let extra=null;if(X.p.length){extra=new T.Mesh(toGeo(X),MF);extra.name="humsoc-extra";extra.receiveShadow=true;extra.castShadow=true;G.scene.add(extra);tris+=X.p.length/9;}

  /* 매 0.3초: 밤 창, 먼 거리에서만 광장 숨김 */
  const NEAR=MOBILE?450:700;
  const tick=()=>{try{MF.emissiveIntensity=nightK()*1.15;
      if(extra&&hb){const c=G.camera.position;extra.visible=Math.hypot(c.x-hb.x,c.z-hb.z)<NEAR+200;}
      API.stats.draws=meshes.filter(m=>m.visible).length+(extra&&extra.visible?1:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.material=MF;API.extra=extra;API.built=Object.keys(built);API.stats.tris=Math.round(tris);API.stats.tex=S;
  API.ready=true;console.log("[HUMSOC]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&g.BYDONG){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("HUMSOC",f,{dong:"58"}):f)(()=>{try{build();}catch(e){console.warn("[HUMSOC]",e);API.error=String(e&&e.stack||e);API.ready=true;}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
