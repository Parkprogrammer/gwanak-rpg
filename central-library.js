/* central-library.js: 중앙도서관 본관(62동)과 관정관(62-1동) 절차 모델 (중앙도서관 에셋 스레드, 2026-11-29)
   buildings.js 는 이 두 동을 건너뛰고(?clib=0 이면 예전처럼 buildings.js 가 짓는다), 이 파일이 b.mesh 의 지오메트리와 재질을 바꿔 다시 짓는다.
   이름표, 건물 카드, 들어가기(도서관 공부), 클릭, 부수기는 b 객체와 b.mesh 를 그대로 쓰므로 그대로 동작한다.
   모양 근거(자세한 출처는 project/memory/gwanak-buildings.md):
   - 관정관: 포스코 뉴스룸 '스틸로 만들어낸 반짝이는 도서관, 서울대학교 관정도서관'(길이 165m, 전면 폭 30m, 지상 8층, 층고 4.5m,
     6~8층 112.5m 메가 트러스, 본관 우측면과 상부를 ㄱ자로 덮음, 스틸 커튼월과 아노다이징 패널이 교차 반복, 16도 기울인 사다리꼴 모듈,
     본관과 학생회관 사이 중앙계단 보존, 공사 2013-06 ~ 2014-12), Stylepark 'Pattern at the study garden'(테제건축 유태용, 2015 완공, 8층),
     OSM 외곽선(127×13m 띠)과 그 띠를 가로지르는 OSM 터널 계단(highway=steps, tunnel). 상자는 띠를 남서쪽으로 24m 늘이고(전체 약 151m)
     본관 쪽으로 폭 30m. 계단이 지나는 곳에 큰 관통 개구부(포털), 그 양옆은 짙은 유리층. 외벽 무늬는 사용자 사진(참고만)에서 본
     금색, 샴페인 브론즈 세로 패널 사이 파란 유리 조각(위로 갈수록, 대각선 띠로 많아짐)을 셰이더로 그린다(텍스처 0장).
   - 본관: 1975 준공(이승우 설계, 포스코 뉴스룸), 노출 콘크리트, 층마다 두꺼운 차양 띠(일부 실제 압출), 깊이 들인 창(셰이더 시차로 깊이 착시),
     짙은 청록 창틀, 북서쪽 긴 면과 짧은 꺾인 면은 세로 루버, 1층 필로티 열주 회랑. 높이는 사용자 사진과 공용 사진 판독으로 앞쪽 지면 기준 6개 층.
   그리기 호출: 관정관 1 + 본관 1(둘 다 b.mesh 재사용, 재질 1개 공유) + 기둥, 포털 보 1 + 옥상 설비 1 + 계단 1 = 5. 가까이 있을 때만 기둥, 설비, 계단.
   저사양(Render.tier low, 휴대폰): 창 깊이 시차, 패널 기울기 빛 끄기, 옥상 실외기 줄임, 가까이 거리 줄임.
   앞 계단 광장(아크로폴리스 쪽 넓은 계단, 화단, 나무)은 landmarks.js, real-details.js 몫. 여기서는 포털 아래 터널 계단과 본관 출입 디딤 계단만.
   API: window.CentralLib = { ready, off, stats, frame } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.CentralLib={ready:false,off:QS.get("clib")==="0",stats:{}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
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
function Acc(){return {p:[],n:[],f:[],k:[]};}
function tri(A,P,N,F,k){for(let i=0;i<3;i++){A.p.push(P[i][0],P[i][1],P[i][2]);A.n.push(N[0],N[1],N[2]);A.f.push(F[i][0],F[i][1]);A.k.push(k);}}
function face4(A,P,N,F,k){const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
  const c=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  if(c[0]*N[0]+c[1]*N[1]+c[2]*N[2]>=0){tri(A,[P[0],P[1],P[2]],N,[F[0],F[1],F[2]],k);tri(A,[P[0],P[2],P[3]],N,[F[0],F[2],F[3]],k);}
  else{tri(A,[P[0],P[2],P[1]],N,[F[0],F[2],F[1]],k);tri(A,[P[0],P[3],P[2]],N,[F[0],F[3],F[2]],k);}}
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
function toGeo(A,base){const n=A.p.length/3;const pos=new Float32Array(A.p);for(let i=1;i<pos.length;i+=3)pos[i]-=base;
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(new Float32Array(A.n),3));
  g.setAttribute("fuv",new T.BufferAttribute(new Float32Array(A.f),2));g.setAttribute("ck",new T.BufferAttribute(new Float32Array(A.k),1));
  // 다른 모듈(투어 계절, 부수기)이 uv 를 기대해도 깨지지 않게 fuv 를 uv 로도
  g.setAttribute("uv",new T.BufferAttribute(new Float32Array(A.f),2));g.computeBoundingBox();g.computeBoundingSphere();API.stats.tris=(API.stats.tris||0)+n/3;return g;}

/* ───────── 공유 재질: MeshStandard + 셰이더 무늬 (텍스처 0장) ─────────
   ck: 0 관정관 외벽(패널+파란 유리 픽셀), 1 짙은 유리층, 2 포털, 상자 밑면, 3 옥상, 4 두겁(샴페인 금속), 5 어두운 석재, 6 옥상 정원
       10 본관 창 띠(깊은 창 + 차양 띠), 11 세로 루버, 12 노출 콘크리트, 13 옥상, 14 필로티 안 유리벽, 15 회랑 천장 */
const U={uNight:{value:0},uBoxH:{value:27},uTop:{value:90},uFloor:{value:3.8}};
const GLSL_COMMON=`
uniform float uNight;uniform float uBoxH;uniform float uTop;uniform float uFloor;
varying vec2 vF;varying float vK;varying vec3 vWP;varying vec3 vWN;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const FRAG_MAIN=`
float clR=-1.0,clM=-1.0,clTilt=0.0;vec3 clE=vec3(0.0);
{
  vec2 F=vF;float k=vK+0.5;vec3 c=vec3(0.7);
  vec3 Vw=normalize(cameraPosition-vWP);vec3 Nw=normalize(vWN);vec3 Tw=normalize(vec3(Nw.z,0.0,-Nw.x)+1e-5);
  float vnn=max(dot(Vw,Nw),0.18),vt=dot(Vw,Tw),vy=Vw.y;
  float grain=0.9+0.1*vn2(F*vec2(1.7,1.3))+0.04*(h21(floor(F*24.0))-0.5);
  if(k<1.0){
    // 관정관: 1.25m 세로 패널, 2.25m(반 층) 줄. 유리는 두 줄 높이로 칸마다 한 줄씩 엇갈림
    float cw=1.25,rh=2.25;float col=floor(F.x/cw),fx=fract(F.x/cw);
    float rr=F.y/rh+mod(col,2.0);float pr=floor(rr*0.5),fy=fract(rr*0.5);
    float hf=clamp(F.y/uBoxH,0.0,1.0);
    float band=0.5+0.5*sin(col*0.37-pr*1.15);
    float pg=-0.06+0.42*hf+0.32*band*(0.35+hf)+0.06*sin(col*0.05);
    float r=h21(vec2(col,pr)+7.0);
    bool isG=r<pg&&F.y>0.5&&F.y<uBoxH-1.4;
    float ry=fract(F.y/rh);
    if(isG&&fx>0.08&&fx<0.92&&fy>0.03&&fy<0.97){
      c=mix(vec3(0.26,0.46,0.78),vec3(0.50,0.70,0.93),h21(vec2(pr,col)+3.1));
      c*=mix(0.85,1.1,fy);clR=0.06;clM=0.45;
      if(h21(vec2(col*1.7,pr+9.0))<0.6)clE=vec3(1.0,0.84,0.58)*uNight*0.9;
    }else{
      float v=h21(vec2(col,floor(F.y/rh)));
      c=mix(vec3(0.86,0.76,0.56),vec3(0.78,0.68,0.50),v)*grain;
      c*=mix(0.82,1.08,fx);
      if(fx<0.035)c*=0.5;if(ry<0.025)c*=0.72;
      clR=0.4+0.1*v;clM=0.3;clTilt=0.276;
    }
  }else if(k<2.0){
    // 짙은 유리층: 1.5m 멀리언, 4.5m 트랜섬
    float mx=fract(F.x/1.5),my=fract(F.y/4.5);
    c=vec3(0.07,0.10,0.12);clR=0.06;clM=0.7;
    if(mx<0.04||my<0.025){c=vec3(0.20,0.21,0.22);clR=0.4;clM=0.5;}
    else if(h21(floor(vec2(F.x/1.5,F.y/4.5)))<0.75)clE=vec3(1.0,0.86,0.62)*uNight*0.85;
  }else if(k<3.0){
    // 포털 천장, 상자 밑면: 어두운 금속 천장 + 줄 조명
    float lx=fract(F.x/3.0);c=vec3(0.26,0.25,0.24)*grain;clR=0.6;clM=0.3;
    if(lx<0.05){c=vec3(0.85,0.83,0.78);clE=vec3(1.0,0.92,0.75)*(0.15+0.9*uNight);}
  }else if(k<4.0){
    c=vec3(0.52,0.52,0.50)*grain;if(fract(F.x/6.0)<0.01||fract(F.y/6.0)<0.01)c*=0.8;clR=0.9;clM=0.0;
  }else if(k<5.0){
    c=vec3(0.74,0.65,0.48)*grain;clR=0.35;clM=0.6;
  }else if(k<6.0){
    c=vec3(0.27,0.27,0.29)*grain;if(fract(F.y/0.9)<0.03||fract(F.x/1.8)<0.015)c*=0.7;clR=0.55;clM=0.1;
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
      float ps=bx,py=fy;
#else
      float D=0.6;float ps=bx-D*vt/vnn/bw,py=fy+D*vy/vnn/uFloor;
#endif
      if(ps>wx0+0.025&&ps<wx1-0.025&&py>wy0+0.02&&py<wy1-0.02){
        bool fr=ps<wx0+0.045||ps>wx1-0.045||abs(ps-0.5)<0.012||py<wy0+0.035||py>wy1-0.035||abs(py-0.62)<0.008;
        if(fr){c=vec3(0.07,0.27,0.27);clR=0.45;clM=0.3;}
        else{c=mix(vec3(0.10,0.18,0.20),vec3(0.20,0.30,0.32),h21(vec2(bi,fi)+2.0));clR=0.07;clM=0.75;
          if(h21(vec2(bi*1.3,fi+5.0))<0.55)clE=vec3(1.0,0.88,0.66)*uNight*0.75;}
        c*=1.0-0.45*smoothstep(wy0+0.16,wy0+0.02,py);// 위 차양 띠 그림자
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
      else{c=vec3(0.10,0.17,0.18);clR=0.1;clM=0.6;if(h21(vec2(floor(F.x/L),floor(f)))<0.45)clE=vec3(1.0,0.86,0.62)*uNight*0.5;}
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
  }else{
    // 회랑 천장: 밝은 콘크리트 + 3m 격자 보 + 밤 조명
    c=vec3(0.80,0.78,0.72)*grain;clR=0.9;clM=0.0;vec2 g=fract(F/3.0);if(g.x<0.06||g.y<0.06)c*=0.78;
    if(length(g-0.5)<0.07)clE=vec3(1.0,0.9,0.7)*(0.05+0.9*uNight);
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
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n#ifndef CL_LOW\nif(clTilt>0.0){vec3 nw=normalize(normalize(vWN)*0.961+normalize(vec3(vWN.z,0.0,-vWN.x)+1e-5)*clTilt);normal=normalize((viewMatrix*vec4(nw,0.0)).xyz);}\n#endif")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=clE;");};
  m.customProgramCacheKey=()=>"clib1"+(LOW?"L":"");return m;}

/* ───────── 작은 캔버스 텍스처(기둥, 설비, 계단) ───────── */
function cv(N){const c=document.createElement("canvas");c.width=c.height=N;return [c,c.getContext("2d")];}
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

function run(G){
  const t0=performance.now();const hAt=G.hAt,scene=G.scene;
  const B62=G.B.find(b=>b.dong==="62"),B621=G.B.find(b=>b.dong==="62-1");if(!B62||!B621){API.error="no 62/62-1";API.ready=true;return;}
  LOW=MOBILE||(window.Render&&Render.tier==="low");const MAT=makeMat();if(LOW)MAT.defines={CL_LOW:""};
  const COLS=[],ROOFI=[];// [x,y0,z,sx,sy,sz,ry,(color)]
  const STEP={p:[],n:[],u:[],c:[]};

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
  const U0=-24,U1=bl;// 남서쪽으로 24m 연장(전체 약 151m)
  const PU0=Math.max(-0.5,tuC-8),PU1=tuC+9.5;// 포털(터널 계단이 지나는 곳)
  const gMinStrip=Math.min(...pS.map(q=>hAt(q[0],q[1])));
  let gPortal=-1e9;for(let u=PU0;u<=PU1;u+=2)for(let v=V0;v<=V1;v+=2){const q=PU(u,v);gPortal=Math.max(gPortal,hAt(q[0],q[1]));}
  const yB=gPortal+4.6,yT=gMinStrip+8*4.5+1.2,yR=yT-0.9;
  U.uBoxH.value=yT-yB;
  {const A=Acc();const g=(x,z)=>hAt(x,z)-0.8;
    const box=[PU(U0,V0),PU(U1,V0),PU(U1,V1),PU(U0,V1)];const s=Math.sign(area(box))||1;
    const nOf=(a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);return [s*dz/L,-s*dx/L];};
    const fyB=y=>y-yB;
    for(let i=0;i<4;i++){const a=box[i],c=box[(i+1)%4];const n=nOf(a,c);wall(A,a,c,yB,yB,yT,yT,n,0,fyB,i*37.5);}
    // 상자 밑면(포털 천장 포함), 옥상, 안쪽 파라펫, 두겁
    cap(A,box,null,yB,false,2);
    const ib=offsetRaw(box,0.35);cap(A,ib,null,yR,true,3);cap(A,box,[ib],yT,true,4);
    for(let i=0;i<4;i++){const a=ib[i],c=ib[(i+1)%4];const n=nOf(a,c);wall(A,a,c,yR,yR,yT,yT,[-n[0],-n[1]],4,y=>y);}
    // 짙은 유리층(띠 안, 포털 북동쪽) + 남서쪽 코어 유리층: 땅에서 상자 밑까지
    const blk=(u0,u1,v0,v1,k)=>{const r=[PU(u0,v0),PU(u1,v0),PU(u1,v1),PU(u0,v1)];const sr=Math.sign(area(r))||1;
      for(let i=0;i<4;i++){const a=r[i],c=r[(i+1)%4];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);wallG(A,a,c,g,()=>yB,[sr*dz/L,-sr*dx/L],k,fyB,5,i*11);}return r;};
    const baseR=blk(PU1,U1-1.2,Math.max(V1-vMax+1.2,1.2),V1-1.2,1);
    const coreR=blk(U0+0.8,PU0-0.6,V0+1.5,V1-1.5,1);
    // 코어 모서리 어두운 석재 기둥 띠(아래 6m)
    for(const [u,v] of [[U0+0.8,V0+1.5],[PU0-0.6,V0+1.5],[PU0-0.6,V1-1.5],[U0+0.8,V1-1.5]]){const q=PU(u,v);const gq=hAt(q[0],q[1]);COLS.push([q[0],gq-0.3,q[1],1.6,yB-gq+0.3,1.6,Math.atan2(ax[0],ax[1]),0x56565a]);}
    // 포털: 북동쪽 유리층 앞에 메가 기둥 두 개, 천장에 가로 보
    for(const v of [V1-1.2,Math.max(V1-vMax+1.2,1.2)]){const q=PU(PU1-0.9,v);const gq=hAt(q[0],q[1]);COLS.push([q[0],gq-0.3,q[1],1.8,yB-gq+0.3,1.8,Math.atan2(ax[0],ax[1]),0x5c5c60]);}
    for(let v=V0+3;v<V1-1;v+=6){const q=PU((PU0+PU1)/2,v);COLS.push([q[0],yB-1.1,q[1],PU1-PU0,1.1,0.6,Math.atan2(ax[0],ax[1])+Math.PI/2,0x3e3e40]);}
    API.frame={O,ax,nn,flip,bl,U0,U1,V0,V1,PU0,PU1,yB,yT,tuC};
    // 옥상 설비: 남서쪽 큰 설비 박스(사진), 북동쪽 작은 박스, 실외기 줄
    const rb=(u0,u1,v0,v1,h,col)=>{const q=PU((u0+u1)/2,(v0+v1)/2);ROOFI.push([q[0],yR,q[1],u1-u0,h,v1-v0,Math.atan2(ax[0],ax[1])+(flip?Math.PI:0),col]);};
    rb(-14,8,V0+6,V0+18,4.2,0xc9c8c2);rb(120,126,V0+8,V0+16,3.0,0xbdbcb6);rb(38,44,V0+10,V0+14,2.6,0xb5b5b0);
    {const gr=[PU(48,V0+3),PU(118,V0+3),PU(118,V1-3),PU(48,V1-3)];cap(A,gr,null,yR+0.06,true,6);}// 옥상 정원(투어 '관정관 옥상정원')
    const nAc=LOW?6:14;for(let i=0;i<nAc;i++){const u=28+(i%7)*1.4,v=V0+21+Math.floor(i/7)*2.2;rb(u,u+1.05,v,v+0.8,0.95,0xd4d6d4);}
    const geo=toGeo(A,B621.mesh.position.y);const old=B621.mesh.geometry;B621.mesh.geometry=geo;B621.mesh.material=MAT;old.dispose();
    // 높이, 이름표
    B621.fl=8;B621.ground=gMinStrip;B621.h=B621.H=yT-gMinStrip;B621.top=yT;if(B621.labelS)B621.labelS.position.y=yT+5;
    // 충돌: 포털 부분을 비우고(지나갈 수 있게) 띠의 북동쪽만 b.p, 남서쪽 코어는 buildingAt 감싸기로
    const keep=pS.filter(q=>uOf(q[0],q[1])>PU1+1);const np=[PU(PU1,0),PU(PU1,vMax)];
    const nP=keep.length>=2?clean(np.concat(keep)):null;
    if(nP&&nP.length>=3){const ctr=[0,0];for(const q of nP){ctr[0]+=q[0]/nP.length;ctr[1]+=q[1]/nP.length;}
      const ord=nP.slice().sort((a,b)=>Math.atan2(a[1]-ctr[1],a[0]-ctr[0])-Math.atan2(b[1]-ctr[1],b[0]-ctr[0]));
      B621._clibP=B621.p;B621.p=ord;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of ord){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}B621.bb=[x0,z0,x1,z1];}
    API.core=coreR;API.base=baseR;}

  /* ── 본관 ── */
  {const p=clean(B62.p);const s=Math.sign(area(p))||1;const gs=p.map(q=>hAt(q[0],q[1])).sort((a,b)=>a-b);
    const g25=gs[Math.floor(gs.length*0.25)];const FLR=3.8;
    const T0=Math.max(g25+6*FLR+1.2,gs[gs.length-1]+7);const wallTop=T0-1.1,yRf=T0-1.0;U.uTop.value=wallTop;U.uFloor.value=FLR;
    const A=Acc();const g=(x,z)=>hAt(x,z)-0.8;const pil=(x,z)=>Math.min(hAt(x,z)+4.2,wallTop-3);
    const nOf=(a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);return [s*dz/L,-s*dx/L];};
    let inner=null;for(const d of [3.2,2.6,2.0])if(!inner)inner=inset(p,d);
    const fyA=y=>y;const NW=[-nn[0],-nn[1]];// 본관에서 관정관 반대쪽(북서) 방향
    for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;const n=nOf(a,c);
      const louv=L<10.5||(n[0]*NW[0]+n[1]*NW[1])>0.72;const k=louv?11:10;
      wallG(A,a,c,inner?pil:g,()=>T0,n,k,fyA,6,i*7.3);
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
        wallG(A,a,c,g,pil,nOf(a,c),14,(y)=>y-hAt(a[0],a[1]),5,i*3.1);}
      cap(A,p,[inner],(x,z)=>pil(x,z),false,15);
      for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<4)continue;const n=nOf(a,c);
        const m=Math.max(1,Math.round(L/6.5));for(let j=0;j<=m;j++){if((j===0||j===m)&&L<8)continue;const t=j/m;const x=a[0]+dx*t-n[0]*0.6,z=a[1]+dz*t-n[1]*0.6;const gq=hAt(x,z);
          COLS.push([x,gq-0.3,z,0.95,pil(x,z)-gq+0.3,0.95,Math.atan2(dx,dz),0xd8d3c8]);}}}
    // 옥상 설비, 안테나(앞쪽 날개)
    sd=62;const RY=yRf;let tries=0,put=0;const placed=[];const inBox=(x,z)=>{const F=API.frame;if(!F)return false;const [u,v]=UV(x,z);const uu=F.flip?F.bl-u:u;return uu>F.U0-2&&uu<F.U1+2&&v>F.V0-2&&v<F.V1+2;};
    let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
    const ry0=Math.atan2(ax[0],ax[1]);
    while(put<(LOW?4:8)&&tries++<200){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!pip(x,z,p)||edgeDist(x,z,p)<5||inBox(x,z))continue;if(placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<9))continue;placed.push([x,z]);
      const big=put<3;ROOFI.push([x,RY,z,big?6+rnd()*4:3,big?3.2:1.8,big?4+rnd()*3:2.4,ry0,big?0xc8c6bf:0xb9bbb8]);put++;}
    {let fa=p[0],fd=1e9;for(const q of p){const [u,v]=UV(q[0],q[1]);const d=uOf(q[0],q[1])+(-v)*0.2;if(d<fd){fd=d;fa=q;}}// 포털에서 먼, 앞 날개 꼭짓점 쪽
      const cx=fa[0]+(B62.c[0]-fa[0])*0.12,cz=fa[1]+(B62.c[1]-fa[1])*0.12;if(pip(cx,cz,p)){ROOFI.push([cx,RY,cz,0.22,9,0.22,0,0x9ea4a8]);ROOFI.push([cx+2.2,RY,cz+1.5,0.16,6,0.16,0,0x9ea4a8]);ROOFI.push([cx+1.1,RY,cz+0.7,1.6,1.4,1.2,ry0,0xc0c0bb]);}}
    const geo=toGeo(A,B62.mesh.position.y);const old=B62.mesh.geometry;B62.mesh.geometry=geo;B62.mesh.material=MAT;old.dispose();
    B62.ground=gs[0];B62.h=B62.H=T0-gs[0];B62.top=T0;if(B62.labelS)B62.labelS.position.y=T0+5;
    // 출입 디딤 계단: 문(길 노드)에서 가장 가까운 8m 이상 변 앞에 3단
    const dn=B62.door!=null&&G.NODES&&G.NODES[B62.door];if(dn){let best=null;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<8)continue;const d=segD(dn[0],dn[1],a,c);if(!best||d<best.d)best={d,a,c,L};}
      if(best&&best.d<40){const {a,c,L}=best;const n=nOf(a,c);const dx=c[0]-a[0],dz=c[1]-a[1];const t=clamp(((dn[0]-a[0])*dx+(dn[1]-a[1])*dz)/(L*L),5.5/L,1-5.5/L);
        const ex=a[0]+dx*t,ez=a[1]+dz*t;const ge=hAt(ex,ez);const ry=Math.atan2(dx,dz);
        for(let j=0;j<3;j++){const off=0.3+j*0.42;const x=ex+n[0]*off,z=ez+n[1]*off;const gq=hAt(x,z);boxInto(STEP,x,z,ry,9-j*0.01,0.44,Math.min(gq,ge)-0.6,Math.max(gq+0.05,ge+0.48-j*0.16));}}}
    API.main={T0,g25,inner:!!inner};}

  /* ── 포털 터널 계단: OSM 계단 선을 따라 폭 6m, 디딤 0.4m, 단 높이 0.16m 로 지형을 계단화(같은 높이는 참으로 합침) ── */
  {const W=6,TD=0.4,RS=0.16;let n=0;
    for(let i=0;i+1<tun.length;i++){const a=tun[i],c=tun[i+1];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.5)continue;const ry=Math.atan2(dx,dz);
      const m=Math.max(1,Math.round(L/TD));let run=null;
      const flush=()=>{if(!run)return;const tm=(run.t0+run.t1)/2;const x=a[0]+dx*tm,z=a[1]+dz*tm;const len=(run.t1-run.t0)*L;
        boxInto(STEP,x,z,ry,W,len+0.02,run.gmin-0.6,run.top);n++;run=null;};
      for(let j=0;j<m;j++){const t0=j/m,t1=(j+1)/m,tm=(t0+t1)/2;const x=a[0]+dx*tm,z=a[1]+dz*tm;
        let gmax=-1e9,gmin=1e9;for(const sx of [-W/2,0,W/2]){const ux=dz/L*sx,uz=-dx/L*sx;const h=hAt(x+ux,z+uz);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
        const top=Math.ceil((gmax+0.03)/RS)*RS;
        if(run&&Math.abs(run.top-top)<1e-3){run.t1=t1;run.gmin=Math.min(run.gmin,gmin);}else{flush();run={t0,t1,top,gmin};}}
      flush();}
    API.stats.treads=n;}

  /* ── InstancedMesh: 기둥, 보(1) + 옥상 설비, 안테나(1) ── */
  const unit=new T.BoxGeometry(1,1,1);unit.translate(0,0.5,0);
  const mkIM=(list,mat,shadow)=>{const im=new T.InstancedMesh(unit,mat,Math.max(1,list.length));const o=new T.Object3D();const col=new T.Color();
    list.forEach((r,i)=>{o.position.set(r[0],r[1],r[2]);o.rotation.set(0,r[6]||0,0);o.scale.set(r[3],r[4],r[5]);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.set(r[7]||0xffffff));});
    im.count=list.length;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=shadow;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);return im;};
  const colMat=new T.MeshLambertMaterial({color:0xffffff,map:concTex("#e4e0d8")});colMat.map.repeat.set(1,1);
  const roofMat=new T.MeshLambertMaterial({color:0xffffff,map:concTex("#e8e8e4")});
  const IMC=mkIM(COLS,colMat,true),IMR=mkIM(ROOFI,roofMat,!LOW);
  // 계단 메시
  const sg=new T.BufferGeometry();sg.setAttribute("position",new T.BufferAttribute(new Float32Array(STEP.p),3));sg.setAttribute("normal",new T.BufferAttribute(new Float32Array(STEP.n),3));
  sg.setAttribute("uv",new T.BufferAttribute(new Float32Array(STEP.u),2));sg.setAttribute("color",new T.BufferAttribute(new Float32Array(STEP.c),3));sg.computeBoundingSphere();
  const gt=graniteTex();gt.repeat.set(1/1.2,1/1.2);const stepMat=new T.MeshLambertMaterial({color:0xffffff,map:gt,vertexColors:true});
  const steps=new T.Mesh(sg,stepMat);steps.receiveShadow=true;scene.add(steps);
  const extras=[IMC,IMR,steps];

  /* ── 남서쪽 코어 충돌: __g.buildingAt 감싸기(움직임, 소품 정리가 이걸 씀). 포털은 비어 있어 지나갈 수 있다 ── */
  if(API.core&&!G.buildingAt._clib){const orig=G.buildingAt;const core=API.core;let cx0=1e9,cz0=1e9,cx1=-1e9,cz1=-1e9;for(const q of core){cx0=Math.min(cx0,q[0]);cx1=Math.max(cx1,q[0]);cz0=Math.min(cz0,q[1]);cz1=Math.max(cz1,q[1]);}
    const f=(x,z,pad)=>{const r=orig(x,z,pad);if(r)return r;pad=pad||0;if(x<cx0-pad||x>cx1+pad||z<cz0-pad||z>cz1+pad)return null;if(pip(x,z,core)||(pad>0&&edgeDist(x,z,core)<pad))return B621;return null;};
    f._clib=1;G.buildingAt=f;}

  /* ── 매 0.3초: 밤 불빛, 거리 숨김, 품질 단계 ── */
  const FAR=MOBILE?240:430;const C0=[(B62.c[0]+B621.c[0])/2,(B62.c[1]+B621.c[1])/2];
  const tick=()=>{try{const cp=G.camera.position;const d=Math.hypot(cp.x-C0[0],cp.z-C0[1]);const near=d<FAR;for(const o of extras)o.visible=near;
      let e=0;const bm=G.MATS&&G.MATS.brick&&G.MATS.brick[1];if(bm)e=bm.emissiveIntensity;else if(G.hourOf){const h=G.hourOf();e=(h>=19||h<6)?0.8:0;}
      U.uNight.value=clamp(e/0.75,0,1)*(window.NightLights?NightLights.level("library",0.62):1);
      const low=MOBILE||(window.Render&&Render.tier==="low");if(low!==LOW){LOW=low;MAT.defines=low?{CL_LOW:""}:{};MAT.needsUpdate=true;}
      if(!scene.environment&&!MAT.envMap&&window.BUILDINGS&&BUILDINGS._env){MAT.envMap=BUILDINGS._env;MAT.needsUpdate=true;}
      API.stats.draws=2+(near?3:0);API.stats.near=near;}catch(err){console.warn("[CLIB] tick",err);}};
  setInterval(tick,300);tick();
  API.stats.ms=Math.round(performance.now()-t0);API.stats.cols=COLS.length;API.stats.roofItems=ROOFI.length;API.stats.yB=+yB.toFixed(1);API.stats.yT=+yT.toFixed(1);API.stats.low=LOW;
  API.ready=true;console.log("[CLIB]",JSON.stringify(API.stats));
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.scene&&G.camera&&G.hAt&&G.buildingAt){try{run(G);}catch(e){console.warn("[CLIB]",e);API.error=String(e);API.ready=true;}}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
