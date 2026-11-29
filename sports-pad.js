/* 체육시설 바닥 다듬기 (sports-pad.js) — 체육시설 스레드, 2026-11-29
   index.html 본문 스크립트보다 먼저 붙는다. campus.json 을 받을 때 고도 격자(hm.v)에서 운동장, 코트 자리만 평평하게 다듬는다.
   - 왜: 고도 자료(약 30m 해상도 SRTM급)가 비탈을 매끈하게 펴 놓아서, 실제로는 평평한 대운동장, 테니스장이 게임에선 최대 15m 기울어 있었다.
     코트를 비탈에 그대로 깔면 뜨거나 묻히므로, 지형 자체를 고르게 해서 바닥 메시, 플레이어 높이(hAt), 건물, 도로, 랜드마크가 모두 같은 지형을 쓰게 한다.
   - 방법: 코트 다각형(여유 2.5m)에 닿는 격자 칸의 꼭짓점을 그 자리 평균 높이로 맞추고(서로 꼭짓점을 나누는 코트는 한 단으로 묶음),
     바로 바깥 한 줄은 45%만 당겨 둑(비탈)이 두 칸에 걸쳐 완만해지게 한다. 격자 한 칸이 약 12×16m라 평평한 면은 코트보다 조금 넓다.
   - 위치: OSM leisure=pitch/track(sport=soccer, basketball, tennis, baseball, athletics), © OpenStreetMap contributors (ODbL).
   - ?sports=0 이면 아무것도 안 한다(지형 원래대로). ?sportpad=0 이면 지형은 그대로 두고 sports.js 만 돈다(코트는 비탈을 따라 깔림).
   API: window.SportsPads = { defs, pads:[{id,kind,name,P,level(BASE 빼기 전 해발 m),cluster}], applied, stats } */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
// c: campus.json 다각형 무게중심(대략), t: 면 종류. 이름 없는 곳은 OSM sport 태그와 주변 건물로 붙인 게임 속 이름.
const DEFS=[
 {id:"track",t:"track",c:[-81,-319],kind:"track",name:"대운동장 육상 트랙"},
 {id:"field",t:"pitch",c:[-82,-307],kind:"soccer",name:"대운동장 축구장"},
 {id:"bbW1",t:"pitch",c:[-144,-330],kind:"basketball",name:"대운동장 옆 농구장"},
 {id:"bbW2",t:"pitch",c:[-124,-358],kind:"basketball",name:"대운동장 옆 농구장"},
 {id:"baseball",t:"pitch",c:[-1,-585],kind:"baseball",name:"야구장"},
 {id:"t1",t:"pitch",c:[298,-406],kind:"tennis",name:"테니스장 1-3",courts:3},
 {id:"t4",t:"pitch",c:[281,-369],kind:"tennis",name:"테니스장 4-6",courts:3},
 {id:"t7",t:"pitch",c:[270,-334],kind:"tennis",name:"테니스장 7-8",courts:2},
 {id:"t9",t:"pitch",c:[255,-424],kind:"tennis",name:"테니스장 9-11",courts:3},
 {id:"t12",t:"pitch",c:[236,-390],kind:"tennis",name:"테니스장 12-14",courts:3},
 {id:"etA",t:"pitch",c:[-137,697],kind:"tennis",name:"공과대학 테니스장 A",courts:1},
 {id:"etBC",t:"pitch",c:[-95,688],kind:"tennis",name:"공과대학 테니스장 B&C",courts:2},
 {id:"bbE",t:"pitch",c:[432,110],kind:"basketball",name:"제4식당 옆 농구장"},
 {id:"dorm",t:"pitch",c:[703,1],kind:"futsal",name:"관악사 운동장 (풋살, 축구)"},
 {id:"bbS",t:"pitch",c:[-14,1320],kind:"basketball",name:"301동 옆 농구장"},
 {id:"tS",t:"pitch",c:[-10,1350],kind:"tennis",name:"301동 옆 테니스장",courts:1}
];
const API=window.SportsPads={defs:DEFS,pads:[],applied:false,off:QS.get("sports")==="0",stats:{}};
if(API.off)return;
const FLAT=QS.get("sportpad")!=="0";

function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function edgeDist(x,z,P){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return m;}
const cen=P=>{let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}return [x/P.length,z/P.length];};

function apply(D){
  if(!D||!D.hm||!D.a||API.applied)return D;
  const t0=performance.now();
  const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1),M=2.5;
  const pads=[];
  for(const d of DEFS){let best=null,bd=12;for(const a of D.a){if(a.t!==d.t)continue;const c=cen(a.p),dd=Math.hypot(c[0]-d.c[0],c[1]-d.c[1]);if(dd<bd){bd=dd;best=a;}}
    if(!best)continue;const P=best.p;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
    const vs=new Set();const c0=Math.max(0,Math.floor((x0-M-X0)/CW)),c1=Math.min(GN-2,Math.floor((x1+M-X0)/CW)),r0=Math.max(0,Math.floor((z0-M-Z0)/CH)),r1=Math.min(GN-2,Math.floor((z1+M-Z0)/CH));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const cx=X0+c*CW,cz=Z0+r*CH;let hit=P.some(p=>p[0]>=cx&&p[0]<=cx+CW&&p[1]>=cz&&p[1]<=cz+CH);
      for(let i=0;i<=4&&!hit;i++)for(let j=0;j<=4&&!hit;j++){const x=cx+CW*i/4,z=cz+CH*j/4;if(pip(x,z,P)||edgeDist(x,z,P)<M)hit=true;}
      if(hit){vs.add(r*GN+c);vs.add(r*GN+c+1);vs.add((r+1)*GN+c);vs.add((r+1)*GN+c+1);}}
    pads.push({id:d.id,kind:d.kind,name:d.name,courts:d.courts||0,P,vs});}
  // 꼭짓점을 나누는 코트는 한 단으로 묶는다
  const par=pads.map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
  for(let i=0;i<pads.length;i++)for(let j=i+1;j<pads.length;j++){for(const v of pads[j].vs)if(pads[i].vs.has(v)){par[f(j)]=f(i);break;}}
  const CL=new Map();pads.forEach((p,i)=>{const k=f(i);if(!CL.has(k))CL.set(k,{ids:[],vs:new Set()});const c=CL.get(k);c.ids.push(p.id);for(const v of p.vs)c.vs.add(v);});
  const owner=new Map(),ring=new Map();let maxCh=0,nv=0;
  for(const [k,c] of CL){let s=0;for(const v of c.vs)s+=HV[v];c.level=Math.round(s/c.vs.size*10)/10;for(const v of c.vs)owner.set(v,c);}
  for(const [k,c] of CL){for(const v of c.vs){const r=Math.floor(v/GN),cc=v%GN;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,c2=cc+dc;if(rr<0||c2<0||rr>=GN||c2>=GN)continue;const w=rr*GN+c2;if(owner.has(w))continue;
      if(!ring.has(w))ring.set(w,[]);const l=ring.get(w);if(!l.includes(c))l.push(c);}}}
  if(FLAT){for(const [v,c] of owner){maxCh=Math.max(maxCh,Math.abs(HV[v]-c.level));HV[v]=c.level;nv++;}
    for(const [v,l] of ring){const t=l.reduce((a,c)=>a+c.level,0)/l.length;HV[v]=Math.round((HV[v]+(t-HV[v])*0.45)*10)/10;}}
  for(const p of pads){const c=owner.get([...p.vs][0]);p.level=c.level;p.cluster=c.ids[0];delete p.vs;}
  API.pads=pads;API.applied=FLAT;API.stats={pads:pads.length,clusters:CL.size,vertices:nv,ring:FLAT?ring.size:0,maxChange:Math.round(maxCh*10)/10,ms:Math.round(performance.now()-t0)};
  firstHV=HV;console.log("[SPORTS-PAD]",JSON.stringify(API.stats));return D;}
let firstHV=null;
// 두 번째 사본(ui.js 큰 지도 등)은 처음 계산한 높이를 그대로 덮는다
function reuse(d){if(firstHV&&d.hm&&d.hm.v&&d.hm.v.length===firstHV.length&&d.hm.v!==firstHV){for(let i=0;i<firstHV.length;i++)d.hm.v[i]=firstHV[i];}}
API.apply=apply;

// campus.json 을 받는 모든 곳(index.html 본문, ui.js 큰 지도)이 같은 지형을 보게 fetch 를 감싼다. 한 번만 다듬고, 같은 결과를 재사용한다.
const of=window.fetch;if(!of)return;
window.fetch=function(u,o){const p=of.apply(this,arguments);let s="";try{s=typeof u==="string"?u:(u&&u.url)||"";}catch(e){}
  if(!/(^|\/)campus\.json(\?|$)/.test(s))return p;
  return p.then(r=>{if(!r||!r.ok)return r;const j=r.json.bind(r);r.json=()=>j().then(d=>{try{if(firstHV)reuse(d);else apply(d);}catch(e){console.warn("SPORTS-PAD",e);}return d;});return r;});};
})();
