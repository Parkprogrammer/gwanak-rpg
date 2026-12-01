/* car-lights.js — 밤 자동차 불빛 (2026-11-29, 렌더 품질 스레드) window.CarLights
   사용자: "밤에 자동차 플래쉬도 있으니 업데이트"
   - 대상: 도로 교통 차와 스쿠터(ASSETS.traffic), 셔틀버스(__g.buses), 내 탈것(Vehicles._D.mesh), 택시(Taxi.obj()). 주차된 차는 끔.
   - 앞: 흰 전조등 램프 둘(오토바이는 하나), 뒤: 빨간 미등 둘. 속도가 줄면 브레이크로 미등이 밝아진다.
   - 도로에 비치는 전조등 빛: 차 앞 지면에 붙인 가산 혼합 판(부채꼴 그라데이션). 비탈은 앞뒤 높이로 기울인다.
   - 실제 SpotLight 는 데스크톱 내 탈것 하나만(처음부터 장면에 두고 낮엔 세기 0: 조명 수가 바뀌어 셰이더가 다시 컴파일되지 않게).
   - 셔틀버스 실내등: 창 띠 재질에 따뜻한 발광.
   - 밝기: 해 진 뒤 1, 비, 흐린 낮엔 약하게. NightLights.bright(기본 0.55)에 비례. 낮(꺼짐)에는 개수 0 이라 그리기 비용 없음.
   그리기 호출: 램프 InstancedMesh 1 + 빛 웅덩이 InstancedMesh 1 (+ 데스크톱 SpotLight 1). ?carlights=0 끔. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;const QS=new URLSearchParams(location.search);
const API=window.CarLights={off:QS.get("carlights")==="0",ready:false,stats:()=>({off:true})};if(API.off)return;
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const MAXV=28,clamp=(v,a,b)=>v<a?a:v>b?b:v;
let G=null,LAMP=null,POOL=null,SPOT=null,lit=0;const ST={cars:0,lamps:0,pools:0,lit:0,spot:false};
const LAYOUT=new WeakMap(),PREV=new WeakMap();
const _m=new T.Matrix4(),_m2=new T.Matrix4(),_v=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_c=new T.Color();
// Endpoints on the right-hand lenses, in body-local metres. Mirror for the left lens.
// Each row is [inner X, Y, Z, outer X, Y, Z, lens height]. Closed/open doors, wings,
// riders, labels and thrust effects do not change these fixed mounting points.
const lenses={
  avante:[[.40,.64,2.43,.64,.64,2.38,.026],[.57,.78,-2.38,.70,.76,-2.31,.038]],
  tucson:[[.12,.89,2.42,.60,.89,2.38,.029],[.63,.94,-2.36,.75,.92,-2.32,.039]],
  grandeur:[[0,.70,2.61,.76,.72,2.47,.024],[0,.67,-2.60,.76,.70,-2.47,.029]],
  ray:[[.62,.57,1.84,.64,.70,1.82,.033],[.62,.58,-1.82,.62,.80,-1.82,.033]],
  sorento:[[.41,.93,2.50,.75,.94,2.44,.033],[.77,.64,-2.43,.77,.93,-2.43,.036]],
  sonata:[[0,.63,2.55,.77,.67,2.41,.022],[0,.69,-2.54,.77,.72,-2.40,.028]],
  bongo:[[.55,.76,2.61,.64,.90,2.57,.067],[.56,.65,-2.568,.72,.65,-2.568,.080]],
  modely:[[.58,.58,2.39,.70,.58,2.32,.025],[0,.90,-2.44,.67,.92,-2.36,.027]],
  cybertruck:[[0,1.02,2.88,.96,1.04,2.82,.031],[0,1.10,-2.89,.94,1.12,-2.83,.030]],
  cybercab:[[0,.58,2.24,.68,.60,2.16,.021],[0,.71,-2.25,.68,.73,-2.17,.028]],
  roadster:[[0,.465,2.323,.736,.467,2.289,.016],[0,.732,-2.327,.795,.736,-2.288,.020]],
  sl63:[[.37,.55,2.37,.60,.59,2.31,.025],[.26,.62,-2.39,.64,.67,-2.30,.024]],
  ioniq5police:[[.55,.794,2.337,.77,.789,2.291,.032],[.57,.913,-2.330,.81,.911,-2.299,.035]],
  shuttle:[[.82,.93,5.006,1.01,.94,4.982,.10],[.98,1.08,-5.012,1.12,1.08,-5.012,.088]],
  pcx:[[.06,.84,.832,.16,.88,.767,.024],[.016,.63,-.91,.14,.64,-.84,.036]]
};
const X_AXIS=new T.Vector3(1,0,0);
function fixtures(front,rear){
  const matrices=[];
  for(const [a,b,c,d,e,f,h] of [front,rear]){
    for(const side of [-1,1]){
      const dir=new T.Vector3(side*(d-a),e-b,f-c);
      const size=new T.Vector3(dir.length(),h,.016);
      const q=new T.Quaternion().setFromUnitVectors(X_AXIS,dir.normalize());
      matrices.push(new T.Matrix4().compose(new T.Vector3(side*(a+d)/2,(b+e)/2,(c+f)/2),q,size));
    }
  }
  return {matrices,y:(front[1]+front[4])/2,z:(front[2]+front[5])/2};
}
const fixed=new Map(Object.entries(lenses).map(([id,pair])=>[id,fixtures(...pair)]));
function lampLayout(vehicle){
  const {o,id}=vehicle;
  if(fixed.has(id))return fixed.get(id);
  if(LAYOUT.has(o))return LAYOUT.get(o);
  // Accessories on a legacy vehicle must be measured in its own local frame.
  o.updateWorldMatrix(true,true);
  const box=new T.Box3(),inverse=o.matrixWorld.clone().invert(),local=new T.Matrix4();
  o.traverseVisible(c=>{
    if(!c.isMesh||!c.geometry)return;
    if(!c.geometry.boundingBox)c.geometry.computeBoundingBox();
    local.multiplyMatrices(inverse,c.matrixWorld);
    box.union(c.geometry.boundingBox.clone().applyMatrix4(local));
  });
  if(box.isEmpty())box.set(new T.Vector3(-0.9,0,-2.2),new T.Vector3(0.9,1.5,2.2));
  const x=(box.max.x-box.min.x)*.33,y=box.min.y+Math.min(.75,(box.max.y-box.min.y)*.38);
  const legacyEnd=(z,h)=>[x-.12,y,z,x+.12,y,z,h];
  const result=fixtures(legacyEnd(box.max.z+.02,.12),legacyEnd(box.min.z-.02,.10));
  LAYOUT.set(o,result);return result;
}
function shown(o){for(let q=o;q;q=q.parent){if(!q.visible)return false;if(q===G.scene)return true;}return false;}
function vehicles(){
  const out=[],seen=new Set();
  function add(root,driver=null){
    if(!root)return;
    const data=root.userData;
    const o=data.fleetBody||data.body||(data.model?.isObject3D?data.model:root);
    if(!o.isObject3D||seen.has(o))return;
    const id=o.userData.fleetId||o.userData.vid||(typeof data.model==="string"?data.model:driver?.id);
    seen.add(o);
    out.push({o,id,me:!!driver&&driver.role!=="passenger",v:driver?.v,moto:id==="pcx",bus:id==="shuttle"});
  }
  const D=window.Vehicles?._D;
  if(D?.on)add(D.mesh,D);
  for(const car of window.Vehicles?.coastingCars?.()||[])add(car.mesh);
  for(const car of window.FleetTransit?.patrolCars()||[])if(car.npcDriver)add(car.mesh);
  const rides=window.__net?.rides;
  if(rides?.enabled())for(const car of rides.cars())if(car.driver||car.npcDriver||car.coast)add(rides.meshOf(car.id));
  for(const t of window.ASSETS?.traffic||[])if(t&&!t.taken)add(t.o);
  for(const b of G.buses||[])if(b&&!b.taken)add(b.mesh);
  add(window.Taxi?.obj?.());
  return out;
}
function poolTex(){const c=document.createElement("canvas");c.width=64;c.height=128;const g=c.getContext("2d");const im=g.createImageData(64,128),d=im.data;
  // 아래(v=0)가 차 쪽: 좁고 밝게 시작해 앞으로 넓어지며 옅어지는 부채꼴
  for(let j=0;j<128;j++)for(let i=0;i<64;i++){const v=j/127,u=(i/63-0.5)*2;const w=0.28+0.72*Math.sqrt(v);const a=Math.max(0,1-Math.abs(u)/w);
    const k=Math.pow(a,1.6)*Math.min(1,v*6)*Math.pow(1-v,1.3);const o=((127-j)*64+i)*4;d[o]=d[o+1]=d[o+2]=255;d[o+3]=Math.round(255*clamp(k*1.4,0,1));}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function init(){
  const lg=new T.BoxGeometry(1,1,1);const lm=new T.MeshBasicMaterial({color:0xffffff,toneMapped:true,fog:true});
  LAMP=new T.InstancedMesh(lg,lm,MAXV*4);LAMP.count=0;LAMP.frustumCulled=false;LAMP.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MAXV*4*3),3);LAMP.name="car-lamps";G.scene.add(LAMP);
  const pg=new T.PlaneGeometry(1,1);pg.rotateX(-Math.PI/2);pg.translate(0,0,0.5);// 판의 뒤 끝(z=0)이 차 앞
  const pm=new T.MeshBasicMaterial({map:poolTex(),color:0xfff1d6,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,fog:true});
  POOL=new T.InstancedMesh(pg,pm,MAXV);POOL.count=0;POOL.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MAXV*3),3);POOL.frustumCulled=false;POOL.renderOrder=3;POOL.name="car-light-pools";G.scene.add(POOL);
  if(!MOBILE){SPOT=new T.SpotLight(0xfff0d8,0,45,0.5,0.6,1.2);SPOT.castShadow=false;G.scene.add(SPOT);G.scene.add(SPOT.target);}
  // Sample the exact pose used for this render, including temporary suspension bounce.
  const previous=G.scene.onBeforeRender;
  G.scene.onBeforeRender=function(renderer,scene,camera,...args){
    if(previous)previous.call(this,renderer,scene,camera,...args);
    if(camera===G.camera)tick();
  };
  API.ready=true;}
const hAt=(x,z)=>{const R=window.Roads;return R&&R.ready&&!R.error&&R.groundHeight?R.groundHeight(x,z):G.hAt(x,z);};
function nightK(){const s=window.GFX&&GFX._sky;if(s){return clamp(1-s.day*1.5,0,1)+clamp(s.k*0.35*s.day,0,0.35);}const h=G.hourOf?G.hourOf():12;return h<6.2||h>18.6?1:0;}
let lastT=performance.now(),wasDayOff=false;
function tick(){if(document.hidden||!G||!LAMP)return;const now=performance.now(),dt=Math.max(0.016,(now-lastT)/1000);lastT=now;
  const tgt=clamp(nightK(),0,1);lit+=(tgt-lit)*Math.min(1,dt*1.5);ST.lit=+lit.toFixed(2);
  if(lit<0.02&&tgt<0.02&&wasDayOff)return;
  const NL=window.NightLights,br=NL&&!NL.off&&NL.bright?NL.bright/0.55:1;
  // 셔틀 실내등
  if(G.buses)for(const b of G.buses){const m=b.mesh;if(!m)continue;for(const c of m.children){const mt=c.material;if(!mt||!mt.emissive||Array.isArray(mt))continue;if(mt.userData.clBus==null){_c.copy(mt.color);mt.userData.clBus=_c.g>0.8&&_c.r>0.6?1:0;}if(mt.userData.clBus)mt.emissive.setRGB(1,0.82,0.55).multiplyScalar(0.32*(lit<0.02?0:lit)*br);}}
  if(lit<0.02){wasDayOff=true;LAMP.count=0;POOL.count=0;if(SPOT)SPOT.intensity=0;ST.cars=ST.lamps=ST.pools=0;ST.spot=false;return;}
  wasDayOff=false;
  const cam=G.camera.position;let nl=0,np=0,nc=0,mine=null;
  for(const V of vehicles()){if(nc>=MAXV)break;const o=V.o;if(!shown(o))continue;o.updateWorldMatrix(true,false);const W=o.matrixWorld;_v.setFromMatrixPosition(W);if(_v.distanceTo(cam)>320)continue;nc++;
    const layout=lampLayout(V);
    // 브레이크: 앞으로 가는 속도가 줄면
    const pv=PREV.get(o);const pos=_v.clone();let sp=0,brake=0;if(pv){sp=Math.hypot(pos.x-pv.p.x,pos.z-pv.p.z)/dt;brake=(pv.sp-sp)/dt>3?1:Math.max(0,pv.brake-dt*2);}
    if(V.me&&V.v!=null){sp=Math.abs(V.v);const keys=window.Vehicles?._keys||{},pressed=!!((V.id!=="roadster"&&keys[" "])||keys.s||keys.arrowdown||window.__mobBrake);const decel=pv?(Math.abs(pv.v||0)-sp)/dt:0;const target=pressed&&sp>.2?1:clamp((decel-1.5)/4,0,1);brake=(pv?.brake||0)+(target-(pv?.brake||0))*(1-Math.exp(-dt*9));}
    PREV.set(o,{p:pos,sp,brake,v:V.v});
    for(let i=0;i<layout.matrices.length;i++){
      _m2.multiplyMatrices(W,layout.matrices[i]);LAMP.setMatrixAt(nl,_m2);
      if(i<2)_c.setRGB(1,.95,.84).multiplyScalar((.6+3.2*lit)*br);
      else _c.setRGB(1,.06,.04).multiplyScalar((.35+.9*lit+2.2*brake)*br);
      LAMP.setColorAt(nl++,_c);
    }
    const nose=new T.Vector3(0,layout.y,layout.z).applyMatrix4(W);
    if(V.me&&SPOT){
      const target=new T.Vector3(0,layout.y-1.2,layout.z+14).applyMatrix4(W);
      mine={nose,target};
    }
    const fwd=new T.Vector3().setFromMatrixColumn(W,2);fwd.y=0;
    if(fwd.lengthSq()<1e-6)continue;fwd.normalize();
    const L=V.moto?9:V.bus?16:13,PW=V.moto?3.2:V.bus?6:5,fx=nose.x,fz2=nose.z;
    const h0=hAt(fx,fz2),h1=hAt(fx+fwd.x*L,fz2+fwd.z*L);
    const poolStrength=clamp(1-Math.max(0,nose.y-h0-1.5)/4,0,1);
    if(!poolStrength)continue;
    const yaw=Math.atan2(fwd.x,fwd.z),pitch=-Math.atan2(h1-h0,L);
    _e.set(pitch,yaw,0,"YXZ");_q.setFromEuler(_e);_m.compose(_v.set(fx,h0+0.18,fz2),_q,_s.set(PW,1,L));POOL.setMatrixAt(np,_m);
    _c.setRGB(1,1,1).multiplyScalar(0.55*lit*br*poolStrength);POOL.setColorAt(np,_c);np++;}
  LAMP.count=nl;POOL.count=np;LAMP.instanceMatrix.needsUpdate=true;LAMP.instanceColor.needsUpdate=true;POOL.instanceMatrix.needsUpdate=true;if(POOL.instanceColor)POOL.instanceColor.needsUpdate=true;
  if(SPOT){const on=mine&&(!window.GFX||GFX.tier!=="low");SPOT.intensity=on?18*lit*br:0;if(on){SPOT.position.copy(mine.nose);SPOT.target.position.copy(mine.target);SPOT.updateMatrixWorld();SPOT.target.updateMatrixWorld();}ST.spot=!!on;}
  ST.cars=nc;ST.lamps=nl;ST.pools=np;}
API.stats=()=>Object.assign({mobile:MOBILE,drawCalls:ST.lamps?2:0},ST);
(function wait(n){const g=window.__g;if(g&&g.scene&&g.camera&&g.hAt){G=g;try{init();}catch(e){console.warn("[car-lights]",e);}}else if(n<2400)setTimeout(()=>wait(n+1),100);})(0);
})();
