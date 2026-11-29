/* nature-kit.js — 야외식물원(garden.js)과 등산로(trails.js)가 같이 쓰는 도구 (2026-11-29, 식물원, 등산로 스레드)
   - 정점 버퍼 도우미(B): three 도형을 행렬, 정점색, uv(아틀라스 칸), leaf 값과 함께 하나의 버퍼로 모음 → 메시 하나 = 그리기 호출 하나
   - 나무꼴: 활엽수(느티, 단풍, 참나무 느낌의 수관 덩이 여럿), 소나무(붉은 줄기, 납작한 층 수관), 버드나무(늘어진 가지 커튼), 관목 덩이(꽃 점), 바위
   - leaf 속성: 1 이면 인스턴스 색을 받고(수관, 꽃), 0 이면 정점색 그대로(줄기). 줄기가 단풍색으로 물들지 않게 하는 셰이더 고리
   - 아틀라스: 안내판 글자를 캔버스 한 장에 그려 소품 메시와 같은 재질로(호출 수 늘리지 않음). 왼쪽 위 8px 은 흰 칸(글자 없는 면)
   - 거리 인스턴서: 위치가 많고 넓게 퍼진 인스턴스(등산로 나무, 바위)를 64m 칸으로 나눠, 카메라 둘레 칸만 InstancedMesh 앞쪽에 채운다
   - 물 재질: 고인 물(연못, 호수, 반사), 흐르는 물(계곡, 잔물결 노멀맵이 물길 방향으로 흐름)
   - 계절 색: body.dataset.season(spring, summer, autumn, winter)
   API: window.NatureKit */
(function(){
"use strict";
const T=window.THREE;if(!T){window.NatureKit=null;return;}
const QS=new URLSearchParams(location.search);
const MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<760;
const LOW=QS.get("gfx")==="low"||MOBILE;
const K=window.NatureKit={T,MOBILE,LOW};
const tr=s=>(window.I18N&&I18N.t)?I18N.t(s):s;K.tr=tr;
// 결정적 난수
K.rng=seed=>{let s=(seed>>>0)%2147483647||1;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};};
K.season=()=>{const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";};
K.pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
K.segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1e-9;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);};
K.lineDist=(x,z,P)=>{let m=1e9;for(let i=0;i<P.length-1;i++){const d=K.segDist(x,z,P[i],P[i+1]);if(d<m)m=d;}return m;};
K.polyDist=(x,z,P)=>{let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const d=K.segDist(x,z,P[j],P[i]);if(d<m)m=d;}return m;};
K.chaikin=(P,n,closed)=>{let A=P;for(let k=0;k<n;k++){const B=[];const L=A.length;for(let i=0;i<(closed?L:L-1);i++){const a=A[i],b=A[(i+1)%L];B.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);}if(!closed){B.unshift(A[0]);B.push(A[L-1]);}A=B;}return A;};
// 폴리라인을 step m 간격으로 다시 찍기 → [{x,z,s,tx,tz}]
K.resample=(P,step)=>{const out=[];let s=0,next=0;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-6)continue;
    while(next<=s+L){const t=(next-s)/L;out.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,s:next});next+=step;}s+=L;}
  const e=P[P.length-1],l=out[out.length-1];if(l&&s-l.s>step*0.3)out.push({x:e[0],z:e[1],s});
  for(let i=0;i<out.length;i++){const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)];let tx=b.x-a.x,tz=b.z-a.z;const l2=Math.hypot(tx,tz)||1;out[i].tx=tx/l2;out[i].tz=tz/l2;}return out;};

/* ───────── 버퍼 ───────── */
const M4=new T.Matrix4(),N3=new T.Matrix3(),V=new T.Vector3(),VN=new T.Vector3(),CC=new T.Color();
K.WHITE_UV=[2/1024,1-2/1024];// 아틀라스(1024) 왼쪽 위 흰 칸
K.Buf=function(){return {p:[],n:[],c:[],u:[],l:[]};};
// geo 를 버퍼에: m 행렬, col 색(문자열/Color/함수(x,y,z)→[r,g,b]), uv: null(흰 칸) | [u0,v0,u1,v1] 면 평면 투영(geo 로컬 xy 를 0..1 로), leaf 값
K.add=function(b,geo,m,col,uv,leaf){const g=geo.index?geo.toNonIndexed():geo;if(!g.attributes.normal)g.computeVertexNormals();
  const P=g.attributes.position,Nn=g.attributes.normal,UV=g.attributes.uv;N3.getNormalMatrix(m);const fn=typeof col==="function"?col:null;if(!fn)CC.set(col||"#ffffff");
  const lf=leaf==null?0:leaf;
  for(let i=0;i<P.count;i++){V.fromBufferAttribute(P,i);const lx=V.x,ly=V.y,lz=V.z;V.applyMatrix4(m);VN.fromBufferAttribute(Nn,i).applyMatrix3(N3).normalize();b.p.push(V.x,V.y,V.z);b.n.push(VN.x,VN.y,VN.z);
    if(fn){const c=fn(lx,ly,lz,V.x,V.y,V.z);b.c.push(c[0],c[1],c[2]);}else b.c.push(CC.r,CC.g,CC.b);
    if(uv&&UV){b.u.push(uv[0]+(uv[2]-uv[0])*UV.getX(i),uv[1]+(uv[3]-uv[1])*UV.getY(i));}else b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l.push(lf);}
  if(g!==geo)g.dispose();return b;};
// 상자(축 정렬, 회전 ry) 빠르게
const BOX=new T.BoxGeometry(1,1,1);
K.box=function(b,cx,cy,cz,sx,sy,sz,ry,col,rx,rz){M4.makeRotationFromEuler(new T.Euler(rx||0,ry||0,rz||0,"YXZ"));M4.scale(V.set(sx,sy,sz));M4.setPosition(cx,cy,cz);return K.add(b,BOX,M4,col);};
// 두 점 사이 막대(원기둥 n 각 또는 상자)
const CYL6=new T.CylinderGeometry(1,1,1,6,1,false);
K.rod=function(b,a,c,r,col,box){const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-4;V.set(dx/L,dy/L,dz/L);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),V);
  M4.compose(new T.Vector3((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2),q,new T.Vector3(r,L,r));return K.add(b,box?BOX:CYL6,M4,col);};
// 사각 면(네 점, 반시계) — 리본, 데크 판
K.quad=function(b,A,Bp,C,D,col,uv,leaf){const p=[A,Bp,C,A,C,D];const ux=uv?[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]]:null;
  const e1=[Bp[0]-A[0],Bp[1]-A[1],Bp[2]-A[2]],e2=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];let nx=e2[1]*e1[2]-e2[2]*e1[1],ny=e2[2]*e1[0]-e2[0]*e1[2],nz=e2[0]*e1[1]-e2[1]*e1[0];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;if(ny<0&&!uv){nx=-nx;ny=-ny;nz=-nz;}
  const cs=Array.isArray(col)&&Array.isArray(col[0])?col:null;if(!cs)CC.set(col);
  for(let k=0;k<6;k++){const q=p[k];b.p.push(q[0],q[1],q[2]);b.n.push(nx,ny,nz);if(cs){const c=cs[[0,1,2,0,2,3][k]];b.c.push(c[0],c[1],c[2]);}else b.c.push(CC.r,CC.g,CC.b);if(ux)b.u.push(ux[k][0],ux[k][1]);else b.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);b.l.push(leaf||0);}return b;};
K.geo=function(b){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(b.u,2));g.setAttribute("leaf",new T.Float32BufferAttribute(b.l,1));g.computeBoundingSphere();return g;};

/* ───────── 재질 ───────── */
// 인스턴스 색은 leaf 만큼만 받는다(줄기, 바위 받침은 정점색 그대로)
K.leafMat=function(opt){const m=new T.MeshLambertMaterial(Object.assign({color:0xffffff,vertexColors:true},opt||{}));
  m.onBeforeCompile=sh=>{sh.vertexShader="attribute float leaf;\n"+sh.vertexShader.replace("#include <color_vertex>",
    "#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n vColor = vec3( 1.0 );\n#endif\n#ifdef USE_COLOR\n vColor *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, leaf );\n#endif");};
  m.customProgramCacheKey=()=>"natkit-leaf"+(m.flatShading?"f":"");return m;};
K.propsMat=function(atlasTex){const m=new T.MeshStandardMaterial({vertexColors:true,map:atlasTex||null,roughness:0.82,metalness:0.04});m.customProgramCacheKey=()=>"natkit-props";return m;};
// 잔물결 노멀맵(캔버스 256)
let RIP=null;K.ripple=()=>{if(RIP)return RIP;const N=256,c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d"),im=g.createImageData(N,N);
  const h=(x,y)=>Math.sin(x*0.098+Math.sin(y*0.05)*1.3)*0.6+Math.sin((x+y)*0.074)*0.5+Math.sin((x*0.6-y)*0.123)*0.35+Math.sin(y*0.196+Math.sin(x*0.049)*2)*0.3;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h(x+1,y)-h(x-1,y),dy=h(x,y+1)-h(x,y-1);const l=Math.hypot(dx,dy,1.6);const i=(y*N+x)*4;im.data[i]=128+127*(-dx/l);im.data[i+1]=128+127*(-dy/l);im.data[i+2]=128+127*(1.6/l);im.data[i+3]=255;}
  g.putImageData(im,0,0);RIP=new T.CanvasTexture(c);RIP.wrapS=RIP.wrapT=T.RepeatWrapping;return RIP;};
K.pondMat=function(){const r=K.ripple().clone();r.needsUpdate=true;r.repeat.set(0.08,0.08);
  const m=new T.MeshStandardMaterial({color:0x2a3a30,roughness:0.06,metalness:0.6,normalMap:r,normalScale:new T.Vector2(0.18,0.18),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  m.customProgramCacheKey=()=>"natkit-pond";m.userData.rip=r;return m;};
K.streamMat=function(){const r=K.ripple().clone();r.needsUpdate=true;
  const m=new T.MeshStandardMaterial({color:0x9bbcbd,roughness:0.1,metalness:0.25,envMapIntensity:1.3,normalMap:r,normalScale:new T.Vector2(0.45,0.45),transparent:true,opacity:0.88,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  m.customProgramCacheKey=()=>"natkit-stream";m.userData.rip=r;return m;};

/* ───────── 아틀라스(안내판 글자) ───────── */
K.atlas=function(W,H){const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");g.fillStyle="#ffffff";g.fillRect(0,0,8,8);
  let x=8,y=0,rowH=8;const A={canvas:c,g,W,H,tex:null};
  // w×h 칸을 잡고 fn(g,x,y,w,h) 로 그림 → uv [u0,v0,u1,v1] (three uv: 아래가 0)
  A.draw=(w,h,fn)=>{if(x+w>W){x=0;y+=rowH+2;rowH=0;}if(y+h>H)return [K.WHITE_UV[0],K.WHITE_UV[1],K.WHITE_UV[0],K.WHITE_UV[1]];const X=x,Y=y;g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();fn(g,X,Y,w,h);g.restore();x+=w+2;rowH=Math.max(rowH,h);
    return [X/W,1-(Y+h)/H,(X+w)/W,1-Y/H];};
  A.finish=()=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace||t.colorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;A.tex=t;return t;};
  return A;};
// 글자 여러 줄 맞춰 쓰기
K.text=function(g,lines,x,y,w,h,o){o=o||{};g.textAlign=o.align||"center";g.textBaseline="middle";const n=lines.length;const lh=h/n;
  lines.forEach((ln,i)=>{const t=typeof ln==="string"?{t:ln}:ln;let fs=Math.floor(lh*(t.k||0.62));g.font=(t.w||"700")+" "+fs+"px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
    while(g.measureText(t.t).width>w*0.92&&fs>8){fs-=1;g.font=(t.w||"700")+" "+fs+"px 'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";}
    g.fillStyle=t.c||o.c||"#fff";g.fillText(t.t,o.align==="left"?x+w*0.04:x+w/2,y+lh*(i+0.5));});};

/* ───────── 나무, 덤불 도형 ───────── */
const jit=(g,amt,seed)=>{const r=K.rng(seed),P=g.attributes.position,map=new Map();for(let i=0;i<P.count;i++){const k=P.getX(i).toFixed(3)+","+P.getY(i).toFixed(3)+","+P.getZ(i).toFixed(3);let d=map.get(k);if(!d){d=[(r()-.5)*amt,(r()-.5)*amt,(r()-.5)*amt];map.set(k,d);}P.setXYZ(i,P.getX(i)+d[0],P.getY(i)+d[1],P.getZ(i)+d[2]);}g.computeVertexNormals();return g;};
// 수관 덩이 정점색: 아래쪽 어둡게(가짜 AO), 위 밝게
function blobCol(cy,r,dark,light){return (lx,ly,lz,x,y,z)=>{const t=Math.max(0,Math.min(1,(y-(cy-r))/(2*r)));const k=dark+(light-dark)*t;return [k,k,k];};}
const ico=(r,d)=>new T.IcosahedronGeometry(r,d);
K.broadleafGeo=function(detail,variant){const b=K.Buf(),d=detail==null?1:detail,v=variant||0;
  // 줄기: 살짝 굽은 두 마디 + 굵은 가지 둘
  const TR="#5b4634";K.rod(b,[0,-0.3,0],[0.12,2.0,0.05],0.2,TR);K.rod(b,[0.12,1.9,0.05],[0.05,3.4,-0.08],0.14,TR);
  K.rod(b,[0.1,2.3,0.03],[0.9,3.5,0.4],0.08,TR);K.rod(b,[0.08,2.6,0],[-0.8,3.7,-0.3],0.08,TR);
  const blobs=v===1?[[0,4.3,0,2.3,1,0.8],[1.3,4.0,0.6,1.5,1,0.85],[-1.2,4.1,-0.5,1.6,1,0.85],[0.2,5.4,0.1,1.6,0.9,0.9]]// 넓게 퍼짐(느티)
    :[[0,4.0,0,2.0,1.05,0.9],[0.9,4.6,0.5,1.4,1,0.9],[-0.8,4.8,-0.4,1.35,1,0.9],[0.1,5.6,0,1.2,1.1,0.95],[0.6,3.5,-0.9,1.2,0.8,0.9]];
  blobs.forEach(([x,y,z,r,sy,sz],i)=>{const g=jit(ico(r,d),r*0.22,17+i*7+v*31);M4.makeScale(1,sy,sz||1);M4.setPosition(x,y,z);K.add(b,g,M4,blobCol(y,r*sy,0.62,1.08),null,1);g.dispose();});
  return K.geo(b);};
K.pineGeo=function(detail){const b=K.Buf(),d=detail==null?1:detail;const TR="#8a4a32";
  K.rod(b,[0,-0.3,0],[0.35,2.6,0.1],0.2,TR);K.rod(b,[0.35,2.5,0.1],[0.2,4.8,-0.2],0.15,TR);K.rod(b,[0.3,3.2,0.05],[1.6,4.2,0.6],0.07,TR);K.rod(b,[0.25,3.8,-0.1],[-1.4,4.6,-0.5],0.07,TR);
  [[0.2,5.2,-0.2,2.1,0.42],[1.6,4.4,0.6,1.3,0.4],[-1.4,4.8,-0.5,1.3,0.42],[0.3,6.0,0,1.4,0.45],[0.9,5.0,-0.9,1.0,0.4]].forEach(([x,y,z,r,sy],i)=>{const g=jit(ico(r,d),r*0.3,91+i*13);M4.makeScale(1,sy,1);M4.setPosition(x,y,z);K.add(b,g,M4,blobCol(y,r*sy,0.6,1.1),null,1);g.dispose();});
  return K.geo(b);};
K.willowGeo=function(detail){const b=K.Buf(),d=detail==null?1:detail;const TR="#5f5140";
  K.rod(b,[0,-0.3,0],[0.2,2.6,0],0.24,TR);K.rod(b,[0.2,2.5,0],[1.2,3.8,0.3],0.1,TR);K.rod(b,[0.2,2.5,0],[-1.0,3.9,-0.4],0.1,TR);K.rod(b,[0.2,2.5,0],[0.1,4.3,0.2],0.12,TR);
  {const g=jit(ico(2.4,d),0.5,301);M4.makeScale(1,0.55,1);M4.setPosition(0.1,4.6,0);K.add(b,g,M4,blobCol(4.6,1.3,0.75,1.1),null,1);g.dispose();}
  // 늘어진 가지 커튼: 끝이 가는 원뿔을 거꾸로, 둘레에 엇갈려
  const n=11;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(i%2)*0.2,R=1.7+(i%3)*0.35,len=2.6+(i%4)*0.45;const g=new T.ConeGeometry(0.62,len,5,1,true);g.rotateX(Math.PI);
    M4.makeRotationY(a);M4.setPosition(Math.cos(a)*R,4.4-len/2,Math.sin(a)*R);K.add(b,g,M4,(lx,ly)=>{const k=0.7+0.4*(ly/len+0.5);return [k,k,k];},null,1);g.dispose();}
  return K.geo(b);};
// 관목 덩이: 덩이(leaf 0.25, 녹색 고정 + 인스턴스 색 조금) + 꽃 점(leaf 1). flowers=0 이면 점 없음
K.shrubGeo=function(detail,flowers){const b=K.Buf(),d=detail==null?1:detail;
  {const g=jit(ico(0.6,d),0.14,511);M4.makeScale(1,0.72,1);M4.setPosition(0,0.36,0);K.add(b,g,M4,(lx,ly,lz,x,y)=>{const k=0.55+0.5*Math.max(0,Math.min(1,y/0.8));return [0.30*k,0.48*k,0.22*k];},null,0.25);g.dispose();}
  {const g=jit(ico(0.42,0),0.1,527);M4.makeScale(1,0.75,1);M4.setPosition(0.35,0.34,0.2);K.add(b,g,M4,(lx,ly,lz,x,y)=>{const k=0.6+0.5*Math.max(0,Math.min(1,y/0.7));return [0.28*k,0.46*k,0.2*k];},null,0.25);g.dispose();}
  if(flowers){const r=K.rng(733),dot=new T.OctahedronGeometry(0.095,0);for(let i=0;i<flowers;i++){const a=r()*Math.PI*2,u=Math.acos(1-r()*0.9),R=0.6;const x=Math.cos(a)*Math.sin(u)*R,z=Math.sin(a)*Math.sin(u)*R,y=0.36+Math.cos(u)*R*0.72+0.03;
    M4.makeScale(1,0.7,1);M4.setPosition(x,y,z);K.add(b,dot,M4,"#ffffff",null,1);}dot.dispose();}
  return K.geo(b);};
// 바위: 일그러진 이십면체(leaf 1 → 인스턴스 색이 회색)
K.rockGeo=function(detail){const b=K.Buf();const g=jit(ico(0.6,detail==null?0:detail),0.32,977);M4.makeScale(1,0.62,0.85);M4.setPosition(0,0.12,0);K.add(b,g,M4,(lx,ly,lz,x,y)=>{const k=0.72+0.35*Math.max(0,Math.min(1,(y+0.2)/0.7));return [k,k,k];},null,1);g.dispose();return K.geo(b);};

/* ───────── 계절 색 ───────── */
// 나무 종류별 [봄, 여름, 가을, 겨울] HSL 범위 → 색
const PAL={
  zelkova:[[0.25,0.5,0.42],[0.27,0.42,0.28],[0.08,0.62,0.42],[0.08,0.12,0.36]],
  oak:[[0.24,0.48,0.40],[0.26,0.40,0.26],[0.10,0.55,0.34],[0.08,0.14,0.33]],
  maple:[[0.22,0.5,0.42],[0.25,0.45,0.30],[0.01,0.72,0.42],[0.06,0.12,0.34]],
  redmaple:[[0.99,0.55,0.34],[0.98,0.5,0.28],[0.0,0.75,0.38],[0.05,0.15,0.32]],
  ginkgo:[[0.21,0.55,0.46],[0.23,0.45,0.34],[0.13,0.85,0.52],[0.1,0.12,0.36]],
  cherry:[[0.95,0.55,0.82],[0.26,0.38,0.30],[0.05,0.55,0.40],[0.06,0.12,0.34]],
  pine:[[0.30,0.36,0.24],[0.31,0.36,0.21],[0.30,0.30,0.22],[0.29,0.25,0.24]],
  willow:[[0.2,0.6,0.5],[0.22,0.48,0.38],[0.15,0.55,0.45],[0.12,0.15,0.4]],
  shrub:[[0.27,0.45,0.34],[0.29,0.42,0.26],[0.12,0.5,0.32],[0.15,0.15,0.3]]};
const SI={spring:0,summer:1,autumn:2,fall:2,winter:3};
K.treeColor=function(kind,r,out){const s=SI[K.season()]??1,p=(PAL[kind]||PAL.zelkova)[s];return (out||new T.Color()).setHSL((p[0]+(r()-0.5)*0.035+1)%1,Math.max(0,Math.min(1,p[1]+(r()-0.5)*0.12)),Math.max(0,Math.min(1,p[2]+(r()-0.5)*0.08)));};
K.seasonIdx=()=>SI[K.season()]??1;

/* ───────── 거리 인스턴서 ─────────
   items: [{m:Float32Array(16), c:[r,g,b], x, z}] → 64m 칸. tick(cam) 에서 카메라가 12m 넘게 움직였으면 반경 안 칸만 앞쪽에 채움 */
K.cellInstancer=function(im,items,radius,cell){cell=cell||64;const cells=new Map();for(const it of items){const k=Math.floor(it.x/cell)+","+Math.floor(it.z/cell);let a=cells.get(k);if(!a){a=[];cells.set(k,a);}a.push(it);}
  const MA=im.instanceMatrix.array,CA=im.instanceColor?im.instanceColor.array:null,cap=im.instanceMatrix.count;let lx=1e9,lz=1e9;const st={shown:0,total:items.length,cap};
  function fill(cx,cz,force){if(!force&&Math.hypot(cx-lx,cz-lz)<12)return false;lx=cx;lz=cz;let n=0;const r2=(radius+cell*0.71)**2,R=Math.ceil(radius/cell)+1,ci=Math.floor(cx/cell),cj=Math.floor(cz/cell);
    const order=[];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=cells.get((ci+i)+","+(cj+j));if(!a)continue;const mx=(ci+i+0.5)*cell-cx,mz=(cj+j+0.5)*cell-cz,d2=mx*mx+mz*mz;if(d2>r2)continue;order.push([d2,a]);}
    order.sort((p,q)=>p[0]-q[0]);
    for(const [,a] of order){for(const it of a){if(n>=cap)break;MA.set(it.m,n*16);if(CA){CA[n*3]=it.c[0];CA[n*3+1]=it.c[1];CA[n*3+2]=it.c[2];}n++;}if(n>=cap)break;}
    im.count=n;im.instanceMatrix.needsUpdate=true;if(CA)im.instanceColor.needsUpdate=true;st.shown=n;return true;}
  return {fill,st,items,recolor(fn){for(const it of items)fn(it);lx=1e9;}};};
// 행렬 하나를 Float32Array(16)로
const O3=new T.Object3D();K.mat=(x,y,z,ry,sx,sy,sz,rx,rz)=>{O3.position.set(x,y,z);O3.rotation.set(rx||0,ry||0,rz||0);O3.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);O3.updateMatrix();return Float32Array.from(O3.matrix.elements);};

/* ───────── 물줄기 찾기 ─────────
   guide(폴리라인)를 4m 마다 가로질러 ±maxOff 안에서 '땅 높이 + 거리 비용 + 벌점'이 가장 낮은 곳(골짜기 바닥)을 고르고,
   옆을 자주 바꾸지 않게 같은 쪽을 조금 우대한 뒤 중앙값, 평균으로 다듬는다. minOff 안은 비움(길 위로 흐르지 않게, 건너는 곳은 다리). */
K.traceStream=function(guide,o){const S=K.resample(guide,o.step||4);const off=[];let prev=0;
  for(const s of S){const nx=-s.tz,nz=s.tx;let best=null;
    for(let d=-o.maxOff;d<=o.maxOff;d+=1){if(Math.abs(d)<(o.minOff||0))continue;const x=s.x+nx*d,z=s.z+nz*d;let c=o.gH(x,z)+(o.wDist||0.035)*Math.abs(d)+(o.cost?o.cost(x,z):0);if(prev&&Math.sign(d)!==Math.sign(prev))c+=o.flip==null?1.6:o.flip;if(!best||c<best[0])best=[c,d];}
    const d=best?best[1]:(o.minOff||0);off.push(d);prev=d;}
  let a=off.map((_,i)=>{const w=off.slice(Math.max(0,i-2),i+3).sort((p,q)=>p-q);return w[w.length>>1];});
  for(let k=0;k<3;k++)a=a.map((_,i)=>{let s=0,n=0;for(let j=-3;j<=3;j++){const v=a[i+j];if(v!=null){s+=v;n++;}}return s/n;});
  const pts=S.map((s,i)=>[s.x-s.tz*a[i],s.z+s.tx*a[i]]);return K.chaikin(pts,2,false);};
// 두 폴리라인 교차점들 [{x,z,ia,ib,ta,tb}]
K.crossings=function(A,B){const out=[];for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1];const minx=Math.min(a[0],b[0]),maxx=Math.max(a[0],b[0]),minz=Math.min(a[1],b[1]),maxz=Math.max(a[1],b[1]);
    for(let j=0;j<B.length-1;j++){const c=B[j],d=B[j+1];if(Math.max(c[0],d[0])<minx||Math.min(c[0],d[0])>maxx||Math.max(c[1],d[1])<minz||Math.min(c[1],d[1])>maxz)continue;
      const rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],den=rx*sz-rz*sx;if(Math.abs(den)<1e-9)continue;const qx=c[0]-a[0],qz=c[1]-a[1],t=(qx*sz-qz*sx)/den,u=(qx*rz-qz*rx)/den;
      if(t>=0&&t<=1&&u>=0&&u<=1){const L=Math.hypot(sx,sz)||1;out.push({x:a[0]+rx*t,z:a[1]+rz*t,ia:i,ib:j,btx:sx/L,btz:sz/L});}}}return out;};
// 선분 공간 해시(가까운 길 찾기)
K.segHash=function(lines,cell){cell=cell||10;const H=new Map();const key=(i,j)=>i+","+j;
  lines.forEach((P,li)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];const i0=Math.floor(Math.min(a[0],b[0])/cell),i1=Math.floor(Math.max(a[0],b[0])/cell),j0=Math.floor(Math.min(a[1],b[1])/cell),j1=Math.floor(Math.max(a[1],b[1])/cell);
    for(let jj=j0;jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++){const k=key(ii,jj);let l=H.get(k);if(!l){l=[];H.set(k,l);}l.push([a,b,li]);}}});
  return {dist(x,z,skip){const ci=Math.floor(x/cell),cj=Math.floor(z/cell);let m=1e9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const l=H.get(key(ci+i,cj+j));if(!l)continue;for(const s of l){if(skip!=null&&s[2]===skip)continue;const d=K.segDist(x,z,s[0],s[1]);if(d<m)m=d;}}return m;}};};
K.ready=true;
})();
