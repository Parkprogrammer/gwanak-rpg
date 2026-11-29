/* 303동 해동첨단공학관 (b303.js) — 신축 건물 스레드, 2026-11-29
   OSM에 아직 없는 2024년 신축 연구동을 사진과 공개 자료에 맞춰 절차 모델로 짓는다(외부 모델, 사진 텍스처, Higgsfield 0).
   - 근거: 사용자 밤 항공 사진(참고만), Canada Wood(IDS, IARC 설계, 9,997㎡, 낙엽송 글루램, 중앙 아트리움과 스킵 플로어, 창과 마감 일체 모듈 외벽),
     뉴데일리 2024-04-29(지상 7층, 높이 30m, 중정 7층 목구조), 서울공대 소개(2022-03 착공, 2024-04-25 준공식). 자세한 것은 project/memory/gwanak-buildings.md 303 절.
   - 형태(campus.json 좌표, x 동쪽 z 남쪽): 동쪽 날개(높은 직사각형, x66~80) + 서쪽 날개(앞면이 꺾이고 북서 모서리가 둥근 사다리꼴, x30~53),
     두 동 사이 유리 아트리움(x53~66, 북쪽으로 내려가는 유리 경사 지붕, 안쪽 낙엽송 글루램 기둥 보 격자와 스킵 플로어 슬래브).
     날개동은 밝은 베이지 석재 패널 + 작은 사각 펀칭 창(절차 텍스처 1장, 512px, 낮 색과 밤 불빛 2장 캔버스).
     북쪽(312동 사이) 판석 광장, 잔디 화단, 도로 쪽 넓은 계단, 조명 난간, 서쪽 날개 아래 곡면 벽과 들어간 입구.
     보행 브리지: 도로 위 높이(4.6m 이상)와 양 끝 착지가 도로 밖일 때만 넣는다.
   - 외곽(충돌, 길찾기)은 tools/extra_buildings.json 의 303 외곽(두 날개 + 아트리움 합친 윤곽)을 그대로 쓴다. 여기 WE, WW, AT 와 같아야 한다.
   - 그리기 호출: 날개동(b.mesh 재사용) 1 + 아트리움 유리 1 + 목구조 InstancedMesh 1 + 광장, 계단, 난간 1 + 조명(난간 LED, 볼라드, 입구) 1 = 5.
     450m(휴대폰 300m) 밖이면 날개동만 남기고, 목구조는 260m(휴대폰 160m) 안에서만.
   - 밤: buildings.js 와 같은 기준(G.MATS.brick[1].emissiveIntensity)으로 창 불빛, 아트리움 목구조 주황빛, 난간 LED.
   - 걷는 높이: Roads.lift 를 감싸 광장, 계단, 화단 위를 딛게 한다(풍산마당과 같은 방식). 브리지 위는 걷지 않는다(아래 도로 차량과 섞이지 않게).
   - ?b303=0 이면 아무것도 안 한다(buildings.js 의 일반 생성으로 돌아감).
   API: window.B303 = { ready, off, Y0, zone:{x,z,r}, surf(x,z), stats, meshes } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.B303={ready:false,off:QS.get("b303")==="0",stats:{},zone:{x:58,z:1280,r:42}};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

/* ───────── 배치 ───────── */
const WE=[[66,1270],[80,1270],[80,1312],[66,1312]];// 동쪽 날개(사진 왼쪽)
const WW=[[53,1264],[53,1306],[30,1302],[30,1275],[30.2,1273.2],[31.2,1270.8],[33.2,1268.9],[36,1267.6],[43,1265.2]];// 서쪽 날개(사진 오른쪽)
const AX0=53,AX1=66,AZ0=1272,AZ1=1306;// 아트리움
const FH=4.1,NFL=7,PAR=1.3;// 층고, 층수, 파라펫
const PLZ=[42,1253,84,1271];// 광장 [x0,z0,x1,z1]
const STAIR={x0:84,x1:88,z0:1257,z1:1266};// 도로 쪽 넓은 계단(동쪽으로 내려감)
const BR={a:[84,1254.5],b:[112,1246.5],w:3.2};// 보행 브리지 후보(광장 북동 모서리 → 도로 건너 동쪽 보도)
const LAWN=[[58,1256.5],[74,1256.5],[74,1263.5],[58,1263.5]];
const TRI=[[77,1255],[83,1255],[83,1262]];

/* ───────── 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
let sd=303;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const TW=12,TH=4*FH;// 외벽 타일: 가로 12m(창 4칸), 세로 4층
const PLAIN=[14/512,1-64/512];// 창 없는 패널 한 점(지붕, 파라펫, 곡면 벽)
function facadeTex(){const N=512,C=128;const [c,g]=cv(N),[ce,ge]=cv(N);
  g.fillStyle="#ddd3c0";g.fillRect(0,0,N,N);ge.fillStyle="#2a2219";ge.fillRect(0,0,N,N);// 밤 외벽 조명(아래에서 비추는 은은한 빛)
  for(let fy=0;fy<4;fy++)for(let bx=0;bx<4;bx++){const k=rnd()*10-5;g.fillStyle=`rgba(${k>0?255:60},${k>0?250:52},${k>0?240:40},${Math.abs(k)/100})`;g.fillRect(bx*C,fy*C,C,C);}
  for(let i=0;i<9000;i++){const v=rnd();g.fillStyle=v<0.5?`rgba(70,60,45,${0.04+rnd()*0.06})`:`rgba(255,255,250,${0.12*rnd()})`;g.fillRect(rnd()*N,rnd()*N,1+rnd()*1.5,1+rnd()*1.5);}
  const wx0=34,wx1=94,wy0=37,wy1=100;// 창(한 칸 안 픽셀)
  for(let fy=0;fy<4;fy++)for(let bx=0;bx<4;bx++){const x=bx*C,y=fy*C;
    g.fillStyle="rgba(60,50,40,0.07)";g.fillRect(x+wx0+4,y+wy1+3,wx1-wx0-8,22);// 창 아래 빗물 자국
    g.fillStyle="#efe9dd";g.fillRect(x+wx0-3,y+wy1,wx1-wx0+6,4);// 창턱
    g.fillStyle="#857d70";g.fillRect(x+wx0-3,y+wy0-3,wx1-wx0+6,wy1-wy0+3);// 깊은 창 둘레(그늘)
    const gr=g.createLinearGradient(0,y+wy0,0,y+wy1);gr.addColorStop(0,"#6f8292");gr.addColorStop(0.45,"#3d4b57");gr.addColorStop(1,"#28323b");
    g.fillStyle=gr;g.fillRect(x+wx0+3,y+wy0+4,wx1-wx0-6,wy1-wy0-7);
    g.fillStyle="rgba(0,0,0,0.35)";g.fillRect(x+wx0+3,y+wy0+4,wx1-wx0-6,5);g.fillRect(x+wx0+3,y+wy0+4,4,wy1-wy0-7);
    g.fillStyle="#9a988f";g.fillRect(x+(wx0+wx1)/2-1,y+wy0+4,2,wy1-wy0-7);g.fillRect(x+wx0+3,y+wy0+22,wx1-wx0-6,2);
    // 밤 불빛: 연구실이라 늦게까지 켜진 창이 많다
    const on=rnd()<0.64,k=on?0.55+rnd()*0.45:0.05;const r=255*k,gg=(196+rnd()*30)*k,bb=(120+rnd()*40)*k;
    ge.fillStyle=`rgb(${r|0},${gg|0},${bb|0})`;ge.fillRect(x+wx0+3,y+wy0+4,wx1-wx0-6,wy1-wy0-7);
    ge.fillStyle="#000";ge.fillRect(x+(wx0+wx1)/2-1,y+wy0+4,2,wy1-wy0-7);ge.fillRect(x+wx0+3,y+wy0+22,wx1-wx0-6,2);}
  g.fillStyle="rgba(95,85,72,0.55)";for(let k=0;k<4;k++){g.fillRect(0,k*C,N,2);g.fillRect(k*C,0,2,N);g.fillRect(0,k*C+wy1+12,N,1);}
  const mk=(cc,srgb)=>{const t=new T.CanvasTexture(cc);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  return [mk(c,true),mk(ce,true)];}
function glassTex(){const [c,g]=cv(128);g.clearRect(0,0,128,128);g.fillStyle="rgba(150,178,196,0.30)";g.fillRect(0,0,128,128);
  g.fillStyle="rgba(205,226,238,0.12)";g.fillRect(0,0,128,40);
  g.fillStyle="rgba(58,62,66,1)";for(const x of [0,64])g.fillRect(x,0,3,128);g.fillRect(0,70,128,2);
  g.fillStyle="rgba(222,217,206,1)";g.fillRect(0,120,128,8);// 슬래브 끝선
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function paveTex(){const [c,g]=cv(256);g.fillStyle="#fff";g.fillRect(0,0,256,256);
  for(let y=0;y<8;y++)for(let x=0;x<4;x++){const k=232+rnd()*20;g.fillStyle=`rgb(${k|0},${(k-2)|0},${(k-6)|0})`;g.fillRect(x*64+((y%2)*32),y*32,64,32);g.fillRect(x*64+((y%2)*32)-256,y*32,64,32);}
  for(let i=0;i<6000;i++){g.fillStyle=rnd()<0.5?`rgba(40,40,40,${0.05+rnd()*0.07})`:`rgba(255,255,255,${0.2*rnd()})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
  g.fillStyle="rgba(70,70,70,0.45)";for(let y=0;y<8;y++){g.fillRect(0,y*32,256,1);for(let x=0;x<5;x++)g.fillRect(x*64+((y%2)*32),y*32,1,32);}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const PPLAIN=[20/256,1-20/256];// 판석 텍스처의 줄눈 없는 점(잔디, 금속)

/* ───────── 지오메트리 ───────── */
function Acc(){return {p:[],u:[],c:[]};}
const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
const sc=(k,f)=>[k[0]*f,k[1]*f,k[2]*f];
// 삼각형: n(원하는 바깥 방향)과 감김이 맞도록 뒤집는다(FrontSide 재질에서 바깥이 앞면)
function tri(A,a,b,c,ua,ub,uc,ka,kb,kc,n){if(n){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];if(cx*n[0]+cy*n[1]+cz*n[2]<0){[b,c]=[c,b];[ub,uc]=[uc,ub];[kb,kc]=[kc,kb];}}
  A.p.push(...a,...b,...c);A.u.push(...ua,...ub,...uc);A.c.push(...ka,...kb,...kc);}
function quad(A,a,b,c,d,ua,ub,uc,ud,k,n,k2){const kb=k2||k;tri(A,a,b,c,ua,ub,uc,kb,kb,k,n);tri(A,a,c,d,ua,uc,ud,kb,k,k,n);}
function toGeo(A){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(A.u,2));
  g.setAttribute("color",new T.Float32BufferAttribute(A.c,3));g.computeVertexNormals();g.computeBoundingSphere();return g;}
// 상자(중심 x,z, 아래 y0, 가로 w(로컬 x), 깊이 d(로컬 z), 높이 h, 회전 ry)
function box(A,x,y0,z,w,d,h,ry,k,uv){const c=Math.cos(ry),s=Math.sin(ry);const P=(lx,lz,y)=>[x+lx*c+lz*s,y,z-lx*s+lz*c];const U=uv||PPLAIN;
  const hw=w/2,hd=d/2,y1=y0+h;const cs=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
  for(let i=0;i<4;i++){const a=cs[i],b=cs[(i+1)%4];const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;const n=[mx*c+mz*s,0,-mx*s+mz*c];
    quad(A,P(a[0],a[1],y0),P(b[0],b[1],y0),P(b[0],b[1],y1),P(a[0],a[1],y1),U,U,U,U,k,n);}
  quad(A,P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),U,U,U,U,k,[0,1,0]);}
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
function pip(x,z,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])ins=!ins;}return ins;}
// 다각형 안쪽으로 d 만큼(꼭짓점 마이터)
function inset(P,d){const n=P.length,s=Math.sign(area(P))||1,out=[];
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];
    const n1=nrm(a,b,s),n2=nrm(b,c,s);let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const cosA=mx*n1[0]+mz*n1[1]||1;
    out.push([b[0]-mx*d/cosA,b[1]-mz*d/cosA]);}return out;}
// 변 a→b 의 바깥 법선(x,z)
function nrm(a,b,s){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [dz/L*s,-dx/L*s];}

/* ───────── 짓기 ───────── */
let G=null,b=null,gh=null,Y0=0,stairFoot=0;
const inBld=(x,z)=>pip(x,z,WE)||pip(x,z,WW)||(x>AX0&&x<AX1&&z>AZ0&&z<AZ1);
const plazaY=(x,z)=>Math.max(Y0,gh(x,z)+0.04);
const inPoly=(x,z,P)=>pip(x,z,P);
// 사람이 딛는 면. 해당 없으면 null
function surf(x,z){if(!gh)return null;
  if(x>=STAIR.x0&&x<=STAIR.x1&&z>=STAIR.z0&&z<=STAIR.z1){const t=(x-STAIR.x0)/(STAIR.x1-STAIR.x0);const n=API._stairN||1;const k=Math.min(n-1,Math.floor(t*n));return Y0-(Y0-stairFoot)*(k/n);}
  if(x<PLZ[0]||x>PLZ[2]||z<PLZ[1]||z>PLZ[3])return null;if(inBld(x,z))return null;
  if(inPoly(x,z,LAWN)||inPoly(x,z,TRI))return plazaY(x,z)+0.45;
  return plazaY(x,z);}
API.surf=surf;

function build(){
  b=G.B.find(o=>o.dong==="303");if(!b){console.warn("[B303] 건물 없음");return;}
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  Y0=gh(62,1268)+0.15;API.Y0=Y0;
  const TOP=Y0+NFL*FH+PAR,WTOP=Y0+NFL*FH,ROOF=TOP-0.45;
  sd=303;const [FT,FE]=facadeTex();
  /* ── 날개동 ── */
  const W=Acc();const K={wall:[1,1,1],ao:[0.8,0.79,0.77],roof:col("#7b7d7a"),cap:col("#e3dccd"),inner:col("#c9c1b2")};
  const wing=(P)=>{const s=Math.sign(area(P))||1;const n=P.length;const I=inset(P,0.35);
    for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;const [nx,nz]=nrm(a,c,s);const N=[nx,0,nz];
      const nb=Math.max(1,Math.round(L/3)),u0=0,u1=nb*3/TW;const yb=Math.min(gh(a[0],a[1]),gh(c[0],c[1]))-0.6;const V=y=>(y-Y0)/TH;
      const ym=Math.min(WTOP,Math.max(yb,Math.max(gh(a[0],a[1]),gh(c[0],c[1]))+2.5));
      quad(W,[a[0],yb,a[1]],[c[0],yb,c[1]],[c[0],ym,c[1]],[a[0],ym,a[1]],[u0,V(yb)],[u1,V(yb)],[u1,V(ym)],[u0,V(ym)],K.wall,N,K.ao);
      quad(W,[a[0],ym,a[1]],[c[0],ym,c[1]],[c[0],WTOP,c[1]],[a[0],WTOP,a[1]],[u0,V(ym)],[u1,V(ym)],[u1,V(WTOP)],[u0,V(WTOP)],K.wall,N);
      quad(W,[a[0],WTOP,a[1]],[c[0],WTOP,c[1]],[c[0],TOP,c[1]],[a[0],TOP,a[1]],PLAIN,PLAIN,PLAIN,PLAIN,K.cap,N);
      const ia=I[i],ic=I[(i+1)%n];// 파라펫 안쪽 면, 윗면
      quad(W,[ia[0],ROOF,ia[1]],[ic[0],ROOF,ic[1]],[ic[0],TOP,ic[1]],[ia[0],TOP,ia[1]],PLAIN,PLAIN,PLAIN,PLAIN,K.inner,[-nx,0,-nz]);
      quad(W,[a[0],TOP,a[1]],[c[0],TOP,c[1]],[ic[0],TOP,ic[1]],[ia[0],TOP,ia[1]],PLAIN,PLAIN,PLAIN,PLAIN,K.cap,[0,1,0]);}
    const tr=T.ShapeUtils.triangulateShape(I.map(q=>new T.Vector2(q[0],q[1])),[]);
    for(const [i0,i1,i2] of tr)tri(W,[I[i0][0],ROOF,I[i0][1]],[I[i1][0],ROOF,I[i1][1]],[I[i2][0],ROOF,I[i2][1]],PLAIN,PLAIN,PLAIN,K.roof,K.roof,K.roof,[0,1,0]);
    // 옥상 설비 몇 개(계단실, 실외기 줄)
    const cx=I.reduce((s,q)=>s+q[0],0)/I.length,cz=I.reduce((s,q)=>s+q[1],0)/I.length;
    box(W,cx,ROOF,cz,4.2,5.6,3.2,0,K.cap,PLAIN);for(let j=0;j<4;j++)box(W,cx-1.8+j*1.2,ROOF,cz+6,0.95,0.8,0.9,0,col("#aeb1b0"),PLAIN);};
  wing(WE);wing(WW);
  const wingGeo=toGeo(W);
  const wingM=new T.MeshLambertMaterial({color:"#ffffff",map:FT,emissive:0xffcf73,emissiveMap:FE,emissiveIntensity:0,vertexColors:true});
  wingM.map.repeat.set(1,1);
  window.NightLights&&NightLights.patch(wingM,{kind:"lab",cells:[4,4],base:0.64});// 밤 창: 공통 밝기, 켜진 비율, 색(night-lights.js)
  const m=b.mesh;if(m.geometry)m.geometry.dispose();m.geometry=wingGeo;m.material=wingM;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.castShadow=true;m.receiveShadow=true;m.userData.b303=1;
  /* ── 아트리움 유리 ── */
  const HF=Y0+26.6,HB=Y0+31.2;const roofAt=z=>HF+(z-AZ0)/(AZ1-AZ0)*(HB-HF);
  const GA=Acc(),gw=[1,1,1];const GV=y=>(y-Y0)/FH,GU=x=>x/3;
  {const yb=Math.min(Y0,gh(59.5,AZ0))-0.3;// 앞면(북쪽)
    quad(GA,[AX0,yb,AZ0],[AX1,yb,AZ0],[AX1,HF,AZ0],[AX0,HF,AZ0],[GU(AX0),GV(yb)],[GU(AX1),GV(yb)],[GU(AX1),GV(HF)],[GU(AX0),GV(HF)],gw,[0,0,-1]);
    const yb2=gh(59.5,AZ1)-0.3;// 뒷면(남쪽)
    quad(GA,[AX0,yb2,AZ1],[AX1,yb2,AZ1],[AX1,HB,AZ1],[AX0,HB,AZ1],[GU(AX0),GV(yb2)],[GU(AX1),GV(yb2)],[GU(AX1),GV(HB)],[GU(AX0),GV(HB)],gw,[0,0,1]);
    const sl=Math.hypot(AZ1-AZ0,HB-HF);// 경사 지붕
    quad(GA,[AX0,HF,AZ0],[AX1,HF,AZ0],[AX1,HB,AZ1],[AX0,HB,AZ1],[GU(AX0),0],[GU(AX1),0],[GU(AX1),sl/FH],[GU(AX0),sl/FH],gw,[0,1,0]);
    const zc=AZ0+(TOP-HF)/(HB-HF)*(AZ1-AZ0);// 날개동보다 높은 부분의 옆 유리 삼각형
    for(const x of [AX0,AX1])tri(GA,[x,TOP,zc],[x,TOP,AZ1],[x,HB,AZ1],[0,GV(TOP)],[(AZ1-zc)/3,GV(TOP)],[(AZ1-zc)/3,GV(HB)],gw,gw,gw,[x===AX0?-1:1,0,0]);}
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const glassM=new T.MeshStandardMaterial({color:"#ffffff",map:glassTex(),transparent:true,depthWrite:false,side:T.DoubleSide,metalness:0.55,roughness:0.12,envMapIntensity:1.1,emissive:"#ffb366",emissiveIntensity:0});
  if(env())glassM.envMap=env();
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){glassM.envMap=em;glassM.needsUpdate=true;}});
  const glass=new T.Mesh(toGeo(GA),glassM);glass.renderOrder=2;glass.name="b303-atrium-glass";
  /* ── 낙엽송 글루램 격자(InstancedMesh) ── */
  const XS=[55.0,59.5,64.0],ZS=[];for(let z=AZ0+2.5;z<AZ1-1;z+=4.8)ZS.push(z);
  const inst=[];const WOOD=new T.Color("#c98d50"),SLAB=new T.Color("#dcd8cf"),DARK=new T.Color("#a4703f");
  const put=(x,y,z,sx,sy,sz,rx,c)=>inst.push({x,y,z,sx,sy,sz,rx:rx||0,c});
  for(const x of XS)for(const z of ZS){const h=roofAt(z)-0.35-Y0;put(x,Y0+h/2,z,0.55,h,0.55,0,WOOD);}
  for(let k=1;k<NFL;k++){const y=Y0+k*FH-0.45;
    for(const z of ZS)put((AX0+AX1)/2,y,z,AX1-AX0-0.2,0.7,0.4,0,WOOD);
    for(const x of XS)put(x,y,(AX0+AX1)/2,0.4,0.7,AZ1-AZ0-0.4,0,DARK);
    const z0=k%2?1283:1286;put((AX0+AX1)/2,y-0.4,(z0+AZ1)/2,AX1-AX0-0.3,0.32,AZ1-z0-0.3,0,SLAB);}// 스킵 플로어 슬래브(앞쪽은 트인 중정)
  {const ang=Math.atan2(HB-HF,AZ1-AZ0),sl=Math.hypot(AZ1-AZ0,HB-HF);// 지붕 서까래, 중도리
    for(const x of [AX0+0.6,57.3,(AX0+AX1)/2,61.7,AX1-0.6])put(x,(HF+HB)/2-0.45,(AZ0+AZ1)/2,0.35,0.6,sl,-ang,WOOD);
    for(let t=0.04;t<1;t+=1/12){const z=lerp(AZ0,AZ1,t);put((AX0+AX1)/2,roofAt(z)-0.4,z,AX1-AX0-0.3,0.45,0.3,-ang,DARK);}}
  const UB=new T.BoxGeometry(1,1,1);
  const woodM=new T.MeshLambertMaterial({color:"#ffffff",emissive:0xff9440,emissiveIntensity:0});
  const timber=new T.InstancedMesh(UB,woodM,inst.length);timber.name="b303-timber";
  {const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),S=new T.Vector3();
    inst.forEach((o,i)=>{E.set(o.rx,0,0);Q.setFromEuler(E);M.compose(V.set(o.x,o.y,o.z),Q,S.set(o.sx,o.sy,o.sz));timber.setMatrixAt(i,M);timber.setColorAt(i,o.c);});
    timber.instanceMatrix.needsUpdate=true;if(timber.instanceColor)timber.instanceColor.needsUpdate=true;timber.computeBoundingSphere();}
  /* ── 광장, 계단, 화단, 곡면 벽, 난간 ── */
  const ST=Acc(),LH=Acc();
  const KP={pave:[1,1,1],pave2:[0.93,0.93,0.92],wall:col("#cfc6b6"),curb:col("#bdb7ab"),grass:col("#7fa75a"),grass2:col("#739c52"),soil:col("#6e5d48"),rail:col("#454b52"),cw:col("#c4b9a6"),door:col("#2b3238")};
  const PU=(x,z)=>[x/4,z/4];
  // 광장 판석(2m 격자, 지면이 더 높은 곳은 지면을 따라 오른다)
  const GS=2;for(let x=PLZ[0];x<PLZ[2]-1e-6;x+=GS)for(let z=PLZ[1];z<PLZ[3]-1e-6;z+=GS){const x1=Math.min(PLZ[2],x+GS),z1=Math.min(PLZ[3],z+GS);
    const cx=(x+x1)/2,cz=(z+z1)/2;if(inBld(cx,cz)&&inBld(x,z)&&inBld(x1,z1))continue;
    quad(ST,[x,plazaY(x,z),z],[x1,plazaY(x1,z),z],[x1,plazaY(x1,z1),z1],[x,plazaY(x,z1),z1],PU(x,z),PU(x1,z),PU(x1,z1),PU(x,z1),((x+z)/2)%2?KP.pave:KP.pave2,[0,1,0]);}
  // 아트리움 로비 바닥
  quad(ST,[AX0,Y0+0.02,AZ0],[AX1,Y0+0.02,AZ0],[AX1,Y0+0.02,AZ1],[AX0,Y0+0.02,AZ1],PU(AX0,AZ0),PU(AX1,AZ0),PU(AX1,AZ1),PU(AX0,AZ1),KP.pave2,[0,1,0]);
  // 광장 가장자리 옹벽(지면까지) + 난간
  const edge=(a,c,n,rail)=>{const L=Math.hypot(c[0]-a[0],c[1]-a[1]),N=Math.max(1,Math.ceil(L/2));
    for(let i=0;i<N;i++){const t0=i/N,t1=(i+1)/N;const p0=[lerp(a[0],c[0],t0),lerp(a[1],c[1],t0)],p1=[lerp(a[0],c[0],t1),lerp(a[1],c[1],t1)];
      const y0=plazaY(p0[0],p0[1]),y1=plazaY(p1[0],p1[1]),g0=gh(p0[0],p0[1])-0.4,g1=gh(p1[0],p1[1])-0.4;if(Math.max(y0-g0,y1-g1)<0.5)continue;
      quad(ST,[p0[0],g0,p0[1]],[p1[0],g1,p1[1]],[p1[0],y1+0.12,p1[1]],[p0[0],y0+0.12,p0[1]],[L*t0/4,g0/4],[L*t1/4,g1/4],[L*t1/4,(y1+0.12)/4],[L*t0/4,(y0+0.12)/4],KP.wall,n);
      if(rail&&y0-g0>1.0){railSeg(p0,y0,p1,y1);}}};
  const railSeg=(p0,y0,p1,y1)=>{const ry=Math.atan2(p1[0]-p0[0],p1[1]-p0[1]),L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);const mx=(p0[0]+p1[0])/2,mz=(p0[1]+p1[1])/2,my=(y0+y1)/2;
    box(ST,p0[0],y0,p0[1],0.06,0.06,1.05,ry,KP.rail);box(ST,mx,my+1.0,mz,0.07,L,0.06,ry,KP.rail);box(ST,mx,my+0.5,mz,0.03,L,0.03,ry,KP.rail);
    box(LH,mx,my+0.93,mz,0.05,L*0.98,0.05,ry,col("#ffd9a0"));};// 손스침 아래 LED 띠
  edge([PLZ[0],PLZ[1]],[PLZ[2],PLZ[1]],[0,0,-1],true);
  edge([PLZ[2],PLZ[1]],[PLZ[2],STAIR.z0],[1,0,0],true);edge([PLZ[2],STAIR.z1],[PLZ[2],PLZ[3]],[1,0,0],true);
  edge([PLZ[0],PLZ[3]],[PLZ[0],PLZ[1]],[-1,0,0],true);
  // 도로 쪽 넓은 계단(동쪽으로 내려간다). 발치가 차도에 닿으면 짧게
  let sx1=STAIR.x1;if(window.Roads&&Roads.isRoad){while(sx1>STAIR.x0+2&&(Roads.isRoad(sx1+0.4,STAIR.z0+0.5)||Roads.isRoad(sx1+0.4,STAIR.z1-0.5)))sx1-=0.5;}STAIR.x1=sx1;
  stairFoot=Math.min(gh(sx1+0.3,STAIR.z0),gh(sx1+0.3,STAIR.z1))+0.03;const nSt=Math.max(1,Math.round((Y0-stairFoot)/0.16));API._stairN=nSt;
  if(Y0-stairFoot>0.2){const run=(sx1-STAIR.x0)/nSt;
    for(let k=0;k<nSt;k++){const x0=STAIR.x0+k*run,x1=x0+run,y=Y0-(Y0-stairFoot)*(k/nSt),yl=Y0-(Y0-stairFoot)*((k+1)/nSt);
      quad(ST,[x0,y,STAIR.z0],[x1,y,STAIR.z0],[x1,y,STAIR.z1],[x0,y,STAIR.z1],PU(x0,STAIR.z0),PU(x1,STAIR.z0),PU(x1,STAIR.z1),PU(x0,STAIR.z1),k%2?KP.pave:KP.pave2,[0,1,0]);
      quad(ST,[x1,yl,STAIR.z0],[x1,yl,STAIR.z1],[x1,y,STAIR.z1],[x1,y,STAIR.z0],[STAIR.z0/4,yl/4],[STAIR.z1/4,yl/4],[STAIR.z1/4,y/4],[STAIR.z0/4,y/4],KP.curb,[1,0,0]);}
    for(const [z,n] of [[STAIR.z0,-1],[STAIR.z1,1]]){// 옆 막음벽 + 경사 난간
      const g0=gh(STAIR.x0,z)-0.4,g1=gh(sx1,z)-0.4;quad(ST,[STAIR.x0,g0,z],[sx1,g1,z],[sx1,stairFoot+0.15,z],[STAIR.x0,Y0+0.15,z],PPLAIN,PPLAIN,PPLAIN,PPLAIN,KP.wall,[0,0,n]);
      railSeg([STAIR.x0,z-n*0.2],Y0,[sx1,z-n*0.2],stairFoot);}
    const zm=(STAIR.z0+STAIR.z1)/2;railSeg([STAIR.x0,zm],Y0,[sx1,zm],stairFoot);}
  // 잔디 화단(높이 45cm, 화강석 테두리)
  const bed=P=>{const s=Math.sign(area(P))||1;const tr=T.ShapeUtils.triangulateShape(P.map(q=>new T.Vector2(q[0],q[1])),[]);
    for(const [i0,i1,i2] of tr){const v=[P[i0],P[i1],P[i2]].map(q=>[q[0],plazaY(q[0],q[1])+0.45,q[1]]);tri(ST,v[0],v[1],v[2],PPLAIN,PPLAIN,PPLAIN,KP.grass,KP.grass2,KP.grass,[0,1,0]);}
    for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const [nx,nz]=nrm(a,c,s);const ya=plazaY(a[0],a[1]),yc=plazaY(c[0],c[1]);
      quad(ST,[a[0],ya-0.05,a[1]],[c[0],yc-0.05,c[1]],[c[0],yc+0.5,c[1]],[a[0],ya+0.5,a[1]],PPLAIN,PPLAIN,PPLAIN,PPLAIN,KP.curb,[nx,0,nz]);}};
  bed(LAWN);bed(TRI);
  // 작은 나무 한 그루(화단 가운데, 줄기 + 둥근 수관 대신 각진 덩어리)
  {const tx=66,tz=1260,ty=plazaY(tx,tz)+0.45;box(ST,tx,ty,tz,0.25,0.25,2.4,0,col("#5a4634"));box(ST,tx,ty+2.1,tz,2.4,2.4,2.2,0.5,col("#6f9a4c"));box(ST,tx,ty+2.6,tz,1.8,1.8,1.6,1.2,col("#7fab58"));}
  // 서쪽 날개 아래 곡면 벽(1층 높이)과 들어간 입구
  {const C=[48,1268.5],R=5.6,a0=-Math.PI*0.62,a1=Math.PI*0.08,N=14,h=4.3;// 북쪽으로 불룩
    for(let i=0;i<N;i++){const t0=lerp(a0,a1,i/N),t1=lerp(a0,a1,(i+1)/N);const p0=[C[0]+Math.sin(t0)*R,C[1]-Math.cos(t0)*R],p1=[C[0]+Math.sin(t1)*R,C[1]-Math.cos(t1)*R];
      const tm=(t0+t1)/2,n=[Math.sin(tm),0,-Math.cos(tm)];const y0=plazaY(p0[0],p0[1])-0.3,y1=plazaY(p1[0],p1[1])-0.3;
      quad(ST,[p0[0],y0,p0[1]],[p1[0],y1,p1[1]],[p1[0],Y0+h,p1[1]],[p0[0],Y0+h,p0[1]],PPLAIN,PPLAIN,PPLAIN,PPLAIN,i%3?KP.cw:sc(KP.cw,0.95),n);
      const q0=[C[0]+Math.sin(t0)*(R-0.6),C[1]-Math.cos(t0)*(R-0.6)],q1=[C[0]+Math.sin(t1)*(R-0.6),C[1]-Math.cos(t1)*(R-0.6)];
      quad(ST,[p0[0],Y0+h,p0[1]],[p1[0],Y0+h,p1[1]],[q1[0],Y0+h,q1[1]],[q0[0],Y0+h,q0[1]],PPLAIN,PPLAIN,PPLAIN,PPLAIN,KP.wall,[0,1,0]);}
    // 들어간 입구: 곡면 벽 동쪽 끝과 아트리움 사이, 어두운 유리문 + 밤 불빛
    const ex=51.2,ez=1263.6;box(ST,ex,Y0,ez+0.4,3.4,0.6,3.4,0,KP.door);box(LH,ex,Y0+0.1,ez,3.0,0.06,2.9,0,col("#ffd49a"));
    box(ST,ex,Y0+3.4,ez-0.6,4.4,2.0,0.25,0,KP.wall);}
  // 볼라드 조명(광장 가장자리, 화단 둘레)
  for(const [x,z] of [[46,1255],[52,1255],[78,1268],[82,1268],[57,1265],[75,1265],[57,1255],[75,1255],[46,1262]]){const y=plazaY(x,z);box(ST,x,y,z,0.18,0.18,0.75,0,KP.rail);box(LH,x,y+0.62,z,0.2,0.2,0.12,0,col("#fff0cc"));}
  // 아트리움 1층 문 불빛(앞 유리 아래)
  box(LH,59.5,Y0+0.05,AZ0-0.05,3.6,0.04,2.7,0,col("#ffcf8a"));
  /* ── 보행 브리지(조건부) ── */
  let bridge=false,why="";
  {const [ax,az]=BR.a,[bx,bz]=BR.b,L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,ry=Math.atan2(ux,uz);
    const R=window.Roads;const isRoad=(x,z)=>!!(R&&R.isRoad&&R.isRoad(x,z));const vh=(x,z)=>R&&R.vehH?R.vehH(x,z):gh(x,z);
    let roadTop=-1e9,r0=null,r1=null;for(let t=0;t<=L;t+=0.5){const x=ax+ux*t,z=az+uz*t;for(const o of [-BR.w/2,0,BR.w/2]){const px=x-uz*o,pz=z+ux*o;if(isRoad(px,pz)){roadTop=Math.max(roadTop,vh(px,pz));if(r0==null)r0=t;r1=t;}}}
    if(!R||!R.isRoad)why="Roads 없음";else if(r0==null)why="도로를 건너지 않음";
    else{const deck=roadTop+4.7,landE=gh(bx,bz);const up=deck-Y0,down=deck-landE;const s0=r0-2.5,s1=r1+2.5;// 기둥은 도로 밖 2.5m
      const runUp=up/0.16*0.32,runDn=down/0.16*0.32;
      if(up<0||up>3.4)why="광장에서 올라갈 높이 "+up.toFixed(1);else if(down>4.6)why="동쪽 내림 "+down.toFixed(1);
      else if(runUp>s0)why="올라가는 계단이 도로에 닿음";else if(s1+runDn>L+6)why="내려가는 계단이 너무 김";
      else{const endDn=s1+runDn;const P=t=>[ax+ux*t,az+uz*t];
        for(const t of [s0,s1,endDn,0.3]){const p=P(t);if(isRoad(p[0],p[1])||(G.buildingAt&&G.buildingAt(p[0],p[1])&&G.buildingAt(p[0],p[1])!==b)){why="착지나 기둥이 도로 또는 건물과 겹침";break;}}
        if(!why){bridge=true;const KB={deck:col("#b9b4aa"),side:col("#c9c2b4"),pier:col("#a7a197")};
          const stairs=(t0,t1,yA,yB)=>{const n=Math.max(1,Math.round(Math.abs(yB-yA)/0.16));for(let k=0;k<n;k++){const ta=lerp(t0,t1,k/n),tb=lerp(t0,t1,(k+1)/n),y=lerp(yA,yB,(k+1)/n);const p=P((ta+tb)/2);
              box(ST,p[0],Math.min(yA,yB)-0.25,p[1],BR.w,tb-ta+0.02,y-Math.min(yA,yB)+0.25,ry,k%2?KB.deck:KB.side);}};
          stairs(0.3,s0,Y0,deck);const pm=P((s0+s1)/2);box(ST,pm[0],deck-0.6,pm[1],BR.w,s1-s0,0.6,ry,KB.deck);// 다리 상판
          for(const o of [-1,1]){const q=[pm[0]-uz*o*(BR.w/2+0.15),pm[1]+ux*o*(BR.w/2+0.15)];box(ST,q[0],deck-0.6,q[1],0.3,s1-s0,1.25,ry,KB.side);// 옆 보(난간벽)
            box(LH,q[0],deck+0.5,q[1],0.08,s1-s0,0.06,ry,col("#ffd9a0"));}
          for(const t of [s0,s1]){const p=P(t);box(ST,p[0],gh(p[0],p[1])-0.5,p[1],BR.w*0.6,0.8,deck-0.6-gh(p[0],p[1])+0.5,ry,KB.pier);}
          stairs(endDn,s1,landE,deck);
          for(const [t0,t1,y0,y1] of [[0.3,s0,Y0,deck],[s1,endDn,deck,landE]])for(const o of [-1,1]){const pa=P(t0),pb=P(t1);
            railSeg([pa[0]-uz*o*BR.w/2,pa[1]+ux*o*BR.w/2],y0,[pb[0]-uz*o*BR.w/2,pb[1]+ux*o*BR.w/2],y1);}
          API.bridge={deck:+deck.toFixed(2),roadTop:+roadTop.toFixed(2),clear:+(deck-0.6-roadTop).toFixed(2),span:[+s0.toFixed(1),+s1.toFixed(1)]};}}}}
  API.bridgeWhy=why;
  /* ── 재질, 메시 ── */
  const PT=paveTex();
  const STM=new T.MeshLambertMaterial({color:"#ffffff",map:PT,vertexColors:true});
  const LHM=new T.MeshBasicMaterial({color:"#8a8e91",vertexColors:true});
  const grp=new T.Group();grp.name="b303";G.scene.add(grp);
  const plaza=new T.Mesh(toGeo(ST),STM);plaza.receiveShadow=true;plaza.castShadow=!MOBILE;plaza.name="b303-plaza";
  const lights=new T.Mesh(toGeo(LH),LHM);lights.name="b303-lights";
  grp.add(glass,timber,plaza,lights);
  // 이름표, 높이 정보(다른 모듈이 b.bld.roofY 등을 읽는다)
  b.h=NFL*FH+PAR;b.H=TOP-b.ground;b.top=TOP;b.fl=NFL;if(b.labelS)b.labelS.position.y=b.top+5;
  b.bld={roofY:ROOF,wallTop:WTOP,floorH:FH,anchor:Y0};
  API.meshes={wings:m,glass,timber,plaza,lights,group:grp};
  API.stats={Y0:+Y0.toFixed(2),stairN:nSt,stairFoot:+stairFoot.toFixed(2),bridge,bridgeWhy:why,timber:inst.length,tris:{wings:W.p.length/9,glass:GA.p.length/9,plaza:ST.p.length/9,lights:LH.p.length/9},draws:5};
  /* 걷는 높이: Roads.lift 감싸기 */
  if(window.Roads&&Roads.lift&&!Roads.lift._b303){const orig=Roads.lift;const f=(x,z)=>{const s=surf(x,z);if(s==null)return orig(x,z);return s-G.hAt(x,z);};f._b303=1;Roads.lift=f;}
  /* 매 0.3초: 거리 숨김, 밤 불빛 */
  const FAR=MOBILE?300:450,NEAR=MOBILE?160:260;const C=[58,1285];let lastE=-1;const dayC=new T.Color("#8a8e91"),nightC=new T.Color("#ffffff");
  setInterval(()=>{try{const c=G.camera.position,d=Math.hypot(c.x-C[0],c.z-C[1]);grp.visible=d<FAR&&b.mesh.visible;timber.visible=d<NEAR;
    const e=G.MATS&&G.MATS.brick?G.MATS.brick[1].emissiveIntensity:0;if(Math.abs(e-lastE)>0.01){lastE=e;const k=clamp(e/0.8,0,1);
      const nb=window.NightLights&&!NightLights.off?Math.min(1,NightLights.bright*1.3):1;wingM.emissiveIntensity=e*1.05;woodM.emissiveIntensity=(0.15+k*0.75)*nb;glassM.emissiveIntensity=k*0.5*nb;LHM.color.copy(dayC).lerp(nightC,k);}
    API.stats.draws=1+(grp.visible?(timber.visible?4:3):0);}catch(err){}},300);
  API.ready=true;console.log("[B303]",JSON.stringify(API.stats));
}

/* ───────── 시작 ───────── */
(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=()=>{try{build();}catch(e){console.warn("[B303]",e);API.error=String(e);}};
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
