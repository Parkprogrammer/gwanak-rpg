/* OSM sports grounds, © OpenStreetMap contributors (ODbL). Shared DEM vertices
   keep adjacent courts on one level. ?sports=0 disables sites, ?sportpad=0 keeps the terrain. */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
// Match unnamed OSM courts by their centre and area type.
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
  if(!D?.hm||!D.a||firstHV)return D;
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
// This practice ground is mapped as sand (OSM way 435330209). Its fence is
// narrower than the parcel; the west strip and south parking are outside it.
API.preparePracticeGround=D=>{
  if(API.rotc)return;
  const area=D.a.find(a=>a.t==="sand"&&pip(287,655,a.p));
  if(!area)return;
  const outline=[[268,620.5],[314,626.5],[314,645],[312.5,653],[310.5,667.5],[304.5,682.5],[266.5,682.5]];
  const [x0,z0,x1,z1]=D.bounds,{n,v}=D.hm,dx=(x1-x0)/(n-1),dz=(z1-z0)/(n-1);
  const cells=[];
  for(let j=Math.ceil((621-z0)/dz);j<=(683-z0)/dz;j++)for(let i=Math.ceil((266-x0)/dx);i<=(314-x0)/dx;i++){
    const x=x0+i*dx,z=z0+j*dz;
    // Keep each modified vertex and its four adjacent cells inside the fence.
    if([-dx,dx].every(u=>[-dz,dz].every(w=>pip(x+u,z+w,outline))))cells.push(j*n+i);
  }
  const level=cells.length?cells.reduce((sum,k)=>sum+v[k],0)/cells.length:v[Math.round((655-z0)/dz)*n+Math.round((287-x0)/dx)];
  const pad=API.rotc={id:"rotc",kind:"soccer",name:"학군단 운동장",cluster:"rotc",P:area.p,outline,level};
  API.pads.push(pad);API.stats.pads++;API.stats.clusters++;
  if(!FLAT)return;
  for(const k of cells)v[k]=level;
  // Grade the inner pitch on the finer walking mesh in roads.js.
  (window.RoadSmoothPads||=[]).push({poly:[[273,630],[294,634],[300,643],[301,653],[299,674],[271,675]],level:level-40,edge:2});
};
let firstHV=null;
// The full-screen map uses a second copy.
function reuse(d){if(firstHV&&d.hm&&d.hm.v&&d.hm.v.length===firstHV.length&&d.hm.v!==firstHV){for(let i=0;i<firstHV.length;i++)d.hm.v[i]=firstHV[i];}}
API.apply=apply;

// Reuse the shared heights when campus.json is fetched again.
const of=window.fetch;if(!of)return;
window.fetch=function(u,o){const p=of.apply(this,arguments);let s="";try{s=typeof u==="string"?u:(u&&u.url)||"";}catch(e){}
  if(!/(^|\/)campus\.json(\?|$)/.test(s))return p;
  return p.then(r=>{if(!r||!r.ok)return r;const j=r.json.bind(r);r.json=()=>j().then(d=>{try{if(firstHV)reuse(d);else apply(d);}catch(e){console.warn("SPORTS-PAD",e);}return d;});return r;});};
})();
