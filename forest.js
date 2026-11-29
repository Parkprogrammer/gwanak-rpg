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
  M.dens=Bm;M.edge=EG;M.road=RDm;M.ok=true;M.ms=Math.round(performance.now()-t0);return M;}
const mIdx=(x,z)=>{const i=Math.floor((x-M.X0)/M.CS),j=Math.floor((z-M.Z0)/M.CS);if(i<0||j<0||i>=M.W||j>=M.H)return -1;return j*M.W+i;};
const densAt=(x,z)=>{const k=mIdx(x,z);return k<0?0:M.dens[k]/255;};
const edgeAt=(x,z)=>{const k=mIdx(x,z);return k<0?0:M.edge[k];};
const roadAt=(x,z)=>{const k=mIdx(x,z);return k<0?255:M.road[k];};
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
  const set=new Set(fk.map(f=>f[1]));for(const p of keep)set.add(p);const out=pts.filter(p=>set.has(p));// 원래 순서(종 배분) 유지
  ST.thin={before:pts.length,after:out.length,park:keep.length,forestKept:fk.length,roadBand:nb,forestDropped:forest.length-fk.length,roadMax:fk.length?fk[fk.length-1][0]:0,maskMs:M.ms};return out;};

/* ───────── 3) 근경 고리: render.js impTick 이 원래 나무를 복사한 뒤 남은 칸을 채운다 ───────── */
const OFFS={};function offsets(t){if(OFFS[t])return OFFS[t];const P=TIER[t],r=Math.ceil(P.ring/P.cell),a=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=Math.hypot(i,j)*P.cell;if(d<=P.ring+P.cell)a.push([i,j,d]);}a.sort((p,q)=>p[2]-q[2]);return OFFS[t]=a;}
function h32(a,b,c){let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return (h^(h>>>16))>>>0;}
const PAL={spring:["#ffd1e0","#ffc2d6","#fbe3ec","#f7a8c4"],autumn:["#e2742b","#c9471f","#f0b32f","#a8551e","#d98c2b"]};// details.js 와 같은 값
const _c=new T.Color(),_c2=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_p=new T.Vector3(),_s=new T.Vector3(),_y=new T.Vector3(0,1,0);
function seaTint(c,pine,i,r,s){if(pine){if(s==="winter")c.lerp(_c2.set("#f2f6fa"),r<0.7?0.55:0.25);else if(s==="autumn")c.lerp(_c2.set("#6b6a2a"),0.12);return;}
  if(s==="spring"&&r<0.12)c.lerp(_c2.set(PAL.spring[i%4]),0.85);else if(s==="spring")c.lerp(_c2.set("#9fd36a"),0.3);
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
const WXF={rain:false,heavy:false,k:0.35};addEventListener("gwanak:weather",e=>{const d=e.detail||{};WXF.rain=!!d.rain;WXF.heavy=!!d.heavy;});
function cloudK(){const t=WXF.heavy?1:WXF.rain?0.85:0.35;WXF.k+=(t-WXF.k)*0.01;return WXF.k;}
const SEA_CAN={// [밝은 활엽(연두), 짙은 활엽, 강조(꽃, 단풍), 침엽, 강조 비율, 앙상(겨울 회갈색) 0~1, 눈]
  spring:["#a3c96c","#55803c","#e8c3cf",  "#2f4b2a",0.025,0,0],
  summer:["#7fa548","#2f5426","#9cbc5a",  "#24402a",0.12,0,0],
  autumn:["#c98a3a","#8f5a2c","#d9b03a",  "#34502e",0.55,0,0],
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
  ST.maskBytes=a.byteLength;ST.maskSize=W2+"x"+H2+" RGBA8";return tx;}
const VS_HEAD=`uniform sampler2D gwFM;uniform vec4 gwFB;uniform vec4 gwFCam;uniform vec4 gwFL;varying vec4 vGwFM;varying vec4 vGwFW;\n`;
const VS_BODY=`
{ vec4 gwW4 = modelMatrix * vec4( transformed, 1.0 );
  vec4 gwM = texture2D( gwFM, ( gwW4.xz - gwFB.xy ) * gwFB.zw );
  float gwD = distance( gwW4.xz, gwFCam.xy );
  float gwL = gwM.g * smoothstep( gwFCam.z, gwFCam.w, gwD ) * gwFL.x;
  transformed.y += gwL; vGwFM = gwM; vGwFW = vec4( gwW4.x, gwL, gwW4.z, gwW4.y + gwL ); }`;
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
const FS_HEAD=`uniform vec4 gwFCam;uniform vec4 gwFL;uniform vec3 gwCa;uniform vec3 gwCb;uniform vec3 gwCc;uniform vec3 gwCp;uniform vec4 gwFS;varying vec4 vGwFM;varying vec4 vGwFW;
`+NOISE+CLOUD_FN+`float gwCanK = 0.0; vec3 gwCanN = vec3( 0.0, 1.0, 0.0 );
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
  if ( gwCanK > 0.001 ) {
    float gwStand = gwFVN( gwP * 0.018 ) * 0.6 + gwFVN( gwP * 0.071 ) * 0.4;
    float gwFar = smoothstep( 900.0, 2600.0, gwD );
    vec3 gwCol; float gwAO = 1.0;
#if GW_FQ > 0
    vec2 gwQ = gwP / 4.6, gwI = floor( gwQ ), gwF = fract( gwQ ); float gwF1 = 8.0, gwF2 = 8.0; vec2 gwRel = vec2( 0.0 ), gwId = vec2( 0.0 );
    for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) { vec2 o = vec2( float( i ), float( j ) ); vec2 h = gwFH2( gwI + o ); vec2 r = o + 0.15 + h * 0.7 - gwF; float d = dot( r, r );
      if ( d < gwF1 ) { gwF2 = gwF1; gwF1 = d; gwRel = r; gwId = h; } else if ( d < gwF2 ) gwF2 = d; }
    float gwR = 0.62 + gwId.y * 0.25; float gwDome = clamp( 1.0 - gwF1 / ( gwR * gwR ), 0.0, 1.0 );
    gwAO = mix( 0.55, 1.0, smoothstep( 0.0, 0.55, gwDome ) ) * mix( 0.78, 1.0, smoothstep( 0.0, 0.25, sqrt( gwF2 ) - sqrt( gwF1 ) ) );
    gwAO = mix( gwAO, 0.82, smoothstep( 250.0, 700.0, gwD ) ); // 멀면 세포가 화소보다 작아 반짝임 → 평균
    gwCanN = normalize( vec3( -gwRel.x * 1.1, sqrt( max( gwDome, 0.05 ) ) * 1.3, -gwRel.y * 1.1 ) );
    float gwSel = gwId.x;
#else
    float gwSel = gwFVN( gwP * 0.21 ); gwAO = 0.7 + 0.3 * gwFVN( gwP * 0.43 + 7.0 );
#endif
    float gwPine = step( gwSel, 0.18 + 0.25 * smoothstep( 0.45, 0.8, gwStand ) );
    float gwAcc = step( 1.0 - gwFS.x * ( 0.6 + gwStand * 0.8 ), fract( gwSel * 7.13 ) );
    // 큰 얼룩: 연두 무리와 짙은 무리(수십 m) + 세포마다 흔들림
    float gwBlob = smoothstep( 0.3, 0.75, gwStand * 0.75 + fract( gwSel * 3.7 ) * 0.25 );
    vec3 gwBroad = mix( mix( gwCb, gwCa, gwBlob ), gwCc, gwAcc );
    gwCol = mix( gwBroad, gwCp, gwPine );
    vec3 gwAvg = mix( mix( gwCb, gwCa, 0.25 + 0.5 * gwStand ), gwCp, 0.3 ) * 0.85;
    gwCol = mix( gwCol * gwAO, gwAvg, gwFar * 0.7 );
    gwCol *= clamp( 1.0 + gwCurv * 0.55, 0.6, 1.3 ); // 골짜기 어둡게, 능선 밝게
    // 발밑(카메라 18m 안)만 조금 숲 바닥(낙엽, 그늘) 쪽으로. 숲 안쪽은 가까이서도 지붕 무늬 그대로(나무 오브젝트 없음)
    float gwNear = 0.4 * ( 1.0 - smoothstep( 4.0, 18.0, gwD ) );
    vec3 gwFloor = mix( diffuseColor.rgb * vec3( 0.62, 0.6, 0.5 ), gwCb * 0.55 + vec3( 0.05, 0.035, 0.02 ), 0.5 );
    vec3 gwLin = pow( gwCol, vec3( 2.2 ) );
    // 겨울 눈: 위를 향한 면, 침엽 아닌 곳에
    gwLin = mix( gwLin, vec3( 0.86, 0.9, 0.95 ), gwFS.z * smoothstep( 0.55, 0.95, gwCanN.y ) * ( 1.0 - gwPine * 0.6 ) * ( 1.0 - gwNear ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( gwLin, gwFloor, gwNear ), gwCanK );
    gwCanK *= 1.0 - gwNear; }
  if ( gwRock > 0.001 ) {
    // 회백색 화강암: 결(한 방향 줄무늬)과 얼룩, 테두리는 어둡게(수관 그늘)
    float gwGrain = gwFVN( vec2( gwP.x * 0.9 + gwP.y * 0.35, gwP.y * 0.12 ) ) * 0.6 + gwFVN( gwP * 0.6 ) * 0.4;
    vec3 gwRc = mix( vec3( 0.58, 0.55, 0.5 ), vec3( 0.80, 0.77, 0.70 ), gwGrain ) * mix( 0.7, 1.05, smoothstep( 0.0, 0.6, gwRock ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, pow( gwRc, vec3( 2.2 ) ), gwRock );
    gwCanK *= 1.0 - gwRock; } }`;
const FS_NORMAL=`
#if GW_FQ > 0
if ( gwCanK > 0.001 ) normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( gwCanN, 0.0 ) ).xyz ), gwCanK * 0.85 ) );
#endif`;
const FS_FOG=`
#ifdef USE_FOG
{ float gwCl = gwCloud( vGwFW.xz, vGwFW.w, distance( vGwFW.xz, gwFCam.xy ), gwFL.y, gwFL.z );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * 1.12 + vec3( 0.03 ), gwCl ); }
#endif`;
function canopyPatch(G){const R=G.renderer;let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||!o.geometry.parameters)return;const p=o.geometry.parameters;if(o.geometry.type==="PlaneGeometry"&&p.width>800&&p.height>800&&o.material&&o.material.map)gm=o;});
  if(!gm)return false;CAN.mesh=gm;const mat=gm.material;if(!CAN.tex)CAN.tex=canopyTex(R);
  const W2=CAN.tex.image.width,H2=CAN.tex.image.height;
  if(!CAN.U)CAN.U={gwFM:{value:CAN.tex},gwFB:{value:new T.Vector4(M.X0,M.Z0,1/(W2*M.CS*2),1/(H2*M.CS*2))},gwFCam:{value:new T.Vector4(0,0,100,200)},gwFL:{value:new T.Vector4(7,0,0,0)},
    gwCa:{value:new T.Color()},gwCb:{value:new T.Color()},gwCc:{value:new T.Color()},gwCp:{value:new T.Color()},gwFS:{value:new T.Vector4()}};
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
  const fn=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);Object.assign(sh.uniforms,CAN.U);
    sh.vertexShader=VS_HEAD+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>"+VS_BODY);
    sh.fragmentShader="#define GW_FQ "+(TIER[tierNow()].q)+"\n"+FS_HEAD+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>"+FS_COLOR).replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>"+FS_NORMAL).replace("#include <fog_fragment>","#include <fog_fragment>"+FS_FOG);};
  fn.gwForest=1;mat.onBeforeCompile=fn;const k0=prevKey&&!prevKey.gwForest?prevKey:null;
  const key=function(){return (k0?k0.call(this):"")+"|gwForest"+TIER[tierNow()].q;};key.gwForest=1;mat.customProgramCacheKey=key;mat.needsUpdate=true;CAN.mat=mat;CAN.fn=fn;CAN.q=TIER[tierNow()].q;
  gm.onBeforeRender=function(r,s,cam){const P=TIER[tierNow()];CAN.U.gwFCam.value.set(cam.position.x,cam.position.z,22,95);CAN.U.gwFL.value.y=performance.now()/1000;CAN.U.gwFL.value.z=cloudK();/* 들어 올림: 카메라 22m 안 0 → 95m 에서 다(플레이어가 지붕 아래 묻히지 않게) */};ST.canopy=true;return true;}
function canopySeason(){if(!CAN.U)return;const s=season(),c=SEA_CAN[s]||SEA_CAN.summer;CAN.U.gwCa.value.set(c[0]);CAN.U.gwCb.value.set(c[1]);CAN.U.gwCc.value.set(c[2]);CAN.U.gwCp.value.set(c[3]);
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
  const pos=[],col=[],idx=[];const cBase=new T.Color("#33452c"),cMid=new T.Color("#3d5233"),cTop=new T.Color("#566b4c"),cRock=new T.Color("#8a8679"),cc=new T.Color();
  const cRock2=new T.Color();
  for(let k=0;k<=K;k++){const kk=k%K,th=kk/K*Math.PI*2,sx=Math.sin(th),sz=-Math.cos(th),te=tanEl[kk];const top=EYE-BASE+te*RR,rk=rock[kk]*(0.45+0.55*hk(kk+31));
    cRock2.copy(cTop).lerp(cRock,rk);// 봉우리 꼭대기 회백색 바위, 그 아래 숲
    const rows=[[RR-250,-30,cBase],[RR-120,Math.max(0,top*0.35-20),cMid],[RR,top*(0.8+0.06*rk),cMid.clone().lerp(cRock,rk*0.35)],[RR+120,top,cRock2]];
    for(const [r,y,c] of rows){pos.push(sx*r,y,sz*r);cc.copy(c);const v=0.92+0.16*Math.sin(th*41+y*0.01);cc.multiplyScalar(v);col.push(cc.r,cc.g,cc.b);}}
  for(let k=0;k<K;k++)for(let j=0;j<3;j++){const a=k*4+j,b=(k+1)*4+j;idx.push(a,a+1,b,b,a+1,b+1);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  // 안쪽(카메라 쪽)을 보게: 감기 방향이 반대면 노멀을 뒤집는다
  {const n=g.attributes.normal,p=g.attributes.position;let dot=0;for(let i=0;i<n.count;i+=4)dot+=n.getX(i+2)*-p.getX(i+2)+n.getZ(i+2)*-p.getZ(i+2);if(dot<0){for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}g.setIndex(idx);g.computeVertexNormals();}}
  const m=new T.MeshLambertMaterial({vertexColors:true});const RU={value:new T.Vector4()};
  m.onBeforeCompile=sh=>{sh.uniforms.gwRL=RU;sh.vertexShader="varying vec3 vGwRW;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvGwRW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
    sh.fragmentShader="uniform vec4 gwRL;varying vec3 vGwRW;\n"+NOISE+CLOUD_FN+sh.fragmentShader.replace("#include <fog_fragment>","#include <fog_fragment>\n#ifdef USE_FOG\n{ float gwCl = gwCloud( vGwRW.xz, vGwRW.y, 2000.0, gwRL.y, gwRL.z * 0.55 );\n  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * 1.12 + vec3( 0.03 ), gwCl ); }\n#endif");};
  m.customProgramCacheKey=()=>"gwRidge";const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.gwForest="ridge";mesh.name="forest-ridge";mesh.renderOrder=-5;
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
      if(CAN.mat.onBeforeCompile!==CAN.fn)canopyPatch(G);if(CAN.q!==TIER[tierNow()].q){CAN.q=TIER[tierNow()].q;CAN.mat.needsUpdate=true;}}
    const s=season();if(s!==ST.season){ST.season=s;canopySeason();ridgeSeason();}else if(CAN.U)CAN.U.gwFL.value.x=TIER[tierNow()].lift*((SEA_CAN[s]||[])[5]?0.7:1);
    dropTrunk(G);}catch(e){if(ST.errors++<5)console.warn("[forest]",e);}};
  setInterval(tick,1000);tick();
  API.stats=()=>({tier:tierNow(),season:season(),thin:ST.thin,ring:ST.ring.slice(),ringMs:ST.ringMs,fills:ST.fills,trunkDropped:ST.trunk,canopy:ST.canopy,ridge:ST.ridge,ridgeVerts:ST.ridgeVerts,maskBytes:ST.maskBytes,maskSize:ST.maskSize,maskMs:M.ms,errors:ST.errors});
  API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.scene&&G.D&&G.hAt&&G.renderer){try{install(G);}catch(e){console.warn("[forest] install",e);API.error=String(e);}}else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
