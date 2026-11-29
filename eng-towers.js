/* 공대 301동(제1공학관), 302동(제2공학관) 랜드마크 (eng-towers.js) — 2026-11-29
   index.html 이 campus.json 외곽선으로 만든 두 건물의 메시(b.mesh)를 사진 전경에 맞춘 절차 모델로 바꿔 쓴다.
   건물 객체(b)의 외곽선(b.p), 문, 이름, 충돌, 길찾기는 그대로 둔다(클릭, 건물 카드, 부수기도 b.mesh 그대로 동작).
   - 근거(project/memory/gwanak-buildings.md 표): 사용자가 보낸 윗공대 항공 사진(참고만, 텍스처로 쓰지 않음),
     지형(campus.json 높이 격자: 동쪽, 남쪽으로 산이 오름)과 OSM 외곽선으로 방향을 맞춰 동 번호를 정했다.
     사진은 서북서에서 동쪽(관악산)을 본 것. 왼쪽 가운데 높은 검푸른 유리 탑 = 301동 남쪽 덩어리, 그 뒤 낮은 회색 동 = 301동 북쪽 날개,
     오른쪽 두 덩어리(밝은 회색 패널 띠 + 짙은 유리) = 302동 북쪽 본체 + 남쪽 머리. 빨간 X(엑박)는 302동 본체 서쪽 면 위층.
   - 높이: 301동 탑은 campus.json 15층. 302동은 OSM 20층이지만 사진에서 301동 탑보다 확실히 낮아 사진 비율(탑 기준 13, 14층 높이)로 맞춤(추정).
     b.fl, b.h 는 자료 그대로 두고 b.top, b.H, 이름표 높이만 실제 모델 꼭대기로 고친다.
   - 재질 2개(두 동 공유): 외벽 아틀라스 MeshStandard(유리 커튼월 / 패널 띠, 절차 캔버스, Render.envMap 반사, 밤 창 불빛 emissiveMap)
     + 단색 아틀라스 Lambert(정점색: 옥상, 초록 방수, 설비, 테두리, 격자 차양, 빨간 X, 캐노피, 안테나).
   - 그리기 호출: 동마다 b.mesh 1개, 그룹 2개 → 두 동 합쳐 4. 가까이(380m, 휴대폰 220m)는 설비, 테두리까지, 멀리는 벽 + 평지붕 + X 만.
     1700m 밖은 숨김. 그림자는 가까울 때만.
   - 지형: 벽은 덩어리마다 지면 최저점 아래 1.5m까지 내려가고(뜨지 않음), 층은 꼭대기에서부터 센다. 경사가 큰 301동 북쪽 날개는 두 단으로.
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
const FLOOR=3.8,BAYW=1.6,TBAYS=8,TILE=BAYW*TBAYS,ROWS=8;
const NEAR=MOBILE?220:380,HIDE=1700;

/* ───────── 덩어리(campus.json 좌표: x 동쪽, z 남쪽) ─────────
   skin: 0 = 유리 커튼월, 1 = 패널 띠. top: [기준, 층수] 기준 "own" = 자기 지면 최고점, "datum" = 301동 탑 지면 최고점 */
const MASS={
 "301":[
  {id:"tower",p:[[107.3,1360.8],[147.45,1360.8],[146.4,1408.8],[106.4,1408.3]],skin:0,top:["own",15],rim:"lattice",roof:"#d8d9d4"},
  {id:"link",p:[[120.8,1352.6],[146.6,1353.4],[146.6,1361.0],[121.0,1361.0]],skin:0,top:["ref","wingS",0],rim:"white",roof:"#c9cbc8"},
  {id:"wingS",p:[[108.1,1313.0],[142.5,1313.0],[141.0,1353.5],[107.1,1352.8]],skin:1,top:["own",5],rim:"white",roof:"#c4c7c6"},
  {id:"wingN",p:[[109.0,1273.7],[144.0,1273.2],[142.5,1313.0],[108.1,1313.0]],skin:1,top:["own",5],rim:"white",roof:"#c4c7c6"}],
 "302":[
  {id:"body",p:[[106.6,1434.2],[146.8,1434.5],[146.3,1495.9],[106.1,1495.7]],skin:1,top:["datum",13],rim:"white",roof:"#dedfdb"},
  {id:"neck",p:[[119.0,1495.0],[136.7,1495.0],[136.8,1508.6],[119.0,1508.6]],skin:0,top:["datum",12],rim:"dark",roof:"#b8bbbb"},
  {id:"head",p:[[109.4,1507.8],[149.4,1508.2],[149.1,1536.6],[109.0,1536.1]],skin:0,top:["datum",14],rim:"dark",roof:"#bfc2c2"}]};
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
    for(const m of MASS[d]){m.rimH=m.rim==="lattice"?3.4:PARA;m.topY=m.wallTop+m.rimH;}
    TOPS[d]=Math.max(...MASS[d].map(m=>m.topY));}
  return TOPS;}
// (x,z) 가 덩어리 안이나 벽 1.2m 이내면 그 덩어리 벽 꼭대기(여러 개면 가장 높은 것), 아니면 null
API.topAt=(x,z)=>{const G=window.__g;if(!G||!G.hAt)return null;computeTops(G.hAt);let best=null;
  for(const d in MASS)for(const m of MASS[d]){let near=pip(x,z,m.p);if(!near){for(let i=0;i<m.p.length;i++)if(segD(x,z,m.p[i],m.p[(i+1)%m.p.length])<1.2){near=true;break;}}
    if(near&&(best==null||m.wallTop>best))best=m.wallTop;}return best;};

/* ───────── 절차 텍스처 ─────────
   외벽 아틀라스(flipY=false, 위가 v=0): 왼쪽 절반 = 유리 커튼월, 오른쪽 절반 = 패널 띠. 가로 8칸(1.6m) × 세로 8줄(줄마다 한 층, 불빛 무늬가 다름) */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function facadeTextures(){
  const S=MOBILE?512:1024,RW=S/2,RH=S/ROWS,BW=RW/TBAYS;
  const [mc,mg]=cv(S),[rc,rg]=cv(256),[ec,eg]=cv(256);const k=256/S;
  eg.fillStyle="#000";eg.fillRect(0,0,256,256);sd=30101;
  const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const RM=(G_,B_,x,y,w,h)=>R(rg,`rgb(0,${G_},${B_})`,x*k,y*k,Math.max(1,w*k),Math.max(1,h*k));
  for(let r=0;r<ROWS;r++){const y=r*RH;
    // 유리 커튼월: 층 슬래브 띠(어두운 불투명 유리) + 비전 유리 + 알루미늄 멀리언
    const sl=Math.round(RH*0.17);R(mg,"#161d22",0,y,RW,sl);RM(150,60,0,y,RW,sl);
    for(let i=0;i<TBAYS;i++){const x=i*BW;const L=19+rnd()*8,hu=198+rnd()*14,sa=18+rnd()*10;
      const gr=mg.createLinearGradient(0,y+sl,0,y+RH);gr.addColorStop(0,`hsl(${hu},${sa}%,${L+7}%)`);gr.addColorStop(1,`hsl(${hu},${sa}%,${L}%)`);
      mg.fillStyle=gr;mg.fillRect(x,y+sl,BW,RH-sl);RM(34,140,x,y+sl,BW,RH-sl);
      // 반사 얼룩(구워 둔 하늘 반사 약간)
      if(rnd()<0.35){mg.fillStyle=`rgba(150,175,195,${0.06+rnd()*0.08})`;mg.fillRect(x,y+sl,BW,(RH-sl)*(0.3+rnd()*0.5));}
      // 불빛(밤): 연구실은 늦게까지 켜짐 → 절반 넘게
      const on=rnd();if(on<0.58){const lc=rnd()<0.7?`hsl(${40+rnd()*10},${70+rnd()*20}%,${55+rnd()*25}%)`:`hsl(205,40%,${70+rnd()*15}%)`;
        eg.fillStyle=lc;const ex=x*k,ey=(y+sl)*k,ew=BW*k,eh=(RH-sl)*k;eg.fillRect(ex+1,ey+1,ew-2,eh-2);
        if(rnd()<0.35){eg.fillStyle="rgba(0,0,0,.55)";eg.fillRect(ex+1,ey+1,ew-2,eh*(0.25+rnd()*0.4));}}}
    const tr=y+sl+Math.round((RH-sl)*0.72);R(mg,"#3a444b",0,tr,RW,2);RM(110,150,0,tr,RW,2);
    R(mg,"#3c464d",0,y+sl-1,RW,2);
    for(let i=0;i<=TBAYS;i++){const x=Math.min(RW-3,i*BW-1);R(mg,"#626d74",x,y,3,RH);R(mg,"#8a959c",x+1,y,1,RH);RM(110,150,x,y,3,RH);}
    // 패널 띠: 밝은 회색 스팬드럴 + 짙은 리본 창
    const X=RW,bh=Math.round(RH*0.4);R(mg,"#b3b7b9",X,y,RW,bh);RM(175,20,X,y,RW,bh);
    for(let n=0;n<220;n++){mg.fillStyle=`rgba(${rnd()<0.5?0:255},${rnd()<0.5?0:255},${rnd()<0.5?0:255},${rnd()*0.05})`;mg.fillRect(X+rnd()*RW,y+rnd()*bh,2,2);}
    for(let i=0;i<=TBAYS;i+=2)R(mg,"#999ea1",X+Math.min(RW-2,i*BW),y,2,bh);
    R(mg,"#c9cdcf",X,y,RW,2);R(mg,"#6f7579",X,y+bh,RW,3);
    for(let i=0;i<TBAYS;i++){const x=X+i*BW;const L=19+rnd()*7;R(mg,`hsl(205,14%,${L}%)`,x,y+bh+3,BW,RH-bh-3);RM(34,140,x,y+bh+3,BW,RH-bh-3);
      if(rnd()<0.3){mg.fillStyle=`rgba(160,180,195,${0.05+rnd()*0.07})`;mg.fillRect(x,y+bh+3,BW,(RH-bh-3)*0.5);}
      if(rnd()<0.52){eg.fillStyle=rnd()<0.75?`hsl(${40+rnd()*10},${70+rnd()*20}%,${55+rnd()*25}%)`:`hsl(205,40%,${72+rnd()*12}%)`;eg.fillRect(x*k+1,(y+bh+3)*k+1,BW*k-2,(RH-bh-3)*k-2);}}
    for(let i=0;i<=TBAYS;i++){const x=X+Math.min(RW-3,i*BW-1);R(mg,"#80878c",x,y+bh,3,RH-bh);RM(110,150,x,y+bh,3,RH-bh);}}
  const mk=(c,srgb)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
  return {map:mk(mc,true),rm:mk(rc,false),em:mk(ec,true)};}
// 단색 아틀라스(Lambert, 정점색과 곱함): 왼쪽 = 고운 콘크리트 결, 오른쪽 위 = 격자 차양(흰 마름모 구멍), 오른쪽 아래 = 골강판(초록 방수 지붕용)
const REG={plain:[0.03,0.03,0.47,0.97],latt:[0.5,0,1,0.5],rib:[0.5,0.5,1,1]};
function solidTexture(){const [c,g]=cv(256);sd=777;g.fillStyle="#f2f2ef";g.fillRect(0,0,128,256);
  for(let i=0;i<2600;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*128,rnd()*256,1+rnd()*2,1+rnd()*2);}
  g.fillStyle="#f4f4f0";g.fillRect(128,0,128,128);g.fillStyle="#535a60";
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const cx=128+16+i*32,cy=16+j*32;g.beginPath();g.moveTo(cx,cy-11);g.lineTo(cx+11,cy);g.lineTo(cx,cy+11);g.lineTo(cx-11,cy);g.closePath();g.fill();}
  for(let i=0;i<16;i++){g.fillStyle=i%2?"#e9ece8":"#c9cec9";g.fillRect(128+i*8,128,8,128);}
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
// 원통(냉각탑 등): 옆면 seg 개 + 윗면
function cyl(A,x,y0,z,r,h,seg,k){const uv=regUV(REG.plain);for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,am=(a0+a1)/2;
    const p0=[x+Math.sin(a0)*r,y0,z+Math.cos(a0)*r],p1=[x+Math.sin(a1)*r,y0,z+Math.cos(a1)*r];const n=[Math.sin(am),0,Math.cos(am)];
    quad4(A,[p0,p1,[p1[0],y0+h,p1[2]],[p0[0],y0+h,p0[2]]],n,uv,[k.map(v=>v*0.85),k.map(v=>v*0.85),k,k]);
    vtx(A,[x,y0+h,z],[0,1,0],[0.25,0.5],k);vtx(A,[p0[0],y0+h,p0[2]],[0,1,0],[0.25,0.5],k);vtx(A,[p1[0],y0+h,p1[2]],[0,1,0],[0.25,0.5],k);}}
// 수평 다각형(위를 봄)
function capUp(A,poly,y,k,reg){const V=poly.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.isClockWise(V))V.reverse();
  const f=T.ShapeUtils.triangulateShape(V,[]);const r=reg||REG.plain;const uv=v=>[r[0]+(r[2]-r[0])*((v.x%17+17)%17)/17,r[1]+(r[3]-r[1])*((v.y%17+17)%17)/17];
  for(const t of f){const a=V[t[0]],b=V[t[1]],c=V[t[2]];const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);const tri=cr>0?[a,b,c]:[a,c,b];
    for(const v of tri)vtx(A,[v.x,y,v.y],[0,1,0],[0.25,0.5],k);}}
function toGeo(list){let n=0;for(const [A] of list)n+=A.pos.length/3;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),cl=new Float32Array(n*3);
  const g=new T.BufferGeometry();let o=0;for(const [A,mi] of list){const k=A.pos.length/3;if(!k)continue;pos.set(A.pos,o*3);nor.set(A.nor,o*3);uv.set(A.uv,o*2);cl.set(A.col,o*3);g.addGroup(o,k,mi);o+=k;}
  g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setAttribute("color",new T.BufferAttribute(cl,3));
  g.computeBoundingBox();g.computeBoundingSphere();return g;}

/* ───────── 건물 짓기 ───────── */
function buildDong(d,hAt){const F=Acc(),S=Acc(),FR=Acc();// F 외벽(커튼월/패널), S 단색(가까이), FR 단색(멀리: 평지붕 + X)
  const W=col("#ffffff");let mi=0;const info={};
  for(const m of MASS[d]){mi++;const p=m.p,c0=cen(p),reg=m.skin;
    // 1) 외벽: 칸(8칸 × 1층)마다 사각형 하나, 줄 무늬(불빛)는 칸마다 무작위 줄, 좌우 뒤집기
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
      let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);
      // 바깥에서 볼 때 왼쪽 → 오른쪽: r = up × n = (n.z, 0, -n.x)
      let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}
      const nc=Math.max(1,Math.round(L/TILE));const fb=0.93+((hashI(mi,i,7)%10)/100);
      for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=Math.min(ga,gb)-1.5;
        for(let r=0;;r++){const y1=m.wallTop-r*FLOOR;if(y1<=yBot)break;const y0=Math.max(yBot,y1-FLOOR);const h=hashI(mi*31+i,j,r);
          const row=h%ROWS,mir=(h>>4)&1;const u0=reg*0.5+0.003,u1=reg*0.5+0.497,vt=row/ROWS+0.002,vb=vt+(y1-y0)/FLOOR*(1/ROWS-0.004);
          const UL=mir?u1:u0,UR=mir?u0:u1;
          const ao=(y,g)=>{const t=clamp((y-g)/4.5,0,1);const v=fb*(0.7+0.3*t);return [v,v,v];};
          quad4(F,[[pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y1,pb[1]],[pa[0],y1,pa[1]]],n,[[UL,vb],[UR,vb],[UR,vt],[UL,vt]],[ao(y0,ga),ao(y0,gb),ao(y1,gb),ao(y1,ga)]);}
        // 화강석 띠(지면 + 0.7m, 벽보다 6cm 바깥)
        const o=0.06,pk=col("#6e6c67");quad4(S,[[pa[0]+n[0]*o,yBot,pa[1]+n[2]*o],[pb[0]+n[0]*o,yBot,pb[1]+n[2]*o],[pb[0]+n[0]*o,gb+0.7,pb[1]+n[2]*o],[pa[0]+n[0]*o,ga+0.7,pa[1]+n[2]*o]],n,regUV(REG.plain),[pk,pk,pk,pk]);}
      // 2) 테두리: 흰 파라펫 / 301동 탑은 흰 격자 차양(3.4m) / 302동 머리는 회색
      const rk=col(m.rim==="dark"?"#9fa4a6":"#eeeeea"),rk2=rk.map(v=>v*0.82),y0=m.wallTop,y1=m.wallTop+m.rimH,o=0.05;
      const segs=m.rim==="lattice"?Math.max(1,Math.round(L/4.2)):1;
      for(let s=0;s<segs;s++){const pa=lerp2(A0,B0,s/segs),pb=lerp2(A0,B0,(s+1)/segs);
        const Po=[[pa[0]+n[0]*o,y0,pa[1]+n[2]*o],[pb[0]+n[0]*o,y0,pb[1]+n[2]*o],[pb[0]+n[0]*o,y1,pb[1]+n[2]*o],[pa[0]+n[0]*o,y1,pa[1]+n[2]*o]];
        const uvr=m.rim==="lattice"?regUV(REG.latt):regUV(REG.plain);quad4(S,Po,n,uvr,[rk,rk,rk,rk]);
        const ti=0.35,Pi=[[pb[0]-n[0]*ti,y0,pb[1]-n[2]*ti],[pa[0]-n[0]*ti,y0,pa[1]-n[2]*ti],[pa[0]-n[0]*ti,y1,pa[1]-n[2]*ti],[pb[0]-n[0]*ti,y1,pb[1]-n[2]*ti]];
        quad4(S,Pi,n.map(v=>-v),uvr,[rk2,rk2,rk2,rk2]);
        quad4(S,[Po[3],Po[2],[Pi[0][0],y1,Pi[0][2]],[Pi[1][0],y1,Pi[1][2]]],[0,1,0],regUV(REG.plain),[rk,rk,rk,rk]);}
      // 멀리용 테두리 띠(바깥 면만)
      quad4(FR,[[A0[0]+n[0]*o,y0,A0[1]+n[2]*o],[B0[0]+n[0]*o,y0,B0[1]+n[2]*o],[B0[0]+n[0]*o,y1,B0[1]+n[2]*o],[A0[0]+n[0]*o,y1,A0[1]+n[2]*o]],n,regUV(REG.plain),[rk,rk,rk,rk]);}
    // 3) 옥상 바닥
    const rf=col(m.roof);capUp(S,p,m.wallTop+0.1,rf);capUp(FR,p,m.wallTop+(m.rim==="lattice"?0.6:0.1),rf);
    info[m.id]=m;}
  /* ───── 옥상 설비, 표식(사진 기준) ───── */
  const G1=col("#3f9a66"),G2=col("#4aa673"),WH=col("#e9e9e5"),GR=col("#a9adae"),DK=col("#7d8284"),MAST=col("#c9ccce");
  const ryOf=m=>Math.atan2(m.p[1][0]-m.p[0][0],m.p[1][1]-m.p[0][1])-Math.PI/2;// 덩어리 첫 변(북쪽 변, 서→동)에 맞춘 회전
  if(d==="301"){const t=info.tower,ty=t.wallTop+0.1,tc=cen(t.p),ry=ryOf(t);
    // 탑 옥상: 가운데 초록 골강판 지붕(남북으로 긴), 계단실, 안테나 2
    boxR(S,tc[0],ty,tc[1],7,1.9,30,ry,G1,REG.rib);boxR(S,tc[0],ty+1.9,tc[1],4.2,0.6,30,ry,G2,REG.rib);
    boxR(S,tc[0]+11,ty,tc[1]-14,5,3.2,6,ry,WH);boxR(S,tc[0]-12,ty,tc[1]+15,4,2.6,4,ry,WH);
    for(const [ox,oz,h] of [[-13,-16,9],[13,15,7]])boxR(S,tc[0]+ox,ty,tc[1]+oz,0.28,h,0.28,0,MAST);
    // 날개 옥상: 서쪽 가장자리를 따라 긴 초록 지붕, 실외기
    for(const id of ["wingS","wingN"]){const w=info[id],wy=w.wallTop+0.1,wc=cen(w.p),wr=ryOf(w);boxR(S,wc[0]-9,wy,wc[1],4.2,1.2,36,wr,G1,REG.rib);
      for(let k=0;k<6;k++)boxR(S,wc[0]+6+(k%2)*2.2,wy,wc[1]-12+k*4.6,1.4,1.0,1.0,wr,GR);
      boxR(FR,wc[0]-9,wy,wc[1],4.2,1.0,36,wr,G1,REG.rib);}
    boxR(FR,tc[0],ty,tc[1],7,1.6,30,ry,G1,REG.rib);
    // 탑 서쪽 면 출입구 유리 캐노피
    const gw=hAt(t.p[3][0]-4,(t.p[0][1]+t.p[3][1])/2);const ex=(t.p[0][0]+t.p[3][0])/2-3.5,ez=(t.p[0][1]+t.p[3][1])/2;
    boxR(S,ex,gw+3.6,ez,6,0.45,9,0,col("#7fb0ad"));for(const s of [-1,1])boxR(S,ex-2.4,gw-0.3,ez+s*4,0.3,3.9,0.3,0,GR);}
  if(d==="302"){const b=info.body,by=b.wallTop+0.1,bc=cen(b.p),ry=ryOf(b);
    // 본체 옥상: 동쪽 가장자리를 따라 긴 초록 지붕, 흰 냉각탑 3, 설비실, 실외기 무리
    boxR(S,bc[0]+14,by,bc[1]-2,5,1.6,50,ry,G1,REG.rib);boxR(FR,bc[0]+14,by,bc[1]-2,5,1.4,50,ry,G1,REG.rib);
    for(let k=0;k<3;k++)cyl(S,bc[0]+6.5,by,bc[1]+10+k*6,2.2,2.6,10,WH);
    boxR(S,bc[0]+4,by,bc[1]-17,9,3.4,7,ry,col("#d5d6d2"));
    for(let r=0;r<4;r++)for(let k=0;k<7;k++)boxR(S,bc[0]-14+r*3.2,by,bc[1]-22+k*6.2,1.5,1.0,1.1,ry,r%2?GR:WH);
    // 머리 옥상: 큰 회색 설비실, 안테나 3
    const h=info.head,hy=h.wallTop+0.1,hc=cen(h.p);boxR(S,hc[0]+3,hy,hc[1]-1,18,4.4,13,ryOf(h),col("#b4b8ba"));boxR(FR,hc[0]+3,hy,hc[1]-1,18,4.2,13,ryOf(h),col("#b4b8ba"));
    boxR(S,hc[0]+3,hy+4.4,hc[1]-1,17,0.4,12,ryOf(h),col("#9ea3a5"));
    for(const [ox,oz,hh] of [[-14,-9,8],[-14,9,6],[16,10,10]])boxR(S,hc[0]+ox,hy,hc[1]+oz,0.28,hh,0.28,0,MAST);
    // 빨간 X(엑박): 본체 서쪽 면, 북쪽 끝에서 26% 지점, 맨 위층 바로 아래부터 3개 층. 위아래 가로대 + 대각선 둘
    const a=b.p[0],c=b.p[3];// 서쪽 변(북 → 남)
    const P=lerp2(a,c,0.26);const n=[-1,0,0];const off=0.4,xw=P[0]+n[0]*off;const yT=b.wallTop-0.5,yB=yT-3*FLOOR,hw=3.8,bw=1.0,dep=0.45,RED=col("#e04a5c");
    const beam=(z0,y0,z1,y1)=>{const L=Math.hypot(z1-z0,y1-y0),sz=-(y1-y0)/L*bw/2,sy=(z1-z0)/L*bw/2;const xs=[xw,xw+n[0]*dep];
      const cs=[];for(const x of xs)for(const q of [[z0-sz,y0-sy],[z1-sz,y1-sy],[z1+sz,y1+sy],[z0+sz,y0+sy]])cs.push([x,q[1],q[0]]);
      box8(S,cs,RED,null,true);};// 0..3 벽 쪽(생략), 4..7 바깥
    const zc=P[1];beam(zc-hw,yT,zc+hw,yB);beam(zc-hw,yB,zc+hw,yT);beam(zc-hw-0.3,yT,zc+hw+0.3,yT);beam(zc-hw-0.3,yB,zc+hw+0.3,yB);
    // 멀리용 X: 벽에 붙은 납작한 띠 넷
    const flat=(z0,y0,z1,y1)=>{const L=Math.hypot(z1-z0,y1-y0),sz=-(y1-y0)/L*bw*0.7,sy=(z1-z0)/L*bw*0.7;const x=xw+n[0]*dep;
      quad4(FR,[[x,y0-sy,z0-sz],[x,y1-sy,z1-sz],[x,y1+sy,z1+sz],[x,y0+sy,z0+sz]],[-1,0,0],regUV(REG.plain),[RED,RED,RED,RED]);};
    flat(zc-hw,yT,zc+hw,yB);flat(zc-hw,yB,zc+hw,yT);flat(zc-hw,yT,zc+hw,yT);flat(zc-hw,yB,zc+hw,yB);
    API.xbox={x:xw,y:(yT+yB)/2,z:zc};
    // 북쪽 면 서쪽 위 모서리 주황 간판
    boxR(S,b.p[0][0]+5,b.wallTop-2.4,b.p[0][1]-0.35,6,1.3,0.4,0,col("#e2803f"));
    // 본체 서쪽 면 가운데 유리 캐노피
    const ez=lerp2(a,c,0.55),gw=hAt(ez[0]-4,ez[1]);boxR(S,ez[0]-3.5,gw+3.6,ez[1],6,0.45,10,0,col("#7fb0ad"));for(const s of [-1,1])boxR(S,ez[0]-6,gw-0.3,ez[1]+s*4.5,0.3,3.9,0.3,0,GR);}
  return {near:toGeo([[S,0],[F,1]]),far:toGeo([[FR,0],[F,1]]),masses:info,top:TOPS[d]};}

/* ───────── 실행 ───────── */
function run(G){const t0=performance.now();computeTops(G.hAt);
  const ft=facadeTextures();
  const env=()=>(window.Render&&Render.envMap)||(window.BUILDINGS&&BUILDINGS._env)||null;
  const FAC=new T.MeshStandardMaterial({color:"#ffffff",map:ft.map,roughnessMap:ft.rm,metalnessMap:ft.rm,roughness:1,metalness:1,emissive:0xffffff,emissiveMap:ft.em,emissiveIntensity:0,vertexColors:true,envMap:env(),envMapIntensity:1});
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
    masses:Object.fromEntries(Object.entries(MASS).map(([d,ms])=>[d,ms.map(m=>m.id+":"+Math.round(m.wallTop-m.gHi)+"m")]))};
  const cam=G.camera;
  function tick(){try{const cp=cam.position;let draws=0;
      for(const o of LIST){const dd=Math.hypot(o.b.c[0]-cp.x,o.b.c[1]-cp.z)-o.r;const want=dd<NEAR?"near":"far";
        if(o.cur!==want){o.cur=want;o.m.geometry=want==="near"?o.R.near:o.R.far;o.m.castShadow=want==="near";}
        const hide=dd>HIDE;if(!o.b.ch&&!o.b.collapsed)o.m.visible=!hide;if(o.m.visible)draws+=o.m.geometry.groups.length;}
      API.stats.draws=draws;API.stats.lod=LIST.map(o=>o.b.dong+":"+o.cur+(o.m.visible?"":"(숨김)")).join(" ");
      // 밤 불빛: index.html 창문 밝기(0~0.8)를 따라, 연구실이라 조금 더 밝게. 낮엔 반사를 키운다
      const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;const dayK=clamp(1-e/0.8,0,1);
      FAC.emissiveIntensity=clamp(e*1.35,0,1.1);FAC.envMapIntensity=0.45+1.0*dayK;
      const ev=env();if(ev&&FAC.envMap!==ev){FAC.envMap=ev;FAC.needsUpdate=true;}
    }catch(err){console.warn("[eng-towers] tick",err);}}
  addEventListener("gwanak:env",()=>tick());setInterval(tick,400);tick();
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.B&&G.hAt&&G.scene&&G.camera&&G.MATS){try{run(G);}catch(e){console.warn("[eng-towers]",e);API.error=String(e);API.ready=true;}}else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
