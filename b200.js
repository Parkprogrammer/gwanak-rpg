/* 농업생명과학대학 200동, SPC농생명과학 및 기초과학연구동 203동 (b200.js), 2026-11-29
   campus.json 의 200동(OSM 외곽선, 6층 24m 상자)과 203동(4층 상자)을 실제 모습에 가까운 절차 모델로 다시 짓는다.
   - 근거: 사용자 사진 2장(참고만, 텍스처로 쓰지 않음). 2003-09-23 관악 이전(서울대 연혁), 2026-1 수강편람 강의실 번호
     (200동 1xxx~9xxx호, 둘째 자리 1, 2 = 두 동, B117 = 지하) → 지상 9층 이상, 사진도 9개 층. 203동은 CALS 뉴스(2008-01 기공,
     지하 1층 지상 5층, 연면적 7,370㎡). 조형물은 서울대뉴스 2007-05-21(최인수 작, 스테인리스, 마천석 좌대, 약 5m, 200동 앞).
   - 배치 해석(추정): 외곽선은 u(동북동) × v(남남동) 축의 67.6 × 93.7m 직사각형에 서쪽 홈(15.6 × 29.8m)이 있는 모양.
     북쪽에 동서로 긴 판상 동(1동, 55.6 × 17.5m), 그 동쪽 끝에서 남쪽으로 내려가는 판상 동(2동, 18 × 57.5m)이 ㄱ자로 붙고,
     나머지는 2층 저층 유리 매스(동쪽 큰길 쪽 앞면, 흰 처마 캐노피, 옥상 정원). 서쪽은 지면이 12m 낮아 지하층이 드러난다.
   - 외벽: 절차 캔버스 아틀라스 1장(벽돌 줄눈과 색 변화 + 깊이 그림자 창 + 층마다 흰 띠, 녹색 유리 커튼월 띠, 맨 위층 유리 띠,
     저층 유리 격자, 스테인리스), MeshStandard + 거칠기/금속 맵이라 유리와 조형물만 Render.envMap 반사.
   - 그리기 호출 5: 200동 b.mesh(외벽 + 흰 마감) 2, 203동 b.mesh 2(재질 공유), 벽돌 포장 광장 1. 숫자 사인, 초승달 조형물,
     캐노피, 펜트하우스, 자전거 거치대는 이 두 재질 그룹에 합쳐 따로 그리지 않는다. 시야 거리(700m, 휴대폰 450m) 안에서는 아무것도 숨기지 않는다.
   - 충돌, 길찾기 외곽(b.p), 건물 카드, 내부 진입(b.door)은 그대로. b.fl 은 확인된 값(200 = 9, 203 = 5)으로, b.top, b.H, 이름표는 모델 꼭대기로.
   - 밤: window.NightLights 가 있으면 그 값을, 없으면 buildings.js 와 같은 G.MATS.brick[1].emissiveIntensity 를 따른다.
   - ?b200=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다).
   API: window.B200 = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B200={ready:false,off:QS.get("b200")==="0",stats:{}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=200;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 배치: u, v 축(미터). 원점 = 외곽선 꼭짓점 0(북동 모서리) ───────── */
const O=[-191.1,426.4],UX=0.98106,UZ=-0.19385,VX=0.19385,VZ=0.98106;
const W=(u,v)=>[O[0]+u*UX+v*VX,O[1]+u*UZ+v*VZ];
const L2U=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*UX+dz*UZ,dx*VX+dz*VZ];};
const OUT_UV=[[0,0],[0,93.7],[-66.4,93.7],[-66.4,62.6],[-52,62.6],[-52,32.8],[-67.6,32.8],[-67.6,0]];
const TOW_UV=[[-12,0],[-12,17.5],[-16,17.5],[-16,75],[-34,75],[-34,17.5],[-67.6,17.5],[-67.6,0]];
const NF=9,FH=4.0,BAY=3.6,PODF=2,EAVE=0.7;

/* ───────── 지오메트리 도우미 ───────── */
function Acc(){return {p:[],n:[],u:[],c:[]};}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function toGeo(list){const P=[],N=[],U=[],K=[];const g=new T.BufferGeometry();let off=0;
  for(const [A,mi] of list){const n=A.p.length/3;if(!n)continue;for(let i=0;i<A.p.length;i++){P.push(A.p[i]);N.push(A.n[i]);K.push(A.c[i]);}for(let i=0;i<A.u.length;i++)U.push(A.u[i]);g.addGroup(off,n,mi);off+=n;}
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.computeBoundingSphere();g.computeBoundingBox();return g;}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function polyDist(x,z,P){let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length]));return d;}
// 바깥으로 d 만큼 민 다각형(직교 다각형용 마이터)
function offsetPoly(p,d){const n=p.length,out=[];const s=pip(...mid(p[0],p[1],normRaw(p[0],p[1]),0.05),p)?-1:1;
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const n1=normRaw(a,b).map(v=>v*s),n2=normRaw(b,c).map(v=>v*s);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}
  return out;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function mid(a,c,n,d){return [(a[0]+c[0])/2+n[0]*d,(a[1]+c[1])/2+n[1]*d];}
// 바깥 법선(외곽선 안팎 검사로 확정)
function outN(a,c,P){const n=normRaw(a,c);const m=mid(a,c,n,0.2);return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}

/* ───────── 텍스처(모두 절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}t.anisotropy=4;return t;}
/* 외벽 아틀라스 4열 × 2행, 한 칸 = 3.6m × 4.0m(한 층 한 칸)
   0 벽돌(밤 불 켜짐) 1 벽돌(꺼짐) 2 녹색 커튼월(켜짐) 3 녹색 커튼월(꺼짐) 4 맨 위층 유리 띠 5 저층 유리 격자(켜짐) 6 저층 유리 격자(꺼짐) 7 스테인리스 */
const TILE={BR:0,BRd:1,GR:2,GRd:3,TOP:4,POD:5,PODd:6,STEEL:7};
function tileUV(t,fu,fv){const col=t&3,row=t>>2;return [(col+0.006+fu*0.988)/4,1-(row+1)/2+(0.006+fv*0.988)/2];}
function facadeAtlas(S){
  const [c,g]=cv(S,S),[ce,ge]=cv(S/2,S/2),[cr,gr]=cv(S/4,S/4);// 낮 색, 밤 불빛, 거칠기(G)/금속(B)
  ge.fillStyle="#000";ge.fillRect(0,0,S/2,S/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,S/4,S/4);
  const TW=S/4,TH=S/2,mx=TW/BAY,my=TH/FH;
  const each=(t,fn)=>{const x0=(t&3)*TW,y0=(t>>2)*TH;fn(x0,y0,(m)=>y0+TH-m*my);};
  const R=(gc,x,y,w,h,s)=>{gc.fillRect(x*s,y*s,w*s,h*s);};
  const em=(x,y,w,h,col)=>{ge.fillStyle=col;R(ge,x,y,w,h,0.5);};
  const rm=(x,y,w,h,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;R(gr,x,y,w,h,0.25);};
  // 벽돌 칸
  const brick=(t,lit)=>each(t,(x0,y0,Y)=>{sd=900+t;
    g.fillStyle="#cbbcaa";g.fillRect(x0,y0,TW,TH);// 줄눈
    const ch=0.075*my,cw=0.23*mx;
    for(let r=0,y=y0+TH-ch;y>y0-ch;r++,y-=ch){for(let x=x0-(r%2)*cw/2;x<x0+TW;x+=cw){const k=0.86+rnd()*0.26,q=rnd();
        const col=q<0.1?[140,66,44]:q<0.22?[196,112,78]:q<0.3?[166,96,72]:[192,102,70];g.fillStyle=`rgb(${col[0]*k|0},${col[1]*k|0},${col[2]*k|0})`;
        const xa=Math.max(x,x0),xb=Math.min(x+cw-1,x0+TW);if(xb>xa)g.fillRect(xa+0.5,y+0.6,xb-xa-0.5,ch-1.1);}}
    for(let i=0;i<TW*TH/60;i++){const v=rnd()<0.5?50:240;g.fillStyle=`rgba(${v},${v*0.9|0},${v*0.8|0},${0.04+rnd()*0.06})`;g.fillRect(x0+rnd()*TW,y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}
    // 층마다 흰 띠(바닥선) + 아래 그늘
    g.fillStyle="#ece9e2";g.fillRect(x0,Y(0.2),TW,0.2*my);g.fillStyle="rgba(60,40,30,0.28)";g.fillRect(x0,Y(0.2)-2,TW,2);
    // 창: 폭 1.5m, 1.05~2.75m. 들인 깊이: 위, 왼쪽 깊은 그늘, 아래 창대
    const wx0=x0+(BAY-1.5)/2*mx,ww=1.5*mx,wy1=Y(2.75),wy0=Y(1.05),wh=wy0-wy1;
    g.fillStyle="#e4e0d6";g.fillRect(wx0-3,wy0,ww+6,0.09*my);// 창대
    g.fillStyle="#3c3a36";g.fillRect(wx0,wy1,ww,wh);// 들인 면(측벽)
    const ins=0.12*mx,gx=wx0+ins,gy=wy1+0.14*my,gw=ww-ins*1.6,gh=wh-0.14*my-0.04*my;
    const gd=g.createLinearGradient(0,gy,0,gy+gh);gd.addColorStop(0,"#7f97a3");gd.addColorStop(0.45,"#3f5560");gd.addColorStop(1,"#223038");g.fillStyle=gd;g.fillRect(gx,gy,gw,gh);
    if(rnd()<0.7){g.fillStyle=`rgba(${225+rnd()*25|0},${220+rnd()*20|0},${205+rnd()*15|0},0.8)`;g.fillRect(gx,gy,gw,gh*(0.15+rnd()*0.45));}// 블라인드
    g.fillStyle="rgba(255,255,255,0.16)";g.fillRect(gx+gw*0.12,gy+2,gw*0.18,gh*0.6);
    g.fillStyle="#5b6a66";g.fillRect(gx+gw/2-1.5,gy,3,gh);g.fillRect(gx,gy+gh*0.62,gw,2.5);// 창살
    g.fillStyle="rgba(0,0,0,0.45)";g.fillRect(wx0,wy1,ww,0.14*my);g.fillRect(wx0,wy1,ins,wh);// 깊이 그늘
    g.fillStyle="rgba(255,255,255,0.12)";g.fillRect(wx0+ww-3,wy1,3,wh);
    rm(gx,gy,gw,gh,40,110);
    if(lit)em(gx,gy+gh*0.3,gw,gh*0.7,"#ffd9a0");});
  brick(TILE.BR,true);brick(TILE.BRd,false);
  // 녹색 유리 커튼월 칸: 0.9m 멀리언, 바닥선 0~0.55 불투명 띠, 2.6m 가로대
  const green=(t,lit)=>each(t,(x0,y0,Y)=>{sd=700+t;
    const gd=g.createLinearGradient(x0,y0,x0+TW,y0+TH);gd.addColorStop(0,"#86b8a8");gd.addColorStop(0.5,"#55897a");gd.addColorStop(1,"#3d6a5e");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    g.fillStyle="rgba(210,235,230,0.18)";for(let k=0;k<3;k++)g.fillRect(x0+rnd()*TW,y0,6+rnd()*10,TH);
    rm(x0,y0,TW,TH,30,105);
    g.fillStyle="#58776d";g.fillRect(x0,Y(0.55),TW,0.55*my);rm(x0,Y(0.55),TW,0.55*my,120,60);
    g.fillStyle="#d4ddd8";for(let k=0;k<=4;k++)g.fillRect(x0+k*0.9*mx-2,y0,4,TH);g.fillRect(x0,Y(0.55),TW,3);g.fillRect(x0,Y(2.6),TW,3);g.fillRect(x0,y0,TW,3);
    if(lit)for(let k=0;k<4;k++)if(rnd()<0.7)em(x0+k*0.9*mx+3,Y(3.9),0.9*mx-6,(3.9-0.6)*my,"#e8f0e0");});
  green(TILE.GR,true);green(TILE.GRd,false);
  // 맨 위층 유리 띠: 흰 멀리언 1.2m, 아래 0.5m 흰 띠
  each(TILE.TOP,(x0,y0,Y)=>{const gd=g.createLinearGradient(0,y0,0,y0+TH);gd.addColorStop(0,"#9cb9c0");gd.addColorStop(0.6,"#4e6e72");gd.addColorStop(1,"#3a5558");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    rm(x0,y0,TW,TH,26,110);g.fillStyle="#eeeeea";g.fillRect(x0,Y(0.5),TW,0.5*my);rm(x0,Y(0.5),TW,0.5*my,220,0);
    for(let k=0;k<=3;k++)g.fillRect(x0+k*1.2*mx-3,y0,6,TH);g.fillRect(x0,Y(2.4),TW,3);
    for(let k=0;k<3;k++)em(x0+k*1.2*mx+4,Y(3.8),1.2*mx-8,3.2*my,"#ffe6bd");});
  // 저층 유리 격자: 흰 틀 1.2m × (0.4, 2.2, 4.0)
  const pod=(t,lit)=>each(t,(x0,y0,Y)=>{sd=500+t;const gd=g.createLinearGradient(0,y0,0,y0+TH);gd.addColorStop(0,"#a6c6c3");gd.addColorStop(0.5,"#6a9491");gd.addColorStop(1,"#4b7270");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);
    for(let k=0;k<8;k++){g.fillStyle=`rgba(${200+rnd()*50|0},${200+rnd()*40|0},${180+rnd()*40|0},${0.08+rnd()*0.12})`;g.fillRect(x0+rnd()*TW,Y(0.6+rnd()*2.6),6+rnd()*20,4+rnd()*10);}
    rm(x0,y0,TW,TH,28,95);g.fillStyle="#f0f1ee";
    for(let k=0;k<=3;k++){g.fillRect(x0+k*1.2*mx-3,y0,6,TH);rm(x0+k*1.2*mx-3,y0,6,TH,200,0);}
    for(const h of [0.4,2.2,3.92]){g.fillRect(x0,Y(h)-3,TW,6);}g.fillStyle="#c9ccc8";g.fillRect(x0,Y(0.4),TW,0.4*my);
    if(lit)for(let k=0;k<3;k++)em(x0+k*1.2*mx+4,Y(3.8),1.2*mx-8,3.3*my,"#fff0d0");});
  pod(TILE.POD,true);pod(TILE.PODd,false);
  each(TILE.STEEL,(x0,y0)=>{const gd=g.createLinearGradient(x0,y0,x0+TW,y0+TH);gd.addColorStop(0,"#eef0f2");gd.addColorStop(0.5,"#b9bec4");gd.addColorStop(1,"#e2e5e8");g.fillStyle=gd;g.fillRect(x0,y0,TW,TH);rm(x0,y0,TW,TH,55,255);});
  const map=tx(c,true),emi=tx(ce,true),rmt=tx(cr,false);return {map,emi,rmt};}
/* 마감 아틀라스 2 × 2: 0 흰 콘크리트, 1 옥상 회색, 2 옥상 정원, 3 숫자 사인(위 '200', 아래 '203') */
function trimUV(r,fu,fv){const col=r&1,row=r>>1;return [(col+0.01+fu*0.98)/2,1-(row+1)/2+(0.01+fv*0.98)/2];}
function trimAtlas(S){const [c,g]=cv(S,S);const H=S/2;sd=31;
  g.fillStyle="#eceae4";g.fillRect(0,0,H,H);g.fillStyle="#9c9d99";g.fillRect(H,0,H,H);g.fillStyle="#6c8a46";g.fillRect(0,H,H,H);
  for(let i=0;i<S*S/40;i++){const x=rnd()*S,y=rnd()*S;const v=rnd()<0.5?60:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.08})`;g.fillRect(x,y,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<400;i++){g.fillStyle=`rgba(${60+rnd()*60|0},${110+rnd()*60|0},${40+rnd()*30|0},0.5)`;g.beginPath();g.arc(rnd()*H,H+rnd()*H,1+rnd()*4,0,7);g.fill();}
  // 숫자 사인: 위 '200'(흰 바탕 짙은 회색), 아래 '203'(짙은 갈색 바탕 흰 글자)
  g.fillStyle="#f4f3ef";g.fillRect(H,H,H,H/2);g.fillStyle="#3b3d3f";g.textAlign="center";g.textBaseline="middle";g.font=`700 ${H*0.36|0}px 'Noto Sans KR',Arial,sans-serif`;g.fillText("200",H*1.5,H*1.25);
  g.fillStyle="#3a2f2a";g.fillRect(H,H*1.5,H,H/2);g.fillStyle="#ffffff";g.fillText("203",H*1.5,H*1.75);
  return tx(c,true);}
function paveTex(){const S=256,[c,g]=cv(S,S);sd=77;g.fillStyle="#9c6d5c";g.fillRect(0,0,S,S);// 2m 칸, 벽돌 포장 0.2 × 0.1m 엇갈림
  const pw=S/10,ph=S/20;for(let r=0;r<20;r++)for(let k=-1;k<10;k++){const x=k*pw+(r%2)*pw/2,q=rnd(),kk=0.85+rnd()*0.25;const col=q<0.15?[150,84,66]:q<0.3?[188,118,92]:[170,98,78];
    g.fillStyle=`rgb(${col[0]*kk|0},${col[1]*kk|0},${col[2]*kk|0})`;g.fillRect(x+1,r*ph+1,pw-2,ph-2);}
  for(let i=0;i<1500;i++){const v=rnd()<0.5?40:230;g.fillStyle=`rgba(${v},${v},${v},${0.05+rnd()*0.07})`;g.fillRect(rnd()*S,rnd()*S,1+rnd()*2,1+rnd()*2);}
  return tx(c,true,true);}

/* ───────── 밤 불빛 세기 ───────── */
function nightK(G){const N=window.NightLights;try{if(N){if(typeof N.windowK==="function")return +N.windowK()||0;if(typeof N.level==="function")return +N.level()||0;if(typeof N.k==="number")return N.k;}}catch(e){}
  return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

/* ───────── 공통 짓기 ───────── */
let G=null,gh=null;
// 상자(마감 재질): 아랫면 중심 q, 바닥 y0, 크기 w×h×d, ry 회전, 마감 칸 r
function box(A,q,y0,w,h,d,ry,r,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]]]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const t=trimUV(r,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.6:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}
/* 벽: 다각형 P(월드)의 변마다 칸(약 3.6m) × 층 쪼개기. 칸 아래는 칸 양 끝 지면 - 0.6m 까지만(땅에 묻힌 부분 생략, 뜨지 않음)
   opt: {Y0, f0(변)->시작 층, f1 끝 층(포함 안 함), tile(e,mid,f)->아틀라스 칸 또는 -1(건너뜀)} */
function walls(A,P,opt){let n=0;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/BAY));const e={a,c,L,n:nn,i};const f0=opt.f0(e);
    for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
      for(let f=f0;f<opt.f1;f++){const y0=opt.Y0+f*FH,y1=y0+FH;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=opt.tile(e,md,f,k,nb);if(tl<0)continue;
        const shade=(opt.k||1)*(0.86+0.14*Math.abs(nn[0]))*(f<=0?0.9:1);
        const V=(p,y)=>{const uv=tileUV(tl,(p===pa?0:1),clamp((y-y0)/FH,0,1));return [p[0],y,p[1],nn[0],0,nn[1],uv[0],uv[1],shade*clamp(0.72+0.28*(y-Math.min(ga,gc))/3,0.72,1)];};
        quad(A,V(pa,Math.min(ba,y1)),V(pc,Math.min(bc,y1)),V(pc,y1),V(pa,y1));n++;}}}
  return n;}
// 처마(흰 테두리): 다각형 바깥으로 d 내민 판 y0~y1, 안쪽은 옥상(yr)까지 파라펫
function eaveRing(A,P,d,y0,y1,yr){const Q=offsetPoly(P,d);
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);
    const TV=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(0,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,TV(qa,y0,no[0],0,no[1],0,0,0.95),TV(qc,y0,no[0],0,no[1],1,0,0.95),TV(qc,y1,no[0],0,no[1],1,1,0.95),TV(qa,y1,no[0],0,no[1],0,1,0.95));// 바깥 면
    quad(A,TV(a,y1,0,1,0,0,0,1),TV(c,y1,0,1,0,1,0,1),TV(qc,y1,0,1,0,1,1,1),TV(qa,y1,0,1,0,0,1,1));// 윗면(벽 선까지)
    quad(A,TV(a,y0,0,-1,0,0,0,0.6),TV(qa,y0,0,-1,0,0,1,0.6),TV(qc,y0,0,-1,0,1,1,0.6),TV(c,y0,0,-1,0,1,0,0.6));// 밑면
    if(yr<y1-0.05){const ii=offsetPoly(P,-0.35);quad(A,TV(ii[i],yr,-no[0],0,-no[1],0,0,0.78),TV(ii[j],yr,-no[0],0,-no[1],1,0,0.78),TV(ii[j],y1,-no[0],0,-no[1],1,1,0.78),TV(ii[i],y1,-no[0],0,-no[1],0,1,0.78));
      quad(A,TV(ii[i],y1,0,1,0,0,0,1),TV(ii[j],y1,0,1,0,1,0,1),TV(c,y1,0,1,0,1,1,1),TV(a,y1,0,1,0,0,1,1));}}}
function roof(A,P,y,r,k){const ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%8)+8)%8/8,((v[1]%8)+8)%8/8);return [v[0],y,v[1],0,1,0,t[0],t[1],k||0.9];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
function signQuad(A,c,n,y,w,h,top){// 마감 칸 3 의 위(200)/아래(203) 절반. 밖에서 볼 때 오른쪽 = (n.z, -n.x)
  const rr=[n[1],-n[0]],off=0.08;
  const Q=(dx,dy,fu,fv)=>{const p=[c[0]+rr[0]*dx+n[0]*off,y+dy,c[1]+rr[1]*dx+n[1]*off];const t=trimUV(3,fu,top?0.5+fv*0.5:fv*0.5);return [p[0],p[1],p[2],n[0],0,n[1],t[0],t[1],1];};
  quad(A,Q(-w/2,0,0,0),Q(w/2,0,1,0),Q(w/2,h,1,1),Q(-w/2,h,0,1));
  box(A,[c[0]+n[0]*0.03,c[1]+n[1]*0.03],y-0.08,w+0.16,h+0.16,0.06,Math.atan2(rr[1],rr[0]),0,0.95);}
// 초승달 조형물: 바깥 반지름 2.4m 원호, 두께는 가운데 0.85m → 끝 0.06m, 앞뒤 두께 0.35m. 마천석 좌대 위
function crescent(F,Tm,c,ry,yb){const R0=2.4,DZ=0.35,N=40,a0=0.62,a1=2*Math.PI-0.62;box(Tm,c,yb-0.4,1.6,1.4,0.9,ry,1,0.55);
  const cy=yb+1.0+R0,cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[c[0]+lx*cs-lz*sn,cy+ly,c[1]+lx*sn+lz*cs];const Nw=(lx,ly,lz)=>[lx*cs-lz*sn,ly,lx*sn+lz*cs];
  const st=TILE.STEEL;const V=(p,n,fu,fv)=>{const t=tileUV(st,fu,fv);return [p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],1];};
  const pts=[];for(let i=0;i<=N;i++){const s=i/N,a=a0+(a1-a0)*s;const w=0.06+0.79*Math.sin(s*Math.PI);const ca=Math.cos(a+Math.PI),sa=Math.sin(a+Math.PI);pts.push({o:[ca*R0,sa*R0],i:[ca*(R0-w),sa*(R0-w)],ca,sa,s});}
  for(let i=0;i<N;i++){const p=pts[i],q=pts[i+1];
    for(const z of [DZ/2,-DZ/2]){const n=Nw(0,0,Math.sign(z));quad(F,V(P(p.o[0],p.o[1],z),n,p.s,1),V(P(q.o[0],q.o[1],z),n,q.s,1),V(P(q.i[0],q.i[1],z),n,q.s,0),V(P(p.i[0],p.i[1],z),n,p.s,0));}
    const no=Nw(p.ca,p.sa,0),ni=Nw(-p.ca,-p.sa,0);
    quad(F,V(P(p.o[0],p.o[1],DZ/2),no,p.s,1),V(P(q.o[0],q.o[1],DZ/2),no,q.s,1),V(P(q.o[0],q.o[1],-DZ/2),no,q.s,0),V(P(p.o[0],p.o[1],-DZ/2),no,p.s,0));
    quad(F,V(P(p.i[0],p.i[1],DZ/2),ni,p.s,1),V(P(q.i[0],q.i[1],DZ/2),ni,q.s,1),V(P(q.i[0],q.i[1],-DZ/2),ni,q.s,0),V(P(p.i[0],p.i[1],-DZ/2),ni,p.s,0));}
}

function useMesh(b,geo,mats){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mats;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.b200=1;m.updateMatrixWorld(true);return m;}

/* ───────── 200동 ───────── */
function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const b=G.BYDONG&&G.BYDONG.get("200")||G.B.find(o=>o.dong==="200");if(!b){console.warn("[B200] 200동 없음");return;}
  const OUT=OUT_UV.map(q=>W(q[0],q[1])),TOW=TOW_UV.map(q=>W(q[0],q[1]));
  const YF1=gh(O[0],O[1])+0.1;// 1층 바닥 = 북동 모서리(큰길 쪽) 지면
  let gmin=1e9;for(const v of OUT)gmin=Math.min(gmin,gh(v[0],v[1]));
  const FMIN=-Math.max(0,Math.ceil((YF1-(gmin-0.6))/FH-0.02));
  const YPOD=YF1+PODF*FH,YTOP=YF1+NF*FH;
  const F=Acc(),Tm=Acc();// 0 외벽 아틀라스, 1 흰 마감
  const lit=(f,k,i)=>hash(f+20,k,i)<0.55;
  const inR=(x,r)=>x>=r[0]&&x<=r[1];
  /* 판상 동 두 개(ㄱ자 한 다각형) */
  const towTile=(e,md,f,k)=>{const [u,v]=L2U(md[0],md[1]);const nu=e.n[0]*UX+e.n[1]*UZ,nv=e.n[0]*VX+e.n[1]*VZ;let kind="b";
    if(nv<-0.9){if(inR(u,[-42.5,-35.3]))kind="g";else if(inR(u,[-62,-58.4]))kind="t";}
    else if(nu>0.9){if(v<17.5){if(inR(v,[0.5,10]))kind="g";}else{if(inR(v,[57.5,65.5]))kind="g";else if(inR(v,[18.5,25]))kind="t";}}
    else if(nu<-0.9){if(v<17.5){if(inR(v,[5,12.5]))kind="g";}else if(inR(v,[40,47.5]))kind="g";}
    else if(nv>0.9){if(v>70&&inR(u,[-28.8,-21.2]))kind="g";}
    const L=lit(f,k,e.i);
    if(f<0)return L?TILE.POD:TILE.PODd;
    if(kind==="g")return L?TILE.GR:TILE.GRd;
    if(f===NF-1||kind==="t")return TILE.TOP;
    return L?TILE.BR:TILE.BRd;};
  // 저층 매스 안쪽을 향한 판상 동 벽은 저층 지붕 위부터
  const towF0=e=>{const m=mid(e.a,e.c,e.n,0.5);return pip(m[0],m[1],OUT)?PODF:FMIN;};
  let nWall=walls(F,TOW,{Y0:YF1,f0:towF0,f1:NF,tile:towTile});
  /* 저층 유리 매스: 외곽선 변 중 판상 동 벽과 겹치는 칸은 건너뜀 */
  const onTower=(md,n)=>{const q=[md[0]-n[0]*0.3,md[1]-n[1]*0.3];return pip(q[0],q[1],TOW);};
  // 외곽선을 판상 동 꼭짓점에서 쪼갬(칸 경계가 판상 동 모서리와 맞게)
  const OUTS=[];for(let i=0;i<OUT.length;i++){const a=OUT[i],c=OUT[(i+1)%OUT.length];OUTS.push(a);
    const cut=TOW.filter(t=>segDist(t[0],t[1],a,c)<0.05&&Math.hypot(t[0]-a[0],t[1]-a[1])>0.3&&Math.hypot(t[0]-c[0],t[1]-c[1])>0.3).sort((p,q)=>Math.hypot(p[0]-a[0],p[1]-a[1])-Math.hypot(q[0]-a[0],q[1]-a[1]));OUTS.push(...cut);}
  nWall+=walls(F,OUTS,{Y0:YF1,f0:()=>FMIN,f1:PODF,tile:(e,md,f,k)=>onTower(md,e.n)?-1:(lit(f,k,e.i+40)?TILE.POD:TILE.PODd)});
  /* 저층 처마 캐노피(흰 테두리 평지붕): 판상 동과 겹치지 않는 변만, 바깥으로 1.4m, 두께 0.85m. 지붕 = 외곽선 전체(판상 동 안은 가려짐) */
  for(let i=0;i<OUTS.length;i++){const a=OUTS[i],c=OUTS[(i+1)%OUTS.length];const n=outN(a,c,OUTS);const md=mid(a,c,[0,0],0);if(onTower(md,n))continue;
    const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const d=1.4;
    box(Tm,[md[0]+n[0]*(d/2-0.05),md[1]+n[1]*(d/2-0.05)],YPOD,L+d*2-0.1,0.85,d+0.1,ry,0,1);}
  roof(Tm,OUT,YPOD+0.3,1,0.85);
  // 옥상 정원: 판상 동 2동 동쪽 앞(큰길 쪽) 화단 상자, 흰 원형 느낌의 설비실 하나
  const ryU=Math.atan2(UZ,UX);sd=4040;
  for(let v=22;v<88;v+=7.5){const w=W(-8,v);box(Tm,w,YPOD+0.3,9,0.55,4.5,ryU,2,0.95);}
  box(Tm,W(-6,48),YPOD+0.3,6,2.6,6,ryU,0,1);
  box(Tm,W(-50,26),YPOD+0.3,8,0.5,8,ryU,2,0.95);
  // 1층 입구 캐노피(동쪽, 큰길) + 기둥 2개
  {const c=W(3.2,46);box(Tm,c,YF1+4.1,6.4,0.45,11,ryU,0,1);for(const dv of [-4.6,4.6]){const p=W(5.9,46+dv);const g0=gh(p[0],p[1]);box(Tm,p,g0-0.3,0.35,YF1+4.1-g0+0.3,0.35,ryU,0,0.9);}}
  /* 판상 동 꼭대기: 흰 테두리 처마, 옥상, 펜트하우스(엘리베이터, 계단실, 설비) */
  eaveRing(Tm,TOW,EAVE,YTOP,YTOP+0.9,YTOP+0.25);roof(Tm,TOW,YTOP+0.25,1,0.82);
  box(Tm,W(-45,8.75),YTOP+0.25,12,4.2,9,ryU,0,1);box(Tm,W(-22,8.75),YTOP+0.25,7,3.4,7,ryU,0,0.97);box(Tm,W(-25,44),YTOP+0.25,8,3.8,10,ryU,0,1);box(Tm,W(-25,66),YTOP+0.25,7,2.8,7,ryU,0,0.97);
  for(let k=0;k<5;k++){box(Tm,W(-58+k*2.2,8),YTOP+0.25,1.4,1.1,1.0,ryU,1,0.8);box(Tm,W(-29,24+k*2.4),YTOP+0.25,1.4,1.1,1.0,ryU,1,0.8);}
  /* 숫자 사인 '200': 1동 북쪽 면 동쪽 끝 위층, 2동 동쪽 면 남쪽 끝 위층 */
  {const nN=[-VX,-VZ],nE=[UX,UZ];signQuad(Tm,W(-15.4,0),nN,YTOP-1.9,2.6,1.2,true);signQuad(Tm,W(-16,72.6),nE,YTOP-1.9,2.6,1.2,true);
    signQuad(Tm,W(0,40.2),nE,YF1+5.0,3.2,1.4,true);}
  /* 길가 초승달 조형물: 1동 북동 모서리 앞 인도(차도면 남쪽으로 비킴) */
  const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  let sv=5;while(sv<20){const p=W(4.2,sv);if(!isRoad(p[0],p[1])&&!isRoad(p[0]+UX*1.5,p[1]+UZ*1.5))break;sv+=1;}
  const sc=W(4.2,sv);crescent(F,Tm,sc,ryU+0.35,gh(sc[0],sc[1])+0.05);
  /* 자전거 거치대: 캐노피 남쪽 앞, 1.1m 간격 역U자 */
  let nBike=0;for(let k=0;k<12;k++){const p=W(4.6,57+k*1.1);if(isRoad(p[0],p[1]))continue;const g0=gh(p[0],p[1]);
    box(Tm,W(4.6,57+k*1.1-0.3),g0,0.05,0.85,0.05,ryU,1,0.7);box(Tm,W(4.6,57+k*1.1+0.3),g0,0.05,0.85,0.05,ryU,1,0.7);box(Tm,p,g0+0.8,0.05,0.05,0.65,ryU,1,0.7);nBike++;}
  /* 재질 */
  const S=MOBILE?512:1024;const fa=facadeAtlas(S);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.emi,emissiveIntensity:0,envMapIntensity:0.9});
  if(env())MF.envMap=env();
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:trimAtlas(MOBILE?256:512),vertexColors:true});
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=em;MF.needsUpdate=true;}});
  const geo=toGeo([[F,0],[Tm,1]]);const m=useMesh(b,geo,[MF,MT]);
  b.fl=NF;b.h=NF*FH+0.9;b.ground=gmin;b.top=YTOP+0.9;b.H=b.top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  API.stats.b200={YF1:+YF1.toFixed(2),lower:-FMIN,top:+b.top.toFixed(2),walls:nWall,bikes:nBike,sculpture:sv,tris:geo.attributes.position.count/3};

  /* ───────── 203동: 붉은 벽돌 + 모서리 유리 커튼월, 지상 5층, 흰 처마 ───────── */
  const b3=G.BYDONG&&G.BYDONG.get("203");let m3=null;
  if(b3){const P=b3.p.map(q=>[q[0],q[1]]);let gmx=-1e9,gmn=1e9;for(const v of P){const h=gh(v[0],v[1]);gmx=Math.max(gmx,h);gmn=Math.min(gmn,h);}
    const N3=5,Y3=gmx+0.1,FM3=-Math.max(0,Math.ceil((Y3-(gmn-0.6))/FH-0.02));const F3=Acc(),T3=Acc();
    const tile3=(e,md,f,k,nb)=>{const L=lit(f,k,e.i+90);const corner=e.L>14&&(k<2||k>=nb-2);
      if(f<0)return L?TILE.POD:TILE.PODd;if(corner||e.L<14)return L?TILE.POD:TILE.PODd;if(f===N3-1)return TILE.TOP;return L?TILE.BR:TILE.BRd;};
    const w3=walls(F3,P,{Y0:Y3,f0:()=>FM3,f1:N3,tile:tile3});
    const YT3=Y3+N3*FH;eaveRing(T3,P,0.9,YT3,YT3+0.8,YT3+0.2);roof(T3,P,YT3+0.2,1,0.88);
    // 사인 '203': 큰길(동쪽) 쪽으로 가장 많이 향한 변 위층
    let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const n=outN(a,c,P),L=Math.hypot(c[0]-a[0],c[1]-a[1]);const s=n[0]*0.8-n[1]*0.6;if(L>8&&(!best||s>best.s))best={a,c,n,s,L};}
    if(best){const t=0.3;signQuad(T3,[best.a[0]+(best.c[0]-best.a[0])*t,best.a[1]+(best.c[1]-best.a[1])*t],best.n,YT3-1.7,2.2,1.0,false);}
    const c3=b3.c;box(T3,c3,YT3+0.2,8,3.2,6,ryU,0,1);
    const geo3=toGeo([[F3,0],[T3,1]]);m3=useMesh(b3,geo3,[MF,MT]);
    b3.fl=N3;b3.h=N3*FH+0.8;b3.ground=gmn;b3.top=YT3+0.8;b3.H=b3.top-gmn;if(b3.labelS)b3.labelS.position.y=b3.top+5;
    API.stats.b203={Y:+Y3.toFixed(2),lower:-FM3,walls:w3,tris:geo3.attributes.position.count/3};}

  /* ───────── 벽돌 포장 광장: 외곽선 둘레 10m 안, 차도, 다른 건물 위는 건너뜀 ───────── */
  const PV=Acc();const cell=2;const paved=new Set();const others=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0);return !!o;};
  const outDist=(u,v)=>polyDist(u,v,OUT_UV);
  for(let u=-80;u<16;u+=cell)for(let v=-18;v<104;v+=cell){const uc=u+cell/2,vc=v+cell/2;if(pip(uc,vc,OUT_UV))continue;if(outDist(uc,vc)>10)continue;
    const w=W(uc,vc);if(isRoad(w[0],w[1])||others(w[0],w[1]))continue;
    const C=[W(u,v),W(u+cell,v),W(u+cell,v+cell),W(u,v+cell)].map(p=>[p[0],gh(p[0],p[1])+0.06,p[1],0,1,0,p[0]/2,p[1]/2,1]);quad(PV,C[0],C[1],C[2],C[3]);paved.add(Math.floor(u/cell)+","+Math.floor(v/cell));}
  const MP=new T.MeshLambertMaterial({map:paveTex(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const pave=new T.Mesh(toGeo([[PV,0]]),MP);pave.geometry.clearGroups();pave.name="b200-plaza";pave.receiveShadow=true;pave.castShadow=false;G.scene.add(pave);
  if(window.Roads&&Roads.blocked&&!Roads.blocked._b200){const orig=Roads.blocked;const f=function(x,z,pad){const q=L2U(x,z);if(paved.has(Math.floor(q[0]/cell)+","+Math.floor(q[1]/cell)))return true;return orig.apply(this,arguments);};f._b200=1;Roads.blocked=f;}

  /* 매 0.3초: 밤 창문, 먼 거리(시야 밖)에서만 포장 숨김 */
  const NEAR=MOBILE?450:700;const CC=W(-34,47);
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CC[0],c.z-CC[1]);pave.visible=d<NEAR+150;
    MF.emissiveIntensity=nightK(G)*1.15;
    API.stats.draws=(m.visible?2:0)+(m3&&m3.visible?2:0)+(pave.visible?1:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.mesh203=m3;API.plaza=pave;API.stats.paveCells=paved.size;API.stats.tex=S;
  API.ready=true;console.log("[B200]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=()=>{try{build();}catch(e){console.warn("[B200]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
