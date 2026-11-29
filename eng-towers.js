/* 공대 301동(제1공학관), 302동(제2공학관) 랜드마크 (eng-towers.js) — 2026-11-29 다시 그림
   index.html 이 campus.json 외곽선으로 만든 두 건물의 메시(b.mesh)를 사진에 맞춘 절차 모델로 바꿔 쓴다.
   건물 객체(b)의 외곽선(b.p), 문, 이름, 충돌, 길찾기는 그대로 둔다(클릭, 건물 카드, 부수기도 b.mesh 그대로 동작).
   - 근거(project/memory/gwanak-buildings.md 2-2절): 사용자 사진 4장(참고만, 텍스처로 쓰지 않음)
     길에서 올려다본 302 사진(왼쪽 301 탑의 흰 트러스, 가운데 302 띠 동과 빨간 X 상자, 오른쪽 302 유리 큐브),
     항공 3장(탑 꼭대기 지그재그 흰 트러스 왕관, 301 북쪽 날개 초록 유리 볼트 지붕), 서울공대 70년사 PDF(301 1996년, 연면적 41,623㎡, 북쪽 /
     302 2001년, 26,807㎡, 남쪽에 선형 배치), OSM 외곽선, campus.json 지형.
   - 높이: 301 탑 15층(OSM). 302동은 OSM 20층이지만 연면적 26,807㎡ ÷ 바닥 약 3,900㎡ ≈ 7개 층(+ 경사 아래 지하)이고
     사진 셋 모두 301 탑보다 4~5개 층 낮다 → 301 탑 지면 기준 본체 10층, 큐브 11층(추정). b.fl, b.h 는 자료 그대로, b.top, b.H, 이름표만 모델 꼭대기로.
   - 재질 2개(두 동 공유): 외벽 아틀라스 MeshStandard(외벽 4종: 301 탑 유리, 302 회색 패널 띠 + 청색 유리 띠, 302 큐브 청색 반사 유리,
     301 날개 밝은 패널 + 띠창. 절차 캔버스, Render.envMap 반사, 유리가 검게 죽지 않게 프레넬 하늘빛을 더하는 셰이더, 밤 창 불빛)
     + 단색 아틀라스 Lambert(정점색: 옥상, 트러스, 빨간 X 상자, 캐노피, 볼트 갈비뼈, '302' 사인 캔버스).
   - 그리기 호출: 동마다 b.mesh 1개, 그룹 2개 → 두 동 합쳐 4. 700m(휴대폰 450m) 안은 모든 부품, 밖은 같은 실루엣 판(실외기, 안테나, 볼트 속 갈비뼈만 뺌).
     1700m 밖은 숨김. 그림자는 300m 안에서만.
   - ?eng=0 이면 아무것도 안 한다(buildings.js 도 이때는 두 동을 평소대로 짓는다).
   API: window.EngTowers = { ready, off, stats, topAt(x,z), xbox:{x,y,z} } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.EngTowers={ready:false,off:QS.get("eng")==="0",stats:{}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const FLOOR=3.8,BAYW=1.6,TBAYS=8,TILE=BAYW*TBAYS,ROWS=8,SKINS=4;
const NEAR=MOBILE?450:700,HIDE=1700;

/* ───────── 덩어리(campus.json 좌표: x 동쪽, z 남쪽) ─────────
   skin: 0 = 301 탑 유리, 1 = 302 패널 띠, 2 = 302 큐브 유리, 3 = 301 날개 패널 + 띠창. faces: {변 번호: [skin, 색조]} 면별 바꿈
   top: [기준, 층수] "own" = 자기 지면 최고점, "datum" = 301 탑 지면 최고점, "ref" = 다른 덩어리 꼭대기 + 층 */
const GREEN=[0.62,1.0,0.78];
const MASS={
 "301":[
  {id:"tower",p:[[107.3,1360.8],[147.45,1360.8],[146.4,1408.8],[106.4,1408.3]],skin:0,top:["own",15],rim:"truss",roof:"#cfd1cd"},
  {id:"link",p:[[120.8,1352.6],[146.6,1353.4],[146.6,1361.0],[121.0,1361.0]],skin:0,top:["ref","wingS",0],rim:"white",roof:"#c9cbc8"},
  {id:"wingS",p:[[108.1,1313.0],[142.5,1313.0],[141.0,1353.5],[107.1,1352.8]],skin:3,top:["own",5],rim:"white",roof:"#c4c7c6"},
  {id:"wingN",p:[[109.0,1273.7],[144.0,1273.2],[142.5,1313.0],[108.1,1313.0]],skin:3,top:["own",5],rim:"white",roof:"#c4c7c6",faces:{0:[0,GREEN]}}],
 "302":[
  {id:"body",p:[[106.6,1434.2],[146.8,1434.5],[146.3,1495.9],[106.1,1495.7]],skin:1,top:["datum",10],rim:"white",roof:"#dedfdb"},
  {id:"neck",p:[[119.0,1495.0],[136.7,1495.0],[136.8,1508.6],[119.0,1508.6]],skin:2,top:["datum",9],rim:"dark",roof:"#b8bbbb"},
  {id:"head",p:[[109.4,1507.8],[149.4,1508.2],[149.1,1536.6],[109.0,1536.1]],skin:2,top:["datum",11],rim:"dark",roof:"#bfc2c2",fins:10}]};
const PARA=1.2;

let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashI=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return (h^(h>>>16))>>>0;};
const pip=(x,z,p)=>{let ins=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);};
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const C=new T.Color();const col=h=>{C.set(h);return [C.r,C.g,C.b];};

/* ───────── 높이 계산(지형만 있으면 언제든: night-gimmicks 의 창문도 이걸 쓴다) ───────── */
let TOPS=null;
function computeTops(hAt){if(TOPS)return TOPS;TOPS={};
  const gi=m=>{const pts=m.p.slice();for(let i=0;i<m.p.length;i++)pts.push(lerp2(m.p[i],m.p[(i+1)%m.p.length],0.5));pts.push(cen(m.p));
    let lo=1e9,hi=-1e9;for(const q of pts){const h=hAt(q[0],q[1]);lo=Math.min(lo,h);hi=Math.max(hi,h);}m.gLo=lo;m.gHi=hi;};
  for(const d in MASS)for(const m of MASS[d])gi(m);
  const datum=MASS["301"][0].gHi;
  for(const d in MASS){for(const m of MASS[d]){const t=m.top;if(t[0]==="own")m.wallTop=m.gHi+t[1]*FLOOR;else if(t[0]==="datum")m.wallTop=datum+t[1]*FLOOR;}
    for(const m of MASS[d])if(m.top[0]==="ref"){const r=MASS[d].find(o=>o.id===m.top[1]);m.wallTop=r.wallTop+m.top[2]*FLOOR;}
    for(const m of MASS[d]){m.rimH=m.rim==="truss"?4.6:m.rim==="dark"?0.6:PARA;m.topY=m.wallTop+m.rimH;}
    TOPS[d]=Math.max(...MASS[d].map(m=>m.topY));}
  return TOPS;}
// (x,z) 가 덩어리 안이나 벽 1.2m 이내면 그 덩어리 벽 꼭대기(여러 개면 가장 높은 것), 아니면 null
API.topAt=(x,z)=>{const G=window.__g;if(!G||!G.hAt)return null;computeTops(G.hAt);let best=null;
  for(const d in MASS)for(const m of MASS[d]){let near=pip(x,z,m.p);if(!near){for(let i=0;i<m.p.length;i++)if(segD(x,z,m.p[i],m.p[(i+1)%m.p.length])<1.2){near=true;break;}}
    if(near&&(best==null||m.wallTop>best))best=m.wallTop;}return best;};

/* ───────── 절차 텍스처 ─────────
   외벽 아틀라스(flipY=false, 위가 v=0): 가로 4등분 = 외벽 4종, 각 8칸(1.6m) × 세로 8줄(줄마다 한 층, 불빛 무늬가 다름)
   roughness/metalness 맵(G, B): 유리는 매끈한 금속성(하늘 반사), 패널은 거침 */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function facadeTextures(){
  const S=MOBILE?512:1024,RW=S/SKINS,RH=S/ROWS,BW=RW/TBAYS;
  const [mc,mg]=cv(S),[rc,rg]=cv(256),[ec,eg]=cv(256);const k=256/S;
  eg.fillStyle="#000";eg.fillRect(0,0,256,256);sd=30101;
  const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const RM=(G_,B_,x,y,w,h)=>R(rg,`rgb(0,${G_},${B_})`,x*k,y*k,Math.max(1,w*k),Math.max(1,h*k));
  const GLASS=[0,18,215],SPAN=[0,70,170],MULL=[0,95,190],PANEL=[0,175,25];
  const glass=(x,y,w,h,hu,sa,L,refl)=>{const gr=mg.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,`hsl(${hu},${sa}%,${L+8}%)`);gr.addColorStop(1,`hsl(${hu},${sa}%,${L}%)`);
    mg.fillStyle=gr;mg.fillRect(x,y,w,h);RM(GLASS[1],GLASS[2],x,y,w,h);
    if(rnd()<refl){mg.fillStyle=`rgba(205,222,235,${0.10+rnd()*0.14})`;const t=rnd()*0.4;mg.fillRect(x,y+h*t,w,h*(0.25+rnd()*0.4));}};
  const lamp=(x,y,w,h,p)=>{if(rnd()>=p)return;eg.fillStyle=rnd()<0.72?`hsl(${40+rnd()*10},${70+rnd()*20}%,${55+rnd()*25}%)`:`hsl(205,40%,${70+rnd()*15}%)`;
    eg.fillRect(x*k+0.5,y*k+0.5,Math.max(1,w*k-1),Math.max(1,h*k-1));if(rnd()<0.3){eg.fillStyle="rgba(0,0,0,.55)";eg.fillRect(x*k,y*k,w*k,h*k*(0.25+rnd()*0.4));}};
  const mull=(X,y,h,c1,c2,w)=>{for(let i=0;i<=TBAYS;i++){const x=X+Math.min(RW-w,Math.max(0,i*BW-w/2));R(mg,c1,x,y,w,h);R(mg,c2,x+1,y,1,h);RM(MULL[1],MULL[2],x,y,w,h);}};
  const noise=(x,y,w,h,a)=>{for(let n=0;n<w*h/40;n++){const v=rnd()<0.5?0:255;mg.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;mg.fillRect(x+rnd()*w,y+rnd()*h,2,2);}};
  for(let r=0;r<ROWS;r++){const y=r*RH;
    // 0) 301 탑: 짙은 청록 회색 유리 + 층마다 불투명 스팬드럴 유리 + 밝은 알루미늄 멀리언(항공 사진의 고운 격자)
    {const X=0,sl=Math.round(RH*0.2);R(mg,"#2c3b43",X,y+RH-sl,RW,sl);RM(SPAN[1],SPAN[2],X,y+RH-sl,RW,sl);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,RH-sl,192+rnd()*12,16+rnd()*10,34+rnd()*8,0.4);lamp(x,y,BW,RH-sl,0.58);}
      R(mg,"#aeb7bb",X,y+RH-sl-2,RW,2);RM(MULL[1],MULL[2],X,y+RH-sl-2,RW,2);R(mg,"#56636a",X,y,RW,1);mull(X,y,RH,"#7f8b91","#b9c2c6",3);}
    // 1) 302 띠 동: 위 55% 청색 반사 유리 띠, 아래 45% 회색 패널 띠(길 사진: 층마다 번갈아)
    {const X=RW,gh=Math.round(RH*0.55);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,gh,208+rnd()*10,34+rnd()*14,34+rnd()*8,0.45);lamp(x,y,BW,gh,0.55);}
      mull(X,y,gh,"#3d4a55","#6d7d8a",2);R(mg,"#4b555c",X,y+gh,RW,2);
      R(mg,"#8d9295",X,y+gh+2,RW,RH-gh-2);RM(PANEL[1],PANEL[2],X,y+gh+2,RW,RH-gh-2);noise(X,y+gh+2,RW,RH-gh-2,0.05);
      for(let i=0;i<=TBAYS;i+=2)R(mg,"#767b7e",X+Math.min(RW-2,i*BW),y+gh+2,2,RH-gh-2);
      R(mg,"#a6abae",X,y+gh+2,RW,2);R(mg,"#5f6467",X,y+RH-2,RW,2);}
    // 2) 302 큐브: 짙은 청색 반사 유리, 층마다 밝은 스팬드럴 선(길 사진 오른쪽 탑)
    {const X=RW*2,sl=Math.round(RH*0.13);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,RH-sl,212+rnd()*8,40+rnd()*14,32+rnd()*9,0.5);lamp(x,y,BW,RH-sl,0.5);}
      R(mg,"#6f8396",X,y+RH-sl,RW,sl);RM(SPAN[1],SPAN[2],X,y+RH-sl,RW,sl);R(mg,"#a4b4c2",X,y+RH-sl,RW,1);
      mull(X,y,RH,"#2c3640","#58687a",2);}
    // 3) 301 날개: 밝은 회색 패널 + 짙은 띠창(항공 사진 앞쪽 긴 동)
    {const X=RW*3,bh=Math.round(RH*0.46);R(mg,"#c3c6c5",X,y,RW,bh);RM(PANEL[1],PANEL[2],X,y,RW,bh);noise(X,y,RW,bh,0.05);
      for(let i=0;i<=TBAYS;i+=2)R(mg,"#a9adad",X+Math.min(RW-2,i*BW),y,2,bh);R(mg,"#dadcdb",X,y,RW,2);R(mg,"#6f7579",X,y+bh,RW,3);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y+bh+3,BW,RH-bh-3,200,14+rnd()*8,30+rnd()*7,0.35);lamp(x,y+bh+3,BW,RH-bh-3,0.52);}
      mull(X,y+bh,RH-bh,"#80878c","#a4abaf",3);}}
  const mk=(c,srgb)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
  return {map:mk(mc,true),rm:mk(rc,false),em:mk(ec,true)};}
// 외벽 아틀라스 uv: skin 열(좌우 뒤집기), 줄 row 의 [위 v, 아래 v]
const facU=(s,mir)=>{const u0=s/SKINS+0.002,u1=(s+1)/SKINS-0.002;return mir?[u1,u0]:[u0,u1];};
const facV=(row,f)=>{const vt=row/ROWS+0.002;return [vt,vt+f*(1/ROWS-0.004)];};

// 단색 아틀라스(Lambert, 정점색과 곱함, 512²): 왼쪽 위 = 고운 콘크리트 결, 오른쪽 위 = 골강판, 가운데 = '302' 사인, 아래 = 회색 패널 줄눈
const REG={plain:[0.01,0.01,0.46,0.46],rib:[0.5,0,1,0.5],sign:[0,0.5,1,0.75],joint:[0,0.76,1,0.99]};
function solidTexture(){const [c,g]=cv(512);sd=777;g.fillStyle="#f2f2ef";g.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<32;i++){g.fillStyle=i%2?"#eef0ec":"#c9cec9";g.fillRect(256+i*8,0,8,256);}
  // '302' 사인(길 사진: 띠 동 왼쪽 끝 회색 패널 위 흰 302 + 빨간 글자). 바탕은 패널 회색
  g.fillStyle="#8d9295";g.fillRect(0,256,512,128);g.fillStyle="#f4f4f2";g.font="bold 92px Arial,sans-serif";g.textBaseline="middle";g.fillText("302",14,322);
  g.fillStyle="#d8262e";g.font="bold 66px 'Noto Sans KR','Malgun Gothic',sans-serif";g.fillText("제2공학관",192,324);
  g.fillStyle="#8d9295";g.fillRect(0,384,512,128);for(let i=0;i<=8;i++){g.fillStyle="#73787b";g.fillRect(i*64,384,3,128);}g.fillStyle="#a6abae";g.fillRect(0,384,512,3);
  const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

/* ───────── 지오메트리 누적기 ───────── */
function Acc(){return {pos:[],nor:[],uv:[],col:[]};}
function vtx(A,p,n,u,c){A.pos.push(p[0],p[1],p[2]);A.nor.push(n[0],n[1],n[2]);A.uv.push(u[0],u[1]);A.col.push(c[0],c[1],c[2]);}
// 사각형 P0..P3(바깥에서 보아 왼아래, 오른아래, 오른위, 왼위), 법선 n
function quad4(A,P,n,U,K){const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
  const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];// 감김이 법선과 반대면 뒤집는다
  if(cx*n[0]+cy*n[1]+cz*n[2]<0){P=[P[0],P[3],P[2],P[1]];U=[U[0],U[3],U[2],U[1]];K=[K[0],K[3],K[2],K[1]];}
  vtx(A,P[0],n,U[0],K[0]);vtx(A,P[1],n,U[1],K[1]);vtx(A,P[2],n,U[2],K[2]);vtx(A,P[0],n,U[0],K[0]);vtx(A,P[2],n,U[2],K[2]);vtx(A,P[3],n,U[3],K[3]);}
const regUV=(r,mir)=>{const [u0,v0,u1,v1]=r;return mir?[[u1,v1],[u0,v1],[u0,v0],[u1,v0]]:[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];};
// 8 꼭짓점 상자(아래 0..3, 위 4..7). 면 법선은 상자 중심 바깥으로 맞춘다
function box8(A,c,k,reg,skipBottom){const ctr=[0,0,0];for(const p of c){ctr[0]+=p[0]/8;ctr[1]+=p[1]/8;ctr[2]+=p[2]/8;}
  const F=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];const uv=regUV(reg||REG.plain);const K=[k,k,k,k];
  F.forEach((f,fi)=>{if(skipBottom&&fi===0)return;let P=f.map(i=>c[i]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const fc=[0,0,0];for(const p of P){fc[0]+=p[0]/4;fc[1]+=p[1]/4;fc[2]+=p[2]/4;}
    if(n[0]*(fc[0]-ctr[0])+n[1]*(fc[1]-ctr[1])+n[2]*(fc[2]-ctr[2])<0){P=[P[0],P[3],P[2],P[1]];n=n.map(v=>-v);}const L=Math.hypot(...n)||1;n=n.map(v=>v/L);
    const KK=fi===1?K:fi===0?K.map(x=>x.map(v=>v*0.6)):[k.map(v=>v*0.86),k.map(v=>v*0.86),k,k];quad4(A,P,n,uv,KK);});}
// 회전 상자: 바닥 중심 (x,y0,z), 크기 sx(가로) sy(높이) sz(깊이), ry(라디안, y축)
function boxR(A,x,y0,z,sx,sy,sz,ry,k,reg){const cs=Math.cos(ry||0),sn=Math.sin(ry||0);const c=[];
  for(const yy of [y0,y0+sy])for(const [lx,lz] of [[-sx/2,-sz/2],[sx/2,-sz/2],[sx/2,sz/2],[-sx/2,sz/2]])c.push([x+lx*cs+lz*sn,yy,z-lx*sn+lz*cs]);box8(A,c,k,reg,true);}
// 두 점 사이 네모 단면 부재(트러스, 철골 X, 갈비뼈)
function beam(A,p,q,w,k){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]];const L=Math.hypot(...d)||1;const dn=d.map(v=>v/L);
  const ref=Math.abs(dn[1])>0.9?[1,0,0]:[0,1,0];let u=[dn[1]*ref[2]-dn[2]*ref[1],dn[2]*ref[0]-dn[0]*ref[2],dn[0]*ref[1]-dn[1]*ref[0]];const uL=Math.hypot(...u)||1;u=u.map(v=>v/uL*w/2);
  let v=[dn[1]*u[2]-dn[2]*u[1],dn[2]*u[0]-dn[0]*u[2],dn[0]*u[1]-dn[1]*u[0]];const vL=Math.hypot(...v)||1;v=v.map(x=>x/vL*w/2);
  const cr=(o,a,b)=>[o[0]+a*u[0]+b*v[0],o[1]+a*u[1]+b*v[1],o[2]+a*u[2]+b*v[2]];
  box8(A,[cr(p,-1,-1),cr(p,1,-1),cr(p,1,1),cr(p,-1,1),cr(q,-1,-1),cr(q,1,-1),cr(q,1,1),cr(q,-1,1)],k,REG.plain,false);}
// 원통(냉각탑 등): 옆면 seg 개 + 윗면
function cyl(A,x,y0,z,r,h,seg,k){const uv=regUV(REG.plain);for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,am=(a0+a1)/2;
    const p0=[x+Math.sin(a0)*r,y0,z+Math.cos(a0)*r],p1=[x+Math.sin(a1)*r,y0,z+Math.cos(a1)*r];const n=[Math.sin(am),0,Math.cos(am)];
    quad4(A,[p0,p1,[p1[0],y0+h,p1[2]],[p0[0],y0+h,p0[2]]],n,uv,[k.map(v=>v*0.85),k.map(v=>v*0.85),k,k]);
    vtx(A,[x,y0+h,z],[0,1,0],[0.25,0.25],k);vtx(A,[p0[0],y0+h,p0[2]],[0,1,0],[0.25,0.25],k);vtx(A,[p1[0],y0+h,p1[2]],[0,1,0],[0.25,0.25],k);}}
// 수평 다각형(위를 봄)
function capUp(A,poly,y,k){const V=poly.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.isClockWise(V))V.reverse();
  const f=T.ShapeUtils.triangulateShape(V,[]);
  for(const t of f){const a=V[t[0]],b=V[t[1]],c=V[t[2]];const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);const tri=cr>0?[a,b,c]:[a,c,b];
    for(const v of tri)vtx(A,[v.x,y,v.y],[0,1,0],[0.2,0.2],k);}}
function toGeo(list){let n=0;for(const [A] of list)n+=A.pos.length/3;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),cl=new Float32Array(n*3);
  const g=new T.BufferGeometry();let o=0;for(const [A,mi] of list){const k=A.pos.length/3;if(!k)continue;pos.set(A.pos,o*3);nor.set(A.nor,o*3);uv.set(A.uv,o*2);cl.set(A.col,o*3);g.addGroup(o,k,mi);o+=k;}
  g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setAttribute("color",new T.BufferAttribute(cl,3));
  g.computeBoundingBox();g.computeBoundingSphere();return g;}
// 외벽 아틀라스 덧판(X 상자 뒤, 계단 코어, 출입문): a → b 가 바깥에서 본 왼쪽 → 오른쪽
function facPanel(F,a,b,y0,y1,n,off,skin,tint,rowSeed){const K=tint||[1,1,1];const fl=Math.max(1,Math.round((y1-y0)/FLOOR));
  for(let r=0;r<fl;r++){const ya=y0+(y1-y0)*r/fl,yb=y0+(y1-y0)*(r+1)/fl;const [u0,u1]=facU(skin,false);const [vt,vb]=facV((rowSeed+r*3)%ROWS,(yb-ya)/FLOOR);
    const o=off;quad4(F,[[a[0]+n[0]*o,ya,a[1]+n[2]*o],[b[0]+n[0]*o,ya,b[1]+n[2]*o],[b[0]+n[0]*o,yb,b[1]+n[2]*o],[a[0]+n[0]*o,yb,a[1]+n[2]*o]],n,[[u0,vb],[u1,vb],[u1,vt],[u0,vt]],[K,K,K,K]);}}

/* ───────── 건물 짓기 ─────────
   SF: 단색(가까이, 멀리 공통 실루엣), S: 단색(가까이 전용 잔 소품), F: 외벽 아틀라스(공통) */
function buildDong(d,hAt){const F=Acc(),S=Acc(),SF=Acc();
  let mi=0;const info={};
  for(const m of MASS[d]){mi++;const p=m.p,c0=cen(p);
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
      let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);
      let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}// 바깥에서 볼 때 왼쪽 → 오른쪽
      const fo=m.faces&&m.faces[i];const skin=fo?fo[0]:m.skin,tint=fo?fo[1]:null;
      // 1) 외벽: 칸(8칸 × 1층)마다 사각형 하나, 줄 무늬(불빛)는 칸마다 무작위 줄, 좌우 뒤집기
      const nc=Math.max(1,Math.round(L/TILE));const fb=0.95+((hashI(mi,i,7)%8)/100);
      for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=Math.min(ga,gb)-1.5;
        for(let r=0;;r++){const y1=m.wallTop-r*FLOOR;if(y1<=yBot)break;const y0=Math.max(yBot,y1-FLOOR);const h=hashI(mi*31+i,j,r);
          const [UL,UR]=facU(skin,(h>>4)&1);const [vt,vb]=facV(h%ROWS,(y1-y0)/FLOOR);
          const ao=(y,g)=>{const t=clamp((y-g)/4.5,0,1);const v=fb*(0.72+0.28*t);return tint?tint.map(c=>c*v):[v,v,v];};
          quad4(F,[[pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y1,pb[1]],[pa[0],y1,pa[1]]],n,[[UL,vb],[UR,vb],[UR,vt],[UL,vt]],[ao(y0,ga),ao(y0,gb),ao(y1,gb),ao(y1,ga)]);}
        // 화강석 걸레받이(지면 + 0.7m, 벽보다 6cm 바깥)
        const o=0.06,pk=col("#6e6c67");quad4(SF,[[pa[0]+n[0]*o,yBot,pa[1]+n[2]*o],[pb[0]+n[0]*o,yBot,pb[1]+n[2]*o],[pb[0]+n[0]*o,gb+0.7,pb[1]+n[2]*o],[pa[0]+n[0]*o,ga+0.7,pa[1]+n[2]*o]],n,regUV(REG.plain),[pk,pk,pk,pk]);}
      // 2) 세로 멀리언 핀(입체): 301 탑은 3.2m 마다 가는 밝은 핀, 302 큐브는 약 10m 마다 굵은 짙은 기둥(길 사진 오른쪽 탑의 세로 분절)
      if(m.id==="tower"||m.fins){const step=m.fins||3.2,nf=Math.max(1,Math.round(L/step)),wd=m.fins?0.7:0.22,dp=m.fins?0.55:0.3,fk=col(m.fins?"#27313a":"#8c979c");
        const ry=Math.atan2(n[0],n[2]);
        for(let j=0;j<=nf;j++){const q=lerp2(A0,B0,j/nf),g=hAt(q[0],q[1]);const ww=(j===0||j===nf)?wd*1.4:wd;
          boxR(SF,q[0]+n[0]*dp/2,g-1,q[1]+n[2]*dp/2,ww,m.wallTop-g+1+(m.rim==="dark"?0.6:0),dp,ry,fk);}}
      // 3) 테두리: 흰 파라펫 / 302 큐브는 얇은 짙은 갓 / 301 탑은 트러스 왕관(아래 따로)
      if(m.rim!=="truss"){const rk=col(m.rim==="dark"?"#5c6870":"#eeeeea"),rk2=rk.map(v=>v*0.82),hh=m.rim==="dark"?0.6:PARA,y0=m.wallTop,y1=m.wallTop+hh,o=0.05;
        const Po=[[A0[0]+n[0]*o,y0,A0[1]+n[2]*o],[B0[0]+n[0]*o,y0,B0[1]+n[2]*o],[B0[0]+n[0]*o,y1,B0[1]+n[2]*o],[A0[0]+n[0]*o,y1,A0[1]+n[2]*o]];
        quad4(SF,Po,n,regUV(REG.plain),[rk,rk,rk,rk]);const ti=0.35,Pi=[[B0[0]-n[0]*ti,y0,B0[1]-n[2]*ti],[A0[0]-n[0]*ti,y0,A0[1]-n[2]*ti],[A0[0]-n[0]*ti,y1,A0[1]-n[2]*ti],[B0[0]-n[0]*ti,y1,B0[1]-n[2]*ti]];
        quad4(SF,Pi,n.map(v=>-v),regUV(REG.plain),[rk2,rk2,rk2,rk2]);quad4(SF,[Po[3],Po[2],[Pi[0][0],y1,Pi[0][2]],[Pi[1][0],y1,Pi[1][2]]],[0,1,0],regUV(REG.plain),[rk,rk,rk,rk]);}}
    capUp(SF,p,m.wallTop+0.1,col(m.roof));info[m.id]=m;}
  /* ───── 옥상 설비, 표식(사진 기준) ───── */
  const WH=col("#eeeeea"),TW=col("#f4f4f1"),GR=col("#a9adae"),MAST=col("#c9ccce"),G1=col("#3f9a66");
  const ryOf=m=>Math.atan2(m.p[1][0]-m.p[0][0],m.p[1][1]-m.p[0][1])-Math.PI/2;
  const entry=(xw,zc,g,n)=>{// 서쪽 면 1층 출입구: 유리문 덧판 + 캔틸레버 캐노피(흰 판 + 유리 밑면) + 가는 기둥 + 디딤 4단
    facPanel(F,[xw,zc+5],[xw,zc-5],g-0.3,g+3.8,n,0.12,2,null,3);
    boxR(SF,xw-3.2,g+3.9,zc,6.4,0.35,12,0,WH);boxR(SF,xw-3.2,g+3.75,zc,6.2,0.15,11.8,0,col("#8fb6c4"));
    for(const s of [-1,1])boxR(SF,xw-6,g-0.3,zc+s*5.2,0.25,4.2,0.25,0,GR);
    for(let k=0;k<4;k++)boxR(SF,xw-7-k*0.9,g-0.6-k*0.18,zc,0.9,0.38,10,0,col("#9c9a94"));};
  if(d==="301"){const t=info.tower,ty=t.wallTop,tc=cen(t.p),ry=ryOf(t);
    // (가) 탑 꼭대기 흰 트러스 왕관(항공 사진의 지그재그): 아래 현, 위 현, 3.2m 마다 V 사재, 모서리 기둥. 벽보다 0.3m 바깥
    const yb=ty+0.25,yt=ty+4.6,o=0.3;
    for(let i=0;i<t.p.length;i++){const a=t.p[i],b=t.p[(i+1)%t.p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);
      if(n[0]*(mid[0]-tc[0])+n[2]*(mid[1]-tc[1])<0)n=n.map(v=>-v);const A0=[a[0]+n[0]*o,a[1]+n[2]*o],B0=[b[0]+n[0]*o,b[1]+n[2]*o];
      beam(SF,[A0[0],yb,A0[1]],[B0[0],yb,B0[1]],0.45,TW);beam(SF,[A0[0],yt,A0[1]],[B0[0],yt,B0[1]],0.45,TW);beam(SF,[A0[0],ty-0.2,A0[1]],[A0[0],yt+0.2,A0[1]],0.55,TW);
      const nz=Math.max(2,Math.round(L/3.2));for(let j=0;j<nz;j++){const q0=lerp2(A0,B0,j/nz),q1=lerp2(A0,B0,(j+1)/nz);const up=j%2===0;
        beam(SF,[q0[0],up?yb:yt,q0[1]],[q1[0],up?yt:yb,q1[1]],0.3,TW);
        if(j%2===1)beam(S,[q1[0]-n[0]*1.4,yt,q1[1]-n[2]*1.4],[q1[0],yt,q1[1]],0.2,TW);}// 안쪽 버팀(가까이만)
      const Po=[[a[0]+n[0]*0.05,ty,a[1]+n[2]*0.05],[b[0]+n[0]*0.05,ty,b[1]+n[2]*0.05],[b[0]+n[0]*0.05,ty+0.6,b[1]+n[2]*0.05],[a[0]+n[0]*0.05,ty+0.6,a[1]+n[2]*0.05]];quad4(SF,Po,n,regUV(REG.plain),[WH,WH,WH,WH]);}
    // 탑 옥상: 초록 골강판 설비 지붕, 계단실 2, 안테나 2, 실외기
    boxR(SF,tc[0],ty,tc[1],7,1.9,26,ry,G1,REG.rib);boxR(SF,tc[0]+11,ty,tc[1]-14,5,3.2,6,ry,WH);boxR(SF,tc[0]-12,ty,tc[1]+15,4,2.6,4,ry,WH);
    for(const [ox,oz,h] of [[-13,-16,9],[13,15,7]])boxR(S,tc[0]+ox,ty,tc[1]+oz,0.28,h,0.28,0,MAST);
    for(let k=0;k<5;k++)boxR(S,tc[0]-6+k*3,ty,tc[1]+6,1.5,1.1,1.1,ry,GR);
    // (나) 날개 옥상 초록 유리 볼트(반원통, 항공 사진 앞쪽 긴 동): 1m 턱 위 반지름 4.2m, 4m 마다 흰 갈비뼈. 양 끝은 초록 유리 반원 면
    for(const id of ["wingS","wingN"]){const w=info[id],wy=w.wallTop+0.1,xs=w.p.map(q=>q[0]),zs=w.p.map(q=>q[1]);
      const cx=(Math.max(...xs)+Math.min(...xs))/2-2,z0=Math.min(...zs)+3,z1=Math.max(...zs)-(id==="wingS"?0.5:0),r=4.2,yb0=wy+1.0,seg=10;
      boxR(SF,cx,wy,(z0+z1)/2,2*r+0.8,1.0,z1-z0,0,col("#b9bdbd"));
      const nz=Math.max(1,Math.round((z1-z0)/4));
      for(let s=0;s<seg;s++){const a0=s/seg*Math.PI,a1=(s+1)/seg*Math.PI,am=(a0+a1)/2;const nn=[Math.cos(am),Math.sin(am),0];
        for(let j=0;j<nz;j++){const za=z0+(z1-z0)*j/nz,zb=z0+(z1-z0)*(j+1)/nz;const u0=(s/seg)*0.246+0.002,u1=((s+1)/seg)*0.246+0.002;const [vt,vb]=facV((s+j*3)%ROWS,1);
          const P=(a,z)=>[cx+Math.cos(a)*r,yb0+Math.sin(a)*r,z];quad4(F,[P(a0,za),P(a0,zb),P(a1,zb),P(a1,za)],nn,[[u0,vb],[u0,vt],[u1,vt],[u1,vb]],[GREEN,GREEN,GREEN,GREEN]);}}
      for(const [zz,sg] of [[z0,-1],[z1,1]]){const nn=[0,0,sg];for(let s=0;s<seg;s++){const a0=s/seg*Math.PI,a1=(s+1)/seg*Math.PI;
          const tri=[[cx,yb0,zz],[cx+Math.cos(a0)*r,yb0+Math.sin(a0)*r,zz],[cx+Math.cos(a1)*r,yb0+Math.sin(a1)*r,zz]];const ord=sg>0?[0,1,2]:[0,2,1];
          for(const q of ord)vtx(F,tri[q],nn,[0.06+(tri[q][0]-cx+r)/(2*r)*0.13,0.02+(1-(tri[q][1]-yb0)/r)*0.1],GREEN);}}
      for(let j=0;j<=nz;j++){const zz=z0+(z1-z0)*j/nz;const tgt=(j===0||j===nz||j%3===0)?SF:S;for(let s=0;s<6;s++){const a0=s/6*Math.PI,a1=(s+1)/6*Math.PI;const rr=r+0.08;
          beam(tgt,[cx+Math.cos(a0)*rr,yb0+Math.sin(a0)*rr,zz],[cx+Math.cos(a1)*rr,yb0+Math.sin(a1)*rr,zz],0.22,TW);}}
      beam(SF,[cx,yb0+r+0.1,z0],[cx,yb0+r+0.1,z1],0.3,TW);
      // 실외기, 흰 냉각탑(항공 사진: 볼트 옆)
      const ex=Math.max(...xs)-6;for(let k=0;k<6;k++)boxR(S,ex+(k%2)*2.2,wy,z0+4+k*5.5,1.4,1.0,1.0,0,GR);
      if(id==="wingN"){for(let k=0;k<2;k++)cyl(SF,ex-1,wy,z0+6+k*7,2.0,2.4,10,WH);}else boxR(SF,ex,wy,z1-8,6,3.0,7,0,col("#d5d6d2"));}
    // (다) 탑 서쪽 1층 출입구
    {const ez=lerp2(t.p[3],t.p[0],0.5);entry(Math.min(t.p[3][0],t.p[0][0]),ez[1],hAt(ez[0]-2,ez[1]),[-1,0,0]);}}
  if(d==="302"){const b=info.body,bt=b.wallTop,by=bt+0.1,bc=cen(b.p),ry=ryOf(b);
    // 본체 옥상: 동쪽 긴 초록 지붕, 흰 냉각탑 3, 설비실, 실외기 무리(항공 사진)
    boxR(SF,bc[0]+14,by,bc[1]-2,5,1.6,50,ry,G1,REG.rib);
    for(let k=0;k<3;k++)cyl(SF,bc[0]+6.5,by,bc[1]+10+k*6,2.2,2.6,10,WH);
    boxR(SF,bc[0]+4,by,bc[1]-17,9,3.4,7,ry,col("#d5d6d2"));
    for(let r=0;r<4;r++)for(let k=0;k<7;k++)boxR(S,bc[0]-14+r*3.2,by,bc[1]-22+k*6.2,1.5,1.0,1.1,ry,r%2?GR:WH);
    // 큐브 옥상: 짙은 설비실, 안테나 3
    const h=info.head,hy=h.wallTop+0.1,hc=cen(h.p);boxR(SF,hc[0]+3,hy,hc[1]-1,18,4.0,13,ryOf(h),col("#4a555c"));boxR(SF,hc[0]+3,hy+4.0,hc[1]-1,17,0.3,12,ryOf(h),col("#8d969b"));
    for(const [ox,oz,hh] of [[-14,-9,8],[-14,9,6],[16,10,10]])boxR(S,hc[0]+ox,hy,hc[1]+oz,0.28,hh,0.28,0,MAST);
    // 빨간 철골 X 상자(길 사진): 본체 서쪽 면, 북쪽 끝에서 35%, 맨 위층 중간부터 2개 층, 폭 8m, 2.4m 내밂. 앞면, 옆면 모두 X + 테두리
    const a=b.p[0],c=b.p[3];const P=lerp2(a,c,0.35);const n=[-1,0,0];const xw=Math.min(a[0],c[0])-0.05,dep=2.4,xo=xw-dep;
    const yT=bt-0.55*FLOOR,yB=yT-2*FLOOR,hw=4.0,zc=P[1],RED=col("#d23a3f"),RED2=col("#b52d33"),wd=0.5;
    beam(SF,[xo,yT,zc-hw],[xo,yT,zc+hw],wd,RED);beam(SF,[xo,yB,zc-hw],[xo,yB,zc+hw],wd,RED);
    for(const zz of [zc-hw,zc+hw]){beam(SF,[xo,yB,zz],[xo,yT,zz],wd,RED);beam(SF,[xo,yT,zz],[xw,yT,zz],wd,RED);beam(SF,[xo,yB,zz],[xw,yB,zz],wd,RED);beam(SF,[xw-0.2,yB,zz],[xw-0.2,yT,zz],wd*0.8,RED2);
      beam(SF,[xo,yB,zz],[xw,yT,zz],wd*0.8,RED2);beam(SF,[xo,yT,zz],[xw,yB,zz],wd*0.8,RED2);}
    beam(SF,[xo,yB,zc-hw],[xo,yT,zc+hw],wd*0.9,RED2);beam(SF,[xo,yT,zc-hw],[xo,yB,zc+hw],wd*0.9,RED2);
    boxR(SF,(xo+xw)/2,yB-0.35,zc,dep+0.4,0.35,2*hw+0.4,0,col("#7b8084"));// 바닥판
    boxR(SF,(xo+xw)/2,yT+0.25,zc,dep+0.4,0.2,2*hw+0.4,0,RED2);// 지붕 테
    facPanel(F,[xw-0.08,zc+hw],[xw-0.08,zc-hw],yB,yT,n,0,2,null,5);// 상자 안 짙은 유리
    // 상자 아래 세로 유리 계단 코어(길 사진: X 밑으로 내려가는 유리 띠), 0.35m 내밂 + 옆 테두리
    {const gz=hAt(xw-3,zc),cw=3.2;facPanel(F,[xw-0.35,zc+cw],[xw-0.35,zc-cw],gz-1,yB-0.35,n,0,2,[0.92,0.96,1.05],2);
      for(const s of [-1,1])boxR(SF,xw-0.2,gz-1,zc+s*(cw+0.15),0.4,yB-gz+0.6,0.3,0,col("#55616a"));}
    API.xbox={x:xo,y:(yT+yB)/2,z:zc};
    // '302' 사인(캔버스): 본체 서쪽 면 북쪽 끝, 위에서 둘째 층 패널 띠. 바깥(서쪽)에서 보면 북쪽이 왼쪽
    {const yS=bt-2*FLOOR+0.12,hS=1.55,zL=a[1]+1.2,zR=zL+hS*4,x=xw-0.1,K=[1,1,1],s=REG.sign;
      quad4(SF,[[x,yS,zL],[x,yS,zR],[x,yS+hS,zR],[x,yS+hS,zL]],n,[[s[0],s[3]],[s[2],s[3]],[s[2],s[1]],[s[0],s[1]]],[K,K,K,K]);}
    // 북쪽 면 서쪽 위 모서리 주황 간판(이전 항공 사진)
    boxR(SF,b.p[0][0]+5,bt-2.4,b.p[0][1]-0.35,6,1.3,0.4,0,col("#e2803f"));
    // 본체 서쪽 1층 출입구, 큐브 서쪽 캐노피
    {const ez=lerp2(a,c,0.62);entry(xw,ez[1],hAt(ez[0]-2,ez[1]),n);}
    {const hc2=lerp2(h.p[3],h.p[0],0.5),g=hAt(hc2[0]-3,hc2[1]);boxR(SF,hc2[0]-2.6,g+3.6,hc2[1],5.2,0.3,9,0,col("#3d474e"));
      facPanel(F,[Math.min(h.p[3][0],h.p[0][0]),hc2[1]+4],[Math.min(h.p[3][0],h.p[0][0]),hc2[1]-4],g-0.3,g+3.5,n,0.12,2,null,6);}}
  // 멀리용: 공통 실루엣 판(SF) + 외벽(F). 가까이용: 거기에 잔 소품(S)
  const near=Acc();for(const k of ["pos","nor","uv","col"])near[k]=SF[k].concat(S[k]);
  return {near:toGeo([[near,0],[F,1]]),far:toGeo([[SF,0],[F,1]]),masses:info,top:TOPS[d]};}

/* ───────── 실행 ───────── */
function run(G){const t0=performance.now();computeTops(G.hAt);
  const ft=facadeTextures();
  const env=()=>(window.Render&&Render.envMap)||(window.BUILDINGS&&BUILDINGS._env)||null;
  const FAC=new T.MeshStandardMaterial({color:"#ffffff",map:ft.map,roughnessMap:ft.rm,metalnessMap:ft.rm,roughness:1,metalness:1,emissive:0xffffff,emissiveMap:ft.em,emissiveIntensity:0,vertexColors:true,envMap:env(),envMapIntensity:1.2});
  // 유리가 검게 죽지 않게: 매끈한 칸(roughness 낮음)에 비스듬할수록 하늘빛을 더한다(프레넬 근사). 환경맵이 아직 없을 때도 하늘이 비친다
  const U={uSky:{value:new T.Color(0.62,0.74,0.86)},uDay:{value:1}};
  FAC.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec3 uSky;uniform float uDay;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{float gm=1.0-smoothstep(0.15,0.4,roughnessFactor);vec3 vd=normalize(vViewPosition);float fr=pow(1.0-clamp(abs(dot(normal,vd)),0.0,1.0),2.5);\n totalEmissiveRadiance+=uSky*gm*uDay*(0.08+0.6*fr)*(0.3+diffuseColor.rgb);}");};
  FAC.customProgramCacheKey=()=>"engtowers-sky";
  const SOL=new T.MeshLambertMaterial({color:"#ffffff",map:solidTexture(),vertexColors:true});
  FAC.userData.engTowers=SOL.userData.engTowers=1;
  window.NightLights&&NightLights.patch(FAC,{kind:"lab",cells:[2*TBAYS,ROWS],base:0.55});// 밤 창: 발광 아틀라스 = 가로 2×8칸, 세로 8줄(night-lights.js)
  const LIST=[];
  for(const d of ["301","302"]){const b=(G.BYDONG&&G.BYDONG.get(d))||G.B.find(o=>o.dong===d);if(!b||!b.mesh){console.warn("[eng-towers] 건물 없음",d);continue;}
    const R=buildDong(d,G.hAt);const m=b.mesh;const old=m.geometry;
    m.geometry=R.far;m.material=[SOL,FAC];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=false;m.receiveShadow=true;m.userData.engTowers=d;if(old&&old!==R.far)old.dispose();
    b.top=R.top;b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;b.engTowers=R;
    const c=b.c;LIST.push({b,m,R,cur:"far",r:Math.max(...b.p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1])))});}
  const tris=g=>{let n=0;for(const gr of g.groups)n+=gr.count/3;return n;};
  API.stats={ms:Math.round(performance.now()-t0),dongs:LIST.map(o=>o.b.dong),trisNear:LIST.reduce((a,o)=>a+tris(o.R.near),0),trisFar:LIST.reduce((a,o)=>a+tris(o.R.far),0),
    groupsNear:LIST.reduce((a,o)=>a+o.R.near.groups.length,0),groupsFar:LIST.reduce((a,o)=>a+o.R.far.groups.length,0),tops:Object.assign({},TOPS),
    masses:Object.fromEntries(Object.entries(MASS).map(([d,ms])=>[d,ms.map(m=>m.id+":"+Math.round(m.wallTop-m.gHi)+"~"+Math.round(m.wallTop-m.gLo)+"m")]))};
  const cam=G.camera,SKYB=new T.Color(0.55,0.72,0.9);
  function tick(){try{const cp=cam.position;let draws=0;
      for(const o of LIST){const dd=Math.hypot(o.b.c[0]-cp.x,o.b.c[1]-cp.z)-o.r;const want=dd<NEAR?"near":"far";
        if(o.cur!==want){o.cur=want;o.m.geometry=want==="near"?o.R.near:o.R.far;}
        o.m.castShadow=dd<300;
        const hide=dd>HIDE;if(!o.b.ch&&!o.b.collapsed)o.m.visible=!hide;if(o.m.visible)draws+=o.m.geometry.groups.length;}
      API.stats.draws=draws;API.stats.lod=LIST.map(o=>o.b.dong+":"+o.cur+(o.m.visible?"":"(숨김)")).join(" ");
      // 밤 불빛: index.html 창문 밝기(0~0.8)를 따라, 연구실이라 조금 더 밝게. 낮엔 반사와 하늘빛을 키운다
      const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;const dayK=clamp(1-e/0.8,0,1);
      FAC.emissiveIntensity=clamp(e*1.35,0,1.1);FAC.envMapIntensity=0.5+1.1*dayK;U.uDay.value=0.15+0.85*dayK;
      const fc=G.scene&&G.scene.fog&&G.scene.fog.color;if(fc)U.uSky.value.copy(fc).lerp(SKYB,0.4);
      const ev=env();if(ev&&FAC.envMap!==ev){FAC.envMap=ev;FAC.needsUpdate=true;}
    }catch(err){console.warn("[eng-towers] tick",err);}}
  addEventListener("gwanak:env",()=>tick());setInterval(tick,400);tick();
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.B&&G.hAt&&G.scene&&G.camera&&G.MATS){try{run(G);}catch(e){console.warn("[eng-towers]",e);API.error=String(e);API.ready=true;}}else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
