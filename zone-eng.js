/* 공과대학 구역 (zone-eng.js), 2026-11-29
   아랫공대 30~39동, 43, 43-1, 43-2, 44-1, 30-2(공대간이식당), 실험동 40~48(40, 41, 42, 42-1, 44, 45, 46, 47, 48, 48-1),
   윗공대 310(엔지니어하우스), 311, 312, 313, 314, 316, 그리고 붉은광장 바닥, 하유재 정자, 공대폭포 뒤 석축과 큰 물줄기를
   한 파일의 절차 모델로 다시 짓는다. 301, 302(eng-towers.js), 303(b303.js), 300(b300.js)은 건드리지 않는다.
   - 근거: 나무위키 '서울대학교/관악캠퍼스/시설 목록' 건물 사진(참고만, 텍스처로 쓰지 않음). 층수, 외장 색, 창 패턴, 필로티,
     계단탑, 번호 글자, 지붕(태양광, 돔)을 사진에서 읽었다. 사진이 없는 43-1 은 주변 신축 강의동 어휘로 추정.
     붉은광장(33, 34, 36, 37동 사이, 리모델링 뒤 베이지 판석과 적갈색 띠, 나무 칸, 둥근 벤치, 덮인 보행로),
     섬유광장 이름, 하유재(건축학과 학생들이 2008~2009년 수업으로 지은 정자, 39동이 건축학과)는 같은 문서 설명.
   - 배치: campus.json 외곽선(b.p) 그대로. 1층 바닥은 높은 쪽 지면 근처, 비탈 낮은 쪽은 아래층이 드러난다.
     32동 외곽선은 OSM 에서 섬유광장까지 한 덩어리로 그려져 있어 충돌과 맞게 덩어리 그대로 짓는다(실제는 ㄷ자, 한계).
   - 그리기 호출: 세 묶음(아랫공대, 실험동, 윗공대) 마다 외벽 아틀라스 1 + 마감 아틀라스 1 = 6, 폭포 물줄기 1. 합계 7.
     묶음의 첫 건물 b.mesh 에 합친 지오메트리를 싣고, 나머지 동 b.mesh 는 보이지 않는 재질(클릭, 카드, 충돌은 그대로).
     시야 거리(데스크톱 700m, 휴대폰 450m) 안에서는 아무 부품도 숨기지 않는다.
   - 텍스처: 모두 캔버스 절차 생성(외벽 아틀라스 8 x 4 칸, 마감 아틀라스 4 x 4 칸). 내려받는 파일 없음.
   - 밤 창: 발광 맵에 모든 창을 켜 그리고 NightLights.patch 가 칸(한 층 한 칸)마다 끈다. 칸마다 정점 속성 blit 로 씨앗을 달리 줌.
   - ?zeng=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다).
   API: window.ZoneEng = { ready, off, owns(b), stats } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.ZoneEng={ready:false,off:QS.get("zeng")==="0",stats:{},owns:()=>false};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=30;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 외벽 칸 이름(아틀라스 8열 x 4행, 한 칸 = 한 칸 폭 x 한 층) ───────── */
const TL={OR:0,BR:1,GY:2,BRICKW:3,BRICK:4,WHITE:5,SLOT:6,ROLL:7,
  GBLUE:8,GDARK:9,GTEAL:10,GREYR:11,WHITER:12,GREY:13,LOUV:14,DBRICK:15,
  BEIGE:16,BEIGEP:17,BAND:18,STORE:19,BASE:20,CHAMP:21,WFRED:22,TILEV:23,
  CB312:24,GREENR:25,SLAT:26,YELLOW:27,WWIN:28,DGREY:29,STAIRG:30,SHED:31};
const tileUV=(t,fu,fv)=>{const c=t&7,r=t>>3;return [(c+0.004+fu*0.992)/8,1-(r+1)/4+(0.004+fv*0.992)/4];};
/* 마감 칸(4 x 4): 0 흰 콘크리트 1 옥상 회색 2 풀 3 짙은 금속 4 나무 5 막돌 6 판석 7 기와 8 붉은 기둥 9 태양광 10 은색 금속 11 청록 금속 12~15 번호판 */
const TR={W:0,ROOF:1,GRASS:2,DARK:3,WOOD:4,RUBBLE:5,PAVE:6,GIWA:7,RED:8,SOLAR:9,SILVER:10,TEAL:11};
const trimUV=(r,fu,fv)=>{const c=r&3,w=r>>2;return [(c+0.01+fu*0.98)/4,1-(w+1)/4+(0.01+fv*0.98)/4];};
const SIGNS=[];// 번호판 글자, 순서 = 칸
const signUV=(i,fu,fv)=>{const cell=12+(i>>3),s=i&7;const c=cell&3,w=cell>>2;const sc=s&1,sr=s>>1;
  return [(c+(sc+0.03+fu*0.94)/2)/4,1-(w+1)/4+((3-sr)+0.05+fv*0.9)/4/4];};

/* ───────── 건물 표(사진 기준) ─────────
   fl 층수, fh 층고, bay 칸 폭, m 기본 칸, g 1층 칸, t 맨 위층 칸, e 짧은 변(< el m) 칸, base 지하 칸,
   cols n칸마다 흰 기둥, slab 층 띠 내밂, eave 처마 내밂, par 파라펫, pil 필로티 들임, kind 밤 용도,
   face(e,f,k,nb) 변별 칸, x 덧붙이기 */
const SPEC=[
 /* ── 아랫공대 ── */
 {id:"30",name:"공과대학",cl:0,fl:5,fh:3.6,m:TL.OR,g:TL.OR,e:TL.WHITE,el:9,cols:2,eave:0.6,par:1.1,rail:1,sign:"30"},
 {id:"30-2",name:"공대간이식당",cl:0,fl:1,fh:4.4,m:TL.GREY,g:TL.STORE,e:TL.GREY,el:6,eave:0.5,par:0.8,kind:0,sign:"30-2",x:"gongkan"},
 {id:"31",cl:0,fl:5,fh:3.6,m:TL.WHITER,e:TL.WHITE,el:9,eave:0.5,par:1.0,sign:"31",x:"tower31"},
 {id:"32",cl:0,fl:4,fh:3.7,m:TL.BR,e:TL.BRICK,el:8,slab:0.55,eave:0.7,par:0.9,sign:"32"},
 {id:"32-1",cl:0,fl:3,fh:4.0,m:TL.GTEAL,e:TL.BRICKW,el:12,eave:0.3,par:0.6,kind:0,sign:null,x:"louver321"},
 {id:"33",cl:0,fl:5,fh:3.7,m:TL.BRICKW,e:TL.BRICK,el:8,eave:0.4,par:1.0,sign:"33",face:(e,f,k,nb,md)=>md[0]>-12?TL.GDARK:-1},
 {id:"34",cl:0,fl:6,fh:3.6,m:TL.GREYR,e:TL.GREY,el:9,eave:0.4,par:1.0,sign:"34",solar:1,x:"stairglass"},
 {id:"35",cl:0,fl:5,fh:3.7,m:TL.LOUV,e:TL.WHITE,el:7,eave:0.5,par:1.0,sign:"35"},
 {id:"36",cl:0,fl:4,fh:3.7,m:TL.BR,e:TL.WHITE,el:9,cols:2,eave:0.6,par:1.0,sign:"36"},
 {id:"37",cl:0,fl:4,fh:3.7,m:TL.GY,e:TL.WHITE,el:9,cols:2,eave:0.6,par:1.0,sign:"37"},
 {id:"38",cl:0,fl:4,fh:4.0,m:TL.GBLUE,e:TL.BRICKW,el:0,pil:2.6,eave:0.5,par:0.9,sign:"38",face:(e,f,k,nb,md,b)=>e.L<22?TL.BRICKW:-1},
 {id:"39",cl:0,fl:6,fh:3.6,m:TL.SLAT,e:TL.WHITE,el:9,cols:3,pil:2.2,eave:0.5,par:1.0,sign:"39",solar:1},
 {id:"43",cl:0,fl:5,fh:3.8,m:TL.DBRICK,g:TL.STORE,e:TL.GREY,el:10,eave:0.2,par:0.8,sign:"43",face:(e,f,k,nb)=>(f===1&&k%3!==2)?TL.GREY:(k===0?TL.GDARK:-1)},
 {id:"43-1",cl:0,fl:4,fh:3.9,m:TL.WHITER,g:TL.STORE,e:TL.GREY,el:9,eave:0.3,par:0.9,sign:"43-1"},
 {id:"43-2",cl:0,fl:3,fh:4.0,m:TL.GREYR,g:TL.STORE,e:TL.GREY,el:12,eave:0.2,par:0.6,sign:"43-2",slope:1},
 {id:"44-1",cl:0,fl:4,fh:3.9,m:TL.BAND,g:TL.STORE,e:TL.BAND,el:0,eave:1.3,eaveT:TR.TEAL,par:0.9,kind:2,sign:null},
 /* ── 공대 연구소(130, 131, 133, 135) ── */
 {id:"130",cl:0,fl:3,fh:3.9,m:TL.BAND,g:TL.STORE,e:TL.WHITE,el:9,eave:0.5,par:0.9,sign:"130"},
 {id:"131",cl:0,fl:4,fh:3.9,m:TL.WHITER,e:TL.WHITE,el:8,eave:0.3,par:1.0,sign:"131"},
 {id:"133",cl:0,fl:5,fh:3.8,m:TL.GREYR,g:TL.STORE,e:TL.GREY,el:9,slab:0.5,eave:0.3,par:0.9,sign:"133"},
 {id:"135",cl:0,fl:4,fh:3.7,m:TL.BRICKW,e:TL.BRICK,el:8,eave:0.3,par:0.8,sign:null,x:"canopy481"},
 /* ── 실험동 ── */
 {id:"40",cl:1,fl:2,fh:4.6,m:TL.WHITE,g:TL.ROLL,e:TL.BRICK,el:12,eave:0.3,par:0.8,sign:"40",face:(e,f,k)=>f<=0&&k%3!==1?TL.BRICK:-1},
 {id:"41",cl:1,fl:2,fh:3.8,m:TL.GREYR,e:TL.GREY,el:9,eave:0.2,par:0.7,sign:"41",x:"stairbox"},
 {id:"42",cl:1,fl:3,fh:3.8,m:TL.BRICKW,e:TL.BRICK,el:9,eave:0.3,par:0.8,sign:"42"},
 {id:"42-1",cl:1,fl:2,fh:4.4,m:TL.GTEAL,g:TL.YELLOW,e:TL.GTEAL,el:0,eave:0.3,par:0.6,sign:"42-1"},
 {id:"44",cl:1,fl:3,fh:3.8,m:TL.WFRED,e:TL.WHITE,el:9,eave:0.4,par:0.9,sign:"44"},
 {id:"45",cl:1,fl:3,fh:3.8,m:TL.BEIGE,g:TL.BEIGE,e:TL.BEIGEP,el:9,eave:0.6,par:0.9,kind:0,sign:null,x:"entry45"},
 {id:"46",cl:1,fl:1,fh:4.6,m:TL.WWIN,e:TL.WHITE,el:6,eave:0.4,par:0.9,kind:0,sign:null,x:"domes"},
 {id:"47",cl:1,fl:3,fh:3.7,m:TL.BAND,e:TL.WHITE,el:16,eave:0.3,par:0.8,kind:0,sign:"47",x:"stairbox"},
 {id:"48",cl:1,fl:1,fh:4.4,m:TL.WWIN,e:TL.WHITE,el:5,eave:0.3,par:0.7,kind:0,sign:null,x:"portico"},
 {id:"48-1",cl:1,fl:1,fh:4.2,m:TL.BRICKW,e:TL.BRICK,el:8,eave:0.25,par:0.6,eaveT:TR.W,kind:0,sign:null,x:"canopy481"},
 /* ── 윗공대 ── */
 {id:"310",cl:2,fl:1,fh:5.6,m:TL.STORE,e:TL.STORE,el:0,eave:2.2,par:0.6,kind:0,sign:null,x:"truss310"},
 {id:"311",cl:2,fl:5,fh:3.8,m:TL.TILEV,e:TL.WHITE,el:9,eave:0.4,par:1.0,sign:"311",x:"eaveframe"},
 {id:"312",cl:2,fl:5,fh:3.9,m:TL.CB312,e:TL.WHITE,el:7,eave:0.3,par:1.0,sign:"312",cols:3},
 {id:"313",cl:2,fl:4,fh:4.0,m:TL.GDARK,e:TL.CHAMP,el:12,eave:0.2,par:0.8,sign:"313",fins:1,face:(e,f,k)=>k%3===0?TL.CHAMP:-1},
 {id:"314",cl:2,fl:5,fh:3.8,m:TL.GREENR,e:TL.GREY,el:10,eave:0.2,par:0.9,sign:"314",shade:1,x:"tower314"},
 {id:"PP2",name:"제2파워플랜트",cl:2,fl:3,fh:4.6,m:TL.GREY,g:TL.ROLL,e:TL.SHED,el:12,eave:0.2,par:0.7,kind:1,sign:null,x:"stack",face:(e,f,k)=>f===1&&k%2===0?TL.GREYR:-1},
 {id:"331",cl:2,fl:1,fh:5.0,m:TL.ROLL,e:TL.SHED,el:12,eave:0.6,par:0.4,kind:0,sign:"331"},
 {id:"316",cl:2,fl:4,fh:3.9,m:TL.WHITER,e:TL.WHITE,el:10,pil:2.4,eave:0.5,par:1.0,sign:"316"}];
const CLN=["아랫공대","실험동","윗공대"];
for(const s of SPEC)if(s.sign)s.si=SIGNS.push(s.sign)-1;

/* ───────── 지오메트리 도우미 ───────── */
function Acc(){return {p:[],n:[],u:[],c:[],l:[]};}
function vtx(A,q,l){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);A.l.push(l||0);}
function tri(A,a,b,c,l){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a,l);vtx(A,c,l);vtx(A,b,l);}else{vtx(A,a,l);vtx(A,b,l);vtx(A,c,l);}}
function quad(A,a,b,c,d,l){tri(A,a,b,c,l);tri(A,a,c,d,l);}
function toGeo(list){let n=0;for(const [A] of list)n+=A.p.length/3;
  const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),K=new Float32Array(n*3),L=new Float32Array(n);const g=new T.BufferGeometry();let off=0;
  for(const [A,mi] of list){const k=A.p.length/3;if(!k)continue;P.set(A.p,off*3);N.set(A.n,off*3);K.set(A.c,off*3);U.set(A.u,off*2);L.set(A.l,off);g.addGroup(off,k,mi);off+=k;}
  g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("normal",new T.BufferAttribute(N,3));g.setAttribute("uv",new T.BufferAttribute(U,2));
  g.setAttribute("color",new T.BufferAttribute(K,3));g.setAttribute("blit",new T.BufferAttribute(L,1));g.computeBoundingSphere();g.computeBoundingBox();return g;}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function polyDist(x,z,P){let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length]));return d;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function mid(a,c,n,d){return [(a[0]+c[0])/2+n[0]*d,(a[1]+c[1])/2+n[1]*d];}
function outN(a,c,P){const n=normRaw(a,c);const m=mid(a,c,n,0.2);return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
function offsetPoly(p,d){const n=p.length,out=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const n1=outN(a,b,p),n2=outN(b,c,p);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}
  return out;}
function clean(P){const o=[];for(const q of P){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.25)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.25)o.pop();
  // 거의 일직선인 꼭짓점 빼기(칸 나눔이 끊기지 않게)
  for(let i=0;i<o.length&&o.length>3;){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];
    const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/(Math.hypot(c[0]-a[0],c[1]-a[1])||1);if(cr<0.35)o.splice(i,1);else i++;}
  return o;}
function area(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];}return Math.abs(s/2);}

/* ───────── 텍스처(모두 절차 캔버스) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function facadeAtlas(SW){
  const SH=SW/2,TW=SW/8,TH=SH/4,ES=0.25;// 발광, 거칠기 맵은 1/4 크기
  const [c,g]=cv(SW,SH),[ce,ge]=cv(SW*ES,SH*ES),[cr,gr]=cv(SW*ES,SH*ES);
  ge.fillStyle="#000";ge.fillRect(0,0,SW*ES,SH*ES);gr.fillStyle="rgb(0,230,0)";gr.fillRect(0,0,SW*ES,SH*ES);
  const BW=3.6,FHH=3.8,mx=TW/BW,my=TH/FHH;let X0=0,Y0=0;
  // m 단위(왼쪽 아래 원점) → 캔버스
  const RX=x=>X0+x*mx,RY=y=>Y0+TH-y*my;
  const F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(RX(x),RY(y+h),w*mx,h*my);};
  const E=(col,x,y,w,h)=>{ge.fillStyle=col;ge.fillRect(RX(x)*ES,RY(y+h)*ES,w*mx*ES,h*my*ES);};
  const RM=(r,m,x,y,w,h)=>{gr.fillStyle=`rgb(0,${r},${m})`;gr.fillRect(RX(x)*ES,RY(y+h)*ES,w*mx*ES,h*my*ES);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:250;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(X0+rnd()*TW,Y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}};
  const streaks=(a)=>{for(let i=0;i<5;i++){const x=X0+rnd()*TW,w=2+rnd()*6;const gd=g.createLinearGradient(0,Y0,0,Y0+TH);gd.addColorStop(0,`rgba(60,55,50,${a})`);gd.addColorStop(1,"rgba(60,55,50,0)");g.fillStyle=gd;g.fillRect(x,Y0,w,TH);}};
  const conc=(col,x,y,w,h)=>{F(col,x,y,w,h);};
  const brick=(pal,mortar,x,y,w,h)=>{F(mortar,x,y,w,h);const ch=0.075,cw=0.23;let r=0;
    for(let yy=y;yy<y+h-0.01;yy+=ch,r++){for(let xx=x-(r%2)*cw/2;xx<x+w;xx+=cw){const q=rnd(),k=0.86+rnd()*0.26;const cc=pal[q<0.12?0:q<0.3?1:2];
        g.fillStyle=`rgb(${cc[0]*k|0},${cc[1]*k|0},${cc[2]*k|0})`;const xa=Math.max(xx,x),xb=Math.min(xx+cw-0.012,x+w);if(xb>xa)g.fillRect(RX(xa),RY(Math.min(yy+ch-0.012,y+h)),(xb-xa)*mx,(ch-0.012)*my);}}};
  const ORB=[[150,70,40],[205,110,70],[214,120,76]],DBR=[[70,45,36],[104,66,50],[92,58,44]],RDB=[[130,58,40],[176,86,62],[160,74,52]],GBR=[[70,72,74],[98,100,102],[86,88,90]];
  const panel=(col,jx,jy,x,y,w,h,jc)=>{F(col,x,y,w,h);g.fillStyle=jc||"rgba(0,0,0,0.22)";for(let xx=x+jx;xx<x+w-0.01;xx+=jx)g.fillRect(RX(xx)-1,RY(y+h),2,h*my);for(let yy=y+jy;yy<y+h-0.01;yy+=jy)g.fillRect(RX(x),RY(yy)-1,w*mx,2);};
  const GL={blue:["#8fc3e6","#3f7fb0","#25557c"],dark:["#8c9aa4","#46545e","#273038"],teal:["#9fd0c8","#4f8f88","#2f5e5a"],clear:["#a8bcc6","#5d7580","#33434c"],green:["#a6cdb3","#5a8f72","#355a48"]};
  // 창: 들인 그늘, 유리 그라데이션, 블라인드, 멀리언, 발광, 거칠기
  const win=(x,y,w,h,o)=>{o=o||{};const gc=GL[o.glass||"clear"],fr=o.frame||"#eef0ee",dp=o.depth==null?0.12:o.depth;
    if(dp>0){F("#2e2f30",x-0.03,y,w+0.06,h);}
    const gx=x+dp*0.6,gy=y+0.02,gw=w-dp*0.9,gh=h-dp*1.1;
    const gd=g.createLinearGradient(RX(gx),RY(gy+gh),RX(gx+gw*0.7),RY(gy));gd.addColorStop(0,gc[0]);gd.addColorStop(0.45,gc[1]);gd.addColorStop(1,gc[2]);g.fillStyle=gd;g.fillRect(RX(gx),RY(gy+gh),gw*mx,gh*my);
    if(o.blind!==false&&rnd()<0.65){g.fillStyle=`rgba(${225+rnd()*25|0},${220+rnd()*25|0},${205+rnd()*20|0},0.75)`;g.fillRect(RX(gx),RY(gy+gh),gw*mx,gh*my*(0.12+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.13)";g.fillRect(RX(gx+gw*0.1),RY(gy+gh),gw*mx*0.15,gh*my*0.7);
    const mu=o.mull||1.2;g.fillStyle=fr;const nm=Math.max(1,Math.round(gw/mu));for(let k=0;k<=nm;k++){const xx=gx+gw*k/nm;g.fillRect(RX(xx)-1.5,RY(gy+gh),3,gh*my);}
    g.fillRect(RX(gx),RY(gy+gh)-1,gw*mx,3);g.fillRect(RX(gx),RY(gy)-2,gw*mx,3);if(o.tr)g.fillRect(RX(gx),RY(gy+gh*o.tr)-1,gw*mx,2.5);
    if(dp>0){g.fillStyle="rgba(0,0,0,0.42)";g.fillRect(RX(x),RY(y+h),w*mx,dp*my*0.9);g.fillRect(RX(x),RY(y+h),dp*mx*0.6,h*my);}
    if(o.sill){F(o.sill,x-0.06,y-0.08,w+0.12,0.09);}
    RM(o.rough||40,o.metal||110,gx,gy,gw,gh);
    if(o.lit!==false)E(o.lc||"#ffe2b4",gx+0.05,gy+0.05,gw-0.1,gh-0.1);};
  const louvV=(x,y,w,h,sp,sw,col,sh)=>{for(let xx=x+sp/2;xx<x+w;xx+=sp){g.fillStyle=sh||"rgba(0,0,0,0.3)";g.fillRect(RX(xx)+sw*mx*0.5,RY(y+h),Math.max(1,sw*mx*0.4),h*my);g.fillStyle=col;g.fillRect(RX(xx)-sw*mx/2,RY(y+h),sw*mx,h*my);RM(180,30,xx-sw/2,y,sw,h);}};
  const at=(t,fn)=>{X0=(t&7)*TW;Y0=(t>>3)*TH;sd=1000+t*37;fn();};
  /* 1970년대 공대: 흰 콘크리트 테 + 띠창 + 허리벽(주황 벽돌, 짙은 벽돌, 회색) */
  const band70=(t,spand)=>at(t,()=>{conc("#e9e7e1",0,0,BW,FHH);noise(TW*TH/80,0.06);
    spand(0.02,0.0,BW-0.04,1.05);F("#f4f3ef",0,1.05,BW,0.1);// 창대
    win(0.08,1.15,BW-0.16,1.95,{frame:"#f2f2ee",mull:0.9,tr:0.72,depth:0.1});
    F("#ecebe6",0,3.1,BW,0.7);g.fillStyle="rgba(0,0,0,0.18)";g.fillRect(RX(0),RY(3.1),TW,3);streaks(0.06);});
  band70(TL.OR,(x,y,w,h)=>brick(ORB,"#d9cbbb",x,y,w,h));
  band70(TL.BR,(x,y,w,h)=>brick(DBR,"#8a7a6c",x,y,w,h));
  band70(TL.GY,(x,y,w,h)=>{conc("#b9bab6",x,y,w,h);panel("#b4b6b3",1.2,9,x,y,w,h);});
  /* 붉은 벽돌 + 창 둘 */
  at(TL.BRICKW,()=>{brick(RDB,"#c8b7a6",0,0,BW,FHH);for(const x of [0.35,1.95]){F("#cfc8bb",x-0.05,2.85,1.4,0.16);win(x,0.95,1.3,1.85,{frame:"#e9ebe8",mull:0.65,tr:0.7,sill:"#d8d2c6"});}});
  at(TL.BRICK,()=>{brick(RDB,"#c8b7a6",0,0,BW,FHH);});
  at(TL.WHITE,()=>{conc("#ecebe6",0,0,BW,FHH);noise(TW*TH/70,0.06);streaks(0.05);F("#e2e1dc",0,3.72,BW,0.08);});
  at(TL.SLOT,()=>{conc("#eeede8",0,0,BW,FHH);noise(TW*TH/70,0.05);win(1.2,1.0,1.2,1.6,{frame:"#2e3236",mull:1.2,depth:0.18});});
  at(TL.ROLL,()=>{brick(DBR,"#857464",0,0,BW,FHH);F("#a9adb0",0.25,0,3.1,3.4);g.fillStyle="rgba(0,0,0,0.2)";for(let y=0.1;y<3.4;y+=0.12)g.fillRect(RX(0.25),RY(y),3.1*mx,1.5);F("#7d8184",0.15,3.4,3.3,0.25);RM(120,160,0.25,0,3.1,3.4);});
  /* 유리 커튼월 */
  const curtain=(t,gl,fr,mu,tr)=>at(t,()=>{F(fr,0,0,BW,FHH);win(0,0.0,BW,FHH-0.0,{glass:gl,frame:fr,mull:mu,tr:tr,depth:0,blind:true});F(fr,0,0,BW,0.12);F(fr,0,3.0,BW,0.12);g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(RX(0),RY(3.0),TW,2);});
  curtain(TL.GBLUE,"blue","#d6dde2",1.2,0.8);curtain(TL.GDARK,"dark","#3a4046",1.2,0.82);curtain(TL.GTEAL,"teal","#e8ecea",0.9,0.78);
  /* 금속 패널 + 띠창 */
  const ribbon=(t,pc,gl,fr,jc)=>at(t,()=>{panel(pc,1.2,0.95,0,0,BW,FHH,jc);noise(TW*TH/120,0.04);win(0,1.05,BW,1.5,{glass:gl,frame:fr,mull:1.8,depth:0.06});F(pc,0,2.55,BW,0.06);});
  ribbon(TL.GREYR,"#9ea3a7","clear","#5a6066");ribbon(TL.WHITER,"#e6e7e4","teal","#f4f4f2","rgba(0,0,0,0.12)");ribbon(TL.GREENR,"#a7adb2","green","#6a7176");
  at(TL.GREY,()=>{panel("#a2a7ab",1.2,0.95,0,0,BW,FHH);noise(TW*TH/120,0.04);});
  at(TL.LOUV,()=>{conc("#ecebe6",0,0,BW,FHH);win(0.1,0.9,BW-0.2,2.3,{frame:"#e8e8e4",mull:1.0,depth:0.15});louvV(0.1,0.25,BW-0.2,3.2,0.24,0.07,"#8d9499");F("#e9e8e3",0,3.45,BW,0.35);F("#d8d7d2",0,0,BW,0.25);});
  at(TL.DBRICK,()=>{brick(GBR,"#5a5b5c",0,0,BW,FHH);win(0.5,0.6,0.9,2.7,{frame:"#2b2f33",mull:0.9,depth:0.12,glass:"dark"});win(2.0,0.6,0.9,2.7,{frame:"#2b2f33",mull:0.9,depth:0.12,glass:"dark"});});
  at(TL.BEIGE,()=>{conc("#cbbfa8",0,0,BW,FHH);noise(TW*TH/50,0.08);for(let y=0.4;y<FHH;y+=0.45){g.fillStyle="rgba(80,60,40,0.10)";g.fillRect(RX(0),RY(y),TW,1);}win(1.1,1.2,1.4,1.4,{frame:"#3a3a36",mull:0.7,depth:0.22,sill:"#b8ad98"});streaks(0.08);});
  at(TL.BEIGEP,()=>{conc("#cbbfa8",0,0,BW,FHH);noise(TW*TH/50,0.08);for(let y=0.4;y<FHH;y+=0.45){g.fillStyle="rgba(80,60,40,0.10)";g.fillRect(RX(0),RY(y),TW,1);}streaks(0.08);});
  at(TL.BAND,()=>{conc("#f0f0ec",0,0,BW,FHH);win(0,0.95,BW,2.3,{glass:"clear",frame:"#f4f4f2",mull:1.2,depth:0.05,tr:0.25});F("#e6e6e2",0,0,BW,0.95);F("#d6d6d2",0,0.9,BW,0.06);F("#e6e6e2",0,3.25,BW,0.55);});
  at(TL.STORE,()=>{F("#dcdedc",0,0,BW,FHH);win(0.05,0.05,BW-0.1,3.1,{glass:"clear",frame:"#4a4f54",mull:1.2,depth:0.05,blind:false,tr:0.7,lc:"#fff0d6"});F("#c4c6c4",0,3.15,BW,0.65);});
  at(TL.BASE,()=>{conc("#b8b7b1",0,0,BW,FHH);noise(TW*TH/40,0.08);for(let y=0.5;y<FHH;y+=0.5){g.fillStyle="rgba(0,0,0,0.08)";g.fillRect(RX(0),RY(y),TW,1.5);}win(0.6,2.5,2.4,0.8,{frame:"#3a3e42",mull:0.8,depth:0.1});streaks(0.1);});
  at(TL.CHAMP,()=>{panel("#c9b9a1",1.2,1.27,0,0,BW,FHH,"rgba(60,50,40,0.35)");noise(TW*TH/100,0.05);F("#2d3135",0,0,0.12,FHH);F("#2d3135",BW-0.12,0,0.12,FHH);RM(110,180,0,0,BW,FHH);});
  at(TL.WFRED,()=>{conc("#eeede8",0,0,BW,FHH);brick(RDB,"#c8b7a6",0.35,0.1,1.2,FHH-0.5);win(1.95,1.0,1.3,1.6,{frame:"#e8e9e6",mull:0.65,depth:0.12});F("#eeede8",0,FHH-0.4,BW,0.4);});
  at(TL.TILEV,()=>{panel("#efeee9",0.6,0.3,0,0,BW,FHH,"rgba(0,0,0,0.08)");win(0.7,0.15,0.8,3.5,{glass:"teal",frame:"#2f6c6a",mull:0.8,tr:0.3,depth:0.1});win(2.1,0.15,0.8,3.5,{glass:"teal",frame:"#2f6c6a",mull:0.8,tr:0.3,depth:0.1});});
  at(TL.CB312,()=>{conc("#d9dad6",0,0,BW,FHH);noise(TW*TH/60,0.07);F("#c9cac6",0,0,BW,1.0);win(0.05,1.0,BW-0.1,1.75,{frame:"#3b4046",mull:1.2,depth:0.35,glass:"dark"});F("#e4e5e1",0,2.75,BW,1.05);g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(RX(0),RY(2.75),TW,4);streaks(0.07);});
  at(TL.SLAT,()=>{conc("#eeede8",0,0,BW,FHH);win(0.15,0.75,BW-0.3,2.5,{frame:"#e8e8e4",mull:1.1,depth:0.2});louvV(0.15,0.4,BW-0.3,3.0,0.2,0.08,"#c9b593","rgba(60,40,20,0.35)");F("#eeede8",0,3.4,BW,0.4);F("#e2e1dc",0,0,BW,0.4);});
  at(TL.YELLOW,()=>{F("#e7c43a",0,0,BW,FHH);panel("#e2bd2f",1.2,1.9,0,0,BW,FHH,"rgba(80,60,0,0.25)");win(0.4,0.0,2.8,2.6,{glass:"teal",frame:"#e8ecea",mull:0.9,depth:0.05,blind:false});});
  at(TL.WWIN,()=>{conc("#ecebe4",0,0,BW,FHH);noise(TW*TH/60,0.06);win(0.9,1.0,1.8,1.7,{frame:"#8a4a3a",mull:0.6,tr:0.7,depth:0.18,sill:"#d6d2c6"});streaks(0.06);});
  at(TL.DGREY,()=>{brick(GBR,"#5a5b5c",0,0,BW,FHH);});
  at(TL.STAIRG,()=>{F("#cfd5d8",0,0,BW,FHH);win(0,0,BW,FHH,{glass:"clear",frame:"#d8dcde",mull:0.9,depth:0,tr:0.5,blind:false});g.strokeStyle="rgba(40,45,50,0.6)";g.lineWidth=3;g.beginPath();g.moveTo(RX(0.2),RY(0.3));g.lineTo(RX(3.4),RY(1.9));g.moveTo(RX(3.4),RY(2.0));g.lineTo(RX(0.2),RY(3.6));g.stroke();});
  at(TL.SHED,()=>{F("#b7bcc0",0,0,BW,FHH);g.fillStyle="rgba(0,0,0,0.16)";for(let x=0.05;x<BW;x+=0.15)g.fillRect(RX(x),RY(FHH),1.5,TH);RM(90,200,0,0,BW,FHH);});
  const map=tx(c,true),emi=tx(ce,true),rmt=tx(cr,false);return {map,emi,rmt};}
function trimAtlas(S){const [c,g]=cv(S,S);const C=S/4;sd=77;
  const cell=(r,fn)=>{const x=(r&3)*C,y=(r>>2)*C;g.save();g.beginPath();g.rect(x,y,C,C);g.clip();g.translate(x,y);fn();g.restore();};
  const speck=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:250;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(rnd()*C,rnd()*C,1+rnd()*2,1+rnd()*2);}};
  cell(TR.W,()=>{g.fillStyle="#ecebe6";g.fillRect(0,0,C,C);speck(C*C/30,0.05);});
  cell(TR.ROOF,()=>{g.fillStyle="#9fa09b";g.fillRect(0,0,C,C);speck(C*C/8,0.09);g.fillStyle="rgba(0,0,0,0.08)";for(let i=0;i<C;i+=C/8)g.fillRect(0,i,C,1);});
  cell(TR.GRASS,()=>{g.fillStyle="#5c7a3e";g.fillRect(0,0,C,C);for(let i=0;i<C*C/12;i++){g.fillStyle=`rgba(${50+rnd()*60|0},${90+rnd()*70|0},${30+rnd()*30|0},0.6)`;g.fillRect(rnd()*C,rnd()*C,1+rnd()*2,2+rnd()*3);}});
  cell(TR.DARK,()=>{g.fillStyle="#2e3337";g.fillRect(0,0,C,C);speck(C*C/40,0.05);});
  cell(TR.WOOD,()=>{g.fillStyle="#a8784a";g.fillRect(0,0,C,C);for(let i=0;i<C;i+=2){g.fillStyle=`rgba(${70+rnd()*40|0},${40+rnd()*20|0},20,${0.1+rnd()*0.15})`;g.fillRect(0,i,C,1);}});
  cell(TR.RUBBLE,()=>{g.fillStyle="#4b4740";g.fillRect(0,0,C,C);// 막돌 쌓기: 불규칙한 다각형 돌
    for(let i=0;i<70;i++){const x=rnd()*C,y=rnd()*C,r=C*(0.05+rnd()*0.06);const k=0.75+rnd()*0.4;g.fillStyle=`rgb(${150*k|0},${142*k|0},${128*k|0})`;g.beginPath();const n=5+(rnd()*3|0);
      for(let j=0;j<n;j++){const a=j/n*6.283+rnd()*0.5,rr=r*(0.7+rnd()*0.5);g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.8);}g.closePath();g.fill();g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(x-r*0.6,y+r*0.5,r*1.2,2);}
    for(let i=0;i<120;i++){g.fillStyle=`rgba(${60+rnd()*40|0},${90+rnd()*40|0},${40},0.35)`;g.fillRect(rnd()*C,rnd()*C,2+rnd()*4,1+rnd()*3);}});
  cell(TR.PAVE,()=>{// 2m 판: 0.5m 베이지 판석 4 x 4, 가장자리 적갈색 띠
    g.fillStyle="#8a5a46";g.fillRect(0,0,C,C);const s=C/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const k=0.9+rnd()*0.15;const edge=i===0||j===0;
      g.fillStyle=edge?`rgb(${150*k|0},${92*k|0},${72*k|0})`:`rgb(${206*k|0},${192*k|0},${168*k|0})`;g.fillRect(i*s+1.5,j*s+1.5,s-3,s-3);}speck(C*C/20,0.06);});
  cell(TR.GIWA,()=>{g.fillStyle="#3c3f42";g.fillRect(0,0,C,C);for(let x=0;x<C;x+=C/10){g.fillStyle="#55595d";g.fillRect(x,0,C/20,C);g.fillStyle="rgba(0,0,0,0.35)";g.fillRect(x+C/20,0,2,C);}
    for(let y=0;y<C;y+=C/8){g.fillStyle="rgba(0,0,0,0.2)";g.fillRect(0,y,C,2);}});
  cell(TR.RED,()=>{g.fillStyle="#8a3d2a";g.fillRect(0,0,C,C);for(let i=0;i<C;i+=3){g.fillStyle=`rgba(40,10,5,${rnd()*0.15})`;g.fillRect(i,0,1,C);}});
  cell(TR.SOLAR,()=>{g.fillStyle="#1d2a44";g.fillRect(0,0,C,C);g.fillStyle="#9aa6b8";for(let i=0;i<=6;i++){g.fillRect(i*C/6-1,0,2,C);g.fillRect(0,i*C/6-1,C,2);}
    const gd=g.createLinearGradient(0,0,C,C);gd.addColorStop(0,"rgba(255,255,255,0.18)");gd.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gd;g.fillRect(0,0,C,C);});
  cell(TR.SILVER,()=>{const gd=g.createLinearGradient(0,0,0,C);gd.addColorStop(0,"#f2f4f6");gd.addColorStop(1,"#b5bcc3");g.fillStyle=gd;g.fillRect(0,0,C,C);g.fillStyle="rgba(0,0,0,0.12)";for(let x=0;x<C;x+=C/12)g.fillRect(x,0,1.5,C);});
  cell(TR.TEAL,()=>{g.fillStyle="#3f8f86";g.fillRect(0,0,C,C);g.fillStyle="rgba(255,255,255,0.12)";for(let x=0;x<C;x+=C/10)g.fillRect(x,0,2,C);});
  // 번호판: 칸 하나 = 가로 2 x 세로 4 자리, 흰 바탕에 짙은 회색 숫자(사진의 꼭대기 번호 글자)
  for(let i=0;i<SIGNS.length&&i<32;i++){const cellI=12+(i>>3),s=i&7;const x=(cellI&3)*C+(s&1)*C/2,y=(cellI>>2)*C+(s>>1)*C/4;
    g.fillStyle="#eeede8";g.fillRect(x,y,C/2,C/4);g.fillStyle="#3c4044";g.textAlign="center";g.textBaseline="middle";
    const t=SIGNS[i];g.font=`700 ${(C/4*(t.length>3?0.62:0.78))|0}px 'Noto Sans KR',Arial,sans-serif`;g.fillText(t,x+C/4,y+C/8+1);}
  return tx(c,true);}

/* ───────── 밤 ───────── */
function nightK(G){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

/* ───────── 짓기 도우미 ───────── */
let G=null,gh=null;
function box(A,q,y0,w,h,d,ry,r,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]]]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const t=trimUV(r,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.6:0.9)];});quad(A,L[0],L[1],L[2],L[3]);}}
// 외벽 칸 상자(아틀라스 칸으로 네 옆면)
function fbox(A,q,y0,w,h,d,ry,t,fh,bay,kind){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,lz)=>[q[0]+lx*cs-lz*sn,q[1]+lx*sn+lz*cs];
  const C=[P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)];return walls(A,C,{Y0:y0,FH:fh,BAY:bay||3.6,f0:()=>0,f1:Math.round(h/fh),tile:()=>t,kind:kind||1,seed:hash(q[0]|0,q[1]|0,7)});}
/* 벽: 변마다 칸 x 층. 칸 아래는 지면 - 0.6m 까지만 */
function walls(A,P,o){let n=0;const BAY=o.BAY||3.6,FH=o.FH;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.2)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/BAY));const e={a,c,L,n:nn,i};const f0=o.f0(e);
    for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);
      for(let f=f0;f<o.f1;f++){const y0=o.Y0+f*FH,y1=y0+FH;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=o.tile(e,md,f,k,nb);if(tl<0)continue;
        const shade=(0.84+0.16*Math.abs(nn[0]))*(f<=0?0.93:1);const bl=(o.kind!=null?o.kind:1)+0.05+0.9*hash(i*31+k,f+50,(o.seed*1e4)|0);
        const V=(p,y)=>{const uv=tileUV(tl,(p===pa?0:1),clamp((y-y0)/FH,0,1));return [p[0],y,p[1],nn[0],0,nn[1],uv[0],uv[1],shade*clamp(0.74+0.26*(y-Math.min(ga,gc))/3,0.74,1)];};
        quad(A,V(pa,Math.min(ba,y1)),V(pc,Math.min(bc,y1)),V(pc,y1),V(pa,y1),bl);n++;}}}
  return n;}
// 처마 띠: 바깥으로 d 내민 판 y0~y1, 안쪽은 yr 까지 파라펫(yr<y1 일 때)
function eaveRing(A,P,d,y0,y1,yr,r){const Q=offsetPoly(P,d);r=r||0;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);
    const TV=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(r,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,TV(qa,y0,no[0],0,no[1],0,0,0.95),TV(qc,y0,no[0],0,no[1],1,0,0.95),TV(qc,y1,no[0],0,no[1],1,1,0.95),TV(qa,y1,no[0],0,no[1],0,1,0.95));
    quad(A,TV(a,y1,0,1,0,0,0,1),TV(c,y1,0,1,0,1,0,1),TV(qc,y1,0,1,0,1,1,1),TV(qa,y1,0,1,0,0,1,1));
    if(d>0.05)quad(A,TV(a,y0,0,-1,0,0,0,0.55),TV(qa,y0,0,-1,0,0,1,0.55),TV(qc,y0,0,-1,0,1,1,0.55),TV(c,y0,0,-1,0,1,0,0.55));
    if(yr<y1-0.05){const ii=offsetPoly(P,-0.3);quad(A,TV(ii[i],yr,-no[0],0,-no[1],0,0,0.78),TV(ii[j],yr,-no[0],0,-no[1],1,0,0.78),TV(ii[j],y1,-no[0],0,-no[1],1,1,0.78),TV(ii[i],y1,-no[0],0,-no[1],0,1,0.78));
      quad(A,TV(ii[i],y1,0,1,0,0,0,1),TV(ii[j],y1,0,1,0,1,0,1),TV(c,y1,0,1,0,1,1,1),TV(a,y1,0,1,0,0,1,1));}}}
function roof(A,P,y,r,k){let ix;try{ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);}catch(e){ix=[];}
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%8)+8)%8/8,((v[1]%8)+8)%8/8);return [v[0],y,v[1],0,1,0,t[0],t[1],k||0.9];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
function signQuad(A,si,c,n,y,w,h){const rr=[n[1],-n[0]],off=0.06;
  const Q=(dx,dy,fu,fv)=>{const p=[c[0]+rr[0]*dx+n[0]*off,y+dy,c[1]+rr[1]*dx+n[1]*off];const t=signUV(si,fu,fv);return [p[0],p[1],p[2],n[0],0,n[1],t[0],t[1],1];};
  quad(A,Q(-w/2,0,1,0),Q(w/2,0,0,0),Q(w/2,h,0,1),Q(-w/2,h,1,1));}
// 기운 판(태양광): 가운데 c, 높이 y, 가로 w(ry 방향) x 깊이 d, 앞쪽(남, +z)으로 tilt
function panelTilt(A,c,y,w,d,ry,tilt,r){const cs=Math.cos(ry),sn=Math.sin(ry);const dz=Math.cos(tilt)*d/2,dy=Math.sin(tilt)*d/2;
  const P=(lx,ly,lz)=>[c[0]+lx*cs-lz*sn,y+ly,c[1]+lx*sn+lz*cs];const nl=[0,Math.cos(tilt),Math.sin(tilt)];const nw=[nl[0]*cs-nl[2]*sn,nl[1],nl[0]*sn+nl[2]*cs];
  const V=(p,fu,fv,k,n)=>{const t=trimUV(r,fu,fv);return [p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],k];};
  const a=P(-w/2,dy,-dz),b=P(w/2,dy,-dz),c2=P(w/2,-dy,dz),d2=P(-w/2,-dy,dz);
  quad(A,V(a,0,1,1,nw),V(b,1,1,1,nw),V(c2,1,0,1,nw),V(d2,0,0,1,nw));const nd=[-nw[0],-nw[1],-nw[2]];quad(A,V(a,0,1,0.4,nd),V(d2,0,0,0.4,nd),V(c2,1,0,0.4,nd),V(b,1,1,0.4,nd));
  box(A,[(d2[0]+c2[0])/2,(d2[2]+c2[2])/2],y-0.6,0.08,0.6-dy,0.08,ry,TR.DARK,0.8);}
function longest(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={a,c,L,i,n:outN(a,c,P),ry:Math.atan2(c[1]-a[1],c[0]-a[0])};}return best;}
function inside(P,c,r){// c 근처에서 외곽선 안쪽으로 r 떨어진 점
  if(pip(c[0],c[1],P)&&polyDist(c[0],c[1],P)>r)return c;let best=null;
  for(let x=-40;x<=40;x+=2)for(let z=-40;z<=40;z+=2){const q=[c[0]+x,c[1]+z];if(!pip(q[0],q[1],P))continue;const d=polyDist(q[0],q[1],P);if(d<r)continue;const s=Math.hypot(x,z);if(!best||s<best.s)best={q,s};}
  return best?best.q:c;}
const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};

/* ───────── 건물 하나 ───────── */
function buildOne(b,S,F,Tm){
  const P=clean(b.p);if(P.length<3)return null;
  // 바닥 = 외곽선 둘레 2m 간격 지면 최저값(공통 규칙). 비탈이 크면 높은 쪽에서도 두 개 층이 보이게 층을 더함
  let gmx=-1e9,gmn=1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.ceil(L/2));
    for(let k=0;k<n;k++){const t=k/n,h=gh(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t);gmx=Math.max(gmx,h);gmn=Math.min(gmn,h);}}
  const rng=gmx-gmn;const FH=S.fh,BAY=S.bay||3.6;
  const Y0=gmn+0.05,FMIN=0;
  if(!S.fl0)S.fl0=S.fl;S.fl=Math.max(S.fl0,Math.ceil(rng/FH)+Math.min(2,S.fl0));
  const YT=Y0+S.fl*FH;const kind=S.kind!=null?S.kind:1;const seed=hash(b.c[0]|0,b.c[1]|0,3);
  const PI=S.pil?offsetPoly(P,-S.pil):null;
  const pick=(e,md,f,k,nb)=>{if(f<0)return S.pil?TL.STORE:TL.BASE;
    if(S.face){const t=S.face(e,f,k,nb,md,b);if(t>=0)return t;}
    if(S.el&&e.L<S.el)return S.e;
    if(f===0&&S.g!=null)return S.g;if(f===S.fl-1&&S.t!=null)return S.t;return S.m;};
  let nw=0;
  if(PI){nw+=walls(F,PI,{Y0,FH,BAY,f0:()=>FMIN,f1:1,kind,seed,tile:(e,md,f)=>f<0?TL.BASE:TL.STORE});
    nw+=walls(F,P,{Y0,FH,BAY,f0:()=>1,f1:S.fl,kind,seed,tile:pick});
    // 필로티 천장과 기둥
    for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=PI[i],qc=PI[j];const y=Y0+FH;
      const TV=(p,fu,fv)=>{const t=trimUV(TR.W,fu,fv);return [p[0],y,p[1],0,-1,0,t[0],t[1],0.62];};quad(Tm,TV(a,0,0),TV(qa,0,1),TV(qc,1,1),TV(c,1,0));
      const no=outN(a,c,P),L=Math.hypot(c[0]-a[0],c[1]-a[1]),nc=Math.max(1,Math.round(L/7.2)),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      for(let k=0;k<nc;k++){const t=k/nc;const p=[a[0]+(c[0]-a[0])*t-no[0]*0.45,a[1]+(c[1]-a[1])*t-no[1]*0.45];const g0=gh(p[0],p[1]);if(g0>y-0.5)continue;
        box(Tm,p,Math.min(g0,Y0)-0.3,0.6,y-Math.min(g0,Y0)+0.3,0.6,ry,TR.W,0.95);}}}
  else nw+=walls(F,P,{Y0,FH,BAY,f0:()=>FMIN,f1:S.fl,kind,seed,tile:pick});
  // 층 띠(흰 슬래브 내밂)
  if(S.slab)for(let f=1;f<S.fl;f++){const y=Y0+f*FH;eaveRing(Tm,P,S.slab,y-0.16,y+0.1,y+0.1);}
  // 흰 기둥(n칸마다)
  if(S.cols){for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<10)continue;const no=outN(a,c,P),nb=Math.max(1,Math.round(L/BAY)),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let k=0;k<=nb;k+=S.cols){const t=k/nb;const p=[a[0]+(c[0]-a[0])*t+no[0]*0.18,a[1]+(c[1]-a[1])*t+no[1]*0.18];const g0=gh(p[0]+no[0]*0.5,p[1]+no[1]*0.5);
      const yb=Math.min(g0,Y0+(PI?0:FMIN*FH))-0.4;box(Tm,p,yb,0.5,YT+(S.par||0)-yb,0.42,ry,TR.W,0.97);}}}
  // 세로 지느러미(313)
  if(S.fins){for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<6)continue;const no=outN(a,c,P),nb=Math.max(1,Math.round(L/BAY)),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let k=1;k<nb;k++){const t=k/nb;const p=[a[0]+(c[0]-a[0])*t+no[0]*0.3,a[1]+(c[1]-a[1])*t+no[1]*0.3];box(Tm,p,Y0-0.2,0.18,YT-Y0+0.4,0.6,ry,TR.DARK,0.9);}}}
  // 가로 차양(314)
  if(S.shade){for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<12)continue;const no=outN(a,c,P),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let f=1;f<S.fl;f++){const p=[(a[0]+c[0])/2+no[0]*0.5,(a[1]+c[1])/2+no[1]*0.5];box(Tm,p,Y0+f*FH+2.75,L-1.2,0.08,1.0,ry,TR.SILVER,1);}}}
  // 꼭대기: 처마, 파라펫, 옥상
  const par=S.par||0.9,eav=S.eave||0.2;
  eaveRing(Tm,P,eav,YT,YT+par,YT+0.2,S.eaveT||TR.W);roof(Tm,P,YT+0.2,TR.ROOF,0.86);
  if(S.rail){const Q=offsetPoly(P,-0.15);for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
    box(Tm,[(a[0]+c[0])/2,(a[1]+c[1])/2],YT+par+0.9,L,0.06,0.06,ry,TR.DARK,0.9);const n=Math.max(1,Math.round(L/2));for(let k=0;k<=n;k++)box(Tm,[a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n],YT+par,0.05,0.92,0.05,ry,TR.DARK,0.9);}}
  const LG=longest(P);const ar=area(P);
  // 옥상 계단실, 설비
  if(S.fl>=2){const c0=inside(P,b.c,5);const w=clamp(Math.sqrt(ar)*0.22,4,9);box(Tm,c0,YT+0.2,w,3.0,w*0.7,LG.ry,TR.W,1);
    sd=(seed*1e6|0)+11;for(let k=0;k<4;k++){const q=inside(P,[c0[0]+(rnd()-0.5)*16,c0[1]+(rnd()-0.5)*16],2.5);box(Tm,q,YT+0.2,1.3,1.1,1.0,LG.ry,TR.ROOF,0.75);}}
  // 태양광 줄(남향, +z)
  let nsol=0;if(S.solar){const Q=P;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of Q){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);z0=Math.min(z0,v[1]);z1=Math.max(z1,v[1]);}
    for(let z=z0+3;z<z1-3;z+=4.6)for(let x=x0+2;x<x1-2;x+=2.2){if(nsol>=(S.solar>1?S.solar:70))break;if(!pip(x,z,Q)||polyDist(x,z,Q)<3)continue;panelTilt(Tm,[x,z],YT+1.0,2.0,1.7,0,0.28,TR.SOLAR);nsol++;}}
  // 번호판: 가장 긴 변 오른쪽 끝, 파라펫 위
  if(S.si!=null){const n=LG.n;const t=0.88;const p=[LG.a[0]+(LG.c[0]-LG.a[0])*t,LG.a[1]+(LG.c[1]-LG.a[1])*t];const q=[p[0]+n[0]*eav,p[1]+n[1]*eav];
    const h=Math.min(par*0.8,1.0);signQuad(Tm,S.si,q,n,YT+(par-h)/2,h*2,h);}
  const info={Y0,YT,P,FMIN,LG,FH,par,eav,gmn,gmx};
  if(S.x&&XTRA[S.x])XTRA[S.x](b,S,F,Tm,info);
  b.fl=S.fl;b.ground=gmn;b.top=Math.max(b.top||0,info.top||YT+par);b.top=info.top||YT+par;b.H=b.top-gmn;if(b.labelS)b.labelS.position.y=b.top+5;
  return {walls:nw,Y0:+Y0.toFixed(1),fl:S.fl,low:-FMIN,solar:nsol};}

/* ───────── 건물별 덧붙이기 ───────── */
const XTRA={
  // 31동: 번호 '31' 이 붙은 흰 계단탑(사진), 가장 짧은 변 쪽 끝에 한 층 더 높게
  tower31(b,S,F,Tm,I){let sh=null;for(let i=0;i<I.P.length;i++){const a=I.P[i],c=I.P[(i+1)%I.P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>5&&(!sh||L<sh.L))sh={a,c,L,n:outN(a,c,I.P)};}
    if(!sh)return;const m=[(sh.a[0]+sh.c[0])/2+sh.n[0]*3.2,(sh.a[1]+sh.c[1])/2+sh.n[1]*3.2];const ry=Math.atan2(sh.c[1]-sh.a[1],sh.c[0]-sh.a[0]);
    const g0=gh(m[0],m[1]);const yb=Math.min(g0-0.4,I.Y0);const h=I.YT+I.FH+0.6-yb;fbox(F,m,yb,6.2,Math.round(h/I.FH)*I.FH,6.4,ry,TL.SLOT,I.FH,3.1);
    const top=yb+Math.round(h/I.FH)*I.FH;box(Tm,m,top,6.6,0.5,6.8,ry,TR.W,1);signQuad(Tm,S.si,[m[0]+sh.n[0]*3.25,m[1]+sh.n[1]*3.25],sh.n,top-1.6,2.0,1.0);I.top=top+0.5;},
  // 공대간이식당: 둥근 모서리 느낌의 금속 판 상자 + 입구 캐노피와 계단, 간판(가게 이름 없이 '공대간이식당')
  gongkan(b,S,F,Tm,I){const L=I.LG,n=L.n;const m=[(L.a[0]+L.c[0])/2+n[0]*1.6,(L.a[1]+L.c[1])/2+n[1]*1.6];box(Tm,m,I.Y0+2.9,5.5,0.25,3.2,L.ry,TR.W,1);
    for(let k=0;k<4;k++){const p=[m[0]+n[0]*(1.6+k*0.35),m[1]+n[1]*(1.6+k*0.35)];box(Tm,p,I.Y0-0.15*(k+1),4.5,0.15,0.35,L.ry,TR.W,0.9);}},
  // 32-1 해동학술문화관: 유리 상자 위 나무 루버 퍼걸러(사진)
  louver321(b,S,F,Tm,I){const L=I.LG,n=L.n;const ry=L.ry;for(let k=0;k<14;k++){const t=0.08+k*0.06;if(t>0.92)break;const p=[L.a[0]+(L.c[0]-L.a[0])*t+n[0]*1.2,L.a[1]+(L.c[1]-L.a[1])*t+n[1]*1.2];
      box(Tm,p,I.YT-0.9,0.12,0.25,2.6,ry,TR.WOOD,1);box(Tm,p,I.Y0+I.FH*1.8,0.1,0.2,2.2,ry,TR.WOOD,1);}
    const p0=[(L.a[0]+L.c[0])/2+n[0]*2.4,(L.a[1]+L.c[1])/2+n[1]*2.4];box(Tm,p0,I.YT-0.95,L.L*0.86,0.12,0.16,ry,TR.WOOD,0.9);},
  // 34동: 옥상까지 오르는 유리 계단실(사진의 철골 유리 구조)
  stairglass(b,S,F,Tm,I){const L=I.LG,n=L.n;const p=[L.a[0]+(L.c[0]-L.a[0])*0.15+n[0]*2.6,L.a[1]+(L.c[1]-L.a[1])*0.15+n[1]*2.6];const yb=Math.min(gh(p[0],p[1])-0.3,I.Y0);
    const nf=Math.ceil((I.YT+I.FH-yb)/I.FH);fbox(F,p,yb,4.2,nf*I.FH,5,L.ry,TL.STAIRG,I.FH,4.2);box(Tm,p,yb+nf*I.FH,4.6,0.4,5.4,L.ry,TR.DARK,1);},
  // 41, 47동: 흰 계단탑
  stairbox(b,S,F,Tm,I){let sh=null;for(let i=0;i<I.P.length;i++){const a=I.P[i],c=I.P[(i+1)%I.P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>4&&(!sh||L<sh.L))sh={a,c,L,n:outN(a,c,I.P)};}
    const m=[sh.a[0]+(sh.c[0]-sh.a[0])*0.75+sh.n[0]*2.4,sh.a[1]+(sh.c[1]-sh.a[1])*0.75+sh.n[1]*2.4];const ry=Math.atan2(sh.c[1]-sh.a[1],sh.c[0]-sh.a[0]);
    const yb=Math.min(gh(m[0],m[1])-0.4,I.Y0);const nf=Math.ceil((I.YT+1.2-yb)/I.FH);fbox(F,m,yb,4.4,nf*I.FH,4.8,ry,TL.WHITE,I.FH,4.4);box(Tm,m,yb+nf*I.FH,4.8,0.35,5.2,ry,TR.W,1);I.top=yb+nf*I.FH+0.35;},
  // 45동(천문대 건물, 베이지 노출 콘크리트): 들인 입구, 두꺼운 캐노피, 계단
  entry45(b,S,F,Tm,I){const L=I.LG,n=L.n;const m=[(L.a[0]+L.c[0])/2+n[0]*1.8,(L.a[1]+L.c[1])/2+n[1]*1.8];box(Tm,m,I.Y0+3.2,6.5,0.7,3.6,L.ry,TR.W,0.9);
    for(let k=0;k<5;k++){const p=[m[0]+n[0]*(1.8+k*0.32),m[1]+n[1]*(1.8+k*0.32)];box(Tm,p,I.Y0-0.16*(k+1),5.5,0.16,0.34,L.ry,TR.W,0.88);}},
  // 46동 천문대: 옥상 은색 돔 둘(큰 돔, 작은 돔)
  domes(b,S,F,Tm,I){const L=I.LG;const P=I.P;const c=inside(P,b.c,3);const u=[Math.cos(L.ry),Math.sin(L.ry)];
    const dome=(q,r)=>{box(Tm,q,I.YT+0.2,r*2+0.4,1.0,r*2+0.4,L.ry,TR.W,1);const y=I.YT+1.2,N=16,M=6;
      for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a0=i/N*6.283,a1=(i+1)/N*6.283,b0=j/M*1.5708,b1=(j+1)/M*1.5708;
        const V=(a,bb,fu,fv)=>{const nx=Math.cos(a)*Math.cos(bb),ny=Math.sin(bb),nz=Math.sin(a)*Math.cos(bb);const t=trimUV(TR.SILVER,fu,fv);return [q[0]+nx*r,y+ny*r,q[1]+nz*r,nx,ny,nz,t[0],t[1],0.85+0.15*ny];};
        quad(Tm,V(a0,b0,i/N,j/M),V(a1,b0,(i+1)/N,j/M),V(a1,b1,(i+1)/N,(j+1)/M),V(a0,b1,i/N,(j+1)/M));}
      I.top=Math.max(I.top||0,y+r);};
    dome([c[0]+u[0]*3.5,c[1]+u[1]*3.5],3.0);dome([c[0]-u[0]*4.5,c[1]-u[1]*4.5],2.0);},
  // 48동 지진관측소: 흰 회벽, 앞 포치(두꺼운 처마와 기둥), 넓은 계단
  portico(b,S,F,Tm,I){const L=I.LG,n=L.n;const m=[(L.a[0]+L.c[0])/2+n[0]*2.2,(L.a[1]+L.c[1])/2+n[1]*2.2];box(Tm,m,I.Y0+3.0,5.6,0.55,4.4,L.ry,TR.W,1);
    for(const s of [-2.4,2.4]){const p=[m[0]+Math.cos(L.ry)*s+n[0]*1.6,m[1]+Math.sin(L.ry)*s+n[1]*1.6];box(Tm,p,Math.min(gh(p[0],p[1]),I.Y0)-0.3,0.45,I.Y0+3.3-Math.min(gh(p[0],p[1]),I.Y0),0.45,L.ry,TR.W,0.95);}
    for(let k=0;k<5;k++){const p=[m[0]+n[0]*(2.2+k*0.34),m[1]+n[1]*(2.2+k*0.34)];box(Tm,p,I.Y0-0.17*(k+1),6.2,0.17,0.36,L.ry,TR.W,0.88);}},
  // 48-1 전파천문대: 벽돌 단층, 흰 콘크리트 입구 캐노피와 계단, 벽돌 화단 담
  canopy481(b,S,F,Tm,I){const L=I.LG,n=L.n;const m=[L.a[0]+(L.c[0]-L.a[0])*0.62+n[0]*1.6,L.a[1]+(L.c[1]-L.a[1])*0.62+n[1]*1.6];box(Tm,m,I.Y0+2.6,4.2,0.35,3.2,L.ry,TR.W,1);
    for(const s of [-1.8,1.8]){const p=[m[0]+Math.cos(L.ry)*s+n[0]*1.2,m[1]+Math.sin(L.ry)*s+n[1]*1.2];box(Tm,p,I.Y0-0.4,0.3,3.0,0.3,L.ry,TR.W,0.95);}
    for(let k=0;k<4;k++){const p=[m[0]+n[0]*(1.6+k*0.33),m[1]+n[1]*(1.6+k*0.33)];box(Tm,p,I.Y0-0.16*(k+1),4.4,0.16,0.35,L.ry,TR.W,0.88);}},
  // 310 엔지니어하우스: 넓은 단층 유리 홀, 흰 철골 트러스 지붕틀, 가운데 태양광 지붕(사진)
  truss310(b,S,F,Tm,I){const L=I.LG;const u=[Math.cos(L.ry),Math.sin(L.ry)],v=[-u[1],u[0]];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;const c=b.c;
    for(const p of I.P){const x=(p[0]-c[0])*u[0]+(p[1]-c[1])*u[1],z=(p[0]-c[0])*v[0]+(p[1]-c[1])*v[1];a0=Math.min(a0,x);a1=Math.max(a1,x);b0=Math.min(b0,z);b1=Math.max(b1,z);}
    const W=(x,z)=>[c[0]+u[0]*x+v[0]*z,c[1]+u[1]*x+v[1]*z];const yT=I.YT+I.par;const H=2.6;let n=0;
    for(let x=a0+2;x<=a1-2;x+=6){// 가로 트러스: 위 현재, 아래 현재, 사재
      const z0=b0-1.5,z1=b1+1.5;box(Tm,W(x,(z0+z1)/2),yT+H,0.3,0.3,z1-z0,L.ry,TR.W,1);box(Tm,W(x,(z0+z1)/2),yT,0.25,0.25,z1-z0,L.ry,TR.W,0.95);
      const m=Math.max(2,Math.round((z1-z0)/3));for(let k=0;k<=m;k++){const z=z0+(z1-z0)*k/m;box(Tm,W(x,z),yT,0.18,H,0.18,L.ry,TR.W,0.95);}n++;}
    // 가운데 태양광 지붕(사진: 트러스 위 짙은 패널)
    const zc=(b0+b1)/2;for(let k=0;k<12;k++){const xx=(a0+a1)/2-11+k*2;panelTilt(Tm,W(xx,zc),yT+H+0.5,1.9,(b1-b0)*0.5,L.ry,0.12,TR.SOLAR);}
    // 앞 처마 아래 흰 기둥(가로 트러스 끝)
    for(let x=a0+2;x<=a1-2;x+=6)for(const z of [b0-1.5,b1+1.5]){const p=W(x,z);const g0=gh(p[0],p[1]);box(Tm,p,Math.min(g0,I.Y0)-0.3,0.35,yT-Math.min(g0,I.Y0)+0.3,0.35,L.ry,TR.W,0.95);}
    I.top=yT+H+1.3;API.stats.truss310=n;},
  // 제2파워플랜트(발전, 열 공급 설비, 추정): 옥상 굴뚝 둘과 냉각탑 상자
  stack(b,S,F,Tm,I){const c=inside(I.P,b.c,4);const u=[Math.cos(I.LG.ry),Math.sin(I.LG.ry)];
    for(const s of [-6,6]){const q=[c[0]+u[0]*s,c[1]+u[1]*s];box(Tm,q,I.YT+0.2,1.6,12,1.6,I.LG.ry,TR.SILVER,0.95);box(Tm,q,I.YT+12.2,1.9,0.5,1.9,I.LG.ry,TR.DARK,0.9);}
    const q=inside(I.P,[c[0]+u[1]*8,c[1]-u[0]*8],4);box(Tm,q,I.YT+0.2,6,3.2,5,I.LG.ry,TR.ROOF,0.85);box(Tm,q,I.YT+3.4,4.6,0.4,3.6,I.LG.ry,TR.DARK,0.8);I.top=I.YT+12.7;},
  // 311: 옥상 흰 처마 틀(사진의 루버 지붕 테)
  eaveframe(b,S,F,Tm,I){const L=I.LG,n=L.n;for(let k=0;k<12;k++){const t=0.05+k*0.08;if(t>0.95)break;const p=[L.a[0]+(L.c[0]-L.a[0])*t+n[0]*0.6,L.a[1]+(L.c[1]-L.a[1])*t+n[1]*0.6];box(Tm,p,I.YT+I.par,0.15,0.2,3.2,L.ry,TR.W,1);}
    const p0=[(L.a[0]+L.c[0])/2+n[0]*1.9,(L.a[1]+L.c[1])/2+n[1]*1.9];box(Tm,p0,I.YT+I.par+0.2,L.L*0.9,0.18,0.2,L.ry,TR.W,1);},
  // 314: 짙은 회색 계단탑(번호 314), 건물보다 한 층 높게
  tower314(b,S,F,Tm,I){let sh=null;for(let i=0;i<I.P.length;i++){const a=I.P[i],c=I.P[(i+1)%I.P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L>8&&(!sh||L<sh.L))sh={a,c,L,n:outN(a,c,I.P)};}
    const m=[(sh.a[0]+sh.c[0])/2-sh.n[0]*3.5,(sh.a[1]+sh.c[1])/2-sh.n[1]*3.5];const ry=Math.atan2(sh.c[1]-sh.a[1],sh.c[0]-sh.a[0]);
    const yb=I.Y0+I.FMIN*I.FH;const nf=S.fl+1-I.FMIN;fbox(F,[m[0]+sh.n[0]*0.4,m[1]+sh.n[1]*0.4],yb,7.8,nf*I.FH,7.2,ry,TL.GREY,I.FH,3.9);
    const top=yb+nf*I.FH;box(Tm,m,top,8.2,0.4,7.6,ry,TR.DARK,1);signQuad(Tm,S.si,[m[0]+sh.n[0]*4.05,m[1]+sh.n[1]*4.05],sh.n,top-1.5,2.4,1.0);I.top=top+0.4;}};

/* ───────── 붉은광장(33, 34, 36, 37동 사이) ───────── */
function plaza(Tm){const Q=[[-12,652],[29,645],[34,701],[-6,708]];const cell=2;let n=0;const others=(x,z)=>{const o=G.buildingAt&&G.buildingAt(x,z,0.4);return !!o;};
  for(let x=-14;x<36;x+=cell)for(let z=644;z<710;z+=cell){const xc=x+cell/2,zc=z+cell/2;if(!pip(xc,zc,Q)||isRoad(xc,zc)||others(xc,zc))continue;
    const C=[[x,z],[x+cell,z],[x+cell,z+cell],[x,z+cell]].map((p,i)=>{const t=trimUV(TR.PAVE,i===1||i===2?1:0,i>=2?1:0);return [p[0],gh(p[0],p[1])+0.07,p[1],0,1,0,t[0],t[1],1];});quad(Tm,C[0],C[1],C[2],C[3]);n++;}
  // 나무 칸(쇠 격자 덮개)과 둥근 콘크리트 벤치, 덮인 보행로(사진)
  let trees=0;for(let x=-6;x<30;x+=7)for(let z=656;z<700;z+=8){if(!pip(x,z,Q)||others(x,z)||isRoad(x,z))continue;const y=gh(x,z);box(Tm,[x,z],y+0.02,1.6,0.08,1.6,0,TR.DARK,0.8);trees++;}
  {const x=18,z=690;if(pip(x,z,Q)&&!others(x,z)){const y=gh(x,z);const N=20,R=3.2;for(let i=0;i<N;i++){const a=i/N*6.283,a2=(i+1)/N*6.283;const p=[x+Math.cos((a+a2)/2)*R,z+Math.sin((a+a2)/2)*R];box(Tm,p,y,R*0.33,0.45,0.5,(a+a2)/2+Math.PI/2,TR.W,0.95);}box(Tm,[x,z],y,3.4,0.25,3.4,0.4,TR.GRASS,0.9);}}
  {const a=[27.5,652],c=[31.5,697];const L=Math.hypot(c[0]-a[0],c[1]-a[1]),ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const nn=[(c[1]-a[1])/L,-(c[0]-a[0])/L];
    for(let k=0;k<=10;k++){const t=k/10;const p=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];if(others(p[0],p[1]))continue;const y=gh(p[0],p[1]);box(Tm,p,y,0.14,3.1,0.14,ry,TR.SILVER,0.95);
      const q=[p[0]-nn[0]*2.6,p[1]-nn[1]*2.6];if(!others(q[0],q[1]))box(Tm,q,gh(q[0],q[1]),0.14,3.1,0.14,ry,TR.SILVER,0.95);}
    const m=[(a[0]+c[0])/2-nn[0]*1.3,(a[1]+c[1])/2-nn[1]*1.3];const y=gh(m[0],m[1]);box(Tm,m,y+3.1,L,0.12,3.4,ry,TR.SILVER,1);box(Tm,m,y+3.22,L,0.1,2.4,ry,TR.SILVER,0.92);}
  return {cells:n,grates:trees};}

/* ───────── 하유재(건축학과 학생들이 지은 정자): 39동 서쪽 숲 ───────── */
function pavilion(Tm,b39){let best=null;const c=b39?b39.c:[43,797];
  for(let r=26;r<70&&!best;r+=4)for(let a=0;a<24;a++){const ang=Math.PI*0.75+a/24*6.283;const x=c[0]+Math.cos(ang)*r,z=c[1]+Math.sin(ang)*r;
    let ok=!isRoad(x,z);for(let dx=-5;dx<=5&&ok;dx+=2.5)for(let dz=-5;dz<=5&&ok;dz+=2.5){if(G.buildingAt&&G.buildingAt(x+dx,z+dz,0.5))ok=false;if(isRoad(x+dx,z+dz))ok=false;}
    if(!ok)continue;const s=Math.abs(gh(x+3,z)-gh(x-3,z))+Math.abs(gh(x,z+3)-gh(x,z-3));if(s>2.2)continue;best=[x,z];break;}
  if(!best)return null;const [x,z]=best;const y=gh(x,z)+0.1,ry=0.35,W=3.6,D=3.0,H=2.5;
  box(Tm,[x,z],y-0.6,W+0.8,0.9,D+0.8,ry,TR.W,0.75);// 장대석 기단
  box(Tm,[x,z],y+0.3,W+0.2,0.12,D+0.2,ry,TR.WOOD,0.9);// 마루
  const cs=Math.cos(ry),sn=Math.sin(ry);const at=(lx,lz)=>[x+lx*cs-lz*sn,z+lx*sn+lz*cs];
  for(const [lx,lz] of [[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2],[0,-D/2],[0,D/2]])box(Tm,at(lx,lz),y+0.3,0.24,H,0.24,ry,TR.RED,0.95);
  for(const lz of [-D/2,D/2])box(Tm,at(0,lz),y+0.3+H-0.3,W+0.3,0.3,0.22,ry,TR.RED,0.9);for(const lx of [-W/2,W/2])box(Tm,at(lx,0),y+0.3+H-0.3,0.22,0.3,D+0.3,ry,TR.RED,0.9);
  // 난간
  for(const lz of [-D/2,D/2])box(Tm,at(0.9,lz),y+0.75,W/2-0.1,0.08,0.08,ry,TR.RED,0.85);
  // 우진각 기와지붕: 처마 끝이 살짝 들린 네 면
  const yE=y+0.3+H+0.1,yR=yE+1.6,ow=W/2+1.1,od=D/2+1.1,rw=W/2-0.6;const lift=0.35;
  const Pp=(lx,ly,lz)=>{const q=at(lx,lz);return [q[0],ly,q[1]];};
  const face=(a,b2,c2,d2,nrm)=>{const V=(p,fu,fv)=>{const t=trimUV(TR.GIWA,fu,fv);return [p[0],p[1],p[2],nrm[0],nrm[1],nrm[2],t[0],t[1],0.95];};quad(Tm,V(a,0,0),V(b2,1,0),V(c2,1,1),V(d2,0,1));};
  const eA=Pp(-ow,yE+lift,-od),eB=Pp(ow,yE+lift,-od),eC=Pp(ow,yE+lift,od),eD=Pp(-ow,yE+lift,od),eM1=Pp(0,yE,-od),eM2=Pp(0,yE,od),rA=Pp(-rw,yR,0),rB=Pp(rw,yR,0);
  const nF=[-sn*0,0.8,0];const nrm=(lx,lz)=>{const l=Math.hypot(lx,lz,1);return [(lx*cs-lz*sn)/l*0.6,0.8,(lx*sn+lz*cs)/l*0.6];};
  face(eA,eM1,rB,rA,nrm(0,-1));face(eM1,eB,rB,rB,nrm(0,-1));face(eC,eM2,rA,rB,nrm(0,1));face(eM2,eD,rA,rA,nrm(0,1));
  face(eB,eC,rB,rB,nrm(1,0));face(eD,eA,rA,rA,nrm(-1,0));
  // 처마 밑면(나무)
  const V2=(p,fu,fv)=>{const t=trimUV(TR.WOOD,fu,fv);return [p[0],p[1]-0.02,p[2],0,-1,0,t[0],t[1],0.6];};quad(Tm,V2(eA,0,0),V2(eD,0,1),V2(eC,1,1),V2(eB,1,0));
  box(Tm,at(0,0),yR-0.1,rw*2+0.6,0.32,0.4,ry,TR.GIWA,0.9);// 용마루
  return {x:+x.toFixed(1),z:+z.toFixed(1)};}

/* ───────── 공대폭포 뒤 막돌 석축과 높은 물줄기(사진) ───────── */
const FP=[[140.1,917.1],[139.9,911.8],[168.7,909.9],[180.6,907.8],[185.2,909.4],[192.4,905.8],[197.5,906.9],[199.1,909.2],[201.6,914.5],[196.7,920.4],[195.5,924.9],[192.4,928.3],[188.8,930.4],[166.6,927.4],[151.1,920.8]];
function fallWall(Tm){let hi=-1e9;for(const p of FP)if(p[0]>=181)hi=Math.max(hi,gh(p[0],p[1]));const lvTop=hi-0.12;
  const HW=9.5,cx=205.5,cz=914.2,R=13,a0=Math.PI*0.62,a1=Math.PI*1.38,N=16;const pts=[];
  for(let i=0;i<=N;i++){const s=i/N,a=a0+(a1-a0)*s;const x=cx+Math.cos(a)*R*-1,z=cz+Math.sin(a)*R;// 서쪽(연못 쪽)으로 오목
    const g=gh(x,z);const top=Math.max(g+0.5,lvTop+HW*Math.pow(Math.sin(s*Math.PI),0.6));pts.push({x,z,g,top});}
  for(let i=0;i<N;i++){const p=pts[i],q=pts[i+1];const nx=-(q[1]===undefined?0:0);
    const dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz);let n=[dz/L,-dx/L];if((n[0]*(cx-p.x)+n[1]*(cz-p.z))>0)n=[-n[0],-n[1]];// 바깥(연못 쪽) 법선
    const yb0=Math.min(p.g,lvTop)-0.8,yb1=Math.min(q.g,lvTop)-0.8;const rows=Math.ceil(Math.max(p.top-yb0,q.top-yb1)/3);
    for(let r=0;r<rows;r++){const f0=r/rows,f1=(r+1)/rows;const V=(o,f,fu,fv)=>{const yb=o===p?yb0:yb1;const y=yb+(o.top-yb)*f;const t=trimUV(TR.RUBBLE,fu,fv);return [o.x,y,o.z,n[0],0.15,n[1],t[0],t[1],0.9];};
      quad(Tm,V(p,f0,0,0),V(q,f0,1,0),V(q,f1,1,1),V(p,f1,0,1));}
    // 석축 위 흙 비탈(풀): 뒤쪽 지면까지
    const back=(o)=>{const bx=o.x-n[0]*10,bz=o.z-n[1]*10;return [bx,gh(bx,bz)+0.05,bz];};const bp=back(p),bq=back(q);
    const V3=(a,fu,fv,k)=>{const t=trimUV(TR.GRASS,fu,fv);return [a[0],a[1],a[2],0,1,0,t[0],t[1],k];};
    quad(Tm,V3([p.x,p.top,p.z],0,0,0.95),V3([q.x,q.top,q.z],1,0,0.95),V3(bq,1,1,0.9),V3(bp,0,1,0.9));
    // 위 갓돌
    box(Tm,[(p.x+q.x)/2,(p.z+q.z)/2],Math.min(p.top,q.top)-0.1,L+0.3,0.35,0.9,Math.atan2(dz,dx),TR.RUBBLE,0.8);}
  const mid=pts[N>>1];return {lvTop,top:mid.top,x:mid.x,z:mid.z,pts};}
function fallSheet(info){const U={uT:{value:0}};
  const M=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uT;varying vec2 vU;float h(float x){return fract(sin(x*127.1)*43758.5);}
    float sh(float u,float v){float c=floor(u);float f=fract(u);float s0=fract(v*(1.3+h(c)*0.9)+h(c+3.));float s1=fract(v*(1.3+h(c+1.)*0.9)+h(c+4.));float a=smoothstep(0.,0.4,s0)*smoothstep(1.,0.55,s0),b=smoothstep(0.,0.4,s1)*smoothstep(1.,0.55,s1);return mix(a,b,smoothstep(0.,1.,f));}
    void main(){float st=sh(vU.x*40.,vU.y*7.+uT*2.6)*0.65+sh(vU.x*14.+7.,vU.y*4.+uT*1.9)*0.35;float foam=smoothstep(0.2,0.,vU.y);
      vec3 c=mix(vec3(0.62,0.76,0.84),vec3(0.97,0.99,1.),clamp(st*0.85+foam,0.,1.));float a=(0.45+0.5*st+0.3*foam)*smoothstep(0.,0.12,vU.x)*smoothstep(1.,0.88,vU.x);gl_FragColor=vec4(c,a);}`});
  // 석축 가운데 꼭대기에서 맨 위 연못까지, 돌 표면을 따라 조금 떨어져서
  const p=info.pts,N=p.length-1,i0=(N>>1)-1,i1=(N>>1)+1;const a=p[i0],c=p[i1];const dx=c.x-a.x,dz=c.z-a.z,L=Math.hypot(dx,dz);let n=[dz/L,-dx/L];if((n[0]*(205.5-a.x)+n[1]*(914.2-a.z))>0)n=[-n[0],-n[1]];
  const yT=Math.min(a.top,c.top)+0.1,yB=info.lvTop+0.02;const o1=0.35,o2=1.4;
  const P=[a.x+n[0]*o1,yT,a.z+n[1]*o1, c.x+n[0]*o1,yT,c.z+n[1]*o1, a.x+n[0]*o2,yB,a.z+n[1]*o2, c.x+n[0]*o2,yB,c.z+n[1]*o2];
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(P),3));g.setAttribute("uv",new T.BufferAttribute(new Float32Array([0,1,1,1,0,0,1,0]),2));g.setIndex([0,2,1,1,2,3]);g.computeBoundingSphere();
  const m=new T.Mesh(g,M);m.name="zeng-fall";m.renderOrder=3;G.scene.add(m);return {mesh:m,U};}

/* ───────── 소유 ───────── */
const KEY=b=>{if(b.dong)return String(b.dong);if(b.name==="공과대학")return "30";if(b.name==="공대간이식당")return "30-2";if(b.name==="제2파워플랜트")return "PP2";return null;};
const BYID=new Map(SPEC.map(s=>[s.id,s]));
API.owns=b=>{const k=KEY(b);if(!k||!BYID.has(k))return false;const s=BYID.get(k);if(s.name&&b.dong&&String(b.dong)!==s.id)return false;
  if(!b.dong&&s.name&&b.name!==s.name)return false;return true;};

/* ───────── 짓기 ───────── */
function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const SW=MOBILE?1024:2048;const fa=facadeAtlas(SW);const trimT=trimAtlas(MOBILE?512:1024);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MF=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.emi,emissiveIntensity:0,envMapIntensity:0.85});
  if(env())MF.envMap=env();
  // 칸마다 다른 씨앗: 정점 속성 blit → vBLit(NightLights 가 읽음)
  MF.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float blit;varying float vBLit;").replace("#include <begin_vertex>","#include <begin_vertex>\nvBLit=blit;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying float vBLit;");};
  MF.customProgramCacheKey=()=>"zeng1";
  const NL=window.NightLights&&!NightLights.off;if(NL){try{NightLights.patch(MF,{kind:"lab",cells:[8,4],base:1});}catch(e){}}
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:trimT,vertexColors:true});
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MF.envMap=em;MF.needsUpdate=true;}});
  const HIDE=new T.MeshBasicMaterial({visible:false});
  const CL=[0,1,2].map(()=>({F:Acc(),Tm:Acc(),host:null,list:[]}));
  const per={};
  for(const b of G.B){if(!API.owns(b))continue;const S=BYID.get(KEY(b));const C=CL[S.cl];
    try{const r=buildOne(b,S,C.F,C.Tm);if(r){per[S.id]=r;C.list.push(b);}}catch(e){console.warn("[ZoneEng]",S.id,e);per[S.id]={err:String(e)};}}
  // 붉은광장, 하유재(아랫공대 묶음), 폭포 석축(실험동 묶음)
  try{API.stats.plaza=plaza(CL[0].Tm);}catch(e){API.stats.plazaErr=String(e);}
  try{API.stats.hayu=pavilion(CL[0].Tm,G.B.find(b=>b.dong==="39"));}catch(e){API.stats.hayuErr=String(e);}
  let fall=null;try{const fw=fallWall(CL[1].Tm);fall=fallSheet(fw);API.stats.fall={lv:+fw.lvTop.toFixed(1),top:+fw.top.toFixed(1)};}catch(e){API.stats.fallErr=String(e);}
  const meshes=[];
  CL.forEach((C,i)=>{if(!C.list.length)return;const host=C.list[0];C.host=host;const geo=toGeo([[C.F,0],[C.Tm,1]]);
    if(host.bldGeo){try{host.bldGeo.near&&host.bldGeo.near.dispose();host.bldGeo.far&&host.bldGeo.far.dispose();}catch(e){}host.bldGeo=null;}
    const m=host.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[MF,MT];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
    m.castShadow=true;m.receiveShadow=true;m.userData.zeng=CLN[i];m.updateMatrixWorld(true);meshes.push(m);
    for(const b of C.list){if(b===host)continue;b.bldGeo=null;if(b.mesh){b.mesh.material=HIDE;b.mesh.castShadow=false;b.mesh.receiveShadow=false;}}
    API.stats["tris_"+i]=geo.attributes.position.count/3;});
  API.stats.per=per;API.stats.tex=SW;API.stats.nl=!!NL;
  const t0=performance.now();
  const tick=()=>{try{const k=nightK(G);MF.emissiveIntensity=k*(NL?1.15:0.55);
    if(fall)fall.U.uT.value=(performance.now()-t0)/1000;
    API.stats.draws=meshes.reduce((s,m)=>s+(m.visible?2:0),0)+(fall&&fall.mesh.visible?1:0);}catch(err){}};
  setInterval(tick,300);tick();
  if(fall){const loop=()=>{fall.U.uT.value=(performance.now()-t0)/1000;requestAnimationFrame(loop);};requestAnimationFrame(loop);}
  API.meshes=meshes;API.ready=true;console.log("[ZoneEng]",JSON.stringify({draws:API.stats.draws,tris:[API.stats.tris_0,API.stats.tris_1,API.stats.tris_2],n:Object.keys(per).length}));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("ZoneEng",f,{dong:"39"}):f)(()=>{try{build();}catch(e){console.warn("[ZoneEng]",e);API.error=String(e);}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
