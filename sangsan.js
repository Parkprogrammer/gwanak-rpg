/* 상산수리과학관 (sangsan.js) — 129동 에셋 스레드, 2026-11-29
   campus.json 의 건물 "수리과학연구동"(d 129, OSM 외곽선, 원래는 4층 16.4m 상자)을 실제 모습에 가까운 원통형 타워 + 낮은 곡면 저층부로 다시 짓는다.
   - 모양 근거: 사용자가 보낸 사진(참고만, 텍스처로 쓰지 않음), OSM 외곽선, 공개 행사 안내 페이지의 위치(129동). 모두 코드로 만든 절차 지오메트리, 절차 캔버스 텍스처.
     원통 타워: 베이지와 밝은 회색 화강석 판석, 촘촘한 가로 줄눈, 층마다 엇갈린 작은 사각 창(짙은 틀), 평평한 원형 지붕과 얇은 코니스 띠.
     저층부: 같은 석재, 타워 밑동을 감싸는 곡면 벽(2층) + 서쪽 날개(외곽선 그대로), 입구 곡면 캐노피와 기둥, 곡면 벽에 금속 글자 현판.
     둘레에 큰 소나무(적송 느낌, 붉은 줄기 + 납작한 솔잎 덩이).
   - 위치: 외곽선 동쪽 둥근 부분(꼭짓점 4~9)에 내접원을 맞춰 원통 중심 C, 반지름 R 을 정했다(내접원 7.24m, 원호 꼭짓점 4, 5 까지 7.6~8.7m → 7.7m).
     입구는 원통 둘레에서 가장 가까운 길(노드) 쪽. 층수는 사진 판독으로 타워 6층, 저층부 2층(추정).
   - 충돌, 길찾기: b.p 는 그대로 둔다(이름표, 문, 건물 카드, 부수기 유지). b.mesh 는 새 지오메트리로 바꿔 쓴다.
   - 그리기 호출: b.mesh(타워 석재 1 + 저층부 석재 1) = 2, 가까이(300m, 휴대폰 170m) 오면 현판 1 + 소나무 InstancedMesh 1 = 최대 4.
     현판, 소나무는 b.mesh 의 자식이라 부수기, 숨김, 배치 정합(placement-fix)이 건물과 같이 다룬다.
   - 이름표: '상산수리과학관 (129동)'. 실명은 넣지 않는다(호를 딴 건물 이름만).
   - ?sangsan=0 이면 아무것도 안 한다(buildings.js 가 일반 건물로 짓는다).
   API: window.Sangsan = { ready, off, C, R, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONG="129",LABEL="상산수리과학관 (129동)";
const API=window.Sangsan={ready:false,off:QS.get("sangsan")==="0",stats:{}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const PI=Math.PI,D2R=PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=129;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};

/* ───────── 배치 (campus.json 미터 좌표: x 동쪽, z 남쪽). 각 θ = atan2(dz,dx) ───────── */
const C=[-119.6,485.5],R=7.7;          // 원통 중심, 반지름(외곽선 동쪽 둥근 부분의 내접원 + 원호 꼭짓점)
const TF=6,FH=3.6,TPAR=1.2;             // 타워 층수(사진 판독, 추정), 층고, 파라펫
const LF=2,LPAR=1.2,RO=R+3.4;           // 저층부 층수, 곡면 벽 반지름
const SEG=MOBILE?36:44;                 // 원통 세그먼트
// 서쪽 날개: 외곽선 꼭짓점 10~18, 0~3 + 타워 안쪽 점 하나(꼭짓점 4~9 는 원통이 대신한다)
const WING=[[-124.5,482.5],[-127.5,477.1],[-129.1,474.8],[-124.9,472.4],[-129.1,444.7],[-137.2,445.6],[-145.3,445.6],[-145.7,453.6],[-142.9,477.6],[-138.6,478.1],[-138.1,484.2],[-136.5,486.0],[-134.8,488.0],[-129.6,488.0]];

/* ───────── 지오메트리 도우미 ───────── */
function Acc(){return {p:[],n:[],u:[],c:[]};}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
// 삼각형: 면 법선이 첫 꼭짓점 법선과 반대면 뒤집는다(감김 방향 실수 방지)
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function toGeo(list){// list: [Acc, 재질 번호][] → 그룹 있는 BufferGeometry
  const P=[],N=[],U=[],K=[];const g=new T.BufferGeometry();let off=0;
  for(const [A,mi] of list){const n=A.p.length/3;if(!n)continue;P.push(...A.p);N.push(...A.n);U.push(...A.u);K.push(...A.c);g.addGroup(off,n,mi);off+=n;}
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.computeBoundingSphere();g.computeBoundingBox();return g;}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
const at=(t,r)=>[C[0]+Math.cos(t)*r,C[1]+Math.sin(t)*r];
const wrap2=a=>{a%=2*PI;return a<0?a+2*PI:a;};
const inArc=(t,a0,a1)=>wrap2(t-a0)<=wrap2(a1-a0);// a0 → a1 (θ 증가 방향)

/* ───────── 텍스처 (절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return [c,c.getContext("2d")];}
function canvasTex(c,repeat){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;}else{t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;}return t;}
const STONE=[[217,205,184],[222,212,194],[206,202,195],[214,210,203],[200,190,172]];// 베이지, 밝은 회색 화강석
// 석재 판석: 가로 줄눈 jh(m)마다, 세로 줄눈 jw(m)마다 반 칸 엇갈림. 줄(행)마다 베이지/회색 쏠림
function stoneFill(g,W,H,pxm,pym,jh,jw){const rows=Math.ceil(H/(jh*pym))+1;
  for(let r=0;r<rows;r++){const y0=H-(r+1)*jh*pym,bias=rnd()<0.45?0:2;const off=(r%2)*jw*pxm*0.5;
    for(let x=-off;x<W;x+=jw*pxm){const s=STONE[(bias+Math.floor(rnd()*3))%STONE.length],k=0.96+rnd()*0.07;
      g.fillStyle=`rgb(${s[0]*k|0},${s[1]*k|0},${s[2]*k|0})`;g.fillRect(x,y0,jw*pxm+1,jh*pym+1);}}
  for(let i=0;i<W*H/90;i++){const v=rnd()<0.5?40:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.07})`;g.fillRect(rnd()*W,rnd()*H,1+rnd()*1.5,1+rnd()*1.5);}// 화강석 알갱이
  g.fillStyle="rgba(95,88,78,0.5)";for(let r=0;r<rows;r++){const y=H-r*jh*pym;g.fillRect(0,y-1,W,Math.max(1,pym*0.03));}
  g.fillStyle="rgba(95,88,78,0.18)";for(let r=0;r<rows;r++){const y0=H-(r+1)*jh*pym,off=(r%2)*jw*pxm*0.5;for(let x=-off;x<W;x+=jw*pxm)g.fillRect(x,y0,Math.max(1,pxm*0.025),jh*pym);}}
// 창 하나(짙은 틀, 유리에 하늘 기운, 가운데 가로살), 아래 빗물 자국
function windowDraw(g,x,y,w,h,mode,lit){if(mode==="e"){if(lit){g.fillStyle=lit;g.fillRect(x+w*0.1,y+h*0.1,w*0.8,h*0.8);}return;}
  g.fillStyle="rgba(60,55,48,0.10)";g.fillRect(x+w*0.1,y+h,w*0.8,h*0.9);
  g.fillStyle="#3a3c3f";g.fillRect(x,y,w,h);
  const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,"#7f95a6");gr.addColorStop(0.45,"#3d4d5a");gr.addColorStop(1,"#28323b");
  const b=Math.max(1.5,w*0.09);g.fillStyle=gr;g.fillRect(x+b,y+b,w-2*b,h-2*b);
  g.fillStyle="#3a3c3f";g.fillRect(x+b,y+h*0.36,w-2*b,Math.max(1,b*0.6));g.fillRect(x+w/2-b*0.3,y+h*0.36,Math.max(1,b*0.6),h*0.64-b);
  g.fillStyle="rgba(255,255,255,0.18)";g.fillRect(x+b,y+b,(w-2*b)*0.35,Math.max(1,h*0.25));
  g.fillStyle="#cfc6b4";g.fillRect(x-b*0.4,y+h,w+b*0.8,Math.max(1.5,b*0.9));}// 창대

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[SANGSAN] 129동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  // 이름표(기존 이름표 스프라이트의 그림만 바꿔 polish.js 처리 유지)
  b.label=LABEL;
  // 입구 방향: 원통 둘레 6m 밖 점 중 가장 가까운 길 노드 쪽(외곽선 밖인 곳만)
  const NODES=G.NODES||[];let te=PI/2,bd=1e9;
  for(let k=0;k<72;k++){const t=k/72*2*PI,q=at(t,R+6);if(pip(q[0],q[1],b.p)||pip(q[0],q[1],WING))continue;
    let m=1e9;for(const n of NODES){const d=Math.hypot(n[0]-q[0],n[1]-q[1]);if(d<m)m=d;}if(m<bd){bd=m;te=t;}}
  // 날개 쪽 방향, 곡면 벽 범위(입구 옆에서 날개 너머까지)
  let wx=0,wz=0;for(const q of WING){wx+=q[0];wz+=q[1];}const tw=Math.atan2(wz/WING.length-C[1],wx/WING.length-C[0]);
  const a0=wrap2(te+22*D2R);let a1=wrap2(tw+60*D2R);if(wrap2(a1-a0)<100*D2R)a1=wrap2(a0+200*D2R);
  // 높이: 입구 바닥 YT0(원통 둘레 지면 최고점), 저층부는 같은 바닥에서 2층
  let gmin=1e9,gmax=-1e9;for(let k=0;k<SEG;k++){const q=at(k/SEG*2*PI,R),h=gh(q[0],q[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  let wmin=1e9,wmax=-1e9;for(const q of WING){const h=gh(q[0],q[1]);wmin=Math.min(wmin,h);wmax=Math.max(wmax,h);}
  const YT0=gmax+0.05,YW=YT0+TF*FH+TPAR,YL=Math.max(YT0,wmax)+LF*FH+LPAR;
  const Yb=Math.min(gmin,wmin)-0.7,Yt=YW-0.6;
  const circ=2*PI*R;

  /* 타워 텍스처: 1024², 위 960px = 원통 둘레 전체 × (Yb~Yt), 아래 64px = 민 석재(코니스, 지붕) */
  const TW=MOBILE?512:1024,TH=TW*15/16;const pxm=TW/circ,pym=TH/(Yt-Yb);
  const yPx=y=>(Yt-y)*pym;const uPx=t=>wrap2(t)/(2*PI)*TW;
  const [tc,tg]=cv(TW,TW);sd=129;stoneFill(tg,TW,TH,pxm,pym,0.5,2.4);
  tg.fillStyle="rgb(214,207,193)";tg.fillRect(0,TH,TW,TW-TH);
  // 땅 근처 얼룩, 파라펫 아래 그늘
  {const gr=tg.createLinearGradient(0,yPx(YT0+1.2),0,yPx(Yb));gr.addColorStop(0,"rgba(70,62,50,0)");gr.addColorStop(1,"rgba(70,62,50,0.35)");tg.fillStyle=gr;tg.fillRect(0,yPx(YT0+1.2),TW,TH-yPx(YT0+1.2));}
  // 창: 층마다 9칸, 홀짝 층 반 칸 엇갈림 + 조금씩 흔들림, 일부 비움. 저층부, 캐노피에 가린 곳은 뺀다
  const WINS=[];const NW=9,ww=1.25,wh=1.55;
  for(let f=0;f<TF;f++){const y0=YT0+f*FH+1.0;
    for(let i=0;i<NW;i++){const t=((i+(f%2)*0.5+(rnd()-0.5)*0.22)/NW)*2*PI;
      if(f<LF&&inArc(t,a0-6*D2R,a1+6*D2R))continue;if(f===0&&inArc(t,te-22*D2R,te+24*D2R))continue;
      if(rnd()<0.16)continue;const wide=f===1&&rnd()<0.35;WINS.push({t,y0,w:wide?ww*1.9:ww,h:wh,lit:rnd()<0.62});}}
  for(const w of WINS){const x=uPx(w.t)-w.w*pxm/2;windowDraw(tg,x,yPx(w.y0+w.h),w.w*pxm,w.h*pym,"d");if(x<0)windowDraw(tg,x+TW,yPx(w.y0+w.h),w.w*pxm,w.h*pym,"d");}
  // 입구 유리문(1층, 입구 방향)
  {const x=uPx(te)-1.8*pxm,y=yPx(YT0+3.0),w=3.6*pxm,h=3.0*pym;tg.fillStyle="#34373a";tg.fillRect(x,y,w,h);
    const gr=tg.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,"#6f8392");gr.addColorStop(1,"#26303a");tg.fillStyle=gr;
    for(let k=0;k<4;k++)tg.fillRect(x+w*(0.03+k*0.245),y+h*0.05,w*0.225,h*0.93);}
  const tTex=canvasTex(tc,false);
  // 밤 창문(발광 맵, 같은 배치 1/4 크기)
  const ES=0.25,[ec,eg]=cv(TW*ES,TW*ES);eg.fillStyle="#000";eg.fillRect(0,0,TW*ES,TW*ES);eg.scale(ES,ES);
  for(const w of WINS)windowDraw(eg,uPx(w.t)-w.w*pxm/2,yPx(w.y0+w.h),w.w*pxm,w.h*pym,"e",w.lit?"#ffd9a0":null);
  eg.fillStyle="#ffe4b8";eg.fillRect(uPx(te)-1.6*pxm,yPx(YT0+2.9),3.2*pxm,2.8*pym);
  const tEm=canvasTex(ec,false);

  /* 저층부 텍스처(반복): 512×256 = 가로 12m × 세로 2층(7.2m). 층마다 작은 사각 창 4개 */
  const LW=512,LH=256,lpx=LW/12,lpy=LH/(LF*FH);const [lc,lg]=cv(LW,LH);sd=7;stoneFill(lg,LW,LH,lpx,lpy,0.6,2.4);
  const LWINS=[];for(let f=0;f<LF;f++)for(let i=0;i<4;i++)LWINS.push([i*3+0.9,LH-(f*FH+2.5)*lpy,1.2,1.4]);
  for(const [x,y,w,h] of LWINS)windowDraw(lg,x*lpx,y,w*lpx,h*lpy,"d");
  const lTex=canvasTex(lc,true);
  const [lec,leg]=cv(128,64);leg.fillStyle="#000";leg.fillRect(0,0,128,64);leg.scale(0.25,0.25);sd=17;
  for(const [x,y,w,h] of LWINS)windowDraw(leg,x*lpx,y,w*lpx,h*lpy,"e",rnd()<0.6?"#ffd9a0":null);
  const lEm=canvasTex(lec,true);

  /* 타워 지오메트리 (재질 0) */
  const TA=Acc(),LA=Acc();
  const vT=y=>1-(Yt-y)/(Yt-Yb)*TH/TW,vPlain=1-(TH+32)/TW;
  const aoK=(y,g0)=>clamp(0.72+0.28*(y-g0)/2.4,0.72,1);
  for(let k=0;k<SEG;k++){const t0=k/SEG*2*PI,t1=(k+1)/SEG*2*PI;const q0=at(t0,R),q1=at(t1,R);const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
    const g0=gh(q0[0],q0[1])-0.6,g1=gh(q1[0],q1[1])-0.6,m0=g0+3,m1=g1+3;const u0=k/SEG,u1=(k+1)/SEG;
    const V=(q,n,y,u,g)=>[q[0],y,q[1],n[0],0,n[2],u,vT(y),aoK(y,g+0.6)];
    quad(TA,V(q0,n0,g0,u0,g0),V(q1,n1,g1,u1,g1),V(q1,n1,m1,u1,g1),V(q0,n0,m0,u0,g0));
    quad(TA,V(q0,n0,m0,u0,g0),V(q1,n1,m1,u1,g1),V(q1,n1,Yt,u1,g1),V(q0,n0,Yt,u0,g0));
    // 코니스 띠: 바깥 면, 아랫면, 윗면, 파라펫 안쪽 면
    const RC=R+0.22,RI=R-0.3;const c0=at(t0,RC),c1=at(t1,RC),i0=at(t0,RI),i1=at(t1,RI),P=(q,y,n,k2)=>[q[0],y,q[1],n[0],n[1],n[2],0.5,vPlain,k2];
    quad(TA,P(c0,Yt,n0,0.95),P(c1,Yt,n1,0.95),P(c1,YW,n1,1.02),P(c0,YW,n0,1.02));
    const dn=[0,-1,0],up=[0,1,0];quad(TA,P(q0,Yt,dn,0.7),P(c0,Yt,dn,0.7),P(c1,Yt,dn,0.7),P(q1,Yt,dn,0.7));
    quad(TA,P(i0,YW,up,1),P(c0,YW,up,1),P(c1,YW,up,1),P(i1,YW,up,1));
    const in0=[-n0[0],0,-n0[2]],in1=[-n1[0],0,-n1[2]];quad(TA,P(i0,YW-0.6,in0,0.8),P(i1,YW-0.6,in1,0.8),P(i1,YW,in1,0.9),P(i0,YW,in0,0.9));
    // 지붕 원판(회색 시트 느낌: 석재 색을 어둡게)
    tri(TA,[C[0],YW-0.6,C[1],0,1,0,0.5,vPlain,0.62],[i0[0],YW-0.6,i0[1],0,1,0,0.5,vPlain,0.6],[i1[0],YW-0.6,i1[1],0,1,0,0.5,vPlain,0.6]);}
  // 옥상 설비 한 덩이(계단실): 타워 지붕 위 작은 상자
  box(TA,at(te+PI,R*0.35),YW-0.6,2.6,2.4,2.2,te,()=>[0.5,vPlain],0.88);

  /* 저층부 지오메트리 (재질 1): 서쪽 날개 + 타워 밑동 곡면 벽 + 입구 캐노피, 기둥 */
  const uL=(s)=>s/12,vL=y=>(y-YT0)/(LF*FH);
  const wallsOf=(poly)=>{let s=0;const n=poly.length;
    for(let i=0;i<n;i++){const a=poly[i],c=poly[(i+1)%n];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;
      let nx=dz/L,nz=-dx/L;const mx=(a[0]+c[0])/2+nx*0.3,mz=(a[1]+c[1])/2+nz*0.3;if(pip(mx,mz,poly)){nx=-nx;nz=-nz;}
      // 원통 안에 묻힌 벽은 건너뜀
      if(Math.hypot((a[0]+c[0])/2-C[0],(a[1]+c[1])/2-C[1])<R-0.2)continue;
      const ga=gh(a[0],a[1])-0.5,gc=gh(c[0],c[1])-0.5;const V=(q,y,u,g)=>[q[0],y,q[1],nx,0,nz,uL(u),vL(y),aoK(y,g+0.5)];
      const ma=Math.min(ga+3,YL),mc=Math.min(gc+3,YL);
      quad(LA,V(a,ga,s,ga),V(c,gc,s+L,gc),V(c,mc,s+L,gc),V(a,ma,s,ga));quad(LA,V(a,ma,s,ga),V(c,mc,s+L,gc),V(c,YL,s+L,gc),V(a,YL,s,ga));s+=L;}};
  wallsOf(WING);
  {const ix=T.ShapeUtils.triangulateShape(WING.map(q=>new T.Vector2(q[0],q[1])),[]);
    for(const [i,j,k] of ix){const P=q=>[q[0],YL,q[1],0,1,0,q[0]/12,q[1]/12,0.66];tri(LA,P(WING[i]),P(WING[j]),P(WING[k]));}}
  // 곡면 벽(타워 밑동을 a0 → a1 로 감싸는 2층 띠): 바깥 곡면, 지붕, 양 끝 벽
  {const span=wrap2(a1-a0),n=Math.max(8,Math.round(span/(2*PI)*SEG*1.5));let s=0;
    for(let k=0;k<n;k++){const t0=a0+span*k/n,t1=a0+span*(k+1)/n;const q0=at(t0,RO),q1=at(t1,RO),L=RO*span/n;const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
      const g0=gh(q0[0],q0[1])-0.5,g1=gh(q1[0],q1[1])-0.5;const V=(q,nn,y,u,g)=>[q[0],y,q[1],nn[0],0,nn[2],uL(u),vL(y),aoK(y,g+0.5)];
      const m0=Math.min(g0+3,YL),m1=Math.min(g1+3,YL);
      quad(LA,V(q0,n0,g0,s,g0),V(q1,n1,g1,s+L,g1),V(q1,n1,m1,s+L,g1),V(q0,n0,m0,s,g0));quad(LA,V(q0,n0,m0,s,g0),V(q1,n1,m1,s+L,g1),V(q1,n1,YL,s+L,g1),V(q0,n0,YL,s,g0));
      // 둘째 층 바닥 높이의 얇은 띠(사진의 곡면 난간 줄)
      const RB=RO+0.18,b0=at(t0,RB),b1=at(t1,RB),yb=YT0+FH,P=(q,y,nn,k2)=>[q[0],y,q[1],nn[0],nn[1],nn[2],uL(s),0.02,k2];
      quad(LA,P(b0,yb-0.25,n0,0.98),P(b1,yb-0.25,n1,0.98),P(b1,yb+0.2,n1,1.04),P(b0,yb+0.2,n0,1.04));
      quad(LA,P(b0,yb+0.2,[0,1,0],1),P(b1,yb+0.2,[0,1,0],1),P(q1,yb+0.2,[0,1,0],1),P(q0,yb+0.2,[0,1,0],1));
      const r0=at(t0,R-0.1),r1=at(t1,R-0.1),U=q=>[q[0],YL,q[1],0,1,0,q[0]/12,q[1]/12,0.66];tri(LA,U(r0),U(q0),U(q1));tri(LA,U(r0),U(q1),U(r1));s+=L;}
    for(const [t,sg] of [[a0,-1],[a1,1]]){const p0=at(t,R-0.1),p1=at(t,RO),nn=[-Math.sin(t)*sg,0,Math.cos(t)*sg];const g0=gh(p1[0],p1[1])-0.5;
      const V=(q,y,u)=>[q[0],y,q[1],nn[0],0,nn[2],uL(u),vL(y),aoK(y,g0+0.5)];quad(LA,V(p0,g0,0),V(p1,g0,RO-R),V(p1,YL,RO-R),V(p0,YL,0));}}
  // 입구 캐노피: 원통 앞 곡면 판(te-18° ~ a0), 두께 0.32m, 바깥 끝 기둥 2개
  {const c0=te-18*D2R,c1=a0,n=10,y0=YT0+3.25,y1=y0+0.32,RC2=RO+0.4;
    for(let k=0;k<n;k++){const t0=c0+(c1-c0)*k/n,t1=c0+(c1-c0)*(k+1)/n;const i0=at(t0,R),i1=at(t1,R),o0=at(t0,RC2),o1=at(t1,RC2);
      const P=(q,y,nn,k2)=>[q[0],y,q[1],nn[0],nn[1],nn[2],q[0]/6,q[1]/6,k2];
      quad(LA,P(i0,y1,[0,1,0],0.95),P(o0,y1,[0,1,0],0.95),P(o1,y1,[0,1,0],0.95),P(i1,y1,[0,1,0],0.95));
      quad(LA,P(i0,y0,[0,-1,0],0.8),P(o0,y0,[0,-1,0],0.8),P(o1,y0,[0,-1,0],0.8),P(i1,y0,[0,-1,0],0.8));
      const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];quad(LA,P(o0,y0,n0,1),P(o1,y0,n1,1),P(o1,y1,n1,1),P(o0,y1,n0,1));}
    for(const t of [c0+4*D2R,c0+(c1-c0)*0.62]){const q=at(t,RC2-0.45),g0=gh(q[0],q[1])-0.2;box(LA,q,g0,0.36,y0-g0,0.36,t,(x,y)=>[x/6,y/6],0.97);}
    // 입구 디딤 판
    const q=at(te,R+1.4),g0=gh(q[0],q[1]);box(LA,q,Math.min(g0,YT0)-0.4,4.2,YT0+0.02-(Math.min(g0,YT0)-0.4),2.6,te+PI/2,(x,y)=>[x/6,y/6],0.85);}

  /* 재질, 메시 */
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:tTex,vertexColors:true,emissive:0xffcf73,emissiveMap:tEm,emissiveIntensity:0});
  const ML=new T.MeshLambertMaterial({color:"#ffffff",map:lTex,vertexColors:true,emissive:0xffcf73,emissiveMap:lEm,emissiveIntensity:0});
  const geo=toGeo([[TA,0],[LA,1]]);
  // buildings.js 가 먼저 일반 건물로 지었으면 그 LOD 지오메트리를 버린다(tick 이 b.bldGeo 없는 건물은 건너뜀)
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MT,ML];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.sangsan=1;m.updateMatrixWorld(true);

  /* 현판: 곡면 벽 위쪽, 입구 옆(입구 위 벽). 캔버스 글자, 금속 느낌 */
  const plaque=(()=>{const W=1024,H=200,[c,g]=cv(W,H);g.clearRect(0,0,W,H);
    const txt="상산 수리과학관";g.textAlign="center";g.textBaseline="middle";g.font="700 104px 'Noto Serif KR','Nanum Myeongjo','IBM Plex Sans KR',serif";
    g.fillStyle="rgba(40,34,28,0.45)";g.fillText(txt,W/2+4,82+5);// 그림자(벽에서 띄운 금속 글자)
    const gr=g.createLinearGradient(0,30,0,130);gr.addColorStop(0,"#9a8d78");gr.addColorStop(0.5,"#5c5246");gr.addColorStop(1,"#3a332b");g.fillStyle=gr;g.fillText(txt,W/2,82);
    g.font="600 30px 'IBM Plex Sans KR',sans-serif";g.fillStyle="#4a4238";g.fillText("SANGSAN MATHEMATICAL SCIENCE BUILDING",W/2,165);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    const A=Acc(),half=2.7/RO,tc=a0+half+3*D2R,y0=YT0+4.55,y1=y0+1.05,rr=RO+0.05,n=12;
    // 밖에서 보면 θ 가 커지는 쪽이 왼쪽 → 글자 u 는 θ 큰 쪽이 0
    for(let k=0;k<n;k++){const t0=tc+half-2*half*k/n,t1=tc+half-2*half*(k+1)/n;const q0=at(t0,rr),q1=at(t1,rr);const n0=[Math.cos(t0),0,Math.sin(t0)],n1=[Math.cos(t1),0,Math.sin(t1)];
      const V=(q,nn,y,u,v)=>[q[0],y,q[1],nn[0],0,nn[2],u,v,1];quad(A,V(q0,n0,y0,k/n,0),V(q1,n1,y0,(k+1)/n,0),V(q1,n1,y1,(k+1)/n,1),V(q0,n0,y1,k/n,1));}
    const mm=new T.Mesh(toGeo([[A,0]]),new T.MeshLambertMaterial({map:t,transparent:true,alphaTest:0.35,depthWrite:false}));mm.geometry.clearGroups();mm.name="sangsan-plaque";mm.renderOrder=2;return mm;})();

  /* 소나무: 붉은 줄기 + 납작한 솔잎 덩이(정점색 한 재질), InstancedMesh 하나 */
  const pineGeo=(()=>{const parts=[];const add=(g,col,jit)=>{if(g.index)g=g.toNonIndexed();const n=g.attributes.position.count,c=new Float32Array(n*3);
      for(let i=0;i<n;i+=3){const k=1+(rnd()-0.5)*jit;for(let j=0;j<3;j++){c[(i+j)*3]=col[0]*k;c[(i+j)*3+1]=col[1]*k;c[(i+j)*3+2]=col[2]*k;}}g.setAttribute("color",new T.BufferAttribute(c,3));g.deleteAttribute("uv");parts.push(g);};
    const tr=new T.CylinderGeometry(0.2,0.36,9,7,3,true);const tp=tr.attributes.position;for(let i=0;i<tp.count;i++){const y=tp.getY(i)+4.5;tp.setY(i,y);tp.setX(i,tp.getX(i)+Math.sin(y*0.35)*0.35);}tr.computeVertexNormals();
    add(tr,[0.55,0.33,0.24],0.25);
    sd=31;for(const [x,y,z,s] of [[0.4,7.6,0,2.6],[1.8,8.7,0.7,2.0],[-1.5,9.2,-0.6,2.2],[0.2,10.3,0.3,1.8],[-0.4,8.2,1.6,1.7]]){const g=new T.IcosahedronGeometry(1,1);g.scale(s,s*0.42,s);g.translate(x,y,z);add(g,[0.2,0.32,0.18],0.3);}
    const P=[],N=[],K=[];for(const g of parts){P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);K.push(...g.attributes.color.array);g.dispose();}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.computeBoundingSphere();return g;})();
  const spots=[];{const isRoad=(x,z)=>!!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));const bAt=G.buildingAt||(()=>null);
    const cand=[];for(const d of [-48,-70,-95,40,58,215,250]){cand.push(at(te+d*D2R,RO+5.5));}
    for(const q of [[-150.5,462],[-150,474],[-141,440],[-131,440]])cand.push(q);
    sd=57;for(const q of cand){if(spots.length>=(MOBILE?4:6))break;const [x,z]=q;if(bAt(x,z,2.5)||isRoad(x,z)||isRoad(x+2,z)||isRoad(x-2,z)||isRoad(x,z+2)||isRoad(x,z-2))continue;
      if(spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<6))continue;spots.push([x,z]);}}
  const pines=new T.InstancedMesh(pineGeo,new T.MeshLambertMaterial({color:"#ffffff",vertexColors:true,flatShading:true}),Math.max(1,spots.length));
  {const o=new T.Object3D();sd=77;spots.forEach((q,i)=>{const s=0.95+rnd()*0.35;o.position.set(q[0],gh(q[0],q[1])-0.15,q[1]);o.rotation.set((rnd()-0.5)*0.12,rnd()*2*PI,(rnd()-0.5)*0.12);o.scale.set(s,s*(0.95+rnd()*0.2),s);o.updateMatrix();pines.setMatrixAt(i,o.matrix);});
    pines.count=spots.length;pines.instanceMatrix.needsUpdate=true;pines.computeBoundingSphere&&pines.computeBoundingSphere();}
  pines.castShadow=!MOBILE;pines.receiveShadow=true;pines.name="sangsan-pines";
  m.add(plaque,pines);

  /* 이름표, 높이 정보 */
  const gmn=Math.min(gmin,wmin);b.fl=TF;b.h=TF*FH+TPAR;b.ground=gmn;b.H=YW-gmn;b.top=YW;
  if(b.labelS){const s=b.labelS;try{const ns=G.makeLabel(LABEL);const old=s.material.map;s.material.map=ns.material.map;s.material.needsUpdate=true;
      s.scale.set(ns.scale.x,ns.scale.y,1);if(s.userData)s.userData.pl0=null;old&&old.dispose();ns.material.dispose();}catch(e){}s.position.set(b.c[0],b.top+5,b.c[1]);}

  /* 매 0.3초: 거리 숨김, 밤 창문 */
  const NEAR=MOBILE?170:300;const MB=G.MATS&&G.MATS.brick&&G.MATS.brick[1];
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-C[0],c.z-C[1])-RO;const near=d<NEAR;plaque.visible=near;pines.visible=near&&spots.length>0;
    const e=MB?MB.emissiveIntensity:0,nl=window.NightLights?NightLights.level("lab",0.6):1;MT.emissiveIntensity=e*nl;ML.emissiveIntensity=e*0.8*nl;API.stats.draws=2+(near?1+(pines.visible?1:0):0);}catch(e){}};
  setInterval(tick,300);tick();
  API.C=C;API.R=R;API.mesh=m;API.plaque=plaque;API.pines=pines;
  API.stats=Object.assign(API.stats,{YT0:+YT0.toFixed(2),YW:+YW.toFixed(2),YL:+YL.toFixed(2),entranceDeg:Math.round(wrap2(te)/D2R),wrapDeg:[Math.round(a0/D2R),Math.round(a1/D2R)],
    windows:WINS.length,pines:spots.length,tris:geo.attributes.position.count/3,tex:TW});
  API.ready=true;console.log("[SANGSAN]",JSON.stringify(API.stats));
}
// 상자(축 정렬 후 ry 회전): 아랫면 중심 q, 바닥 y0, 크기 w×h×d. uvf(x,y)→[u,v]
function box(A,q,y0,w,h,d,ry,uvf,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uv=uvf(v[0]+v[2],v[1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],k*(n[1]>0?1:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 시작: 길(지면 높이), 건물 그래픽(buildings.js)이 끝난 뒤 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&g.makeLabel){G=g;
    const go=()=>{(function bw(k){const BL=window.BUILDINGS;if(!BL||BL.off||BL.ready||k>80){try{build();}catch(e){console.warn("[SANGSAN]",e);API.error=String(e);}}else setTimeout(()=>bw(k+1),150);})(0);};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
