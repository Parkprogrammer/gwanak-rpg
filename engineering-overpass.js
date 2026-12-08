/* 공대 테니스장 위 다리 (engineering-overpass.js, 2026-12-04)
   공대 테니스장 A와 B&C 사이 차도(OSM 457001535, bridge=yes)는 코트 위를 건너는 짧은 다리다.
   카카오 로드뷰(2026-08, 다리 위)에서 왕복 2차로 양쪽에 주차칸이 있고 인도 없이 바로 쇠 난간이 선다. 모양만 참고했다.
   - roads.js: 노면을 두 끝 사이 한 직선 경사로 펴고(SportsPads.overpass), 다리 위 인도를 빼고, 양쪽에 쇠 난간.
   - sports-pad.js: 다리 밑에 보이는 땅만 코트 높이로 내린다(걷기, 차 높이는 노면 그대로).
   - 이 파일: 다리 몸체. 양쪽 연석 띠, 거더 옆면, 바닥판 밑면, 교각(기둥 둘과 머리보), 양 끝 교대 벽. 그리기 호출 1(정점색 한 묶음).
   쉬는 틈에 읽는다(idle-mods.js). ?overpass=0 끄기. window.EngineeringOverpass.stats */
(function(){
"use strict";
const API=window.EngineeringOverpass=Object.assign(window.EngineeringOverpass||{},{ready:false,stats:{}});
if(new URLSearchParams(location.search).get("overpass")==="0"){API.off=true;API.ready=true;return;}

function build(G){
  const T=THREE,R=Roads,SP=window.SportsPads,br=SP?.overpass?.bridge;if(!br){API.skipped="no bridge";return;}
  const pad=(SP.pads||[]).find(p=>p.id==="etA"||p.id==="etBC");if(!pad||pad.level==null){API.skipped="no courts";return;}
  const BASE=G.BASE??40,low=pad.level-BASE;
  const [A,B]=br,dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
  const at=(s,d)=>[A[0]+ux*s+nx*d,A[1]+uz*s+nz*d];
  const deck=s=>{const p=at(s,0);return R.groundHeight(p[0],p[1]);};
  // 차도 가장자리: 다리 가운데에서 포장 끝을 잰다
  let half=5.5;{const s=L/2;for(let d=3;d<=9;d+=.1){const p=at(s,d),q=at(s,-d);if(R.isRoad(p[0],p[1])||R.isRoad(q[0],q[1]))half=d;}}
  // 난간 밖으로 1.4m 콘크리트 턱(캔틸레버)을 양쪽 똑같이 내어 다리 옆선을 반듯하게 한다(2026-12-08 사용자 요청).
  const EDGE=half+1.4,GIRDER=1.15,CURBH=.15;
  const P=[],N=[],C=[],I=[];
  const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
  const cFace=col(0xb3afa6),cSoffit=col(0x8a877f),cCurb=col(0xc9c5bb),cPier=col(0xa4a097),cAbut=col(0x9d998f);
  const quad=(a,b,c,d,n,cl)=>{const k=P.length/3;P.push(...a,...b,...c,...d);for(let i=0;i<4;i++){N.push(...n);C.push(...cl);}I.push(k,k+1,k+2,k,k+2,k+3);};
  const v3=(p,y)=>[p[0],y,p[1]];
  // 길 방향 상자: 가운데(s,d), 반길이 hs, 반폭 hd, 아래 y0 위 y1
  function box(s,d,hs,hd,y0,y1,cl){
    const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>at(s+a*hs,d+b*hd));
    const faces=[[c[0],c[1],[-nx,0,-nz]],[c[1],c[2],[ux,0,uz]],[c[2],c[3],[nx,0,nz]],[c[3],c[0],[-ux,0,-uz]]];
    for(const [p,q,n] of faces)quad(v3(p,y0),v3(q,y0),v3(q,y1),v3(p,y1),n,cl);
    quad(v3(c[0],y1),v3(c[1],y1),v3(c[2],y1),v3(c[3],y1),[0,1,0],cl);}
  const STEP=1.5;let n=0;
  for(let s=0;s<L-1e-6;s+=STEP){const s1=Math.min(L,s+STEP),y0=deck(s),y1=deck(s1);
    for(const side of [-1,1]){
      const o0=at(s,side*EDGE),o1=at(s1,side*EDGE),i0=at(s,side*(half-.1)),i1=at(s1,side*(half-.1));
      quad(v3(i0,y0+CURBH),v3(i1,y1+CURBH),v3(o1,y1+CURBH),v3(o0,y0+CURBH),[0,1,0],cCurb);              // 연석 띠(난간 자리)
      quad(v3(o0,y0-GIRDER),v3(o1,y1-GIRDER),v3(o1,y1+CURBH),v3(o0,y0+CURBH),[nx*side,0,nz*side],cFace); // 거더 바깥면
      quad(v3(i0,y0),v3(i1,y1),v3(i1,y1+CURBH),v3(i0,y0+CURBH),[-nx*side,0,-nz*side],cCurb);           // 연석 턱
    }
    const a0=at(s,-EDGE),a1=at(s1,-EDGE),b0=at(s,EDGE),b1=at(s1,EDGE);
    quad(v3(a0,y0-GIRDER),v3(b0,y0-GIRDER),v3(b1,y1-GIRDER),v3(a1,y1-GIRDER),[0,-1,0],cSoffit);n++;}   // 바닥판 밑면
  // 교각: 기둥 둘과 머리보
  const spans=Math.max(2,Math.round(L/16));let piers=0;
  for(let k=1;k<spans;k++){const s=L*k/spans,y=deck(s)-GIRDER;
    for(const d of [-half*.55,half*.55])box(s,d,.45,.45,low-.6,y-.55,cPier);
    box(s,0,.55,EDGE-.3,y-.6,y,cPier);piers++;}
  // 교대: 다리 밑 땅이 양 끝에서 다시 오르는 곳을 막는 벽과 날개벽
  for(const [s,dir] of [[4.6,1],[L-4.6,-1]]){const y=deck(s)-GIRDER;
    const a=at(s,-EDGE-.3),b=at(s,EDGE+.3);
    if(dir>0)quad(v3(b,low-.8),v3(a,low-.8),v3(a,y),v3(b,y),[ux,0,uz],cAbut);
    else quad(v3(a,low-.8),v3(b,low-.8),v3(b,y),v3(a,y),[-ux,0,-uz],cAbut);
    for(const d of [-EDGE-.15,EDGE+.15])box(s-dir*2.3,d,2.3,.15,low-.8,y,cAbut);}
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(P,3));geo.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,mat);mesh.name="engineering-overpass";mesh.castShadow=mesh.receiveShadow=true;
  G.scene.add(mesh);API.mesh=mesh;
  API.stats={length:+L.toFixed(1),half:+half.toFixed(2),piers,clearance:+(deck(L/2)-GIRDER-low).toFixed(2),tris:I.length/3,segments:n};
}

const t0=performance.now();
function boot(){const G=window.__g;
  if(!G||!G.scene||!G.hAt||!window.THREE)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&performance.now()-t0<60000)return setTimeout(boot,400);
  if(!window.Roads||Roads.off||!Roads.isRoad||!Roads.groundHeight){API.ready=true;API.skipped="roads off";return;}
  try{build(G);}catch(e){console.warn("[OVERPASS]",e);API.error=String(e&&e.stack||e);}
  API.ready=true;}
boot();
})();
