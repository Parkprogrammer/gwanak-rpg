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
const BOX=new WeakMap(),PREV=new WeakMap();
const _m=new T.Matrix4(),_m2=new T.Matrix4(),_v=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_c=new T.Color(),_b=new T.Box3();
// 차 모양 상자(차 자신의 좌표, 앞 = +z). 처음 한 번만 잰다
function boxOf(o){let b=BOX.get(o);if(b)return b;const p=o.position.clone(),q=o.quaternion.clone(),s=o.scale.clone(),par=o.parent;
  o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);o.updateMatrixWorld(true);
  let pm=null;if(par){pm=par.matrixWorld.clone();par.matrixWorld.identity();o.updateMatrixWorld(true);}
  _b.makeEmpty();o.traverse(c=>{if(c.isMesh&&!c.isSprite&&c.geometry){c.geometry.computeBoundingBox&&!c.geometry.boundingBox&&c.geometry.computeBoundingBox();if(c.geometry.boundingBox){const bb=c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld);_b.union(bb);}}});
  if(par&&pm)par.matrixWorld.copy(pm);o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);o.updateMatrixWorld(true);
  if(_b.isEmpty())_b.set(new T.Vector3(-0.9,0,-2.2),new T.Vector3(0.9,1.5,2.2));b={min:_b.min.clone(),max:_b.max.clone()};BOX.set(o,b);return b;}
function shown(o){for(let q=o;q;q=q.parent){if(!q.visible)return false;if(q===G.scene)return true;}return false;}
function vehicles(){const out=[];const A=window.ASSETS;
  if(A&&A.traffic)for(const t of A.traffic)if(t&&t.o)out.push({o:t.o,moto:t.lane>3});
  if(G.buses)for(const b of G.buses)if(b&&b.mesh)out.push({o:b.mesh,bus:true});
  try{const D=window.Vehicles&&Vehicles._D;if(D&&D.on&&D.mesh)out.push({o:D.mesh,moto:D.spec&&D.spec.kind==="moto",me:true,v:D.v});}catch(e){}
  try{const o=window.Taxi&&Taxi.obj&&Taxi.obj();if(o)out.push({o});}catch(e){}
  return out;}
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
  setInterval(tick,50);API.ready=true;}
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
  for(const V of vehicles()){if(nc>=MAXV)break;const o=V.o;if(!shown(o))continue;o.updateMatrixWorld();const W=o.matrixWorld;_v.setFromMatrixPosition(W);if(_v.distanceTo(cam)>320)continue;nc++;
    const b=boxOf(o);const w=b.max.x-b.min.x,h=b.max.y-b.min.y,len=b.max.z-b.min.z;
    // 브레이크: 앞으로 가는 속도가 줄면
    const pv=PREV.get(o);const pos=_v.clone();let sp=0,brake=0;if(pv){sp=pos.distanceTo(pv.p)/dt;brake=(pv.sp-sp)/dt>3?1:Math.max(0,pv.brake-dt*2);}
    if(V.me&&V.v!=null){sp=Math.abs(V.v);brake=pv&&Math.abs(pv.v||0)-sp>0.15?1:Math.max(0,(pv?pv.brake:0)-dt*2);}
    PREV.set(o,{p:pos,sp,brake,v:V.v});
    const ly=b.min.y+Math.min(0.75,h*0.38),fz=b.max.z+0.03,rz=b.min.z-0.03,xs=V.moto?[0]:[-w*0.33,w*0.33];
    const lw=V.bus?0.35:V.moto?0.16:0.24,lh=V.bus?0.2:0.12;
    for(const x of xs){// 전조등
      _m.compose(_v.set(x,ly,fz),_q.identity(),_s.set(lw,lh,0.05));_m2.multiplyMatrices(W,_m);LAMP.setMatrixAt(nl,_m2);_c.setRGB(1,0.95,0.84).multiplyScalar((0.6+3.2*lit)*br);LAMP.setColorAt(nl,_c);nl++;
      _m.compose(_v.set(x*1.05,ly+(V.bus?0.1:0.05),rz),_q.identity(),_s.set(lw*0.9,lh*0.85,0.05));_m2.multiplyMatrices(W,_m);LAMP.setMatrixAt(nl,_m2);_c.setRGB(1,0.06,0.04).multiplyScalar((0.35+0.9*lit+2.2*brake)*br);LAMP.setColorAt(nl,_c);nl++;}
    // 도로 빛 웅덩이: 차 앞 끝에서 앞으로 길이 L
    W.decompose(_s,_q,_v);const fwd=new T.Vector3(0,0,1).applyQuaternion(_q);fwd.y=0;if(fwd.lengthSq()<1e-6)continue;fwd.normalize();
    const L=V.moto?9:V.bus?16:13,PW=V.moto?3.2:V.bus?6:5;const fx=_v.x+fwd.x*(b.max.z*_s.z),fz2=_v.z+fwd.z*(b.max.z*_s.z);
    const h0=hAt(fx,fz2),h1=hAt(fx+fwd.x*L,fz2+fwd.z*L);const yaw=Math.atan2(fwd.x,fwd.z),pitch=-Math.atan2(h1-h0,L);
    _e.set(pitch,yaw,0,"YXZ");_q.setFromEuler(_e);_m.compose(_v.set(fx,h0+0.18,fz2),_q,_s.set(PW,1,L));POOL.setMatrixAt(np,_m);
    _c.setRGB(1,1,1).multiplyScalar(0.55*lit*br);POOL.setColorAt(np,_c);np++;
    if(V.me)mine={x:fx,y:h0+ly,z:fz2,fwd,L};}
  LAMP.count=nl;POOL.count=np;LAMP.instanceMatrix.needsUpdate=true;LAMP.instanceColor.needsUpdate=true;POOL.instanceMatrix.needsUpdate=true;if(POOL.instanceColor)POOL.instanceColor.needsUpdate=true;
  if(SPOT){const on=mine&&(!window.GFX||GFX.tier!=="low");SPOT.intensity=on?18*lit*br:0;if(on){SPOT.position.set(mine.x,mine.y+0.2,mine.z);SPOT.target.position.set(mine.x+mine.fwd.x*14,mine.y-1.2,mine.z+mine.fwd.z*14);SPOT.target.updateMatrixWorld();}ST.spot=!!on;}
  ST.cars=nc;ST.lamps=nl;ST.pools=np;}
API.stats=()=>Object.assign({mobile:MOBILE,drawCalls:ST.lamps?2:0},ST);
(function wait(n){const g=window.__g;if(g&&g.scene&&g.camera&&g.hAt){G=g;try{init();}catch(e){console.warn("[car-lights]",e);}}else if(n<2400)setTimeout(()=>wait(n+1),100);})(0);
})();
