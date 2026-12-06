/* central-library.js: 중앙도서관 본관(62동)과 관정관(62-1동) 절차 모델 (중앙도서관 에셋 스레드, 2026-11-29)
   buildings.js 는 이 두 동을 건너뛰고(?clib=0 이면 예전처럼 buildings.js 가 짓는다), 이 파일이 b.mesh 의 지오메트리와 재질을 바꿔 다시 짓는다.
   이름표, 건물 카드, 들어가기(도서관 공부), 클릭, 부수기는 b 객체와 b.mesh 를 그대로 쓰므로 그대로 동작한다.
   모양 근거(자세한 출처는 project/memory/gwanak-buildings.md):
   - 관정관: 포스코 뉴스룸 '스틸로 만들어낸 반짝이는 도서관, 서울대학교 관정도서관'(길이 165m, 전면 폭 30m, 지상 8층, 층고 4.5m,
     6~8층 112.5m 메가 트러스, 본관 우측면과 상부를 ㄱ자로 덮음, 스틸 커튼월과 아노다이징 패널이 교차 반복, 16도 기울인 사다리꼴 모듈,
     본관과 학생회관 사이 중앙계단 보존, 공사 2013-06 ~ 2014-12), Stylepark 'Pattern at the study garden'(테제건축 유태용, 2015 완공, 8층),
     OSM 외곽선(127×13m 띠)과 그 띠를 가로지르는 OSM 터널 계단(highway=steps, tunnel). 상자는 띠를 남서쪽으로 24m 늘이고(전체 약 151m)
     본관 쪽으로 폭 30m. 계단이 지나는 곳에 큰 관통 개구부(포털), 그 양옆은 짙은 유리층. 외벽 무늬는 사용자 사진(참고만)에서 본
     근경에서는 금속판을 16도로 접어 세운 뒤 유리를 반 칸 엇갈려 넣는다. 원경에서는 셰이더가 같은 입면의 무늬를 그린다.
   - 본관: 1975 준공(이승우 설계, 포스코 뉴스룸), 노출 콘크리트, 층마다 두꺼운 차양 띠(일부 실제 압출), 깊이 들인 창(근경은 개구부와 세로 루버, 원경은 셰이더 시차),
     짙은 청록 창틀, 북서쪽 긴 면과 짧은 꺾인 면은 세로 루버, 1층 필로티 열주 회랑. 높이는 사용자 사진과 공용 사진 판독으로 앞쪽 지면 기준 6개 층.
   그리기 호출: 관정관 1 + 본관 1(둘 다 b.mesh 재사용, 재질 1개 공유) + 기둥, 포털 보 1 + 옥상 설비 1 + 계단 1 = 5. 가까이 있을 때만 기둥, 설비, 계단.
   저사양(Render.tier low, 휴대폰): 창 깊이 시차, 패널 기울기 빛 끄기, 옥상 실외기 줄임, 가까이 거리 줄임.
   앞 계단 광장(아크로폴리스 쪽 넓은 계단, 화단, 나무)은 landmarks.js, real-details.js 몫. 여기서는 포털 아래 터널 계단과 본관 출입 디딤 계단만.
   2차(2026-11-29, 터널, 도라지 스레드):
   - 본관 아래 통로(OSM highway=pedestrian, tunnel=yes, 원형 광장 쪽에서 인문대 쪽으로 약 105m): 바닥 디딤판, 석재 벽, 줄 조명 천장, 입구 인방. b.p 를 통로 띠를 뺀
     두 조각 고리로 바꿔 플레이어가 걸어서 지나가고 벽은 막힌다. 관정관 b.p 도 띠 + 남서쪽 코어 고리로(코어가 이제 플레이어도 막음).
   - 포털 계단 폭 12m(사진 비율), 포털 개구부를 남서쪽으로 넓힘, 스테인리스 손잡이 네 줄. 관정관 외벽은 금색, 은색이 톱니처럼 접힌 세로 핀(셰이더),
     본관 창 상자 옆면 주황, 하부 기단 짙은 회색 석재와 유리 출입구.
   - 걷는 높이: 디딤판, 통로 바닥, 도라지 데크, 도서관 둘레 OSM 계단(landmarks.js 와 같은 높이 규칙)을 회전 사각형으로 등록하고 Roads.lift 를 감싼다.
     index.html 카메라 높이도 Roads.lift 를 더한다. ?roads=0 이면 Roads 가 없어 높이 보정이 빠진다.
   - 대계단(사진 lib-ref4) 양옆 화강석 옆벽, 정원 둥근 향나무와 관목(InstancedMesh 1), 원형 광장 은행나무와 원형 화단, 도라지(아틀라스 메시 1 + 벤치 InstancedMesh 1 + 유리 1).
   - E: 도라지 벤치 앉기, 중도 계단 앉아 멍때리기(체력은 Balance.gate). 칭호 2개.
   3차(2026-11-29, 중도 계단 스레드): 대계단(사진 lib-ref4)과 학생회관 쪽 비스듬한 계단 줄은 lib-stairs.js 가 덧땅, 화강석 대계단, 난간벽, 가로수로 다시 짓는다.
     여기서는 그 두 줄을 건너뛰어 옆벽, 둥근 향나무, 걷는 높이를 만들지 않는다(?libstairs=0 이면 예전대로). 계단 앉기(E)는 LibStair.inStair 로 그대로.
   API: window.CentralLib = { ready, off, stats, frame, tunnel, doraji, ginkgo, walkTop(x,z), S() } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.CentralLib={ready:false,off:QS.get("clib")==="0",stats:{}};
if(API.off)return;
const MOBILE=!!window.__isMobile||Math.min(innerWidth,innerHeight)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 2D 도우미 (buildings.js 와 같은 규약: area>0 이면 바깥 법선 = (dz,-dx)) ───────── */
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;};
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function edgeDist(x,z,p){let m=1e9;for(let i=0;i<p.length;i++)m=Math.min(m,segD(x,z,p[i],p[(i+1)%p.length]));return m;}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.05)o.push(q);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.05)o.pop();return o;}
// d>0 안쪽, d<0 바깥쪽으로 옮긴 외곽선(마이터)
function offsetRaw(p,d){const s=Math.sign(area(p))||1,n=p.length,o=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1)||1,l2=Math.hypot(...e2)||1;
    const n1=[-e1[1]/l1*s,e1[0]/l1*s],n2=[-e2[1]/l2*s,e2[0]/l2*s];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=Math.hypot(...m);if(ml<1e-3)m=n1;else m=[m[0]/ml,m[1]/ml];
    const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(0.3,m[0]*n1[0]+m[1]*n1[1]),Math.abs(d)*2.5);o.push([b[0]+m[0]*k,b[1]+m[1]*k]);}return o;}
function inset(p,d){const o=offsetRaw(p,d);const s=Math.sign(area(p));for(const q of o)if(!pip(q[0],q[1],p)||edgeDist(q[0],q[1],p)<d*0.5)return null;
  if(Math.sign(area(o))!==s||Math.abs(area(o))<Math.abs(area(p))*0.3)return null;return o;}

/* ───────── 지오메트리 누적기: position, normal, fuv(벽 가로 m, 높이 m), ck(재질 종류) ───────── */
function Acc(){return {p:[],n:[],f:[],k:[],indices:[]};}
function vertex(A,p,n,f,k){A.p.push(...p);A.n.push(...n);A.f.push(...f);A.k.push(k);}
function cross(a,b,c){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
}
function tri(A,P,N,F,k){
  if(!cross(...P).some(Boolean))return;
  const start=A.k.length;for(let i=0;i<3;i++)vertex(A,P[i],N,F[i],k);
  A.indices.push(start,start+1,start+2);
}
function face4(A,P,N,F,k){
  const first=cross(P[0],P[1],P[2]),second=cross(P[0],P[2],P[3]);
  const f=first.some(Boolean),s=second.some(Boolean);
  if(!f&&!s)return;
  const c=f?first:second,forward=c[0]*N[0]+c[1]*N[1]+c[2]*N[2]>=0;
  if(!f||!s){
    const corners=f?[0,1,2]:[0,2,3];
    if(!forward)corners.reverse();
    tri(A,corners.map(i=>P[i]),N,corners.map(i=>F[i]),k);return;
  }
  const i=A.k.length;for(let j=0;j<4;j++)vertex(A,P[j],N,F[j],k);
  if(forward)A.indices.push(i,i+1,i+2,i,i+2,i+3);else A.indices.push(i,i+2,i+1,i,i+3,i+2);
}
// 벽: a,c=[x,z], 아래 ya0,yc0 위 ya1,yc1, n=[nx,nz] 바깥 법선. 가로 좌표 s 는 접선 (nz,-nx) 방향 투영(셰이더 시차와 같은 방향)
function wall(A,a,c,ya0,yc0,ya1,yc1,n,k,fy,off){if(ya1-ya0<0.02&&yc1-yc0<0.02)return;const Tx=n[1],Tz=-n[0];off=off||0;const sa=a[0]*Tx+a[1]*Tz+off,sc=c[0]*Tx+c[1]*Tz+off;
  face4(A,[[a[0],ya0,a[1]],[c[0],yc0,c[1]],[c[0],yc1,c[1]],[a[0],ya1,a[1]]],[n[0],0,n[1]],[[sa,fy(ya0)],[sc,fy(yc0)],[sc,fy(yc1)],[sa,fy(ya1)]],k);}
// 땅에 닿는 벽: 지형을 따라가도록 최대 seg m 마다 나눈다(아래 = 지면 - 0.8, 사이에서 뜨지 않게)
function wallG(A,a,c,bot,top,n,k,fy,seg,off){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const m=Math.max(1,Math.ceil(L/(seg||5)));
  for(let i=0;i<m;i++){const t0=i/m,t1=(i+1)/m;const p0=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],p1=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
    wall(A,p0,p1,bot(p0[0],p0[1]),bot(p1[0],p1[1]),top(p0[0],p0[1]),top(p1[0],p1[1]),n,k,fy,off);}}
// 수평 면: contour [x,z][], holes, y(x,z) 함수 또는 수, up=true 면 위를 봄. fuv = (x, z)
function cap(A,contour,holes,y,up,k){const yF=typeof y==="function"?y:()=>y;const toV=p=>new T.Vector2(p[0],p[1]);let C=contour.map(toV);if(T.ShapeUtils.isClockWise(C))C.reverse();
  const Hs=(holes||[]).map(h=>{let v=h.map(toV);if(!T.ShapeUtils.isClockWise(v))v.reverse();return v;});
  const faces=T.ShapeUtils.triangulateShape(C,Hs);const all=C.concat(...Hs);const N=[0,up?1:-1,0];
  for(const f of faces){const a=all[f[0]],b=all[f[1]],c=all[f[2]];const P=v=>[v.x,yF(v.x,v.y),v.y],U=v=>[v.x,v.y];
    const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);
    if((cr>0)===up)tri(A,[P(a),P(b),P(c)],N,[U(a),U(b),U(c)],k);else tri(A,[P(a),P(c),P(b)],N,[U(a),U(c),U(b)],k);}}
function toGeo(A,base,facade){
  const parts=facade?[A,facade]:[A],count=parts.reduce((sum,p)=>sum+p.k.length,0);
  const draw=parts.reduce((sum,p)=>sum+p.indices.length,0);
  const pos=new Float32Array(count*3),normal=new Int8Array(count*3),fuv=new Float32Array(count*2);
  const ck=new Uint8Array(count),indices=count>65535?new Uint32Array(draw):new Uint16Array(draw);
  let vertexOffset=0,indexOffset=0;
  for(const p of parts){
    pos.set(p.p,vertexOffset*3);fuv.set(p.f,vertexOffset*2);ck.set(p.k,vertexOffset);
    for(let i=0;i<p.n.length;i++)normal[vertexOffset*3+i]=Math.round(127*p.n[i]);
    for(let i=0;i<p.indices.length;i++)indices[indexOffset+i]=vertexOffset+p.indices[i];
    vertexOffset+=p.k.length;indexOffset+=p.indices.length;
  }
  for(let i=1;i<pos.length;i+=3)pos[i]-=base;
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  g.setAttribute("normal",new T.BufferAttribute(normal,3,true));g.setAttribute("ck",new T.BufferAttribute(ck,1));
  g.setAttribute("fuv",new T.BufferAttribute(fuv,2));g.setAttribute("uv",g.getAttribute("fuv"));
  g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere();
  API.stats.tris=(API.stats.tris||0)+draw/3;return g;
}

/* ───────── 공유 재질: MeshStandard + 셰이더 무늬 (텍스처 0장) ─────────
   ck: 0 관정관 외벽(패널+파란 유리 픽셀), 1 짙은 유리층, 2 포털, 상자 밑면, 3 옥상, 4 두겁(샴페인 금속), 5 어두운 석재, 6 옥상 정원
       10 본관 창 띠(깊은 창 + 차양 띠), 11 세로 루버, 12 노출 콘크리트, 13 옥상, 14 필로티 안 유리벽, 15 회랑 천장 */
const U={uNight:{value:0},uBoxH:{value:27},uTop:{value:90},uFloor:{value:3.8}};
const GLSL_COMMON=`
uniform float uNight;uniform float uBoxH;uniform float uTop;uniform float uFloor;
varying vec2 vF;varying float vK;varying vec3 vWP;varying vec3 vWN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
// 밤 창 섞기(night-lights.js 와 같은 생각): 층마다 켜진 비율과 밝기, 주된 빛 색(전구색 50%, 주광 35%, 형광 연청 15%)이 다르고 창 넷 중 하나는 층 색과 다르다
float nlOcc(float fl){return mix(0.3,1.6,h21(vec2(fl*1.9,8.8)));}
vec3 nlW(vec2 id,float fl){float lvl=mix(0.6,1.15,h21(vec2(fl*0.73,4.1)));float pk=h21(vec2(fl,2.7));if(h21(id+vec2(8.3,1.9))<0.25)pk=h21(id+vec2(3.3,7.7));
  vec3 col=pk<0.5?vec3(1.0,0.80,0.56):pk<0.85?vec3(0.80,0.82,0.86):vec3(0.70,0.82,0.88);return col*lvl*(0.8+0.4*h21(id+vec2(5.1,0.3)));}
`;
const FRAG_MAIN=`
float clR=-1.0,clM=-1.0,clTilt=0.0;vec3 clE=vec3(0.0);
{
  vec2 F=vF;float k=vK+0.5;vec3 c=vec3(0.7);
  vec3 Vw=normalize(cameraPosition-vWP);vec3 Nw=normalize(vWN);vec3 Tw=normalize(vec3(Nw.z,0.0,-Nw.x)+1e-5);
  float vnn=max(dot(Vw,Nw),0.18),vt=dot(Vw,Tw),vy=Vw.y;
  float grain=0.9+0.1*vn2(F*vec2(1.7,1.3))+0.04*(h21(floor(F*24.0))-0.5);
  if(k<1.0){
    // 관정관: 1.25m 세로 핀이 톱니처럼 접힘(사용자 사진 lib-ref2, lib-ref3). 한 칸 안에서 앞 56%는 금색 면, 나머지는 은색 면,
    // 2.25m 줄마다 반 칸 엇갈림. 접힌 면마다 노멀을 반대로 기울여 해가 비치는 쪽이 번갈아 밝다. 사이사이 옅은 청백색 유리 조각.
    float cw=1.25,rh=2.25;float rowi=floor(F.y/rh);float sx=F.x/cw+0.5*mod(rowi,2.0);float col=floor(sx),fx=fract(sx);
    float ry=fract(F.y/rh);float hf=clamp(F.y/uBoxH,0.0,1.0);
    float band=0.5+0.5*sin(col*0.37-rowi*0.6);
    float pg=-0.10+0.30*hf+0.22*band*(0.35+hf);
    float r=h21(vec2(col,rowi)+7.0);
    bool isG=r<pg&&F.y>0.5&&F.y<uBoxH-1.4;
    if(isG&&fx>0.1&&fx<0.9&&ry>0.06&&ry<0.94){
      c=mix(vec3(0.50,0.63,0.76),vec3(0.74,0.83,0.91),h21(vec2(rowi,col)+3.1));
      c*=mix(0.85,1.08,ry);clR=0.06;clM=0.45;
      if(h21(vec2(col*1.7,rowi+9.0))<0.6*nlOcc(floor(rowi*0.5)))clE=nlW(vec2(col,rowi),floor(rowi*0.5))*uNight*0.9;
    }else{
      float v=h21(vec2(col,rowi));bool gf=fx<0.56;
      vec3 gold=mix(vec3(0.80,0.62,0.34),vec3(0.92,0.75,0.46),v);
      vec3 silv=mix(vec3(0.74,0.75,0.76),vec3(0.88,0.88,0.86),v);
      // 위로 갈수록 은색 면이 조금 넓어 보이게(사진: 위쪽이 더 하얗게 빛남)
      c=(gf?gold*mix(0.80,1.06,fx/0.56):silv*mix(1.06,0.84,(fx-0.56)/0.44))*grain;
      if(fx<0.03||fx>0.985)c*=0.38;// 접힘 바깥 모서리 그림자
      if(abs(fx-0.56)<0.012)c*=1.12;// 접힘 능선 하이라이트
      if(ry<0.04)c*=0.55;else if(ry<0.09)c*=0.8;// 줄 아래 그림자
      clR=gf?0.34:0.28;clM=0.4;clTilt=gf?0.42:-0.42;
    }
  }else if(k<2.0){
    // 짙은 유리층: 1.5m 멀리언, 4.5m 트랜섬
    float mx=fract(F.x/1.5),my=fract(F.y/4.5);
    c=vec3(0.07,0.10,0.12);clR=0.06;clM=0.7;
    if(mx<0.04||my<0.025){c=vec3(0.20,0.21,0.22);clR=0.4;clM=0.5;}
    else{vec2 wi=floor(vec2(F.x/1.5,F.y/4.5));if(h21(wi)<min(0.95,0.75*nlOcc(wi.y+20.0)))clE=nlW(wi,wi.y+20.0)*uNight*0.85;}
  }else if(k<3.0){
    // 포털 천장, 상자 밑면: 어두운 금속 천장 + 줄 조명
    float lx=fract(F.x/3.0);c=vec3(0.26,0.25,0.24)*grain;clR=0.6;clM=0.3;
    if(lx<0.05){c=vec3(0.85,0.83,0.78);clE=vec3(1.0,0.92,0.75)*(0.15+0.9*uNight);}
  }else if(k<4.0){
    c=vec3(0.52,0.52,0.50)*grain;if(fract(F.x/6.0)<0.01||fract(F.y/6.0)<0.01)c*=0.8;clR=0.9;clM=0.0;
  }else if(k<5.0){
    c=vec3(0.74,0.65,0.48)*grain;clR=0.35;clM=0.6;
  }else if(k<6.0){
    // 짙은 회색 석재 기단(사진 lib-ref3): 1.8x0.9m 판석, 줄마다 반 장 엇갈림, 판마다 미세한 색차. 26m마다 유리 출입구(높이 3.2m)
    float ri=floor(F.y/0.9);float sx=F.x/1.8+0.5*mod(ri,2.0);float vv=h21(vec2(floor(sx),ri));
    c=vec3(0.29,0.29,0.30)*(0.9+0.18*vv)*grain;if(fract(F.y/0.9)<0.025||fract(sx)<0.012)c*=0.62;clR=0.5+0.15*vv;clM=0.05;
    float ex=fract((F.x+5.0)/26.0);
    if(F.y>0.15&&F.y<3.2&&ex<0.2){float gx=fract(F.x/1.3);c=vec3(0.08,0.10,0.11);clR=0.06;clM=0.7;
      if(gx<0.04||F.y>3.05||abs(F.y-2.35)<0.03){c=vec3(0.18,0.18,0.19);clR=0.4;}else clE=vec3(1.0,0.88,0.66)*(0.12+0.8*uNight);}
  }else if(k<7.0){
    // 옥상 정원(관정관): 잔디, 낮은 관목 무늬, 14m 간격 나무 데크 길
    c=mix(vec3(0.30,0.42,0.22),vec3(0.42,0.52,0.28),vn2(F*0.35))*grain;clR=0.95;clM=0.0;
    if(vn2(F*0.9+3.0)>0.72)c*=0.7;
    if(abs(fract(F.y/14.0)-0.5)<0.09){c=vec3(0.55,0.42,0.30)*(0.9+0.1*step(0.5,fract(F.x/0.3)))*grain;clR=0.8;}
  }else if(k<11.0){
    // 본관 창 띠: 위에서부터 층(층고 uFloor), 층 맨 위 32% = 두꺼운 콘크리트 띠, 아래 창, 창은 3m 칸에 0.55m 깊이로 들어감
    float f=(uTop-F.y)/uFloor;float fy=fract(f);float fi=floor(f);
    float bw=3.0;float sx=F.x/bw;float bx=fract(sx),bi=floor(sx);
    vec3 conc=vec3(0.73,0.70,0.63)*(0.93+0.08*h21(vec2(bi,fi)))*grain;
    conc*=1.0-0.18*smoothstep(0.55,1.0,vn2(vec2(F.x*0.6,F.y*0.12)))*smoothstep(0.32,0.6,fy);// 빗물 자국
    c=conc;clR=0.85;clM=0.0;
    float wx0=0.1,wx1=0.9,wy0=0.36,wy1=0.88;
    if(f>0.0&&bx>wx0&&bx<wx1&&fy>wy0&&fy<wy1){
#ifdef CL_LOW
      float ps=bx-0.05,py=fy;
#else
      float D=0.7;float ps=bx-D*vt/vnn/bw,py=fy+D*vy/vnn/uFloor;
#endif
      if(ps>wx0+0.025&&ps<wx1-0.025&&py>wy0+0.02&&py<wy1-0.02){
        bool fr=ps<wx0+0.045||ps>wx1-0.045||abs(ps-0.5)<0.012||py<wy0+0.035||py>wy1-0.035||abs(py-0.62)<0.008;
        if(fr){c=vec3(0.07,0.27,0.27);clR=0.45;clM=0.3;}
        else{c=mix(vec3(0.10,0.18,0.20),vec3(0.20,0.30,0.32),h21(vec2(bi,fi)+2.0));clR=0.07;clM=0.75;
          if(h21(vec2(bi*1.3,fi+5.0))<0.55*nlOcc(fi))clE=nlW(vec2(bi,fi),fi)*uNight*0.75;}
        c*=1.0-0.45*smoothstep(wy0+0.16,wy0+0.02,py);// 위 차양 띠 그림자
      }else if(ps<=wx0+0.025||ps>=wx1-0.025){
        // 창 상자 옆면: 주황빛 패널(사진 lib-ref2, lib-ref3), 안쪽으로 갈수록 그늘
        c=vec3(0.86,0.48,0.24)*(0.92+0.1*h21(vec2(bi,fi)+11.0))*grain*mix(0.62,1.0,smoothstep(wy0,wy1,py));clR=0.7;clM=0.0;
      }else{c=conc*(py<wy0+0.03?0.38:0.55);}
    }
  }else if(k<12.0){
    // 세로 루버(0.9m 간격, 0.5m 깊이): 보는 각도에 따라 루버 옆면이 보임
    float f=(uTop-F.y)/uFloor;float fy=fract(f);float L=0.9;float lx=fract(F.x/L);
    vec3 conc=vec3(0.75,0.72,0.65)*grain;c=conc;clR=0.85;clM=0.0;
    if(fy>0.18&&f>0.0){
      float w=0.3;
#ifdef CL_LOW
      float sw=0.12;
#else
      float sw=clamp(0.5*abs(vt)/vnn/L,0.0,0.6);
#endif
      if(lx<w){c=conc;}
      else if((vt>0.0&&lx<w+sw)||(vt<=0.0&&lx>1.0-sw)){c=conc*0.68;}
      else{c=vec3(0.10,0.17,0.18);clR=0.1;clM=0.6;vec2 wi=vec2(floor(F.x/L),floor(f));if(h21(wi)<0.45*nlOcc(wi.y+40.0))clE=nlW(wi,wi.y+40.0)*uNight*0.5;}
    }
  }else if(k<13.0){
    c=vec3(0.74,0.71,0.64)*grain;clR=0.85;clM=0.0;
  }else if(k<14.0){
    c=vec3(0.55,0.55,0.53)*grain;if(fract(F.x/5.0)<0.012||fract(F.y/5.0)<0.012)c*=0.82;clR=0.9;clM=0.0;
  }else if(k<15.0){
    // 필로티 안쪽 유리벽(1.6m 멀리언), 아래 화강석 띠
    float mx=fract(F.x/1.6);c=vec3(0.09,0.13,0.14);clR=0.07;clM=0.7;
    if(mx<0.05){c=vec3(0.16,0.20,0.20);clR=0.4;}else clE=vec3(1.0,0.86,0.62)*uNight*0.7;
    if(F.y<0.45){c=vec3(0.40,0.39,0.37)*grain;clR=0.7;clM=0.0;clE=vec3(0.0);}
  }else if(k<16.0){
    // 회랑 천장: 밝은 콘크리트 + 3m 격자 보 + 밤 조명
    c=vec3(0.80,0.78,0.72)*grain;clR=0.9;clM=0.0;vec2 g=fract(F/3.0);if(g.x<0.06||g.y<0.06)c*=0.78;
    if(length(g-0.5)<0.07)clE=vec3(1.0,0.9,0.7)*(0.05+0.9*uNight);
  }else if(k<17.0){
    // 본관 아래 통로 벽(F = 통로 길이 m, 바닥 위 높이 m): 밝은 석재 판 1.2x0.6, 짙은 걸레받이, 2.6m 높이 간접 조명 띠
    vec2 g=vec2(fract(F.x/1.2),fract(F.y/0.6));c=vec3(0.79,0.76,0.70)*(0.94+0.08*h21(floor(vec2(F.x/1.2,F.y/0.6))))*grain;
    if(g.x<0.012||g.y<0.02)c*=0.8;clR=0.6;clM=0.0;
    if(F.y<0.28)c=vec3(0.24,0.24,0.25)*grain;
    if(abs(F.y-2.6)<0.06){c=vec3(1.0,0.95,0.86);clE=vec3(1.0,0.9,0.72)*(0.55+0.5*uNight);}
    else if(F.y>2.66)c*=0.86;
  }else if(k<18.0){
    // 통로 천장(F = 길이, 가로): 짙은 회색 루버, 가운데 줄 조명, 6m 간격 원형 등
    c=vec3(0.30,0.30,0.31)*grain;if(fract(F.x/0.3)<0.25)c*=0.7;clR=0.7;clM=0.2;
    if(abs(F.y)<0.12){c=vec3(1.0,0.97,0.9);clE=vec3(1.0,0.93,0.8)*(0.9+0.4*uNight);}
    else if(length(vec2(fract(F.x/6.0)-0.5,0.0)*6.0+vec2(0.0,abs(F.y)-2.1))<0.16){c=vec3(1.0);clE=vec3(1.0,0.9,0.72)*(0.7+0.5*uNight);}
  }else if(k<20.0){
    // Physical anodised pivot facets. The angle that catches the sun is in the mesh normals.
    vec3 alloy=k<19.0?vec3(.65,.52,.32):vec3(.62,.56,.43);
    c=alloy*(.94+.06*h21(floor(F+.01)));clR=.49;clM=.28;
  }else if(k<21.0){
    c=vec3(.052,.062,.062);clR=.64;clM=.14;
  }else if(k<22.0){
    c=mix(vec3(.40,.48,.50),vec3(.67,.71,.69),h21(floor(F+.01)));
    clR=.23;clM=.38;
    if(h21(floor(F+.01)+3.0)<.48)clE=vec3(.87,.76,.53)*uNight*.48;
  }else if(k<23.0){
    c=vec3(.66,.34,.15)*grain;clR=.76;clM=.02;
  }else if(k<24.0){
    c=vec3(.10,.22,.22);clR=.40;clM=.32;
  }else if(k<25.0){
    vec2 cell=floor(F/vec2(3.06,uFloor));
    c=mix(vec3(.09,.15,.15),vec3(.26,.33,.31),h21(cell));clR=.19;clM=.38;
    if(h21(cell+8.0)<.5)clE=vec3(.96,.85,.68)*uNight*.58;
  }else{
    float bay=floor(F.x/1.55);
    c=k<26.0?vec3(.36,.45,.41):vec3(.38,.42,.44);
    c*=.90+.14*h21(vec2(bay,2.0));
    if(fract(F.x/1.55)<.025)c*=.57;
    clR=.28;clM=.26;
  }
  diffuseColor.rgb=c;
}`;
let LOW=false;
function makeMat(){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:0.8,metalness:0.0,envMapIntensity:1.0});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 fuv;attribute float ck;varying vec2 vF;varying float vK;varying vec3 vWP;varying vec3 vWN;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvF=fuv;vK=ck;vWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\n"+GLSL_COMMON)
      .replace("#include <map_fragment>","#include <map_fragment>\n"+FRAG_MAIN)
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nif(clR>=0.0)roughnessFactor=clR;")
      .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nif(clM>=0.0)metalnessFactor=clM;")
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n#ifndef CL_LOW\nif(abs(clTilt)>0.0){vec3 nw=normalize(normalize(vWN)*0.93+normalize(vec3(vWN.z,0.0,-vWN.x)+1e-5)*clTilt);normal=normalize((viewMatrix*vec4(nw,0.0)).xyz);}\n#endif")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=clE;");};
  m.customProgramCacheKey=()=>"clib2"+(LOW?"L":"");return m;}

/* ───────── 작은 캔버스 텍스처(기둥, 설비, 계단) ───────── */
function cv(N){const c=document.createElement("canvas");c.translate=false;c.width=c.height=N;return [c,c.getContext("2d")];}
function tx(c,r){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(r)t.repeat.set(r,r);return t;}
function concTex(base){const N=128,[c,g]=cv(N);g.fillStyle=base;g.fillRect(0,0,N,N);sd=hashS(base);
  for(let i=0;i<1600;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${rnd()*0.07})`;g.fillRect(rnd()*N,rnd()*N,2,2);}
  g.fillStyle="rgba(0,0,0,.12)";g.fillRect(0,0,N,2);g.fillRect(0,0,2,N);return tx(c);}
function graniteTex(){const N=128,[c,g]=cv(N);g.fillStyle="#a9a59d";g.fillRect(0,0,N,N);sd=4242;
  for(let i=0;i<3200;i++){const v=rnd();g.fillStyle=v<0.4?"rgba(60,58,55,.4)":v<0.75?"rgba(150,146,140,.4)":"rgba(225,222,215,.4)";g.fillRect(rnd()*N,rnd()*N,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(40,38,35,.45)";g.fillRect(0,0,N,1);g.fillRect(0,0,1,N);g.fillRect(64,0,1,N);return tx(c);}
function hashS(s){let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h||1;}

/* 상자(계단 디딤판): 중심 x,z, 방향 ry, 크기 w(가로) d(깊이), 위 y1 아래 y0. uv 는 m 단위, 정점색으로 옆면 어둡게 */
function boxInto(S,cx,cz,ry,w,d,y0,y1){const ca=Math.cos(ry),sa=Math.sin(ry);const P=(lx,lz,y)=>[cx+lx*ca+lz*sa,y,cz-lx*sa+lz*ca];
  const hw=w/2,hd=d/2;const C=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
  const push=(pts,n,uvs,k)=>{const idx=[0,1,2,0,2,3];for(const i of idx){S.p.push(...pts[i]);S.n.push(...n);S.u.push(...uvs[i]);S.c.push(k,k,k);}};
  const top=C.map(q=>P(q[0],q[1],y1));const up=[0,1,0];
  // 위: 반시계(위에서 볼 때) 순서가 되도록 감김 확인
  const e1=[top[1][0]-top[0][0],top[1][2]-top[0][2]],e2=[top[2][0]-top[0][0],top[2][2]-top[0][2]];const cy=e1[1]*e2[0]-e1[0]*e2[1];
  const tp=cy>0?top:[top[0],top[3],top[2],top[1]];push(tp,up,tp.map(q=>[q[0],q[2]]),1);
  for(let i=0;i<4;i++){const a=C[i],b=C[(i+1)%4];const nx=(b[1]-a[1]),nz=-(b[0]-a[0]);const l=Math.hypot(nx,nz);let n=[nx/l*ca+nz/l*sa,0,-nx/l*sa+nz/l*ca];
    const A0=P(a[0],a[1],y0),B0=P(b[0],b[1],y0),B1=P(b[0],b[1],y1),A1=P(a[0],a[1],y1);const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    // 바깥을 보게(중심에서 멀어지는 쪽)
    const mx=(A0[0]+B0[0])/2-cx,mz=(A0[2]+B0[2])/2-cz;if(mx*n[0]+mz*n[2]<0)n=n.map(v=>-v);
    const ex=[B0[0]-A0[0],0,B0[2]-A0[2]],ey=[0,1,0];const cr=[ex[1]*ey[2]-ex[2]*ey[1],ex[2]*ey[0]-ex[0]*ey[2],ex[0]*ey[1]-ex[1]*ey[0]];
    const pts=(cr[0]*n[0]+cr[2]*n[2])>=0?[A0,B0,B1,A1]:[B0,A0,A1,B1];push(pts,n,[[0,y0],[L,y0],[L,y1],[0,y1]],0.72);}}

// The Gwanjeong curtain wall has projecting triangular pivot units. Its
// aluminium faces are inclined 16 degrees (POSCO, Korean Institute of Architects).
function* foldedWall(A,a,c,n,yB,yT){
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const axis=[(c[0]-a[0])/length,(c[1]-a[1])/length];
  const P=(x,y,d)=>[a[0]+axis[0]*x+n[0]*d,y,a[1]+axis[1]*x+n[1]*d];
  const columns=Math.max(1,Math.round(length/1.32)),pitch=length/columns;
  const course=(yT-yB)/Math.max(1,Math.round((yT-yB)/2.25));
  wall(A,a,c,yB,yB,yT,yT,n,20,y=>y-yB);
  for(let i=0;i<columns;i++){
    if(i%4===0)yield;
    const left=i*pitch+.021,right=(i+1)*pitch-.021;
    const peak=left+(right-left)*.66,rise=(peak-left)*Math.tan(16*Math.PI/180);
    // Neighbouring vertical stacks are half a panel high out of phase.
    for(let row=0,lo=yB-(i%2)*course/2;lo<yT;row++,lo+=course){
      const low=Math.max(yB+.022,lo+.022),high=Math.min(yT-.022,lo+course-.022);
      if(low>=high)continue;
      function leaf(x0,x1,d0,d1,kind){
        const slope=(d1-d0)/(x1-x0),norm=Math.hypot(1,slope);
        const N=[(n[0]-slope*axis[0])/norm,0,(n[1]-slope*axis[1])/norm];
        face4(A,[P(x0,low,d0),P(x1,low,d1),P(x1,high,d1),P(x0,high,d0)],N,
          [[i,row],[i+.97,row],[i+.97,row+.97],[i,row+.97]],kind);
      }
      const endCourse=lo<yB||lo+course>yT;
      if(!endCourse&&(row+Math.floor(i/2))%2===1){
        // At every other storey the pane is in the curtain wall behind the
        // projecting metal leaves. From below, their dark undersides are visible.
        leaf(left,right,.008,.008,21);
        continue;
      }
      leaf(left,peak,.016,rise+.016,18);
      leaf(peak,right,rise+.016,.016,19);
      // The triangular returns can be seen from the public stair and the roof terrace.
      for(const [y,ny] of [[low,-1],[high,1]]){
        const cap=[P(left,y,.016),P(peak,y,rise+.016),P(right,y,.016)];
        const along=axis[0]*n[1]-axis[1]*n[0];
        if(ny*along<0)cap.reverse();
        tri(A,cap,[0,ny,0],[[0,0],[.66,1],[1,0]],19);
      }
    }
  }
}

function* mainLibraryWindows(A,a,c,n,baseAt,wallTop,T0,story,louver){
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]),axis=[(c[0]-a[0])/length,(c[1]-a[1])/length];
  const count=Math.max(1,Math.round(length/(louver?1.24:3.06))),pitch=length/count;
  wall(A,a,c,wallTop,wallTop,T0,T0,n,12,y=>y);
  for(let bay=0;bay<count;bay++){
    if(bay%3===0)yield;
    const s=bay*pitch,x=a[0]+axis[0]*s,z=a[1]+axis[1]*s;
    const g0=baseAt(x,z),g1=baseAt(x+axis[0]*pitch,z+axis[1]*pitch);
    for(let top=wallTop;top>Math.min(g0,g1)+.01;top-=story){
      const floor=top-story;
      if(floor<Math.max(g0,g1)-.02){
        wall(A,[x,z],[x+axis[0]*pitch,z+axis[1]*pitch],Math.min(top,g0),Math.min(top,g1),top,top,n,12,y=>y);
        break;
      }
      const inset=louver?.16:.24;
      const opening={left:inset,right:pitch-inset,bottom:louver?.22:.95,top:story-(louver?.63:.97),
        depth:louver?.50:.58,frame:louver?.045:.07,verticals:louver?[]:[.46],horizontals:louver?[]:[.77]};
      if(pitch<inset*2+.1){wall(A,[x,z],[x+axis[0]*pitch,z+axis[1]*pitch],floor,floor,top,top,n,12,y=>y);continue;}
      const emit=(kind,points,normal)=>{
        const N=[axis[0]*normal[0]+n[0]*normal[2],normal[1],axis[1]*normal[0]+n[1]*normal[2]];
        const world=points.map(([u,v,d])=>[x+axis[0]*u+n[0]*d,floor+v,z+axis[1]*u+n[1]*d]);
        const fuv=points.map(([u,v])=>[s+u,floor+v]);
        const material=kind==="glass"?24:kind==="frame"?23:kind==="reveal"&&!louver&&normal[0]!==0?22:12;
        face4(A,world,N,fuv,material);
      };
      window.FacadeOpening.surround(emit,pitch,story,opening);
      window.FacadeOpening.write(emit,opening);
    }
  }
}


function run(G){
  const t0=performance.now();const hAt=G.hAt,scene=G.scene;
  const B62=G.B.find(b=>b.dong==="62"),B621=G.B.find(b=>b.dong==="62-1");if(!B62||!B621){API.error="no 62/62-1";API.ready=true;return;}
  LOW=MOBILE||(window.Render&&Render.tier==="low");const MAT=makeMat();if(LOW)MAT.defines={CL_LOW:""};
  const facadeLods=[];
  function installFacade(b,body,panels,edges,detail){
    const base=b.mesh.position.y,permanent=body.indices.length,far=toGeo(body,base,panels);
    b.mesh.geometry.dispose();b.mesh.geometry=far;b.mesh.material=MAT;
    const distance=()=>{const [x0,z0,x1,z1]=b.bb,{x,z}=G.camera.position;
      return Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));};
    facadeLods.push(FacadeOpening.streamFacade(b,far,permanent,MOBILE?180:260,distance,function*(){
      const street=Acc();
      for(const args of edges)yield* detail(street,...args);
      return toGeo(street,base);
    }));
  }
  const COLS=[],ROOFI=[];// [x,y0,z,sx,sy,sz,ry,(color)]
  const STEP={p:[],n:[],u:[],c:[]};
  /* 걷는 높이 목록: 회전 사각형(계단 디딤판, 통로 바닥, 데크). 위 높이는 수 또는 함수(lz). 8m 격자로 찾는다. Roads.lift 감싸기로 사람, NPC 높이에 더한다 */
  const WALK=[],WG=new Map(),WC=8;
  const addWalk=(cx,cz,ry,w,d,top,tag)=>{const ca=Math.cos(ry),sa=Math.sin(ry),r=Math.hypot(w,d)/2;const o={cx,cz,ca,sa,hw:w/2,hd:d/2,top,tag};WALK.push(o);
    for(let gx=Math.floor((cx-r)/WC);gx<=Math.floor((cx+r)/WC);gx++)for(let gz=Math.floor((cz-r)/WC);gz<=Math.floor((cz+r)/WC);gz++){const k=gx+","+gz;if(!WG.has(k))WG.set(k,[]);WG.get(k).push(o);}return o;};
  const walkHit=(x,z)=>{const l=WG.get(Math.floor(x/WC)+","+Math.floor(z/WC));if(!l)return null;let best=null;
    for(const w of l){const dx=x-w.cx,dz=z-w.cz;const lx=dx*w.ca-dz*w.sa,lz=dx*w.sa+dz*w.ca;if(Math.abs(lx)>w.hw||Math.abs(lz)>w.hd)continue;const t=typeof w.top==="function"?w.top(lz):w.top;if(!best||t>best.y)best={y:t,w};}return best;};
  API.walkTop=(x,z)=>{const h=walkHit(x,z);return h?h.y:null;};
  /* 본관 아래 통로: OSM highway=pedestrian, tunnel=yes 선(본관 외곽선 안을 지나는 30m 넘는 구간) */
  const p62=clean(B62.p);let TP=null;const D0=G.D||{};
  for(const r of (D0.r||[])){if(!r.tu||!/pedestrian|footway|path|corridor/.test(r.t))continue;for(let i=0;i+1<r.p.length&&!TP;i++){const a=r.p[i],c=r.p[i+1];if(Math.hypot(c[0]-a[0],c[1]-a[1])>30&&pip((a[0]+c[0])/2,(a[1]+c[1])/2,p62))TP=[a,c];}if(TP)break;}
  if(!TP)TP=[[59.1,345],[140.7,265.8]];
  const TN={a:TP[0],b:TP[1],L:Math.hypot(TP[1][0]-TP[0][0],TP[1][1]-TP[0][1]),hw:3.2};TN.t=[(TP[1][0]-TP[0][0])/TN.L,(TP[1][1]-TP[0][1])/TN.L];TN.l=[-TN.t[1],TN.t[0]];
  TN.at=(s,d)=>[TN.a[0]+TN.t[0]*s+TN.l[0]*d,TN.a[1]+TN.t[1]*s+TN.l[1]*d];
  TN.sd=(x,z)=>{const dx=x-TN.a[0],dz=z-TN.a[1];return [dx*TN.t[0]+dz*TN.t[1],dx*TN.l[0]+dz*TN.l[1]];};
  TN.sIn=null;TN.sOut=null;for(let s=0;s<=TN.L;s+=0.25){const q=TN.at(s,0);if(pip(q[0],q[1],p62)){if(TN.sIn===null)TN.sIn=s;TN.sOut=s;}}
  if(TN.sIn===null){TN.sIn=0;TN.sOut=TN.L;}
  TN.inBand=(x,z,pad)=>{const [s,d]=TN.sd(x,z);return s>TN.sIn-3&&s<TN.sOut+3&&Math.abs(d)<TN.hw+(pad||0);};
  API.tunnel=TN;
  // 변 a→c 에서 통로 띠 안 구간을 빼고 남은 조각들(필로티 유리벽을 통로 입구에서 뚫는다)
  const cutBand=(a,c)=>{const [sa,da]=TN.sd(a[0],a[1]),[sc,dc]=TN.sd(c[0],c[1]);if(Math.abs(dc-da)<1e-6)return Math.abs(da)<TN.hw&&sa>TN.sIn-6&&sa<TN.sOut+6?[]:[[a,c]];
    let ta=(-TN.hw-da)/(dc-da),tb=(TN.hw-da)/(dc-da);if(ta>tb){const t=ta;ta=tb;tb=t;}ta=clamp(ta,0,1);tb=clamp(tb,0,1);if(tb-ta<1e-4)return [[a,c]];
    const sm=sa+(sc-sa)*(ta+tb)/2;if(sm<TN.sIn-6||sm>TN.sOut+6)return [[a,c]];const Pt=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];const out=[];if(ta>0.002)out.push([a,Pt(ta)]);if(tb<0.998)out.push([Pt(tb),c]);return out;};

  /* ── 관정관 좌표계: OSM 띠의 가장 긴 변을 u 축, v 는 본관 반대쪽(+) ── */
  const pS=clean(B621.p);let bi=0,bl=0;for(let i=0;i<pS.length;i++){const q=pS[(i+1)%pS.length];const L=Math.hypot(q[0]-pS[i][0],q[1]-pS[i][1]);if(L>bl){bl=L;bi=i;}}
  const O=pS[bi],q1=pS[(bi+1)%pS.length];const ax=[(q1[0]-O[0])/bl,(q1[1]-O[1])/bl];let nn=[-ax[1],ax[0]];
  {const c=B62.c;if((c[0]-O[0])*nn[0]+(c[1]-O[1])*nn[1]>0)nn=[-nn[0],-nn[1]];}
  const P=(u,v)=>[O[0]+ax[0]*u+nn[0]*v,O[1]+ax[1]*u+nn[1]*v];
  const UV=(x,z)=>[(x-O[0])*ax[0]+(z-O[1])*ax[1],(x-O[0])*nn[0]+(z-O[1])*nn[1]];
  let vMax=0;for(const q of pS)vMax=Math.max(vMax,UV(q[0],q[1])[1]);
  // 거꾸로 감긴 띠(u 축이 반대)면 SW 끝이 u=bl 쪽: 터널 계단 위치로 SW 끝(포털 쪽)을 찾는다
  const D=G.D||{};let tun=null;for(const r of (D.r||[])){if(r.t!=="steps"||!r.tu)continue;for(const q of r.p){const [u,v]=UV(q[0],q[1]);if(u>-20&&u<bl+20&&v>-30&&v<vMax+30){tun=r.p;break;}}if(tun)break;}
  if(!tun)tun=[[62.2,362.2],[69.8,367.9],[94.1,383.9]];
  let tu=0;{let n=0;for(let i=0;i+1<tun.length;i++){const a=UV(...tun[i]),c=UV(...tun[i+1]);if((a[1]-0)*(c[1]-0)<=0||(a[1]-vMax)*(c[1]-vMax)<=0){tu+=(a[0]+c[0])/2;n++;}}tu=n?tu/n:6;}
  const flip=tu>bl/2;// 터널이 반대쪽 끝이면 u 를 뒤집는다
  const PU=(u,v)=>flip?P(bl-u,v):P(u,v);const uOf=(x,z)=>{const u=UV(x,z)[0];return flip?bl-u:u;};
  const tuC=flip?bl-tu:tu;
  const V0=vMax-30,V1=vMax;// 폭 30m(본관 쪽으로)
  const U1=bl,U0=U1-165; // 학교 시설기록의 165 m 장변
  const PU0=tuC-13,PU1=tuC+11;// 포털(터널 계단이 지나는 곳): 사진 lib-ref3 비율로 넓힌 12m 계단이 다 들어가게
  const gMinStrip=Math.min(...pS.map(q=>hAt(q[0],q[1])));
  // The 42.75 m overall height is from SNU's facilities record. The folded skin
  // encloses the upper three storeys carried on the 112.5 m mega-truss. Its
  // bottom and the set-back ribbon were checked from both sides of the car park.
  const yT=gMinStrip+42.75,yB=yT-16,yR=yT-.9;
  U.uBoxH.value=yT-yB;
  {const A=Acc(),edges=[],distant=Acc();const g=(x,z)=>hAt(x,z)-0.8;
    const box=[PU(U0,V0),PU(U1,V0),PU(U1,V1),PU(U0,V1)];const s=Math.sign(area(box))||1;
    const nOf=(a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);return [s*dz/L,-s*dx/L];};
    const fyB=y=>y-yB;
    for(let i=0;i<4;i++){const a=box[i],c=box[(i+1)%4];const n=nOf(a,c);wall(distant,a,c,yB,yB,yT,yT,n,0,fyB,i*37.5);edges.push([a,c,n,yB,yT]);}
    // 상자 밑면(포털 천장 포함), 옥상, 안쪽 파라펫, 두겁
    cap(A,box,null,yB,false,2);
    const ib=offsetRaw(box,0.35);cap(A,ib,null,yR,true,3);cap(A,box,[ib],yT,true,4);
    for(let i=0;i<4;i++){const a=ib[i],c=ib[(i+1)%4];const n=nOf(a,c);wall(A,a,c,yR,yR,yT,yT,[-n[0],-n[1]],4,y=>y);}
    // 하부 기단(띠 안, 포털 북동쪽 + 남서쪽 코어): 땅에서 상자 밑까지 짙은 회색 석재와 유리 출입구(사진 lib-ref3). 무늬 높이는 블록 최저 지면 기준
    const blk=(u0,u1,v0,v1,k,top=yB)=>{const r=[PU(u0,v0),PU(u1,v0),PU(u1,v1),PU(u0,v1)];const sr=Math.sign(area(r))||1;const gm=Math.min(...r.map(q=>hAt(q[0],q[1])));
      for(let i=0;i<4;i++){const a=r[i],c=r[(i+1)%4];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);wallG(A,a,c,g,()=>top,[sr*dz/L,-sr*dx/L],k,y=>y-gm,5,i*11);}return r;};
    const baseR=blk(PU1,U1-1.2,Math.max(V1-vMax+1.2,1.2),V1-2.6,25,yB-8.3);
    cap(A,baseR,null,yB-8.3,true,13);
    const endCore=U0+112.5+17;
    blk(endCore,U1-1.2,V0+2,V1-2.6,5);
    const coreR=blk(U0+0.8,PU0-0.6,V0+1.5,V1-1.5,5);
    // A continuous glazed gallery hangs below the screen. Its underside is
    // visible from the uphill car park, with a clear slot over the lower roof.
    const gallery=[PU(PU1,V0+3.5),PU(endCore,V0+3.5),PU(endCore,V1-2.3),PU(PU1,V1-2.3)];
    for(let i=0;i<4;i++){
      const a=gallery[i],b=gallery[(i+1)%4],normal=nOf(a,b);
      wall(A,a,b,yB-4.7,yB-4.7,yB-.65,yB-.65,normal,26,y=>y-(yB-4.7));
      wall(A,a,b,yB-5.05,yB-5.05,yB-4.7,yB-4.7,normal,4,y=>y);
    }
    cap(A,gallery,null,yB-5.05,false,2);
    for(let u=PU1;u<endCore;u+=1.55){
      const q=PU(u,V1-2.25);
      COLS.push([q[0],yB-4.7,q[1],.065,4.05,.10,Math.atan2(-ax[1],ax[0]),0x818887]);
    }
    // 코어 모서리 어두운 석재 기둥 띠(아래 6m)
    for(const [u,v] of [[U0+0.8,V0+1.5],[PU0-0.6,V0+1.5],[PU0-0.6,V1-1.5],[U0+0.8,V1-1.5]]){const q=PU(u,v);const gq=hAt(q[0],q[1]);COLS.push([q[0],gq-0.3,q[1],1.6,yB-gq+0.3,1.6,Math.atan2(ax[0],ax[1]),0x56565a]);}
    // 포털: 북동쪽 유리층 앞에 메가 기둥 두 개, 천장에 가로 보
    for(const v of [V1-1.2,Math.max(V1-vMax+1.2,1.2)]){const q=PU(PU1-0.9,v);const gq=hAt(q[0],q[1]);COLS.push([q[0],gq-0.3,q[1],1.8,yB-gq+0.3,1.8,Math.atan2(ax[0],ax[1]),0x5c5c60]);}
    for(let v=V0+3;v<V1-1;v+=6){const q=PU((PU0+PU1)/2,v);COLS.push([q[0],yB-1.1,q[1],PU1-PU0,1.1,0.6,Math.atan2(ax[0],ax[1])+Math.PI/2,0x3e3e40]);}
    API.frame={O,ax,nn,flip,bl,U0,U1,V0,V1,PU0,PU1,yB,yT,tuC};
    // 옥상 설비: 남서쪽 큰 설비 박스(사진), 북동쪽 작은 박스, 실외기 줄
    const rb=(u0,u1,v0,v1,h,col)=>{const q=PU((u0+u1)/2,(v0+v1)/2);ROOFI.push([q[0],yR,q[1],u1-u0,h,v1-v0,Math.atan2(-ax[1],ax[0]),col]);};
    rb(-14,8,V0+6,V0+18,4.2,0xc9c8c2);rb(120,126,V0+8,V0+16,3.0,0xbdbcb6);rb(38,44,V0+10,V0+14,2.6,0xb5b5b0);
    {const gr=[PU(48,V0+3),PU(118,V0+3),PU(118,V1-3),PU(48,V1-3)];cap(A,gr,null,yR+0.06,true,6);}// 옥상 정원(투어 '관정관 옥상정원')
    // Four long grey strips and their transverse seams are visible in the roof image.
    for(const v of [V0+4.5,V0+9.8,V0+15.1,V0+20.4]){
      rb(9,U1-9,v,v+1.08,.23,0x929797);
      for(let u=12;u<U1-9;u+=6.5)rb(u,u+.10,v-.04,v+1.12,.27,0xb9baba);
    }
    for(let i=0;i<14;i++){
      const u=1+(i%7)*1.4,v=V0+21+Math.floor(i/7)*2.2;
      rb(u,u+1.05,v,v+.8,.95,0xd4d6d4);
    }
    installFacade(B621,A,distant,edges,foldedWall);
    // 높이, 이름표
    B621.fl=8;B621.floorSource="서울대 중앙도서관 층별안내 8층";B621.ground=gMinStrip;B621.h=B621.H=yT-gMinStrip;B621.top=yT;if(B621.labelS)B621.labelS.position.y=yT+5;
    // 충돌: 포털 부분을 비우고(지나갈 수 있게) 띠의 북동쪽만 b.p, 남서쪽 코어는 buildingAt 감싸기로
    const keep=pS.filter(q=>uOf(q[0],q[1])>PU1+1);const np=[PU(PU1,0),PU(PU1,vMax)];
    const nP=keep.length>=2?clean(np.concat(keep)):null;
    if(nP&&nP.length>=3){const ctr=[0,0];for(const q of nP){ctr[0]+=q[0]/nP.length;ctr[1]+=q[1]/nP.length;}
      const ord=nP.slice().sort((a,b)=>Math.atan2(a[1]-ctr[1],a[0]-ctr[0])-Math.atan2(b[1]-ctr[1],b[0]-ctr[0]));
      // 북동쪽 띠 + 남서쪽 코어를 한 고리로(두 조각을 같은 선분으로 오가 잇는다: 짝홀 판정에서 그 선분은 상쇄). 그래서 index.html 의 플레이어 충돌도 코어를 막는다
      const ring=ord.concat([ord[0]],coreR,[coreR[0]]);
      B621._clibP=B621.p;B621.p=ring;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of ring){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}B621.bb=[x0,z0,x1,z1];}
    API.core=coreR;API.base=baseR;}

  /* ── 본관 ── */
  {const p=clean(B62.p);const s=Math.sign(area(p))||1;const gs=p.map(q=>hAt(q[0],q[1])).sort((a,b)=>a-b);
    const g25=gs[Math.floor(gs.length*0.25)];const FLR=3.8;
    const T0=Math.max(g25+6*FLR+1.2,gs[gs.length-1]+7);const wallTop=T0-1.1,yRf=T0-1.0;U.uTop.value=wallTop;U.uFloor.value=FLR;
    const A=Acc(),edges=[],distant=Acc();const g=(x,z)=>hAt(x,z)-0.8;const pil=(x,z)=>Math.min(hAt(x,z)+4.2,wallTop-3);
    const nOf=(a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);return [s*dz/L,-s*dx/L];};
    let inner=null;for(const d of [3.2,2.6,2.0])if(!inner)inner=inset(p,d);
    const fyA=y=>y;
    for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;const n=nOf(a,c);
      const louv=L<10.5;const k=louv?11:10;
      wallG(distant,a,c,inner?pil:g,()=>T0,n,k,fyA,6,i*7.3);
      edges.push([a,c,n,inner?pil:g,wallTop,T0,FLR,louv]);
      // 차양 띠(실제 압출 0.6m): 층 줄마다, 필로티 위에서만
      for(let f=1;f<12;f++){const y=wallTop-f*FLR;if(y<Math.max(pil(a[0],a[1]),pil(c[0],c[1]))+1.0)break;
        const o=0.6;const a2=[a[0]+n[0]*o,a[1]+n[1]*o],c2=[c[0]+n[0]*o,c[1]+n[1]*o];
        // 이웃 변과 모서리가 이어지게: 마이터 대신 모서리에서 양쪽으로 o 만큼 늘림
        const e=[(c[0]-a[0])/L,(c[1]-a[1])/L];const a3=[a2[0]-e[0]*o,a2[1]-e[1]*o],c3=[c2[0]+e[0]*o,c2[1]+e[1]*o];
        wall(A,a3,c3,y-0.55,y-0.55,y+0.05,y+0.05,n,12,fyA);
        face4(A,[[a[0],y+0.05,a[1]],[c[0],y+0.05,c[1]],[c3[0],y+0.05,c3[1]],[a3[0],y+0.05,a3[1]]],[0,1,0],[[0,0],[L,0],[L,o],[0,o]],12);
        face4(A,[[a[0],y-0.55,a[1]],[c[0],y-0.55,c[1]],[c3[0],y-0.55,c3[1]],[a3[0],y-0.55,a3[1]]],[0,-1,0],[[0,0],[L,0],[L,o],[0,o]],12);}}
    // 파라펫 안쪽, 두겁, 옥상
    const ip=offsetRaw(p,0.35);cap(A,ip,null,yRf,true,13);cap(A,p,[ip],T0,true,12);
    for(let i=0;i<ip.length;i++){const a=ip[i],c=ip[(i+1)%ip.length];const n=nOf(a,c);wall(A,a,c,yRf,yRf,T0,T0,[-n[0],-n[1]],12,fyA);}
    // 필로티: 안쪽 유리벽, 회랑 천장, 기둥
    if(inner){for(let i=0;i<inner.length;i++){const a=inner[i],c=inner[(i+1)%inner.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;
        for(const [q0,q1] of cutBand(a,c))wallG(A,q0,q1,g,pil,nOf(a,c),14,(y)=>y-hAt(a[0],a[1]),5,i*3.1);}
      cap(A,p,[inner],(x,z)=>pil(x,z),false,15);
      for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<4)continue;const n=nOf(a,c);
        const m=Math.max(1,Math.round(L/6.5));for(let j=0;j<=m;j++){if((j===0||j===m)&&L<8)continue;const t=j/m;const x=a[0]+dx*t-n[0]*0.6,z=a[1]+dz*t-n[1]*0.6;if(TN.inBand(x,z,0.9))continue;const gq=hAt(x,z);
          COLS.push([x,gq-0.3,z,0.95,pil(x,z)-gq+0.3,0.95,Math.atan2(dx,dz),0xd8d3c8]);}}}
    // 옥상 설비, 안테나(앞쪽 날개)
    // The two pale, square plant rooms are separated by an open length of roof.
    const RY=yRf,ry0=Math.atan2(ax[0],ax[1]);
    for(const [x,z] of [[82.3,302.5],[111.3,276.0]]){
      ROOFI.push([x,RY,z,15.1,4.05,15.4,ry0,0xc4c0b8]);
      ROOFI.push([x,RY+4.05,z,15.45,.19,15.72,ry0,0xe0dcd1]);
      const back=[x-nn[0]*4.3,z-nn[1]*4.3];
      ROOFI.push([back[0],RY+4.24,back[1],5.9,1.15,6.85,ry0,0xb9b5a9]);
      for(let k=0;k<7;k++){
        const u=k*.76-2.28;
        ROOFI.push([x+ax[0]*u+nn[0]*7.64,RY+.60,z+ax[1]*u+nn[1]*7.64,.13,2.46,.36,ry0,0x626460]);
      }
    }
    {let fa=p[0],fd=1e9;for(const q of p){const [u,v]=UV(q[0],q[1]);const d=uOf(q[0],q[1])+(-v)*0.2;if(d<fd){fd=d;fa=q;}}// 포털에서 먼, 앞 날개 꼭짓점 쪽
      const cx=fa[0]+(B62.c[0]-fa[0])*0.12,cz=fa[1]+(B62.c[1]-fa[1])*0.12;if(pip(cx,cz,p)){ROOFI.push([cx,RY,cz,0.22,9,0.22,0,0x9ea4a8]);ROOFI.push([cx+2.2,RY,cz+1.5,0.16,6,0.16,0,0x9ea4a8]);ROOFI.push([cx+1.1,RY,cz+0.7,1.6,1.4,1.2,ry0,0xc0c0bb]);}}
    /* ── 본관 아래 통로(실제로 걸어서 지나간다): 바닥 디딤판(0.16m 단, 같은 높이는 참으로 합침), 양쪽 석재 벽, 줄 조명 천장, 입구 위 석재 인방 ──
       바닥 = max(두 입구 지면을 잇는 직선, 통로 폭 안 지면 최고점) 을 단 높이로 올림. 지면 메시가 바닥을 뚫고 나오지 않는다. 천장은 앞뒤 5m 안 가장 높은 바닥 + 3.7m */
    {const RS=0.16,NS=Math.max(8,Math.ceil(TN.L/0.5)),y0=hAt(TN.a[0],TN.a[1]),y1=hAt(TN.b[0],TN.b[1]);const tops=[],gmins=[];
      for(let j=0;j<NS;j++){const sm=(j+0.5)*TN.L/NS;let gmax=-1e9,gmin=1e9;const inb=sm>TN.sIn+1&&sm<TN.sOut-1;for(const d of (inb?[-TN.hw,-TN.hw/2,0,TN.hw/2,TN.hw]:[0])){const q=TN.at(sm,d);const h=hAt(q[0],q[1]);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
        tops.push(Math.ceil(Math.max(y0+(y1-y0)*sm/TN.L,gmax+0.03)/RS)*RS);gmins.push(gmin);}
      for(let j=1;j<NS;j++)tops[j]=Math.min(tops[j],tops[j-1]+RS);for(let j=NS-2;j>=0;j--)tops[j]=Math.min(tops[j],tops[j+1]+RS);// 한 칸(0.5m)에 한 단까지: 입구 턱 없이 계단으로
      const jOf=s=>clamp(Math.floor(s/TN.L*NS),0,NS-1);TN.floorAt=s=>tops[jOf(s)];
      const ceilAt=s=>{let m=-1e9;for(let j=jOf(s-5);j<=jOf(s+5);j++)m=Math.max(m,tops[j]);return m+3.7;};TN.ceilAt=ceilAt;
      const ry=Math.atan2(TN.t[0],TN.t[1]);let run=null,nT=0;
      const flush=()=>{if(!run)return;const s0=run.j0*TN.L/NS,s1=(run.j1+1)*TN.L/NS,sm=(s0+s1)/2;const q=TN.at(sm,0);
        boxInto(STEP,q[0],q[1],ry,TN.hw*2+0.5,s1-s0+0.02,run.gmin-0.6,run.top);addWalk(q[0],q[1],ry,TN.hw*2,s1-s0+0.02,run.top,"tunnel");nT++;run=null;};
      for(let j=0;j<NS;j++){if(run&&Math.abs(run.top-tops[j])<1e-3){run.j1=j;run.gmin=Math.min(run.gmin,gmins[j]);}else{flush();run={j0:j,j1:j,top:tops[j],gmin:gmins[j]};}}flush();
      const sA=Math.max(0,TN.sIn-0.2),sB=Math.min(TN.L,TN.sOut+0.2);const st=[];for(let s=sA;s<sB;s+=2)st.push(s);st.push(sB);
      for(let i=0;i+1<st.length;i++){const s0=st[i],s1=st[i+1];let fmin=1e9;for(let j=jOf(s0);j<=jOf(s1);j++)fmin=Math.min(fmin,tops[j]);const c0=ceilAt(s0),c1=ceilAt(s1),f0=TN.floorAt(s0),f1=TN.floorAt(s1);
        for(const sg of [-1,1]){const d=sg*TN.hw;const p0=TN.at(s0,d),p1=TN.at(s1,d);const N=[-sg*TN.l[0],0,-sg*TN.l[1]];
          face4(A,[[p0[0],fmin-0.3,p0[1]],[p1[0],fmin-0.3,p1[1]],[p1[0],c1,p1[1]],[p0[0],c0,p0[1]]],N,[[s0,fmin-0.3-f0],[s1,fmin-0.3-f1],[s1,c1-f1],[s0,c0-f0]],16);}
        const a0=TN.at(s0,-TN.hw),a1=TN.at(s1,-TN.hw),b0=TN.at(s0,TN.hw),b1=TN.at(s1,TN.hw);
        face4(A,[[a0[0],c0,a0[1]],[a1[0],c1,a1[1]],[b1[0],c1,b1[1]],[b0[0],c0,b0[1]]],[0,-1,0],[[s0,-TN.hw],[s1,-TN.hw],[s1,TN.hw],[s0,TN.hw]],17);}
      for(const [s,sg] of [[sA,-1],[sB,1]]){const c=ceilAt(s),q=TN.at(s,0),top=Math.max(c+0.4,Math.min(hAt(q[0],q[1])+4.5,wallTop-3)+0.3);const p0=TN.at(s,-TN.hw-0.3),p1=TN.at(s,TN.hw+0.3);
        face4(A,[[p0[0],c,p0[1]],[p1[0],c,p1[1]],[p1[0],top,p1[1]],[p0[0],top,p0[1]]],[sg*TN.t[0],0,sg*TN.t[1]],[[-TN.hw,0],[TN.hw,0],[TN.hw,top-c],[-TN.hw,top-c]],5);}
      API.stats.tunnelTreads=nT;API.stats.tunnelLen=+(sB-sA).toFixed(1);API.stats.tunnelRise=+(tops[NS-1]-tops[0]).toFixed(2);}
    installFacade(B62,A,distant,edges,mainLibraryWindows);
    B62.fl=6;B62.floorSource="서울대 62동 공간 도면 · 본관 6층";
    B62.ground=gs[0];B62.h=B62.H=T0-gs[0];B62.top=T0;if(B62.labelS)B62.labelS.position.y=T0+5;
    // 출입 디딤 계단: 문(길 노드)에서 가장 가까운 8m 이상 변 앞에 3단
    const dn=B62.door!=null&&G.NODES&&G.NODES[B62.door];if(dn){let best=null;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<8)continue;const d=segD(dn[0],dn[1],a,c);if(!best||d<best.d)best={d,a,c,L};}
      if(best&&best.d<40){const {a,c,L}=best;const n=nOf(a,c);const dx=c[0]-a[0],dz=c[1]-a[1];const t=clamp(((dn[0]-a[0])*dx+(dn[1]-a[1])*dz)/(L*L),5.5/L,1-5.5/L);
        const ex=a[0]+dx*t,ez=a[1]+dz*t;const ge=hAt(ex,ez);const ry=Math.atan2(dx,dz);
        for(let j=0;j<3;j++){const off=0.3+j*0.42;const x=ex+n[0]*off,z=ez+n[1]*off;const gq=hAt(x,z);boxInto(STEP,x,z,ry,9-j*0.01,0.44,Math.min(gq,ge)-0.6,Math.max(gq+0.05,ge+0.48-j*0.16));}}}
    // 충돌: 통로 띠(|d| < 폭/2)를 비운 두 조각을 한 고리로(같은 선분 왕복으로 이어 짝홀 판정에서 상쇄). index.html 의 플레이어 충돌이 b.p 를 그대로 쓴다
    {const clipH=(poly,sg)=>{const out=[];const f=q=>sg*TN.sd(q[0],q[1])[1]-TN.hw;for(let i=0;i<poly.length;i++){const P0=poly[i],P1=poly[(i+1)%poly.length];const f0=f(P0),f1=f(P1);if(f0>=0)out.push(P0);
        if((f0>=0)!==(f1>=0)){const t=f0/(f0-f1);out.push([P0[0]+(P1[0]-P0[0])*t,P0[1]+(P1[1]-P0[1])*t]);}}return clean(out);};
      const PA=clipH(p,1),PB=clipH(p,-1);const ring=PA.length>=3&&PB.length>=3?PA.concat([PA[0]],PB,[PB[0]]):PA.length>=3?PA:PB;
      if(ring.length>=3){B62._clibP=B62.p;B62.p=ring;}}
    API.main={T0,g25,inner:!!inner};}

  /* ── 포털 터널 계단: OSM 계단 선을 따라 폭 12m(사진 lib-ref3 비율: 개구부를 거의 다 채움), 디딤 0.4m, 단 높이 0.16m 로 지형을 계단화(같은 높이는 참으로 합침).
     디딤판마다 걷는 높이를 등록해 캐릭터가 단을 따라 오른다. 손잡이: 양 끝 + 가운데 두 줄(세 갈래), 0.95m 높이 스테인리스 ── */
  {const W=12,TD=0.4,RS=0.16;let n=0;const RAILC=0xb9bec3;
    for(let i=0;i+1<tun.length;i++){const a=tun[i],c=tun[i+1];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.5)continue;const ry=Math.atan2(dx,dz);
      const m=Math.max(1,Math.round(L/TD));let run=null;const runs=[];
      const flush=()=>{if(!run)return;const tm=(run.t0+run.t1)/2;const x=a[0]+dx*tm,z=a[1]+dz*tm;const len=(run.t1-run.t0)*L;
        boxInto(STEP,x,z,ry,W,len+0.02,run.gmin-0.6,run.top);addWalk(x,z,ry,W,len+0.02,run.top,"portal");runs.push(run);n++;run=null;};
      for(let j=0;j<m;j++){const t0=j/m,t1=(j+1)/m,tm=(t0+t1)/2;const x=a[0]+dx*tm,z=a[1]+dz*tm;
        let gmax=-1e9,gmin=1e9;for(const sx of [-W/2,-W/4,0,W/4,W/2]){const ux=dz/L*sx,uz=-dx/L*sx;const h=hAt(x+ux,z+uz);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
        const top=Math.ceil((gmax+0.03)/RS)*RS;
        if(run&&Math.abs(run.top-top)<1e-3){run.t1=t1;run.gmin=Math.min(run.gmin,gmin);}else{flush();run={t0,t1,top,gmin};}}
      flush();
      const topAt=t=>{const f=t/L;for(const r of runs)if(f>=r.t0-1e-6&&f<=r.t1+1e-6)return r.top;return runs.length?runs[runs.length-1].top:hAt(a[0],a[1]);};
      for(const o of [-W/2+0.3,-W/6,W/6,W/2-0.3]){const ox=dz/L*o,oz=-dx/L*o;
        for(let t=0.4;t<=L-0.3;t+=2.4){const x=a[0]+dx/L*t+ox,z=a[1]+dz/L*t+oz;const y=topAt(t);COLS.push([x,y,z,0.06,0.95,0.06,ry,RAILC]);}
        const t0=0.4,t1=L-0.3,ya=topAt(t0)+0.92,yb=topAt(t1)+0.92,hl=Math.hypot(t1-t0,yb-ya),tm=(t0+t1)/2;
        COLS.push([a[0]+dx/L*tm+ox,(ya+yb)/2-0.03,a[1]+dz/L*tm+oz,0.06,0.06,hl,ry,RAILC,-Math.atan2(yb-ya,t1-t0)]);}}
    API.stats.treads=n;}

  /* ═════ 도서관 둘레: 중도 계단 걷기 높이와 옆벽, 본관 앞 정원(둥근 향나무, 관목), 원형 화단 은행나무, 도라지(도서관 라운지) ═════ */
  const EX2=[];const BASE=G.BASE||40;
  // landmarks.js 계단 빌더와 같은 높이 규칙(바닥 메시 삼각형 보간 gH, STEP_LIFT 0.14, stairPlan)
  const HM=D0.hm,BD=D0.bounds;
  const gH=(x,z)=>{if(!HM||!BD)return hAt(x,z);const [X0,Z0,X1,Z1]=BD,GN=HM.n,HV=HM.v;const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
    const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],cc=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:cc+(b-cc)*(1-fu)+(d-cc)*(1-fv))-BASE;};
  const stairPlan=(L2,dh)=>{let n;if(L2<12)n=Math.max(2,Math.round(L2/0.42));else n=clamp(Math.round(dh/0.13),Math.ceil(L2/4.5),Math.floor(L2/0.4));n=Math.min(n,70);
    const rise=clamp(dh/n,L2>18?0.1:0.07,Math.max(dh+0.5,L2>18?n*0.1:0)/n);return {n,rise,d:L2/n};};
  const CL=[(B62.c[0]+B621.c[0])/2,(B62.c[1]+B621.c[1])/2];const BIG=[];let nStepW=0;
  for(const r of (D0.r||[])){if(r.t!=="steps"||r.tu)continue;
    for(let i=1;i<r.p.length;i++){let a=r.p[i-1],b=r.p[i];const L2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L2<1.2)continue;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      if(Math.hypot(mx-CL[0],mz-CL[1])>280||G.buildingAt(mx,mz,0.6))continue;
      if(window.Roads?.animalStairFor?.(a,b))continue;// 69동 도로 계단은 실측한 양쪽 차도 높이에 연결한다.
      if(window.LibStair&&LibStair.owns(a,b))continue;// 중도 대계단은 lib-stairs.js 가 짓고 걷는 높이도 맡는다(?libstairs=0 이면 예전대로)
      const stairGround=window.Roads?.groundHeight||gH;
      let ya=stairGround(...a),yb=stairGround(...b);if(ya>yb){[a,b]=[b,a];[ya,yb]=[yb,ya];}const S=stairPlan(L2,yb-ya);const W=L2>30?10:L2>18?5:2.8;
      const ux=(b[0]-a[0])/L2,uz=(b[1]-a[1])/L2,ry=Math.atan2(ux,uz);
      const top=lz=>ya+0.14+Math.min(S.n,Math.max(0,Math.floor((lz+L2/2)/S.d))+1)*S.rise;
      const w=addWalk(mx,mz,ry,W,L2,top,"steps");nStepW++;if(W>=10){const o={a,b,L2,ux,uz,ya,yb,S,W,ry,mx,mz,w};w.big=o;BIG.push(o);}}}
  API.stats.stepWalk=nStepW;API.stats.bigSteps=BIG.length;
  // 사진 lib-ref4 의 대계단(학생회관 앞에서 원형 광장, 관정관 포털 쪽으로 오르는 계단): 중점이 (42,343) 근처인 넓은 계단
  const REF4=BIG.filter(o=>Math.hypot(o.mx-42.5,o.mz-343)<14);
  for(const o of REF4){// 양옆 화강석 옆벽(경사 상판), 아래 끝은 땅속으로
    for(const sg of [-1,1]){const ox=-o.uz*sg*(o.W/2+0.28),oz=o.ux*sg*(o.W/2+0.28);const y0=o.ya+0.62,y1=o.yb+0.62,hl=o.L2+0.4;
      COLS.push([o.mx+ox,(y0+y1)/2-0.75,o.mz+oz,0.42,0.9,hl,o.ry,0xcfc9bd,-Math.atan2(y1-y0,o.L2)]);
      COLS.push([o.mx+ox,(y0+y1)/2-0.06,o.mz+oz,0.5,0.08,hl+0.05,o.ry,0xb9b3a7,-Math.atan2(y1-y0,o.L2)]);}}

  /* 정원: 본관 앞(대계단과 본관 사이)과 대계단 건너편. 둥근 향나무(토피어리)와 낮은 관목 무더기. 길, 광장, 건물, 도로를 피한다. InstancedMesh 1개 */
  const ACRO=[[1,262],[63,202],[104,247],[64,288],[39,311],[6,321],[-15,278]];
  const CPm=[[50.7,341.1],[65.4,356.6],[52.1,368.7],[37.6,353.1],[43.9,347.6]];const CC=[CPm.reduce((s,q)=>s+q[0],0)/5,CPm.reduce((s,q)=>s+q[1],0)/5];
  const PATHS=[];for(const r of (D0.r||[])){if(/trunk|primary$/.test(r.t))continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(Math.hypot(m[0]-CL[0],m[1]-CL[1])<200)PATHS.push([a,b,r.t==="steps"?(Math.hypot(b[0]-a[0],b[1]-a[1])>30?5.6:Math.hypot(b[0]-a[0],b[1]-a[1])>18?3.2:2):2.2]);}}
  const nearPath=(x,z)=>{for(const [a,b,w] of PATHS)if(segD(x,z,a,b)<w)return true;return false;};
  const RD=window.Roads;const onRoad=(x,z)=>!!(RD&&RD.ready&&((RD.isRoad&&RD.isRoad(x,z))||(RD.isSidewalk&&RD.isSidewalk(x,z))||(RD.isCrosswalk&&RD.isCrosswalk(x,z))));
  const TOPI=[];sd=4077;
  const gardenOK=(x,z)=>!(G.buildingAt(x,z,1.3)||pip(x,z,ACRO)||Math.hypot(x-CC[0],z-CC[1])<16||nearPath(x,z)||onRoad(x,z)||TN.inBand(x,z,2));
  for(const o of REF4){for(let t=-2;t<o.L2+6;t+=1.6)for(const sg of [-1,1])for(let dd=o.W/2+1.6;dd<o.W/2+15;dd+=1.5){
      const jx=(rnd()-0.5)*0.9,jz=(rnd()-0.5)*0.9;const x=o.a[0]+o.ux*t-o.uz*sg*dd+jx,z=o.a[1]+o.uz*t+o.ux*sg*dd+jz;
      const cl=Math.sin(x*0.45)*Math.cos(z*0.38)+0.35*Math.sin(x*1.3+z*0.7);if(cl<-0.2||rnd()<0.25)continue;if(!gardenOK(x,z))continue;
      const juni=rnd()<0.55;const s=juni?0.6+rnd()*0.45:0.4+rnd()*0.3;const g=gH(x,z);
      TOPI.push([x,g+s*(juni?0.72:0.45),z,s*(juni?1.0:1.35),s*(juni?0.86:0.6),s*(juni?1.0:1.2),rnd()*6,juni?(rnd()<0.5?0x34552f:0x3d6236):(rnd()<0.5?0x4f7a3a:0x5d8742)]);}}
  if(TOPI.length>220)TOPI.length=220;
  if(TOPI.length){const geo=new T.IcosahedronGeometry(1,1);const tm=new T.MeshLambertMaterial({color:0xffffff});const im=new T.InstancedMesh(geo,tm,TOPI.length);const o3=new T.Object3D(),col=new T.Color();
    TOPI.forEach((r,i)=>{o3.position.set(r[0],r[1],r[2]);o3.rotation.set(0,r[6],0);o3.scale.set(r[3],r[4],r[5]);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);im.setColorAt(i,col.set(r[7]));});
    im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);EX2.push(im);}
  API.stats.topiary=TOPI.length;

  /* ── 도라지 아틀라스(캔버스 512, 내려받는 파일 0): 나무 데크, 격자 천장 + 다운라이트, 스테인리스, 표지판, 흰 칸, 빛 칸 ── */
  const AT=512;const [acv,ag]=cv(AT),[ecv,eg]=cv(AT);eg.fillStyle="#000";eg.fillRect(0,0,AT,AT);
  const RG=(x,y,w,h)=>({u0:(x+2)/AT,u1:(x+w-2)/AT,v0:1-(y+h-2)/AT,v1:1-(y+2)/AT});
  {sd=909;// 데크(2m 칸에 판 14장): 회갈색 판, 판마다 색차, 판 사이 어두운 틈, 나뭇결
    for(let i=0;i<14;i++){const y=i*256/14;const v=0.85+rnd()*0.3;ag.fillStyle=`rgb(${Math.round(122*v)},${Math.round(106*v)},${Math.round(90*v)})`;ag.fillRect(0,y,256,256/14);
      for(let k=0;k<30;k++){ag.fillStyle=`rgba(60,45,35,${0.05+rnd()*0.08})`;ag.fillRect(rnd()*256,y+rnd()*256/14,20+rnd()*60,1);}
      ag.fillStyle="rgba(30,24,20,.85)";ag.fillRect(0,y,256,1.6);const cut=rnd()*256;ag.fillRect(cut,y,1.5,256/14);}}
  {// 천장(2.4m 칸): 흰 판 0.6m 격자, 가운데 원형 다운라이트
    ag.fillStyle="#e9e7e2";ag.fillRect(256,0,256,256);ag.strokeStyle="rgba(150,148,142,.6)";ag.lineWidth=1.2;for(let i=0;i<=4;i++){ag.beginPath();ag.moveTo(256+i*64,0);ag.lineTo(256+i*64,256);ag.stroke();ag.beginPath();ag.moveTo(256,i*64);ag.lineTo(512,i*64);ag.stroke();}
    ag.fillStyle="#bdbab4";ag.beginPath();ag.arc(384,128,13,0,7);ag.fill();ag.fillStyle="#fffaf0";ag.beginPath();ag.arc(384,128,10,0,7);ag.fill();
    eg.fillStyle="#fff6e4";eg.beginPath();eg.arc(384,128,10,0,7);eg.fill();}
  {// 스테인리스(분리수거함 앞면: 투입구 셋)
    const gr=ag.createLinearGradient(0,256,256,256);gr.addColorStop(0,"#b9bdc1");gr.addColorStop(0.5,"#d9dcdf");gr.addColorStop(1,"#aeb2b6");ag.fillStyle=gr;ag.fillRect(0,256,256,128);
    for(let i=0;i<120;i++){ag.fillStyle=`rgba(255,255,255,${rnd()*0.12})`;ag.fillRect(rnd()*256,256,1,128);}
    for(let i=0;i<3;i++){const x=12+i*82;ag.fillStyle="#2b2d30";ag.fillRect(x+10,272,60,28);ag.fillStyle="#555a5f";ag.fillRect(x+4,268,72,3);ag.fillStyle="#7c8186";ag.fillRect(x+3,256,2,128);
      ag.fillStyle=["#2f7fbf","#3a9a5a","#c9922e"][i];ag.fillRect(x+22,312,36,10);}}
  {// 표지판 '도라지'
    ag.fillStyle="#3b3e42";ag.fillRect(256,256,256,128);ag.strokeStyle="#9aa0a6";ag.lineWidth=3;ag.strokeRect(262,262,244,116);
    ag.fillStyle="#f2f0ea";ag.font="bold 58px 'Noto Sans KR','Malgun Gothic',sans-serif";ag.textAlign="center";ag.textBaseline="middle";ag.fillText("도 라 지",384,322);}
  ag.fillStyle="#ffffff";ag.fillRect(0,384,256,128);eg.fillStyle="#ffffff";eg.fillRect(132,388,120,120);
  const R_WOOD=RG(0,0,256,256),R_CEIL=RG(256,0,256,256),R_STEEL=RG(0,256,256,128),R_SIGN=RG(256,256,256,128),R_WHITE=RG(0,388,120,120),R_GLOW=RG(132,388,120,120);
  const amap=new T.CanvasTexture(acv);amap.colorSpace=T.SRGBColorSpace;amap.anisotropy=4;const aemi=new T.CanvasTexture(ecv);aemi.colorSpace=T.SRGBColorSpace;

  // 쌓개: q4(네 점, 법선, uv 4, 색) 감김 자동, wbox(중심, 축 A, 반길이 ha, 반폭 hb, 아래, 위, 색, uv 칸, 앞(+A)칸, 뒤(-A)칸)
  const DA={p:[],n:[],u:[],c:[]};
  const q4=(S,P,N,UV,col)=>{const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];const ord=(cx*N[0]+cy*N[1]+cz*N[2])>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
    for(const i of ord){S.p.push(P[i][0],P[i][1],P[i][2]);S.n.push(N[0],N[1],N[2]);S.u.push(UV[i][0],UV[i][1]);S.c.push(col[0],col[1],col[2]);}};
  const ruv=r=>[[r.u0,r.v0],[r.u1,r.v0],[r.u1,r.v1],[r.u0,r.v1]];
  const C3=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
  const wbox=(S,c,A,ha,hb,h0,h1,col,r,rF,rB)=>{const B=[-A[1],A[0]];col=Array.isArray(col)?col:C3(col);
    const faces=[[A,ha,hb,rF||r],[[-A[0],-A[1]],ha,hb,rB||r],[B,hb,ha,r],[[-B[0],-B[1]],hb,ha,r]];
    for(const [n,dn,hw,rr] of faces){const fc=[c[0]+n[0]*dn,c[1]+n[1]*dn];const R=[n[1],-n[0]];
      q4(S,[[fc[0]-R[0]*hw,h0,fc[1]-R[1]*hw],[fc[0]+R[0]*hw,h0,fc[1]+R[1]*hw],[fc[0]+R[0]*hw,h1,fc[1]+R[1]*hw],[fc[0]-R[0]*hw,h1,fc[1]-R[1]*hw]],[n[0],0,n[1]],ruv(rr),col);}
    const K=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+A[0]*ha*i+B[0]*hb*j,c[1]+A[1]*ha*i+B[1]*hb*j]);
    q4(S,K.map(k=>[k[0],h1,k[1]]),[0,1,0],ruv(r),col);q4(S,K.map(k=>[k[0],h0,k[1]]),[0,-1,0],ruv(r),col);};
  const addGeo=(S,geo,m4,col,r)=>{const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(m4);const p=g.attributes.position.array,n=g.attributes.normal.array;col=C3(col);
    const uu=(r.u0+r.u1)/2,vv=(r.v0+r.v1)/2;for(let i=0;i<p.length/3;i++){S.p.push(p[i*3],p[i*3+1],p[i*3+2]);S.n.push(n[i*3],n[i*3+1],n[i*3+2]);S.u.push(uu,vv);S.c.push(col[0],col[1],col[2]);}g.dispose();};
  const M4=new T.Matrix4(),QQ=new T.Quaternion(),VV=new T.Vector3(),SS=new T.Vector3();
  const mat4=(x,y,z,ry,sx,sy,sz)=>M4.compose(VV.set(x,y,z),QQ.setFromAxisAngle(new T.Vector3(0,1,0),ry||0),SS.set(sx,sy,sz));

  /* 원형 광장 은행나무와 원형 화단(사진 lib-ref2, lib-ref3): real-details.js 에 은행나무, 원형 화단이 없어 여기서. 광장 가운데에서 계단길을 비켜 4.5m */
  {const off=[-ax[0],-ax[1]];let x=CC[0]+off[0]*4.5,z=CC[1]+off[1]*4.5;
    if(!G.buildingAt(x,z,2.6)){const g=gH(x,z);const mo=new Date().getMonth()+1;const autumn=mo>=10&&mo<=11,winter=mo===12||mo<=2;
      const ring=new T.CylinderGeometry(2.3,2.3,0.55,28,1,true);addGeo(DA,ring,mat4(x,g+0.2,z,0,1,1,1),0xc9c3b6,R_WHITE);ring.dispose();
      const inR=new T.CylinderGeometry(2.05,2.05,0.55,28,1,true);inR.scale(-1,1,1);{const nA=inR.attributes.normal;for(let i=0;i<nA.array.length;i++)nA.array[i]*=-1;}addGeo(DA,inR,mat4(x,g+0.2,z,0,1,1,1),0xb5afa3,R_WHITE);inR.dispose();
      const cap=new T.RingGeometry(2.05,2.3,28);cap.rotateX(-Math.PI/2);addGeo(DA,cap,mat4(x,g+0.475,z,0,1,1,1),0xd8d2c5,R_WHITE);cap.dispose();
      const soil=new T.CircleGeometry(2.05,24);soil.rotateX(-Math.PI/2);addGeo(DA,soil,mat4(x,g+0.38,z,0,1,1,1),winter?0x6d6252:0x4e7a38,R_WHITE);soil.dispose();
      if(!winter){
        const canopy=WoodlandTrees.instances("broad",[{x,y:g+.3,z,height:8.4,width:4.7,color:autumn?0xffd14b:0xf3f8da}]);
        canopy.name="library-ginkgo";canopy.castShadow=true;canopy.receiveShadow=true;scene.add(canopy);EX2.push(canopy);
      }else{
        const tr=new T.CylinderGeometry(.15,.24,7.2,6,1,true);tr.translate(0,3.6,0);
        addGeo(DA,tr,mat4(x,g+.3,z,0,1,1,1),0x6b5a48,R_WHITE);tr.dispose();
        const br=new T.CylinderGeometry(0.03,0.07,2.6,5);for(let i=0;i<7;i++){const a=i*0.9;M4.compose(VV.set(x+Math.sin(a)*0.5,g+3+i*0.55,z+Math.cos(a)*0.5),QQ.setFromEuler(new T.Euler(0.7*Math.cos(a),0,-0.7*Math.sin(a))),SS.set(1,1,1));addGeo(DA,br,M4,0x5d4e3e,R_WHITE);}br.dispose();}
      API.ginkgo=[+x.toFixed(1),+z.toFixed(1)];}}

  /* ── 도라지(도서관 라운지): 위치 추정. 서울대 '서울대의 명소를 사진과 함께'(snu.ac.kr bbsidx=79835): 통로 난간에 걸터앉거나 계단 주변을 서성이던 학생들을 위해
     2007년 도서관 리모델링 때 만든 휴게 공간, 이름은 '도서관 라운지'를 줄인 말. 층, 위치는 공개 자료에서 못 찾아, 사진(doraji-ref: 지붕 덮인 테라스, 유리 난간 너머 숲)과
     '계단 주변'에 맞춰 관정관 포털 계단 옆 본관 북쪽 날개 앞(통로 선에서 8m 넘게 떨어진 10~30m 변 중 포털 계단 아래 끝에 가장 가까운 변)에 둔다 ── */
  const DJ={};
  {let best=null;for(let i=0;i<p62.length;i++){const a=p62[i],c=p62[(i+1)%p62.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<10||L>30)continue;const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];
      if(Math.abs(TN.sd(m[0],m[1])[1])<10)continue;const d=Math.hypot(m[0]-tun[0][0],m[1]-tun[0][1]);if(!best||d<best.d)best={a,c,L,d};}
    if(best){const {a,c,L}=best;const e=[(c[0]-a[0])/L,(c[1]-a[1])/L];let n=[e[1],-e[0]];const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];if(pip(m[0]+n[0],m[1]+n[1],p62))n=[-n[0],-n[1]];
      const Wd=(x,y)=>[a[0]+e[0]*x+n[0]*y,a[1]+e[1]*x+n[1]*y];const DEP=6.9;
      let gmax=-1e9,gmin=1e9;for(let x=0;x<=L;x+=1.5)for(let y=0;y<=DEP;y+=1.5){const q=Wd(x,y);const h=hAt(q[0],q[1]);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
      const dY=gmax+0.3,cY=dY+3.4,X0=0.3,X1=L-0.3;
      const ent=Math.hypot(...Wd(0,3).map((v,i)=>v-CC[i]))<Math.hypot(...Wd(L,3).map((v,i)=>v-CC[i]))?0:1;const xe=ent?X1:X0,se=ent?1:-1,xf=ent?X0:X1;
      Object.assign(DJ,{a,e,n,L,Wd,dY,cY,X0,X1,DEP,xe,se});
      const WHITE=R_WHITE;
      // 데크 받침(석재) + 나무 데크 2m 칸
      wbox(DA,Wd(L/2,DEP/2-0.05),e,(X1-X0)/2,(DEP-0.2)/2,gmin-0.4,dY-0.03,0x8d8a83,WHITE);
      for(let x=X0;x<X1-1e-3;x+=2)for(let y=0.2;y<DEP-0.2-1e-3;y+=2){const x1=Math.min(x+2,X1),y1=Math.min(y+2,DEP-0.2);const P=[Wd(x,y),Wd(x1,y),Wd(x1,y1),Wd(x,y1)].map(q=>[q[0],dY,q[1]]);
        const r=R_WOOD,fu=(x1-x)/2,fv=(y1-y)/2;q4(DA,P,[0,1,0],[[r.u0,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0+(r.v1-r.v0)*fv],[r.u0,r.v0+(r.v1-r.v0)*fv]],[1,1,1]);}
      // 천장 판(위는 회색 슬래브, 아래는 격자 천장 2.4m 칸 + 다운라이트), 가장자리 띠
      wbox(DA,Wd(L/2,DEP/2),e,L/2,DEP/2,cY,cY+0.5,0xd6d3cc,WHITE);
      for(let x=0;x<L-1e-3;x+=2.4)for(let y=0;y<DEP-1e-3;y+=2.4){const x1=Math.min(x+2.4,L),y1=Math.min(y+2.4,DEP);const P=[Wd(x,y),Wd(x1,y),Wd(x1,y1),Wd(x,y1)].map(q=>[q[0],cY-0.012,q[1]]);
        const r=R_CEIL,fu=(x1-x)/2.4,fv=(y1-y)/2.4;q4(DA,P,[0,-1,0],[[r.u0,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0],[r.u0+(r.u1-r.u0)*fu,r.v0+(r.v1-r.v0)*fv],[r.u0,r.v0+(r.v1-r.v0)*fv]],[1,1,1]);}
      // 정사각 기둥(바깥 줄 셋 + 본관 쪽 둘)
      for(const [x,y] of [[0.9,DEP-0.45],[L/2,DEP-0.45],[L-0.9,DEP-0.45],[L*0.3,0.45],[L*0.7,0.45]])wbox(DA,Wd(x,y),e,0.27,0.27,dY-0.05,cY,0xe8e4db,WHITE);
      // X자 매달린 조명 둘: 짙은 회색 상자 두 개를 엇갈려, 밑면은 빛, 매단 줄
      for(const fx of [0.36,0.68]){const c=Wd(L*fx,DEP*0.5);for(const ang of [0.62,-0.62]){const A=[e[0]*Math.cos(ang)-n[0]*Math.sin(ang),e[1]*Math.cos(ang)-n[1]*Math.sin(ang)];
          wbox(DA,c,A,1.45,0.14,cY-0.95,cY-0.72,0x2c2d2f,WHITE);const B=[-A[1],A[0]];const K=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[c[0]+A[0]*1.38*i+B[0]*0.09*j,cY-0.955,c[1]+A[1]*1.38*i+B[1]*0.09*j]);q4(DA,K,[0,-1,0],ruv(R_GLOW),[1,1,1]);
          for(const s2 of [-1,1])wbox(DA,[c[0]+A[0]*1.2*s2,c[1]+A[1]*1.2*s2],A,0.012,0.012,cY-0.72,cY,0x222222,WHITE);}}
      // 스테인리스 분리수거함(본관 쪽 먼 끝) + 초록 통 + 작은 회색 통
      {const fxx=xf===X0?X0+1.3:X1-1.3;const c=Wd(fxx,0.65);wbox(DA,c,n,0.3,0.88,dY,dY+1.06,0xffffff,R_STEEL,R_STEEL);
        wbox(DA,c,n,0.34,0.92,dY+1.06,dY+1.1,0x9ea3a8,WHITE);
        const c2=Wd(fxx-se*1.55,0.6);wbox(DA,c2,n,0.26,0.26,dY,dY+0.95,0x2e8a6e,WHITE);const c3=Wd(fxx-se*2.2,0.55);wbox(DA,c3,n,0.2,0.2,dY,dY+0.8,0x8c9196,WHITE);}
      // 표지판 '도라지': 입구 쪽 천장에 매달림(앞, 뒤 모두 글자)
      {const c=Wd(xe-se*1.6,DEP-1.6);const A=[e[0]*se,e[1]*se];wbox(DA,c,A,0.035,0.62,cY-1.25,cY-0.68,0xffffff,WHITE,R_SIGN,R_SIGN);
        for(const s2 of [-1,1])wbox(DA,[c[0]-A[1]*0.5*s2,c[1]+A[0]*0.5*s2],A,0.01,0.01,cY-0.68,cY,0x222222,WHITE);}
      // 유리 난간: 바깥 줄 전체, 먼 끝 전체, 입구 끝은 바깥쪽 일부만. 위 손잡이, 기둥은 스테인리스
      const GL={p:[],n:[],u:[],c:[]};const rail=(x0,y0,x1,y1)=>{const p0=Wd(x0,y0),p1=Wd(x1,y1);const len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(len<0.3)return;const A=[(p1[0]-p0[0])/len,(p1[1]-p0[1])/len];
        const nn2=[A[1],-A[0]];q4(GL,[[p0[0],dY+0.08,p0[1]],[p1[0],dY+0.08,p1[1]],[p1[0],dY+1.02,p1[1]],[p0[0],dY+1.02,p0[1]]],[nn2[0],0,nn2[1]],[[0,0],[1,0],[1,1],[0,1]],[1,1,1]);
        wbox(DA,[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],A,len/2,0.04,dY+1.02,dY+1.08,0xc3c7cb,WHITE);wbox(DA,[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],A,len/2,0.05,dY,dY+0.1,0x6f7377,WHITE);
        for(let t=0;t<=len+1e-3;t+=1.6){const q=[p0[0]+A[0]*Math.min(t,len),p0[1]+A[1]*Math.min(t,len)];wbox(DA,q,A,0.025,0.025,dY,dY+1.04,0xb7bbbf,WHITE);}};
      rail(X0+0.1,DEP-0.25,X1-0.1,DEP-0.25);rail(xf,0.3,xf,DEP-0.25);rail(xe,DEP-2.1,xe,DEP-0.25);
      // 입구 디딤 계단(데크가 땅보다 높으면)
      {const q=Wd(xe+se*1.2,2.0);const gE=hAt(q[0],q[1]);const nS=clamp(Math.ceil((dY-gE)/0.17)-1,0,12);const rise=(dY-gE)/(nS+1);
        for(let k=1;k<=nS;k++){const x=xe+se*(0.32*(k-0.5));const c=Wd(x,1.9);const top=dY-k*rise;wbox(DA,c,e,0.17,1.7,gE-0.4,top,0xb8b2a6,WHITE);addWalk(c[0],c[1],Math.atan2(e[0],e[1]),3.4,0.34,top,"doraji");}
        DJ.steps=nS;}
      addWalk(...Wd(L/2,DEP/2-0.05),Math.atan2(e[0],e[1]),DEP-0.2,X1-X0,dY,"doraji");
      // X자 벤치(InstancedMesh): 나무 판 둘을 엇갈려 놓고 짙은 다리
      const BG={p:[],n:[],u:[],c:[]};for(const ang of [0.5,-0.5]){const A=[Math.cos(ang),Math.sin(ang)];wbox(BG,[0,0],A,1.2,0.21,0.38,0.47,0x8a6c50,WHITE);for(const s2 of [-0.72,0.72])wbox(BG,[A[0]*s2,A[1]*s2],A,0.1,0.18,0,0.38,0x2e2c2a,WHITE);}
      const bg=new T.BufferGeometry();bg.setAttribute("position",new T.Float32BufferAttribute(BG.p,3));bg.setAttribute("normal",new T.Float32BufferAttribute(BG.n,3));bg.setAttribute("color",new T.Float32BufferAttribute(BG.c,3));
      const spots=[[0.27,3.3,0.2],[0.52,3.7,-0.15],[0.77,3.25,0.35]];const bim=new T.InstancedMesh(bg,new T.MeshLambertMaterial({vertexColors:true}),spots.length);const o3=new T.Object3D();DJ.seats=[];
      const ryE=Math.atan2(e[0],e[1]);spots.forEach((sp,i)=>{const q=Wd(L*sp[0],sp[1]);o3.position.set(q[0],dY,q[1]);o3.rotation.set(0,ryE+Math.PI/2+sp[2],0);o3.updateMatrix();bim.setMatrixAt(i,o3.matrix);
        for(const ang of [0.5,-0.5])for(const s2 of [-0.6,0.6]){const v=new T.Vector3(Math.cos(ang)*s2,0,Math.sin(ang)*s2).applyMatrix4(o3.matrix);DJ.seats.push([v.x,v.z]);}});
      bim.instanceMatrix.needsUpdate=true;bim.castShadow=true;bim.receiveShadow=true;bim.computeBoundingSphere();scene.add(bim);EX2.push(bim);
      const gg=new T.BufferGeometry();gg.setAttribute("position",new T.Float32BufferAttribute(GL.p,3));gg.setAttribute("normal",new T.Float32BufferAttribute(GL.n,3));gg.computeBoundingSphere();
      const glass=new T.Mesh(gg,new T.MeshStandardMaterial({color:0xd3e8e2,transparent:true,opacity:0.24,roughness:0.05,metalness:0.1,depthWrite:false,side:T.DoubleSide}));glass.renderOrder=2;scene.add(glass);EX2.push(glass);
      API._dj={c:Wd(xe-se*0.9,1.0),t:Wd(xf+se*0.0,DEP+1.5)};
      DJ.inDeck=(x,z)=>{const dx=x-a[0],dz=z-a[1];const lx=dx*e[0]+dz*e[1],ly=dx*n[0]+dz*n[1];return lx>X0&&lx<X1&&ly>0&&ly<DEP-0.2;};
      API.doraji={x:+Wd(L/2,DEP/2)[0].toFixed(1),z:+Wd(L/2,DEP/2)[1].toFixed(1),y:+dY.toFixed(2),ground:[+gmin.toFixed(1),+gmax.toFixed(1)],steps:DJ.steps,len:+L.toFixed(1)};}}
  const djMat=new T.MeshLambertMaterial({map:amap,vertexColors:true,emissive:0xffffff,emissiveMap:aemi,emissiveIntensity:0.6});
  if(DA.p.length){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(DA.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(DA.n,3));g.setAttribute("uv",new T.Float32BufferAttribute(DA.u,2));g.setAttribute("color",new T.Float32BufferAttribute(DA.c,3));g.computeBoundingSphere();
    const m=new T.Mesh(g,djMat);m.castShadow=true;m.receiveShadow=true;scene.add(m);EX2.push(m);API.stats.djTris=DA.p.length/9;}

  /* ── InstancedMesh: 기둥, 보(1) + 옥상 설비, 안테나(1) ── */
  const unit=new T.BoxGeometry(1,1,1);unit.translate(0,0.5,0);
  const mkIM=(list,mat,shadow)=>{const im=new T.InstancedMesh(unit,mat,Math.max(1,list.length));const o=new T.Object3D();const col=new T.Color();
    list.forEach((r,i)=>{o.position.set(r[0],r[1],r[2]);o.rotation.set(r[8]||0,r[6]||0,0,"YXZ");o.scale.set(r[3],r[4],r[5]);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.set(r[7]||0xffffff));});
    im.count=list.length;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=shadow;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);return im;};
  const colMat=new T.MeshLambertMaterial({color:0xffffff,map:concTex("#e4e0d8")});colMat.map.repeat.set(1,1);
  const roofMat=new T.MeshLambertMaterial({color:0xffffff,map:concTex("#e8e8e4")});
  const IMC=mkIM(COLS,colMat,true),IMR=mkIM(ROOFI,roofMat,!LOW);
  // 계단 메시
  const sg=new T.BufferGeometry();sg.setAttribute("position",new T.BufferAttribute(new Float32Array(STEP.p),3));sg.setAttribute("normal",new T.BufferAttribute(new Float32Array(STEP.n),3));
  sg.setAttribute("uv",new T.BufferAttribute(new Float32Array(STEP.u),2));sg.setAttribute("color",new T.BufferAttribute(new Float32Array(STEP.c),3));sg.computeBoundingSphere();
  const gt=graniteTex();gt.repeat.set(1/1.2,1/1.2);const stepMat=new T.MeshLambertMaterial({color:0xffffff,map:gt,vertexColors:true});
  const steps=new T.Mesh(sg,stepMat);steps.receiveShadow=true;scene.add(steps);
  const extras=[IMC,IMR,steps].concat(EX2);

  /* ── 남서쪽 코어 충돌: __g.buildingAt 감싸기(움직임, 소품 정리가 이걸 씀). 포털은 비어 있어 지나갈 수 있다 ── */
  if(API.core&&!G.buildingAt._clib){const orig=G.buildingAt;const core=API.core;let cx0=1e9,cz0=1e9,cx1=-1e9,cz1=-1e9;for(const q of core){cx0=Math.min(cx0,q[0]);cx1=Math.max(cx1,q[0]);cz0=Math.min(cz0,q[1]);cz1=Math.max(cz1,q[1]);}
    // 소품 정리(pad>0)는 본관 통로 띠, 도라지 데크, 은행나무 화단에 아무것도 놓지 않게 막는다. 움직임(pad 0)은 그대로 지나간다
    const gk=API.ginkgo;const f=(x,z,pad)=>{const r=orig(x,z,pad);if(r)return r;pad=pad||0;
      if(pad>0&&(TN.inBand(x,z,pad)||(DJ.inDeck&&DJ.inDeck(x,z))||(gk&&Math.hypot(x-gk[0],z-gk[1])<2.4+pad)))return B62;
      if(x<cx0-pad||x>cx1+pad||z<cz0-pad||z>cz1+pad)return null;if(pip(x,z,core)||(pad>0&&edgeDist(x,z,core)<pad))return B621;return null;};
    f._clib=1;G.buildingAt=f;}

  /* ── 도라지 발견, 앉기(E): 도라지 벤치, 중도 계단. 체력은 Balance.gate 를 거친다. 기존 몸짓 앉기 자세(Emote.pose sit) 재사용 ── */
  const SK="gwanak-clib-v1";let SV={v:1,found:0,dsit:0,ssit:0};try{const o=JSON.parse(localStorage.getItem(SK)||"null");if(o&&o.v===1)SV=Object.assign(SV,o);}catch(_){}
  const saveSV=()=>{try{localStorage.setItem(SK,JSON.stringify(SV));}catch(_){}};API.S=()=>SV;
  const say=(t)=>{try{if(window.Notify&&typeof Notify.push==="function"){Notify.push({text:t,src:"clib"});return;}}catch(_){}try{G.toast(t);}catch(_){}};
  function titles(){try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;if(X._clib)return true;X._clib=1;
    X._more.TITLES.push(["clib_doraji","도라지 캐는 사람",()=>!!SV.found,"도서관 라운지 '도라지'를 찾음"],["clib_steps","중도 계단 멍 장인",()=>SV.ssit>=5,"중도 계단에 다섯 번 앉아 멍때리기"]);return true;}catch(_){return false;}}
  {let k=0;const tt=()=>{if(!titles()&&k++<40)setTimeout(tt,1000);};tt();}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("clib",{collect:()=>JSON.parse(JSON.stringify(SV)),apply:o=>{if(o&&o.v===1){SV=Object.assign(SV,o);saveSV();}}});}catch(_){}
  function discover(){const P=G.P;if(!P||SV.found||!DJ.inDeck||P.inside)return;if(!DJ.inDeck(P.x,P.z))return;SV.found=1;saveSV();
    say("📚 새 장소: 도라지. '도서관 라운지'를 줄여 부르던 학생들 말이 그대로 이름이 됐다. 벤치에서 E로 쉬어 가요");
    try{const X=window.RPGX;X&&X._more&&X._more.checkTitles&&X._more.checkTitles();}catch(_){}}
  const onBig=(x,z)=>{const h=walkHit(x,z);if(h&&h.w.big)return h.w.big;const LS=window.LibStair;if(LS&&LS.ready&&LS.big&&LS.inStair(x,z))return LS.big;return null;};
  const examTime=()=>{const d=new Date(),m=d.getMonth()+1,dd=d.getDate();return (m===4&&dd>=14)||(m===6&&dd>=8&&dd<=22)||(m===10&&dd>=14&&dd<=31)||(m===12&&dd>=5&&dd<=20);};
  const STEP_LINES=["계단 아래로 아크로가 내려다보인다. 아무 생각도 안 하기로 했다.","관악산 능선에 구름이 걸렸다. 다음 수업까지 10분.","비둘기 한 마리가 옆 단에 앉았다. 서로 모른 척.","누가 기타를 친다. 아는 노래인데 제목이 기억 안 난다.","해가 계단 돌을 데워 놨다. 엉덩이가 따뜻하다."];
  const EXAM_LINES=["시험기간이다. 계단에 앉은 사람마다 손에 커피가 들려 있다.","중도 자리를 못 잡은 사람들이 계단에 모였다. 동지애가 느껴진다.","오픈북이었으면 좋겠다는 생각을 열한 번째 했다."];
  function sitPose(){try{window.Emote&&Emote.pose&&Emote.pose("sit",{hold:true});}catch(_){}}
  function rest(target,amt){const P=G.P;let g=amt;try{if(window.Balance&&Balance.gate)g=Balance.gate("rest",target,amt,"st");}catch(_){}g=Math.max(0,Math.round(g||0));P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+g);return g;}
  function sitDoraji(){const P=G.P;let best=null,bd=1e9;for(const q of DJ.seats||[]){const d=Math.hypot(q[0]-P.x,q[1]-P.z);if(d<bd){bd=d;best=q;}}
    if(best&&bd<4){P.x=best[0];P.z=best[1];}P.yaw=Math.atan2(DJ.n[0],DJ.n[1]);P.mt=null;if(P.route)P.route=[];sitPose();try{G.skipMinutes(10);}catch(_){}
    const g=rest("doraji",12);SV.dsit++;saveSV();G.toast(`도라지 벤치에 앉았다. 유리 난간 너머로 나뭇잎이 흔들린다.${g?` 체력 +${g}`:" (오늘은 충분히 쉬었다)"}`);try{G.markSide();}catch(_){}}
  function sitSteps(o){const P=G.P;P.yaw=Math.atan2(-o.ux,-o.uz);P.mt=null;if(P.route)P.route=[];sitPose();try{G.skipMinutes(10);}catch(_){}
    const ex=examTime();const L=ex&&Math.random()<0.6?EXAM_LINES:STEP_LINES;const g=rest("libsteps",8);SV.ssit++;saveSV();
    G.toast(`🪜 중도 계단에 앉아 멍때리기. ${L[Math.floor(Math.random()*L.length)]}${g?` 체력 +${g}`:""}`);try{G.markSide();}catch(_){}
    try{const X=window.RPGX;X&&X._more&&X._more.checkTitles&&X._more.checkTitles();}catch(_){}}
  (function wireE(k){const WX=window.RPGX;if(!WX){if(k<60)setTimeout(()=>wireE(k+1),400);return;}if(WX._clibE)return;WX._clibE=1;
    const sitting=()=>{try{return window.Emote&&Emote.sitting&&Emote.sitting();}catch(_){return false;}};
    const where=()=>{const P=G.P;if(!P||P.inside||P.riding||sitting())return null;if(DJ.inDeck&&DJ.inDeck(P.x,P.z))return "dj";let fb=null;try{fb=G.facing;}catch(_){}if(fb)return null;const o=onBig(P.x,P.z);return o?o:null;};
    const bi=WX.interact,bh=WX.hint;
    WX.interact=(...a)=>{const w=where();if(w==="dj"){sitDoraji();return true;}if(w){sitSteps(w);return true;}return bi?bi(...a):undefined;};
    WX.hint=(h,...a)=>{const w=where();if(w==="dj")return "<kbd>E</kbd> 도라지 벤치에 앉아 쉬기";if(w)return "<kbd>E</kbd> 중도 계단에 앉아 멍때리기";return bh?bh(h,...a):undefined;};})(0);

  /* ── 매 0.3초: 밤 불빛, 거리 숨김, 품질 단계 ── */
  const FAR=MOBILE?450:700;// 일반 시야 거리 안에서는 숨기지 않는다(사용자 결정 2026-11-29)
  const C0=[(B62.c[0]+B621.c[0])/2,(B62.c[1]+B621.c[1])/2];
  const tick=()=>{try{const cp=G.camera.position;const d=Math.hypot(cp.x-C0[0],cp.z-C0[1]);const near=d<FAR;for(const o of extras)o.visible=near;
      for(const update of facadeLods)update();
      let e=0;const bm=G.MATS&&G.MATS.brick&&G.MATS.brick[1];if(bm)e=bm.emissiveIntensity;else if(G.hourOf){const h=G.hourOf();e=(h>=19||h<6)?0.8:0;}
      U.uNight.value=clamp(e/0.75,0,1)*(window.NightLights?NightLights.level("library",0.62):1);
      const low=MOBILE||(window.Render&&Render.tier==="low");if(low!==LOW){LOW=low;MAT.defines=low?{CL_LOW:""}:{};MAT.needsUpdate=true;}
      if(!scene.environment&&!MAT.envMap&&window.BUILDINGS&&BUILDINGS._env){MAT.envMap=BUILDINGS._env;MAT.needsUpdate=true;}
      djMat.emissiveIntensity=0.06+0.42*U.uNight.value;
      // 걷는 높이: Roads.surfaceH(현재 보행 기준)와 Roads.lift(호환)를 모두 감싼다
      if(window.Roads&&Roads.surfaceH&&!Roads.surfaceH._clib){const origS=Roads.surfaceH;const sf=(x,z)=>{const h=walkHit(x,z);return h?h.y:origS(x,z);};sf._clib=1;Roads.surfaceH=sf;API.surfaceHooked=true;}
      if(window.Roads&&Roads.lift&&!Roads.lift._clib){const orig=Roads.lift;const lf=(x,z)=>{const h=walkHit(x,z);return h?h.y-hAt(x,z):orig(x,z);};lf._clib=1;Roads.lift=lf;API.liftHooked=true;}
      discover();
      API.stats.draws=2+(near?3+EX2.length:0);API.stats.near=near;}catch(err){console.warn("[CLIB] tick",err);}};
  setInterval(tick,300);tick();
  API.stats.ms=Math.round(performance.now()-t0);API.stats.cols=COLS.length;API.stats.roofItems=ROOFI.length;API.stats.yB=+yB.toFixed(1);API.stats.yT=+yT.toFixed(1);API.stats.low=LOW;
  API.ready=true;console.log("[CLIB]",JSON.stringify(API.stats));
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.scene&&G.camera&&G.hAt&&G.buildingAt){const f=()=>{try{run(G);}catch(e){console.warn("[CLIB]",e);API.error=String(e);API.ready=true;}};if(window.BuildQueue)BuildQueue.add("CLIB",f,{dong:"62"});else f(); /* 첫 화면 뒤 가까운 것부터(perf.js BuildQueue) */}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
