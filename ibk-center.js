/* IBK커뮤니케이션센터 (ibk-center.js) — 64동 절차 모델, 2026-11-29
   campus.json 의 건물 "IBK커뮤니케이션센터"(d 64, OSM 외곽선 약 23x27m, 5층 20.2m)를 실제 모양에 가깝게 다시 짓는다.
   - 근거: 사용자가 보낸 사진 3장(참고만, 텍스처로 쓰지 않음), 설계 개요(VOID architects 이구상 장기욱, 설계 2012, 준공 2014.3,
     지하1 지상4층 17.4m, 레드시더 세로 루버와 노출 콘크리트, 서쪽 면 루버 각도를 바꿔 햇빛을 거름, 경사지에 캠퍼스 길을 건물 안으로 잇는 콘크리트 단).
     모양은 모두 코드로 만든 절차 지오메트리와 작은 캔버스 텍스처(외부 모델, Higgsfield 0). 은행 로고는 넣지 않고 건물 이름만 글자로.
   - 배치: 외곽선을 기울어진 직사각형으로 보고 앞면 = 북서쪽 긴 변(왼쪽 북쪽 모서리가 낮고 오른쪽 서쪽 모서리가 높다).
     u = 앞면을 따라 왼쪽에서 오른쪽(m), v = 앞면에서 건물 안쪽(m). 왼쪽 아래 들어간 유리 로비와 문, 가운데 바깥 계단이
     오른쪽 테라스로 올라가고, 위층 상자의 밑면이 계단을 따라 지그재그로 오르는 흰 콘크리트 띠. 오른쪽 끝(남서쪽)은 루버 없는
     흰 노출 콘크리트 벽이 위로 갈수록 바깥으로 기운 사다리꼴 측면. 테라스 아래 기단 벽에 건물 이름 글자.
   - 지형: 벽 아랫변은 꼭짓점마다 지면(Roads.groundHeight, 없으면 hAt) 아래 0.6m까지 내려가 뜨지 않고, 광장 포장은 지면 +7cm.
   - 충돌, 길찾기: b.p 그대로. b.mesh 를 다시 써서(지오메트리, 재질만 바꿈) 클릭, 건물 카드, 이름표, 부수기 유지.
   - 그리기 호출: 본체(b.mesh, 콘크리트 + 유리 커튼월 그룹) 2 + 나무 루버 InstancedMesh 1 + 유리 난간 1 + 이름 글자 1 + 광장 포장 1 = 6.
     루버는 700m(저사양 350m) 밖에서, 난간, 글자, 포장은 260m(저사양 160m) 밖에서 숨김. 저사양은 루버 수를 약 40%로.
   - ?ibk=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   API: window.IBKCenter = { ready, off, stats, frame:{O,EU,EV,L,D,Y0,YT}, P(u,y,v) } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.IBKCenter={ready:false,off:QS.get("ibk")==="0",stats:{}};
if(API.off)return;
const DONG="64";
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let sd=64;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 작은 절차 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb!==false)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
// 노출 콘크리트: 256x128 = 3.6m x 1.8m, 거푸집 판 1.8x0.9m 4장, 판마다 폼타이 구멍 6개
function concreteTex(){const [c,g]=cv(256,128);g.fillStyle="#ebe9e3";g.fillRect(0,0,256,128);
  for(let py=0;py<2;py++)for(let px=0;px<2;px++){const k=rnd();g.fillStyle=k<0.5?`rgba(120,116,108,${0.03+rnd()*0.05})`:`rgba(255,255,255,${0.08+rnd()*0.1})`;g.fillRect(px*128,py*64,128,64);}
  for(let i=0;i<3200;i++){const v=rnd();g.fillStyle=v<0.55?`rgba(90,88,84,${0.02+rnd()*0.06})`:`rgba(255,255,255,${0.12*rnd()})`;g.fillRect(rnd()*256,rnd()*128,1+rnd()*3,1+rnd()*2);}
  g.fillStyle="rgba(105,102,96,0.42)";g.fillRect(0,0,256,1);g.fillRect(0,64,256,1);g.fillRect(0,0,1,128);g.fillRect(128,0,1,128);
  g.fillStyle="rgba(80,78,74,0.55)";for(let py=0;py<2;py++)for(let px=0;px<2;px++)for(let i=0;i<3;i++)for(let j=0;j<2;j++){g.beginPath();g.arc(px*128+(i+0.5)*128/3,py*64+(j+0.5)*32,2,0,Math.PI*2);g.fill();}
  return tx(c);}
// 유리 커튼월 + 흰 줄무늬 블라인드: 256x256 = 4칸(1.5m) x 2층(3.8m). 칸마다 블라인드 내린 길이가 다름
function glassTex(lit){const [c,g]=cv(256,256);sd=lit?909:808;
  for(let f=0;f<2;f++)for(let k=0;k<4;k++){const x=k*64,y=f*128;
    if(lit){g.fillStyle="#000";g.fillRect(x,y,64,128);if(rnd()<0.55){g.fillStyle=`rgb(${230+rnd()*25|0},${190+rnd()*30|0},${120+rnd()*40|0})`;g.fillRect(x+3,y+3,58,108);}}
    else{const gr=g.createLinearGradient(x,y,x+64,y+128);gr.addColorStop(0,"#8fa9b4");gr.addColorStop(0.55,"#5b727c");gr.addColorStop(1,"#465b64");g.fillStyle=gr;g.fillRect(x,y,64,128);
      g.fillStyle="rgba(200,220,230,0.10)";g.fillRect(x+8,y+4,14,104);}
    const drop=0.3+rnd()*0.65;// 블라인드: 위에서부터 내린 길이
    for(let yy=y+4;yy<y+4+drop*104;yy+=4){g.fillStyle=lit?"rgba(255,236,200,0.55)":"rgba(236,236,228,0.82)";g.fillRect(x+3,yy,58,2);}
    g.fillStyle=lit?"#000":"#3a4146";g.fillRect(x,y+112,64,16);// 층 슬래브 띠
    g.fillStyle=lit?"#000":"#262b2f";g.fillRect(x,y,3,128);g.fillRect(x+61,y,3,128);g.fillRect(x,y,64,3);}
  return tx(c);}
// 판석 포장: 128px = 2m, 0.5x0.25m 블록, 회색과 베이지 섞임
function paveTex(){const [c,g]=cv(128,128);sd=4242;g.fillStyle="#7d7f80";g.fillRect(0,0,128,128);
  for(let r=0;r<16;r++)for(let q=0;q<5;q++){const x=q*32-(r%2?16:0),y=r*8;const k=rnd();const t=k<0.15?[176,170,158]:k<0.3?[132,136,140]:[160+rnd()*22,160+rnd()*20,156+rnd()*18];
    g.fillStyle=`rgb(${t[0]|0},${t[1]|0},${t[2]|0})`;g.fillRect(x+1,y+1,30,6);}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${rnd()*0.06})`;g.fillRect(rnd()*128,rnd()*128,1,1);}
  return tx(c);}
// 레드시더 나무 결: 32x256 세로 결, 옹이 몇 개
function woodTex(){const [c,g]=cv(32,256);sd=3131;g.fillStyle="#c58a55";g.fillRect(0,0,32,256);
  for(let i=0;i<70;i++){const x=rnd()*32,y=rnd()*256,h=30+rnd()*200,d=rnd()<0.6;g.fillStyle=d?`rgba(110,58,25,${0.12+rnd()*0.25})`:`rgba(240,190,130,${0.1+rnd()*0.2})`;g.fillRect(x,y,1,h);g.fillRect(x,y+h-256,1,h);}
  for(let i=0;i<400;i++){g.fillStyle=`rgba(80,40,15,${rnd()*0.08})`;g.fillRect(rnd()*32,rnd()*256,2,1);}
  for(let i=0;i<3;i++){const x=4+rnd()*24,y=rnd()*256;g.fillStyle="rgba(90,45,20,0.55)";g.beginPath();g.ellipse(x,y,2.2,3.4,0,0,Math.PI*2);g.fill();}
  g.fillStyle="rgba(60,30,10,0.35)";g.fillRect(0,0,1,256);g.fillRect(31,0,1,256);
  return tx(c);}
// 벽 글자: 위 160px 한글 이름, 아래 96px 영문 이름. 로고 없음
function signTex(){const [c,g]=cv(1024,256);g.clearRect(0,0,1024,256);g.fillStyle="#2c2e30";g.textAlign="center";g.textBaseline="middle";
  const fit=(s,font,y,maxW)=>{g.font=font;const w=g.measureText(s).width;g.save();g.translate(512,y);if(w>maxW)g.scale(maxW/w,1);g.fillText(s,0,0);g.restore();};
  fit("IBK커뮤니케이션센터","bold 118px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif",84,990);
  fit("IBK Communication Center","600 58px 'Noto Sans','Helvetica Neue',Arial,sans-serif",205,760);
  const t=tx(c);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;}

/* ───────── 지오메트리 누적기 (평면 법선, DoubleSide 재질이라 감는 방향 무관) ───────── */
function Acc(){return {p:[],u:[],c:[]};}
function tri(A,a,b,c,ua,ub,uc,k){A.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);A.u.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);for(let i=0;i<3;i++)A.c.push(k[0],k[1],k[2]);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k){tri(A,a,b,c,ua,ub,uc,k);tri(A,a,c,d,ua,uc,ud,k);}
function geoOf(parts){const g=new T.BufferGeometry();const P=[],U=[],C=[];let s=0;
  parts.forEach((A,i)=>{for(const v of A.p)P.push(v);for(const v of A.u)U.push(v);for(const v of A.c)C.push(v);const n=A.p.length/3;g.addGroup(s,n,i);s+=n;});
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("color",new T.Float32BufferAttribute(C,3));
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;}

/* ───────── 짓기 ───────── */
let G=null;
function build(){
  const b=G.B.find(o=>o.dong===DONG);if(!b){console.warn("[IBK] 건물 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const LOW=MOBILE||QS.get("gfx")==="low"||!!(window.GFX&&GFX.tier==="low");
  /* 틀: 외곽선을 기울어진 직사각형으로. 북쪽 모서리(가장 북쪽 점) → 서쪽 모서리 = 앞면 */
  const pts=b.p;let iN=0,iW=0,iE=0;for(let i=0;i<pts.length;i++){if(pts[i][1]<pts[iN][1])iN=i;if(pts[i][0]<pts[iW][0])iW=i;if(pts[i][0]>pts[iE][0])iE=i;}
  let eu=[pts[iW][0]-pts[iN][0],pts[iW][1]-pts[iN][1]];const lu=Math.hypot(eu[0],eu[1]);eu=[eu[0]/lu,eu[1]/lu];
  let ev=[-eu[1],eu[0]];const toE=[pts[iE][0]-pts[iN][0],pts[iE][1]-pts[iN][1]];if(ev[0]*toE[0]+ev[1]*toE[1]<0)ev=[-ev[0],-ev[1]];
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of pts){const dx=q[0]-pts[iN][0],dz=q[1]-pts[iN][1];const u=dx*eu[0]+dz*eu[1],v=dx*ev[0]+dz*ev[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const O=[pts[iN][0]+eu[0]*u0+ev[0]*v0,pts[iN][1]+eu[1]*u0+ev[1]*v0];
  const L=u1-u0,D=v1-v0;// 앞면 길이(약 23m), 깊이(약 27m)
  const W2=(u,v)=>[O[0]+eu[0]*u+ev[0]*v,O[1]+eu[1]*u+ev[1]*v];
  const P=(u,y,v)=>{const w=W2(u,v);return [w[0],y,w[1]];};
  const gL=(u,v)=>{const w=W2(u,v);return gh(w[0],w[1]);};
  /* 높이 */
  const Y0=gL(3,-1)+0.05;// 로비 바닥(앞면 왼쪽, 낮은 쪽)
  const YT=Y0+b.h;// 지붕 윗면
  const LB=Y0+4.6,REC=2.2,LEAN=2.4,TX=5,YTR=Y0+5;// 위층 상자 밑(뒤쪽), 로비 들임 깊이, 측벽 기울기, 테라스 연장, 테라스 높이
  const uB1=0.39*L,uB2=0.74*L;// 앞면 상자 밑면: 평평 → 대각선으로 오름 → 평평
  const B=u=>u<=uB1?LB:u>=uB2?Y0+10.2:lerp(LB,Y0+10.2,(u-uB1)/(uB2-uB1));
  const uS0=0.31*L,uS1=0.66*L;// 바깥 계단 시작, 끝(테라스)
  const Ys=Math.max(Y0,gL(uS0,0)+0.02);
  const S=u=>u<=uS0?Ys:u>=uS1?YTR:lerp(Ys,YTR,(u-uS0)/(uS1-uS0));
  const lean=y=>LEAN*clamp((y-LB)/(YT-LB),0,1);

  const C=Acc(),GZ=Acc(),RL=Acc(),SG=Acc(),PV=Acc();
  const W=[1,1,1],SOF=[0.8,0.79,0.77],TOP=[0.88,0.88,0.86],DARK=[0.3,0.32,0.34],TREAD=[0.93,0.92,0.9],RISER=[0.78,0.77,0.75];
  const cu=(s,y)=>[s/3.6,y/1.8];// 콘크리트 UV
  const gu=(s,y)=>[s/6,(y-Y0)/7.6];// 유리 UV
  // 앞, 뒤면(v 고정, u 방향 벽). yb, yt 는 u 의 함수. 지형 따라가게 잘게 나눔
  function wallU(A,v,ua,ub,yb,yt,k,uvf,step){const n=Math.max(1,Math.ceil(Math.abs(ub-ua)/(step||1.2)));uvf=uvf||cu;
    for(let i=0;i<n;i++){const a=lerp(ua,ub,i/n),c=lerp(ua,ub,(i+1)/n);const a0=yb(a),c0=yb(c),a1=yt(a),c1=yt(c);if(a1-a0<0.01&&c1-c0<0.01)continue;
      quad(A,P(a,a0,v),P(c,c0,v),P(c,Math.max(c0,c1),v),P(a,Math.max(a0,a1),v),uvf(a,a0),uvf(c,c0),uvf(c,Math.max(c0,c1)),uvf(a,Math.max(a0,a1)),k);}}
  // 옆면(u 고정, v 방향 벽)
  function wallV(A,u,va,vb,yb,yt,k,uvf,step){const n=Math.max(1,Math.ceil(Math.abs(vb-va)/(step||1.2)));uvf=uvf||cu;
    for(let i=0;i<n;i++){const a=lerp(va,vb,i/n),c=lerp(va,vb,(i+1)/n);const a0=yb(a),c0=yb(c),a1=yt(a),c1=yt(c);if(a1-a0<0.01&&c1-c0<0.01)continue;
      quad(A,P(u,a0,a),P(u,c0,c),P(u,Math.max(c0,c1),c),P(u,Math.max(a0,a1),a),uvf(a,a0),uvf(c,c0),uvf(c,Math.max(c0,c1)),uvf(a,Math.max(a0,a1)),k);}}
  // 수평면(y 는 u 의 함수일 수 있음)
  function flat(A,ua,ub,va,vb,yf,k,step){const y=typeof yf==="function"?yf:()=>yf;const n=Math.max(1,Math.ceil(Math.abs(ub-ua)/(step||1.2)));
    for(let i=0;i<n;i++){const a=lerp(ua,ub,i/n),c=lerp(ua,ub,(i+1)/n);quad(A,P(a,y(a),va),P(c,y(c),va),P(c,y(c),vb),P(a,y(a),vb),[a/3.6,va/3.6],[c/3.6,va/3.6],[c/3.6,vb/3.6],[a/3.6,vb/3.6],k);}}
  // 상자(밑면 없음), 지역 좌표
  function box(A,ua,ub,va,vb,ya,yb,k,kt){const f=()=>ya,t=()=>yb;wallU(A,va,ua,ub,f,t,k,null,99);wallU(A,vb,ua,ub,f,t,k,null,99);wallV(A,ua,va,vb,f,t,k,null,99);wallV(A,ub,va,vb,f,t,k,null,99);flat(A,ua,ub,va,vb,yb,kt||k,99);}
  const gnd=v=>u=>gL(u,v)-0.6,gndV=u=>v=>gL(u,v)-0.6,cst=y=>()=>y;

  /* 1. 위층 상자: 유리 커튼월(앞, 왼쪽 옆, 뒤) + 위 테두리 + 지붕 */
  wallU(GZ,0,0,L,u=>B(u)+0.6,cst(YT-0.45),W,gu);// 앞면
  wallV(GZ,0,0,D,cst(LB),cst(YT-0.45),W,gu);// 왼쪽 옆(북동)
  wallU(GZ,D,0,L,u=>Math.max(LB,gL(u,D)),cst(YT-0.45),W,gu);// 뒤(남동)
  wallU(C,0,0,L,cst(YT-0.45),cst(YT),W);wallV(C,0,0,D,cst(YT-0.45),cst(YT),W);wallU(C,D,0,L,cst(YT-0.45),cst(YT),W);
  flat(C,0,L+LEAN,0,D,YT,TOP,6);
  /* 2. 기울어진 흰 측벽(남서): 바깥면 + 앞뒤 쐐기 + 안쪽(들인 곳 끝) */
  {const n=6;for(let i=0;i<n;i++){const a=i/n*D,c=(i+1)/n*D;const sl=Math.hypot(LEAN,YT-LB);quad(C,P(L,LB,a),P(L,LB,c),P(L+LEAN,YT,c),P(L+LEAN,YT,a),[a/3.6,0],[c/3.6,0],[c/3.6,sl/1.8],[a/3.6,sl/1.8],W);}
    for(const v of [0,D]){const ys=[LB,LB+2,LB+5,LB+9,YT];for(let i=0;i+1<ys.length;i++){const ya=ys[i],yb=ys[i+1];quad(C,P(L,ya,v),P(L+lean(ya),ya,v),P(L+lean(yb),yb,v),P(L,yb,v),cu(L,ya),cu(L+lean(ya),ya),cu(L+lean(yb),yb),cu(L,yb),W);}}
    wallV(C,L,0,REC,cst(LB),cst(B(L)),SOF);}
  /* 3. 지그재그 콘크리트 띠(상자 밑면 앞 가장자리) + 들인 곳 천장 */
  wallU(C,-0.7,0,L,B,u=>B(u)+0.6,W,null,0.6);
  flat(C,0,L,-0.7,0,u=>B(u)+0.6,TOP,0.6);
  flat(C,0,L,-0.7,REC,B,SOF,0.6);
  wallV(C,0,-0.7,0,cst(LB),cst(LB+0.6),W);wallV(C,0,0,REC,cst(LB-0.02),cst(LB),SOF);
  /* 4. 1층: 들인 유리벽(로비, 계단 뒤), 왼쪽 옆 아래, 뒤 기단, 측벽 아래 */
  wallU(GZ,REC,0,L,u=>gL(u,REC)-0.3,B,W,gu,0.8);
  wallV(GZ,0,REC,9,v=>gL(0,v)-0.3,cst(LB),W,gu);wallV(C,0,9,D,gndV(0),cst(LB),W);
  wallU(C,D,0,L,gnd(D),cst(LB),W);
  wallV(C,L,REC,D,gndV(L),cst(LB),W);wallV(C,L,-1.6,REC,gndV(L),cst(LB),SOF);
  // 로비 문: 어두운 문틀(기둥 5개 + 상인방), 유리문은 뒤 유리벽
  {const ua=0.09*L,ub=0.25*L;for(let i=0;i<=4;i++){const u=lerp(ua,ub,i/4);box(C,u-0.06,u+0.06,REC-0.14,REC-0.02,gL(u,REC)-0.3,Y0+2.75,DARK);}
    box(C,ua-0.06,ub+0.06,REC-0.16,REC-0.02,Y0+2.62,Y0+2.8,DARK);box(C,ua-0.06,ub+0.06,REC-0.16,REC-0.02,Y0+0.0,Y0+0.08,DARK);}
  /* 5. 바깥 계단: 디딤판 + 앞 띠(난간 벽) + 테라스 + 테라스 연장 블록(기단 벽) */
  {const rise=0.17,n=Math.max(4,Math.round((YTR-Ys)/rise)),run=(uS1-uS0)/n,bot=Math.min(Ys,gL(uS0,0))-0.6;
    for(let k=0;k<n;k++){const ua=uS0+k*run,ub=ua+run,yt=Ys+(k+1)*(YTR-Ys)/n;
      quad(C,P(ua,yt,-1.35),P(ub,yt,-1.35),P(ub,yt,1.9),P(ua,yt,1.9),[ua/1.2,0],[ub/1.2,0],[ub/1.2,2.7],[ua/1.2,2.7],TREAD);
      const yp=k?Ys+k*(YTR-Ys)/n:bot;quad(C,P(ua,yp,-1.35),P(ua,yp,1.9),P(ua,yt,1.9),P(ua,yt,-1.35),[0,yp],[2.7,yp],[2.7,yt],[0,yt],RISER);}
    // 계단 밑면(경사)
    quad(C,P(uS0,Ys-0.35,-1.35),P(uS1,YTR-0.35,-1.35),P(uS1,YTR-0.35,1.9),P(uS0,Ys-0.35,1.9),[0,0],[3,0],[3,1],[0,1],SOF);}
  const bandT=u=>S(u)+0.15,bandB=u=>Math.max(S(u)-0.45,gL(u,-1.6)-0.3);
  wallU(C,-1.6,uS0,L+TX,bandB,bandT,W,null,0.7);wallU(C,-1.35,uS0,uS1,bandB,bandT,W,null,0.7);
  flat(C,uS0,L+TX,-1.6,-1.35,bandT,TOP,0.7);flat(C,uS0,uS1,-1.6,-1.35,bandB,SOF,0.7);
  wallV(C,uS0,-1.6,-1.35,u=>bandB(uS0),u=>bandT(uS0),W);
  box(C,uS1,L,-1.35,REC,YTR-0.35,YTR,SOF,TOP);// 테라스 판
  // 테라스 연장(측벽 바깥): 앞 기단 벽(이름 글자), 옆, 뒤, 윗면
  const VB=7;
  wallU(C,-1.6,L,L+TX,gnd(-1.6),cst(YTR+0.15),W);wallV(C,L+TX,-1.6,VB,gndV(L+TX),cst(YTR+0.15),W);wallU(C,VB,L,L+TX,gnd(VB),cst(YTR+0.15),W);
  flat(C,L,L+TX,-1.6,VB,YTR,TOP,2.5);
  /* 6. 유리 난간: 계단 띠 위, 테라스 앞, 테라스 연장 옆 */
  {const rk=[1,1,1];const n=Math.ceil((L+TX-uS0)/1.4);for(let i=0;i<n;i++){const a=lerp(uS0,L+TX,i/n),c=lerp(uS0,L+TX,(i+1)/n);
      quad(RL,P(a,bandT(a),-1.47),P(c,bandT(c),-1.47),P(c,bandT(c)+0.95,-1.47),P(a,bandT(a)+0.95,-1.47),[0,0],[1,0],[1,1],[0,1],rk);}
    const m=Math.ceil((VB+1.6)/1.4);for(let i=0;i<m;i++){const a=lerp(-1.6,VB,i/m),c=lerp(-1.6,VB,(i+1)/m);const y=YTR+0.15;
      quad(RL,P(L+TX-0.12,y,a),P(L+TX-0.12,y,c),P(L+TX-0.12,y+0.95,c),P(L+TX-0.12,y+0.95,a),[0,0],[1,0],[1,1],[0,1],rk);}}
  /* 7. 이름 글자: 테라스 기단 벽 앞(큰 판) + 로비 위 콘크리트 띠(한글만) */
  {const ua=L+0.25,ub=L+TX-0.25,w=ub-ua,h=w/4;let gm=-1e9;for(let u=ua;u<=ub;u+=0.5)gm=Math.max(gm,gL(u,-1.6));
    const yc=clamp(Math.max(Y0+3.4,gm+0.35+h/2),0,YTR-0.1-h/2),y0=yc-h/2,y1=yc+h/2,v=-1.63;
    quad(SG,P(ua,y0,v),P(ub,y0,v),P(ub,y1,v),P(ua,y1,v),[0,0],[1,0],[1,1],[0,1],W);
    const fa=0.03*L,fb=fa+3.6,fy0=LB+0.12,fy1=LB+0.5,fv=-0.73;// 한글 줄만(텍스처 위쪽 0.39~1)
    quad(SG,P(fa,fy0,fv),P(fb,fy0,fv),P(fb,fy1,fv),P(fa,fy1,fv),[0,0.39],[1,0.39],[1,1],[0,1],W);}
  /* 8. 광장 포장(지면 +7cm): 앞, 왼쪽 옆, 로비 앞 들인 곳. 다른 건물, 차도 위는 건너뜀 */
  {const cell=1.5;const other=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0);return o&&o!==b;};
    const road=(x,z)=>{try{return !!(window.Roads&&Roads.roadAt&&Roads.roadAt(x,z));}catch(e){return false;}};
    const inside=(u,v)=>(u>=-7&&u<=L+TX+1.5&&v>=-11&&v<=-1.6)||(u>=-7&&u<0&&v>-1.6&&v<=14)||(u>=0&&u<uS0&&v>-1.6&&v<=REC);
    for(let u=-7;u<L+TX+1.5;u+=cell)for(let v=-11;v<14;v+=cell){const uc=u+cell/2,vc=v+cell/2;if(!inside(uc,vc))continue;const w=W2(uc,vc);if(other(w[0],w[1])||road(w[0],w[1]))continue;
      const pa=P(u,gL(u,v)+0.07,v),pb=P(u+cell,gL(u+cell,v)+0.07,v),pc=P(u+cell,gL(u+cell,v+cell)+0.07,v+cell),pd=P(u,gL(u,v+cell)+0.07,v+cell);
      quad(PV,pa,pb,pc,pd,[pa[0]/2,pa[2]/2],[pb[0]/2,pb[2]/2],[pc[0]/2,pc[2]/2],[pd[0]/2,pd[2]/2],W);}}

  /* 재질 */
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const CONC=new T.MeshLambertMaterial({color:"#ffffff",map:concreteTex(),vertexColors:true,side:T.DoubleSide});
  const GLM=new T.MeshStandardMaterial({color:"#ffffff",map:glassTex(false),emissive:"#ffd9a0",emissiveMap:glassTex(true),emissiveIntensity:0,
    roughness:0.14,metalness:env()?0.55:0.12,envMap:env(),envMapIntensity:1,side:T.DoubleSide});
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){GLM.envMap=m;GLM.metalness=0.55;GLM.needsUpdate=true;}});
  const RLM=new T.MeshLambertMaterial({color:"#cfe4ea",transparent:true,opacity:0.26,depthWrite:false,side:T.DoubleSide});
  const SGM=new T.MeshLambertMaterial({map:signTex(),transparent:true,alphaTest:0.4,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const PVM=new T.MeshLambertMaterial({color:"#ffffff",map:paveTex(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const WOOD=new T.MeshLambertMaterial({color:"#ffffff",map:woodTex()});

  /* 본체 = b.mesh 재사용(클릭, 건물 카드, 부수기, 여행 계절이 그대로) */
  const body=geoOf([C,GZ]);const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=body;m.material=[CONC,GLM];
  m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.ibk=1;
  const grp=new T.Group();grp.name="ibk-center";G.scene.add(grp);
  const rail=new T.Mesh(geoOf([RL]),RLM);rail.name="ibk-rail";rail.renderOrder=2;
  const sign=new T.Mesh(geoOf([SG]),SGM);sign.name="ibk-sign";
  const pave=new T.Mesh(geoOf([PV]),PVM);pave.name="ibk-pave";pave.receiveShadow=true;
  grp.add(rail,sign,pave);

  /* 9. 나무 루버: InstancedMesh 1개. 칸마다 간격, 폭, 높이, 엇갈린 각도가 다르고 한 줄을 1~3토막으로 나눔 */
  const LV=[];sd=6464;
  const put=(u,v,y0,y1,w,t,ry)=>{if(y1-y0>0.3)LV.push([u,v,y0,y1,w,t,ry]);};
  const face=(len,at,ya,yb,tang,minS,maxS)=>{let s=0.35,col=0;const t0=Math.atan2(-tang[1],tang[0]);
    while(s<len-0.3){const y0=ya(s),y1=yb(s);if(y1-y0>1){const nseg=LOW?1+(rnd()<0.35?1:0):1+Math.floor(rnd()*3);const cuts=[y0];for(let i=1;i<nseg;i++)cuts.push(lerp(y0,y1,i/nseg+(rnd()-0.5)*0.2));cuts.push(y1);
        for(let i=0;i<nseg;i++){const sg=((col+i)%2?1:-1);const tw=sg*(0.22+rnd()*0.5);const w=0.3+rnd()*0.4;const pq=at(s);put(pq[0],pq[1],cuts[i]+(i?0.06:0),cuts[i+1],w,0.06,t0+tw);}}
      s+=lerp(minS,maxS,rnd())*(LOW?1.65:1);col++;}};
  const tU=eu,tV=ev;
  face(L,s=>[s,-0.42],s=>B(s)+0.65,()=>YT-0.05,tU,0.55,0.95);// 앞면(서쪽 햇빛, 각도 크게)
  face(D,s=>[-0.42,s],()=>LB+0.05,()=>YT-0.05,tV,0.6,0.95);// 왼쪽 옆
  face(L,s=>[s,D+0.42],s=>Math.max(LB+0.05,gL(s,D)+0.1),()=>YT-0.05,tU,0.6,0.95);// 뒤
  {const t0=Math.atan2(-tU[1],tU[0]);let s=uS0+0.35;// 계단, 테라스 아래 나무 살
    while(s<L-0.2){const yb=gL(s,-1.47)-0.15,yt=s<uS1?S(s)-0.45:YTR-0.35;const sw=0.16+rnd()*0.08;put(s,-1.47,yb,yt,sw,0.08,t0);s+=LOW?0.7:0.42;}}
  const LG=new T.BoxGeometry(1,1,1);LG.translate(0,0.5,0);
  const lou=new T.InstancedMesh(LG,WOOD,LV.length);lou.name="ibk-louvers";
  {const o=new T.Object3D(),col=new T.Color();LV.forEach((q,i)=>{const [u,v,y0,y1,w,t,ry]=q;const p=W2(u,v);o.position.set(p[0],y0,p[1]);o.rotation.set(0,ry,0);o.scale.set(w,y1-y0,t);o.updateMatrix();lou.setMatrixAt(i,o.matrix);
      const k=0.8+rnd()*0.32,gr=rnd()<0.3?0.12:0;col.setRGB(k*(1-gr*0.4),k*(0.93-gr*0.1+rnd()*0.04),k*(0.86+gr*0.1+rnd()*0.06));lou.setColorAt(i,col);});
    lou.instanceMatrix.needsUpdate=true;if(lou.instanceColor)lou.instanceColor.needsUpdate=true;}
  lou.castShadow=!LOW;lou.receiveShadow=true;if(lou.computeBoundingSphere)lou.computeBoundingSphere();else lou.frustumCulled=false;
  grp.add(lou);

  /* 높이 정보, 이름표 */
  b.top=YT;b.H=YT-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  b.ibk={Y0,YT,terrace:YTR};
  const CX=b.c[0],CZ=b.c[1],FAR1=LOW?350:700,FAR2=LOW?160:260;
  API.frame={O,EU:eu,EV:ev,L,D,Y0,YT};API.P=P;API.meshes={body:m,louvers:lou,rail,sign,pave,group:grp};
  API.stats={louvers:LV.length,low:LOW,Y0:+Y0.toFixed(2),L:+L.toFixed(1),D:+D.toFixed(1),tris:{body:body.attributes.position.count/3,rail:RL.p.length/9,sign:SG.p.length/9,pave:PV.p.length/9},draws:6};
  /* 매 0.3초: 거리 숨김, 밤 불빛, 반사 */
  setInterval(()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);const on=m.visible&&!b.collapsed;
    lou.visible=on&&d<FAR1;rail.visible=sign.visible=on&&d<FAR2;pave.visible=d<FAR2;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;GLM.emissiveIntensity=e*0.9;GLM.envMapIntensity=0.3+0.8*clamp(1-e/0.8,0,1);
    const re=window.Render&&Render.envMap;if(re&&GLM.envMap!==re){GLM.envMap=re;GLM.metalness=0.55;GLM.needsUpdate=true;}
    API.stats.draws=(m.visible?2:0)+(lou.visible?1:0)+(rail.visible?1:0)+(sign.visible?1:0)+(pave.visible?1:0);}catch(e){}},300);
  API.ready=true;console.log("[IBK]",JSON.stringify(API.stats));
}

/* ───────── 시작: buildings.js 가 이 건물을 건너뛰므로 순서 무관. 지면 높이는 Roads 준비 뒤가 정확 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=()=>{try{build();}catch(e){console.warn("[IBK]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
