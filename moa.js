/* 서울대학교미술관 MoA (moa.js) — 151동 전용 절차 모델, 2026-11-29
   campus.json 의 "미술관"(d 151, OSM 외곽선 약 60x24m 직사각형, 원래 5층 20.2m 돌출 상자)을 실제 모습에 가깝게 다시 짓는다.
   근거(공개 자료, 거리뷰와 3D 지도 화면은 보지 않음):
     - OMA 프로젝트 페이지: 언덕 경사에 비스듬히 잘린 직육면체, 작은 가운데 코어만 땅에 닿고 나머지는 위아래로 캔틸레버, 아래는 열린 통로.
     - 영문 위키백과 'Seoul National University Museum of Art': 2005년 완공, 2006년 개관, 연면적 4,478㎡, 높이 17.5m, U글라스 외피로 안쪽 철골 트러스가 비침,
       콘크리트 코어에 캔틸레버, 강당은 경사를 살린 계단식 객석, 정문 왼쪽.
     - Lamberts(유리 제조사) 프로젝트 페이지: LINIT 형판유리 P 26/60/7(폭 262mm 채널), 반투명 외피, 지상 3층과 지하 3층, 높이 17.5m.
     - 세계일보 2024-05-14 건축 칼럼: 북쪽으로 내려가는 경사에서 상자 아래를 한 층 높이만큼 잘라 떠 보임, 가운데 콘크리트 코어(엘리베이터, 계단, 화장실)만 땅과 이어짐,
       트러스가 코어에 한쪽만 고정된 외팔보, 코어에서 끝까지 17~19m, 불규칙한 창.
     - Arquitectura Viva, DAC: 강당과 강의실이 경사를 써서 계단식, 가운데 아트리움의 사각 나선 계단, 경사로 동선.
   만든 것: 위가 평평하고 아랫면이 지형 경사를 따라 비스듬히 잘린 상자(짙은 갈색 반투명 U글라스, 세로 채널 줄, 비치는 트러스),
     아랫면(어두운 금속 천장), 군데군데 맑은 유리 창, 가운데 콘크리트 코어(상자 폭을 가로지르는 T자 줄기), 코어 둘레 유리 로비,
     상자 밑 비스듬한 바닥 포장과 로비로 오르는 경사로(난간), 코어 끝 벽의 이름 글자. 지하 강당은 땅속이라 그리지 않는다.
     크기 추정: 아랫면은 낮은 쪽 지면 + 4.6m, 높은 쪽 지면 + 4.0m(한 층 높이), 지붕은 낮은 쪽 지면 + 17.5m 이상. 코어 7x20m, 로비 23x16m 는 추정.
   정문 광장(바닥, 정문 조형물)은 정문 광장 스레드 담당이라 건드리지 않는다. 바닥 포장은 건물 외곽선 안쪽만.
   충돌, 길찾기(b.p), 건물 카드, 내부 진입, 이름표는 그대로. b.mesh 의 지오메트리와 재질만 바꾼다(부수기, 클릭 유지).
   그리기 호출: 가까이 4(U글라스, 맑은 유리, 콘크리트, 이름 글자), 멀리(시야 거리 700m, 휴대폰 450m 밖) 2(U글라스, 콘크리트). 텍스처는 모두 캔버스.
   ?moa=0 이면 아무것도 안 한다(buildings.js 가 일반 건물로 짓는다). API: window.MoA = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONG="151";
const API=window.MoA={ready:false,off:QS.get("moa")==="0"||QS.get("bld")==="0",stats:{}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=151;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 지오메트리 도우미(sangsan.js 와 같은 방식) ───────── */
function Acc(){return {p:[],n:[],u:[],c:[]};}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function toGeo(list){const P=[],N=[],U=[],K=[];const g=new T.BufferGeometry();let off=0;
  for(const [A,mi] of list){const n=A.p.length/3;if(!n)continue;P.push(...A.p);N.push(...A.n);U.push(...A.u);K.push(...A.c);g.addGroup(off,n,mi);off+=n;}
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.computeBoundingSphere();g.computeBoundingBox();return g;}
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return [c,c.getContext("2d")];}
function canvasTex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t;}

/* ───────── 배치: campus.json 외곽선 꼭짓점(x 동쪽, z 남쪽) ─────────
   P1 낮은 쪽(북서) 왼쪽, P2 낮은 쪽 오른쪽, P0, P3 높은 쪽(남동). 긴 축 u: P1 → P0 (약 60m), 짧은 축 w: P1 → P2 (약 24m) */
const P0=[-109.3,-458.9],P1=[-139.0,-511.0],P2=[-117.9,-522.8];
const FTW=12,FTH=4.3;          // U글라스 텍스처 한 장 = 가로 12m, 세로 한 층 4.3m
const PT=3,PTH=4;              // 맑은 유리 한 칸 = 3m x 4m

/* ───────── 텍스처 ───────── */
// U글라스: 짙은 갈색 반투명, 262mm 채널 줄, 안쪽 트러스(위아래 현재, 6m 마다 세로재, V자 사재)가 흐리게 비친다
function uglassTex(W,H,emis){const [c,g]=cv(W,H);const px=W/FTW,py=H/FTH;
  if(!emis){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,"#76655a");gr.addColorStop(0.5,"#66574b");gr.addColorStop(1,"#5a4c42");g.fillStyle=gr;g.fillRect(0,0,W,H);}
  else{g.fillStyle="#6b4f30";g.fillRect(0,0,W,H);}
  // 비치는 트러스(흐림)
  g.save();g.filter=`blur(${Math.max(1,px*0.12)}px)`;g.strokeStyle=emis?"rgba(10,6,3,0.85)":"rgba(36,29,24,0.55)";g.lineCap="butt";
  g.lineWidth=py*0.32;g.beginPath();g.moveTo(0,py*0.18);g.lineTo(W,py*0.18);g.moveTo(0,H-py*0.16);g.lineTo(W,H-py*0.16);g.stroke();
  g.lineWidth=px*0.26;g.beginPath();for(let x=0;x<=FTW;x+=6){g.moveTo(x*px,0);g.lineTo(x*px,H);}g.stroke();
  g.lineWidth=px*0.2;g.beginPath();for(let x=0;x<FTW;x+=6){g.moveTo(x*px,py*0.2);g.lineTo((x+3)*px,H-py*0.18);g.lineTo((x+6)*px,py*0.2);}g.stroke();
  g.restore();
  if(!emis){// 채널 줄: 밝은 면 + 어두운 이음
    const cw=0.262*px;for(let x=0;x<W;x+=cw){g.fillStyle="rgba(255,240,220,0.06)";g.fillRect(x,0,cw*0.45,H);g.fillStyle="rgba(15,10,8,0.28)";g.fillRect(x+cw-1,0,1.2,H);}
    // 층 경계 가로 틀(유리 고정 프레임)
    g.fillStyle="#2c2622";g.fillRect(0,0,W,Math.max(2,py*0.05));g.fillStyle="rgba(255,255,255,0.08)";g.fillRect(0,Math.max(2,py*0.05),W,1);
    // 위쪽은 하늘빛이 조금 비침
    const sk=g.createLinearGradient(0,0,0,H*0.6);sk.addColorStop(0,"rgba(170,180,190,0.12)");sk.addColorStop(1,"rgba(170,180,190,0)");g.fillStyle=sk;g.fillRect(0,0,W,H*0.6);
    sd=7;for(let i=0;i<W*H/200;i++){const v=rnd()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${0.02+rnd()*0.04})`;g.fillRect(rnd()*W,rnd()*H,1,1+rnd()*3);}}
  return canvasTex(c);}
// 맑은 유리(창, 로비): 짙은 틀, 하늘 반사 기운, 3m 칸, 아래 1/4 가로살
function glassTex(W,emis){const [c,g]=cv(W,W);const s=W/4;// 4m 세로를 W 로, 가로 3m 를 W 로 늘림
  if(emis){g.fillStyle="#ffdca8";g.fillRect(0,0,W,W);g.fillStyle="#000";g.fillRect(0,0,W*0.025,W);g.fillRect(0,W*0.74,W,W*0.02);g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(W*0.55,W*0.1,W*0.3,W*0.6);return canvasTex(c);}
  const gr=g.createLinearGradient(0,0,0,W);gr.addColorStop(0,"#8ea3b2");gr.addColorStop(0.45,"#4d6170");gr.addColorStop(1,"#2b3640");g.fillStyle=gr;g.fillRect(0,0,W,W);
  g.fillStyle="rgba(255,255,255,0.12)";g.beginPath();g.moveTo(W*0.1,0);g.lineTo(W*0.45,0);g.lineTo(W*0.15,W);g.lineTo(0,W);g.closePath();g.fill();
  g.fillStyle="#24272a";g.fillRect(0,0,W*0.025,W);g.fillRect(0,W*0.74,W,W*0.02);g.fillRect(0,0,W,W*0.012);
  void s;return canvasTex(c);}
// 콘크리트(코어, 아랫면, 바닥, 지붕): 밝은 회색 + 거푸집 줄 + 얼룩. 정점색으로 어둡게 써서 금속 천장, 지붕도 같은 재질
function concreteTex(W){const [c,g]=cv(W,W);g.fillStyle="#b9b6b0";g.fillRect(0,0,W,W);sd=31;
  for(let i=0;i<W*W/40;i++){const v=150+rnd()*70|0;g.fillStyle=`rgba(${v},${v-2},${v-5},0.18)`;g.fillRect(rnd()*W,rnd()*W,1+rnd()*2,1+rnd()*2);}
  g.strokeStyle="rgba(80,78,74,0.35)";g.lineWidth=1;for(let k=0;k<=4;k++){g.beginPath();g.moveTo(0,k*W/4);g.lineTo(W,k*W/4);g.stroke();g.beginPath();g.moveTo(k*W/2,0);g.lineTo(k*W/2,W);g.stroke();}
  g.fillStyle="rgba(60,58,55,0.5)";for(let y=W/16;y<W;y+=W/8)for(let x=W/8;x<W;x+=W/4){g.beginPath();g.arc(x,y,1.3,0,7);g.fill();}// 폼타이 구멍
  return canvasTex(c);}

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[MoA] 151동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  // 국소 좌표: world(u,w) = P1 + eU*u + eW*w
  const LU=Math.hypot(P0[0]-P1[0],P0[1]-P1[1]),LW=Math.hypot(P2[0]-P1[0],P2[1]-P1[1]);
  const eU=[(P0[0]-P1[0])/LU,(P0[1]-P1[1])/LU],eW=[(P2[0]-P1[0])/LW,(P2[1]-P1[1])/LW];
  const W=(u,w)=>[P1[0]+eU[0]*u+eW[0]*w,P1[1]+eU[1]*u+eW[1]*w];
  const g=(u,w)=>{const q=W(u,w);return gh(q[0],q[1]);};
  // 아랫면 높이: 낮은 쪽(u=0) 지면 + 4.6m, 높은 쪽(u=LU) 지면 + 4.0m, 사이는 직선. 어디서든 지면보다 3.2m 이상 뜨게 올림
  let gD=-1e9,gU=-1e9;for(let w=0;w<=LW;w+=LW/6){gD=Math.max(gD,g(0,w),g(3,w));gU=Math.max(gU,g(LU,w),g(LU-3,w));}
  let YD=gD+4.6,YU=gU+4.0;const yb0=u=>YD+(YU-YD)*u/LU;
  let lift=0;for(let u=0;u<=LU;u+=3)for(let w=0;w<=LW;w+=4){lift=Math.max(lift,g(u,w)+3.2-yb0(u));}YD+=lift;YU+=lift;
  const yb=u=>YD+(YU-YD)*u/LU;
  let gMin=1e9;for(let u=0;u<=LU;u+=3)for(let w=0;w<=LW;w+=4)gMin=Math.min(gMin,g(u,w));
  const YT=Math.max(YD+11.2,YU+8.6,gMin+17.5);// 지붕(평평). 낮은 쪽은 3층, 높은 쪽은 2층 남짓 보임
  const slope=(YU-YD)/LU;

  const FA=Acc(),GA=Acc(),CA=Acc();// U글라스, 맑은 유리, 콘크리트
  const FAfar=Acc(),CAfar=Acc();
  const NW=[-eW[0],0,-eW[1]],NE=[eW[0],0,eW[1]],NU0=[-eU[0],0,-eU[1]],NU1=[eU[0],0,eU[1]];
  const P3=(u,w,y)=>{const q=W(u,w);return [q[0],y,q[1]];};
  const V=(p,n,uu,vv,k)=>[p[0],p[1],p[2],n[0],n[1],n[2],uu,vv,k];
  // 외벽: 긴 면 두 개(아래가 비스듬함), 끝 면 두 개. 위에서부터 층을 세어 텍스처 v 를 맞춘다
  const vF=y=>1+(y-YT)/FTH;// 지붕선 = 텍스처 맨 위
  const longWall=(A,w,n,flip)=>{const step=3;for(let u=0;u<LU-1e-6;u+=step){const u1=Math.min(LU,u+step);const s0=flip?LU-u:u,s1=flip?LU-u1:u1;
      const a=P3(u,w,yb(u)),c=P3(u1,w,yb(u1)),d=P3(u1,w,YT),e=P3(u,w,YT);
      quad(A,V(a,n,s0/FTW,vF(a[1]),0.82),V(c,n,s1/FTW,vF(c[1]),0.82),V(d,n,s1/FTW,1,1),V(e,n,s0/FTW,1,1));}};
  const endWall=(A,u,n,flip)=>{const y0=yb(u);const step=LW/4;for(let w=0;w<LW-1e-6;w+=step){const w1=Math.min(LW,w+step);const s0=flip?LW-w:w,s1=flip?LW-w1:w1;
      quad(A,V(P3(u,w,y0),n,s0/FTW,vF(y0),0.82),V(P3(u,w1,y0),n,s1/FTW,vF(y0),0.82),V(P3(u,w1,YT),n,s1/FTW,1,1),V(P3(u,w,YT),n,s0/FTW,1,1));}};
  for(const A of [FA,FAfar]){longWall(A,0,NW,false);longWall(A,LW,NE,true);endWall(A,0,NU0,true);endWall(A,LU,NU1,false);}
  // 아랫면(비스듬한 천장, 어두운 금속): 법선은 아래쪽
  const nl=Math.hypot(slope,1),NS=[eU[0]*slope/nl,-1/nl,eU[1]*slope/nl];
  const soffit=(A)=>{const su=6,sw=LW/4;for(let u=0;u<LU-1e-6;u+=su)for(let w=0;w<LW-1e-6;w+=sw){const u1=Math.min(LU,u+su),w1=Math.min(LW,w+sw);
      quad(A,V(P3(u,w,yb(u)),NS,u/4,w/4,0.42),V(P3(u1,w,yb(u1)),NS,u1/4,w/4,0.42),V(P3(u1,w1,yb(u1)),NS,u1/4,w1/4,0.42),V(P3(u,w1,yb(u)),NS,u/4,w1/4,0.42));}};
  // 지붕(어두운 시트) + 얇은 금속 테두리
  const roof=(A)=>{const UP=[0,1,0];quad(A,V(P3(0,0,YT),UP,0,0,0.5),V(P3(LU,0,YT),UP,LU/4,0,0.5),V(P3(LU,LW,YT),UP,LU/4,LW/4,0.5),V(P3(0,LW,YT),UP,0,LW/4,0.5));};
  for(const A of [CA,CAfar]){soffit(A);roof(A);}

  // 코어: 가운데(u 26.5~33.5), 상자 폭을 거의 가로지르는 콘크리트 줄기(w 2 ~ LW-2), 땅에서 아랫면까지
  const UC=LU*0.5,CU=7,CW0=2,CW1=LW-2;
  const coreBox=(A)=>{const u0=UC-CU/2,u1=UC+CU/2;let gm=1e9;for(const [u,w] of [[u0,CW0],[u1,CW0],[u0,CW1],[u1,CW1]])gm=Math.min(gm,g(u,w));const y0=gm-0.6;
    const side=(ua,wa,ub,wb,n,len)=>{const ya=yb(ua),yb2=yb(ub);quad(A,V(P3(ua,wa,y0),n,0,y0/4,0.92),V(P3(ub,wb,y0),n,len/4,y0/4,0.92),V(P3(ub,wb,yb2),n,len/4,yb2/4,0.98),V(P3(ua,wa,ya),n,0,ya/4,0.98));};
    side(u0,CW1,u0,CW0,NU0,CW1-CW0);side(u1,CW0,u1,CW1,NU1,CW1-CW0);side(u0,CW0,u1,CW0,NW,CU);side(u1,CW1,u0,CW1,NE,CU);};
  coreBox(CA);coreBox(CAfar);
  // 유리 로비: 코어 둘레(u UC-12 ~ UC+11, w 4 ~ LW-4), 위는 아랫면 경사를 따라감. 문 쪽(낮은 쪽 끝 면)에 유리문 칸
  const LB={u0:UC-12,u1:UC+11,w0:4,w1:LW-4};
  {const A=GA;const pane=(ua,wa,ub,wb,n)=>{const L=Math.hypot((ub-ua),(wb-wa));const steps=Math.max(1,Math.round(L/PT));
      for(let i=0;i<steps;i++){const t0=i/steps,t1=(i+1)/steps;const u0=ua+(ub-ua)*t0,w0=wa+(wb-wa)*t0,u1=ua+(ub-ua)*t1,w1=wa+(wb-wa)*t1;
        const g0=g(u0,w0)-0.3,g1=g(u1,w1)-0.3,y0=yb(u0)-0.05,y1=yb(u1)-0.05;const s0=L*t0/PT,s1=L*t1/PT;
        quad(A,V(P3(u0,w0,g0),n,s0,(g0-g0)/PTH,0.9),V(P3(u1,w1,g1),n,s1,0,0.9),V(P3(u1,w1,y1),n,s1,(y1-g1)/PTH,1),V(P3(u0,w0,y0),n,s0,(y0-g0)/PTH,1));}};
    pane(LB.u0,LB.w1,LB.u0,LB.w0,NU0);pane(LB.u1,LB.w0,LB.u1,LB.w1,NU1);
    // 긴 면은 코어 줄기에서 끊김
    pane(LB.u0,LB.w0,UC-CU/2,LB.w0,NW);pane(UC+CU/2,LB.w0,LB.u1,LB.w0,NW);pane(UC-CU/2,LB.w1,LB.u0,LB.w1,NE);pane(LB.u1,LB.w1,UC+CU/2,LB.w1,NE);}
  // 군데군데 맑은 창(위키백과, 칼럼: 불규칙한 창, 특정 경관 쪽으로 뚫림). [면, 시작, 끝, 지붕에서 아래로 위 끝, 높이]
  const WINS=[["w0",5,21,1.2,2.6],["w0",38,47,5.6,2.2],["w1",9,17,5.4,2.4],["w1",31,55,1.2,2.4],["u0",5,19,4.8,3.2],["u1",8,16,1.4,2.2]];
  for(const [sd2,a,c,top,h] of WINS){const y1=YT-top,y0=y1-h;const o=0.05;let pa,pc,n;
    if(sd2==="w0"){n=NW;pa=u=>P3(u,-o,0);pc=[a,c];}else if(sd2==="w1"){n=NE;pa=u=>P3(u,LW+o,0);pc=[c,a];}
    else if(sd2==="u0"){n=NU0;pa=w=>P3(-o,w,0);pc=[c,a];}else{n=NU1;pa=w=>P3(LU+o,w,0);pc=[a,c];}
    const lim=sd2[0]==="u"?yb(sd2==="u0"?0:LU)+0.4:Math.max(yb(a),yb(c))+0.4;if(y0<lim)continue;
    const q0=pa(pc[0]),q1=pa(pc[1]),L=Math.abs(c-a);
    quad(GA,V([q0[0],y0,q0[2]],n,0,0,1),V([q1[0],y0,q1[2]],n,L/PT,0,1),V([q1[0],y1,q1[2]],n,L/PT,h/PTH,1),V([q0[0],y1,q0[2]],n,0,h/PTH,1));}
  // 상자 밑 비스듬한 바닥 포장(외곽선 안쪽만, 코어 자리 뺌) + 로비로 오르는 경사로와 난간
  {const A=CA,UP=[0,1,0],s=3;for(let u=0.4;u<LU-0.4-1e-6;u+=s)for(let w=0.4;w<LW-0.4-1e-6;w+=s){const u1=Math.min(LU-0.4,u+s),w1=Math.min(LW-0.4,w+s);
      if(u1>UC-CU/2&&u<UC+CU/2&&w1>CW0&&w<CW1)continue;const Y=(uu,ww)=>g(uu,ww)+0.06;
      quad(A,V(P3(u,w,Y(u,w)),UP,u/3,w/3,0.74),V(P3(u1,w,Y(u1,w)),UP,u1/3,w/3,0.74),V(P3(u1,w1,Y(u1,w1)),UP,u1/3,w1/3,0.74),V(P3(u,w1,Y(u,w1)),UP,u/3,w1/3,0.74));}
    // 경사로: 낮은 쪽 끝(u=1)에서 로비 문(u=LB.u0) 까지, w 1.2~3.6. 끝으로 갈수록 지면보다 0.5m 높아짐
    const r0=1.2,r1=3.6,ua=1,ub=LB.u0;const RY=u=>g(u,(r0+r1)/2)+0.08+0.5*(u-ua)/(ub-ua);
    for(let u=ua;u<ub-1e-6;u+=2){const u1=Math.min(ub,u+2);
      quad(A,V(P3(u,r0,RY(u)),UP,u/3,r0/3,0.86),V(P3(u1,r0,RY(u1)),UP,u1/3,r0/3,0.86),V(P3(u1,r1,RY(u1)),UP,u1/3,r1/3,0.86),V(P3(u,r1,RY(u)),UP,u/3,r1/3,0.86));
      for(const [w,n] of [[r0,NW],[r1,NE]]){const ga=g(u,w)-0.2,gb=g(u1,w)-0.2;quad(A,V(P3(u,w,ga),n,u/3,0,0.7),V(P3(u1,w,gb),n,u1/3,0,0.7),V(P3(u1,w,RY(u1)),n,u1/3,0.2,0.8),V(P3(u,w,RY(u)),n,u/3,0.2,0.8));
        // 난간 손잡이(얇은 띠)와 기둥
        const h=0.95,t=0.05;quad(A,V(P3(u,w,RY(u)+h),n,0,0,0.35),V(P3(u1,w,RY(u1)+h),n,0,0,0.35),V(P3(u1,w,RY(u1)+h+t),n,0,0,0.35),V(P3(u,w,RY(u)+h+t),n,0,0,0.35));
        const post=(uu)=>{const y0=RY(uu),q=P3(uu,w,0);for(const [dx,dz,nn] of [[0.04,0,NU1],[-0.04,0,NU0]]){const p0=[q[0]+eU[0]*dx,y0,q[2]+eU[1]*dx],p1=[p0[0],y0+h,p0[2]];
            quad(A,V([p0[0]+n[0]*0.03,p0[1],p0[2]+n[2]*0.03],nn,0,0,0.35),V([p0[0]-n[0]*0.03,p0[1],p0[2]-n[2]*0.03],nn,0,0,0.35),V([p1[0]-n[0]*0.03,p1[1],p1[2]-n[2]*0.03],nn,0,0,0.35),V([p1[0]+n[0]*0.03,p1[1],p1[2]+n[2]*0.03],nn,0,0,0.35));void dz;}};post(u);}}}

  /* 재질 */
  const FW=MOBILE?512:1024;
  const fTex=uglassTex(FW,FW/2,false),fEm=uglassTex(256,128,true);
  const gTex=glassTex(MOBILE?128:256,false),gEm=glassTex(64,true);
  const cTex=concreteTex(MOBILE?256:512);
  const MF=new T.MeshLambertMaterial({color:"#ffffff",map:fTex,vertexColors:true,emissive:0xffb766,emissiveMap:fEm,emissiveIntensity:0});
  const env=(window.Render&&Render.envMap)||(window.BUILDINGS&&BUILDINGS._env)||null;
  const MG=new T.MeshStandardMaterial({color:"#ffffff",map:gTex,vertexColors:true,roughness:0.15,metalness:0.3,envMap:env,envMapIntensity:0.9,emissive:0xffd08a,emissiveMap:gEm,emissiveIntensity:0});
  const MC=new T.MeshLambertMaterial({color:"#ffffff",map:cTex,vertexColors:true});
  const near=toGeo([[FA,0],[GA,1],[CA,2]]),far=toGeo([[FAfar,0],[CAfar,2]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=near;m.material=[MF,MG,MC];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.moa=1;m.updateMatrixWorld(true);

  /* 이름 글자: 코어 끝 벽(길 노드에 가까운 쪽)에 짙은 금속 글자 */
  const NODES=G.NODES||[];const nd=(q)=>{let d=1e9;for(const n of NODES){const e=Math.hypot(n[0]-q[0],n[1]-q[1]);if(e<d)d=e;}return d;};
  const sideW=nd(W(UC,-8))<=nd(W(UC,LW+8))?0:1;
  const sign=(()=>{const CW=1024,CH=256,[c,x]=cv(CW,CH);x.clearRect(0,0,CW,CH);x.textAlign="center";x.textBaseline="middle";
    x.fillStyle="#2a2724";x.font="700 92px 'IBM Plex Sans KR','Noto Sans KR',sans-serif";x.fillText("서울대학교미술관",CW/2,92);
    x.font="800 70px 'IBM Plex Sans KR',sans-serif";x.fillText("MoA",CW/2,196);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    const A=Acc(),wf=sideW?CW1+0.04:CW0-0.04,n=sideW?NE:NW,sw=5.2,sh=1.3;const y0=g(UC,wf)+2.0;
    const ua=sideW?UC+sw/2:UC-sw/2,uc=sideW?UC-sw/2:UC+sw/2;// 밖에서 보아 왼쪽이 u 0
    quad(A,V(P3(ua,wf,y0),n,0,0,1),V(P3(uc,wf,y0),n,1,0,1),V(P3(uc,wf,y0+sh),n,1,1,1),V(P3(ua,wf,y0+sh),n,0,1,1));
    const mm=new T.Mesh(toGeo([[A,0]]),new T.MeshLambertMaterial({map:t,transparent:true,alphaTest:0.3,depthWrite:false}));mm.geometry.clearGroups();mm.name="moa-sign";mm.renderOrder=2;return mm;})();
  m.add(sign);

  /* 높이 정보, 이름표 */
  b.fl=3;b.ground=gMin;b.H=YT-gMin;b.h=b.H;b.top=YT;
  if(b.labelS)b.labelS.position.set(b.c[0],b.top+5,b.c[1]);

  /* 0.3초마다: 거리 LOD(700m/450m 밖은 창, 로비, 경사로, 글자 없는 2호출 지오메트리), 밤 불빛 */
  const NEAR=MOBILE?450:700;/* 일반 시야 거리 안에서는 부품을 숨기지 않는다(사용자 지시 2026-11-29) */const MB=G.MATS&&G.MATS.brick&&G.MATS.brick[1];const cx=b.c[0],cz=b.c[1];let cur="near";
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-cx,c.z-cz)-32;const want=d<NEAR?"near":"far";
      if(want!==cur&&!b.ch){cur=want;m.geometry=want==="near"?near:far;}sign.visible=cur==="near";
      const e=MB?MB.emissiveIntensity:0;MF.emissiveIntensity=e*0.55;MG.emissiveIntensity=e*1.1;const re=window.Render&&Render.envMap;if(re&&MG.envMap!==re){MG.envMap=re;MG.needsUpdate=true;}
      MG.envMapIntensity=0.25+0.7*clamp(1-e/0.8,0,1);API.stats.draws=cur==="near"?4:2;}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.sign=sign;
  API.stats=Object.assign(API.stats,{LU:+LU.toFixed(1),LW:+LW.toFixed(1),YD:+YD.toFixed(2),YU:+YU.toFixed(2),YT:+YT.toFixed(2),gMin:+gMin.toFixed(2),
    height:+(YT-gMin).toFixed(1),core:[UC,CU,CW1-CW0],tris:near.attributes.position.count/3,trisFar:far.attributes.position.count/3,center:[cx,cz],axis:eU,side:eW});
  API.ready=true;console.log("[MoA]",JSON.stringify(API.stats));
}

/* ───────── 시작: 길(지면 높이), 건물 그래픽(buildings.js)이 끝난 뒤 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=()=>{(function bw(k){const BL=window.BUILDINGS;if(!BL||BL.off||BL.ready||k>80){try{build();}catch(e){console.warn("[MoA]",e);API.error=String(e);}}else setTimeout(()=>bw(k+1),150);})(0);};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
