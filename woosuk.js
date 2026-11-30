/* 우석경제관 (woosuk.js), 223동 절차 모델, 2026-11-29 매시간 개선 6회차
   campus.json 의 "우석경제관(223)" 외곽선(16꼭짓점)을 실제 건물 개요에 가깝게 다시 짓는다.
   - 근거:
     총동창신문 2018-07 '성기학 동문 100억 기부, 우석경제관 기공'(snua.or.kr/magazine?md=v&seqidx=8451): 2018-07-09 착공,
       지하 1층 지상 5층, 연면적 5,906㎡, 경제학부 첫 독립 건물(강의실, 연구실, 경제도서관).
     한국경제 2021-05-31 '기부금 113억 들였는데 7개월째 텅 빈 서울대 우석경제관'(제목): 2020년 가을 무렵 준공.
     국가미래전략원 안내(ifs.snu.ac.kr/en/about/directions): 223동 4층, 수의대 입구 보건대학원 정류장에서 정문 반대쪽으로 약 150m.
     tex/facades/facades.json "223" 메모(서울대 사진갤러리 3370, 참고만): 밝은 회색 석재 패널, 3m 간격 네모 창, 오른쪽 짙은 유리 상자 동.
   - 횡단보도 쪽에는 여섯 칸 연구실 창열과 물러난 연결부, 석재틀로 둘러싼 유리 강의실을 만들었다.
     반대편에는 강의실의 막힌 벽과 전층을 잇는 세로 차양이 있다. 입구 위치, 창 깊이와 옥상 설비는 비례 추정이다.
   - 충돌, 길찾기, 건물 카드, 내부 진입: b.p, b.door 그대로. b.mesh 의 지오메트리, 재질만 바꿈(클릭, 부수기 유지).
   - 그리기 호출: 본체(석재 외벽 아틀라스, 석재 마감, 유리) 3 + 세부(석재, 유리, 글자) 3 = 6.
     세부는 시야 거리(데스크톱 700m, 휴대폰 450m) 밖에서만 숨긴다. 휴대폰도 부품 수 같고 텍스처만 작게.
   - 텍스처는 모두 캔버스(내려받는 파일 없음). 외벽 512²(휴대폰 256²), 밤 불빛 128², 유리 128×256 두 장, 석재 128², 글자 512×128.
   - ?ws=0 이면 아무것도 안 한다(buildings.js 일반 생성).
   API: window.Woosuk = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.Woosuk={ready:false,off:QS.get("ws")==="0",stats:{}};
if(API.off)return;
const DONG="223";
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=223;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const FL=5,FH=4.9,PAR=1.0,BAY=3.0,GLASS_LEN=13,EXT=1.2;

/* ───────── 지오메트리 도우미 ───────── */
function Acc(){return {p:[],n:[],u:[],c:[]};}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
const toGeo=FacadeOpening.geometry;
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}
/* 반평면 자르기(Sutherland-Hodgman): f(v) <= 0 인 쪽만 남김 */
function clipPoly(p,f){const out=[];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],fa=f(a),fc=f(c);
    if(fa<=0)out.push(a);if((fa<0&&fc>0)||(fa>0&&fc<0)){const t=fa/(fa-fc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}return out;}
function box(A,q,y0,w,h,d,ry,k,soffit=false){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]]];
  if(soffit)F.push([[0,-1,0],[[-w/2,0,-d/2],[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2]]]);
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map(v=>{const p=P(v[0],v[1],v[2]);const uu=(v[0]+v[2])/4,vv=(y0+v[1])/4;return [p[0],p[1],p[2],nw[0],nw[1],nw[2],n[1]?p[0]/4:uu,n[1]?p[2]/4:vv,k*(n[1]>0?1:0.88)];});quad(A,L[0],L[1],L[2],L[3]);}}

/* ───────── 캔버스 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,clampV){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=clampV?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=4;return t;}
/* 외벽 아틀라스: 위 절반 = 기준층 한 칸(3.0m × 3.8m), 아래 절반 = 1층과 드러난 아래층 한 칸.
   기준층: 밝은 회색 석재 패널(가로 줄눈 1.9m, 세로 줄눈 1.5m), 네모 창 폭 1.4m 0.9~2.9m(깊은 창 옆 그늘, 위 고정창 + 아래 여닫이).
   1층: 짙은 화강석 굽 0~0.35m, 석재, 큰 창 폭 2.2m 0.6~3.2m. u 0~0.2 는 창 없는 석재(짧은 벽에 씀) */
const UP_W0=0.9,UP_W1=2.9,UP_WW=1.4,GR_W0=0.6,GR_W1=3.2,GR_WW=2.2;
function stoneFill(g,x0,y0,w,h,px,py,k){g.fillStyle="#b9b8b2";g.fillRect(x0,y0,w,h);
  const pw=1.5*px,ph=1.9*py;
  for(let y=y0;y<y0+h;y+=ph)for(let x=x0;x<x0+w;x+=pw){const t=(0.95+rnd()*0.07)*(k||1);const r=200*t|0,gg=200*t|0,bb=195*t|0;
    g.fillStyle=`rgb(${r},${gg},${bb})`;g.fillRect(x+1,y+1,pw-2,ph-2);
    for(let i=0;i<pw*ph/60;i++){const v=rnd()<0.5?120:250;g.fillStyle=`rgba(${v},${v},${v},${0.05+rnd()*0.06})`;g.fillRect(x+rnd()*pw,y+rnd()*ph,1.2,1.2);}}
  g.fillStyle="rgba(70,70,68,0.35)";for(let y=y0;y<y0+h;y+=ph)g.fillRect(x0,y,w,1);for(let x=x0;x<x0+w;x+=pw)g.fillRect(x,y0,1,h);}
function facadeAtlas(S,lit){const [c,g]=cv(S,S);const H2=S/2,px=S/BAY,py=H2/FH;sd=lit?2232:223;
  const Y=(y,top)=>top+H2-y*py;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,S,S);}
  const win=(top,w0,w1,ww,tr)=>{const xa=(BAY-ww)/2*px,xb=xa+ww*px,ya=Y(w1,top),yb=Y(w0,top);
    if(lit){if(rnd()<0.6){g.fillStyle=`rgb(${235+rnd()*20|0},${215+rnd()*30|0},${160+rnd()*50|0})`;g.fillRect(xa+3,ya+3,xb-xa-6,yb-ya-6);}return;}
    // 깊은 창 옆 그늘(왼쪽, 위), 유리, 블라인드, 반사
    g.fillStyle="#6d6c68";g.fillRect(xa-3,ya-3,xb-xa+6,yb-ya+6);
    g.fillStyle="#4a4946";g.fillRect(xa-3,ya-3,xb-xa+6,0.16*py);g.fillRect(xa-3,ya-3,0.14*px,yb-ya+6);
    const gr=g.createLinearGradient(0,ya,0,yb);gr.addColorStop(0,"#7b929e");gr.addColorStop(0.5,"#3e505c");gr.addColorStop(1,"#26313a");g.fillStyle=gr;g.fillRect(xa+3,ya+3,xb-xa-6,yb-ya-6);
    const dr=rnd();if(dr>0.35){g.fillStyle=`rgba(${228+rnd()*20|0},${224+rnd()*16|0},${210+rnd()*12|0},0.8)`;g.fillRect(xa+3,ya+3,xb-xa-6,(yb-ya)*(dr-0.3)*0.7);}
    g.fillStyle="rgba(255,255,255,0.13)";g.beginPath();g.moveTo(xa+(xb-xa)*0.15,ya+3);g.lineTo(xa+(xb-xa)*0.42,ya+3);g.lineTo(xa+(xb-xa)*0.2,yb-3);g.lineTo(xa+4,yb-3);g.fill();
    g.fillStyle="#3a3c3f";g.fillRect(xa,ya,xb-xa,3);g.fillRect(xa,yb-3,xb-xa,3);g.fillRect(xa,ya,3,yb-ya);g.fillRect(xb-3,ya,3,yb-ya);
    g.fillRect(xa,ya+(yb-ya)*tr,xb-xa,3);g.fillRect((xa+xb)/2-1.5,ya+(yb-ya)*tr,3,(yb-ya)*(1-tr));
    // 금속 창대와 빗물 얼룩
    g.fillStyle="#8d8f90";g.fillRect(xa-0.05*px,yb,xb-xa+0.1*px,0.05*py+1);g.fillStyle="rgba(0,0,0,0.22)";g.fillRect(xa-0.05*px,yb+0.05*py,xb-xa+0.1*px,2);
    for(let i=0;i<2;i++){const x=xa+rnd()*(xb-xa),w=2+rnd()*4;const sg=g.createLinearGradient(0,yb,0,yb+0.8*py);sg.addColorStop(0,"rgba(80,80,76,0.18)");sg.addColorStop(1,"rgba(80,80,76,0)");g.fillStyle=sg;g.fillRect(x,yb,w,0.8*py);}};
  // ── 기준층(위 절반)
  {const top=0;if(!lit){stoneFill(g,0,0,S,H2,px,py);g.fillStyle="rgba(0,0,0,0.12)";g.fillRect(0,Y(0.02,top)-1,S,2);}
    win(top,UP_W0,UP_W1,UP_WW,0.32);}
  // ── 1층(아래 절반)
  {const top=H2;if(!lit){stoneFill(g,0,top,S,H2,px,py,0.98);
      g.fillStyle="#57575a";g.fillRect(0,Y(0.35,top),S,0.35*py+1);for(let i=0;i<S*0.5;i++){g.fillStyle=`rgba(${rnd()<0.5?20:200},${rnd()<0.5?20:200},${rnd()<0.5?20:200},0.18)`;g.fillRect(rnd()*S,Y(0.35,top)+rnd()*0.35*py,1.5,1.5);}
      g.fillStyle="rgba(255,255,255,0.18)";g.fillRect(0,Y(0.35,top),S,1);}
    win(top,GR_W0,GR_W1,GR_WW,0.22);}
  return tx(c,true);}
function stoneTex(){const [c,g]=cv(128);sd=2018;g.fillStyle="#c9c8c2";g.fillRect(0,0,128,128);
  for(let i=0;i<2200;i++){const v=rnd()<0.5?90:255;g.fillStyle=`rgba(${v},${v},${v},${0.04+rnd()*0.07})`;g.fillRect(rnd()*128,rnd()*128,1+rnd()*1.5,1+rnd()*1.5);}
  g.fillStyle="rgba(80,80,76,0.3)";g.fillRect(0,0,128,1);g.fillRect(0,0,1,128);g.fillRect(0,64,128,1);return tx(c);}
/* 짙은 유리 상자: u 0..1 = 1.5m, v 0..1 = 한 층. 아래 0.12 = 층 사이 짙은 띠, 세로 멀리언, 짙은 회청색 반사 */
function glassTex(lit){const W=128,H=256,[c,g]=cv(W,H);sd=lit?2020:202;
  if(lit){g.fillStyle="#000";g.fillRect(0,0,W,H);if(true){g.fillStyle="#ffe0ae";g.fillRect(5,6,W-10,H*0.88-10);}g.fillStyle="#000";g.fillRect(0,H*0.45,W,3);return tx(c);}
  const gr=g.createLinearGradient(0,0,W*0.6,H);gr.addColorStop(0,"#889093");gr.addColorStop(0.4,"#596876");gr.addColorStop(0.75,"#38454d");gr.addColorStop(1,"#38474f");g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle="rgba(255,255,255,0.12)";g.beginPath();g.moveTo(16,0);g.lineTo(52,0);g.lineTo(24,H*0.88);g.lineTo(6,H*0.88);g.fill();
  for(let i=0;i<5;i++){g.fillStyle=`rgba(${200+rnd()*40|0},${200+rnd()*40|0},${190+rnd()*40|0},${0.05+rnd()*0.07})`;g.fillRect(rnd()*W,H*0.3+rnd()*H*0.45,10+rnd()*30,6+rnd()*12);}
  g.fillStyle="#202427";g.fillRect(0,H*0.88,W,H*0.12);g.fillStyle="rgba(255,255,255,0.07)";g.fillRect(0,H*0.88,W,2);
  g.fillStyle="#2a2e31";g.fillRect(0,0,5,H);g.fillRect(W-5,0,5,H);g.fillRect(0,H*0.45,W,3);
  return tx(c);}
/* 글자판: 위 = 건물 이름(캐노피 앞면), 아래 오른쪽 = 동 번호 */
function signTex(){
  const [c,g]=cv(512,80);g.clearRect(0,0,512,80);
  g.font="700 57px 'Apple SD Gothic Neo','Malgun Gothic',sans-serif";g.textAlign="left";g.textBaseline="middle";
  g.fillStyle="#154477";g.fillText("우석경제관",8,42);
  const numberX=g.measureText("우석경제관").width+20;
  g.fillStyle="#538bbb";g.fillText("223",numberX,42);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const U_FILL={value:new T.Color(0,0,0)};
function addFill(m,key){m.onBeforeCompile=s=>{s.uniforms.wsFill=U_FILL;
    s.fragmentShader="uniform vec3 wsFill;\n"+s.fragmentShader.replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n{float sk=1.0;\n#if NUM_DIR_LIGHTS > 0\nsk=1.0-0.75*max(dot(normal,directionalLights[0].direction),0.0);\n#endif\nreflectedLight.indirectDiffuse+=wsFill*sk*BRDF_Lambert(material.diffuseColor);}");};
  m.customProgramCacheKey=()=>"ws-fill-"+key;return m;}

/* ───────── 짓기 ───────── */
let G=null,b=null;
function build(){
  b=G.BYDONG&&G.BYDONG.get(DONG)||G.B.find(o=>o.dong===DONG);if(!b){console.warn("[WS] 223동 없음");return;}
  const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const p=b.p.map(q=>[q[0],q[1]]);const s=area(p)>0?-1:1;
  const nOut=(a,c)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1e-6;return [(c[1]-a[1])/L*s,-(c[0]-a[0])/L*s,L];};
  {const [nx,nz]=nOut(p[0],p[1]);const mx=(p[0][0]+p[1][0])/2+nx*0.5,mz=(p[0][1]+p[1][1])/2+nz*0.5;if(pip(mx,mz,p))p.reverse();}
  const n=p.length;
  let gmin=1e9,gmax=-1e9;for(const v of p){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const CX=b.c[0],CZ=b.c[1];

  /* 긴 축: 가장 긴 변 방향 무리(길이 합)로 정하고, 남동쪽(z 가 작은 쪽) 끝 GLASS_LEN 을 유리 상자 동으로 */
  const bins={};for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];let ang=Math.atan2(c[1]-a[1],c[0]-a[0]);if(ang<0)ang+=Math.PI;if(ang>=Math.PI)ang-=Math.PI;const k=Math.round(ang/(Math.PI/36))%36;bins[k]=(bins[k]||0)+Math.hypot(c[0]-a[0],c[1]-a[1]);}
  const k0=+Object.keys(bins).sort((x,y)=>bins[y]-bins[x])[0];let AX=[Math.cos(k0*Math.PI/36),Math.sin(k0*Math.PI/36)];
  let smin=1e9,smax=-1e9;const sOf=v=>(v[0]-CX)*AX[0]+(v[1]-CZ)*AX[1];
  for(const v of p){smin=Math.min(smin,sOf(v));smax=Math.max(smax,sOf(v));}
  // 짧은 축 너비와 비교해 긴 축이 맞는지(아니면 90도)
  {let tmin=1e9,tmax=-1e9;for(const v of p){const t=-(v[0]-CX)*AX[1]+(v[1]-CZ)*AX[0];tmin=Math.min(tmin,t);tmax=Math.max(tmax,t);}
    if(tmax-tmin>smax-smin){AX=[-AX[1],AX[0]];smin=tmin;smax=tmax;}}
  // 횡단보도에서 보아 오른쪽 끝이 +s. 서울대 사진갤러리 3370의 유리 강의동.
  {const e1=[CX+AX[0]*smax,CZ+AX[1]*smax];if(e1[1]<CZ){AX=[-AX[0],-AX[1]];const t=smin;smin=-smax;smax=-t;}}
  const CUT=smax-GLASS_LEN;const fG=v=>sOf(v)-CUT;// > 0 이면 유리 상자 쪽

  // The entry is in the narrow link between the office and projecting lecture hall.
  const entranceS=smin+(smax-smin)*.737;
  const ent=p.findIndex((a,i)=>{
    const c=p[(i+1)%n],normal=nOut(a,c);
    return normal[0]<-.5 && Math.min(sOf(a),sOf(c))<=entranceS && Math.max(sOf(a),sOf(c))>=entranceS;
  });
  const ei=ent<0?0:ent,EA=p[ei],EC=p[(ei+1)%n],[ENX,ENZ,EL]=nOut(EA,EC);
  const t=clamp((entranceS-sOf(EA))/(sOf(EC)-sOf(EA)||1),0,1);
  const EM=[EA[0]+(EC[0]-EA[0])*t,EA[1]+(EC[1]-EA[1])*t];
  const eFront=[EM[0]+ENX*8,EM[1]+ENZ*8];
  const sidewalkDatum=gh(...eFront);
  let landingY=sidewalkDatum+1.85;
  for(let d=0;d<=8;d+=1)for(const u of [-2.8,0,2.8]){
    const x=EM[0]+ENX*d+ENZ*u,z=EM[1]+ENZ*d-ENX*u;
    landingY=Math.max(landingY,gh(x,z)+.12+.18*Math.max(0,d-2));
  }
  const YT0=landingY,YR=YT0+FL*FH,YP=YR+PAR,YB=YP+EXT;
  const FMIN=-Math.max(0,Math.ceil((YT0-(gmin-0.6))/FH-0.02));

  const CW=Acc(),CC=Acc(),CG=Acc();// 본체: 0 석재 외벽 아틀라스, 1 석재 마감, 2 유리
  const aoK=(y,g)=>clamp(0.74+0.26*(y-g)/2.2,0.74,1);
  const vUp=y0=>y=>clamp(0.5+(y-y0)/FH*0.5,0.502,0.998);
  const vGr=y0=>y=>clamp((y-y0)/FH*0.5,0.002,0.498);
  const vGl=y0=>y=>clamp((y-y0)/FH,0.002,0.998);
  // 한 변 조각(a..c)을 높이 ya..yb 로. uf(점) = u
  const piece=(A,a,c,nx,nz,ya0,yc0,ya1,yc1,ua,uc,vf,kk,ga,gc)=>{const V=(x,z,y,u,g)=>[x,y,z,nx,0,nz,u,vf(y),kk*aoK(y,g)];
    quad(A,V(a[0],a[1],ya0,ua,ga),V(c[0],c[1],yc0,uc,gc),V(c[0],c[1],yc1,uc,gc),V(a[0],a[1],ya1,ua,ga));};
  const lerp2=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
  // Photos 1–5 in SNU gallery 3370 face the crossing. Six office bays flank
  // the enclosed link and the box around the lecture-hall glass. Across the
  // building the auditorium walls are blind, with tall blades over the stair.
  const span=smax-smin;
  // The crossing is on the west side of the two long elevations.
  let physicalWindows=0;
  function elevation(a,c,nx,nz,y0,f) {
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.004)return;
    const ux=dx/length,uz=dz/length;
    const long=Math.abs(ux*AX[0]+uz*AX[1])>.90;
    const street=long&&nx<-.5,rear=long&&nx>0.5;
    const splits=[0,length];
    const sa=(sOf(a)-smin)/span,sc=(sOf(c)-smin)/span;
    const breaks=street?[.13,.17,.20,.70,.77]:rear?[.56,.79]:[];
    // Align the six rows of office windows across survey-polygon edge splits.
    if(street&&f>=2)for(let column=1;column<6;column++)breaks.push(.20+column*.50/6);
    for(const fraction of breaks){
      const t=(fraction-sa)/(sc-sa);
      if(t>.002&&t<.998)splits.push(t*length);
    }
    splits.sort((a,b)=>a-b);
    for(let j=1;j<splits.length;j++){
      const x0=splits[j-1],len=splits[j]-x0,where=sa+(sc-sa)*(x0+len/2)/length;
      const theatre=street&&where>.77,link=street&&where>=.70&&where<=.77;
      const louver=rear&&where>.56&&where<.79;
      const office=street&&where>=.20&&where<.70&&f>=2;
      const slit=street&&where>.13&&where<.17&&f>=2;
      const blind=rear&&!louver&&f>=2||street&&where<.20&&!slit&&f>1;
      const glazed=theatre||link||louver||f<=1;
      const count=blind||office||slit?1:Math.max(1,Math.round(len/(louver?.61:theatre&&f>=2?1.12:street&&f<2?2.30:glazed?1.54:3.35)));
      const pitch=len/count;
      for(let k=0;k<count;k++){
        const ySet=theatre?(f>=2?.68:-2.85):f===0?(street&&!link?-2.65:glazed?-1.75:-.5):link?-1.05:louver?-.32:0;
        const left=x0+k*pitch;
        const emit=(kind,points,normal)=>{
          const glass=kind==="glass",frame=kind==="frame";
          const normalX=ux*normal[0]+nx*normal[2],normalZ=uz*normal[0]+nz*normal[2];
          const v=points.map(([x,y,z])=>{
            const wx=a[0]+ux*(left+x)+nx*(z+ySet),wz=a[1]+uz*(left+x)+nz*(z+ySet);
            const u=glass?.18+.44*x/pitch:(left+x)/1.70;
            const tv=glass?.23+.47*y/FH:(f*FH+y)/1.7;
            const color=frame?(louver?.85:.25):kind==="reveal"?.78:
              (theatre||link)&&kind==="wall"?.22:1;
            return [wx,y+y0,wz,normalX,normal[1],normalZ,u,tv,color];
          });
          quad(glass?CG:CC,...v);
        };
        if(blind||pitch<.4||f<0){
          emit("wall",[[0,0,0],[pitch,0,0],[pitch,FH,0],[0,FH,0]],[0,0,1]);continue;
        }
        const ww=glazed?pitch-.065:slit?pitch*.74:pitch*.55;
        const o={left:(pitch-ww)/2,right:(pitch+ww)/2,
          bottom:glazed?(f===0?.05:louver?.035:street&&f===1&&!theatre?.78:.11):1.06,top:FH-(glazed?(louver?.035:.15):.78),
          depth:louver?.47:glazed?.20:.31,frame:glazed?.05:.067,
          verticals:glazed?[]:[.49],horizontals:!glazed?[.38]:[],sillProjection:glazed?0:.07};
        FacadeOpening.surround(emit,pitch,FH,o);
        FacadeOpening.write(emit,o);physicalWindows++;
        if(louver){
          const q=[a[0]+ux*(left+.03)+nx*.02,a[1]+uz*(left+.03)+nz*.02];
          box(CC,q,y0,.09,FH,.52,Math.atan2(uz,ux),.9);
        }
      }
      // Gallery 3370 and the Aug 2026 crossing view show the lecture hall
      // cantilevered above two storeys. The dark surround has a visible underside.
      if(theatre&&f>=2){
        const ry=Math.atan2(uz,ux),mid=x0+len/2;
        const at=(x,d)=>[a[0]+ux*x+nx*d,a[1]+uz*x+nz*d];
        if(f===2)box(CC,at(mid,-.15),y0-.34,len,.68,5.48,ry,.53,true);
        if(f===FL-1){
          box(CC,at(mid,.36),YR-.10,len,YB-YR,.32,ry,.32,true);
          box(CC,at(mid,.75),YB-.58,len,.58,3.68,ry,.61,true);
        }
        for(const x of [x0,x0+len]){
          const t=sa+(sc-sa)*x/length;
          if(Math.abs(t-.77)>.005&&Math.abs(t-1)>.025)continue;
          box(CC,at(x,1.06),y0,.56,FH+(f===FL-1?YB-YR:0),3.06,ry,.59,true);
        }
      }
      if(street&&!theatre&&!link&&f===1){
        const q=[a[0]+ux*(x0+len/2)-nx*1.35,a[1]+uz*(x0+len/2)-nz*1.35];
        box(CC,q,y0-.10,len,.74,2.85,Math.atan2(uz,ux),.93,true);
      }
      if(f===0&&len>1){
        // Close both reveals and the soffit at the recessed glazed ground floor.
        const offset=theatre?2.85:street&&!link?2.65:1.75;
        const q=[a[0]+ux*(x0+len/2)-nx*offset/2,a[1]+uz*(x0+len/2)-nz*offset/2];
        box(CC,q,y0+FH-.17,len,.17,offset,Math.atan2(uz,ux),.85,true);
        if(street||rear)for(let pi=0,npi=Math.max(1,Math.round(len/6));pi<npi;pi++){
          const x=x0+len*(pi+.5)/npi;box(CC,[a[0]+ux*x-nx*.27,a[1]+uz*x-nz*.27],y0,.34,FH,.46,Math.atan2(uz,ux),.78);
        }
      }
    }
  }


  let nWin=0;
  for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];const [nx,nz,L]=nOut(a,c);
    // 유리 경계에서 나누기
    const fa=fG(a),fc=fG(c);const cuts=[0];if((fa<0&&fc>0)||(fa>0&&fc<0))cuts.push(fa/(fa-fc));cuts.push(1);
    const U=Math.max(1,Math.round(L/BAY)),short=L<4.5;
    for(let k=0;k+1<cuts.length;k++){const t0=cuts[k],t1=cuts[k+1];const A0=lerp2(a,c,t0),C0=lerp2(a,c,t1);const glassSide=fG(lerp2(a,c,(t0+t1)/2))>0;
      const ga=gh(A0[0],A0[1]),gc=gh(C0[0],C0[1]);
      const isEnt=i===ent;
      for(let f=FMIN;f<FL;f++){const y0=YT0+f*FH,y1=y0+FH;const a0=Math.max(y0,ga-0.6),c0=Math.max(y0,gc-0.6);if(a0>=y1-0.05&&c0>=y1-0.05)continue;
        const ya=Math.min(a0,y1),yc=Math.min(c0,y1);
        if(f>=0&&ya<=y0+.01&&yc<=y0+.01){elevation(A0,C0,nx,nz,y0,f);continue;}
        if(glassSide&&nx<-.5&&f<0){piece(CC,A0,C0,nx,nz,ya,yc,y1,y1,t0*L/2,t1*L/2,y=>y/2,.45,ga,gc);}
        else if(glassSide||(isEnt&&f===0)){const uu=L/1.5;piece(CG,A0,C0,nx,nz,ya,yc,y1,y1,t0*uu,t1*uu,vGl(y0),glassSide?1:1.75,y0,y0);}// 입구 로비 유리는 안쪽이 밝게 비치게 조금 밝힘
        else if(short){piece(CW,A0,C0,nx,nz,ya,yc,y1,y1,0.02,0.12,f<=0?vGr(y0):vUp(y0),0.97,f<=0?Math.min(ga,gc):y0,f<=0?Math.min(ga,gc):y0);}
        else{piece(CW,A0,C0,nx,nz,ya,yc,y1,y1,t0*U,t1*U,f<=0?vGr(y0):vUp(y0),f<=0?0.96:1,f<=0?Math.min(ga,gc):y0,f<=0?Math.min(ga,gc):y0);if(f>=0)nWin+=Math.round((t1-t0)*U);}}
      // 파라펫: 석재 쪽은 YR..YP(석재 마감), 유리 상자는 YR..YB(짙은 띠: 유리 텍스처 아래 띠)
      if(glassSide){const uu=L/1.5;piece(CG,A0,C0,nx,nz,YR,YR,YB,YB,t0*uu,t1*uu,()=>0.94,0.9,YR,YR);}
      else{const V=(P,y,u)=>[P[0],y,P[1],nx,0,nz,u/4,y/4,0.96];quad(CC,V(A0,YR,t0*L),V(C0,YR,t1*L),V(C0,YP,t1*L),V(A0,YP,t0*L));}
      // 갓돌(석재 쪽만, 유리 상자는 금속 갓 = 석재 마감 어둡게)
      const yTop=glassSide?YB:YP;const ry=Math.atan2(C0[1]-A0[1],C0[0]-A0[0]);const Lp=Math.hypot(C0[0]-A0[0],C0[1]-A0[1]);
      if(Lp>0.05)box(CC,[(A0[0]+C0[0])/2-nx*0.15,(A0[1]+C0[1])/2-nz*0.15],yTop,Lp+0.12,0.12,0.42,ry,glassSide?0.55:1);
      // 파라펫 안쪽 면
      {const I0=[A0[0]-nx*0.35,A0[1]-nz*0.35],I1=[C0[0]-nx*0.35,C0[1]-nz*0.35];const yb0=glassSide?YB-0.9:YR+0.1;
        quad(CC,[I0[0],yb0,I0[1],-nx,0,-nz,0,yb0/4,0.78],[I1[0],yb0,I1[1],-nx,0,-nz,Lp/4,yb0/4,0.78],[I1[0],yTop,I1[1],-nx,0,-nz,Lp/4,yTop/4,0.78],[I0[0],yTop,I0[1],-nx,0,-nz,0,yTop/4,0.78]);}
    }}
  // 지붕: 석재 쪽 YR+0.1, 유리 상자 YB-0.9
  const pS=clipPoly(p,fG),pGl=clipPoly(p,v=>-fG(v));
  const roof=(poly,y,kk)=>{if(poly.length<3)return;const ix=T.ShapeUtils.triangulateShape(poly.map(v=>new T.Vector2(v[0],v[1])),[]);for(const [i,j,k] of ix){const P=v=>[v[0],y,v[1],0,1,0,v[0]/4,v[1]/4,kk];tri(CC,P(poly[i]),P(poly[j]),P(poly[k]));}};
  roof(pS,YR+0.1,0.62);roof(pGl,YB-0.9,0.5);
  // 유리 상자가 석재 지붕 위로 솟은 면(경계선 위 YR..YB, 석재 쪽을 봄)
  {const pts=[];for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n],fa=fG(a),fc=fG(c);if((fa<0&&fc>0)||(fa>0&&fc<0))pts.push(lerp2(a,c,fa/(fa-fc)));else if(fa===0)pts.push(a);}
    if(pts.length>=2){const tOf=v=>-(v[0]-CX)*AX[1]+(v[1]-CZ)*AX[0];pts.sort((u,v)=>tOf(u)-tOf(v));
      for(let k=0;k+1<pts.length;k+=2){const P0=pts[k],P1=pts[k+1];const L=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]);const nx=-AX[0],nz=-AX[1];const uu=L/1.5;
        // 경계가 건물 안쪽을 지나는 구간만(가운데 점이 안)
        if(!pip((P0[0]+P1[0])/2-AX[0]*0.5,(P0[1]+P1[1])/2-AX[1]*0.5,p))continue;
        piece(CG,P0,P1,nx,nz,YR+0.1,YR+0.1,YB,YB,0,uu,()=>0.94,0.85,YR,YR);
        quad(CC,[P0[0],YB,P0[1],0,1,0,0,0,0.6],[P1[0],YB,P1[1],0,1,0,1,0,0.6],[P1[0]+AX[0]*0.4,YB,P1[1]+AX[1]*0.4,0,1,0,1,0.1,0.6],[P0[0]+AX[0]*0.4,YB,P0[1]+AX[1]*0.4,0,1,0,0,0.1,0.6]);}}}

  /* 세부(시야 거리 밖에서만 숨김): 캐노피, 앞마당 포장과 계단, 글자, 옥상 설비, 유리 상자 세로 핀 */
  const XC=Acc(),XG=Acc(),XS=Acc();
  const EU=[(EC[0]-EA[0])/EL,(EC[1]-EA[1])/EL],ery=Math.atan2(EU[1],EU[0]);
  const atEntry=(along,out)=>[EM[0]+EU[0]*along+ENX*out,EM[1]+EU[1]*along+ENZ*out];
  const stairW=5.5,landing=2.25,run=6;
  box(XC,atEntry(0,.60),YT0-.24,stairW,.24,3.3,ery,.88);
  const bottom=gh(...atEntry(0,landing+run)),rise=Math.max(.25,YT0-bottom);
  const steps=Math.max(2,Math.round(rise/.16)),tread=run/steps;
  for(let step=0;step<steps;step++){
    const d=landing+(step+.5)*tread,y=YT0-(step+1)*rise/steps;
    box(XC,atEntry(0,d),y-.23,stairW,.23,tread+.018,ery,.86);
    for(const side of [-1,1])box(XC,atEntry(side*(stairW/2+.12),d),y-.21,.24,.60,tread+.018,ery,.78);
  }
  // Continue the entrance paving to the public footway. A coarse DEM slopes
  // behind the kerb here, so tessellate and drape the paving on the walk surface.
  const approach=(u,d)=>{
    const [x,z]=atEntry(u,d),g=gh(x,z),surface=window.Roads?.surfaceH?.(x,z);
    return [x,Math.max(g,Number.isFinite(surface)?surface:g)+.085,z,0,1,0,u/3,d/3,.85];
  };
  for(let d=landing+run;d<24;d+=1){
    for(let u=-3;u<3;u+=1)quad(XC,approach(u,d),approach(u+1,d),approach(u+1,d+1),approach(u,d+1));
    const q=atEntry(0,d+1);if(window.Roads?.isRoad?.(...q))break;
  }
  // The office roof projects in front of a dark recess. Slender steel posts
  // carry its outer edge. The adjoining glass hall has its own deeper frame.
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],[nx,nz,L]=nOut(a,c),sa=(sOf(a)-smin)/span,sc=(sOf(c)-smin)/span;
    if(nx>-.50||Math.abs(sa-sc)<.015)continue;
    const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    const faceAt=(t,d)=>{
      const v=lerp2(a,c,(t-sa)/(sc-sa));return [v[0]+nx*d,v[1]+nz*d];
    };
    const l=Math.max(.18,Math.min(sa,sc)),r=Math.min(.70,Math.max(sa,sc));if(l>=r)continue;
    const len=L*(r-l)/Math.abs(sc-sa);
    box(XC,faceAt((l+r)/2,.36),YP+.68,len,.30,2.12,ry,.94,true);
    box(XC,faceAt((l+r)/2,-.69),YP-.08,len,.79,.15,ry,.34);
    const posts=Math.max(1,Math.round(len/2.3));
    for(let j=0;j<posts;j++)box(XC,faceAt(l+(j+.5)*(r-l)/posts,.97),YP,.10,.68,.12,ry,.43);
  }
  // The gallery close-up places the blue name and pale-blue number together
  // above the last office bays, just below the upper overhang.
  const signAt=smin+.61*span;
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],[nx,nz]=nOut(a,c),sa=sOf(a),sc=sOf(c);
    if(nx>-.50||Math.abs(sc-sa)<8||signAt<Math.min(sa,sc)||signAt>Math.max(sa,sc))continue;
    const m=lerp2(a,c,(signAt-sa)/(sc-sa)),rx=nz,rz=-nx;
    const v=(x,y,u,t)=>[m[0]+nx*.025+rx*x,y,m[1]+nz*.025+rz*x,nx,0,nz,u,t,1];
    quad(XS,v(-3.65,YR-.68,0,0),v(3.65,YR-.68,1,0),v(3.65,YR+.46,1,1),v(-3.65,YR+.46,0,1));
    break;
  }
  // 유리 상자 세로 핀(짙은 금속, 1.5m 마다, 15cm 내밂): 유리 쪽 변
  let nFin=0;
  for(let i=0;i<n;i++){const a=p[i],c=p[(i+1)%n];const [nx,nz,L]=nOut(a,c);if(L<4)continue;const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const cnt=Math.floor(L/1.5);
    for(let k=1;k<cnt;k++){const t=k*1.5/L;const P=lerp2(a,c,t);if(fG(P)<0.2||nx<-.45)continue;const g0=gh(P[0],P[1]);
      box(XC,[P[0]+nx*0.09,P[1]+nz*0.09],Math.max(YT0-0.2,g0-0.3),0.09,YB-Math.max(YT0-0.2,g0-0.3),0.18,ry,0.38);nFin++;}}
  // 옥상(석재 쪽): 계단실 겸 기계실, 루버 가림벽 상자, 실외기, 태양광 줄
  const RY=YR+0.1;const roofSpots=[];
  {const xs=pS.map(v=>v[0]),zs=pS.map(v=>v[1]);const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);sd=2233;
    const ins=(x,z,r)=>{if(!pip(x,z,pS))return false;for(let i=0;i<pS.length;i++){const A=pS[i],B=pS[(i+1)%pS.length];const dx=B[0]-A[0],dz=B[1]-A[1],L2=dx*dx+dz*dz||1;const t=clamp(((x-A[0])*dx+(z-A[1])*dz)/L2,0,1);if(Math.hypot(A[0]+dx*t-x,A[1]+dz*t-z)<r+1.4)return false;}return true;};
    const tryPut=r=>{for(let k=0;k<80;k++){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);if(!ins(x,z,r))continue;if(roofSpots.some(s2=>Math.hypot(s2[0]-x,s2[1]-z)<s2[2]+r+0.8))continue;roofSpots.push([x,z,r]);return [x,z];}return null;};
    const ry0=Math.atan2(AX[1],AX[0]);
    {const v=tryPut(4.2);if(v){box(XC,v,RY,7.2,3.4,4.8,ry0,0.94);box(XC,v,RY+3.4,7.5,0.18,5.1,ry0,0.7);}}
    {const v=tryPut(3.6);if(v){// 루버 가림벽: 석재 틀 + 유리 텍스처 아래 띠(짙은 루버 느낌)
      box(XC,v,RY,6.0,2.2,4.0,ry0,0.72);}}
    for(let k=0;k<4;k++){const v=tryPut(1.6);if(!v)break;for(let j=-1;j<=1;j++)box(XC,[v[0]+Math.cos(ry0)*j*1.15,v[1]+Math.sin(ry0)*j*1.15],RY,0.95,0.9,0.7,ry0,0.84);}
    // 태양광: 남쪽으로 기운 패널 줄(유리 텍스처 짙은 띠 v 0.9~1)
    for(let k=0;k<3;k++){const v=tryPut(2.6);if(!v)break;const w=5.0,d=1.6,h0=0.4,h1=1.1;const cs=Math.cos(ry0),sn=Math.sin(ry0);
      const P=(lx,lz,y)=>[v[0]+lx*cs-lz*sn,y,v[1]+lx*sn+lz*cs];const a=P(-w/2,-d/2,RY+h1),c=P(w/2,-d/2,RY+h1),e=P(w/2,d/2,RY+h0),f=P(-w/2,d/2,RY+h0);
      quad(XG,[...a,0,1,0,0,0.9,0.8],[...c,0,1,0,3,0.9,0.8],[...e,0,1,0,3,0.99,0.8],[...f,0,1,0,0,0.99,0.8]);
      box(XC,[(a[0]+e[0])/2,(a[2]+e[2])/2],RY,w*0.9,h0,0.12,ry0,0.6);}}

  /* 재질, 메시 */
  const S=MOBILE?256:512;
  const MW=addFill(new T.MeshLambertMaterial({color:"#ffffff",map:facadeAtlas(S,false),vertexColors:true,emissive:0xffd59a,emissiveMap:facadeAtlas(128,true),emissiveIntensity:0}),"w");
  const MC=addFill(new T.MeshLambertMaterial({color:"#ffffff",map:stoneTex(),vertexColors:true}),"c");
  const MG=addFill(new T.MeshPhongMaterial({color:"#ffffff",map:glassTex(false),vertexColors:true,specular:0x6a7a88,shininess:70,emissive:0xffd59a,emissiveMap:glassTex(true),emissiveIntensity:0}),"g");
  const MS=new T.MeshLambertMaterial({map:signTex(),transparent:true,alphaTest:0.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const geo=toGeo([[CW,0],[CC,1],[CG,2]]);
  if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MW,MC,MG];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.woosuk=1;m.updateMatrixWorld(true);
  const det=new T.Mesh(toGeo([[XC,0],[XG,1],[XS,2]]),[MC,MG,MS]);det.name="woosuk-detail";det.castShadow=true;det.receiveShadow=true;m.add(det);

  b.fl=FL;b.h=YB-YT0;b.ground=gmin;b.top=YB;b.H=YB-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  b.woosuk={YT0,YR};

  /* 매 0.3초: 세부 거리 숨김, 밤 창문, 채움빛 */
  const NEAR=MOBILE?450:700;let hemi=null;
  const tick=()=>{try{const c=G.camera.position,d=Math.hypot(c.x-CX,c.z-CZ);det.visible=d<NEAR&&m.visible&&!b.collapsed;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;MW.emissiveIntensity=e*1.1;MG.emissiveIntensity=e*0.85;
    if(!hemi)G.scene.traverse(o=>{if(o.isHemisphereLight&&!hemi)hemi=o;});
    if(hemi){const fk=(window.BUILDINGS&&BUILDINGS.fillK)||1.4;U_FILL.value.copy(hemi.color).lerp(hemi.groundColor,0.35).multiplyScalar(hemi.intensity*fk);}
    API.stats.draws=(m.visible?3:0)+(det.visible?3:0);}catch(err){}};
  setInterval(tick,300);tick();
  API.mesh=m;API.detail=det;
  API.stats=Object.assign(API.stats,{YT0:+YT0.toFixed(2),lower:-FMIN,YR:+YR.toFixed(2),ground:[+gmin.toFixed(2),+gmax.toFixed(2)],ent,entMid:[+EM[0].toFixed(1),+EM[1].toFixed(1)],
    axis:[+AX[0].toFixed(2),+AX[1].toFixed(2)],glassLen:GLASS_LEN,windows:nWin+physicalWindows,fins:nFin,roofKit:roofSpots.length,tris:(geo.attributes.position.count+det.geometry.attributes.position.count)/3,tex:S});
  API.ready=true;console.log("[WS]",JSON.stringify(API.stats));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=()=>{try{build();}catch(e){console.warn("[WS]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
