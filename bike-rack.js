/* 자전거 거치대와 공유 탈것 주차구역 (bike-rack.js) — window.BikeRack

   캠퍼스에 실제로 있는 주차 지점을 그대로 쓴다. 자료는 shared-parking.json, 만드는 법은
   tools/build_shared_parking.py 머리말에 적어 두었다. 86곳이고 그중 70곳이 캠퍼스 안이다.
     - 자전거 거치대 49곳 (서울대 캠퍼스맵 + 행정안전부 자전거보관소정보)
     - 개인형 이동장치 주차구역 30곳 (서울대 캠퍼스맵)
     - 따릉이 대여소 7곳 (OpenStreetMap)

   하는 일
   - 바닥 표시: 주차구역은 파란 사각 페인트, 거치대는 회색 띠. InstancedMesh 하나라 그리기 호출 +1.
     땅 높이에 맞춰 살짝 띄운다. 멀면 숨긴다(기본 260m).
   - 반납 규칙: 공유 킥보드를 주차구역 밖에 두고 내리면 견인료를 문다. 구역 안이면 정상 반납이다.
     movement.js 는 건드리지 않고 Move.on("ride") 만 듣는다.
   - 탈 때와 반납할 때 가장 가까운 구역을 알려 준다.

   API: window.BikeRack = { ready, spots(), nearest(x,z,kind), inZone(x,z,kind), count(), FEE } */
(function(){
"use strict";
if(window.BikeRack)return;

const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>a[i]==null?"":String(a[i++]));}return s;};
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const toast=t=>{try{window.__g.toast(t);}catch(_){}};

const ZONE=12;      // 이 거리 안이면 주차구역에 세운 것으로 본다(m)
const FEE=2000;     // 구역 밖에 버리고 갔을 때 견인료(원)
const TIP=1000;     // 구역에 제대로 세우면 돌려주는 보증금(원)
const FAR=260;      // 이보다 멀면 바닥 표시를 숨긴다(m)

const API=window.BikeRack={ready:false,FEE,ZONE,
  spots:()=>SPOTS.slice(),count:()=>SPOTS.length,
  nearest,inZone};

let G=null,SPOTS=[],mesh=null,lastPay=0;

/* ───────── 자료 ───────── */
async function load(){
  try{
    const r=await fetch("shared-parking.json",{cache:"force-cache"});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const d=await r.json();
    SPOTS=(d.spots||[]).filter(s=>isFinite(s.x)&&isFinite(s.z));
    API.attr=d.attr||"";
  }catch(e){console.warn("[BIKERACK] shared-parking.json",e);SPOTS=[];}
  return SPOTS.length;
}

/* kind: "pm"(킥보드 주차구역), "rack"(자전거 거치대), "rental"(따릉이), 생략하면 아무 데나 */
function nearest(x,z,kind){
  let best=null,bd=Infinity;
  for(const s of SPOTS){
    if(kind&&s.k!==kind)continue;
    const d=Math.hypot(s.x-x,s.z-z);
    if(d<bd){bd=d;best=s;}
  }
  return best?{spot:best,dist:bd}:null;
}
function inZone(x,z,kind){const n=nearest(x,z,kind);return !!(n&&n.dist<=ZONE);}

/* 공유 킥보드는 주차구역이나 거치대 어느 쪽에 세워도 된다 */
function parkable(x,z){
  const a=nearest(x,z,"pm"),b=nearest(x,z,"rack");
  const n=(!a||(b&&b.dist<a.dist))?b:a;
  return n&&n.dist<=ZONE?n:null;
}

/* ───────── 바닥 표시 ───────── */
function build(){
  const THREE=window.THREE;if(!THREE||!G||!G.scene||!SPOTS.length)return;
  const geo=new THREE.PlaneGeometry(1,1);
  geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.78,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  mesh=new THREE.InstancedMesh(geo,mat,SPOTS.length);
  mesh.name="bikeRackPaint";
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(SPOTS.length*3),3);
  mesh.frustumCulled=false;
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pos=new THREE.Vector3();
  const col=new THREE.Color();
  SPOTS.forEach((s,i)=>{
    const y=T(()=>G.standingHeight(s.x,s.z),0)+0.03;
    // 주차구역은 넓은 사각, 거치대는 가늘고 긴 띠, 대여소는 가장 넓게
    const w=s.k==="pm"?3.2:s.k==="rental"?3.6:3.4, d=s.k==="pm"?2.0:s.k==="rental"?2.2:1.1;
    pos.set(s.x,y,s.z);sc.set(w,1,d);
    m.compose(pos,q,sc);
    mesh.setMatrixAt(i,m);
    col.set(s.k==="pm"?0x3d7bd6:s.k==="rental"?0x2e9e6b:0x9aa3a9);
    mesh.setColorAt(i,col);
    s._y=y;
  });
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  G.scene.add(mesh);
}

/* 멀면 숨겨서 그리기 비용을 아낀다. 몇 프레임에 한 번만 본다 */
let tick=0;
function frame(){
  if(!mesh||!G||!G.P)return;
  if((tick++&31)!==0)return;
  const P=G.P,n=nearest(P.x,P.z);
  mesh.visible=!!(n&&n.dist<FAR)&&!P.inside;
}

/* ───────── 반납 규칙 ───────── */
function pay(n){
  if(!n)return;
  try{if(window.RPG&&RPG._&&RPG._.pay)RPG._.pay(n);else G.P.pay+=n;}catch(_){try{G.P.pay+=n;}catch(__){}}
  try{G.markSide&&G.markSide();}catch(_){}
}

function onRide(on){
  if(!G||!G.P)return;
  const P=G.P,sh=T(()=>window.Move.scooterState(),null);
  const shared=!!(sh&&sh.on!==undefined&&T(()=>window.Move.S.vehicle==="share",false));
  const near=parkable(P.x,P.z);
  if(on){
    if(!near){
      const n=nearest(P.x,P.z,"pm")||nearest(P.x,P.z,"rack");
      if(n)toast(L("🅿️ 가장 가까운 주차구역은 {s}, {#}m","🅿️ Nearest parking zone: {s}, {#}m away",
        spotName(n.spot),Math.round(n.dist)));
    }
    return;
  }
  // 내렸다. 공유 킥보드만 견인 대상이고, 내 자전거는 어디 세워도 벌금이 없다.
  if(!shared)return;
  if(near){
    pay(TIP);
    toast(L("🅿️ {s}에 잘 세웠어요. 보증금 {#}원 돌려받았어요",
      "🅿️ Parked properly at {s}. {#} won deposit refunded",spotName(near.spot),TIP));
    return;
  }
  const now=Date.now();
  if(now-lastPay<3000)return;   // 토글을 빨리 누를 때 두 번 물리지 않게
  lastPay=now;
  pay(-FEE);
  const n=nearest(P.x,P.z,"pm")||nearest(P.x,P.z,"rack");
  toast(L("🚨 주차구역 밖이라 견인됐어요. 견인료 {#}원","🚨 Towed: parked outside a zone. {#} won fee",FEE));
  if(n)toast(L("🅿️ 가장 가까운 주차구역은 {s}, {#}m","🅿️ Nearest parking zone: {s}, {#}m away",
    spotName(n.spot),Math.round(n.dist)));
}

function spotName(s){
  const en=window.I18N&&I18N.lang==="en";
  return (en&&s.en)||s.n||L("이름 없는 주차구역","unnamed parking zone");
}

/* ───────── 시작 ───────── */
function boot(){
  G=window.__g;
  if(!G||!G.P||!G.scene||!window.THREE||!G.standingHeight){setTimeout(boot,300);return;}
  load().then(n=>{
    if(!n)return;
    build();
    API.ready=true;
    try{if(window.Move&&Move.on)Move.on("ride",onRide);}catch(_){}
    const f=()=>{try{frame();}catch(_){}requestAnimationFrame(f);};
    requestAnimationFrame(f);
    console.log("[BIKERACK] ready",SPOTS.length);
  });
}
// 첫 화면을 늦추지 않게 한가할 때 받는다
if(window.requestIdleCallback)requestIdleCallback(()=>boot(),{timeout:8000});
else setTimeout(boot,4000);
})();
