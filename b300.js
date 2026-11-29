/* 300동 유회진 학술정보관 (b300.js) — 2026-11-29
   index.html 이 campus.json 외곽선으로 만든 b.mesh 를 사진과 공개 자료에 맞춘 절차 모델로 바꿔 쓴다.
   외곽선(b.p), 충돌, 길찾기, 건물 카드, 부수기는 그대로(b.mesh 를 그대로 쓰고 지오메트리, 재질만 바꿈).
   - 근거(project/memory/gwanak-buildings.md 2-3절): 한국건축가협회 월간지 소개(kiramonthly.tistory.com/668, 2020.1):
     설계 이성관(한울건축), 2016.8~2018.11 공사, 지하 1층 지상 6층, 연면적 7,793㎡, 외부 마감 저반사 로이복층유리, 포세린 타일, IPE 나무,
     "타일과 유리가 수직적인 불규칙한 패턴", 고층부는 신공학관 축선을 따르고 상층 매스는 관악산을 가리지 않게 최소화,
     지하 1층~지상 3층이 바깥 길과 단차 없이 이어짐. 사용자 항공 사진(참고만): 짙은 회색 몸통, 1층 나무 띠, 지붕 태양광, 앞쪽 곡면 저층부.
   - 형태: 외곽선을 남북으로 긴 본동(x142~172, z1186~1230, 지면 최저점 + 30m)과 남서쪽 곡면 저층부(지하 1층~지상 3층, 옥상 데크)로 나눔(추정).
   - 재질 1개(MeshStandard, 아틀라스 1024² 캔버스): 짙은 회색 포세린 타일(Higgsfield 생성 tex/b300-tile.jpg) 위 세로 불규칙 유리 틈,
     IPE 나무 루버(tex/b300-wood.jpg), 태양광 패널, 저층부 밝은 패널 + 띠창, 옥상 녹지, 데크. 유리는 Render.envMap 반사 + 프레넬 하늘빛.
     두 JPEG 는 가까이(900m) 올 때 불러와 아틀라스에 그려 넣는다(그 전엔 같은 색의 절차 무늬).
   - 그리기 호출 1(가까이, 멀리 모두). 700m(휴대폰 450m) 밖은 실외기, 난간 기둥만 뺀 판, 1700m 밖 숨김.
   - ?b300=0 이면 아무것도 안 한다(buildings.js 도 이때는 300동을 평소대로 짓는다).
   API: window.B300 = { ready, off, stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B300={ready:false,off:QS.get("b300")==="0",stats:{}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NEAR=MOBILE?450:700,HIDE=1700,LOADR=900,FL=4.2,CELL=9.6;

// 덩어리(campus.json 좌표: x 동쪽, z 남쪽). 외곽선(OSM '유회진학술정보관 (300동)')을 둘로 나눔
const MAIN=[[142.5,1186.4],[157.3,1186.7],[157.5,1193.1],[172.1,1193.2],[171.2,1229.5],[141.9,1229.5],[141.9,1209.8],[142.2,1191.3]];
const POD=[[141.9,1229.5],[161.8,1229.4],[160.5,1245.0],[158.3,1251.6],[155.1,1255.4],[148.4,1257.6],[142.4,1255.0],[140.1,1252.5],[122.7,1250.2],[123.6,1243.7],[134.8,1235.0],[141.9,1219.6]];

/* ───────── 아틀라스(flipY=false, v=0 이 위) ───────── */
const R={fac:[[0,0,0.5,0.25],[0,0.25,0.5,0.5],[0,0.75,0.5,1],[0.5,0.75,1,1]],wood:[0.5,0,0.75,0.25],solar:[0.75,0,1,0.25],
  plain:[0.5,0.25,0.75,0.5],dark:[0.75,0.25,1,0.5],pod:[0,0.5,0.5,0.625],pod2:[0,0.625,0.5,0.75],green:[0.5,0.5,0.75,0.75],deck:[0.75,0.5,1,0.75]};
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
function cv(n){const c=document.createElement("canvas");c.width=c.height=n;return [c,c.getContext("2d")];}
function paint(S,imgs,mg,rg,eg){const k=256/S,px=r=>[r[0]*S,r[1]*S,(r[2]-r[0])*S,(r[3]-r[1])*S];sd=3001;
  const RM=(G_,B_,x,y,w,h)=>{rg.fillStyle=`rgb(0,${G_},${B_})`;rg.fillRect(x*k,y*k,Math.max(1,w*k),Math.max(1,h*k));};
  const fill=(r,c,G_,B_)=>{const [x,y,w,h]=px(r);mg.fillStyle=c;mg.fillRect(x,y,w,h);RM(G_,B_,x,y,w,h);return [x,y,w,h];};
  const noise=(x,y,w,h,a)=>{for(let n=0;n<w*h/60;n++){const v=rnd()<0.5?0:255;mg.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;mg.fillRect(x+rnd()*w,y+rnd()*h,2,2);}};
  const pat=(img,x,y,w,h,tw)=>{const [c2,g2]=cv(Math.max(8,Math.round(tw)));g2.drawImage(img,0,0,c2.width,c2.height);const p=mg.createPattern(c2,"repeat");
    mg.save();mg.translate(x,y);mg.fillStyle=p;mg.fillRect(0,0,w,h);mg.restore();};
  const glass=(x,y,w,h)=>{const gr=mg.createLinearGradient(0,y,0,y+h);const L=30+rnd()*8;gr.addColorStop(0,`hsl(205,20%,${L+9}%)`);gr.addColorStop(1,`hsl(205,20%,${L}%)`);
    mg.fillStyle=gr;mg.fillRect(x,y,w,h);RM(20,205,x,y,w,h);if(rnd()<0.45){mg.fillStyle=`rgba(210,225,238,${0.1+rnd()*0.12})`;mg.fillRect(x,y+h*rnd()*0.4,w,h*(0.2+rnd()*0.4));}
    if(rnd()<0.6){eg.fillStyle=`hsl(${42+rnd()*8},${65+rnd()*20}%,${60+rnd()*20}%)`;eg.fillRect(x*k+0.5,y*k+0.5,Math.max(1,w*k-1),Math.max(1,h*k-1));}};
  // 1) 짙은 회색 포세린 타일 + 세로 불규칙 유리 틈(층 하나 = 칸 하나, 4가지)
  R.fac.forEach((r,fi)=>{const [x,y,w,h]=fill(r,"#3d4043",165,30);
    if(imgs.tile)pat(imgs.tile,x,y,w,h,w*0.55);else{noise(x,y,w,h,0.08);mg.fillStyle="rgba(200,200,200,.25)";for(let i=0;i<11;i++)mg.fillRect(x+i*w/11,y,1,h);mg.fillRect(x,y+h*0.5,w,1);}
    const mpp=w/CELL;let u=rnd()*1.2;const sl=h*0.1;
    while(u<CELL-0.5){const ww=[0.6,0.9,1.2,1.8,2.4][Math.floor(rnd()*5)];if(u+ww>CELL-0.2)break;
      const tall=rnd()<0.75;const y0=tall?y+sl*0.4:y+h*0.35,y1=y+h-sl;glass(x+u*mpp,y0,ww*mpp,y1-y0);
      mg.fillStyle="#22262a";mg.fillRect(x+u*mpp-1,y0-1,ww*mpp+2,2);mg.fillRect(x+u*mpp-1,y0,2,y1-y0);mg.fillRect(x+(u+ww)*mpp-1,y0,2,y1-y0);mg.fillStyle="#565b60";mg.fillRect(x+u*mpp,y1,ww*mpp,2);
      u+=ww+0.6+rnd()*2.4;}
    mg.fillStyle="rgba(0,0,0,.25)";mg.fillRect(x,y+h-2,w,2);});
  // 2) IPE 나무 루버(1층 띠)
  {const [x,y,w,h]=fill(R.wood,"#7a4428",200,0);if(imgs.wood)pat(imgs.wood,x,y,w,h,w);else for(let i=0;i<w;i+=w/24){mg.fillStyle=`hsl(${18+rnd()*8},${45+rnd()*10}%,${26+rnd()*8}%)`;mg.fillRect(x+i,y,w/24-2,h);}}
  // 3) 태양광 패널: 짙은 청색 셀 + 은색 테
  {const [x,y,w,h]=fill(R.solar,"#c9ced3",90,200);const cw=w/6,ch=h/10;for(let j=0;j<10;j++)for(let i=0;i<6;i++){const L=17+rnd()*6;mg.fillStyle=`hsl(222,48%,${L}%)`;mg.fillRect(x+i*cw+1,y+j*ch+1,cw-2,ch-2);RM(45,150,x+i*cw+1,y+j*ch+1,cw-2,ch-2);}}
  {const [x,y,w,h]=fill(R.plain,"#e4e4e0",190,0);noise(x,y,w,h,0.08);}
  {const [x,y,w,h]=fill(R.dark,"#33373a",120,140);noise(x,y,w,h,0.06);}
  // 4) 곡면 저층부: 밝은 회색 패널 띠(아래 40%) + 띠창(위 60%)
  for(const r of [R.pod,R.pod2]){const [x,y,w,h]=fill(r,"#d4d6d5",180,10);noise(x,y,w,h,0.05);const gh=h*0.58;
    for(let i=0;i<12;i++)glass(x+i*w/12,y+2,w/12,gh);for(let i=0;i<=12;i++){mg.fillStyle="#8b9296";mg.fillRect(x+Math.min(w-2,i*w/12),y,2,gh+2);}
    mg.fillStyle="#9aa0a3";mg.fillRect(x,y+gh+2,w,2);mg.fillStyle="#f0f1ef";mg.fillRect(x,y,w,2);if(r===R.pod2){mg.fillStyle="#7a4428";mg.fillRect(x,y+h-6,w,4);}}
  {const [x,y,w,h]=fill(R.green,"#5f8f4a",230,0);for(let n=0;n<900;n++){mg.fillStyle=`hsl(${85+rnd()*30},${30+rnd()*25}%,${25+rnd()*22}%)`;mg.fillRect(x+rnd()*w,y+rnd()*h,3+rnd()*5,3+rnd()*5);}}
  {const [x,y,w,h]=fill(R.deck,"#9a7458",200,0);for(let i=0;i<h;i+=h/16){mg.fillStyle=`rgba(40,20,10,${0.25+rnd()*0.2})`;mg.fillRect(x,y+i,w,1.5);}}}
function atlas(){const S=MOBILE?512:1024;const [mc,mg]=cv(S),[rc,rg]=cv(256),[ec,eg]=cv(256);eg.fillStyle="#000";eg.fillRect(0,0,256,256);
  const mk=(c,srgb)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
  const A={map:mk(mc,true),rm:mk(rc,false),em:mk(ec,true),redraw(imgs){eg.fillStyle="#000";eg.fillRect(0,0,256,256);paint(S,imgs,mg,rg,eg);A.map.needsUpdate=A.rm.needsUpdate=A.em.needsUpdate=true;}};
  A.redraw({});return A;}

/* ───────── 지오메트리 ───────── */
function Acc(){return {pos:[],nor:[],uv:[],col:[]};}
function vtx(A,p,n,u,c){A.pos.push(p[0],p[1],p[2]);A.nor.push(n[0],n[1],n[2]);A.uv.push(u[0],u[1]);A.col.push(c[0],c[1],c[2]);}
function quad4(A,P,n,U,K){const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
  const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];
  if(cx*n[0]+cy*n[1]+cz*n[2]<0){P=[P[0],P[3],P[2],P[1]];U=[U[0],U[3],U[2],U[1]];K=[K[0],K[3],K[2],K[1]];}
  vtx(A,P[0],n,U[0],K[0]);vtx(A,P[1],n,U[1],K[1]);vtx(A,P[2],n,U[2],K[2]);vtx(A,P[0],n,U[0],K[0]);vtx(A,P[2],n,U[2],K[2]);vtx(A,P[3],n,U[3],K[3]);}
const W=[1,1,1];const K4=k=>[k,k,k,k];
// 칸 uv: r 영역의 가로 0~fu, 세로 아래 fv 만큼(위 기준)
const cellUV=(r,fu,fv,mir)=>{const u0=r[0]+0.002,u1=r[0]+(r[2]-r[0])*fu-0.002,vt=r[1]+0.002,vb=r[1]+(r[3]-r[1])*fv-0.002;return mir?[[u1,vb],[u0,vb],[u0,vt],[u1,vt]]:[[u0,vb],[u1,vb],[u1,vt],[u0,vt]];};
const midUV=r=>{const u=(r[0]+r[2])/2,v=(r[1]+r[3])/2;return [[u,v],[u,v],[u,v],[u,v]];};
function box8(A,c,k,r){const ctr=[0,0,0];for(const p of c){ctr[0]+=p[0]/8;ctr[1]+=p[1]/8;ctr[2]+=p[2]/8;}
  const F=[[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
  F.forEach((f,fi)=>{let P=f.map(i=>c[i]);const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const fc=[0,0,0];for(const p of P){fc[0]+=p[0]/4;fc[1]+=p[1]/4;fc[2]+=p[2]/4;}
    if(n[0]*(fc[0]-ctr[0])+n[1]*(fc[1]-ctr[1])+n[2]*(fc[2]-ctr[2])<0){P=[P[0],P[3],P[2],P[1]];n=n.map(v=>-v);}const L=Math.hypot(...n)||1;n=n.map(v=>v/L);
    quad4(A,P,n,typeof r==="function"?r(fi):midUV(r),fi===0?K4(k):K4(k.map(v=>v*0.85)));});}
function boxR(A,x,y0,z,sx,sy,sz,ry,k,r){const cs=Math.cos(ry||0),sn=Math.sin(ry||0);const c=[];
  for(const yy of [y0,y0+sy])for(const [lx,lz] of [[-sx/2,-sz/2],[sx/2,-sz/2],[sx/2,sz/2],[-sx/2,sz/2]])c.push([x+lx*cs+lz*sn,yy,z-lx*sn+lz*cs]);box8(A,c,k,r||R.plain);}
function capUp(A,poly,y,r,k){const V=poly.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.isClockWise(V))V.reverse();
  const f=T.ShapeUtils.triangulateShape(V,[]);const u=(r[0]+r[2])/2,v=(r[1]+r[3])/2;
  for(const t of f){const a=V[t[0]],b=V[t[1]],c=V[t[2]];const cr=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y);const tri=cr>0?[a,b,c]:[a,c,b];
    for(const q of tri)vtx(A,[q.x,y,q.y],[0,1,0],[u,v],k||W);}}
function toGeo(list){let n=0;for(const A of list)n+=A.pos.length/3;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),cl=new Float32Array(n*3);let o=0;
  for(const A of list){const k=A.pos.length/3;pos.set(A.pos,o*3);nor.set(A.nor,o*3);uv.set(A.uv,o*2);cl.set(A.col,o*3);o+=k;}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setAttribute("color",new T.BufferAttribute(cl,3));
  g.computeBoundingBox();g.computeBoundingSphere();return g;}
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const hashI=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return (h^(h>>>16))>>>0;};
const C=new T.Color();const col=h=>{C.set(h);return [C.r,C.g,C.b];};
// 도로 고르기(roads.js 2b) 뒤 바뀐 땅: 벽 밑동, 입구를 깎인 땅까지 내린다(바닥 높이는 그대로)
let GH=null;const lowG=(q,n)=>{if(!GH)return 1e9;return Math.min(GH(q[0],q[1]),GH(q[0]+n[0]*1.5,q[1]+n[2]*1.5));};
function groundRange(p,hAt){let lo=1e9,hi=-1e9;const pts=p.slice();for(let i=0;i<p.length;i++)pts.push(lerp2(p[i],p[(i+1)%p.length],0.5));pts.push(cen(p));
  for(const q of pts){const h=hAt(q[0],q[1]);lo=Math.min(lo,h);hi=Math.max(hi,h);}return [lo,hi];}
// 변마다 바깥 법선, 왼쪽 → 오른쪽(바깥에서 봄)
function edges(p){const c0=cen(p),out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<0.3)continue;
    let n=[dz/L,0,-dx/L];const mid=lerp2(a,b,0.5);if(n[0]*(mid[0]-c0[0])+n[2]*(mid[1]-c0[1])<0)n=n.map(v=>-v);let A0=a,B0=b;if(dx*n[2]+dz*(-n[0])<0){A0=b;B0=a;}out.push({i,A0,B0,n,L});}return out;}

function build(hAt){const F=Acc(),N=Acc();// F: 공통(멀리도), N: 가까이 전용 잔 소품
  const [mLo,mHi]=groundRange(MAIN,hAt),[pLo,pHi]=groundRange(POD,hAt);
  const mTop=mLo+30,pTop=Math.max(pLo+3*FL+0.6,pHi+4.4);
  const DK=col("#2f3336"),COP=col("#4a4f53"),WH=col("#eeeeea"),GR=col("#9da2a5");
  /* 본동: 1층 나무 루버 띠(면마다 가장 낮은 지면 + 4.4m), 그 위 층마다 타일 + 세로 유리 틈 */
  for(const e of edges(MAIN)){const {A0,B0,n,L}=e;const nc=Math.max(1,Math.round(L/CELL));let gmin=1e9;for(let j=0;j<=nc;j++){const q=lerp2(A0,B0,j/nc);gmin=Math.min(gmin,hAt(q[0],q[1]));}
    const wTop=gmin+4.4;
    for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=Math.min(ga,gb,lowG(pa,n),lowG(pb,n))-1.5;const fu=Math.hypot(pb[0]-pa[0],pb[1]-pa[1])/CELL;
      // 나무 띠(4m 마다 한 번 반복)
      if(wTop>yBot){const nw=Math.max(1,Math.round(fu*CELL/4));for(let w=0;w<nw;w++){const qa=lerp2(pa,pb,w/nw),qb=lerp2(pa,pb,(w+1)/nw);
        quad4(F,[[qa[0],yBot,qa[1]],[qb[0],yBot,qb[1]],[qb[0],wTop,qb[1]],[qa[0],wTop,qa[1]]],n,cellUV(R.wood,1,clamp((wTop-yBot)/4,0.2,1)),K4([0.92,0.92,0.92]));}}
      for(let r=0;;r++){const y0=wTop+r*FL;if(y0>=mTop-0.01)break;const y1=Math.min(mTop,y0+FL);const h=hashI(j,e.i,r);
        const k=0.9+(h%10)/100;quad4(F,[[pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y1,pb[1]],[pa[0],y1,pa[1]]],n,cellUV(R.fac[h%4],Math.min(1,fu),(y1-y0)/FL,(h>>5)&1),K4([k,k,k]));}}
    // 1층 위 얇은 짙은 차양 띠, 꼭대기 금속 갓(두겁)
    const o=0.6;quad4(F,[[A0[0]+n[0]*o,wTop,A0[1]+n[2]*o],[B0[0]+n[0]*o,wTop,B0[1]+n[2]*o],[B0[0],wTop,B0[1]],[A0[0],wTop,A0[1]]],[0,-1,0],midUV(R.dark),K4(DK));
    quad4(F,[[A0[0]+n[0]*o,wTop+0.3,A0[1]+n[2]*o],[B0[0]+n[0]*o,wTop+0.3,B0[1]+n[2]*o],[B0[0],wTop+0.3,B0[1]],[A0[0],wTop+0.3,A0[1]]],[0,1,0],midUV(R.dark),K4(COP));
    quad4(F,[[A0[0]+n[0]*o,wTop,A0[1]+n[2]*o],[B0[0]+n[0]*o,wTop,B0[1]+n[2]*o],[B0[0]+n[0]*o,wTop+0.3,B0[1]+n[2]*o],[A0[0]+n[0]*o,wTop+0.3,A0[1]+n[2]*o]],n,midUV(R.dark),K4(DK));
    const c=0.15;quad4(F,[[A0[0]+n[0]*c,mTop,A0[1]+n[2]*c],[B0[0]+n[0]*c,mTop,B0[1]+n[2]*c],[B0[0]+n[0]*c,mTop+0.9,B0[1]+n[2]*c],[A0[0]+n[0]*c,mTop+0.9,A0[1]+n[2]*c]],n,midUV(R.dark),K4(COP));
    quad4(F,[[A0[0]+n[0]*c,mTop+0.9,A0[1]+n[2]*c],[B0[0]+n[0]*c,mTop+0.9,B0[1]+n[2]*c],[B0[0]-n[0]*0.3,mTop+0.9,B0[1]-n[2]*0.3],[A0[0]-n[0]*0.3,mTop+0.9,A0[1]-n[2]*0.3]],[0,1,0],midUV(R.dark),K4(COP));
    quad4(F,[[B0[0]-n[0]*0.3,mTop,B0[1]-n[2]*0.3],[A0[0]-n[0]*0.3,mTop,A0[1]-n[2]*0.3],[A0[0]-n[0]*0.3,mTop+0.9,A0[1]-n[2]*0.3],[B0[0]-n[0]*0.3,mTop+0.9,B0[1]-n[2]*0.3]],n.map(v=>-v),midUV(R.dark),K4(COP));}
  capUp(F,MAIN,mTop+0.05,R.plain,col("#b8bab8"));
  /* 본동 지붕 태양광(항공 사진: 지붕 거의 전체): 남쪽으로 10° 기운 패널 줄(동서로 긴 줄, 남북 2.6m 간격) */
  {const xs=MAIN.map(q=>q[0]),zs=MAIN.map(q=>q[1]);const x0=Math.min(...xs)+2,x1=Math.max(...xs)-2,z0=Math.min(...zs)+2.5,z1=Math.max(...zs)-2;const y=mTop+0.35;
    const inside=(x,z)=>{let ins=false;for(let i=0,j=MAIN.length-1;i<MAIN.length;j=i++){const xi=MAIN[i][0],zi=MAIN[i][1],xj=MAIN[j][0],zj=MAIN[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
    for(let z=z0;z<z1-2;z+=2.6){for(let x=x0;x<x1-0.1;x+=4.2){const xb=Math.min(x1,x+4.0);if(!inside(x,z)||!inside(xb,z+2.1))continue;
      const zf=z+2.1,yf=y,yb=y+0.37;// 북쪽 끝이 높고 남쪽이 낮게
      quad4(F,[[x,yf,zf],[xb,yf,zf],[xb,yb,z],[x,yb,z]],[0,0.985,0.17],cellUV(R.solar,1,1),K4(W));
      quad4(N,[[x,y-0.3,z],[xb,y-0.3,z],[xb,yb,z],[x,yb,z]],[0,0,-1],midUV(R.plain),K4(GR));}}
    // 설비실(상층 매스 최소화: 낮게, 지붕 가운데 동쪽)
    boxR(F,x1-6,mTop,(z0+z1)/2,7,2.6,10,0,col("#4c5155"),R.dark);boxR(N,x0+4,mTop,z0+3,2.2,1.4,2.2,0,GR);boxR(N,x0+7,mTop,z0+3,2.2,1.4,2.2,0,GR);}
  /* 곡면 저층부: 밝은 패널 + 띠창(층마다), 맨 아래 층은 나무 띠가 있는 변형, 옥상 데크 + 녹지 + 흰 난간 */
  for(const e of edges(POD)){const {A0,B0,n,L}=e;const nc=Math.max(1,Math.round(L/CELL));
    for(let j=0;j<nc;j++){const pa=lerp2(A0,B0,j/nc),pb=lerp2(A0,B0,(j+1)/nc);const ga=hAt(pa[0],pa[1]),gb=hAt(pb[0],pb[1]);const yBot=Math.min(ga,gb,lowG(pa,n),lowG(pb,n))-1.5;const fu=Math.hypot(pb[0]-pa[0],pb[1]-pa[1])/CELL;
      for(let r=0;;r++){const y1=pTop-0.6-r*FL;if(y1<=yBot)break;const y0=Math.max(yBot,y1-FL);const low=y0<=Math.max(ga,gb)+0.5;
        quad4(F,[[pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y1,pb[1]],[pa[0],y1,pa[1]]],n,cellUV(low?R.pod2:R.pod,Math.min(1,fu),(y1-y0)/FL,(hashI(j,e.i,r)>>3)&1),K4(W));}
      quad4(F,[[pa[0],pTop-0.6,pa[1]],[pb[0],pTop-0.6,pb[1]],[pb[0],pTop,pb[1]],[pa[0],pTop,pa[1]]],n,midUV(R.plain),K4(WH));}
    // 흰 난간(가로대 공통, 기둥은 가까이만)
    const ry=Math.atan2(n[0],n[2]);const mid=lerp2(A0,B0,0.5);
    boxR(F,mid[0]-n[0]*0.15,pTop+1.0,mid[1]-n[2]*0.15,L,0.08,0.08,ry,WH);
    {const ns=Math.max(1,Math.round(L/1.6));for(let s=0;s<=ns;s++){const q=lerp2(A0,B0,s/ns);boxR(N,q[0]-n[0]*0.15,pTop,q[1]-n[2]*0.15,0.06,1.0,0.06,0,WH);}}}
  // 옥상: 데크 바탕 + 녹지 둘
  capUp(F,POD,pTop+0.02,R.deck,col("#c9b7a4"));
  const pc=cen(POD);boxR(F,pc[0]-6,pTop,pc[1]+4,12,0.45,7,-0.35,W,R.green);boxR(F,pc[0]+8,pTop,pc[1]+8,7,0.45,6,0.4,W,R.green);
  /* 출입구: 저층부 북서쪽 사선 변(길 쪽) 유리문 + 짙은 캐노피, 본동 서쪽 1층 */
  {const a=[134.8,1235.0],b=[123.6,1243.7],m=lerp2(a,b,0.5),g=(GH||hAt)(m[0],m[1]);const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let n=[dz/L,0,-dx/L];const pcn=cen(POD);if(n[0]*(m[0]-pcn[0])+n[2]*(m[1]-pcn[1])<0)n=n.map(v=>-v);
    const ry=Math.atan2(n[0],n[2]);boxR(F,m[0]+n[0]*2.2,g+3.6,m[1]+n[2]*2.2,9,0.35,4.4,ry,DK,R.dark);
    for(const s of [-1,1]){const q=lerp2(a,b,0.5+s*0.22);boxR(F,q[0]+n[0]*4,g-0.5,q[1]+n[2]*4,0.22,4.1,0.22,ry,GR);}}
  {const x=141.9,z=1200,g=(GH||hAt)(x-2,z);boxR(F,x-2,g+4.4,z,4,0.3,10,0,DK,R.dark);}
  return {geo:toGeo([F]),far:null,nearOnly:N,F,mTop,pTop,mLo,pLo};}

function run(G){const t0=performance.now();const b=(G.BYDONG&&G.BYDONG.get("300"))||G.B.find(o=>o.dong==="300");if(!b||!b.mesh){console.warn("[b300] 300동 없음");API.ready=true;return;}
  const A=atlas();const env=()=>(window.Render&&Render.envMap)||null;
  const MAT=new T.MeshStandardMaterial({color:"#ffffff",map:A.map,roughnessMap:A.rm,metalnessMap:A.rm,roughness:1,metalness:1,emissive:0xffffff,emissiveMap:A.em,emissiveIntensity:0,vertexColors:true,envMap:env(),envMapIntensity:1.2});
  const U={uSky:{value:new T.Color(0.62,0.74,0.86)},uDay:{value:1}};
  MAT.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec3 uSky;uniform float uDay;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n{float gm=1.0-smoothstep(0.15,0.4,roughnessFactor);vec3 vd=normalize(vViewPosition);float fr=pow(1.0-clamp(abs(dot(normal,vd)),0.0,1.0),2.5);\n totalEmissiveRadiance+=uSky*gm*uDay*(0.08+0.6*fr)*(0.3+diffuseColor.rgb);}");};
  MAT.customProgramCacheKey=()=>"b300-sky";MAT.userData.b300=1;
  GH=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error&&Roads.groundHeight)?Roads.groundHeight:null;
  const B=build(G.hAt);const far=B.geo;const near=toGeo([B.F,B.nearOnly]);
  const m=b.mesh,old=m.geometry;m.geometry=far;m.material=MAT;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=false;m.receiveShadow=true;m.userData.b300=1;if(old&&old!==far)old.dispose();
  b.top=Math.max(B.mTop+0.9,B.pTop+1.1);b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  API.stats={ms:Math.round(performance.now()-t0),trisNear:near.attributes.position.count/3,trisFar:far.attributes.position.count/3,mainTop:Math.round(B.mTop-B.mLo)+"m",podTop:Math.round(B.pTop-B.pLo)+"m",tex:"procedural"};
  let cur="far",loaded=false;const cam=G.camera,c=b.c,rad=Math.max(...b.p.map(q=>Math.hypot(q[0]-c[0],q[1]-c[1]))),SKYB=new T.Color(0.55,0.72,0.9);
  const load=()=>{loaded=true;const imgs={};let n=0;const done=()=>{if(++n<2)return;A.redraw(imgs);API.stats.tex=(imgs.tile?"tile ":"")+(imgs.wood?"wood":"");};
    for(const [k,f] of [["tile","tex/b300-tile.jpg"],["wood","tex/b300-wood.jpg"]]){const im=new Image();im.onload=()=>{imgs[k]=im;done();};im.onerror=done;im.src=f;}};
  function tick(){try{const cp=cam.position;const dd=Math.hypot(c[0]-cp.x,c[1]-cp.z)-rad;const want=dd<NEAR?"near":"far";
      if(want!==cur){cur=want;m.geometry=want==="near"?near:far;}m.castShadow=dd<300;if(!b.ch&&!b.collapsed)m.visible=dd<HIDE;
      if(!loaded&&dd<LOADR)load();
      API.stats.lod=cur+(m.visible?"":"(숨김)");API.stats.draws=m.visible?1:0;/*i18n-skip*/
      const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;const dayK=clamp(1-e/0.8,0,1);
      MAT.emissiveIntensity=clamp(e*1.2,0,1);MAT.envMapIntensity=0.5+1.0*dayK;U.uDay.value=0.15+0.85*dayK;
      const fc=G.scene&&G.scene.fog&&G.scene.fog.color;if(fc)U.uSky.value.copy(fc).lerp(SKYB,0.4);
      const ev=env();if(ev&&MAT.envMap!==ev){MAT.envMap=ev;MAT.needsUpdate=true;}}catch(err){console.warn("[b300] tick",err);}}
  addEventListener("gwanak:env",()=>tick());setInterval(tick,400);tick();API.ready=true;}
(function wait(n){const G=window.__g;if(G&&G.B&&G.hAt&&G.scene&&G.camera&&G.MATS){let done=false;const go=()=>{if(done)return;done=true;try{run(G);}catch(e){console.warn("[b300]",e);API.error=String(e);API.ready=true;}};
    if(window.Roads&&Roads.whenReady&&!Roads.off){Roads.whenReady(go);setTimeout(go,15000);}else go();}else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
