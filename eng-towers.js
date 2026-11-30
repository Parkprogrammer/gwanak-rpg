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
   - 301 다시(2026-11-29 사용자 정면 사진): 짙은 남청 유리 탑(양 끝 모서리 깎은 계단탑 4m 더 높게, 가운데 꼭대기 흰 트러스 왕관, 가로 줄눈),
     낮은 포디움(아래 앞으로 기운 옅은 청록 유리 아트리움 + 위 짙은 회색 금속 패널 띠, '301 ENGINEERING' 캔버스 글씨), 가운데 포디움 위로 솟은 아치 유리 볼트 입구와 유리문.
     뒤쪽 B, C 동은 비탈 위로 한 단씩(회색 패널 + 유리 띠). 예전 흰 줄무늬 날개와 지붕 작은 볼트는 없앰.
     앞 광장(PY, 1:12.5), 북쪽 짧은 계단 5단, 서쪽 경사로, 긴 OSM 계단 대신 참이 섞인 계단길과 잔디 비탈(따로 메시 1개, 그리기 1), 걷는 높이 Roads.lift 감싸기.
     땅: 301, 302 자리 고도 격자를 윗공대 길 높이 + 3m 쪽으로 낮춤(탑 바닥 약 23m, 302 약 13m, 동쪽, 남쪽은 서서히), 광장 자리 꼭짓점 7개를 PY 로(flat301, tests/e301heights.js), 광장은 RoadSmoothSkip 상자, 둘레 계단, 경사로, 벽 밑동은 Roads.groundHeight(도로 고르기 뒤 땅)에 붙임.
   API: window.EngTowers = { ready, off, stats, topAt(x,z), xbox:{x,y,z}, site, surf301(x,z), flat, cleared } */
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
 "301":[// 탑(첫 덩어리 = 302 기준 높이 datum, 외곽선 그대로) + 포디움 A(앞, 아트리움), B, C(비탈 위로 한 단씩). 높이는 computeTops 의 301 전용 규칙
  {id:"tower",p:[[107.3,1360.8],[147.45,1360.8],[146.4,1408.8],[106.4,1408.3]],skin:0,top:["own",0],rim:"none",roof:"#cfd1cd"},
  {id:"podA",p:[[109.0,1273.7],[144.0,1273.2],[143.2,1300.0],[108.4,1300.0]],skin:3,top:["own",0],rim:"none",roof:"#5d6266"},
  {id:"podB",p:[[108.4,1300.0],[143.2,1300.0],[142.2,1327.0],[107.7,1327.0]],skin:3,top:["own",0],rim:"none",roof:"#5d6266"},
  {id:"podC",p:[[107.7,1327.0],[142.2,1327.0],[141.0,1353.5],[146.6,1353.4],[146.6,1361.0],[121.0,1361.0],[120.8,1352.6],[107.1,1352.8]],skin:3,top:["own",0],rim:"none",roof:"#5d6266"}],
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
  for(const d in MASS){if(d==="301"){tops301();TOPS[d]=Math.max(...MASS[d].map(m=>m.topY));continue;}
    for(const m of MASS[d]){const t=m.top;if(t[0]==="own")m.wallTop=m.gHi+t[1]*FLOOR;else if(t[0]==="datum")m.wallTop=datum+t[1]*FLOOR;}
    for(const m of MASS[d])if(m.top[0]==="ref"){const r=MASS[d].find(o=>o.id===m.top[1]);m.wallTop=r.wallTop+m.top[2]*FLOOR;}
    for(const m of MASS[d]){m.rimH=m.rim==="truss"?4.6:m.rim==="dark"?0.6:PARA;m.topY=m.wallTop+m.rimH;}
    TOPS[d]=Math.max(...MASS[d].map(m=>m.topY));}
  return TOPS;}
/* 301 높이(2026-11-29 사진 정면 기준으로 다시): 탑 = 탑 자리 지면 최고점 + 18층(3.3m), 양 끝 모서리탑은 4m 더,
   포디움 A = 앞 광장 높이 + 17m(아래 경사 유리 아트리움 9m + 회색 패널 띠 8m), B, C 는 비탈 위로 한 단씩(지면 최고점 + 4.2m 이상) */
const TFL=3.3,TFLN=18,POD_H=17,ATR_LO=4.2,ATR_HI=9.0,ATR_D=6.0;
const PY=x=>151.0+0.08*(x-126);
let GH=null;// 도로 고르기 뒤 땅 높이(Roads.groundHeight). 벽 밑동, 입구, 광장 둘레를 새 땅에 맞춘다
const lowG=(hAt,x,z,n)=>{const g=hAt(x,z);if(!GH)return g;return Math.min(g,GH(x+n[0]*1.5,z+n[2]*1.5),GH(x,z));};// 앞 광장 바닥(동서로 1:12.5 완만한 기울기, 서쪽 길 쪽이 낮음)
function tops301(){const M=MASS["301"],t=M[0],A=M[1],B=M[2],Cc=M[3];
  t.wallTop=t.gHi+TFLN*TFL;t.topY=t.wallTop+4.0;
  A.wallTop=PY(126)+POD_H;A.topY=A.wallTop+3.4+0.6;// 아치 볼트 꼭대기
  B.wallTop=Math.max(A.wallTop+3.8,B.gHi+4.2);B.topY=B.wallTop+0.9;
  Cc.wallTop=Math.max(B.wallTop+3.8,Cc.gHi+4.2);Cc.topY=Cc.wallTop+0.9;}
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
    // 0) 301 탑(정면 사진): 짙은 남청색 반사 유리 커튼월(16회차: 채도 46~58%는 하늘 반사와 겹쳐 코발트색이라 24~34%로), 층마다 가로 두 칸(고운 정사각 격자), 얇은 남색 스팬드럴, 밝은 남회색 멀리언
    {const X=0,sl=Math.round(RH*0.12);R(mg,"#1d2738",X,y+RH-sl,RW,sl);RM(SPAN[1],SPAN[2],X,y+RH-sl,RW,sl);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,RH-sl,214+rnd()*8,24+rnd()*10,23+rnd()*7,0.3);RM(105,35,x,y,BW,RH-sl);lamp(x,y,BW,RH-sl,0.58);}
      R(mg,"#5d6c86",X,y+Math.round((RH-sl)/2),RW,1);R(mg,"#7d8ca6",X,y+RH-sl-1,RW,1);RM(MULL[1],MULL[2],X,y+RH-sl-1,RW,1);R(mg,"#2a3446",X,y,RW,1);mull(X,y,RH,"#3f4c63","#7584a0",2);}
    // 1) 302 띠 동: 위 55% 청색 반사 유리 띠, 아래 45% 회색 패널 띠(길 사진: 층마다 번갈아)
    {const X=RW,gh=Math.round(RH*0.55);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,gh,208+rnd()*10,34+rnd()*14,34+rnd()*8,0.45);lamp(x,y,BW,gh,0.55);}
      mull(X,y,gh,"#3d4a55","#6d7d8a",2);R(mg,"#4b555c",X,y+gh,RW,2);
      R(mg,"#8d9295",X,y+gh+2,RW,RH-gh-2);RM(PANEL[1],PANEL[2],X,y+gh+2,RW,RH-gh-2);noise(X,y+gh+2,RW,RH-gh-2,0.05);
      for(let i=0;i<=TBAYS;i+=2)R(mg,"#767b7e",X+Math.min(RW-2,i*BW),y+gh+2,2,RH-gh-2);
      R(mg,"#a6abae",X,y+gh+2,RW,2);R(mg,"#5f6467",X,y+RH-2,RW,2);}
    // 2) 302 큐브: 짙은 청색 반사 유리, 층마다 밝은 스팬드럴 선(길 사진 오른쪽 탑)
    {const X=RW*2,sl=Math.round(RH*0.13);
      for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,RH-sl,210+rnd()*8,26+rnd()*10,30+rnd()*8,0.5);lamp(x,y,BW,RH-sl,0.5);}
      R(mg,"#6f8396",X,y+RH-sl,RW,sl);RM(SPAN[1],SPAN[2],X,y+RH-sl,RW,sl);R(mg,"#a4b4c2",X,y+RH-sl,RW,1);
      mull(X,y,RH,"#2c3640","#58687a",2);}
    // 3) 301 포디움: 줄 0~3 = 짙은 회색 금속 패널(창 없음, 1.6m 칸, 층마다 가로 이음 둘), 줄 4~7 = 옅은 청록 유리 격자(아트리움, 아치 볼트)
    {const X=RW*3;
      if(r<4){R(mg,"#646a70",X,y,RW,RH);RM(170,35,X,y,RW,RH);
        for(let i=0;i<TBAYS;i++)for(let k=0;k<3;k++){const v=rnd()*10-5;mg.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)/100})`;mg.fillRect(X+i*BW,y+k*RH/3,BW,RH/3);}
        noise(X,y,RW,RH,0.035);
        for(let k=0;k<3;k++){R(mg,"#2c3034",X,y+Math.round(k*RH/3),RW,1);R(mg,"#5b6166",X,y+Math.round(k*RH/3)+1,RW,1);}
        for(let i=0;i<=TBAYS;i++){const x=X+Math.min(RW-2,i*BW);R(mg,"#2e3236",x,y,1,RH);R(mg,"#565c61",x+1,y,1,RH);}}
      else{for(let i=0;i<TBAYS;i++){const x=X+i*BW;glass(x,y,BW,RH,180+rnd()*10,22+rnd()*10,58+rnd()*9,0.35);RM(45,120,x,y,BW,RH);
          if(rnd()<0.8){eg.fillStyle=`hsl(${44+rnd()*8},${55+rnd()*20}%,${62+rnd()*15}%)`;eg.fillRect(x*k+0.5,y*k+0.5,Math.max(1,BW*k-1),Math.max(1,RH*k-1));}}
        R(mg,"#6b8083",X,y+Math.round(RH/2)-1,RW,2);R(mg,"#58696c",X,y,RW,2);RM(MULL[1],MULL[2],X,y,RW,2);
        mull(X,y,RH,"#5c7174","#90a6a8",3);for(let i=0;i<TBAYS;i++)R(mg,"#7a9092",X+i*BW+Math.round(BW/2),y,1,RH);}}}
  const mk=(c,srgb)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
  return {map:mk(mc,true),rm:mk(rc,false),em:mk(ec,true)};}
// 외벽 아틀라스 uv: skin 열(좌우 뒤집기), 줄 row 의 [위 v, 아래 v]
const facU=(s,mir)=>{const u0=s/SKINS+0.002,u1=(s+1)/SKINS-0.002;return mir?[u1,u0]:[u0,u1];};
const facV=(row,f)=>{const vt=row/ROWS+0.002;return [vt,vt+f*(1/ROWS-0.004)];};

// 단색 아틀라스(Lambert, 정점색과 곱함, 512²): 왼쪽 위 = 고운 콘크리트 결, 오른쪽 위 = 골강판, 가운데 = '302' 사인, 아래 = 회색 패널 줄눈
const REG={plain:[0.01,0.01,0.46,0.46],rib:[0.5,0,1,0.5],sign:[0,0.5,1,0.75],sign301:[0,0.76,1,0.99]};
function solidTexture(){const [c,g]=cv(512);sd=777;g.fillStyle="#f2f2ef";g.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<32;i++){g.fillStyle=i%2?"#eef0ec":"#c9cec9";g.fillRect(256+i*8,0,8,256);}
  // '302' 사인(길 사진: 띠 동 왼쪽 끝 회색 패널 위 흰 302 + 빨간 글자). 바탕은 패널 회색
  g.fillStyle="#8d9295";g.fillRect(0,256,512,128);g.fillStyle="#f4f4f2";g.font="bold 92px Arial,sans-serif";g.textBaseline="middle";g.fillText("302",14,322);
  g.fillStyle="#d8262e";g.font="bold 66px 'Noto Sans KR','Malgun Gothic',sans-serif";g.fillText("제2공학관",192,324);
  // '301 ENGINEERING'(정면 사진: 포디움 패널 띠 오른쪽 위, 흰 숫자 + 빨간 글자). 바탕은 패널 짙은 회색
  g.fillStyle="#5c6268";g.fillRect(0,384,512,128);g.fillStyle="#2e3236";for(let i=0;i<=8;i++)g.fillRect(i*64,384,1,128);g.fillRect(0,426,512,1);g.fillRect(0,469,512,1);
  g.textBaseline="middle";g.font="bold 50px Arial,sans-serif";g.fillStyle="#f4f4f2";g.fillText("301",22,449);
  g.font="bold 44px Arial,sans-serif";g.fillStyle="#e0262c";g.fillText("ENGINEERING",128,450);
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

/* ───────── 301 전용(2026-11-29 정면 사진으로 다시): 남청 유리 탑 + 낮은 포디움 + 아치 유리 볼트 입구 ───────── */
// 외벽 아틀라스 한 칸: P(바깥에서 왼아래, 오른아래, 오른위, 왼위), u 는 열 안의 비율, vf 는 줄 높이 비율(1 이하), K 는 색 하나 또는 4개
function facQ(F,P,n,skin,row,u0f,u1f,vf,K){const s0=skin/SKINS+0.002,w=1/SKINS-0.004,ua=s0+w*u0f,ub=s0+w*u1f;const [vt,vb]=facV(row%ROWS,clamp(vf,0.05,1));
  const KK=Array.isArray(K&&K[0])?K:[K||[1,1,1],K||[1,1,1],K||[1,1,1],K||[1,1,1]];quad4(F,P,n,[[ua,vb],[ub,vb],[ub,vt],[ua,vt]],KK);}
// 다각형 외벽: kind "glass"(skin 그대로 한 층 한 칸) / "ribbon"(아래 55% 회색 패널 + 위 45% 유리 띠, 옆 사진의 긴 낮은 동)
// o.skip(A0,B0,n): 1 = 벽만 빼고 파라펫은 둠, 2 = 다 뺌. o.bot(A0,B0,n): 벽 아래 끝(안쪽에 묻히는 면 줄이기)
function wallsG(F,SF,p,top,hAt,o){const c0=cen(p),fh=o.fh||FLOOR;
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
    let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);
    let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}
    const sk=o.skip?o.skip(A0,B0,n):0;if(sk===2)continue;const bo=o.bot?o.bot(A0,B0,n):null;
    if(!sk){const nc=Math.max(1,Math.round(L/3.2));
      for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=bo!=null?bo:Math.min(lowG(hAt,pa[0],pa[1],n),lowG(hAt,pb[0],pb[1],n))-1.5;
        const uo=(j%4)*0.25;
        const ao=(y,g)=>{const t=clamp((y-g)/4.5,0,1);const v=0.74+0.26*t;return o.tint?o.tint.map(c=>c*v):[v,v,v];};
        const Q=(y0,y1,skin,row,vf)=>facQ(F,[[pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y1,pb[1]],[pa[0],y1,pa[1]]],n,skin,row,uo,uo+0.25,vf,[ao(y0,ga),ao(y0,gb),ao(y1,gb),ao(y1,ga)]);
        for(let r=0;;r++){const y1=top-r*fh;if(y1<=yBot+0.01)break;const y0=Math.max(yBot,y1-fh);const h=hashI(o.mi*31+i,j,r);
          if(o.kind==="ribbon"){const ym=y1-fh*0.45;if(ym>y0){Q(y0,ym,3,h%4,(ym-y0)/fh);Q(ym,y1,3,4+(h>>3)%4,0.45);}else Q(y0,y1,3,4+(h>>3)%4,(y1-y0)/fh);}
          else Q(y0,y1,o.skin,h%ROWS,(y1-y0)/fh);}
        if(bo==null){const of=0.06,pk=col("#6e6c67");quad4(SF,[[pa[0]+n[0]*of,yBot,pa[1]+n[2]*of],[pb[0]+n[0]*of,yBot,pb[1]+n[2]*of],[pb[0]+n[0]*of,gb+0.6,pb[1]+n[2]*of],[pa[0]+n[0]*of,ga+0.6,pa[1]+n[2]*of]],n,regUV(REG.plain),[pk,pk,pk,pk]);}}
      // 가로 줄눈(탑: 몇 층마다 짙은 띠)
      for(const y of o.joints||[]){const of=0.05,k=o.jc;quad4(SF,[[A0[0]+n[0]*of,y,A0[1]+n[2]*of],[B0[0]+n[0]*of,y,B0[1]+n[2]*of],[B0[0]+n[0]*of,y+0.32,B0[1]+n[2]*of],[A0[0]+n[0]*of,y+0.32,A0[1]+n[2]*of]],n,regUV(REG.plain),[k,k,k,k]);}}
    if(o.rim){const rk=o.rim.c,rk2=rk.map(v=>v*0.8),y0=top,y1=top+o.rim.h,of=0.05,ti=0.35;
      const Po=[[A0[0]+n[0]*of,y0,A0[1]+n[2]*of],[B0[0]+n[0]*of,y0,B0[1]+n[2]*of],[B0[0]+n[0]*of,y1,B0[1]+n[2]*of],[A0[0]+n[0]*of,y1,A0[1]+n[2]*of]];
      const Pi=[[B0[0]-n[0]*ti,y0,B0[1]-n[2]*ti],[A0[0]-n[0]*ti,y0,A0[1]-n[2]*ti],[A0[0]-n[0]*ti,y1,A0[1]-n[2]*ti],[B0[0]-n[0]*ti,y1,B0[1]-n[2]*ti]];
      quad4(SF,Po,n,regUV(REG.plain),[rk,rk,rk,rk]);quad4(SF,Pi,n.map(v=>-v),regUV(REG.plain),[rk2,rk2,rk2,rk2]);quad4(SF,[Po[3],Po[2],[Pi[0][0],y1,Pi[0][2]],[Pi[1][0],y1,Pi[1][2]]],[0,1,0],regUV(REG.plain),[rk,rk,rk,rk]);}}}
const FZ=x=>1273.7+(x-109)*(-0.5/35);// 포디움 정면(아트리움 아래 유리) 선
const BZ=x=>FZ(x)+ATR_D;// 회색 패널 띠 면
const ARCH={xa:122.6,xb:129.4,xc:126,r:3.4};
function build301(F,S,SF,hAt,info,entry){const t=info.tower,A=info.podA,B=info.podB,Cc=info.podC;
  const Tm=t.wallTop,Tb=Tm+4.0,DK=col("#26303f"),WH=col("#f2f3f0"),CAP=col("#686d72"),AF=col("#47585c"),GR=col("#a9adae"),MAST=col("#c9ccce"),U=regUV(REG.plain);
  /* ── 탑: 가운데 몸통 + 양 끝 모서리 깎은 계단탑(1m 앞으로, 4m 더 높게) ── */
  const x0=106.9,x1=146.9,z0=1360.8,z1=1408.6,bw=6.5;
  const bar=(xa,xb,westOuter)=>{const co=1.8,ci=0.9,cw=westOuter?co:ci,ce=westOuter?ci:co;
    return [[xa+cw,z0],[xb-ce,z0],[xb,z0+ce],[xb,z1-ce],[xb-ce,z1],[xa+cw,z1],[xa,z1-cw],[xa,z0+cw]];};
  const WB=bar(x0,x0+bw,true),EB=bar(x1-bw,x1,false),MID=[[x0+bw,z0+1],[x1-bw,z0+1],[x1-bw,z1-1],[x0+bw,z1-1]];
  const joints=[];for(let k=5;k<TFLN;k+=5)joints.push(t.gHi+k*TFL-0.16);
  wallsG(F,SF,WB,Tb,hAt,{fh:TFL,mi:11,skin:0,joints,jc:DK,rim:{h:0.45,c:col("#34404f")}});
  wallsG(F,SF,EB,Tb,hAt,{fh:TFL,mi:12,skin:0,joints,jc:DK,rim:{h:0.45,c:col("#34404f")}});
  wallsG(F,SF,MID,Tm,hAt,{fh:TFL,mi:13,skin:0,joints,jc:DK,skip:(a,b,n)=>Math.abs(n[0])>0.5?2:0});
  capUp(SF,WB,Tb+0.05,col("#8e9398"));capUp(SF,EB,Tb+0.05,col("#8e9398"));capUp(SF,MID,Tm+3.4,col("#b4b8b9"));
  // 가운데 꼭대기 흰 철골 트러스 왕관(앞, 뒤): 뒤에 짙은 가림판, 0.35m 앞에 위아래 현 + 지그재그 + 세로재
  for(const [zf,sg] of [[z0+1,-1],[z1-1,1]]){const n=[0,0,sg],xa=x0+bw,xb=x1-bw,yb=Tm+0.25,yt=Tm+3.3,zt=zf+sg*0.35;
    quad4(SF,[[xa,Tm,zf],[xb,Tm,zf],[xb,Tm+3.4,zf],[xa,Tm+3.4,zf]],n,U,[DK,DK,DK,DK]);
    beam(SF,[xa,yb,zt],[xb,yb,zt],0.42,WH);beam(SF,[xa,yt,zt],[xb,yt,zt],0.42,WH);
    const nz=Math.round((xb-xa)/2.7);for(let j=0;j<=nz;j++){const xq=xa+(xb-xa)*j/nz;beam(SF,[xq,yb,zt],[xq,yt,zt],0.26,WH);
      if(j<nz){const xr=xa+(xb-xa)*(j+1)/nz;beam(SF,j%2?[xq,yb,zt]:[xq,yt,zt],j%2?[xr,yt,zt]:[xr,yb,zt],0.26,WH);beam(S,[xq,yt,zt],[xq,yt,zf-sg*1.2],0.18,WH);}}}
  boxR(SF,127,Tm+3.4,1384,10,2.4,16,0,col("#c4c6c3"));boxR(SF,119,Tm+3.4,1372,4,3.0,4,0,col("#d6d7d3"));
  for(const [x,z,h] of [[109.6,1364,8],[109.6,1404,6],[144.2,1366,5]])boxR(S,x,Tb,z,0.28,h,0.28,0,MAST);
  for(let k=0;k<5;k++)boxR(S,121+k*3,Tm+3.4,1398,1.5,1.1,1.1,0,GR);
  entry(x0,1384,(GH||hAt)(x0-2,1384),[-1,0,0]);// 탑 서쪽 출입구(계단길 위쪽)
  /* ── 포디움 A(정면), B, C(비탈 위로 한 단씩): 옆면은 회색 패널 + 유리 띠, 지붕 짙은 회색 ── */
  const yA=A.wallTop,AB=[[108.86,BZ(108.86)],[143.82,BZ(143.82)],[143.2,1300.0],[108.4,1300.0]];
  wallsG(F,SF,AB,yA,hAt,{mi:21,kind:"ribbon",skip:(a,b,n)=>n[2]<-0.5?1:n[2]>0.5?2:0,rim:{h:0.9,c:CAP}});
  wallsG(F,SF,B.p,B.wallTop,hAt,{mi:22,kind:"ribbon",skip:(a,b,n)=>n[2]>0.5?2:0,bot:(a,b,n)=>n[2]<-0.5?yA-0.5:null,rim:{h:0.9,c:CAP}});
  wallsG(F,SF,Cc.p,Cc.wallTop,hAt,{mi:23,kind:"ribbon",skip:(a,b,n)=>(n[2]>0.5&&a[1]>1359)?2:0,bot:(a,b,n)=>(n[2]<-0.5&&a[1]<1330)?B.wallTop-0.5:null,rim:{h:0.9,c:CAP}});
  capUp(SF,AB,yA+0.05,col(A.roof));capUp(SF,B.p,B.wallTop+0.05,col(B.roof));capUp(SF,Cc.p,Cc.wallTop+0.05,col(Cc.roof));
  // 회색 패널 띠(창 없음): 정면 띠 면, 아트리움 위 ~ 지붕. 아치 볼트 뒤는 뺌
  const nF=(()=>{const dx=35,dz=-0.5,L=Math.hypot(dx,dz);return [dz/L,0,-dx/L];})();// 북쪽
  const segs=[[108.86,ARCH.xa],[ARCH.xb,143.82]];
  for(const [sa,sb] of segs){const nb=Math.max(1,Math.round((sb-sa)/3.2));
    for(let j=0;j<nb;j++){const xa=sa+(sb-sa)*j/nb,xb=sa+(sb-sa)*(j+1)/nb,uo=(j%4)*0.25;// 바깥(북)에서 보면 동쪽(x 큰 쪽)이 왼쪽
      const P=(x,y)=>[x,y,BZ(x)];const ya=PY(xa)+ATR_HI,yb=PY(xb)+ATR_HI,ym=yA-4.0;
      facQ(F,[P(xb,ym),P(xa,ym),P(xa,yA),P(xb,yA)],nF,3,hashI(j,7,1)%4,uo,uo+0.25,1);
      facQ(F,[P(xb,yb),P(xa,ya),P(xa,ym),P(xb,ym)],nF,3,hashI(j,9,1)%4,uo,uo+0.25,(ym-ya)/FLOOR);
      // 아트리움: 앞 세로 유리(바닥 ~ 4.2m) + 앞으로 기울어진 유리 지붕(4.2m ~ 9m, 6m 깊이)
      const G=(x,y,z)=>[x,y,z];const ga=PY(xa)-1.0,gb2=PY(xb)-1.0;
      facQ(F,[G(xb,gb2,FZ(xb)),G(xa,ga,FZ(xa)),G(xa,PY(xa)+ATR_LO,FZ(xa)),G(xb,PY(xb)+ATR_LO,FZ(xb))],nF,3,4+hashI(j,3,2)%4,uo,uo+0.25,1);
      const sl=[0,ATR_D/(Math.hypot(ATR_D,ATR_HI-ATR_LO)),-(ATR_HI-ATR_LO)/Math.hypot(ATR_D,ATR_HI-ATR_LO)];
      for(let h=0;h<2;h++){const f0=h/2,f1=(h+1)/2;const yy=(x,f)=>PY(x)+ATR_LO+(ATR_HI-ATR_LO)*f,zz=(x,f)=>FZ(x)+ATR_D*f;
        facQ(F,[G(xb,yy(xb,f0),zz(xb,f0)),G(xa,yy(xa,f0),zz(xa,f0)),G(xa,yy(xa,f1),zz(xa,f1)),G(xb,yy(xb,f1),zz(xb,f1))],sl,3,4+hashI(j,h,5)%4,uo,uo+0.25,0.95,[0.95,1.02,1.02]);}
      // 서까래(가까이), 처마 보
      beam(S,[xa,PY(xa)+ATR_LO+0.05,FZ(xa)-0.05],[xa,PY(xa)+ATR_HI+0.05,BZ(xa)-0.05],0.14,AF);beam(S,[xa,PY(xa)-0.3,FZ(xa)-0.06],[xa,PY(xa)+ATR_LO,FZ(xa)-0.06],0.14,AF);}
    beam(SF,[sa,PY(sa)+ATR_LO,FZ(sa)-0.08],[sb,PY(sb)+ATR_LO,FZ(sb)-0.08],0.3,AF);beam(SF,[sa,PY(sa)+ATR_HI,BZ(sa)-0.1],[sb,PY(sb)+ATR_HI,BZ(sb)-0.1],0.3,CAP);}
  // 아트리움 양 끝 유리 옆판
  for(const [x,sg] of [[108.86,-1],[143.82,1]]){const n=[sg,0,0];facQ(F,[[x,PY(x)-1,FZ(x)],[x,PY(x)-1,BZ(x)],[x,PY(x)+ATR_HI,BZ(x)],[x,PY(x)+ATR_LO,FZ(x)]],n,3,5,0,0.5,1);}
  /* ── 가운데 아치 유리 볼트 입구: 세로 유리 격자, 반원 꼭대기가 포디움 위로 솟음, 10m 깊이 반원통 지붕 ── */
  {const {xa,xb,xc,r}=ARCH,zF=FZ(xc)-0.6,zBk=BZ(xc)+4,yS=yA,yG=PY(xc)-1.0,TN=[0.74,0.9,0.95],n=[0,0,-1],rows=Math.ceil((yS-yG)/4.2);
    for(let k=0;k<4;k++){const xl=xb-(xb-xa)*k/4,xr=xb-(xb-xa)*(k+1)/4;// 바깥에서 왼쪽 = 동쪽
      for(let q=0;q<rows;q++){const y0=yG+(yS-yG)*q/rows,y1=yG+(yS-yG)*(q+1)/rows;facQ(F,[[xl,y0,zF],[xr,y0,zF],[xr,y1,zF],[xl,y1,zF]],n,3,4+(k+q)%4,k*0.125,k*0.125+0.125,1,TN);}}
    for(const [x,sg] of [[xa,-1],[xb,1]])for(let q=0;q<rows;q++){const y0=yG+(yS-yG)*q/rows,y1=yG+(yS-yG)*(q+1)/rows;facQ(F,[[x,y0,zF],[x,y0,BZ(x)],[x,y1,BZ(x)],[x,y1,zF]],[sg,0,0],3,4+q%4,0,0.375,1,TN);}
    const seg=12,s0=3/SKINS+0.002,w=1/SKINS-0.004,[vt5]=facV(5,1),rh=1/ROWS-0.004;const fuv=(x,y)=>[s0+w*0.5*(x-xa)/(2*r),vt5+rh*(1-(y-yS)/r)];
    const Pa=(a,z)=>[xc+Math.cos(a)*r,yS+Math.sin(a)*r,z];
    for(let s2=0;s2<seg;s2++){const a0=s2/seg*Math.PI,a1=(s2+1)/seg*Math.PI;
      for(const [zz,sg] of [[zF,-1],[zBk,1]]){const c=[xc,yS,zz],p0=Pa(a0,zz),p1=Pa(a1,zz);const tri=sg<0?[c,p1,p0]:[c,p0,p1];for(const v of tri)vtx(F,v,[0,0,sg],fuv(v[0],v[1]),TN);}
      const nz=3;for(let j=0;j<nz;j++){const za=zF+(zBk-zF)*j/nz,zb=zF+(zBk-zF)*(j+1)/nz,am=(a0+a1)/2;
        facQ(F,[Pa(a0,za),Pa(a1,za),Pa(a1,zb),Pa(a0,zb)],[Math.cos(am),Math.sin(am),0],3,4+(s2+j)%4,(s2/seg)*0.5,((s2+1)/seg)*0.5,1,TN);}
      const rr=r+0.06;for(const zz of [zF-0.05,(zF+zBk)/2,zBk+0.05])beam(SF,[xc+Math.cos(a0)*rr,yS+Math.sin(a0)*rr,zz],[xc+Math.cos(a1)*rr,yS+Math.sin(a1)*rr,zz],0.24,AF);
      if(s2%2===0)beam(S,[xc,yS,zF-0.05],[xc+Math.cos(a0)*r,yS+Math.sin(a0)*r,zF-0.05],0.1,AF);}
    for(const x of [xa,xb])beam(SF,[x,yG,zF-0.05],[x,yS,zF-0.05],0.28,AF);beam(SF,[xa,yS,zF-0.06],[xb,yS,zF-0.06],0.22,AF);
    for(let k=1;k<6;k++){const x=xa+(xb-xa)*k/6;beam(S,[x,PY(xc)+3.3,zF-0.05],[x,yS,zF-0.05],0.08,AF);}
    // 유리문(짙은 유리 + 문틀) + 얇은 캐노피
    facQ(F,[[128.6,PY(xc)-0.1,zF-0.07],[123.4,PY(xc)-0.1,zF-0.07],[123.4,PY(xc)+3.0,zF-0.07],[128.6,PY(xc)+3.0,zF-0.07]],n,0,2,0,0.4,0.9,[0.7,0.72,0.78]);
    for(const x of [123.4,124.7,126,127.3,128.6])beam(S,[x,PY(xc),zF-0.1],[x,PY(xc)+3.0,zF-0.1],0.09,AF);
    boxR(SF,xc,PY(xc)+3.15,zF-0.95,7.6,0.22,1.9,0,col("#d9dbd8"));}
  // '301 ENGINEERING'(캔버스): 패널 띠 서쪽(정면에서 오른쪽) 위
  {const s=REG.sign301,xl=120.4,xr=111.4,y0=yA-3.35,y1=yA-1.1,K=[1,1,1];
    quad4(SF,[[xl,y0,BZ(xl)-0.07],[xr,y0,BZ(xr)-0.07],[xr,y1,BZ(xr)-0.07],[xl,y1,BZ(xl)-0.07]],nF,[[s[0],s[3]],[s[2],s[3]],[s[2],s[1]],[s[0],s[1]]],[K,K,K,K]);}
  // 포디움 지붕: 서쪽 안테나 둘(정면 사진 오른쪽 위), 설비 상자
  for(const [x,z,h] of [[112.5,1283,7],[115.5,1285,5.5]])boxR(S,x,yA,z,0.3,h,0.3,0,MAST);
  boxR(SF,136,yA,1292,7,2.2,6,0,col("#7b8085"));boxR(SF,124,B.wallTop,1314,9,2.4,7,0,col("#7b8085"));
  for(let k=0;k<5;k++)boxR(S,114+k*2.4,B.wallTop,1320,1.4,1.0,1.0,0,GR);boxR(SF,130,Cc.wallTop,1340,8,2.6,6,0,col("#7b8085"));}

/* ───────── 301 앞 광장, 계단, 경사로, 서쪽 계단길, 잔디 비탈(따로 메시 1개, 단색 재질) ─────────
   광장: 포디움 정면 앞(z 1268.5 ~ 정면), 바닥은 PY(x)(동서 1:12.5). 북쪽 가장자리는 짧은 계단 5단(동쪽) + 서쪽으로 내려가는 경사로(서쪽 길 쪽).
   서쪽 긴 OSM 계단(103.8,1356.4 ~ 101.6,1273.5) 대신: 지형을 따라 평평한 참과 짧은 계단이 번갈아 나오는 계단길(완만한 곳은 긴 참), 양옆 잔디 비탈. */
const SITE={X0:103.5,X1:144.6,ZN:1268.5,RUN:1.9,RX:116,P0:[101.6,1273.5],P1:[103.8,1356.4],PW:1.5};
const pathX=z=>SITE.P0[0]+(SITE.P1[0]-SITE.P0[0])*clamp((z-SITE.P0[1])/(SITE.P1[1]-SITE.P0[1]),0,1);
function buildSite301(hAt,onRoad){const A=Acc(),U=regUV(REG.plain),up=[0,1,0];
  const PV=[col("#c9c6bf"),col("#bdbab3"),col("#d0cdc6"),col("#b5b2ab")],GRN=[col("#6f8f4e"),col("#7b9a55"),col("#668748"),col("#74924f")],ST=col("#aeaca6"),STD=col("#8e8c86"),POT=col("#7a5a44"),SHR=col("#4f7a3c");
  const q=(P,n,k)=>quad4(A,P,n,U,Array.isArray(k[0])?k:[k,k,k,k]);const {X0,X1,ZN,RUN,RX}=SITE,D=0.08,py=x=>PY(x)+D;
  // 광장 판석(1.5m)
  for(let x=X0;x<X1-1e-6;x+=1.5){const xb=Math.min(X1,x+1.5);const ze=Math.max(FZ(x),FZ(xb))+0.3;for(let z=ZN;z<ze-1e-6;z+=1.5){const zb=Math.min(ze,z+1.5);
    q([[x,py(x),z],[xb,py(xb),z],[xb,py(xb),zb],[x,py(x),zb]],up,PV[hashI(Math.round(x*2),Math.round(z*2),3)%4]);}}
  // 북쪽 짧은 계단(RX ~ X1): 꼭짓점마다 자기 높이차를 5단으로(이음매 없이)
  const N=5,run=RUN/N,gN=x=>hAt(x,ZN-RUN-0.3);const STP=[];
  for(let x=RX;x<X1-1e-6;x+=1.5){const xb=Math.min(X1,x+1.5);const sd=v=>Math.abs(v)<0.05?0.05:v;const ta=py(x),tb=py(xb),da=sd(ta-gN(x)),db=sd(tb-gN(xb));// 길이 광장보다 높으면 계단이 길 쪽으로 올라감
    for(let k=1;k<=N;k++){const za=ZN-(k-1)*run,zb=ZN-k*run,ya0=ta-(k-1)*da/N,yb0=tb-(k-1)*db/N,ya1=ta-k*da/N,yb1=tb-k*db/N,kc=k%2?ST:STD;
      q([[x,ya1,za],[xb,yb1,za],[xb,yb0,za],[x,ya0,za]],[0,0,-1],kc);if(k<N)q([[x,ya1,zb],[xb,yb1,zb],[xb,yb1,za],[x,ya1,za]],up,ST);}}
  STP.push(1);
  for(const [x,sg] of [[RX,-1],[X1,1]]){const t=py(x),g=gN(x)-0.3;q([[x,g,ZN-RUN],[x,g,ZN+0.01],[x,t,ZN+0.01],[x,t,ZN-RUN]],[sg,0,0],STD);}
  // 서쪽 경사로(X0 ~ RX): 서쪽 길 높이에서 광장 높이로 1:7 정도
  const gW=hAt(X0,ZN-1)+D;const rampY=x=>Math.max(hAt(x,ZN-1)+D,gW+(py(RX)-gW)*clamp((x-X0)/(RX-X0),0,1));
  for(let x=X0;x<RX-1e-6;x+=1.25){const xb=Math.min(RX,x+1.25);const ya=rampY(x),yb=rampY(xb);
    q([[x,ya,ZN-RUN],[xb,yb,ZN-RUN],[xb,yb,ZN],[x,ya,ZN]],up,PV[(Math.round(x)%2)+1]);
    q([[x,hAt(x,ZN-RUN)-0.3,ZN-RUN],[xb,hAt(xb,ZN-RUN)-0.3,ZN-RUN],[xb,yb,ZN-RUN],[x,ya,ZN-RUN]],[0,0,-1],STD);
    if(py(x)-ya>0.02||py(xb)-yb>0.02)q([[x,ya,ZN],[xb,yb,ZN],[xb,py(xb),ZN],[x,py(x),ZN]],[0,0,-1],ST);}
  // 광장 서쪽, 동쪽 옆면(지면까지)
  q([[X0,hAt(X0,ZN-RUN)-0.3,ZN-RUN],[X0,hAt(X0,1273.8)-0.3,1273.8],[X0,py(X0),1273.8],[X0,rampY(X0),ZN-RUN]],[-1,0,0],STD);
  q([[X1,hAt(X1,ZN)-0.3,ZN],[X1,hAt(X1,1273.6)-0.3,1273.6],[X1,py(X1),1273.6],[X1,py(X1),ZN]],[1,0,0],STD);
  // 화분(정면 사진: 입구 양옆 갈색 네모 화분) + 동쪽 끝 화단
  for(const [x,z] of [[121.4,1271.3],[130.6,1271.3],[113.5,1270.6],[138.5,1270.6]]){const y=py(x);boxR(A,x,y,z,1.1,0.8,1.1,0,POT);boxR(A,x,y+0.8,z,0.95,0.45,0.95,0,SHR);boxR(A,x,y+1.2,z,0.55,0.4,0.55,Math.PI/4,SHR.map(v=>v*1.1));}
  {const x=142.2,y=py(x);boxR(A,x,Math.min(y,hAt(x,1268))-0.2,1268.6,4.6,Math.max(0.8,y-hAt(x,1268)+0.8),3.4,0,ST);boxR(A,x,Math.max(y,hAt(x,1268))+0.55,1268.6,4.3,0.25,3.1,0,SHR);}
  // 서쪽 계단길: 지형을 따라가되 완만한 곳은 평평한 참, 오르막이 쌓이면 0.1~0.22m 단
  const TR=[];{const W=SITE.PW;let z=SITE.P0[1],h=hAt(pathX(z),z)+0.12,zs=z;const zE=SITE.P1[1];
    const side=(za,zb,hh)=>{for(const sg of [-1,1]){const xa=pathX(za)+sg*W,xb=pathX(zb)+sg*W;q([[xa,hAt(xa,za)-0.3,za],[xb,hAt(xb,zb)-0.3,zb],[xb,hh+0.03,zb],[xa,hh+0.03,za]],[sg,0,0],STD);}};
    const tread=(za,zb,hh)=>{if(zb-za<0.01)return;q([[pathX(za)-W,hh,za],[pathX(za)+W,hh,za],[pathX(zb)+W,hh,zb],[pathX(zb)-W,hh,zb]],up,ST);side(za,zb,hh);TR.push([za,zb,hh]);};
    while(z<zE-1e-6){const z2=Math.min(zE,z+0.32);const tg=hAt(pathX(z2),z2)+0.14,d=tg-h;
      if(d>=0.1){tread(zs,z,h);const rs=Math.min(0.22,d);q([[pathX(z)-W,h,z],[pathX(z)+W,h,z],[pathX(z)+W,h+rs,z],[pathX(z)-W,h+rs,z]],[0,0,-1],STD);h+=rs;zs=z;}
      else if(d<-0.35){tread(zs,z,h);h=tg;zs=z;}
      z=z2;}
    tread(zs,zE,h);
    // 동쪽 난간(기둥 3.2m 마다 + 손스침)
    let prev=null;for(let zz=SITE.P0[1]+0.6;zz<zE;zz+=3.2){const x=pathX(zz)+W-0.12;let hh=h;for(const t of TR)if(zz>=t[0]&&zz<=t[1]){hh=t[2];break;}
      boxR(A,x,hh,zz,0.07,1.0,0.07,0,STD);const tp=[x,hh+1.0,zz];if(prev)beam(A,prev,tp,0.06,STD);prev=tp;}}
  // 잔디 비탈: 계단길 양옆(서쪽은 인도 앞까지, 동쪽은 포디움 벽까지). 길(도로 래스터) 위는 건너뜀
  const wallX=z=>z<1313?109.0+(108.1-109.0)*(z-1273.7)/(1313-1273.7):108.1+(107.1-108.1)*(z-1313)/(1352.8-1313);
  for(let z=1274;z<1356-1e-6;z+=2){const zb=Math.min(1356,z+2);
    const strips=[[97.4,pathX(z)-SITE.PW-0.05,4],[pathX(z)+SITE.PW+0.05,wallX(z)-0.25,2]];
    for(const [xa0,xb0,nc] of strips){for(let i=0;i<nc;i++){const xa=xa0+(xb0-xa0)*i/nc,xb=xa0+(xb0-xa0)*(i+1)/nc;
      if(onRoad&&(onRoad(xa,z)||onRoad(xb,z)||onRoad(xa,zb)||onRoad(xb,zb)))continue;
      const g=(x,zz)=>hAt(x,zz)+0.07,k=GRN[hashI(Math.round(xa*3),Math.round(z),5)%4];q([[xa,g(xa,z),z],[xb,g(xb,z),z],[xb,g(xb,zb),zb],[xa,g(xa,zb),zb]],up,k);}}}
  const surf=(x,z)=>{if(x>=X0&&x<=X1&&z>=ZN&&z<=FZ(x)+0.2)return py(x);
    if(z>=ZN-RUN&&z<ZN&&x>=X0&&x<=X1){if(x<RX)return rampY(x);const k=Math.min(N,Math.ceil((ZN-z)/run-1e-6));const dd=py(x)-gN(x),d=Math.abs(dd)<0.05?0.05:dd;return py(x)-k*d/N;}
    if(z>=SITE.P0[1]&&z<=SITE.P1[1]&&Math.abs(x-pathX(z))<=SITE.PW){for(const t of TR)if(z>=t[0]&&z<=t[1])return t[2];}
    return null;};
  return {geo:toGeo([[A,0]]),surf,stats:{tris:A.pos.length/9,treads:TR.length,top:TR.length?+TR[TR.length-1][2].toFixed(1):0,gap:(()=>{let lo=1e9,hi=-1e9;for(const t of TR)for(const z of [t[0],(t[0]+t[1])/2,t[1]]){const d=t[2]-hAt(pathX(z),z);lo=Math.min(lo,d);hi=Math.max(hi,d);}return [+lo.toFixed(2),+hi.toFixed(2)];})(),plazaN:[+(PY(126)-hAt(126,ZN-RUN-0.3)).toFixed(2),+(PY(110)-hAt(110,ZN-RUN-0.3)).toFixed(2)]}};}

/* ───────── 건물 짓기 ─────────
   SF: 단색(가까이, 멀리 공통 실루엣), S: 단색(가까이 전용 잔 소품), F: 외벽 아틀라스(공통) */
function buildDong(d,hAt){const F=Acc(),S=Acc(),SF=Acc();
  let mi=0;const info={};
  for(const m of MASS[d]){mi++;if(d==="301"){info[m.id]=m;continue;}const p=m.p,c0=cen(p);
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
      let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);
      let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}// 바깥에서 볼 때 왼쪽 → 오른쪽
      const fo=m.faces&&m.faces[i];const skin=fo?fo[0]:m.skin,tint=fo?fo[1]:null;
      // 1) 외벽: 칸(8칸 × 1층)마다 사각형 하나, 줄 무늬(불빛)는 칸마다 무작위 줄, 좌우 뒤집기
      const nc=Math.max(1,Math.round(L/TILE));const fb=0.95+((hashI(mi,i,7)%8)/100);
      for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=Math.min(lowG(hAt,pa[0],pa[1],n),lowG(hAt,pb[0],pb[1],n))-1.5;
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
  if(d==="301")build301(F,S,SF,hAt,info,entry);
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
    {const gz=(GH||hAt)(xw-3,zc),cw=3.2;facPanel(F,[xw-0.35,zc+cw],[xw-0.35,zc-cw],gz-1,yB-0.35,n,0,2,[0.92,0.96,1.05],2);
      for(const s of [-1,1])boxR(SF,xw-0.2,gz-1,zc+s*(cw+0.15),0.4,yB-gz+0.6,0.3,0,col("#55616a"));}
    API.xbox={x:xo,y:(yT+yB)/2,z:zc};
    // '302' 사인(캔버스): 본체 서쪽 면 북쪽 끝, 위에서 둘째 층 패널 띠. 바깥(서쪽)에서 보면 북쪽이 왼쪽
    {const yS=bt-2*FLOOR+0.12,hS=1.55,zL=a[1]+1.2,zR=zL+hS*4,x=xw-0.1,K=[1,1,1],s=REG.sign;
      quad4(SF,[[x,yS,zL],[x,yS,zR],[x,yS+hS,zR],[x,yS+hS,zL]],n,[[s[0],s[3]],[s[2],s[3]],[s[2],s[1]],[s[0],s[1]]],[K,K,K,K]);}
    // 북쪽 면 서쪽 위 모서리 주황 간판(이전 항공 사진)
    boxR(SF,b.p[0][0]+5,bt-2.4,b.p[0][1]-0.35,6,1.3,0.4,0,col("#e2803f"));
    // 본체 서쪽 1층 출입구, 큐브 서쪽 캐노피
    {const ez=lerp2(a,c,0.62);entry(xw,ez[1],(GH||hAt)(ez[0]-2,ez[1]),n);}
    {const hc2=lerp2(h.p[3],h.p[0],0.5),g=(GH||hAt)(hc2[0]-3,hc2[1]);boxR(SF,hc2[0]-2.6,g+3.6,hc2[1],5.2,0.3,9,0,col("#3d474e"));
      facPanel(F,[Math.min(h.p[3][0],h.p[0][0]),hc2[1]+4],[Math.min(h.p[3][0],h.p[0][0]),hc2[1]-4],g-0.3,g+3.5,n,0.12,2,null,6);}}
  // 멀리용: 공통 실루엣 판(SF) + 외벽(F). 가까이용: 거기에 잔 소품(S)
  const near=Acc();for(const k of ["pos","nor","uv","col"])near[k]=SF[k].concat(S[k]);
  return {near:toGeo([[near,0],[F,1]]),far:toGeo([[SF,0],[F,1]]),masses:info,top:TOPS[d]};}

/* 301 앞 광장, 계단길 메시 + 걷는 높이 + 예전 긴 OSM 계단 숨김 */
function site301(G,SOL){const onRoad=window.Roads&&Roads.lift?(x,z)=>Math.abs(Roads.lift(x,z))>0.02:null;
  const R=buildSite301(GH||G.hAt,onRoad);const sm=new T.Mesh(R.geo,SOL);sm.name="eng301-site";sm.receiveShadow=true;sm.userData.engTowers="301site";G.scene.add(sm);
  API.site=R.stats;API.surf301=R.surf;
  const wrap=()=>{if(!window.Roads||!Roads.lift||Roads.lift._e301)return;const orig=Roads.lift;const f=(x,z)=>{const y=R.surf(x,z);return y==null?orig(x,z):y-G.hAt(x,z);};f._e301=1;
    for(const k in orig)if(!(k in f))f[k]=orig[k];Roads.lift=f;};
  if(window.Roads&&Roads.whenReady&&!Roads.off)Roads.whenReady(wrap);else wrap();
  const pip2=(x,z,P)=>pip(x,z,P);
  const STRIP=[[99.4,1271.0],[106.4,1271.0],[106.4,1358.5],[99.4,1358.5]],PLZ=[[SITE.X0,SITE.ZN-SITE.RUN],[SITE.X1,SITE.ZN-SITE.RUN],[SITE.X1,1274],[SITE.X0,1274]];
  const inPath=(x,z)=>z>=SITE.P0[1]&&z<=SITE.P1[1]&&Math.abs(x-pathX(z))<SITE.PW+0.3;
  function clear(){try{let nt=0,ni=0;const M=new T.Matrix4(),V=new T.Vector3(),Z=new T.Matrix4().makeScale(0,0,0),A_=new T.Vector3(),B_=new T.Vector3(),C_=new T.Vector3();
    const st=G.scene.getObjectByName("lm-steps");
    if(st)st.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const g=o.geometry,P=g.getAttribute("position");if(!P)return;o.updateMatrixWorld();const W=o.matrixWorld,idx=g.index;let ch=false;
      const n=idx?idx.count:P.count;for(let i=0;i<n;i+=3){const a=idx?idx.getX(i):i,b1=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;if(a===b1&&b1===c)continue;
        A_.fromBufferAttribute(P,a).applyMatrix4(W);B_.fromBufferAttribute(P,b1).applyMatrix4(W);C_.fromBufferAttribute(P,c).applyMatrix4(W);
        if(!pip2((A_.x+B_.x+C_.x)/3,(A_.z+B_.z+C_.z)/3,STRIP))continue;ch=true;nt++;
        if(idx){idx.setX(i+1,a);idx.setX(i+2,a);}else{P.setXYZ(b1,P.getX(a),P.getY(a),P.getZ(a));P.setXYZ(c,P.getX(a),P.getY(a),P.getZ(a));}}
      if(ch){if(idx)idx.needsUpdate=true;else P.needsUpdate=true;}});
    G.scene.traverse(o=>{if(!o.isInstancedMesh||o.instanceMatrix.usage===T.DynamicDrawUsage||o.userData.sports||o.userData.b303)return;let ch=false;o.updateMatrixWorld();
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);if(M.elements[0]===0&&M.elements[5]===0)continue;V.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld);
        if(pip2(V.x,V.z,PLZ)||inPath(V.x,V.z)){o.setMatrixAt(i,Z);ch=true;ni++;}}
      if(ch)o.instanceMatrix.needsUpdate=true;});
    API.cleared={tris:(API.cleared?API.cleared.tris:0)+nt,inst:(API.cleared?API.cleared.inst:0)+ni};}catch(e){console.warn("[eng-towers] clear",e);}}
  [500,5000,16000,45000].forEach(t=>setTimeout(clear,t));API.clear301=clear;
  return sm;}

/* 301 앞 광장 자리 지형(고도 격자) 다듬기: 본문 start() 전에만. 광장 줄(z≈1271)과 포디움 앞쪽 줄(z≈1287)의 꼭짓점 셋을
   광장 높이 PY 바로 아래로, 동쪽 끝 하나도 맞춤. 도로 높이 계산은 건드리지 않음(지형만, 정문 광장 gate-plaza.js 와 같은 방식) */
function flat301(DD){if(!DD||!DD.hm||!DD.bounds||DD.__e301Flat)return false;DD.__e301Flat=1;
  const [X0,Z0,X1,Z1]=DD.bounds,GN=DD.hm.n,HV=DD.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1),BASE=40;let mx=0;
  const set=(x,z,y)=>{const c=Math.round((x-X0)/CW),r=Math.round((z-Z0)/CH);if(c<1||r<1||c>GN-2||r>GN-2)return;const i=r*GN+c;mx=Math.max(mx,Math.abs(HV[i]-BASE-y));HV[i]=Math.round((y+BASE)*10)/10;};
  // 1) 301, 302 자리 낮추기: 실제 윗공대 도로 높이 곡선(roadProf) + 0.2m에 정확히 맞춰 도로와 절벽 없이 자연스럽게 이어지게 한다(도로 x<100은 건드리지 않음)
  const RP=[[1260,148.2],[1280,150.4],[1300,152.6],[1320,154.9],[1340,156.3],[1360,159.2],[1380,162.0],[1400,161.4],[1420,161.5],[1440,161.7],[1460,162.6],[1480,166.6],[1500,173.6],[1520,181.9],[1540,184.5],[1560,186.5]];
  const tgt=z=>{if(z<=RP[0][0])return RP[0][1]+0.2;for(let k=1;k<RP.length;k++){if(z<=RP[k][0]){const a=RP[k-1],b=RP[k];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])+0.2;}}return RP[RP.length-1][1]+0.2;};
  let lw=0;
  {const cs=[[100,1],[112,1],[124,1],[136,1],[148,1],[160,0.72],[172,0.4],[184,0.15]],rs=[];for(let z=1296;z<=1548;z+=CH)rs.push([z,1]);rs.push([1564,0.55],[1580,0.22]);
    for(const [x,wc] of cs)for(const [z,wr] of rs){const c=Math.round((x-X0)/CW),r=Math.round((z-Z0)/CH);if(c<1||r<1||c>GN-2||r>GN-2)continue;const i=r*GN+c,zz=Z0+r*CH,o=HV[i]-BASE,d=o-tgt(zz);
      if(d>0){const nv=o-d*wc*wr;HV[i]=Math.round((nv+BASE)*10)/10;lw=Math.max(lw,o-nv);}}}
  // 2) 윗공대 주변 건물(311, 310, 300, 312, 316) 부지도 도로 높이로 낮추고 평평하게 다듬어 뜬 건물·급경사 절벽 제거(도로 폭 x 76~94 침범 안 함)
  const PADS=[
    {x0:36,z0:1414,x1:74,z1:1490,y:162.5,fe:20},   // 311동 화학공정신기술연구소 (앞 도로 161.7~162.6m 기준)
    {x0:-28,z0:1446,x1:28,z1:1524,y:163.5,fe:22},  // 310동 엔지니어하우스 + 주차장 평탄화
    {x0:118,z0:1182,x1:178,z1:1260,y:140.2,fe:22}, // 300동 유회진 학술정보관 (도로 140.1m 기준)
    {x0:42,z0:1200,x1:92,z1:1249,y:132.8,fe:14},   // 312동 정밀기계연구소실험연구동 (도로 132.6m 기준)
    {x0:-84,z0:1596,x1:14,z1:1652,y:175.5,fe:24},  // 316동 대형구조실험동 (도로 175.9m 기준)
  ];
  for(const p of PADS){
    const c0=Math.max(1,Math.floor((p.x0-p.fe-X0)/CW)),c1=Math.min(GN-2,Math.ceil((p.x1+p.fe-X0)/CW));
    const r0=Math.max(1,Math.floor((p.z0-p.fe-Z0)/CH)),r1=Math.min(GN-2,Math.ceil((p.z1+p.fe-Z0)/CH));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const x=X0+c*CW,z=Z0+r*CH;
      const dx=Math.max(p.x0-x,0,x-p.x1),dz=Math.max(p.z0-z,0,z-p.z1),d=Math.hypot(dx,dz);
      if(d>=p.fe)continue;
      const u=d/p.fe,w=1-u*u*(3-2*u);
      const i=r*GN+c,o=HV[i]-BASE,nv=o+(p.y-o)*w;
      HV[i]=Math.round((nv+BASE)*10)/10;lw=Math.max(lw,Math.abs(o-nv));}}
  for(const x of [112,124,136]){set(x,1271,PY(x)-0.25);set(x,1287,PY(x)-0.2);}set(147,1271,PY(147)-0.3);
  API.flat={maxChange:Math.round(mx*10)/10,lowered:Math.round(lw*10)/10};return true;}
function tryFlat301(){try{if(window.__g)return;const DD=(typeof D!=="undefined")?D:null;if(DD&&flat301(DD))console.log("[eng-towers] 301 flat",JSON.stringify(API.flat));}catch(e){}}
if(window.fetch){const of=window.fetch;window.fetch=function(u){try{const s=typeof u==="string"?u:(u&&u.url)||"";if(/photos\.json|courses\.json/.test(s))tryFlat301();}catch(e){}return of.apply(this,arguments);};}
tryFlat301();

/* ───────── 실행 ───────── */
function run(G){const t0=performance.now();computeTops(G.hAt);
  GH=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.groundHeight)?Roads.groundHeight:null;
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
    const c=b.c;const o={b,m,R,cur:"far",r:Math.max(...b.p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1])))};LIST.push(o);
    if(d==="301")o.site=site301(G,SOL);}
  const tris=g=>{let n=0;for(const gr of g.groups)n+=gr.count/3;return n;};
  API.stats={ms:Math.round(performance.now()-t0),dongs:LIST.map(o=>o.b.dong),trisNear:LIST.reduce((a,o)=>a+tris(o.R.near),0),trisFar:LIST.reduce((a,o)=>a+tris(o.R.far),0),
    groupsNear:LIST.reduce((a,o)=>a+o.R.near.groups.length,0),groupsFar:LIST.reduce((a,o)=>a+o.R.far.groups.length,0),tops:Object.assign({},TOPS),
    masses:Object.fromEntries(Object.entries(MASS).map(([d,ms])=>[d,ms.map(m=>m.id+":"+Math.round(m.wallTop-m.gHi)+"~"+Math.round(m.wallTop-m.gLo)+"m")]))};
  const cam=G.camera,SKYB=new T.Color(0.55,0.72,0.9);
  function tick(){try{const cp=cam.position;let draws=0;
      for(const o of LIST){const dd=Math.hypot(o.b.c[0]-cp.x,o.b.c[1]-cp.z)-o.r;const want=dd<NEAR?"near":"far";
        if(o.cur!==want){o.cur=want;o.m.geometry=want==="near"?o.R.near:o.R.far;}
        o.m.castShadow=dd<300;
        const hide=dd>HIDE;if(!o.b.ch&&!o.b.collapsed)o.m.visible=!hide;if(o.m.visible)draws+=o.m.geometry.groups.length;
        if(o.site){o.site.visible=!hide;if(!hide)draws++;}}
      API.stats.draws=draws;API.stats.lod=LIST.map(o=>o.b.dong+":"+o.cur+(o.m.visible?"":"(숨김)")).join(" ");/*i18n-skip*/
      // 밤 불빛: index.html 창문 밝기(0~0.8)를 따라, 연구실이라 조금 더 밝게. 낮엔 반사와 하늘빛을 키운다
      const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;const dayK=clamp(1-e/0.8,0,1);
      FAC.emissiveIntensity=clamp(e*1.35,0,1.1);FAC.envMapIntensity=0.5+1.1*dayK;U.uDay.value=0.15+0.85*dayK;
      const fc=G.scene&&G.scene.fog&&G.scene.fog.color;if(fc)U.uSky.value.copy(fc).lerp(SKYB,0.4);
      const ev=env();if(ev&&FAC.envMap!==ev){FAC.envMap=ev;FAC.needsUpdate=true;}
    }catch(err){console.warn("[eng-towers] tick",err);}}
  addEventListener("gwanak:env",()=>tick());setInterval(tick,400);tick();
  API.ready=true;}
// 도로 고르기 상자에서 301 앞 광장은 빼 둔다(광장 높이 PY 유지, 둘레 계단과 경사로가 새 도로 높이로 내려감)
(window.RoadSmoothSkip=window.RoadSmoothSkip||[]).push([103.0,1264.6,146.5,1273.2]);
(function wait(n){const G=window.__g;if(G&&G.B&&G.hAt&&G.scene&&G.camera&&G.MATS){let done=false;const go=((f)=>window.BuildQueue?BuildQueue.wrap("eng-towers",f,{dong:"301"}):f)(()=>{if(done)return;done=true;try{run(G);}catch(e){console.warn("[eng-towers]",e);API.error=String(e);API.ready=true;}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){Roads.whenReady(go);setTimeout(go,15000);}else go();}
  else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
