/* plinth-fix.js — 뜬 건물 밑에 기단 치마 붙이기 (2026-11-29, 도로 고르기 후속)
   도로 고르기(roads.js 2b)로 둘레 땅이 낮아졌거나 땅 메시 삼각형이 꼭짓점 사이에서 꺼진 곳에서, 건물 바닥과 땅 사이가 떠 보였다.
   전용 모듈(zone-*.js, woosuk.js, b300.js 등)마다 고치지 않고 여기서 한 번에 막는다.
   - 건물(G.B)마다 외곽선 0.6m 안에 있는 건물 메시 꼭짓점의 최저 높이 = 그 건물의 실제 바닥(B0)
     (숨긴 재질, 도로, 땅, 덮개, InstancedMesh, 사람, 차는 빼고 센다. 외곽선 밖 데크, 다리는 안 들어간다)
   - 외곽선 0.4m 바깥 땅(Roads.groundHeight)을 2m 간격으로 재서 B0 보다 0.1m 넘게 낮은 구간에만
     외곽선을 따라 B0+0.3 에서 땅-0.3 까지 세로 띠(석재, 콘크리트색)를 붙인다. 필로티처럼 일부러 띄운 곳은 B0 가 기둥 발이라 막지 않는다
   - 모든 띠는 메시 하나(재질 하나, 그리기 호출 1). 건물 모듈이 다 지어질 때까지(메시 수가 멈출 때까지, 최대 60초) 기다렸다가 짓고, 30초 뒤 한 번 더 다시 짓는다
   - 301, 302동은 eng-towers.js 가 직접 고치므로 건너뛴다. ?plinth=0 끔
   API: window.PlinthFix = { ready, stats, rebuild() } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.PlinthFix={ready:false,off:QS.get("plinth")==="0",stats:{}};
if(API.off)return;
const SKIP=new Set(["301","302"]);
let mesh=null;

function pip(x,z,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],zi=P[i][1],xj=P[j][0],zj=P[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function edgeDist(x,z,P){let best=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const ax=P[j][0],az=P[j][1],dx=P[i][0]-ax,dz=P[i][1]-az,L=dx*dx+dz*dz||1e-9;let t=((x-ax)*dx+(z-az)*dz)/L;t=t<0?0:t>1?1:t;const d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<best)best=d;}return best;}
const hidden=m=>{const M=m.material;if(!M)return true;if(Array.isArray(M))return M.every(q=>!q||q.visible===false);return M.visible===false;};

function build(G){
  const t0=performance.now(),R=window.Roads,gh=R&&R.groundHeight?R.groundHeight:G.hAt;
  const B=(G.B||[]).filter(b=>b&&b.p&&b.p.length>2&&!b.collapsed&&!SKIP.has(String(b.dong||"")));
  // 건물 격자(16m)
  const GC=16,grid=new Map();
  for(const b of B){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of b.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
    b._pf={bb:[x0-0.6,z0-0.6,x1+0.6,z1+0.6],B0:1e9};for(let i=Math.floor(b._pf.bb[0]/GC);i<=Math.floor(b._pf.bb[2]/GC);i++)for(let j=Math.floor(b._pf.bb[1]/GC);j<=Math.floor(b._pf.bb[3]/GC);j++){const k=i+","+j;let l=grid.get(k);if(!l){l=[];grid.set(k,l);}l.push(b);}}
  // 건물 메시 꼭짓점 훑기
  const v=new T.Vector3(),bx=new T.Box3();let nMesh=0,nVert=0;const BIG=new Set();
  G.scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"&&o.geometry.parameters&&o.geometry.parameters.width>800)BIG.add(o);});
  G.scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o===mesh||BIG.has(o)||hidden(o))return;
    const nm=o.name||"";if(/^roads/.test(nm))return;
    for(let p=o.parent;p;p=p.parent){if(/^roads/.test(p.name||""))return;}
    const g=o.geometry,P=g&&g.attributes&&g.attributes.position;if(!P||P.count<4)return;
    if(!g.boundingBox)g.computeBoundingBox();o.updateWorldMatrix(true,false);bx.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    if(bx.max.x-bx.min.x>900||bx.max.z-bx.min.z>900)return;
    // 이 메시 상자에 걸리는 건물이 없으면 건너뜀
    let any=false;for(let i=Math.floor(bx.min.x/GC);i<=Math.floor(bx.max.x/GC)&&!any;i++)for(let j=Math.floor(bx.min.z/GC);j<=Math.floor(bx.max.z/GC);j++)if(grid.has(i+","+j)){any=true;break;}
    if(!any)return;nMesh++;const M=o.matrixWorld.elements;const A=P.array,st=P.isInterleavedBufferAttribute?P.data.stride:3,off=P.isInterleavedBufferAttribute?P.offset:0;
    for(let k=0;k<P.count;k++){const a=k*st+off;const x0=A[a],y0=A[a+1],z0=A[a+2];
      const x=M[0]*x0+M[4]*y0+M[8]*z0+M[12],y=M[1]*x0+M[5]*y0+M[9]*z0+M[13],z=M[2]*x0+M[6]*y0+M[10]*z0+M[14];
      const l=grid.get(Math.floor(x/GC)+","+Math.floor(z/GC));if(!l)continue;nVert++;
      for(const b of l){const f=b._pf;if(y>=f.B0||x<f.bb[0]||x>f.bb[2]||z<f.bb[1]||z>f.bb[3])continue;if(edgeDist(x,z,b.p)<=0.6)f.B0=y;}}});
  // 띠 만들기
  const pos=[],nor=[];let nB=0,nSeg=0,worst=0,list=[];
  for(const b of B){const B0=b._pf.B0;if(B0>1e8)continue;const P=b.p;let ar=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];ar+=a[0]*c[1]-c[0]*a[1];}const sg=ar>0?1:-1;let used=false,bw=0;
    for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.1)continue;const nx=dz/L*sg,nz=-dx/L*sg;// 바깥 법선
      const n=Math.max(1,Math.ceil(L/2));const S=[];for(let j=0;j<=n;j++){const t=j/n,x=a[0]+dx*t,z=a[1]+dz*t;const g=gh(x+nx*0.4,z+nz*0.4);S.push([x+nx*0.06,z+nz*0.06,g]);}
      for(let j=0;j<n;j++){const p=S[j],q=S[j+1];const fp=B0-p[2],fq=B0-q[2];if(fp<=0.1&&fq<=0.1)continue;const top=B0+0.3,yp=Math.min(top-0.05,p[2]-0.3),yq=Math.min(top-0.05,q[2]-0.3);
        pos.push(p[0],yp,p[1], q[0],yq,q[1], q[0],top,q[1], p[0],yp,p[1], q[0],top,q[1], p[0],top,p[1]);for(let r=0;r<6;r++)nor.push(nx,0,nz);nSeg++;used=true;bw=Math.max(bw,fp,fq);}}
    if(used){nB++;worst=Math.max(worst,bw);list.push((b.dong||b.name||b.i)+":"+bw.toFixed(1));}}
  if(mesh){G.scene.remove(mesh);mesh.geometry.dispose();mesh=null;}
  if(pos.length){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(nor,3));g.computeBoundingSphere();
    const mat=API.mat||(API.mat=new T.MeshLambertMaterial({color:"#b7b2a8",side:T.DoubleSide}));mesh=new T.Mesh(g,mat);mesh.name="plinth-fix";mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;G.scene.add(mesh);}
  API.mesh=mesh;API.stats={buildings:nB,segments:nSeg,worstM:+worst.toFixed(2),meshes:nMesh,verts:nVert,ms:Math.round(performance.now()-t0),list:list.slice(0,60)};API.ready=true;
}
API.rebuild=()=>{const G=window.__g;if(G&&G.scene)build(G);};
// 건물 모듈이 다 지어질 때까지 기다림: 도로, buildings.js 준비 뒤 장면 메시 수가 3초 동안 그대로이면(최대 60초)
(function wait(){const G=window.__g,t0=performance.now();let last=-1,same=0;
  const tick=()=>{const G=window.__g;if(!G||!G.scene||!G.B){return setTimeout(tick,1000);}
    const rdy=(!window.Roads||Roads.ready||Roads.off)&&(!window.BUILDINGS||BUILDINGS.ready||BUILDINGS.off);
    let n=0;G.scene.traverse(o=>{if(o.isMesh)n++;});if(rdy&&n===last)same++;else same=0;last=n;
    if((rdy&&same>=2)||performance.now()-t0>60000){try{build(G);}catch(e){console.warn("[plinth-fix]",e);API.ready=true;API.error=String(e);}setTimeout(()=>{try{build(G);}catch(e){console.warn("[plinth-fix]",e);}},30000);return;}
    setTimeout(tick,1500);};void G;tick();})();
})();
