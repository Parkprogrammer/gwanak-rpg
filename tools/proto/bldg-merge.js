/* 시제품(로드 안 함, 2026-11-29 매시간 개선 1회차): buildings.js 이전 구조(MATS[style] 공유 재질) 기준 건물 병합+외관 셰이더.
   ?gfx=low 그리기 호출 정문 771→557 등 25~30% 감소를 확인했으나, 같은 시각 buildings.js(건물별 재질, 거리 LOD, 파라펫)가 들어와 그대로는 못 씀.
   다음에 쓸 때: buildings.js 의 '멀리용' 지오메트리, 같은 재질 배열끼리만 칸별로 합치고, 가까운 건물은 개별 메시 유지. 자세한 건 project/memory/hourly-log.md */
/* bldg-look.js — 건물 외관 사실감 + 그리기 호출 줄이기 (2026-11-29 매시간 개선)
   1) 병합: 건물 404채(채마다 지붕, 벽 2호출 = 808호출)를 240m 칸 × 외벽 종류별 메시로 합친다.
      원래 b.mesh 는 그대로 두되 visible=false (레이캐스트, tour.js 의 재질 참조는 그대로 동작, three 레이캐스트는 visible 을 안 본다).
      부수기(b.ch 생김), 복구(restoreAll 이 visible=true)는 매 프레임 b.ch/b.collapsed 를 보고 그 칸만 다시 합친다.
   2) 외관(셰이더, 텍스처 추가 0): 건물마다 색, 밝기 조금씩 다르게, 바닥 접지 AO, 위로 갈수록 밝은 하늘 차폐(구운 AO 흉내),
      옥상 난간(파라펫 0.7m, 바깥, 안쪽 면) + 콘크리트/알루미늄 갓돌 띠와 그 아래 그림자 줄, 옥상 색 다양화(초록 우레탄, 회색 방수),
      밤 창문 불빛 무늬를 건물마다 다른 칸에서 시작(모든 건물이 같은 창만 켜지던 것).
   ?bl=0 이면 끔(전후 비교). window.BldgLook.stats */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const API=window.BldgLook={ready:false,stats:{}};
if(new URLSearchParams(location.search).get("bl")==="0")return;
const CELL=240,PARA=0.7,INSET=0.22;
const CAPCOL={brick:[0.62,0.60,0.56],concrete:[0.58,0.57,0.54],dorm:[0.64,0.62,0.58],stone:[0.60,0.58,0.54],glass:[0.10,0.11,0.12],dark:[0.08,0.08,0.09]};
const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return (h%10007)/10007;};

const VDECL="#include <common>\nattribute vec3 blk;varying vec3 vBlk;";
const VBODY="#include <begin_vertex>\nvBlk=blk;";
const FILL={value:new T.Color(0.12,0.12,0.12)}; // 땅, 하늘에서 되튄 빛(구운 GI 흉내): 그늘진 외벽이 너무 까맣던 것
function patchWall(m,st){if(m.userData.blPatched)return;m.userData.blPatched=true;const cap=CAPCOL[st]||CAPCOL.concrete;
  const U={blCap:{value:new T.Vector3(cap[0],cap[1],cap[2])},blFill:FILL};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>",VDECL).replace("#include <begin_vertex>",VBODY);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vBlk;uniform vec3 blCap,blFill;")
     .replace("#include <map_fragment>",`#include <map_fragment>
{float h=vBlk.x,H=max(vBlk.y,1.0),rn=vBlk.z;
 diffuseColor.rgb*=(vec3(1.0)+(rn-0.5)*vec3(0.14,0.10,0.06))*(0.92+0.16*fract(rn*7.13));
 float cap=step(H-0.02,h);
 diffuseColor.rgb=mix(diffuseColor.rgb,blCap*(0.92+0.1*fract(rn*3.3)),cap);
 diffuseColor.rgb*=1.0-0.38*step(H-0.22,h)*(1.0-cap);
 float ao=mix(0.52,1.0,smoothstep(0.2,2.8,h))*(0.86+0.14*smoothstep(0.0,H,h));
 diffuseColor.rgb*=ao;}`)
     .replace("#include <emissivemap_fragment>",`#ifdef USE_EMISSIVEMAP
 {vec2 o=vec2(floor(vBlk.z*8.0),floor(fract(vBlk.z*13.0)*8.0))*0.125;
 totalEmissiveRadiance*=texture2D(emissiveMap,vEmissiveMapUv+o).rgb;}
#endif
 totalEmissiveRadiance*=(1.0-step(vBlk.y-0.3,vBlk.x))*smoothstep(0.8,2.0,vBlk.x);
 totalEmissiveRadiance+=diffuseColor.rgb*blFill;`);};
  m.customProgramCacheKey=()=>"bl-wall";m.needsUpdate=true;}
function patchRoof(m){if(m.userData.blPatched)return;m.userData.blPatched=true;
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace("#include <common>",VDECL).replace("#include <begin_vertex>",VBODY);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vBlk;")
     .replace("#include <map_fragment>",`#include <map_fragment>
{float rn=vBlk.z;vec3 c=diffuseColor.rgb;float l=dot(c,vec3(0.3,0.59,0.11));
 vec3 grey=vec3(0.30,0.295,0.28)*clamp(l*6.0,0.7,1.25);
 diffuseColor.rgb=mix(grey,c,step(0.32,fract(rn*3.71)))*(0.86+0.24*fract(rn*11.3));}`);};
  m.customProgramCacheKey=()=>"bl-roof";m.needsUpdate=true;}

/* 한 건물 → 지붕 삼각형 / 벽+난간 삼각형 배열 (월드 좌표로 굽기) */
function bake(b,R,W){const g=b.mesh.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;const oy=b.mesh.position.y,H=b.H,rn=hash(b.dong||b.name||b.i);
  const gr=g.groups&&g.groups.length?g.groups:[{start:0,count:pa.count,materialIndex:1}];
  const push=(A,i,y,flipN,inset,hv)=>{const nx=na.getX(i),ny=na.getY(i),nz=na.getZ(i),s=flipN?-1:1;
    A.p.push(pa.getX(i)-nx*inset,y+oy,pa.getZ(i)-nz*inset);A.n.push(nx*s,ny*s,nz*s);A.u.push(ua?ua.getX(i):0,ua?ua.getY(i):0);A.b.push(hv==null?y:hv,H,rn);};
  for(const gp of gr){const end=Math.min(pa.count,gp.start+gp.count);
    for(let t=gp.start;t+2<end;t+=3){
      if(gp.materialIndex===0){// 뚜껑: 바닥 뚜껑은 안 보이니 버린다
        if(na.getY(t)<-0.5)continue;for(let k=0;k<3;k++)push(R,t+k,pa.getY(t+k),false,0);R.tris++;continue;}
      for(let k=0;k<3;k++)push(W,t+k,pa.getY(t+k),false,0);W.tris++;
      if(Math.abs(na.getY(t))>0.5)continue;
      // 난간: 벽 삼각형을 [H, H+PARA] 로 옮긴 바깥면 + 안쪽으로 들인 뒤집힌 면
      const top=k=>pa.getY(t+k)>H*0.5?H+PARA:H;
      for(let k=0;k<3;k++)push(W,t+k,top(k),false,0,H+0.01);
      for(const k of [0,2,1])push(W,t+k,top(k),true,INSET,H+0.01);W.tris+=2;}}}
function build(G){
  const MATS=G.MATS;for(const st in MATS){patchRoof(MATS[st][0]);patchWall(MATS[st][1],st);}
  const cells=new Map();
  for(const b of G.B){if(!b.mesh||!b.mesh.geometry||!MATS[b.style])continue;const k=Math.floor(b.c[0]/CELL)+","+Math.floor(b.c[1]/CELL)+","+b.style;
    if(!cells.has(k))cells.set(k,{st:b.style,list:[],mesh:null,sig:""});cells.get(k).list.push(b);}
  const S={cells:cells.size,buildings:G.B.length,rebuilds:0,tris:0};API.stats=S;
  const make=c=>{const R={p:[],n:[],u:[],b:[],tris:0},W={p:[],n:[],u:[],b:[],tris:0};
    for(const b of c.list)if(!b.ch&&!b.collapsed)bake(b,R,W);
    const geo=new T.BufferGeometry();const cat=k=>R[k].concat(W[k]);
    geo.setAttribute("position",new T.Float32BufferAttribute(cat("p"),3));geo.setAttribute("normal",new T.Float32BufferAttribute(cat("n"),3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(cat("u"),2));geo.setAttribute("blk",new T.Float32BufferAttribute(cat("b"),3));
    geo.addGroup(0,R.tris*3,0);geo.addGroup(R.tris*3,W.tris*3,1);geo.computeBoundingSphere();geo.computeBoundingBox();
    if(c.mesh){c.mesh.geometry.dispose();c.mesh.geometry=geo;}
    else{c.mesh=new T.Mesh(geo,MATS[c.st]);c.mesh.name="bldg-merged";c.mesh.castShadow=true;c.mesh.receiveShadow=true;c.mesh.matrixAutoUpdate=false;c.mesh.updateMatrix();G.scene.add(c.mesh);}
    c.mesh.visible=R.tris+W.tris>0;return R.tris+W.tris;};
  const sigOf=c=>{let s="";for(const b of c.list)s+=(b.ch||b.collapsed)?"1":"0";return s;};
  for(const c of cells.values()){c.sig=sigOf(c);S.tris+=make(c);for(const b of c.list)b.mesh.visible=false;}
  // 매 프레임: 부수기, 복구 감지(404번 비교, 가벼움)
  let SUN=null,HEMI=null,fr=0;G.scene.traverse(o=>{if(o.isDirectionalLight&&!SUN)SUN=o;if(o.isHemisphereLight&&!HEMI)HEMI=o;});
  const fill=()=>{if(!SUN||!HEMI)return;const c=FILL.value;c.copy(SUN.color).multiplyScalar(SUN.intensity*0.075);c.r+=HEMI.color.r*HEMI.intensity*0.05;c.g+=HEMI.color.g*HEMI.intensity*0.05;c.b+=HEMI.color.b*HEMI.intensity*0.05;};fill();
  const tick=()=>{if((fr++&31)===0)fill();for(const c of cells.values()){let dirty=false;const L=c.list;
      for(let i=0;i<L.length;i++){const b=L[i];if(b.mesh.visible){b.mesh.visible=false;dirty=true;}if(((b.ch||b.collapsed)?"1":"0")!==c.sig.charAt(i))dirty=true;}
      if(dirty){c.sig=sigOf(c);make(c);S.rebuilds++;}}
    requestAnimationFrame(tick);};
  requestAnimationFrame(tick);
  API.cells=cells;API.ready=true;dispatchEvent(new CustomEvent("bldglook:ready",{detail:S}));
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.MATS&&G.scene&&G.B.length&&G.B[0].mesh)try{build(G);}catch(e){console.warn("[bldg-look]",e);}else if(n<600)setTimeout(()=>wait(n+1),100);})(0);
})();
