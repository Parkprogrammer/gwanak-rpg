/* pavilion.js — 관악산 산속 정자 (2026-11-29, 정자 스레드)
   사용자: "그리고 관악산 안에 있는 건물은 정자야. 에셋 활용해서 정자로 잘 넣어 놓자."
   대상(campus.json 건물 중 자동 선택, pick()): 캠퍼스 밖(in=false), 동 번호 없음, 이름 없음(또는 이름이 정자, 쉼터 꼴), 넓이 450㎡ 이하,
     가운데가 OSM 숲 면(wood, forest, scrub) 안, 해발 높은 곳(높이 격자 120 이상), 절, 주거지, 학교, 공업지 면 밖, 절(POI) 40m, 화장실(POI) 15m 밖.
     2026-11-29 기준 2동: 신림동 쪽 관악산 서쪽 숲 비탈의 이름 없는 building=public 두 동(x -1048 z 95, x -1121 z 46).
     뺀 것: 성주암 두 동, 보덕사 한 동(절 면), 관악산119구조대(이름), 식물원 입구, 관악산 입구 화장실(OSM toilets), 기상관측소(47),
     지진관측소(48), 전파천문대(48-1)(동 번호, 전용 시설). 등산로 쉼터(약수정, 파고다쉼터, 정자 점)는 real-details.js 가 이미 정자를 놓는다.
   모양: nature-kit.js K.pavilion(호수공원 자하정에서 뽑은 공통 모델). 외곽선 크기, 비율로 고른다:
     넓이 50㎡ 미만은 사각정(모임지붕), 긴 변/짧은 변 1.3 넘으면 긴 사각정(우진각 지붕, 여러 칸), 150㎡ 이상은 팔각정, 그 밖은 육각정.
     정자는 외곽선 안에(처마 끝까지) 들어가게 줄이고, 방향은 외곽선 축에 맞춰 가까운 등산로 쪽을 앞으로 한다.
     단청(기둥머리, 창방 머리초 점), 마루(널판), 마루로 오르는 돌계단, 돌 기단(석축 옹벽, 갓돌, 앞 돌계단), 가끔 현판(지어낸 이름, 실제 이름 아님).
   지형: garden.js 처럼 본문 start() 전에 높이 격자에서 기단이 걸치는 칸 꼭짓점(정자마다 12개쯤)만 평균 높이 쪽으로 75% 고른다.
     남은 기울기(또는 고르기를 못 했을 때의 비탈)는 석축 기단(옹벽, 갓돌, 앞 돌계단)이 받친다.
   충돌: b.p 를 기둥 네모들(얇은 통로로 이은 한 다각형, 짝홀 규칙이라 통로는 막지 않음)로 바꿔 기둥만 막고 마루 안으로 들어갈 수 있다.
     걷는 높이는 Roads.lift 를 감싸 기단, 계단, 마루 위를 딛게 한다. 배치용 G.buildingAt(x,z,pad>0)은 기단 자리를 계속 건물로 알려 나무가 안 들어오게.
     b.mesh 는 보이지 않는 재질로 남겨 클릭, 건물 카드, 부수기 판정을 유지한다(kyujanggak.js 와 같은 방식).
   앉기: 기단 위에서 E → 정자 카드(15분 쉬기, 체력), 쉬면 몸짓 '앉기'(emote-wheel.js) 자세. 하루 한 번 작은 경험치.
   그리기 호출: 모든 정자, 기단, 현판을 메시 하나로(정점색 + 현판 글자 아틀라스). 데스크톱 700m, 휴대폰 450m 밖이면 숨김. 그림자는 품질 '낮음'에서 끔.
   ?pavilion=0 끄기(원래 상자 건물). API: window.Pavilion = { ready, off, stats, list, pick(D), plan(t,D), opts(pl,PY), pillarPoly(pillars,r), owns(b), surf(x,z) }
   Node 테스트: node tests/pavilionnode.js */
(function(){
"use strict";
const WIN=typeof window!=="undefined"?window:globalThis;
const QS=new URLSearchParams((WIN.location&&WIN.location.search)||"");
const API=WIN.Pavilion={ready:false,off:QS.get("pavilion")==="0",stats:{},list:[]};

/* ───────── 1) 대상 고르기, 배치 계산 (순수 함수, Node 테스트) ───────── */
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(a/2);};
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// campus.json 높이 격자 값(본문 hAt 과 같은 쌍선형, BASE 빼지 않음)
function hm(D,x,z){const [X0,Z0,X1,Z1]=D.bounds,N=D.hm.n,V=D.hm.v;const u=clamp((x-X0)/(X1-X0),0,1)*(N-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(N-1);
  const c=Math.min(N-2,Math.floor(u)),r=Math.min(N-2,Math.floor(v)),fu=u-c,fv=v-r;return V[r*N+c]*(1-fu)*(1-fv)+V[r*N+c+1]*fu*(1-fv)+V[(r+1)*N+c]*(1-fu)*fv+V[(r+1)*N+c+1]*fu*fv;}
// 외곽선의 축(가장 긴 변 방향) 기준 상자: 가운데, 축 각도, 긴 변 L, 짧은 변 W
function obb(p){let bi=0,bl=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];const L=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);if(L>bl){bl=L;bi=i;}}
  const a=p[bi],q=p[(bi+1)%p.length],ang=Math.atan2(q[1]-a[1],q[0]-a[0]),ux=Math.cos(ang),uz=Math.sin(ang);
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const r of p){const u=r[0]*ux+r[1]*uz,v=-r[0]*uz+r[1]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const cu=(u0+u1)/2,cv=(v0+v1)/2;const c=[cu*ux-cv*uz,cu*uz+cv*ux];const du=u1-u0,dv=v1-v0;
  return du>=dv?{c,ang,L:du,W:dv}:{c,ang:ang+Math.PI/2,L:dv,W:du};}
const WOOD=/^(wood|forest|scrub)$/,NOGO=/^(place_of_worship|religious|residential|school|industrial|government|university|kindergarten|parking|garden|park)$/;
const NAME_OK=/정자|쉼터|pavilion|gazebo|shelter/i;
const MAX_AREA=450,MIN_ELEV=120;
// 대상과, 산속에 있지만 뺀 것(이유)을 함께 돌려준다
function scan(D){const T_=[],X_=[];const woods=(D.a||[]).filter(a=>WOOD.test(a.t)),nogo=(D.a||[]).filter(a=>NOGO.test(a.t));
  const pois=(D.poi||[]).filter(q=>q.c&&/^(place_of_worship|toilets)$/.test(q.t));
  (D.b||[]).forEach((b,i)=>{if(!b.p||b.p.length<3)return;const c=cen(b.p),A=area(b.p),el=hm(D,c[0],c[1]);const inW=woods.some(a=>pip(c[0],c[1],a.p));
    const mountain=inW||el>=MIN_ELEV&&!b.in;if(!mountain||b.in)return;// 산속(숲 면 또는 높은 곳), 캠퍼스 밖만 본다
    const why=[];if(b.d)why.push("동 번호 "+b.d);if(b.n&&!NAME_OK.test(b.n))why.push("이름 "+b.n);if(A>MAX_AREA)why.push("넓이 "+Math.round(A));/*i18n-skip*/
    if(!inW)why.push("숲 면 밖");if(el<MIN_ELEV)why.push("낮은 곳 "+Math.round(el));/*i18n-skip*/
    const ng=nogo.find(a=>pip(c[0],c[1],a.p));if(ng)why.push("면 "+ng.t+(ng.n?" "+ng.n:""));/*i18n-skip*/
    const pq=pois.find(q=>Math.hypot(q.c[0]-c[0],q.c[1]-c[1])<(q.t==="toilets"?15:40));if(pq)why.push("POI "+pq.t+(pq.n?" "+pq.n:""));/*i18n-skip*/
    const o=obb(b.p);const rec={i,c:[+c[0].toFixed(1),+c[1].toFixed(1)],p:b.p,area:Math.round(A),el:Math.round(el),L:+o.L.toFixed(1),W:+o.W.toFixed(1),ang:o.ang,oc:o.c,name:b.n||""};
    if(why.length){rec.why=why.join(", ");X_.push(rec);}else T_.push(rec);});
  return {targets:T_,excluded:X_};}
const pick=D=>scan(D).targets;
// 지어낸 현판 이름(실제 이름이 확인된 정자는 없음). 정자마다 해시로 고르고, 절반쯤만 현판을 단다
const NAMES=[["청람정","Cheongnamjeong"],["송운정","Songunjeong"],["관풍정","Gwanpungjeong"],["망월정","Mangwoljeong"],["솔바람정","Solbaramjeong"]];/*i18n-skip*/
const hashI=(a,b)=>{let h=(Math.round(a*10)*73856093)^(Math.round(b*10)*19349663);h=(h^(h>>>13))*1274126177;return (h^(h>>>16))>>>0;};
// 배치: 모양(kind), 크기, 앞 방향(외곽선 축 4방향 중 가까운 길 쪽), 기단 모서리(로컬 u 앞, v 옆)
function plan(t,D){const c=t.oc||t.c;let kind,n=0,R=0,hu=0,hv=0;const asp=t.L/Math.max(0.1,t.W);
  // 앞 방향: 70m 안 가장 가까운 오솔길, 계단, 산길 점. 없으면 내리막
  let best=null;for(const r of (D&&D.r)||[]){if(!r.p||!/path|footway|steps|track/.test(r.t))continue;for(let k=0;k<r.p.length-1;k++){const a=r.p[k],b=r.p[k+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1;
    const s=clamp(((c[0]-a[0])*dx+(c[1]-a[1])*dz)/l2,0,1),qx=a[0]+dx*s,qz=a[1]+dz*s,d=Math.hypot(qx-c[0],qz-c[1]);if(d<70&&(!best||d<best[0]))best=[d,qx,qz];}}
  let want;if(best&&best[0]>0.5)want=Math.atan2(best[2]-c[1],best[1]-c[0]);else if(D&&D.hm){const e=2;want=Math.atan2(-(hm(D,c[0],c[1]+e)-hm(D,c[0],c[1]-e)),-(hm(D,c[0]+e,c[1])-hm(D,c[0]-e,c[1])));}else want=t.ang;
  const A=t.area,long=A>=50&&asp>1.3;// 긴 사각정은 긴 변이 앞을 본다(앞 방향은 긴 축에 수직인 두 방향 중 하나)
  let ry=t.ang,bd=9;for(let k=0;k<4;k++){if(long&&k%2===0)continue;const a=t.ang+k*Math.PI/2,d=Math.abs(Math.atan2(Math.sin(a-want),Math.cos(a-want)));if(d<bd){bd=d;ry=a;}}
  if(A<50){kind="rect";hu=hv=clamp(Math.min(t.L,t.W)*0.33,1.5,2.4);}
  else if(long){kind="rect";hu=clamp(t.W*0.31,1.6,7.2);hv=clamp(t.L*0.31,1.6,7.2);}
  else{kind="poly";n=A>=150?8:6;R=clamp(t.W*0.34,2.4,5.4);}
  const span=kind==="poly"?R:Math.min(hu,hv);
  const rs=Math.pow(Math.max(1,span/(kind==="poly"?2.9:2.2)),0.8),pk=clamp(rs*0.85,1,1.7),colH=clamp(2.35+span*0.16,2.55,3.3);
  const M=1.3;// 기단 여유
  let plinth;if(kind==="poly"){const st=2*Math.PI/n,Rp=((R+0.25)*Math.cos(st/2)+M)/Math.cos(st/2);plinth=[];for(let k=0;k<n;k++){const a=st/2+k*st;plinth.push([Math.cos(a)*Rp,Math.sin(a)*Rp]);}}
  else plinth=[[hu+0.25+M,-(hv+0.25+M)],[hu+0.25+M,hv+0.25+M],[-(hu+0.25+M),hv+0.25+M],[-(hu+0.25+M),-(hv+0.25+M)]];
  const h=hashI(c[0],c[1]);const name=NAMES[h%NAMES.length];const plaque=(h>>>4)%2===0;
  return {kind,n,R,hu,hv,ry,cx:c[0],cz:c[1],rs,pk,colH,plinth,plinthFront:kind==="poly"?Math.hypot(plinth[0][0],plinth[0][1])*Math.cos(Math.PI/n):hu+0.25+M,name:plaque?name:null,eave:kind==="poly"?R+1.3*rs:Math.max(hu,hv)+1.55*rs};}
// K.pavilion 에 넘길 값(PY = 기단 윗면 높이)
function opts(pl,PY){const FY=PY+0.45;const o={x:pl.cx,z:pl.cz,y:FY,ry:pl.ry,rs:pl.rs,pk:pl.pk,colH:pl.colH,floor:true,dancheong:true,stepTo:PY,stepW:pl.kind==="poly"?Math.min(2.4,pl.R*0.7):Math.min(2.6,pl.hv*0.6)};
  if(pl.kind==="poly"){o.n=pl.n;o.R=pl.R;}else o.rect=[pl.hu,pl.hv];return o;}
/* 충돌 다각형: 기둥마다 네모(한 변 2r)를 그리고 다음 기둥으로 갔다가 같은 선으로 되돌아온다.
   짝홀 판정(pip)에서 두 번 지나는 통로 선은 서로 지워져 기둥 네모만 막힌다 */
function pillarPoly(P,r){const sq=p=>[[p[0]-r,p[1]-r],[p[0]+r,p[1]-r],[p[0]+r,p[1]+r],[p[0]-r,p[1]+r],[p[0]-r,p[1]-r]];const out=[];
  for(const p of P)out.push(...sq(p));for(let k=P.length-2;k>=1;k--)out.push([P[k][0]-r,P[k][1]-r]);return out.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)]);}
Object.assign(API,{scan,pick,plan,opts,pillarPoly,obb,pip});
if(API.off||typeof window==="undefined")return;

const I18N=(window.I18N&&window.I18N.L)?window.I18N:{L:k=>k};

/* ───────── 2) 지형: 기단 자리 고르기 (본문 start() 전, garden.js 와 같은 고리) ───────── */
const FLAT_K=0.75;// 평균 쪽으로 75%만 옮긴다(남은 기울기는 석축 기단이 받는다)
function flat(DD){if(!DD||!DD.hm||!DD.bounds||DD.__pavFlat)return false;DD.__pavFlat=1;const [X0,Z0,X1,Z1]=DD.bounds,GN=DD.hm.n,HV=DD.hm.v,CW=(X1-X0)/(GN-1),CH=(Z1-Z0)/(GN-1);const st=[];
  for(const t of pick(DD)){const pl=plan(t,DD);let rp=0;for(const q of pl.plinth)rp=Math.max(rp,Math.hypot(q[0],q[1]));rp+=0.5;
    const c0=Math.floor((pl.cx-rp-X0)/CW),c1=Math.floor((pl.cx+rp-X0)/CW),r0=Math.floor((pl.cz-rp-Z0)/CH),r1=Math.floor((pl.cz+rp-Z0)/CH);const vs=[];
    for(let r=r0;r<=r1+1;r++)for(let c=c0;c<=c1+1;c++){if(r<1||c<1||r>GN-2||c>GN-2)continue;vs.push(r*GN+c);}if(!vs.length)continue;
    let s=0;for(const i of vs)s+=HV[i];const L=Math.round(s/vs.length*10)/10;let mx=0;for(const i of vs){const d=(L-HV[i])*FLAT_K;mx=Math.max(mx,Math.abs(d));HV[i]+=d;}st.push({i:t.i,verts:vs.length,level:L,maxChange:+mx.toFixed(1)});}
  API.stats.flat=st;return true;}
function tryFlat(){try{if(window.__g)return;const DD=(typeof D!=="undefined")?D:null;if(DD&&flat(DD))console.log("[PAVILION] flat",JSON.stringify(API.stats.flat));}catch(e){}}
if(window.fetch){const of=window.fetch;window.fetch=function(u){try{const s=typeof u==="string"?u:(u&&u.url)||"";if(/photos\.json|courses\.json/.test(s))tryFlat();}catch(e){}return of.apply(this,arguments);};}
tryFlat();

/* ───────── 3) 짓기 ───────── */
let TG=null;// 대상(그 게임 자료 기준)
const targetsOf=D=>{if(!TG&&D)TG=pick(D);return TG||[];};
const sameB=(b,t)=>{if(!b||!b.p||b.p.length!==t.p.length)return false;const c=cen(b._pavP||b.p);return Math.hypot(c[0]-t.c[0],c[1]-t.c[1])<1.5;};
API.owns=b=>{if(API.off||!b)return false;const G=window.__g;const DD=(G&&G.D)||((typeof D!=="undefined")?D:null);if(!DD)return false;if(b._pav)return true;return targetsOf(DD).some(t=>sameB(b,t));};
const SITES=[];
API.surf=(x,z)=>{for(const s of SITES){if(Math.abs(x-s.cx)>s.r||Math.abs(z-s.cz)>s.r)continue;const y=s.surf(x,z);if(y!=null)return y;}return null;};
const t0=performance.now();
function boot(){const G=window.__g,T=window.THREE,K=window.NatureKit,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!G.D||!G.B||!T||!K||!K.pavilion)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&el<40000)return setTimeout(boot,400);
  if(!(window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off))&&el<30000)return setTimeout(boot,400);
  const run=()=>{try{build(G,T,K);}catch(e){console.warn("[PAVILION]",e);API.error=String(e&&e.stack||e);API.ready=true;}wireE();};
  if(window.BuildQueue)BuildQueue.add("PAVILION",run,{x:-300,z:1200});else run();}
setTimeout(boot,1200);

function build(G,T,K){const tb=performance.now();
  const R=(window.Roads&&Roads.ready&&!Roads.off)?Roads:null;const gH=(R&&R.groundHeight)?R.groundHeight:G.hAt;
  const LOW=K.LOW,MOBILE=K.MOBILE;const atlas=K.atlas(512,256);const P=K.Buf();
  const HIDE=new T.MeshBasicMaterial({visible:false});
  for(const t of targetsOf(G.D)){const b=G.B.find(o=>sameB(o,t));if(!b)continue;const pl=plan(t,G.D);
    const fx=Math.cos(pl.ry),fz=Math.sin(pl.ry),px=-fz,pz=fx;const Wd=(u,v)=>[pl.cx+fx*u+px*v,pl.cz+fz*u+pz*v];
    const loc=(x,z)=>{const dx=x-pl.cx,dz=z-pl.cz;return [dx*fx+dz*fz,dx*px+dz*pz];};
    const PL=pl.plinth.map(q=>Wd(q[0],q[1]));const inPl=(x,z,pad)=>{if(pip(x,z,PL))return true;if(!pad)return false;const [u,v]=loc(x,z);let m=0;for(const q of pl.plinth)m=Math.max(m,Math.hypot(q[0],q[1]));return Math.hypot(u,v)<m+pad;};
    // 기단 높이: 기단 안 지면 최고점 + 12cm, 옹벽은 지면 최저점 아래 30cm까지
    let hi=-1e9,lo=1e9;for(let u=-1;u<=1;u+=0.25)for(let v=-1;v<=1;v+=0.25){let mu=0,mv=0;for(const q of pl.plinth){mu=Math.max(mu,Math.abs(q[0]));mv=Math.max(mv,Math.abs(q[1]));}const w=Wd(u*mu,v*mv);if(!pip(w[0],w[1],PL)&&Math.abs(u)+Math.abs(v)>0)continue;const y=gH(w[0],w[1]);hi=Math.max(hi,y);lo=Math.min(lo,y);}
    for(const q of PL){const y=gH(q[0],q[1]);hi=Math.max(hi,y);lo=Math.min(lo,y);}
    const PY=hi+0.12;
    /* 기단: 윗면(박석 띠), 갓돌, 옹벽(돌 두 줄) */
    {const n=PL.length;const cy=PY;for(let k=0;k<n;k++){const a=PL[k],c=PL[(k+1)%n];const kk=0.92+0.08*((k*5)%3)/2;triUp(P,[pl.cx,cy,pl.cz],[a[0],cy,a[1]],[c[0],cy,c[1]],[0.72*kk,0.69*kk,0.62*kk]);}
      // 박석(옅은 줄눈): 가운데에서 바깥으로 동심 띠
      for(const f of [0.45,0.72]){for(let k=0;k<n;k++){const a=PL[k],c=PL[(k+1)%n];const A=[pl.cx+(a[0]-pl.cx)*f,cy+0.004,pl.cz+(a[1]-pl.cz)*f],C=[pl.cx+(c[0]-pl.cx)*f,cy+0.004,pl.cz+(c[1]-pl.cz)*f];
        const f2=f+0.025,A2=[pl.cx+(a[0]-pl.cx)*f2,cy+0.004,pl.cz+(a[1]-pl.cz)*f2],C2=[pl.cx+(c[0]-pl.cx)*f2,cy+0.004,pl.cz+(c[1]-pl.cz)*f2];K.quad(P,A,C,C2,A2,[0.55,0.53,0.48]);}}
      for(let k=0;k<n;k++){const a=PL[k],c=PL[(k+1)%n],dx=c[0]-a[0],dz=c[1]-a[1],Lk=Math.hypot(dx,dz),ry=Math.atan2(-dz,dx);const ox=-dz/Lk,oz=dx/Lk;// 바깥 법선(둘레가 반시계면 안쪽일 수 있어 아래에서 고침)
        const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,out=(mx-pl.cx)*ox+(mz-pl.cz)*oz>0?1:-1;
        const NS=Math.max(1,Math.round(Lk/1.15));for(let s=0;s<NS;s++){const t0_=s/NS,t1=(s+1)/NS,ax=a[0]+dx*t0_,az=a[1]+dz*t0_,cx=a[0]+dx*t1,cz=a[1]+dz*t1;
          const g0=Math.min(gH(ax+ox*out*0.4,az+oz*out*0.4),gH(ax,az))-0.3,g1=Math.min(gH(cx+ox*out*0.4,cz+oz*out*0.4),gH(cx,cz))-0.3;
          const ym=(PY-0.08+Math.min(g0,g1))/2;const sh=[0.95,0.86,1.0,0.9][(s+k)%4],sh2=[0.88,1.0,0.84,0.96][(s+k*3)%4];
          const o2=out*0.015;// 옹벽 면을 기단 끝에 살짝 바깥으로
          K.quad(P,[ax+ox*o2,PY-0.08,az+oz*o2],[cx+ox*o2,PY-0.08,cz+oz*o2],[cx+ox*o2,Math.max(ym,g1),cz+oz*o2],[ax+ox*o2,Math.max(ym,g0),az+oz*o2],[0.62*sh,0.6*sh,0.55*sh]);
          if(ym>Math.min(g0,g1))K.quad(P,[ax+ox*o2,Math.max(ym,g0),az+oz*o2],[cx+ox*o2,Math.max(ym,g1),cz+oz*o2],[cx+ox*o2,g1,cz+oz*o2],[ax+ox*o2,g0,az+oz*o2],[0.56*sh2,0.54*sh2,0.5*sh2]);}
        K.box(P,mx+ox*out*0.05,PY-0.02,mz+oz*out*0.05,Lk+0.12,0.16,0.42,ry,[0.78,0.76,0.7]);}}// 갓돌
    /* 정자 본체 */
    let uv=null;if(pl.name){const nm=pl.name;uv=atlas.draw(240,90,(g,X,Y,w,h)=>{g.fillStyle="#2b2018";g.fillRect(X,Y,w,h);g.strokeStyle="#c9a24a";g.lineWidth=5;g.strokeRect(X+4,Y+4,w-8,h-8);K.text(g,[{t:I18N.L(nm[0],nm[1]),c:"#f0d58a",k:0.62}],X,Y,w,h);});}
    const o=opts(pl,PY);if(uv){o.plaque=uv;o.plaqueK=Math.min(1.8,pl.rs);}
    const pv=K.pavilion(P,o);
    /* 기단 앞 돌계단(지면까지) */
    let stairs=null;{const u0=pl.plinthFront,gf=gH(...Wd(u0+0.8,0)),H=PY-gf;if(H>0.2){const n=Math.max(1,Math.round(H/0.17)),rise=H/n,run=0.32,w=o.stepW+0.6;
      for(let k=0;k<n;k++){const top=PY-(k+1)*rise,hh=top-(gf-0.25);const c=Wd(u0+(k+0.5)*run,0);K.box(P,c[0],top-hh/2,c[1],run+0.02,hh,w,-pl.ry,k%2?[0.6,0.58,0.53]:[0.66,0.64,0.58]);}
      // 계단 옆 볼 돌
      for(const sd of [-1,1]){const a=Wd(u0,sd*(w/2+0.18)),c=Wd(u0+n*run,sd*(w/2+0.18));K.rod(P,[a[0],PY+0.1,a[1]],[c[0],gf+0.15,c[1]],0.16,[0.7,0.68,0.62],true);}
      stairs={u0,n,run,rise,w};}}
    /* 충돌, 높이, 카드 */
    b._pavP=b.p;b._pav=pl;const pr=Math.max(0.28,pv.pr+0.12);b.p=pillarPoly(pv.pillars,pr);
    let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of b.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}b.bb=[x0,z0,x1,z1];
    b.mesh.material=HIDE;b.mesh.castShadow=false;b.mesh.receiveShadow=false;b.mesh.userData.pavilion=1;
    b.ground=PY;b.top=pv.top;b.h=b.H=pv.top-PY;if(b.labelS)b.labelS.position.y=b.top+3;
    const surf=(x,z)=>{if(pv.inFloor(x,z))return pv.floorTop;const [u,v]=loc(x,z);const s=pv.steps;
      if(s&&u>=s.u0&&u<s.u0+s.n*s.run&&Math.abs(v)<=s.w/2){const k=Math.floor((u-s.u0)/s.run);return o.y-(k+1)*s.rise;}
      if(pip(x,z,PL))return PY;
      if(stairs&&u>=stairs.u0&&u<stairs.u0+stairs.n*stairs.run&&Math.abs(v)<=stairs.w/2){const k=Math.floor((u-stairs.u0)/stairs.run);return PY-(k+1)*stairs.rise;}
      return null;};
    let rr=0;for(const q of pl.plinth)rr=Math.max(rr,Math.hypot(q[0],q[1]));
    const site={b,pl,cx:pl.cx,cz:pl.cz,r:rr+(stairs?stairs.n*stairs.run+1:1),PY,FY:o.y,top:pv.top,inPl,inFloor:pv.inFloor,surf,name:pl.name,kind:pl.kind,n:pl.n};SITES.push(site);
    API.list.push({i:t.i,c:t.c,kind:pl.kind==="poly"?(pl.n===8?"팔각정":"육각정"):"사각정",size:pl.kind==="poly"?+(pl.R*2).toFixed(1):[+(pl.hu*2).toFixed(1),+(pl.hv*2).toFixed(1)],
      PY:+PY.toFixed(2),wall:+(PY-lo).toFixed(2),pillars:pv.pillars.length,name:pl.name?pl.name[0]:null,stairs:stairs?stairs.n:0});}
  if(!SITES.length){API.ready=true;API.stats.ms=Math.round(performance.now()-tb);return;}
  /* 메시 하나 */
  const atlasTex=atlas.finish();const mat=K.propsMat(atlasTex);mat.side=T.DoubleSide;mat.customProgramCacheKey=()=>"natkit-props-ds";
  // The pavilion material uses atlas UVs and vertex colour. Its geometry has no animated foliage.
  const mesh=new T.Mesh(FacadeOpening.geometry([[P,0]],true),mat);mesh.name="pavilions";mesh.castShadow=!LOW;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.updateMatrix();G.scene.add(mesh);API.mesh=mesh;
  const FAR=(MOBILE?450:700)+40;const vis=()=>{const c=G.camera&&G.camera.position;if(!c)return;let on=false;for(const s of SITES)if(Math.hypot(c.x-s.cx,c.z-s.cz)<FAR){on=true;break;}mesh.visible=on;};vis();API._vis=setInterval(vis,700);
  /* 걷는 높이 */
  if(R&&Roads.lift&&!Roads.lift._pav){const orig=Roads.lift;const f=function(x,z){const s=API.surf(x,z);if(s==null)return orig.apply(this,arguments);return s-G.hAt(x,z);};for(const k in orig)if(!(k in f))f[k]=orig[k];f._pav=1;Roads.lift=f;}
  /* 배치 질의(pad>0)에는 기단 자리를 건물로 */
  if(G.buildingAt&&!G.buildingAt._pav){const ob=G.buildingAt;const f=function(x,z,pad){const r=ob.apply(this,arguments);if(r||!(pad>0))return r;for(const s of SITES)if(Math.abs(x-s.cx)<s.r+pad&&Math.abs(z-s.cz)<s.r+pad&&s.inPl(x,z,pad))return s.b;return null;};for(const k in ob)if(!(k in f))f[k]=ob[k];f._pav=1;G.buildingAt=f;}
  API.stats=Object.assign(API.stats,{n:SITES.length,list:API.list,verts:P.p.length/3,drawCalls:1,ms:Math.round(performance.now()-tb)});
  API.ready=true;console.log("[PAVILION]",JSON.stringify(API.stats));}
// 위를 보는 삼각형 하나(감김 자동)
function triUp(P,A,B,C,col){const cr=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);const Q=cr>0?[A,B,C]:[A,C,B];const K=window.NatureKit;
  for(const q of Q){P.p.push(q[0],q[1],q[2]);P.n.push(0,1,0);P.c.push(col[0],col[1],col[2]);P.u.push(K.WHITE_UV[0],K.WHITE_UV[1]);P.l.push(0);}}


/* ───────── 4) 앉기(E) ───────── */
function siteAt(x,z){for(const s of SITES){if(Math.abs(x-s.cx)>s.r||Math.abs(z-s.cz)>s.r)continue;if(s.inPl(x,z,0.3))return s;}return null;}
function wireE(){const WX=window.RPGX,G=window.__g;if(!WX||!G){setTimeout(wireE,400);return;}if(WX.interact&&WX.interact._pav)return;
  const P=()=>G.P;let day=-1,did=false;
  const can=()=>{const p=P();return !!(p&&!p.inside&&!p.riding&&SITES.length&&siteAt(p.x,p.z));};
  const xp=(n,w)=>{try{window.RPG._.xp(n,w);}catch(e){}};
  const run=()=>{const p=P(),s=siteAt(p.x,p.z);if(!s)return;const kind=s.kind==="poly"?(s.n===8?I18N.L("팔각정","octagonal pavilion"):I18N.L("육각정","hexagonal pavilion")):I18N.L("사각정","square pavilion");
    const title=s.name?I18N.L(s.name[0],s.name[1]):I18N.L("산속 정자","Mountain pavilion");
    G.cardOpen("⛰️ "+title,kind,`<p>${I18N.L("기와 처마 아래 마루에 바람이 지나간다. 나무 사이로 산 아래 동네가 내려다보인다.","A breeze runs across the wooden floor under the tiled eaves. The town below shows between the trees.")}</p><p class="note">${I18N.L("등산하다 쉬어 가는 정자. 마루에 올라 앉아 쉴 수 있다.","A pavilion where hikers stop for a rest. Step up onto the floor and sit.")}</p>`);
    G.act(I18N.L("마루에 앉아 15분 쉬기","Sit on the floor and rest 15 min"),()=>{G.skipMinutes(15);p.st=Math.max(0,Math.min((window.Vitals?Vitals.stMax:100),(p.st||0)+15));const d=G.dayIdx?G.dayIdx():0;if(d!==day){day=d;did=false;}if(!did){did=true;xp(3,I18N.L("정자에서 쉬기","Rest at a pavilion"));}
      G.closeCard();if(!s.inFloor(p.x,p.z)){p.x=s.cx;p.z=s.cz;}// 마루 위로 올라가 앉는다
      try{if(window.Emote&&Emote.pose)Emote.pose("sit",{hold:true});}catch(e){}G.toast(I18N.L("정자 마루에서 땀을 식혔다. 체력 +15","Cooled off on the pavilion floor. Stamina +15"));try{G.markSide&&G.markSide();}catch(e){}},true);
    G.act(I18N.L("닫기","Close"),()=>G.closeCard());};
  const bi=WX.interact,bh=WX.hint;
  const fi=(...a)=>{if(can()){run();return true;}return bi?bi(...a):undefined;};fi._pav=1;WX.interact=fi;
  WX.hint=(h,...a)=>{if(can())return "<kbd>E</kbd> "+I18N.L("정자에 앉아 쉬기","Sit and rest in the pavilion");return bh?bh(h,...a):undefined;};}
})();
