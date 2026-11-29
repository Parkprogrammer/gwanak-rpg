/* forest.js — 관악산 숲을 메모리 적게 빽빽하게 (2026-11-29, 숲 스레드)
   사용자: "메모리 덜 잡아먹는 방법으로 숲을 표현할수 있을까? 산이라 나무가 많아야 되는데 듬성듬성한데"
           → 수정 지시 "산은 텍스쳐로 나무가 많은거처럼 하게 하고, 길에 있는 나무만 object로 넣어"
   ① 산, 숲(주력): 지형 재질 셰이더가 숲 마스크(작은 RG8 텍스처 하나)를 읽어 숲 안쪽 지면을 몇 m 들어 올리고(카메라 22m 안은 0),
      세포 잡음으로 수관 덩어리 색, 틈 그늘, 가짜 노멀을 그린다. 지오메트리 추가 없음. 계절 색(봄 연두, 꽃, 여름 짙은 녹색, 가을 단풍, 겨울 앙상+눈).
   ② 3D 나무는 길가만: index.html 이 뿌리던 숲 나무(최대 8000)는 길(차도, 인도, 계단)에서 12m 안 것만 남긴다(Forest.thin).
      공원, 잔디의 드문 나무는 그대로. 줄기 InstancedMesh(Kenney 교체 뒤 안 보임)는 버린다. 가로수는 roads.js 그대로.
   ③ 보통, 높음은 플레이어 둘레 고리(90/130m) 안의 길가 숲 띠(길에서 9~10m)를 격자+해시 위치의 진짜 나무로 촘촘히 채운다.
      render.js '가까운 나무 복사본'(고정 크기 InstancedMesh) 빈칸에 넣으므로 그리기 호출, 버퍼 0 추가. 차도, 인도(Roads.blocked), 건물 2.5m, 
      체육시설, 잔디, 광장(마스크에서 뺌)은 피한다. 낮음은 고리 없이 지붕 셰이더만.
   ④ 지도 밖 산: 관악산, 삼성산, 호암산, 우면산 방향 능선 띠 메시 1개(정점 수백 개, 그리기 호출 +1). 근거는 아래 RIDGES 주석.
   ?forest=0 이면 아무것도 하지 않는다(전후 비교). window.Forest {off, stats(), masks}. 측정 tests/forestshots.js. */
(function(){
"use strict";
const T=window.THREE;const QS=new URLSearchParams(location.search);
const API=window.Forest={off:!T||QS.get("forest")==="0",stats:()=>({off:true})};
if(API.off)return;
const MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<760;
const GFXOFF=/^(0|off)$/.test(QS.get("gfx")||"");
// 품질별: 근경 고리 반경, 격자 간격, 지붕 들어 올림 높이, 세포 잡음 쓰기
// band: 근경 고리에서 진짜 나무를 채우는 길가 띠 폭(m, 0 = 고리 안 씀). 낮음은 지붕 셰이더만.
const TIER={low:{ring:55,cell:7.0,fill:0.8,band:0,lift:6.5,q:0},mid:{ring:90,cell:4.6,fill:0.95,band:9,lift:7.5,q:1},high:{ring:130,cell:4.0,fill:1,band:10,lift:8.5,q:1}};
const tierNow=()=>{const t=window.GFX&&GFX.tier;return TIER[t]?t:(MOBILE?"low":"mid");};
const ST={thin:null,ring:[0,0],fills:0,ringMs:0,trunk:0,canopy:false,ridge:false,season:"",maskBytes:0,errors:0};
function season(){const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}

/* ───────── 1) 숲 마스크 (CPU 4m 칸, GPU 8m 칸 RG8) ─────────
   dens: 숲 밀도(숲, 삼림 1, 덤불 0.6, 해발 125m 위 비탈 ~0.85) − 캠퍼스 안(따로 그린 작은 숲 조각은 다시 넣음) − 잔디, 운동장, 주차장, 물, 주거지, 바위
         − 건물(둘레 5m) − 모든 길(차도 폭+4m, 오솔길 폭+2m). 근경 나무 자리, index 나무 솎기에 쓴다.
   edge: 숲 가장자리(건물, 차도, 숲 아닌 면)까지 거리(m). 오솔길은 가장자리로 치지 않는다(산속 등산로마다 띠가 생기지 않게). */
const M={};
function buildMask(D,hAt,BASE){if(M.ok)return M;const t0=performance.now();
  const [X0,Z0,X1,Z1]=D.bounds,CS=4,W=Math.ceil((X1-X0)/CS),H=Math.ceil((Z1-Z0)/CS);Object.assign(M,{X0,Z0,X1,Z1,CS,W,H});
  const mk=()=>{const c=document.createElement("canvas");c.width=W;c.height=H;return c;};
  const X=x=>(x-X0)/CS,Z=z=>(z-Z0)/CS;
  const RW={trunk:12,trunk_link:8,primary:11,primary_link:7,secondary:10,secondary_link:7,tertiary:9,residential:7,living_street:6,unclassified:6,service:5,pedestrian:5,footway:2.6,path:2.2,track:3,cycleway:2.4,steps:3,construction:4};
  const CAR=/trunk|primary|secondary|tertiary|residential|living|unclassified|service|pedestrian|construction/;
  const NOTF=/^(grass|park|garden|meadow|village_green|pitch|parking|parking_space|water|swimming_pool|construction|sand|track|stadium|residential|school|industrial|bare_rock|rock|place_of_worship|kindergarten|religious|government|brownfield|playground)$/;
  const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=(p[j][0]+p[i][0])*(p[j][1]-p[i][1]);return Math.abs(s/2);};
  function draw(g,withPaths){
    // 해발 비탈(가장 바닥)
    const img=g.createImageData(W,H),d=img.data;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const e=hAt(X0+(i+.5)*CS,Z0+(j+.5)*CS)+BASE;const v=e>125?Math.min(0.85,(e-125)/80):0;const k=(j*W+i)*4;d[k]=d[k+1]=d[k+2]=v*255;d[k+3]=255;}
    g.putImageData(img,0,0);
    const poly=p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();};
    g.fillStyle="#999";for(const a of D.a)if(/^(scrub|shrubbery)$/.test(a.t))poly(a.p);
    g.fillStyle="#fff";for(const a of D.a)if(/^(wood|forest)$/.test(a.t))poly(a.p);
    g.fillStyle="#000";if(D.campus)for(const ring of D.campus)poly(ring);
    g.fillStyle="#fff";for(const a of D.a)if(/^(wood|forest)$/.test(a.t)&&area(a.p)<4e5)poly(a.p);// 캠퍼스 안 작은 숲 조각
    g.fillStyle="#000";for(const a of D.a)if(NOTF.test(a.t))poly(a.p);
    try{const SP=window.SportsPads;if(SP&&SP.pads)for(const p of SP.pads)if(p.P)poly(p.P);}catch(e){}
    g.lineJoin="round";g.lineCap="round";g.strokeStyle="#000";g.lineWidth=10/CS;for(const b of D.b){g.beginPath();b.p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();g.stroke();}
    for(const r of D.r){if(r.tu)continue;const car=CAR.test(r.t);if(!car&&!withPaths)continue;g.lineWidth=((RW[r.t]||3)+(car?4:2))/CS;g.beginPath();r.p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke();}
    const id=g.getImageData(0,0,W,H).data,o=new Uint8Array(W*H);for(let i=0;i<W*H;i++)o[i]=id[i*4];return o;}
  const ca=mk(),cb=mk();const A=draw(ca.getContext("2d"),false),Bm=draw(cb.getContext("2d"),true);
  // 가장자리 거리: A 에서 밀도 0.35 미만을 0 으로 두고 두 번 훑는 근사 거리(칸 단위 → m)
  const N=W*H,E=new Float32Array(N);for(let i=0;i<N;i++)E[i]=A[i]<90?0:1e6;const D1=CS,D2=CS*1.4142;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;let v=E[k];if(!v)continue;if(i>0)v=Math.min(v,E[k-1]+D1);if(j>0){v=Math.min(v,E[k-W]+D1);if(i>0)v=Math.min(v,E[k-W-1]+D2);if(i<W-1)v=Math.min(v,E[k-W+1]+D2);}E[k]=v;}
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=E[k];if(!v)continue;if(i<W-1)v=Math.min(v,E[k+1]+D1);if(j<H-1){v=Math.min(v,E[k+W]+D1);if(i<W-1)v=Math.min(v,E[k+W+1]+D2);if(i>0)v=Math.min(v,E[k+W-1]+D2);}E[k]=v;}
  const EG=new Uint8Array(N);for(let i=0;i<N;i++)EG[i]=Math.min(255,E[i]);// m, 255 = 255m 이상
  // 길까지 거리(m): 차도, 인도, 계단, 보행로(산속 오솔길 path, track 은 빼서 산 안쪽에 나무 줄이 생기지 않게). 3D 나무는 이 띠에만.
  const cr=mk(),gr=cr.getContext("2d");gr.fillStyle="#000";gr.fillRect(0,0,W,H);gr.strokeStyle="#fff";gr.lineCap="round";gr.lineJoin="round";
  for(const r of D.r){if(r.tu||/^(path|track)$/.test(r.t))continue;gr.lineWidth=Math.max(1,(RW[r.t]||3)/CS);gr.beginPath();r.p.forEach((q,i)=>i?gr.lineTo(X(q[0]),Z(q[1])):gr.moveTo(X(q[0]),Z(q[1])));gr.stroke();}
  const rd=gr.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)E[i]=rd[i*4]>60?0:1e6;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;let v=E[k];if(!v)continue;if(i>0)v=Math.min(v,E[k-1]+D1);if(j>0){v=Math.min(v,E[k-W]+D1);if(i>0)v=Math.min(v,E[k-W-1]+D2);if(i<W-1)v=Math.min(v,E[k-W+1]+D2);}E[k]=v;}
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){const k=j*W+i;let v=E[k];if(!v)continue;if(i<W-1)v=Math.min(v,E[k+1]+D1);if(j<H-1){v=Math.min(v,E[k+W]+D1);if(i<W-1)v=Math.min(v,E[k+W+1]+D2);if(i>0)v=Math.min(v,E[k+W-1]+D2);}E[k]=v;}
  const RDm=new Uint8Array(N);for(let i=0;i<N;i++)RDm[i]=Math.min(255,E[i]);
  // 캠퍼스 안(경계 고리 안): 밝은 숲 색, 비탈 나무 더 심기(사용자 2026-11-29 "학교 내부 산이 너무 까만 느낌")
  {const cc=mk(),gc=cc.getContext("2d");gc.fillStyle="#000";gc.fillRect(0,0,W,H);gc.fillStyle="#fff";if(D.campus)for(const ring of D.campus){gc.beginPath();ring.forEach((q,i)=>i?gc.lineTo(X(q[0]),Z(q[1])):gc.moveTo(X(q[0]),Z(q[1])));gc.closePath();gc.fill();}
   const cd=gc.getImageData(0,0,W,H).data,CMm=new Uint8Array(N);for(let i=0;i<N;i++)CMm[i]=cd[i*4];M.camp=CMm;M.campCanvas=cc;}
  M.dens=Bm;M.edge=EG;M.road=RDm;M.ok=true;M.ms=Math.round(performance.now()-t0);return M;}
const mIdx=(x,z)=>{const i=Math.floor((x-M.X0)/M.CS),j=Math.floor((z-M.Z0)/M.CS);if(i<0||j<0||i>=M.W||j>=M.H)return -1;return j*M.W+i;};
const densAt=(x,z)=>{const k=mIdx(x,z);return k<0?0:M.dens[k]/255;};
const edgeAt=(x,z)=>{const k=mIdx(x,z);return k<0?0:M.edge[k];};
const roadAt=(x,z)=>{const k=mIdx(x,z);return k<0?255:M.road[k];};
const campAt=(x,z)=>{const k=mIdx(x,z);return k<0||!M.camp?0:M.camp[k]/255;};API.campAt=campAt;
API.masks=M;API.densAt=densAt;API.edgeAt=edgeAt;API.roadAt=roadAt;

/* ───────── 2) index.html 숲 나무 솎기: 길가 띠만 오브젝트, 숲 안쪽은 지붕 셰이더가 맡는다 ─────────
   (사용자 2026-11-29: "산은 텍스쳐로 나무가 많은거처럼 하게 하고, 길에 있는 나무만 object로")
   공원, 잔디의 드문 나무(밀도 < 0.5)는 그대로, 숲 나무는 길까지 ROADBAND m 안의 것만 길에서 가까운 순으로 남긴다.
   details.js 계절 색이 'instanceColor 있는 InstancedMesh 중 개수 가장 많은 둘'을 고르므로 종(앞 반, 뒤 반)마다
   roads.js 가로수(최대 900, 낮음 350)와 render.js 근경 복사본 용량보다 많게 MINS 개는 남긴다(모자라면 길에서 가까운 순으로 더). */
const ROADBAND=12;
const NEARCAP=m=>m?420:900;API.nearCap=NEARCAP;
API.thin=function(pts,o){if(GFXOFF)return pts;try{buildMask(o.D,o.hAt,o.BASE);}catch(e){console.warn("[forest] mask",e);return pts;}
  const MINS=MOBILE?460:960;const keep=[],forest=[];
  for(const p of pts){const d=densAt(p[0],p[1]);if(d<0.5){keep.push(p);continue;}forest.push([roadAt(p[0],p[1]),p]);}
  forest.sort((a,b)=>a[0]-b[0]);let nb=0;while(nb<forest.length&&forest[nb][0]<=ROADBAND)nb++;
  const room=Math.max(nb,2*MINS-keep.length);const fk=forest.slice(0,Math.max(0,room));
  const set=new Set(fk.map(f=>f[1]));for(const p of keep)set.add(p);for(const f of forest)if(campAt(f[1][0],f[1][1])>0.5)set.add(f[1]);const out=pts.filter(p=>set.has(p));// 원래 순서(종 배분) 유지
  // 캠퍼스 안 숲 비탈(밀도 0.5 이상, 길에서 4m, 건물 둘레는 마스크가 이미 뺌)에 격자+해시로 더 심는다. 휴대폰은 절반
  const ADD=MOBILE?700:1400,CSx=MOBILE?9:6.5;let added=0;const cand=[];
  for(let z=M.Z0;z<M.Z1;z+=CSx)for(let x=M.X0;x<M.X1;x+=CSx){const gx=Math.round(x/CSx),gz=Math.round(z/CSx);const h=h32(gx,gz,31);const px=x+((h&255)/256-0.5)*CSx*0.8,pz=z+(((h>>>8)&255)/256-0.5)*CSx*0.8;
    if(campAt(px,pz)<0.5||densAt(px,pz)<0.5||roadAt(px,pz)<4)continue;cand.push([((h>>>16)&65535),px,pz]);}
  cand.sort((a,b)=>a[0]-b[0]);for(const c of cand){if(added>=ADD)break;out.push([c[1],c[2]]);added++;}
  ST.thin={before:pts.length,after:out.length,campusAdded:added,park:keep.length,forestKept:fk.length,roadBand:nb,forestDropped:forest.length-fk.length,roadMax:fk.length?fk[fk.length-1][0]:0,maskMs:M.ms};return out;};

/* ───────── 3) 근경 고리: render.js impTick 이 원래 나무를 복사한 뒤 남은 칸을 채운다 ───────── */
const OFFS={};function offsets(t){if(OFFS[t])return OFFS[t];const P=TIER[t],r=Math.ceil(P.ring/P.cell),a=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)*P.cell;if(d<=P.ring+P.cell)a.push([i,j,d]);}a.sort((p,q)=>p[2]-q[2]);return OFFS[t]=a;}
function h32(a,b,c){let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return (h^(h>>>16))>>>0;}
const PAL={spring:["#ffd1e0","#ffc2d6","#fbe3ec","#f7a8c4"],autumn:["#e2742b","#c9471f","#f0b32f","#a8551e","#d98c2b"]};// details.js 와 같은 값
const _c=new T.Color(),_c2=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_p=new T.Vector3(),_s=new T.Vector3(),_y=new T.Vector3(0,1,0);
function seaTint(c,pine,i,r,s){if(pine){if(s==="winter")c.lerp(_c2.set("#f2f6fa"),r<0.7?0.55:0.25);else if(s==="autumn")c.lerp(_c2.set("#6b6a2a"),0.12);return;}
  if(s==="spring"&&r<0.025)c.lerp(_c2.set(PAL.spring[i%4]),0.85);else if(s==="spring")c.lerp(_c2.set("#9fd36a"),0.3);
  else if(s==="autumn"&&r<0.82)c.lerp(_c2.set(PAL.autumn[i%5]),0.78);else if(s==="winter")c.lerp(_c2.set(r<0.6?"#eef3f7":"#8a7a68"),r<0.6?0.7:0.55);}
const PINEH=new WeakMap();function isPine(geo){if(PINEH.has(geo))return PINEH.get(geo);
  geo.computeBoundingBox();const h=geo.boundingBox.max.y-geo.boundingBox.min.y,v=h>7.8;PINEH.set(geo,v);return v;}// Kenney 침엽 8.5m, 활엽 7m (index.html upgradeTrees)
let DIRTY=true,LASTSEA="",LASTTIER="";
API.dirty=()=>{const s=season(),t=tierNow();if(s!==LASTSEA||t!==LASTTIER)DIRTY=true;return DIRTY;};
API.fillNear=function(geo,dm,dc,n,cap,cx,cz,idx){if(!M.ok||!TIER[tierNow()].band){ST.ring[idx?1:0]=0;LASTSEA=season();LASTTIER=tierNow();if(idx>0)DIRTY=false;return n;}const G=window.__g,RD=window.Roads;if(!G)return n;const t0=performance.now();
  const t=tierNow(),P=TIER[t],sea=season(),pine=isPine(geo);LASTSEA=sea;LASTTIER=t;if(idx>0)DIRTY=false;
  const blk=RD&&RD.ready&&!RD.error&&RD.blocked?RD.blocked:null,cs=P.cell,gx0=Math.round(cx/cs),gz0=Math.round(cz/cs),n0=n;
  for(const o of offsets(t)){if(n>=cap)break;const gx=gx0+o[0],gz=gz0+o[1];const h=h32(gx,gz,7);const hp=(h&1023)/1024;
    if((hp<0.36)!==pine)continue;// 침엽 36%, 활엽 64%
    const x=(gx+((h>>>10)&255)/256-0.5)*cs,z=(gz+((h>>>18)&255)/256-0.5)*cs;const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>P.ring)continue;
    const den=densAt(x,z),rdd=roadAt(x,z);const h2=h32(gx,gz,11);if(den<0.5||rdd>P.band||(h2&1023)/1024>den*P.fill*(1-rdd/(P.band+4)))continue;// 길가 숲 띠만
    if(blk&&blk(x,z,1.3))continue;if(G.buildingAt&&G.buildingAt(x,z,2.5))continue;
    const r1=((h2>>>10)&1023)/1024,r2=((h2>>>20)&1023)/1024,r3=(h32(gx,gz,23)&1023)/1024;
    const sc=0.72+r1*0.62;_s.set(sc,sc*(0.85+r2*0.45),sc);_q.setFromAxisAngle(_y,r3*6.283);_p.set(x,G.hAt(x,z)-0.2,z);_m.compose(_p,_q,_s);_m.toArray(dm,n*16);
    _c.setHSL(0.25+r2*0.06,0.2,0.85+r1*0.15);seaTint(_c,pine,gx*7+gz,r3,sea);dc[n*3]=_c.r;dc[n*3+1]=_c.g;dc[n*3+2]=_c.b;n++;}
  ST.ring[idx?1:0]=n-n0;ST.fills++;ST.ringMs=Math.round((performance.now()-t0)*10)/10;return n;};

/* ───────── 4) 숲 지붕(지형 셰이더) ───────── */
const CAN={tex:null,U:null,mat:null,fn:null};
// 구름 띠 세기: 맑음 0.35(옅은 띠), 비 0.85, 폭우 1. 바뀌면 천천히 따라감
const WXF={rain:false,heavy:false,k:0.12};addEventListener("gwanak:weather",e=>{const d=e.detail||{};WXF.rain=!!d.rain;WXF.heavy=!!d.heavy;});
function cloudK(){const t=WXF.heavy?1:WXF.rain?0.85:0.12;WXF.k+=(t-WXF.k)*0.01;return WXF.k;}
const SEA_CAN={// [밝은 활엽(연두), 짙은 활엽, 강조(꽃, 단풍), 침엽, 강조 비율, 앙상(겨울 회갈색) 0~1, 눈]
  spring:["#7d9c58","#3a5f37","#d9c3c9",  "#2c4630",0.02,0,0],
  summer:["#6c8848","#2c4829","#87a05c",  "#283f2d",0.12,0,0],
  autumn:["#998052","#5d4a33","#b3603d",  "#34502e",0.32,0,0],// 15회차: 가까운 비탈이 아직 주황이라 채도 한 단계 더(갈색 참나무 숲에 붉은 점)
 // 13회차: 산 전체가 주황 융단처럼 보여 채도를 낮춤(실제 관악산 가을은 신갈나무 적갈색에 소나무 초록, 단풍 붉은 점)
  winter:["#8a7c6a","#6f6455","#9a8e7e",  "#2f452c",0.1,1,0.55]};
/* 마스크 텍스처 하나(8m 칸 RGBA8): R 지붕 색 무게, G 들어 올림 무게, B 지형 곡률(128 = 평평, 밝음 = 능선, 어두움 = 골짜기),
   A 화강암 노출 무게(높고 가파른 곳 + OSM bare_rock/rock 면). 참고 사진(공대 뒤 관악산, 윗공대 항공): 빽빽한 혼합림 얼룩,
   골짜기 어둡고 능선 밝음, 위쪽 비탈에 길쭉한 회백색 바위 패치, 중턱에 걸린 구름. */
function canopyTex(R){const W2=Math.ceil(M.W/2),H2=Math.ceil(M.H/2),ch=4,a=new Uint8Array(W2*H2*ch),G=window.__g,hAt=G.hAt,BASE=G.BASE||40,C2=M.CS*2;
  const rc=document.createElement("canvas");rc.width=W2;rc.height=H2;const g=rc.getContext("2d");g.fillStyle="#fff";
  for(const ar of G.D.a)if(/^(bare_rock|rock|cliff|scree)$/.test(ar.t)){g.beginPath();ar.p.forEach((q,i)=>{const x=(q[0]-M.X0)/C2,z=(q[1]-M.Z0)/C2;i?g.lineTo(x,z):g.moveTo(x,z);});g.closePath();g.fill();}
  const rp=g.getImageData(0,0,W2,H2).data;
  for(let j=0;j<H2;j++)for(let i=0;i<W2;i++){let r=0,gg=0,n=0;for(let b=0;b<2;b++)for(let c=0;c<2;c++){const ii=Math.min(M.W-1,i*2+c),jj=Math.min(M.H-1,j*2+b),k=jj*M.W+ii;const dd=M.dens[k];r+=dd;gg+=dd*sstep(12,40,M.edge[k]);n++;}
    const x=M.X0+(i+.5)*C2,z=M.Z0+(j+.5)*C2,h0=hAt(x,z),S=28;
    const lap=(hAt(x+S,z)+hAt(x-S,z)+hAt(x,z+S)+hAt(x,z-S))/4-h0;// + 골짜기, − 능선
    const gx=(hAt(x+12,z)-hAt(x-12,z))/24,gz=(hAt(x,z+12)-hAt(x,z-12))/24,sl=Math.hypot(gx,gz),e=h0+BASE;
    const nat=r/n/255,poly=rp[(j*W2+i)*4]/255;
    const rock=Math.max(poly,Math.min(1,nat*1.4)*Math.min(1,sstep(0.38,0.85,sl)*sstep(250,380,e)+sstep(400,480,e)*0.7));
    const k=(j*W2+i)*ch;a[k]=r/n;a[k+1]=gg/n*(1-rock*0.8);a[k+2]=Math.max(0,Math.min(255,128-lap*14));a[k+3]=rock*255;}
  const tx=new T.DataTexture(a,W2,H2,T.RGBAFormat,T.UnsignedByteType);tx.minFilter=T.LinearFilter;tx.magFilter=T.LinearFilter;tx.generateMipmaps=false;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;tx.needsUpdate=true;
  // 캠퍼스 무게 텍스처(같은 칸, 경계를 3칸 흐리게): 지형 정점 셰이더가 읽어 캠퍼스 안 숲을 밝게
  {const c2=document.createElement("canvas");c2.width=W2;c2.height=H2;const g2=c2.getContext("2d");g2.fillStyle="#000";g2.fillRect(0,0,W2,H2);try{g2.filter="blur(3px)";}catch(e){}if(M.campCanvas)g2.drawImage(M.campCanvas,0,0,W2,H2);
   const cdat=new Uint8Array(g2.getImageData(0,0,W2,H2).data);const ct=new T.DataTexture(cdat,W2,H2,T.RGBAFormat,T.UnsignedByteType);ct.minFilter=ct.magFilter=T.LinearFilter;ct.generateMipmaps=false;ct.needsUpdate=true;CAN.campTex=ct;}
  ST.maskBytes=a.byteLength*2;ST.maskSize=W2+"x"+H2+" RGBA8 x2";return tx;}
const VS_HEAD=`uniform sampler2D gwFM;uniform sampler2D gwFCm;varying float vGwCm;uniform vec4 gwFB;uniform vec4 gwFCam;uniform vec4 gwFL;varying vec4 vGwFM;varying vec4 vGwFW;\n`;
const VS_BODY=`
{ vec4 gwW4 = modelMatrix * vec4( transformed, 1.0 );
  vec4 gwM = texture2D( gwFM, ( gwW4.xz - gwFB.xy ) * gwFB.zw );
  float gwD = distance( gwW4.xz, gwFCam.xy );
  float gwL = gwM.g * smoothstep( gwFCam.z, gwFCam.w, gwD ) * gwFL.x;
  transformed.y += gwL; vGwFM = gwM; vGwCm = texture2D( gwFCm, ( gwW4.xz - gwFB.xy ) * gwFB.zw ).r; vGwFW = vec4( gwW4.x, gwL, gwW4.z, gwW4.y + gwL ); }`;
// 중턱 구름 띠(지형, 원경 능선 띠가 같이 씀): 세계 높이 band 안에서 흐르는 잡음, 카메라에서 멀수록 짙게. gwFL.y 시간, gwFL.z 세기(맑음 낮음, 비 짙음)
const CLOUD_FN=`
float gwCloud( vec2 p, float y, float d, float t, float k ){
  float n = gwFVN( p * 0.004 + vec2( t * 0.004, t * 0.0015 ) ) * 0.6 + gwFVN( p * 0.011 - vec2( t * 0.006, 0.0 ) ) * 0.4;
  float band = smoothstep( 190.0, 280.0, y ) * ( 1.0 - smoothstep( 330.0, 430.0, y ) );
  return clamp( band * smoothstep( 0.35, 0.75, n ) * smoothstep( 180.0, 700.0, d ) * k, 0.0, 0.92 ); }
`;
const NOISE=`vec2 gwFH2( vec2 p ){ p = vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ); return fract( sin( p ) * 43758.5453 ); }
float gwFVN( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( gwFH2( i ).x, gwFH2( i + vec2( 1.0, 0.0 ) ).x, f.x ), mix( gwFH2( i + vec2( 0.0, 1.0 ) ).x, gwFH2( i + vec2( 1.0, 1.0 ) ).x, f.x ), f.y ); }
`;
/* 실사 타일(2026-11-29 사용자: "관악산 텍스쳐 좋긴 한데, 실제 산 사진 가져와서 해.. 자연스럽게 해줘.")
   gwFT 숲 지붕 사진 타일(드론 수직 사진, CC0), gwFR 화강암 노두 타일(항공 스캔, CC0). 출처 tex/SOURCES.md.
   gwFX: x 사진 무게(로드 전 0 → 지금 절차 셰이더 그대로, 로드 뒤 1초에 걸쳐 1), y 화강암 무게, z, w 숲 타일 두 크기(1/m).
   gwFY: x, y 화강암 타일 두 크기(1/m). 사진은 '세부 비율'로만 쓴다: 사진 / 사진 평균(GW_TM) 을 계절, 얼룩 색에 곱해서
   계절 색, 곡률, 골짜기 그늘은 그대로 두고 잎 덩어리, 틈 그늘만 사진에서 온다. */
const TEXU={gwFT:{value:null},gwFR:{value:null},gwFX:{value:new T.Vector4(0,0,1/52,1/29)},gwFY:{value:new T.Vector4(1/70,1/33,0,0)}};
// 사진 타일의 선형 평균색(tools 없이 만든 값, tex/canopy.jpg 를 바꾸면 같이 바꾼다)
const GW_TM="vec3( 0.085, 0.126, 0.053 )";
const TEX_FN=`uniform sampler2D gwFT;uniform sampler2D gwFR;uniform vec4 gwFX;uniform vec4 gwFY;
vec3 gwPhoto( vec2 p ){ vec3 a = texture2D( gwFT, p * gwFX.z ).rgb;
#if GW_FQ > 0
  vec3 b = texture2D( gwFT, p * gwFX.w + vec2( 0.37, 0.61 ) ).rgb;
  a = mix( a, b, smoothstep( 0.35, 0.65, gwFVN( p * 0.011 + 5.3 ) ) );
#endif
  vec3 r = min( pow( a, vec3( 2.2 ) ) / ${GW_TM}, vec3( 3.0 ) );
  return mix( vec3( dot( r, vec3( 0.3, 0.59, 0.11 ) ) ), r, 0.35 ); }
vec4 gwGranite( vec2 p ){ vec3 a = texture2D( gwFR, p * gwFY.x ).rgb;
#if GW_FQ > 0
  a = mix( a, texture2D( gwFR, p * gwFY.y + vec2( 0.21, 0.73 ) ).rgb, smoothstep( 0.4, 0.6, gwFVN( p * 0.017 + 1.7 ) ) );
#endif
  return vec4( pow( a, vec3( 2.2 ) ), smoothstep( 0.3, 0.6, dot( a, vec3( 0.333 ) ) ) ); }
`;
// 대기 원근(지형, 원경 띠 공통): 멀수록 푸르스름하게 바래고, 맑은 날(구름 세기 낮음)은 안개를 조금 걷어 능선 바위가 또렷하게.
// render.js 안개 조각(main 안 gwFC, fogFactor)이 있으면 그 안개색 기준, 없으면 fogColor. gwPreFog 는 안개 전 색.
const AP_FN=(dist,k)=>`
{ float gwAd = ${dist}; float gwClr = 1.0 - smoothstep( 0.4, 0.8, ${k} );
#ifdef GW_RFOG
  vec3 gwHz = gwFC;
#else
  vec3 gwHz = fogColor;
#endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, gwPreFog, fogFactor * 0.22 * gwClr * smoothstep( 250.0, 1100.0, gwAd ) );
  float gwAp = smoothstep( 400.0, 3500.0, gwAd ) * ( 0.34 - 0.08 * gwClr );
  float gwLu = dot( gl_FragColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
  vec3 gwBl = mix( vec3( gwLu ), gwHz * vec3( 0.80, 0.92, 1.10 ), 0.55 );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, gwBl, gwAp ); }
`;
const FOG_PRE="#ifdef USE_FOG\nvec3 gwPreFog = gl_FragColor.rgb;\n#endif\n";
const fsDefs=()=>"#define GW_FQ "+(TIER[tierNow()].q)+"\n"+((T.ShaderChunk.fog_fragment||"").indexOf("gwFC")>=0?"#define GW_RFOG 1\n":"");
/* 사진 타일 지연 로딩: 지형 셰이더가 붙고 몇 초 뒤(첫 화면 내려받기에 끼지 않게). 낮음은 256 숲 타일 하나만(화강암 없음, 한 크기),
   보통, 높음은 512 숲 + 512 화강암, 두 크기 섞기. 품질이 바뀌면 맞는 것으로 바꾸고 예전 것은 dispose. 실패하면 절차 셰이더 그대로. */
const PLACE=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1,T.RGBAFormat);PLACE.needsUpdate=true;TEXU.gwFT.value=PLACE;TEXU.gwFR.value=PLACE;
const FT={key:"",busy:"",gr:null,grBusy:false,t0:0,g0:0,start:0,err:0,bytes:0};
function texLoad(url,cb){new T.TextureLoader().load(url,t=>{const R=window.__g&&__g.renderer,lo=tierNow()==="low";
    t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=Math.min(R&&R.capabilities?R.capabilities.getMaxAnisotropy():1,lo?2:8);t.needsUpdate=true;cb(t);},undefined,()=>{FT.err++;cb(null);});}
const texPx=t=>t&&t.image?t.image.width*t.image.height*4*4/3:0;
function texTick(){if(!FT.start||performance.now()<FT.start)return;const lo=tierNow()==="low",key=lo?"tex/canopy-256.jpg":"tex/canopy.jpg";
  if(FT.key!==key&&FT.busy!==key&&FT.err<4){FT.busy=key;texLoad(key,t=>{if(FT.busy===key)FT.busy="";if(!t)return;const old=TEXU.gwFT.value;TEXU.gwFT.value=t;FT.key=key;if(!FT.t0)FT.t0=performance.now();if(old&&old!==PLACE)old.dispose();
    TEXU.gwFX.value.z=lo?1/40:1/52;ST.tex=key;});}
  if(!lo&&!FT.gr&&!FT.grBusy&&FT.err<4){FT.grBusy=true;texLoad("tex/granite.jpg",t=>{FT.grBusy=false;if(!t)return;if(tierNow()==="low"){t.dispose();return;}FT.gr=t;TEXU.gwFR.value=t;FT.g0=performance.now();});}
  if(lo&&FT.gr){TEXU.gwFR.value=PLACE;FT.gr.dispose();FT.gr=null;FT.g0=0;TEXU.gwFX.value.y=0;}
  ST.texGpuKB=Math.round((texPx(FT.key?TEXU.gwFT.value:null)+texPx(FT.gr))/1024);}
// 매 프레임: 로드 뒤 1.2초에 걸쳐 사진 무게를 올린다(갑자기 바뀌지 않게)
function texFade(){const n=performance.now();TEXU.gwFX.value.x=FT.t0?Math.min(1,(n-FT.t0)/1200):0;TEXU.gwFX.value.y=FT.gr&&FT.g0?Math.min(1,(n-FT.g0)/1200):0;}
const FS_HEAD=`varying float vGwCm;uniform vec4 gwFCam;uniform vec4 gwFL;uniform vec3 gwCa;uniform vec3 gwCb;uniform vec3 gwCc;uniform vec3 gwCp;uniform vec4 gwFS;varying vec4 vGwFM;varying vec4 vGwFW;
`+NOISE+CLOUD_FN+TEX_FN+`float gwCanK = 0.0; float gwCanNW = 0.85; vec3 gwCanN = vec3( 0.0, 1.0, 0.0 );
`;
// 수관: 4.6m 세포의 가장 가까운 점까지 거리로 둥근 지붕(가짜 노멀), 틈 그늘, 세포마다 색(침엽, 활엽, 강조), 큰 얼룩(연두~짙은 녹색),
// 곡률로 골짜기 어둡게, 능선 밝게, 바위 노출(A)은 잡음으로 길쭉한 패치. 낮음(GW_FQ 0)은 값 잡음만
const FS_COLOR=`
{ vec3 gwS = pow( max( sampledDiffuseColor.rgb, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) );
  float gwGreen = smoothstep( 0.0, 0.06, gwS.g - max( gwS.r, gwS.b ) * 0.97 );
  float gwD = distance( vGwFW.xz, gwFCam.xy );
  vec2 gwP = vGwFW.xz;
  float gwCurv = ( vGwFM.b - 0.5 ) * 2.0; // + 능선, − 골짜기
  gwCanK = clamp( vGwFM.r * 1.25 - 0.15, 0.0, 1.0 ) * gwGreen;
  // 바위: 비탈 아래로 길쭉한(이방성) 잡음 패치, 높을수록, 가파를수록 넓게
  float gwRockN = gwFVN( gwP * vec2( 0.045, 0.02 ) ) * 0.55 + gwFVN( gwP * vec2( 0.02, 0.05 ) + 3.1 ) * 0.3 + gwFVN( gwP * 0.17 ) * 0.15;
  float gwRock = smoothstep( 1.02 - vGwFM.a * 0.75, 1.1 - vGwFM.a * 0.75, gwRockN + gwCurv * 0.12 ) * step( 0.02, vGwFM.a );
  // 사진 타일은 uniform 조건에서만 읽는다(수관 마스크 조건 안에서 읽으면 가장자리 밉맵이 깨질 수 있음)
  vec3 gwPhD = vec3( 1.0 );
  if ( gwFX.x > 0.001 ) gwPhD = gwPhoto( gwP );
  if ( gwCanK > 0.001 ) {
    float gwStand = gwFVN( gwP * 0.018 ) * 0.6 + gwFVN( gwP * 0.071 ) * 0.4;
    float gwFar = smoothstep( 900.0, 2600.0, gwD );
    float gwPh = gwFX.x; // 사진 타일 무게(로드 전 0)
    vec3 gwCol; float gwAO = 1.0; float gwSel = gwFVN( gwP * 0.085 );
    if ( gwPh < 0.999 ) {
#if GW_FQ > 0
    vec2 gwQ = gwP / 4.6, gwI = floor( gwQ ), gwF = fract( gwQ ); float gwF1 = 8.0, gwF2 = 8.0; vec2 gwRel = vec2( 0.0 ), gwId = vec2( 0.0 );
    for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) { vec2 o = vec2( float( i ), float( j ) ); vec2 h = gwFH2( gwI + o ); vec2 r = o + 0.15 + h * 0.7 - gwF; float d = dot( r, r );
      if ( d < gwF1 ) { gwF2 = gwF1; gwF1 = d; gwRel = r; gwId = h; } else if ( d < gwF2 ) gwF2 = d; }
    float gwR = 0.62 + gwId.y * 0.25; float gwDome = clamp( 1.0 - gwF1 / ( gwR * gwR ), 0.0, 1.0 );
    gwAO = mix( 0.55, 1.0, smoothstep( 0.0, 0.55, gwDome ) ) * mix( 0.78, 1.0, smoothstep( 0.0, 0.25, sqrt( gwF2 ) - sqrt( gwF1 ) ) );
    gwAO = mix( gwAO, 0.82, smoothstep( 250.0, 700.0, gwD ) ); // 멀면 세포가 화소보다 작아 반짝임 → 평균
    gwCanN = normalize( vec3( -gwRel.x * 1.1, sqrt( max( gwDome, 0.05 ) ) * 1.3, -gwRel.y * 1.1 ) );
    if ( gwPh < 0.5 ) gwSel = gwId.x;
#else
    if ( gwPh < 0.5 ) gwSel = gwFVN( gwP * 0.21 ); gwAO = 0.7 + 0.3 * gwFVN( gwP * 0.43 + 7.0 );
#endif
    }
    gwAO = mix( gwAO, 1.0, gwPh ); gwAO = mix( gwAO, 1.0, 0.35 * vGwCm * gwFS.w ); // 캠퍼스 안: 틈 그늘 옅게
    gwCanNW = 0.85 * ( 1.0 - gwPh ); // 사진일 땐 지형 노멀 그대로(비탈 명암이 산 모양을 만든다), 잎 그늘은 사진에서
    float gwPine = step( gwSel, 0.18 + 0.25 * smoothstep( 0.45, 0.8, gwStand ) );
    float gwAcc = step( 1.0 - gwFS.x * ( 0.6 + gwStand * 0.8 ), fract( gwSel * 7.13 ) );
    if ( gwPh > 0.5 ) { // 사진: 침엽은 부드러운 섞임, 강조색은 군락(봄 꽃 2% 안팎)
      gwPine = 0.65 * smoothstep( 0.62, 0.42, gwFVN( gwP * 0.11 + 2.3 ) + 0.2 * ( gwStand - 0.5 ) );
      gwAcc = smoothstep( 0.86 - gwFS.x * 0.5, 0.9 - gwFS.x * 0.5, gwFVN( gwP * 0.035 + 9.1 ) ); }
    // 큰 얼룩: 연두 무리와 짙은 무리(수십 m) + 세포마다 흔들림
    float gwBlob = smoothstep( 0.3, 0.75, gwStand * 0.75 + fract( gwSel * 3.7 ) * 0.25 );
    vec3 gwBroad = mix( mix( gwCb, gwCa, 0.18 + gwBlob * 0.55 ), gwCc, gwAcc );
    gwCol = mix( gwBroad, gwCp, gwPine );
    vec3 gwAvg = mix( mix( gwCb, gwCa, 0.25 + 0.5 * gwStand ), gwCp, 0.3 ) * 0.85;
    gwCol = mix( gwCol * gwAO, gwAvg, gwFar * mix( 0.7, 0.3, gwPh ) );
    gwCol *= clamp( 1.0 + gwCurv * 0.7, 0.55, 1.3 ); // 골짜기 어둡게, 능선 밝게
    { float gwCm = clamp( vGwCm * 1.3, 0.0, 1.0 ) * gwFS.w; // 캠퍼스 안 숲: 밝고 생기 있게(사용자 2026-11-29 "학교 내부 산이 너무 까만 느낌")
      gwCol = mix( gwCol, mix( gwCol, mix( gwCa, gwCb, 0.3 ), 0.3 ) * vec3( 1.04, 1.07, 1.0 ), gwCm ); // 계절 색 이중 선형화를 고친 뒤(2026-11-30) 보정은 조금만
      float gwLu = dot( gwCol, vec3( 0.3, 0.59, 0.11 ) ); gwCol = mix( vec3( gwLu ), gwCol, mix( 0.8, 0.86, gwCm ) ); // 형광 초록 줄이기(QA 2026-11-29), 캠퍼스는 채도 조금 회복
      gwCol = mix( gwCol, mix( vec3( gwLu ), gwCol, 0.55 ) * vec3( 0.93, 0.99, 1.08 ), smoothstep( 300.0, 1600.0, gwD ) * 0.45 ); }
    // 발밑(카메라 18m 안)만 조금 숲 바닥(낙엽, 그늘) 쪽으로. 숲 안쪽은 가까이서도 지붕 무늬 그대로(나무 오브젝트 없음)
    float gwNear = 0.4 * ( 1.0 - smoothstep( 4.0, 18.0, gwD ) );
    vec3 gwFloor = mix( diffuseColor.rgb * vec3( 0.78, 0.76, 0.66 ), pow( gwCb, vec3( 2.2 ) ) * 0.7 + vec3( 0.06, 0.045, 0.03 ), 0.5 ) * mix( 1.0, 1.25, vGwCm * gwFS.w );
    // 사진 세부: 평균이 1 인 비율이라 계절, 얼룩 색은 유지. 사진의 노란 잎 끝, 검은 틈이 그대로 산다
    vec3 gwPhS = mix( vec3( dot( gwPhD, vec3( 0.333 ) ) ), gwPhD, 0.7 );
    vec3 gwLin = pow( gwCol, vec3( 2.2 ) ) * mix( vec3( 1.0 ), gwPhS, gwPh );
    // 겨울 눈: 위를 향한 면(사진일 땐 밝은 수관 끝), 침엽 아닌 곳에
    float gwUp = mix( smoothstep( 0.55, 0.95, gwCanN.y ), smoothstep( 0.9, 1.7, dot( gwPhD, vec3( 0.33 ) ) ), gwPh );
    gwLin = mix( gwLin, vec3( 0.86, 0.9, 0.95 ), gwFS.z * gwUp * ( 1.0 - gwPine * 0.6 ) * ( 1.0 - gwNear ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( gwLin, gwFloor, gwNear ), gwCanK );
    gwCanK *= 1.0 - gwNear; }
  // 화강암 타일: 패치 테두리를 넓게 잡고 타일의 밝은 판석만 드러나게(어두운 틈은 숲이 비침) → 사진처럼 들쭉날쭉한 노두
  float gwRockW = smoothstep( 0.93 - vGwFM.a * 0.75, 1.1 - vGwFM.a * 0.75, gwRockN + gwCurv * 0.12 ) * step( 0.02, vGwFM.a );
  vec4 gwG = vec4( 0.0 );
  if ( gwFX.y > 0.001 ) { gwG = gwGranite( gwP ); // 조건은 uniform 만(밉맵 미분이 깨지지 않게)
    gwRock = mix( gwRock, clamp( gwRockW * 1.5 - ( 1.0 - gwG.a ) * 0.85, 0.0, 1.0 ), gwFX.y ); }
  if ( gwRock > 0.001 ) {
    // 회백색 화강암: 결(한 방향 줄무늬)과 얼룩, 테두리는 어둡게(수관 그늘)
    float gwGrain = gwFVN( vec2( gwP.x * 0.9 + gwP.y * 0.35, gwP.y * 0.12 ) ) * 0.6 + gwFVN( gwP * 0.6 ) * 0.4;
    vec3 gwRc = mix( vec3( 0.58, 0.55, 0.5 ), vec3( 0.80, 0.77, 0.70 ), gwGrain ) * mix( 0.7, 1.05, smoothstep( 0.0, 0.6, gwRock ) );
    vec3 gwRl = mix( pow( gwRc, vec3( 2.2 ) ), gwG.rgb * 1.15, gwFX.y );
    // 겨울엔 판석 위에도 눈이 조금
    gwRl = mix( gwRl, vec3( 0.86, 0.9, 0.95 ), gwFS.z * 0.35 * smoothstep( 0.5, 0.9, gwG.a ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, gwRl, gwRock );
    gwCanK *= 1.0 - gwRock; } }`;
const FS_NORMAL=`
#if GW_FQ > 0
if ( gwCanK * gwCanNW > 0.001 ) normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( gwCanN, 0.0 ) ).xyz ), gwCanK * gwCanNW ) );
#endif`;
const FS_FOG=`
#ifdef USE_FOG
`+AP_FN("distance( vGwFW.xz, gwFCam.xy )","gwFL.z")+`
{ float gwCl = gwCloud( vGwFW.xz, vGwFW.w, distance( vGwFW.xz, gwFCam.xy ), gwFL.y, gwFL.z );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * 1.12 + vec3( 0.03 ), gwCl ); }
#endif`;
/* 숲 지붕 파내기: 다른 모듈(trails.js 계곡 물줄기, 등산로)이 [x,z,r] 원 목록을 주면 그 둘레의 들어 올림(G)을 0 쪽으로 낮춘다.
   멀리서 볼 때 물과 길이 가짜 지붕 밑에 묻히지 않게. CAN.tex 가 아직 없으면 모아 두었다가 만들 때 적용. */
const CARVE=[];API.carve=function(list){if(list&&list.length)CARVE.push(list);if(CAN.tex)applyCarve();};
function applyCarve(){const tx=CAN.tex;if(!tx||!CARVE.length||!M.ok)return;const a=tx.image.data,W2=tx.image.width,H2=tx.image.height,C2=M.CS*2;
  for(const list of CARVE.splice(0))for(const q of list){const x=q[0],z=q[1],r=q[2]||4,R2=r+C2;
    const i0=Math.max(0,Math.floor((x-R2-M.X0)/C2)),i1=Math.min(W2-1,Math.ceil((x+R2-M.X0)/C2)),j0=Math.max(0,Math.floor((z-R2-M.Z0)/C2)),j1=Math.min(H2-1,Math.ceil((z+R2-M.Z0)/C2));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(M.X0+(i+.5)*C2-x,M.Z0+(j+.5)*C2-z),k=sstep(r,R2+C2*0.5,d),o=(j*W2+i)*4+1;if(k<1)a[o]=Math.min(a[o],Math.round(a[o]*k));}}
  tx.needsUpdate=true;ST.carved=(ST.carved||0)+1;}
function canopyPatch(G){const R=G.renderer;let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||!o.geometry.parameters)return;const p=o.geometry.parameters;if(o.geometry.type==="PlaneGeometry"&&p.width>800&&p.height>800&&o.material&&o.material.map)gm=o;});
  if(!gm)return false;CAN.mesh=gm;const mat=gm.material;if(!CAN.tex){CAN.tex=canopyTex(R);applyCarve();}
  const W2=CAN.tex.image.width,H2=CAN.tex.image.height;
  if(!CAN.U)CAN.U=Object.assign({gwFM:{value:CAN.tex},gwFCm:{value:CAN.campTex},gwFB:{value:new T.Vector4(M.X0,M.Z0,1/(W2*M.CS*2),1/(H2*M.CS*2))},gwFCam:{value:new T.Vector4(0,0,100,200)},gwFL:{value:new T.Vector4(7,0,0,0)},
    gwCa:{value:new T.Color()},gwCb:{value:new T.Color()},gwCc:{value:new T.Color()},gwCp:{value:new T.Color()},gwFS:{value:new T.Vector4()}},TEXU);
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
  const fn=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);Object.assign(sh.uniforms,CAN.U);
    sh.vertexShader=VS_HEAD+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>"+VS_BODY);
    sh.fragmentShader=fsDefs(sh.fragmentShader)+FS_HEAD+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>"+FS_COLOR).replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>"+FS_NORMAL).replace("#include <fog_fragment>",FOG_PRE+"#include <fog_fragment>"+FS_FOG);};
  fn.gwForest=1;mat.onBeforeCompile=fn;const k0=prevKey&&!prevKey.gwForest?prevKey:null;
  const key=function(){return (k0?k0.call(this):"")+"|gwForest"+TIER[tierNow()].q;};key.gwForest=1;mat.customProgramCacheKey=key;mat.needsUpdate=true;CAN.mat=mat;CAN.fn=fn;CAN.q=TIER[tierNow()].q;
  gm.onBeforeRender=function(r,s,cam){CAN.U.gwFCam.value.set(cam.position.x,cam.position.z,22,95);CAN.U.gwFL.value.y=performance.now()/1000;CAN.U.gwFL.value.z=cloudK();{const sk=window.GFX&&GFX._sky;CAN.U.gwFS.value.w=sk?Math.max(0,Math.min(1,sk.day*1.2)):1;}texFade();/* 들어 올림: 카메라 22m 안 0 → 95m 에서 다(플레이어가 지붕 아래 묻히지 않게) */};
  if(!FT.start)FT.start=performance.now()+(navigator.webdriver?500:3000);ST.canopy=true;return true;}
// 계절 색은 셰이더가 sRGB 값으로 보고 pow(2.2)로 선형화한다. three r160 의 Color.set('#..')은 이미 선형으로 바꿔 두므로
// 두 번 어두워져 숲이 거의 까맣게 보였다(호수공원 서쪽 비탈 화소 8,19,6). sRGB 숫자 그대로 넣는다. ?fsrgb=0 이면 예전처럼(비교용)
const CS_RAW=QS.get("fsrgb")==="0"?undefined:T.LinearSRGBColorSpace;
function canopySeason(){if(!CAN.U)return;const s=season(),c=SEA_CAN[s]||SEA_CAN.summer;CAN.U.gwCa.value.setStyle(c[0],CS_RAW);CAN.U.gwCb.value.setStyle(c[1],CS_RAW);CAN.U.gwCc.value.setStyle(c[2],CS_RAW);CAN.U.gwCp.value.setStyle(c[3],CS_RAW);
  // 겨울 활엽은 앙상해 지붕이 낮아 보인다
  CAN.U.gwFS.value.set(c[4],c[5],c[6],0);CAN.U.gwFL.value.x=TIER[tierNow()].lift*(c[5]?0.7:1);}

/* ───────── 5) 지도 밖 산 능선 띠 ─────────
   근거(위경도는 공개 지도, 위키백과 정상 좌표, 높이는 국토지리정보원 표기 기준 대략값): 관악산 연주대 629m(37.4449N 126.9640E),
   관악산 능선 → 팔봉, 삼성산 481m(37.4352N 126.9343E), 호암산 393m(37.4394N 126.9210E), 관악산 북동 능선 → 사당(낮아짐),
   육봉 쪽 동쪽 능선 470m, 우면산 293m, 청계산 618m(먼 남동), 북쪽 멀리 남산 262m, 인왕/북악 ~340m, 북한산 836m, 서쪽 도덕산 ~200m.
   좌표 변환은 campus.json origin(126.951E, 37.462N) 기준 x=동(+), z=남(+). 공개 DEM 을 받지 않고 손으로 정한 실루엣이라
   캠퍼스 가운데(해발 150m 눈높이)에서 본 올려본각만 맞춘다. 띠는 반지름 2700m 에 두고 카메라를 반쯤 따라간다(먼 산 시차 흉내). */
const LL=(lat,lon)=>[(lon-126.951)*88350,(37.462-lat)*110950];
const RIDGES=[// [[lat,lon,해발m],…] 이어진 능선, 폭(m)
  {w:520,p:[[37.4449,126.9640,629],[37.4410,126.9585,560],[37.4378,126.9520,520],[37.4362,126.9440,470],[37.4352,126.9343,481],[37.4372,126.9270,420],[37.4394,126.9210,393],[37.4440,126.9120,250]]},
  {w:480,p:[[37.4449,126.9640,629],[37.4510,126.9700,500],[37.4580,126.9760,400],[37.4650,126.9800,300],[37.4720,126.9830,170]]},
  {w:480,p:[[37.4449,126.9640,629],[37.4410,126.9730,520],[37.4389,126.9800,470],[37.4360,126.9900,380],[37.4330,127.0000,250]]},
  {w:700,p:[[37.4713,127.0049,293],[37.4700,127.0200,280]]},
  {w:1500,p:[[37.4237,127.0414,618],[37.4100,127.0300,540]]},
  {w:1200,p:[[37.5512,126.9882,262]]},{w:2000,p:[[37.5866,126.9580,338],[37.5930,126.9770,342]]},{w:3500,p:[[37.6588,126.9779,836],[37.6900,126.9900,700]]},
  {w:1500,p:[[37.4740,126.8800,200],[37.4600,126.8700,180]]}];
const RIDGE={mesh:null,center:null};
function buildRidge(G){if(RIDGE.mesh)return;const D=G.D,[X0,Z0,X1,Z1]=D.bounds,cx=(X0+X1)/2,cz=(Z0+Z1)/2,BASE=G.BASE||40,EYE=150;RIDGE.center=[cx,cz];
  const pts=[];for(const R_ of RIDGES){const ps=R_.p.map(q=>{const [x,z]=LL(q[0],q[1]);return [x,z,q[2]];});
    if(ps.length===1){pts.push([...ps[0],R_.w]);continue;}for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/150));for(let k=0;k<=n;k++){const t=k/n;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,R_.w]);}}}
  const K=360,RR=2700,tanEl=new Float32Array(K),rock=new Float32Array(K);
  const hk=k=>{let h=Math.imul(k+1,2654435761)>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;return ((h^(h>>>13))>>>0)/4294967296;};
  for(let k=0;k<K;k++){const th=k/K*Math.PI*2,dx=Math.sin(th),dz=-Math.cos(th);let best=0.004+0.003*Math.sin(th*7.3)+0.002*Math.sin(th*17.1);// 먼 도시 지평선
    for(const p of pts){const vx=p[0]-cx,vz=p[1]-cz,d=Math.hypot(vx,vz);if(d<300)continue;let da=Math.atan2(vx,-vz)-th;da=Math.atan2(Math.sin(da),Math.cos(da));const be=Math.atan(p[3]/d);if(Math.abs(da)>=be)continue;
      const a=(p[2]-EYE)/d*Math.pow(1-(da/be)*(da/be),0.75);if(a>best){best=a;}}
    // 작은 기복
    const n=0.012*Math.sin(th*23+1.3)+0.007*Math.sin(th*51+0.4)+0.004*Math.sin(th*97);tanEl[k]=best*(1+n*6)+Math.abs(n)*0.02;
    // 높은 능선은 바위 봉우리: 몇 칸마다 뾰족한 암봉(톱니)과 움푹한 안부로 둥근 실루엣을 깬다
    const crag=sstep(0.06,0.14,best);rock[k]=crag;}
  // 암봉 톱니는 3칸에 걸쳐 부드럽게(한 정점짜리 뾰족 삼각형이 알프스처럼 보이지 않게), 진폭은 몇 %만
  {const dj=new Float32Array(K);for(let k=0;k<K;k++){const r1=hk(k),r2=hk(k+977);dj[k]=r1>0.85?0.035+r2*0.03:r1<0.15?-0.02:(r1-0.5)*0.02;}
   for(let k=0;k<K;k++){const d=(dj[(k+K-1)%K]+2*dj[k]+dj[(k+1)%K])/4;tanEl[k]*=1+rock[k]*d;}}
  // 4줄: 바닥(밖으로 숨김), 산자락, 중턱, 능선
  const pos=[],col=[],idx=[],uvr=[];const cBase=new T.Color("#33452c"),cMid=new T.Color("#3d5233"),cTop=new T.Color("#566b4c"),cRock=new T.Color("#8a8679"),cc=new T.Color();
  const cRock2=new T.Color();
  for(let k=0;k<=K;k++){const kk=k%K,th=kk/K*Math.PI*2,sx=Math.sin(th),sz=-Math.cos(th),te=tanEl[kk];const top=EYE-BASE+te*RR*0.86,rk=rock[kk]*(0.45+0.55*hk(kk+31));
    cRock2.copy(cTop).lerp(cRock,rk);// 봉우리 꼭대기 회백색 바위, 그 아래 숲
    const rows=[[RR-250,-30,cBase,0],[RR-120,Math.max(0,top*0.35-20),cMid,0],[RR,top*(0.8+0.06*rk),cMid.clone().lerp(cRock,rk*0.35),rk*0.35],[RR+120,top,cRock2,rk]];
    // gwUv: 사진 타일 좌표(띠를 따라 m×0.22, 높이 m×0.6: 먼 비탈은 세로로 눌려 보이므로) + 바위 무게
    for(const [r,y,c,rw] of rows){pos.push(sx*r,y,sz*r);cc.copy(c);const v=0.92+0.16*Math.sin(th*41+y*0.01);cc.multiplyScalar(v);col.push(cc.r,cc.g,cc.b);uvr.push(k/K*2*Math.PI*RR*0.22,y*0.6,rw);}}
  for(let k=0;k<K;k++)for(let j=0;j<3;j++){const a=k*4+j,b=(k+1)*4+j;idx.push(a,a+1,b,b,a+1,b+1);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setAttribute("gwUv",new T.Float32BufferAttribute(uvr,3));g.setIndex(idx);g.computeVertexNormals();
  // 안쪽(카메라 쪽)을 보게: 감기 방향이 반대면 노멀을 뒤집는다
  {const n=g.attributes.normal,p=g.attributes.position;let dot=0;for(let i=0;i<n.count;i+=4)dot+=n.getX(i+2)*-p.getX(i+2)+n.getZ(i+2)*-p.getZ(i+2);if(dot<0){for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}g.setIndex(idx);g.computeVertexNormals();}}
  const m=new T.MeshLambertMaterial({vertexColors:true});const RU={value:new T.Vector4()};
  // 원경 띠도 같은 사진 타일(공유 텍스처, 추가 메모리 없음): 숲은 세부 비율을 곱하고, 꼭대기 바위 줄은 화강암 타일의 밝은 판석만
  const RIDGE_COLOR=`
{ if ( gwFX.x > 0.001 ) diffuseColor.rgb *= mix( vec3( 1.0 ), gwPhoto( vGwUv.xy ), gwFX.x * 0.85 );
  if ( gwFX.y > 0.001 ) { vec4 gwG = gwGranite( vGwUv.xy * 1.6 );
    diffuseColor.rgb = mix( diffuseColor.rgb, gwG.rgb * 1.1, gwFX.y * clamp( vGwUv.z * 1.7 - ( 1.0 - gwG.a ) * 0.9, 0.0, 1.0 ) ); } }`;
  m.onBeforeCompile=sh=>{sh.uniforms.gwRL=RU;Object.assign(sh.uniforms,TEXU);sh.vertexShader="attribute vec3 gwUv;varying vec3 vGwRW;varying vec3 vGwUv;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvGwRW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vGwUv = gwUv;");
    sh.fragmentShader=fsDefs()+"uniform vec4 gwRL;varying vec3 vGwRW;varying vec3 vGwUv;\n"+NOISE+CLOUD_FN+TEX_FN+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>"+RIDGE_COLOR).replace("#include <fog_fragment>",FOG_PRE+"#include <fog_fragment>\n#ifdef USE_FOG\n"+AP_FN("distance( vGwRW.xz, cameraPosition.xz )","gwRL.z")+"{ float gwCl = gwCloud( vGwRW.xz, vGwRW.y, 2000.0, gwRL.y, gwRL.z * 0.55 );\n  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * 1.12 + vec3( 0.03 ), gwCl ); }\n#endif");};
  m.customProgramCacheKey=()=>"gwRidge"+TIER[tierNow()].q;RIDGE.q=TIER[tierNow()].q;const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.gwForest="ridge";mesh.name="forest-ridge";mesh.renderOrder=-5;
  mesh.onBeforeRender=function(r,s,cam){RU.value.y=performance.now()/1000;RU.value.z=WXF.k;const x=cx+(cam.position.x-cx)*0.5,z=cz+(cam.position.z-cz)*0.5;if(this.position.x!==x||this.position.z!==z){this.position.set(x,0,z);this.updateMatrixWorld();this.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,this.matrixWorld);this.normalMatrix.getNormalMatrix(this.modelViewMatrix);}};
  G.scene.add(mesh);mesh.position.set(cx,0,cz);RIDGE.mesh=mesh;RIDGE.tanEl=tanEl;ST.ridge=true;ST.ridgeVerts=pos.length/3;}
const SEA_RIDGE={spring:"#f2ffe6",summer:"#ffffff",autumn:"#ffd9b0",winter:"#e9e6e2"};
function ridgeSeason(){if(RIDGE.mesh)RIDGE.mesh.material.color.set(SEA_RIDGE[season()]||"#ffffff");}

/* ───────── 6) 줄기 InstancedMesh 버리기(Kenney 나무로 바뀐 뒤 안 보이는 것) ───────── */
function dropTrunk(G){if(ST.trunk)return;let t=null;G.scene.traverse(o=>{if(t||!o.isInstancedMesh||o.parent!==G.scene||o.visible||o.instanceColor||o.geometry.type!=="CylinderGeometry"||o.count<300||!o.castShadow)return;t=o;});
  if(t){ST.trunk=t.count;G.scene.remove(t);t.geometry.dispose();t.dispose&&t.dispose();}}// 훑는 중에 빼면 traverse 가 깨지므로 찾은 뒤 뺀다

/* ───────── 설치 ───────── */
function install(G){if(!M.ok)buildMask(G.D,G.hAt,G.BASE||40);buildRidge(G);ridgeSeason();
  let tries=0;const tick=()=>{try{
    if(!CAN.mat){const tx=window.TEXTURES;if(tries++>16||!tx||tx.ready||tx.stats&&tx.stats.ground===false&&tries>4){if(canopyPatch(G))canopySeason();}}
    else{// 다른 모듈이 지형 재질 onBeforeCompile 을 다시 바꾸면 다시 감싼다, 품질(세포 잡음 켜기)이 바뀌면 다시 컴파일
      {let f=CAN.mat.onBeforeCompile,has=false;for(let i=0;f&&i<8;i++){if(f===CAN.fn){has=true;break;}f=f.gwWraps;}/* gfx-plus.js 가 감싼 경우(gwWraps) 다시 붙이지 않는다 */if(!has)canopyPatch(G);}if(CAN.q!==TIER[tierNow()].q){CAN.q=TIER[tierNow()].q;CAN.mat.needsUpdate=true;}}
    if(RIDGE.mesh&&RIDGE.q!==TIER[tierNow()].q){RIDGE.q=TIER[tierNow()].q;RIDGE.mesh.material.needsUpdate=true;}
    texTick();
    const s=season();if(s!==ST.season){ST.season=s;canopySeason();ridgeSeason();}else if(CAN.U)CAN.U.gwFL.value.x=TIER[tierNow()].lift*((SEA_CAN[s]||[])[5]?0.7:1);
    dropTrunk(G);}catch(e){if(ST.errors++<5)console.warn("[forest]",e);}};
  setInterval(tick,1000);tick();
  API.stats=()=>({tier:tierNow(),season:season(),thin:ST.thin,ring:ST.ring.slice(),ringMs:ST.ringMs,fills:ST.fills,trunkDropped:ST.trunk,canopy:ST.canopy,ridge:ST.ridge,ridgeVerts:ST.ridgeVerts,maskBytes:ST.maskBytes,maskSize:ST.maskSize,maskMs:M.ms,errors:ST.errors,tex:ST.tex||"",granite:!!FT.gr,texW:+TEXU.gwFX.value.x.toFixed(2),texGpuKB:ST.texGpuKB||0,texErr:FT.err});
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.scene&&G.D&&G.hAt&&G.renderer){try{install(G);}catch(e){console.warn("[forest] install",e);API.error=String(e);}}else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
