/* roads.js — 실제 차도, 인도, 횡단보도 (2026-11-29, 도로, 보도 스레드)
   자료: campus.json 의 OSM 길(D.r) + 아래 TAGS(OSM lanes, oneway, footway=sidewalk/crossing, service, tools/build_roads.py 로 생성)
         + campus.json 의 횡단보도 노드(D.poi t=crossing). © OpenStreetMap contributors (ODbL)
   하는 일
   - 차도: 차선 수, 종류별 폭으로 아스팔트 띠, 중앙선(노란 실선/겹실선), 차선(흰 점선), 가장자리선, 정지선, 횡단보도 예고 ◇, 노면 글자(천천히, 30)
   - 인도: 주요 도로 양옆에 연석(높이 15cm)+보도블록, 교차로 모서리는 둥근 연석, 횡단보도 자리는 경사로(턱 낮춤),
           OSM에 따로 그린 보도(footway=sidewalk)가 있으면 그 선이 덮이도록 폭을 넓히고 차도 위에 놓인 보도 노드는 인도로 옮김
   - 횡단보도: OSM crossing 노드 + 큰 교차로의 각 갈래, 흰 줄무늬(한국식 평행 막대), 4차선 이상은 보행 신호등
   - 가로수 자리(보도 틀) + 단순 가로수, 차도, 인도 위에 잘못 선 숲 나무는 숨김
   - NPC 보행: 길 그래프(window.__g.ADJ)에 인도 노드를 더하고 주요 차도 간선은 보행 비용(4번째 값)을 높임.
              그래서 NPC, 부재중 캐릭터, 길찾기 경로가 인도와 횡단보도로 다닌다(차량용 astar(…,true)는 그대로)
   - 실사 디테일(2차): 아스팔트 얼룩, 보수 자국, 맨홀, 빗물받이, 균열, 노면 화살표, 버스 정차 지그재그('버스'), 학교 안 과속방지턱(노랑/흰 빗금),
     주차장(OSM amenity=parking: 아스팔트+주차 칸). 노면 글자, 그림은 아틀라스 한 장(1024×512, 4×2 칸)
   - 젖은 노면: 비(__g.RAIN)가 오면 저절로 젖고 천천히 마름. Roads.setWet(0~1) 직접, setWet(null) 자동. 품질 '낮음'은 어둡게만, 그 밖엔 거칠기↓+Render.envMap 반사
   - 메시: 320m 칸별로 재질마다 병합(칸당 3개), 먼 칸 숨김. ?roads=0 끄기, ?roads=nograph 는 그림만(보행 그래프 그대로)
   API: window.Roads = { ready, stats, isRoad(x,z,majorOnly), isSidewalk(x,z), isCrosswalk(x,z), crossings(), roadAt(x,z),
                         laneOffset(edge|{ax,az,bx,bz}, lane), offsetPath(pts,lane), lift(x,z), treeSpots(), setWet(k|null), wet() } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const qs=new URLSearchParams(location.search),MODE=qs.get("roads");
const API=window.Roads={ready:false,off:false,stats:{}};
// 도로가 준비되면 부를 일(식생 정리 등). 준비 전에 불러도 줄 세워 뒀다가 부른다. ?roads=0 이면 부르지 않는다
const RQ=[];API.whenReady=fn=>{if(API.ready&&!API.error){try{fn(API);}catch(e){console.warn("[ROADS] whenReady",e);}}else RQ.push(fn);};
API.blocked=()=>false;API.clearInstances=()=>0;
if(MODE==="0"){API.off=true;return;}
const MOBILE=Math.min(innerWidth,innerHeight)<760||/Android|iPhone|iPad/i.test(navigator.userAgent);
const LOW=qs.get("gfx")==="low"||MOBILE; // 품질 낮음: 먼 칸 더 일찍 숨김, 가로수 그림자 끔
// OSM 태그: "D.r 순번,차선,일방(1/-1/0),플래그(s 보도 c 횡단 p 주차통로 d 진입로 b 다리)" ; 구분
const TAGS=/*TAGS*/"5,,,b;29,,,b;33,,1,;34,3,1,;43,3,1,;60,,,p;63,,1,;76,,1,;744,,1,;96,,1,;101,,1,;102,,1,;136,,1,;137,,1,;138,,1,b;771,,1,;140,1,1,;141,,1,;142,,1,;143,,1,;144,,1,;145,3,1,;146,,1,;147,,1,;148,,1,;774,,1,;149,,1,;779,,1,;156,,1,;157,,1,b;166,,1,;801,,,s;171,,1,b;176,,,s;177,,,s;178,,,c;179,,,s;805,,,c;806,,,s;807,,,s;181,,,s;182,,,c;183,,,s;184,,,c;185,,,s;186,,,s;187,,,s;808,,,c;809,,,s;188,,1,;189,,,c;190,,,cb;191,,,c;192,,,c;811,,,p;812,,,p;202,,,p;820,,,p;205,,1,;206,,1,;207,,1,b;208,,1,;209,,1,b;210,,1,b;843,,1,;289,,1,;304,,1,;308,,,b;321,,,b;322,2,,;323,2,,;333,,,s;335,,,sb;336,2,,;338,,,d;339,,,p;340,,,b;341,,1,;342,,1,;343,,0,;347,4,,;354,2,,;220,4,1,;355,,,s;356,,,s;359,,,s;361,2,,;362,2,,b;363,,1,;369,,,s;370,2,,;375,,,s;377,,1,;378,,1,;390,4,,;222,4,,;393,,,s;395,,,s;396,,,s;397,,,s;401,,,s;402,,,s;864,,,s;404,,,b;261,,,b;413,,,s;421,,,b;422,,,b;423,,,b;424,4,,;425,,,c;866,,,s;868,,,c;869,,,c;427,,,c;428,,,c;429,,,s;430,,,c;431,,,s;432,,,c;434,,,c;435,,,s;436,,,c;439,,,s;440,,,c;441,,,c;442,,,s;446,,,c;447,,,sb;283,,,s;448,,,b;449,,,s;450,,1,;452,,,c;453,,,s;454,,,c;455,,,s;456,,,s;457,,,c;458,,,c;459,,,c;460,,,s;461,,,c;462,,,c;463,,,s;464,,,c;465,,,s;467,,,s;469,,,s;472,,1,;518,,1,;523,,,s;529,,,p;905,4,,;909,,1,;534,,1,;912,,,s;913,,,s;540,,,s;543,,,s;558,,,s;559,,,s;560,,,s;561,,,s;562,,,c;563,,,c;564,,,c;565,,,c;566,,,s;567,,,c;568,,,s;570,,,s;578,,,s;583,,,s;586,,,s;588,,,s;590,,,s;591,,,s;606,,,s;627,,1,;628,,1,;965,4,,;666,,,s;667,,,s;669,,,s;690,,,b;692,,,b;715,,,s;716,,,c;717,,,c;718,,,c;719,,,s;720,,,s;725,,,c;726,,,c;727,,,s;729,,1,;730,,,c;731,,,c;732,,,c;733,,,s;734,,,s;736,,,c;737,,,c;1003,,,s;1004,,,c;1009,,,s;1011,,,s;738,,,c;739,,,c;740,,,c;741,,,c;742,,1,;746,,1,;747,,1,;749,,,c;750,,,c;752,,,p;753,,,p;754,,,p;755,,1,;756,,,s;758,,,c;759,,,c;760,,,c;765,,,c;766,,,c;769,3,1,;770,6,1,;772,,1,;773,3,1,;776,,1,;777,,1,;778,,1,;782,,1,;783,,,s;784,,,c;785,,,s;786,,,sb;791,4,,;795,,1,;797,,,s;802,,,s;803,,,s;810,,1,;813,,,c;814,,1,;816,,1,;821,,,c;822,,,c;823,,,c;1047,,,s;824,,,s;825,,,c;826,,,s;827,,,c;828,,,s;829,,,s;1048,,,c;1049,,,c;830,,,s;831,,,c;832,,,s;833,,,c;834,,,c;835,,,c;836,,,s;837,,,p;838,,,c;839,,,c;840,,,s;841,,,s;842,,1,;844,,1,;845,,1,;846,,1,;863,,,s;867,,,c;870,,,c;871,,,s;872,,1,;874,,1,;876,,1,;893,,1,;852,,1,;900,4,,;901,4,,;903,,,p;904,,0,;907,,1,;911,,1,;941,,,s;963,4,,;975,,,c;976,,,c;977,,,c;978,,,c;980,,,c;981,,,s;982,,,c;983,,,s;984,,,c;985,,,s;986,,,c;987,,,s;988,,,s;989,,,c;990,,,c;991,,,c;992,,,s;993,,,c;994,,,c;995,,,c;996,,,c;998,,,c;999,2,1,;1000,,,s;1001,,,s;1002,2,1,;1006,,,s;1007,,,c;1008,,,c;1010,,,c;1015,,1,;1017,,,p;1018,,,p;1022,,,p;1023,,,p;1026,,,p;1027,,,p;1028,,,p;1030,4,1,;1031,4,1,;1035,,,s;1036,,,c;1037,,,s;1038,,,c;1039,,,s;1040,,,c;1041,,,s;1042,,,c;1043,,,c;1044,,,s;1045,,,c;1046,,,c;1050,,1,;1051,,,c;1052,,,c;1053,,,c;1054,,,c;1055,,,s;1056,,,c;1057,,,c;1058,,,c;1059,,,s;1060,,,c;1061,,,s;1062,,1,;1063,,,s;1064,,,c;1065,,,c;1066,,,c;1067,,,c;1068,,,s;1069,,,c;1070,,,s;1071,,,c;1074,,,c;1075,,,c;1078,,,s;1079,,,c;1080,,,s;1081,,1,;1083,,1,;258,,,b;270,,,b;275,,,b;215,,,d;216,,,p;217,,,p;218,,,p;225,4,,;226,4,1,;227,4,1,;232,,1,;254,,,s;260,,,b;268,,,b;281,,,b;282,4,,"/*END*/;
const CURB=0.15,LIFT=0.05,MLIFT=0.075,STEP=4;
const CAR=/trunk|primary|secondary|tertiary|residential|living|unclassified|service/;
const key=(x,z)=>Math.round(x*2)+","+Math.round(z*2);

function start(G){
const t0=performance.now();
const D=G.D,[X0,Z0,X1,Z1]=D.bounds;
const tags=new Map();for(const e of TAGS.split(";")){if(!e)continue;const a=e.split(",");tags.set(+a[0],{lanes:a[1]?+a[1]:0,ow:a[2]===""?null:+a[2],f:a[3]||""});}
/* ── 땅 메시 높이(삼각형 보간이 실제 그려진 땅과 같다) ── */
let gm=null;G.scene.traverse(o=>{if(gm||!o.isMesh||!o.geometry||o.geometry.type!=="PlaneGeometry")return;const p=o.geometry.parameters;if(p.width>800&&p.height>800)gm=o;});
const GP=gm?gm.geometry.parameters:null,GPOS=gm?gm.geometry.attributes.position:null,GA=GPOS?GPOS.array:null;
// 노면 고르기(2b)가 켜지면 PCELL 칸은 잘게 나눈 땅(PH)을 쓰고, 나머지는 원래 땅 메시 삼각형(gH0)
let PCELL=null,PH=null,PN=0,PNX=0;
function gH(x,z){if(PCELL){const v=gHf(x,z);if(v!==null)return v;}return gH0(x,z);}
function gHf(x,z){const nx=GP.widthSegments,nz=GP.heightSegments;let u=(x-X0)/(X1-X0)*nx,v=(z-Z0)/(Z1-Z0)*nz;u=Math.max(0,Math.min(nx-1e-4,u));v=Math.max(0,Math.min(nz-1e-4,v));
  const ix=Math.floor(u),iz=Math.floor(v);if(!PCELL[iz*nx+ix])return null;const fu=(u-ix)*PN,fv=(v-iz)*PN;const i=Math.min(PN-1,Math.floor(fu)),j=Math.min(PN-1,Math.floor(fv)),gu=fu-i,gv=fv-j;
  const I=ix*PN+i,J=iz*PN+j;const a=PH[J*PNX+I],b=PH[(J+1)*PNX+I],c=PH[(J+1)*PNX+I+1],d=PH[J*PNX+I+1];
  return gu+gv<=1?a+(d-a)*gu+(b-a)*gv:c+(b-c)*(1-gu)+(d-c)*(1-gv);}
// 보이는 땅(덮개 메시): 도로, 인도 밑 꼭짓점은 노면보다 DROP cm 낮춰 잔디가 도로를 뚫고 올라오지 않게 한다. 도로 메시는 gH, 땅 위 물건은 gV
let DROP=null;
function gV(x,z){if(!DROP)return gH(x,z);const nx=GP.widthSegments,nz=GP.heightSegments;let u=(x-X0)/(X1-X0)*nx,v=(z-Z0)/(Z1-Z0)*nz;u=Math.max(0,Math.min(nx-1e-4,u));v=Math.max(0,Math.min(nz-1e-4,v));
  const ix=Math.floor(u),iz=Math.floor(v);if(!PCELL[iz*nx+ix])return gH0(x,z);const fu=(u-ix)*PN,fv=(v-iz)*PN;const i=Math.min(PN-1,Math.floor(fu)),j=Math.min(PN-1,Math.floor(fv)),gu=fu-i,gv=fv-j;
  const I=ix*PN+i,J=iz*PN+j;const Y=k=>PH[k]-DROP[k]*0.01;const a=Y(J*PNX+I),b=Y((J+1)*PNX+I),c=Y((J+1)*PNX+I+1),d=Y(J*PNX+I+1);
  return gu+gv<=1?a+(d-a)*gu+(b-a)*gv:c+(b-c)*(1-gu)+(d-c)*(1-gv);}
function gH0(x,z){if(!GP)return G.hAt(x,z);const nx=GP.widthSegments,nz=GP.heightSegments,c1=nx+1;
  let u=(x-X0)/(X1-X0)*nx,v=(z-Z0)/(Z1-Z0)*nz;u=Math.max(0,Math.min(nx-1e-4,u));v=Math.max(0,Math.min(nz-1e-4,v));
  const ix=Math.floor(u),iz=Math.floor(v),fu=u-ix,fv=v-iz;const Y=i=>GA[i*3+1];
  const a=Y(ix+c1*iz),b=Y(ix+c1*(iz+1)),c=Y(ix+1+c1*(iz+1)),d=Y(ix+1+c1*iz);
  return fu+fv<=1?a+(d-a)*fu+(b-a)*fv:c+(b-c)*(1-fu)+(d-c)*(1-fv);}
/* ── 래스터(1m): 1 차도 2 주요 차도 4 인도 8 횡단보도 16 OSM 보도선 ── */
const RW_=Math.ceil(X1-X0),RH_=Math.ceil(Z1-Z0),RAS=new Uint8Array(RW_*RH_);
function stamp(ax,az,bx,bz,r,bit){const x0=Math.max(0,Math.floor(Math.min(ax,bx)-r-X0)),x1=Math.min(RW_-1,Math.ceil(Math.max(ax,bx)+r-X0)),z0=Math.max(0,Math.floor(Math.min(az,bz)-r-Z0)),z1=Math.min(RH_-1,Math.ceil(Math.max(az,bz)+r-Z0));
  const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1e-9,r2=r*r;
  for(let j=z0;j<=z1;j++){const pz=Z0+j+0.5;for(let i=x0;i<=x1;i++){const px=X0+i+0.5;let t=((px-ax)*dx+(pz-az)*dz)/L;t=t<0?0:t>1?1:t;const ex=px-ax-dx*t,ez=pz-az-dz*t;if(ex*ex+ez*ez<=r2)RAS[j*RW_+i]|=bit;}}}
const ras=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i<0||j<0||i>=RW_||j>=RH_?0:RAS[j*RW_+i];};

/* ── 1. 도로 분류, 폭 ── */
const inCampus=(x,z)=>{if(!D.campus)return true;for(const ring of D.campus){let ins=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],zi=ring[i][1],xj=ring[j][0],zj=ring[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}if(ins)return true;}return false;};
function attrOf(r,i){const t=r.t,g=tags.get(i)||{lanes:0,ow:null,f:""};const park=/[pd]/.test(g.f)||t==="living_street";const ow=g.ow===1||g.ow===-1?g.ow:(g.ow===0?0:(/trunk|_link/.test(t)&&g.ow!==0?0:0));
  const one=ow!==0;let lanes=g.lanes;const tagged=lanes>0;
  if(!lanes){lanes=({trunk:one?2:4,trunk_link:1,primary:one?3:6,primary_link:one?1:2,secondary:one?2:4,secondary_link:one?1:2,tertiary:one?1:2})[t]||(one?1:2);}
  const mid=r.p[Math.floor(r.p.length/2)],camp=inCampus(mid[0],mid[1]);
  let wl=0;for(let k=1;k<r.p.length;k++)wl+=Math.hypot(r.p[k][0]-r.p[k-1][0],r.p[k][1]-r.p[k-1][1]);
  // 차선 태그가 없는 학교 안 긴 service 길(150m↑)은 실제로 2차로 간선이라 주요 도로로 본다
  const promote=!tagged&&!park&&camp&&t==="service"&&wl>=150;
  const major=!park&&(tagged&&lanes>=2||/primary|secondary|tertiary|trunk/.test(t)||(tagged&&one)||promote);
  // 차로 폭: 학교 안 3.3m, 밖 3.4m(+가장자리 0.4m씩) → 2차로 약 7.4m, 4차로 약 14m
  let w;if(major){const lw=camp?3.3:3.4;w=lanes*lw+0.8;}else w=park?5.0:t==="residential"||t==="unclassified"?6.5:t==="living_street"?5.5:6.0;
  const sw=major&&!/trunk/.test(t);
  return {t,lanes,ow,one,major,park,camp,h:w/2,sw,ws:/primary|secondary/.test(t)&&!camp?3.2:2.8,i,f:g.f,promote};}
const WAYS=[];
for(let i=0;i<D.r.length;i++){const r=D.r[i];if(r.tu||!CAR.test(r.t)||r.t==="construction"||r.p.length<2)continue;WAYS.push({r,a:attrOf(r,i)});}
// OSM 보도선(footway=sidewalk)은 폭 넓히기 판단용으로 래스터에 찍는다
for(let i=0;i<D.r.length;i++){const g=tags.get(i);if(!g||!/s/.test(g.f))continue;const p=D.r[i].p;for(let k=1;k<p.length;k++)stamp(p[k-1][0],p[k-1][1],p[k][0],p[k][1],0.9,16);}

/* ── 2. 교차로에서 끊고, 2갈래 이음은 이어 붙여 사슬(chain)로 ── */
const deg=new Map();
for(const w of WAYS){const p=w.r.p;p.forEach((q,k)=>{const kk=key(q[0],q[1]);deg.set(kk,(deg.get(kk)||0)+(k===0||k===p.length-1?1:2));});}
const segs=[];
for(const w of WAYS){const p=w.r.p;let cur=[[p[0][0],p[0][1],w.a]];for(let k=1;k<p.length;k++){cur.push([p[k][0],p[k][1],w.a]);if(k<p.length-1&&deg.get(key(p[k][0],p[k][1]))>=3){segs.push(cur);cur=[[p[k][0],p[k][1],w.a]];}}segs.push(cur);}
// 이음점에서 이어 붙이기
const endAt=new Map();segs.forEach((s,si)=>{for(const e of [0,1]){const q=e?s[s.length-1]:s[0];const k=key(q[0],q[1]);if(!endAt.has(k))endAt.set(k,[]);endAt.get(k).push([si,e]);}});
const used=new Uint8Array(segs.length),chains=[];
const revSeg=s=>s.slice().reverse();
for(let si=0;si<segs.length;si++){if(used[si])continue;used[si]=1;let pts=segs[si].slice();
  for(const dirEnd of [1,0]){for(let guard=0;guard<500;guard++){const q=dirEnd?pts[pts.length-1]:pts[0];const k=key(q[0],q[1]);if(deg.get(k)!==2)break;const l=endAt.get(k)||[];const nx=l.find(([sj])=>!used[sj]);if(!nx)break;used[nx[0]]=1;
      let s=segs[nx[0]];if(dirEnd){if(nx[1]===1)s=revSeg(s);pts=pts.concat(s.slice(1));}else{if(nx[1]===0)s=revSeg(s);pts=s.slice(0,-1).concat(pts);}}}
  chains.push(pts);}
// 표본화: STEP 간격, 접선, 오른쪽 법선(진행방향 기준 오른쪽 = (-dz,dx)), 누적거리
const CH=[];
for(const pts of chains){const S=[];for(let k=0;k<pts.length;k++){const p=pts[k];if(k){const q=pts[k-1],L=Math.hypot(p[0]-q[0],p[1]-q[1]);if(L<0.05)continue;const n=Math.ceil(L/STEP);for(let j=1;j<n;j++){const f=j/n;S.push({x:q[0]+(p[0]-q[0])*f,z:q[1]+(p[1]-q[1])*f,a:q[2],v:false});}}S.push({x:p[0],z:p[1],a:k<pts.length-1?p[2]:(pts[k-1]?pts[k-1][2]:p[2]),v:true});}
  if(S.length<2)continue;let s=0;
  for(let k=0;k<S.length;k++){if(k)s+=Math.hypot(S[k].x-S[k-1].x,S[k].z-S[k-1].z);S[k].s=s;}
  for(let k=0;k<S.length;k++){const A=S[Math.max(0,k-1)],B=S[Math.min(S.length-1,k+1)];let tx=B.x-A.x,tz=B.z-A.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
    let m=1;if(k>0&&k<S.length-1){const ax=S[k].x-A.x,az=S[k].z-A.z,la=Math.hypot(ax,az)||1;const c=(ax*tx+az*tz)/la;m=Math.min(2,1/Math.max(0.5,c));}
    S[k].tx=tx;S[k].tz=tz;S[k].nx=-tz*m;S[k].nz=tx*m;}
  const ka=key(S[0].x,S[0].z),kb=key(S[S.length-1].x,S[S.length-1].z);
  const maj=S.filter(q=>q.a.major).length>S.length/2;
  CH.push({S,len:s,ka,kb,major:maj,trimS:[0,0],trimE:[0,0],markS:0,markE:0,cw:[],id:CH.length});}
// 차도 래스터
for(const c of CH){const S=c.S;for(let k=1;k<S.length;k++){const a=S[k-1].a;stamp(S[k-1].x,S[k-1].z,S[k].x,S[k].z,a.h,1|(a.major?2:0));}}
// 표본 공간 격자(가까운 차도 찾기)
const SG=new Map(),SGC=12;for(const c of CH)c.S.forEach((q,k)=>{const kk=Math.floor(q.x/SGC)+","+Math.floor(q.z/SGC);if(!SG.has(kk))SG.set(kk,[]);SG.get(kk).push([c,k]);});
function nearestSample(x,z,maxD,filt){let best=null,bd=maxD*maxD;const gx=Math.floor(x/SGC),gz=Math.floor(z/SGC),R=Math.ceil(maxD/SGC);
  for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const l=SG.get((gx+i)+","+(gz+j));if(!l)continue;for(const [c,k] of l){if(filt&&!filt(c,k))continue;const q=c.S[k];const d=(q.x-x)**2+(q.z-z)**2;if(d<bd){bd=d;best=[c,k];}}}
  if(!best)return null;// 선분 위로 투영
  const [c,k]=best,S=c.S;let bk=k,bt=0,bdd=1e18;for(const kk of [k-1,k]){if(kk<0||kk>=S.length-1)continue;const A=S[kk],B=S[kk+1],dx=B.x-A.x,dz=B.z-A.z,L=dx*dx+dz*dz||1e-9;let t=((x-A.x)*dx+(z-A.z)*dz)/L;t=Math.max(0,Math.min(1,t));const d=(A.x+dx*t-x)**2+(A.z+dz*t-z)**2;if(d<bdd){bdd=d;bk=kk;bt=t;}}
  const A=S[bk],B=S[Math.min(S.length-1,bk+1)];const s=A.s+(B.s-A.s)*bt;const px=A.x+(B.x-A.x)*bt,pz=A.z+(B.z-A.z)*bt;
  const side=Math.sign((x-px)*A.nx+(z-pz)*A.nz)||1;return {c,k:bk,s,d:Math.sqrt(bdd),side,a:A.a};}
// 사슬 위 거리 s에서의 점, 법선, 속성
function at(c,s){const S=c.S;s=Math.max(0,Math.min(c.len,s));let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m].s<=s)lo=m;else hi=m;}
  const A=S[lo],B=S[hi],f=B.s>A.s?(s-A.s)/(B.s-A.s):0;let nx=A.nx+(B.nx-A.nx)*f,nz=A.nz+(B.nz-A.nz)*f;
  return {x:A.x+(B.x-A.x)*f,z:A.z+(B.z-A.z)*f,nx,nz,tx:A.tx+(B.tx-A.tx)*f,tz:A.tz+(B.tz-A.tz)*f,a:A.a,k:lo};}

/* ── 3. 교차로: 갈래 정렬, 모서리 둥근 연석, 인도, 차선 자르기 ── */
const JUN=new Map();
for(const c of CH){for(const e of [0,1]){const k=e?c.kb:c.ka;if(!(deg.get(k)>=3))continue;if(!JUN.has(k))JUN.set(k,{k,arms:[]});const S=c.S,q0=e?S[S.length-1]:S[0];
  const p=at(c,e?c.len-Math.min(8,c.len*0.5):Math.min(8,c.len*0.5));let dx=p.x-q0.x,dz=p.z-q0.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const a=q0.a&&(e?S[S.length-2].a:S[0].a);JUN.get(k).arms.push({c,e,dx,dz,x:q0.x,z:q0.z,h:a.h,major:a.major,sw:a.sw,ang:Math.atan2(dz,dx)});}}
const corners=[];
for(const J of JUN.values()){const A=J.arms;if(A.length<2)continue;A.sort((p,q)=>p.ang-q.ang);J.x=A[0].x;J.z=A[0].z;J.nMajor=A.filter(a=>a.major).length;
  for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length];let th=b.ang-a.ang;if(i===A.length-1)th+=Math.PI*2;if(A.length===2&&th>Math.PI)continue;
    // a의 어느 쪽(바깥쪽 진행 기준 오른쪽 +1/왼쪽 -1)이 b를 보나
    const ra=[-a.dz,a.dx],rb=[-b.dz,b.dx];const sa=Math.sign(ra[0]*b.dx+ra[1]*b.dz)||1,sb=Math.sign(rb[0]*a.dx+rb[1]*a.dz)||-1;
    const sideOf=(arm,s)=>arm.e===0?s:-s;// 사슬 진행 기준 쪽으로 바꿈
    if(th>Math.PI*0.86){// 거의 일직선: 모서리 없이 인도끼리 이어짐
      corners.push({J,a,b,sa,sb,straight:true});continue;}
    if(th<0.3)continue;
    const nA=[ra[0]*sa,ra[1]*sa],nB=[rb[0]*sb,rb[1]*sb];
    // J+nA*hA+a*u = J+nB*hB+b*v
    const rx=nB[0]*b.h-nA[0]*a.h,rz=nB[1]*b.h-nA[1]*a.h;const det=a.dx*(-b.dz)-(-b.dx)*a.dz;if(Math.abs(det)<1e-4)continue;
    const u=(rx*(-b.dz)-(-b.dx)*rz)/det,v=(a.dx*rz-a.dz*rx)/det;
    const rc=a.major&&b.major?5:3.2,tt=Math.min(18,rc/Math.tan(th/2));
    const K=[J.x+nA[0]*a.h+a.dx*u,J.z+nA[1]*a.h+a.dz*u];
    const LA=Math.max(0,u+tt),LB=Math.max(0,v+tt);
    const TA=[J.x+nA[0]*a.h+a.dx*LA,J.z+nA[1]*a.h+a.dz*LA],TB=[J.x+nB[0]*b.h+b.dx*LB,J.z+nB[1]*b.h+b.dz*LB];
    let bx=a.dx+b.dx,bz=a.dz+b.dz;const bl=Math.hypot(bx,bz)||1;bx/=bl;bz/=bl;const C=[K[0]+bx*rc/Math.sin(th/2),K[1]+bz*rc/Math.sin(th/2)];
    corners.push({J,a,b,sa,sb,TA,TB,C,rc,LA,LB,nA,nB});
    // 사슬별 자르기 기록
    for(const [arm,s,L] of [[a,sa,LA],[b,sb,LB]]){const cs=sideOf(arm,s)>0?0:1;if(arm.e===0)arm.c.trimS[cs]=Math.max(arm.c.trimS[cs],L);else arm.c.trimE[cs]=Math.max(arm.c.trimE[cs],L);
      if(arm.e===0)arm.c.markS=Math.max(arm.c.markS,L*0.85+0.5);else arm.c.markE=Math.max(arm.c.markE,L*0.85+0.5);}}}
for(const J of JUN.values()){for(const a of J.arms){if(a.e===0)a.c.markS=Math.max(a.c.markS,Math.max(...J.arms.filter(o=>o!==a).map(o=>o.h))+0.5);else a.c.markE=Math.max(a.c.markE,Math.max(...J.arms.filter(o=>o!==a).map(o=>o.h))+0.5);}}

/* ── 4. 횡단보도 자리 ── */
const CW=[];
function addCW(c,s,src){const p=at(c,s),a=p.a;const w=a.major&&a.lanes>=4?5:4;s=Math.max(w/2+0.5,Math.min(c.len-w/2-0.5,s));if(c.len<w+1)return;
  const q0=at(c,s);for(const o of CW)if(Math.hypot(o.x-q0.x,o.z-q0.z)<(src==="osm"?8:15))return;const q=at(c,s);const o={c,s,w,x:q.x,z:q.z,h:q.a.h,a:q.a,src,tx:q.tx,tz:q.tz,sig:false};c.cw.push(o);CW.push(o);}
for(const p of D.poi){if(p.t!=="crossing")continue;const n=nearestSample(p.c[0],p.c[1],6);if(n)addCW(n.c,n.s,"osm");}
for(const J of JUN.values()){if(J.nMajor<2||J.arms.length<3)continue;for(const a of J.arms){if(!a.major)continue;const c=a.c,m=(a.e===0?c.markS:c.markE);const s=a.e===0?m+3:c.len-m-3;if(c.len<20)continue;addCW(c,s,"junction");const o=c.cw[c.cw.length-1];if(o&&o.src==="junction"&&!o.J)o.J=J;}}
for(const o of CW){stamp(o.x-o.tx*0,o.z,o.x,o.z,0,0);const nl=Math.hypot(o.tx,o.tz)||1,nx=-o.tz/nl,nz=o.tx/nl;stamp(o.x-nx*(o.h+0.3),o.z-nz*(o.h+0.3),o.x+nx*(o.h+0.3),o.z+nz*(o.h+0.3),o.w/2,8);}
for(const c of CH)c.cw.sort((p,q)=>p.s-q.s);
// 보행 신호등: 학교 밖 간선(primary, secondary, tertiary), 학교 안은 4차로 이상이고 주요 도로가 셋 이상 만나는 교차로 갈래
for(const o of CW){const a=o.a;if(!a.major)continue;if(!a.camp&&/primary|secondary|tertiary/.test(a.t))o.sig=true;else if(a.camp&&a.lanes>=4&&o.J&&o.J.nMajor>=3)o.sig=true;}

/* ── 2b. 노면 고르기(2026-11-29): 땅 메시(약 12x16m 칸) 높이를 그대로 따르던 도로가 DEM 요철, 한쪽만 높은 비틀림, 급경사와 꺾임을 그대로 보였다.
   사슬마다 폭 방향 평균 땅 높이를 길이 방향 국소 선형 회귀(σ 14m)로 고르고, 그 ±2.5m 관 안에서 가장 곧은 선(팽팽한 줄)으로 펴서 경사를 고르게 나눈다.
   교차로는 모든 갈래가 한 높이에서 만나고, 그 높이도 갈래 쪽으로 당겨 급경사를 나눠 갖는다. 실제 고도와 최대 몇 m 달라질 수 있다(사용자 허락).
   그 높이를 차도+인도 폭(+여유) 안에서는 좌우 수평으로, 바깥 10m 어깨는 원래 땅으로 부드럽게 섞어 잘게 나눈 땅(칸당 N×N, 데스크톱 4 휴대폰 3)을 만들고,
   바뀐 땅 칸만 원래 땅 메시에서 빼고 같은 재질의 덮개 메시(roads-terrain)로 바꾼다(가장자리는 원래 칸 변과 같은 선이라 틈이 없다).
   Roads.groundHeight, vehH, surfaceH, lift 가 새 높이를 쓴다. 어깨에 걸린 건물 자리, 301동 부지, window.RoadSmoothSkip=[[x0,z0,x1,z1],...] 상자는 건드리지 않는다. ?roadsmooth=0 끔 ── */
const SMS={on:!!GP&&qs.get("roadsmooth")!=="0"};
if(SMS.on){const t1=performance.now();const GNX=GP.widthSegments,GNZ=GP.heightSegments,N=LOW?3:4;PN=N;PNX=GNX*N+1;const PNZ=GNZ*N+1,cwx=(X1-X0)/(GNX*N),cwz=(Z1-Z0)/(GNZ*N);
  const SIG=14,SH=10,NV=PNX*PNZ;const SW=new Float32Array(NV),SWT=new Float32Array(NV),WM=new Float32Array(NV);
  // 사슬 높이 줄: 폭 방향 5점 평균 → 국소 선형 회귀(끝에서도 경사가 치우치지 않게)
  for(const c of CH){const S=c.S,n=S.length;const r=new Float32Array(n);for(let k=0;k<n;k++){const q=S[k],h=q.a.h,nl=Math.hypot(q.nx,q.nz)||1;let sm=0;for(const f of [-1,-0.5,0,0.5,1])sm+=gH0(q.x+q.nx/nl*h*f,q.z+q.nz/nl*h*f);r[k]=sm/5;}
    const P=new Float32Array(n);for(let k=0;k<n;k++){let w0=0,w1=0,w2=0,y0=0,y1=0;let j=k;while(j>0&&S[k].s-S[j-1].s<3*SIG)j--;for(;j<n&&S[j].s-S[k].s<3*SIG;j++){const d=S[j].s-S[k].s,w=Math.exp(-d*d/(2*SIG*SIG));w0+=w;w1+=w*d;w2+=w*d*d;y0+=w*r[j];y1+=w*d*r[j];}
      const den=w0*w2-w1*w1;P[k]=den>1e-6*w0*w0?(w2*y0-w1*y1)/den:y0/w0;}c.P=P;}
  // 팽팽한 줄(taut string): 고른 높이 ±DEV m 관 안에서 가장 곧은 선. 관을 넘지 않는 한 경사가 가장 완만해지고 작은 요철은 다 펴진다.
  // 교차로 높이는 갈래들 12m 지점 높이 평균 쪽으로 몇 번 당겨(관 안에서) 교차로 앞뒤 급경사도 나눠 갖게 한다. 마지막에 σ 6m 로 꺾인 점을 둥글린다
  // 관 폭: 보통 2.5m. 윗공대 길(OSM 225, 301과 303 사이에서 302까지)은 사용자 요청으로 실제 고도와 크게 달라져도 되니 20m(경사 약 12%), 어깨 25m
  const DEV=2.5,STEEPW=new Set([225]);for(const c of CH){const n=c.S.filter(q=>STEEPW.has(q.a.i)).length;const st=n>c.S.length*0.5;c.dev=st?20:DEV;c.sh=st?25:SH;}
  function taut(S,lo,hi,y0,y1,out){const n=S.length;let ai=0,ay=y0;out[0]=y0;
    const fill=(i,yi,j,yj)=>{const d=S[j].s-S[i].s||1e-6;for(let k=i;k<=j;k++)out[k]=yi+(yj-yi)*(S[k].s-S[i].s)/d;};
    while(ai<n-1){let mxL=-1e9,mnH=1e9,iL=ai,iH=ai,brk=false;
      for(let k=ai+1;k<n;k++){const ds=S[k].s-S[ai].s||1e-6;const l=k===n-1?y1:lo[k],h=k===n-1?y1:hi[k];const sl=(l-ay)/ds,sh=(h-ay)/ds;
        if(sl>mnH){fill(ai,ay,iH,hi[iH]);ay=hi[iH];ai=iH;brk=true;break;}
        if(sh<mxL){fill(ai,ay,iL,lo[iL]);ay=lo[iL];ai=iL;brk=true;break;}
        if(sl>mxL){mxL=sl;iL=k;}if(sh<mnH){mnH=sh;iH=k;}}
      if(!brk){fill(ai,ay,n-1,y1);break;}}
    return out;}
  const JA=new Map();for(const c of CH)for(const e of [0,1]){const k=e?c.kb:c.ka;if(!(deg.get(k)>=3))continue;if(!JA.has(k))JA.set(k,[]);JA.get(k).push([c,e]);}
  const JH=new Map(),JR=new Map();for(const [k,arms] of JA){let v=0;for(const [c,e] of arms)v+=e?c.P[c.P.length-1]:c.P[0];v/=arms.length;JH.set(k,v);JR.set(k,v);}
  const endH=(c,e)=>{const k=e?c.kb:c.ka;return JH.has(k)?JH.get(k):(e?c.P[c.P.length-1]:c.P[0]);};
  for(const c of CH){const n=c.P.length;c.L=new Float32Array(n);c.H=new Float32Array(n);c.P0=Float32Array.from(c.P);c.Q=new Float32Array(n);}
  const atS=(c,s)=>{const S=c.S;let k=0;while(k<S.length-2&&S[k+1].s<s)k++;const f=Math.max(0,Math.min(1,(s-S[k].s)/((S[k+1].s-S[k].s)||1e-6)));return c.Q[k]+(c.Q[k+1]-c.Q[k])*f;};
  // 관: 교차로 높이가 옮겨지면 그 끝 80m 동안 관을 그만큼 넓혀 옆 길이 급하게 꺾이지 않게
  const tube=c=>{const S=c.S,n=S.length;const s0=Math.abs(endH(c,0)-(JR.get(c.ka)??endH(c,0))),s1=Math.abs(endH(c,1)-(JR.get(c.kb)??endH(c,1)));
    for(let k=0;k<n;k++){const f0=Math.max(0,1-S[k].s/80),f1=Math.max(0,1-(c.len-S[k].s)/80);const dv=c.dev+s0*f0+s1*f1;c.L[k]=c.P0[k]-dv;c.H[k]=c.P0[k]+dv;}};
  const JD=new Map();for(const [k,arms] of JA)JD.set(k,Math.max(...arms.map(([c])=>c.dev)));
  // 윗공대 길은 사슬(교차로마다 끊김)을 OSM 길 순서로 이어 한 줄로 편다: 높은 끝(302 쪽 고개)은 10m 낮추고 낮은 끝(300동 앞)은 2m만 올리고, 그 사이는 ±20m 관 안에서 가장 곧게.
  // 이 길 위 교차로 높이는 그 값으로 고정하고, 옆 길은 관 넓히기(tube)로 따라온다
  const FIX=new Set();let steepInfo=null;
  for(const wi of STEEPW){const way=D.r[wi];if(!way)continue;const wp=way.p,cum=[0];for(let i=1;i<wp.length;i++)cum.push(cum[i-1]+Math.hypot(wp[i][0]-wp[i-1][0],wp[i][1]-wp[i-1][1]));
    const proj=(x,z)=>{let best=1e18,bt=0;for(let i=1;i<wp.length;i++){const ax=wp[i-1][0],az=wp[i-1][1],dx=wp[i][0]-ax,dz=wp[i][1]-az,L=dx*dx+dz*dz||1e-9;let t=((x-ax)*dx+(z-az)*dz)/L;t=Math.max(0,Math.min(1,t));const d=(ax+dx*t-x)**2+(az+dz*t-z)**2;if(d<best){best=d;bt=cum[i-1]+Math.sqrt(L)*t;}}return [bt,best];};
    const items=[];for(const c of CH){if(c.dev<=DEV)continue;c.S.forEach((q,k)=>{const [t,d]=proj(q.x,q.z);if(d<16)items.push({t,c,k,y:c.P0[k]});});}
    items.sort((a,b)=>a.t-b.t);const groups=[];for(const it of items){const g=groups[groups.length-1];if(g&&Math.abs(g.t-it.t)<0.3)g.m.push(it);else groups.push({t:it.t,m:[it]});}
    const n=groups.length;if(n<3)continue;const S2=groups.map(g=>({s:g.t})),y=groups.map(g=>g.m.reduce((a,b)=>a+b.y,0)/g.m.length);
    const sg=Math.sign(y[0]-y[n-1]),Q=new Float32Array(n);taut(S2,y.map(v=>v-20),y.map(v=>v+20),y[0]-sg*(sg>0?10:2),y[n-1]+sg*(sg>0?2:10),Q);
    const Q2=Float32Array.from(Q);for(let k=1;k<n-1;k++){let w0=0,v0=0;for(let j=Math.max(0,k-6);j<=Math.min(n-1,k+6);j++){const d=S2[j].s-S2[k].s,w=Math.exp(-d*d/72);w0+=w;v0+=w*Q[j];}Q2[k]=v0/w0;}
    const OLD=new Map();for(const it of items){if(!OLD.has(it.c))OLD.set(it.c,Float32Array.from(it.c.P0));}
    groups.forEach((g,k)=>{for(const it of g.m){it.c.P0[it.k]=Q2[k];it.c.cov=it.c.cov||new Uint8Array(it.c.S.length);it.c.cov[it.k]=1;}});
    // 같은 사슬에서 이 길 밖으로 이어지는 부분(예: 북쪽 282)은 경계에서 바뀐 만큼을 80m 동안 서서히 줄여 이어 붙인다
    for(const [c,old] of OLD){const S=c.S,n=S.length,cv=c.cov;for(let k=0;k<n;k++){if(cv[k])continue;let best=null;
      for(let j=k;j>=0;j--)if(cv[j]){best=j;break;}let bj=null;for(let j=k;j<n;j++)if(cv[j]){bj=j;break;}
      const pick=best===null?bj:bj===null?best:(S[k].s-S[best].s<S[bj].s-S[k].s?best:bj);if(pick===null)continue;const dd=Math.abs(S[k].s-S[pick].s),f=dd>=80?0:0.5+0.5*Math.cos(Math.PI*dd/80);c.P0[k]=old[k]+(c.P0[pick]-old[pick])*f;}}let mg=0;for(let k=1;k<n;k++){const ds=S2[k].s-S2[k-1].s;if(ds>2)mg=Math.max(mg,Math.abs(Q2[k]-Q2[k-1])/ds);}steepInfo={way:wi,from:+y[0].toFixed(1),to:+y[n-1].toFixed(1),newFrom:+Q2[0].toFixed(1),newTo:+Q2[n-1].toFixed(1),maxGrade:+mg.toFixed(3)};
    for(const c of CH){if(c.dev<=DEV)continue;c.fixed=true;for(const e of [0,1]){const kk=e?c.kb:c.ka;if(JH.has(kk)){JH.set(kk,e?c.P0[c.P0.length-1]:c.P0[0]);FIX.add(kk);}}}}
  let gIt=0;const NIT=12;for(let it=0;it<NIT;it++){for(const c of CH){if(c.fixed){c.Q.set(c.P0);continue;}tube(c);taut(c.S,c.L,c.H,endH(c,0),endH(c,1),c.Q);}gIt++;if(it===NIT-1)break;
    for(const [k,arms] of JA){if(FIX.has(k))continue;let v=0;for(const [c,e] of arms){const d=Math.min(20,c.len*0.5);v+=atS(c,e?c.len-d:d);}v/=arms.length;const r=JR.get(k),dv=JD.get(k);JH.set(k,Math.max(r-dv,Math.min(r+dv,0.5*JH.get(k)+0.5*v)));}}
  for(const c of CH){const S=c.S,Q=c.Q,n=Q.length,P=c.P,SG=6;for(let k=0;k<n;k++){if(k===0||k===n-1){P[k]=Q[k];continue;}let w0=0,v0=0;for(let j=Math.max(0,k-6);j<=Math.min(n-1,k+6);j++){const d=S[j].s-S[k].s,w=Math.exp(-d*d/(2*SG*SG));w0+=w;v0+=w*Q[j];}
    // 끝 가까이는 덜 둥글린다(교차로 높이 유지)
    const ed=Math.min(S[k].s,c.len-S[k].s),f=Math.min(1,ed/(2*SG));P[k]=Q[k]+(v0/w0-Q[k])*f;}c.L=c.H=c.Q=c.P0=null;}
  // 도로 높이 장: 폭(+인도) 안은 무게 1, 어깨 SH m 동안 0으로. 여러 사슬이 겹치면 거리 역제곱으로 섞어 교차로에서 턱이 없게
  for(const c of CH){const S=c.S,P=c.P;for(let k=0;k+1<S.length;k++){const A=S[k],Bq=S[k+1],a=A.a;const core=a.h+(a.sw?6.5:1.5),SHc=c.sh,R=core+SHc;
    const dx=Bq.x-A.x,dz=Bq.z-A.z,LL=dx*dx+dz*dz||1e-9;const i0=Math.max(0,Math.floor((Math.min(A.x,Bq.x)-R-X0)/cwx)),i1=Math.min(PNX-1,Math.ceil((Math.max(A.x,Bq.x)+R-X0)/cwx)),j0=Math.max(0,Math.floor((Math.min(A.z,Bq.z)-R-Z0)/cwz)),j1=Math.min(PNZ-1,Math.ceil((Math.max(A.z,Bq.z)+R-Z0)/cwz));
    for(let j=j0;j<=j1;j++){const pz=Z0+j*cwz;for(let i=i0;i<=i1;i++){const px=X0+i*cwx;let t=((px-A.x)*dx+(pz-A.z)*dz)/LL;t=t<0?0:t>1?1:t;const ex=px-A.x-dx*t,ez=pz-A.z-dz*t,d2=ex*ex+ez*ez;if(d2>=R*R)continue;const d=Math.sqrt(d2);
      let w=1;if(d>core){const u=(d-core)/SHc;w=1-u*u*(3-2*u);}const v=j*PNX+i,om=w/(d*d+1);SW[v]+=om;SWT[v]+=om*(P[k]+(P[k+1]-P[k])*t);if(w>WM[v])WM[v]=w;}}}}
  // 손대지 않을 상자: 301동 부지(포디움 앞 광장, 계단, 비탈은 eng-towers.js 몫) + 다른 모듈이 window.RoadSmoothSkip 에 넣은 것. 상자 밖 5m 동안 서서히 0 으로
  const SKIP=[[106,1273,148,1409]].concat(Array.isArray(window.RoadSmoothSkip)?window.RoadSmoothSkip:[]);
  const skipK=(x,z)=>{let k=1;for(const b of SKIP){const dx=Math.max(b[0]-x,0,x-b[2]),dz=Math.max(b[1]-z,0,z-b[3]),d=Math.hypot(dx,dz);if(d<5)k=Math.min(k,d/5);}return k;};
  const BLD=(x,z)=>G.buildingAt&&G.buildingAt(x,z,0.5)&&!(ras(x,z)&1);
  // 건물 외곽선까지 거리(8m 까지). 건물 둘레 3m 안 땅은 절대 내리지 않고 3~8m 에서 서서히 허용한다(내리면 건물 바닥이 떠 보인다)
  const BG=new Map(),BGC=32,BL=(G.B&&G.B.length?G.B:D.b).filter(b=>b&&b.p&&b.p.length>2&&!b.collapsed);
  for(const b of BL){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of b.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}b._rb=[x0-8,z0-8,x1+8,z1+8];
    for(let i=Math.floor(b._rb[0]/BGC);i<=Math.floor(b._rb[2]/BGC);i++)for(let j=Math.floor(b._rb[1]/BGC);j<=Math.floor(b._rb[3]/BGC);j++){const k=i+","+j;if(!BG.has(k))BG.set(k,[]);BG.get(k).push(b);}}
  const bDist=(x,z)=>{const l=BG.get(Math.floor(x/BGC)+","+Math.floor(z/BGC));if(!l)return 8;let best=8;for(const b of l){const r=b._rb;if(x<r[0]||x>r[2]||z<r[1]||z>r[3])continue;const P=b.p;let ins=false;
    for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],zi=P[i][1],xj=P[j][0],zj=P[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;
      const dx=xi-xj,dz=zi-zj,L=dx*dx+dz*dz||1e-9;let t=((x-xj)*dx+(z-zj)*dz)/L;t=t<0?0:t>1?1:t;const d=Math.hypot(xj+dx*t-x,zj+dz*t-z);if(d<best)best=d;}if(ins)return 0;}return best;};
  SMS.bDist=bDist;
  PCELL=new Uint8Array(GNX*GNZ);let nz=0,dmax=0;const DL=WM;// WM 를 Δ 로 다시 쓴다
  for(let j=0;j<PNZ;j++)for(let i=0;i<PNX;i++){const v=j*PNX+i,w=WM[v];if(w<=0){DL[v]=0;continue;}const x=X0+i*cwx,z=Z0+j*cwz;let dd=0;
    const sk=(ras(x,z)&1)?1:skipK(x,z);if(sk>0&&!(w<1&&BLD(x,z))){dd=w*sk*(SWT[v]/SW[v]-gH0(x,z));dd=Math.max(-22,Math.min(22,dd));if(dd<0){const bd=bDist(x,z);if(bd<8)dd*=Math.min(1,Math.max(0,(w<1?(bd-3)/5:1)));}if(Math.abs(dd)<0.015)dd=0;}
    DL[v]=dd;if(!dd)continue;nz++;dmax=Math.max(dmax,Math.abs(dd));
    const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);
    for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++)if(cx>=0&&cz>=0&&cx<GNX&&cz<GNZ)PCELL[cz*GNX+cx]=1;}
  // 평평한 바닥(window.RoadSmoothPads=[{poly:[[x,z],...],edge:6}]): 다각형 안 땅을 한 높이로, 바깥 edge m 동안 섞는다. 높이는 둘레 도로(차도 폭 안) 높이 평균(없으면 안쪽 땅 평균).
  // 정문 광장(gate-plaza.js)이 쓴다: 광장 덱이 이 땅 위에 놓이므로 덱도 한 평면이 된다
  const PADS=Array.isArray(window.RoadSmoothPads)?window.RoadSmoothPads:[];const padSt=[];
  const pipP=(x,z,P)=>{let o=false;for(let a=0,b=P.length-1;a<P.length;b=a++){const A=P[a],Bp=P[b];if((A[1]>z)!==(Bp[1]>z)&&x<(Bp[0]-A[0])*(z-A[1])/(Bp[1]-A[1])+A[0])o=!o;}return o;};
  const edP=(x,z,P)=>{let m=1e9;for(let a=0,b=P.length-1;a<P.length;b=a++){const A=P[b],Bp=P[a],dx=Bp[0]-A[0],dz=Bp[1]-A[1],l=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/l));m=Math.min(m,Math.hypot(x-A[0]-dx*t,z-A[1]-dz*t));}return m;};
  const markV=(i,j)=>{const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++)if(cx>=0&&cz>=0&&cx<GNX&&cz<GNZ)PCELL[cz*GNX+cx]=1;};
  for(const pd of PADS){const P=pd&&pd.poly;if(!P||P.length<3)continue;const E=pd.edge||6;let b0=1e9,b1=1e9,b2=-1e9,b3=-1e9;for(const q of P){b0=Math.min(b0,q[0]);b2=Math.max(b2,q[0]);b1=Math.min(b1,q[1]);b3=Math.max(b3,q[1]);}
    const i0=Math.max(0,Math.floor((b0-E-12-X0)/cwx)),i1=Math.min(PNX-1,Math.ceil((b2+E+12-X0)/cwx)),j0=Math.max(0,Math.floor((b1-E-12-Z0)/cwz)),j1=Math.min(PNZ-1,Math.ceil((b3+E+12-Z0)/cwz));
    let L=pd.level,sr=0,nr=0,sg=0,ng=0;if(L==null){for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=j*PNX+i,x=X0+i*cwx,z=Z0+j*cwz;const dd=edP(x,z,P);if(dd>12)continue;
      if(SW[v]>0&&(ras(x,z)&1)&&!pipP(x,z,P)){sr+=gH0(x,z)+DL[v];nr++;}else if(pipP(x,z,P)){sg+=gH0(x,z);ng++;}}L=nr?sr/nr:ng?sg/ng:null;}
    if(L==null)continue;L+=(pd.raise||0);let nv=0;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=j*PNX+i,x=X0+i*cwx,z=Z0+j*cwz;if((ras(x,z)&1)&&!pipP(x,z,P))continue;const ins=pipP(x,z,P);let f=1;if(!ins){const d=edP(x,z,P)-2;if(d>=E)continue;if(d>0){const u=d/E;f=1-u*u*(3-2*u);}}// 다각형 밖 2m 까지는 같은 높이(가장자리 칸 보간이 새지 않게)
      const g0=gH0(x,z),cur=g0+DL[v],dd=(L-g0)*f+(cur-g0)*(1-f);DL[v]=Math.abs(dd)<0.015?0:dd;if(DL[v]){markV(i,j);nv++;}}
    pd._level=L;padSt.push({level:+L.toFixed(2),roadSamples:nr,verts:nv});}
  SMS.pads=PADS;SMS.pipP=pipP;
  let ncell=0;PH=SW;// SW 를 높이 배열로 다시 쓴다(바뀐 칸 꼭짓점만 채움)
  for(let cz=0;cz<GNZ;cz++)for(let cx=0;cx<GNX;cx++){if(!PCELL[cz*GNX+cx])continue;ncell++;for(let j=cz*N;j<=cz*N+N;j++)for(let i=cx*N;i<=cx*N+N;i++){const v=j*PNX+i;PH[v]=gH0(X0+i*cwx,Z0+j*cwz)+DL[v];}}
  SMS.stats={N,gradeIt:gIt,steep:steepInfo,pads:padSt,cells:ncell,verts:nz,maxDelta:+dmax.toFixed(2),ms:Math.round(performance.now()-t1)};SMS.cwx=cwx;SMS.cwz=cwz;SMS.PNZ=PNZ;
  if(!ncell){PCELL=null;PH=null;}}

/* ── 기하 빌더 ── */
function Bld(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];}
Bld.prototype.v=function(x,y,z,nx,ny,nz,u,v,r,g,b){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(r,g,b);return this.p.length/3-1;};
Bld.prototype.tri=function(a,b,c,up){// up: 원하는 법선 방향 [x,y,z] 에 맞게 감기 방향 정리
  const P=this.p,ax=P[a*3],ay=P[a*3+1],az=P[a*3+2];const ux=P[b*3]-ax,uy=P[b*3+1]-ay,uz=P[b*3+2]-az,vx=P[c*3]-ax,vy=P[c*3+1]-ay,vz=P[c*3+2]-az;
  const cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;if(cx*up[0]+cy*up[1]+cz*up[2]<0)this.i.push(a,c,b);else this.i.push(a,b,c);};
Bld.prototype.quad=function(a,b,c,d,up){this.tri(a,b,c,up);this.tri(a,c,d,up);};
Bld.prototype.geo=function(){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(this.n,3));g.setAttribute("uv",new T.Float32BufferAttribute(this.u,2));g.setAttribute("color",new T.Float32BufferAttribute(this.c,3));
  g.setIndex(this.p.length/3>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();return g;};
const UP=[0,1,0];
const ASP=new Bld(),SWK=new Bld(),CRB=new Bld(),MRK=new Bld(),DEC=new Bld(),POLE=new Bld();

/* ── 5. 아스팔트 ── */
const AU=1/9;
// 아스팔트 얼룩(낮은 주파수 사인 합, 0.86~1.06): 새로 깐 곳, 바랜 곳이 섞여 보이게
const anoise=(x,z)=>0.96+0.05*Math.sin(x*0.031+z*0.017)*Math.sin(z*0.027-x*0.011+1.3)+0.04*Math.sin(x*0.13+z*0.09)*Math.cos(z*0.11-x*0.05);
for(const c of CH){const S=c.S;const cols=[[-1.03,1.07],[-0.55,0.96],[0,1.0],[0.55,0.96],[1.03,1.07]];let prev=null;
  for(let k=0;k<S.length;k++){const q=S[k],h=q.a.h+0.25;const row=cols.map(([f,sh])=>{const x=q.x+q.nx*h*f,z=q.z+q.nz*h*f;const t=anoise(x,z)*(Math.abs(Math.abs(f)-0.55)<0.01?0.95:1);return ASP.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,sh*t,sh*t,sh*t);});
    if(prev)for(let j=0;j<4;j++)ASP.quad(prev[j],prev[j+1],row[j+1],row[j],UP);prev=row;}
  // 막다른 끝은 반원으로 마감
  for(const e of [0,1]){const k=e?c.kb:c.ka;if(deg.get(k)>=3)continue;const q=e?S[S.length-1]:S[0],h=q.a.h+0.25;const ctr=ASP.v(q.x,gH(q.x,q.z)+LIFT,q.z,0,1,0,q.x*AU,q.z*AU,1,1,1);let pv=null;
    for(let j=0;j<=8;j++){const an=Math.PI*j/8,dir=e?1:-1;const ox=(q.nx*Math.cos(an)+q.tx*dir*Math.sin(an))*h,oz=(q.nz*Math.cos(an)+q.tz*dir*Math.sin(an))*h;const x=q.x+ox,z=q.z+oz;const vv=ASP.v(x,gH(x,z)+LIFT,z,0,1,0,x*AU,z*AU,1.05,1.05,1.05);if(pv!==null)ASP.tri(ctr,pv,vv,UP);pv=vv;}}}
// 교차로 원판 + 모서리 부채꼴
for(const J of JUN.values()){const h=Math.max(...J.arms.map(a=>a.h))+0.25;const ctr=ASP.v(J.x,gH(J.x,J.z)+LIFT+0.004,J.z,0,1,0,J.x*AU,J.z*AU,1,1,1);let pv=null,first=null;
  for(let j=0;j<=16;j++){const an=Math.PI*2*j/16;const x=J.x+Math.cos(an)*h,z=J.z+Math.sin(an)*h;const vv=ASP.v(x,gH(x,z)+LIFT+0.004,z,0,1,0,x*AU,z*AU,1,1,1);if(pv!==null)ASP.tri(ctr,pv,vv,UP);pv=vv;}}
function arcPts(cn,n){const out=[];const a0=Math.atan2(cn.TA[1]-cn.C[1],cn.TA[0]-cn.C[0]);let a1=Math.atan2(cn.TB[1]-cn.C[1],cn.TB[0]-cn.C[0]);let da=a1-a0;while(da>Math.PI)da-=Math.PI*2;while(da<-Math.PI)da+=Math.PI*2;
  for(let j=0;j<=n;j++){const an=a0+da*j/n;out.push([Math.cos(an),Math.sin(an),an]);}return out;}
for(const cn of corners){if(cn.straight)continue;const J=cn.J,arc=arcPts(cn,8);const ctr=ASP.v(J.x,gH(J.x,J.z)+LIFT+0.002,J.z,0,1,0,J.x*AU,J.z*AU,1,1,1);let pv=null;
  for(const [cx,sz] of arc){const x=cn.C[0]+cx*(cn.rc+0.25),z=cn.C[1]+sz*(cn.rc+0.25);const vv=ASP.v(x,gH(x,z)+LIFT+0.002,z,0,1,0,x*AU,z*AU,1.06,1.06,1.06);if(pv!==null)ASP.tri(ctr,pv,vv,UP);pv=vv;}
  stamp(J.x,J.z,cn.C[0],cn.C[1],0,0);}

/* ── 6. 인도 ── */
const RUNS=[];// {c,side,pts:[{x,z,s,nx,nz,h,ws,top}]}
const cwNear=(c,s,pad)=>{for(const o of c.cw)if(Math.abs(o.s-s)<o.w/2+pad)return o;return null;};
const B=(x,z)=>G.buildingAt&&G.buildingAt(x,z,0.3);
for(const c of CH){if(!c.S.some(q=>q.a.sw))continue;
  for(const side of [1,-1]){const ci=side>0?0:1;const s0=c.trimS[ci],s1=c.len-c.trimE[ci];if(s1-s0<3)continue;
    let cur=null;const flush=()=>{if(cur&&cur.pts.length>=2&&cur.pts[cur.pts.length-1].s-cur.pts[0].s>=3)RUNS.push(cur);cur=null;};
    const n=Math.max(2,Math.ceil((s1-s0)/2.5));
    for(let j=0;j<=n;j++){const s=s0+(s1-s0)*j/n;const p=at(c,s),a=p.a;if(!a.sw){flush();continue;}
      const nl=Math.hypot(p.nx,p.nz)||1,ux=p.nx/nl*side,uz=p.nz/nl*side,mit=nl;// 단위 법선(쪽 반영)과 마이터 배율
      let ws=a.ws;// OSM 보도선이 바깥에 있으면 덮도록 넓힘
      for(let d=a.h+ws-0.5;d<=a.h+7;d+=0.7){if(ras(p.x+ux*d,p.z+uz*d)&16){ws=Math.min(6,Math.max(ws,d-a.h+1.0));break;}}
      const mx=p.x+ux*(a.h+ws*0.5)*mit,mz=p.z+uz*(a.h+ws*0.5)*mit,ix=p.x+ux*(a.h+0.7)*mit,iz=p.z+uz*(a.h+0.7)*mit;
      const bad=(ras(mx,mz)&1)||(ras(ix,iz)&1)||B(mx,mz);
      if(bad){flush();continue;}
      if(!cur)cur={c,side,pts:[]};cur.pts.push({x:p.x,z:p.z,s,ux,uz,mit,h:a.h,ws,major:a.major});}
    flush();}}
// 폭 다듬기(이웃 평균) + 경사로(횡단보도 자리)
for(const R of RUNS){const P=R.pts;const w0=P.map(q=>q.ws);for(let k=0;k<P.length;k++){let s=0,n=0;for(let j=-2;j<=2;j++){const q=w0[k+j];if(q!==undefined){s+=q;n++;}}P[k].ws=s/n;}
  for(const q of P){const o=cwNear(R.c,q.s,1.2);q.top=CURB;if(o){const d=Math.abs(o.s-q.s)-o.w/2;q.top=d<=0?0.03:0.03+(CURB-0.03)*Math.min(1,d/1.2);}}}
function sidewalkStrip(pts,getIn,getOut){// pts: [{inX,inZ,outX,outZ,top,ux,uz}] — 연석 앞면, 연석 윗면, 보도 윗면, 바깥 면
  let prev=null;const PU=1/2.6;
  for(const q of pts){const yi=gH(q.inX,q.inZ)+LIFT,yo=gH(q.outX,q.outZ)+LIFT;const cx=q.inX+q.ux*0.18,cz=q.inZ+q.uz*0.18,yc=gH(cx,cz)+LIFT;
    const r={a:CRB.v(q.inX,yi-0.25,q.inZ,-q.ux,0,-q.uz,0,0,0.82,0.82,0.8),b:CRB.v(q.inX,yi+q.top,q.inZ,-q.ux,0,-q.uz,0,0,0.92,0.92,0.9),
      c:CRB.v(q.inX,yi+q.top,q.inZ,0,1,0,0,0,1,1,0.98),d:CRB.v(cx,yc+q.top,cz,0,1,0,0,0,1,1,0.98),
      e:SWK.v(cx,yc+q.top,cz,0,1,0,cx*PU,cz*PU,1,1,1),f:SWK.v(q.outX,yo+q.top,q.outZ,0,1,0,q.outX*PU,q.outZ*PU,1,1,1),
      g:CRB.v(q.outX,yo+q.top,q.outZ,q.ux,0,q.uz,0,0,0.85,0.85,0.83),h:CRB.v(q.outX,yo-0.45,q.outZ,q.ux,0,q.uz,0,0,0.58,0.58,0.56)};
    if(prev){CRB.quad(prev.a,prev.b,r.b,r.a,[-q.ux,0,-q.uz]);CRB.quad(prev.c,prev.d,r.d,r.c,UP);SWK.quad(prev.e,prev.f,r.f,r.e,UP);CRB.quad(prev.g,prev.h,r.h,r.g,[q.ux,0,q.uz]);}
    prev=r;}}
for(const R of RUNS){const pts=R.pts.map(q=>({inX:q.x+q.ux*q.h*q.mit,inZ:q.z+q.uz*q.h*q.mit,outX:q.x+q.ux*(q.h+q.ws)*q.mit,outZ:q.z+q.uz*(q.h+q.ws)*q.mit,top:q.top,ux:q.ux,uz:q.uz}));sidewalkStrip(pts);
  for(let k=1;k<R.pts.length;k++){const a=R.pts[k-1],b=R.pts[k];const m=q=>[q.x+q.ux*(q.h+q.ws*0.5)*q.mit,q.z+q.uz*(q.h+q.ws*0.5)*q.mit];const A=m(a),Bb=m(b);stamp(A[0],A[1],Bb[0],Bb[1],(a.ws+0.2)/2,4);}
  // 끝 마감면
  for(const q of [R.pts[0],R.pts[R.pts.length-1]]){if(q.top<0.05)continue;const first=q===R.pts[0];const tx=-q.uz*R.side,tz=q.ux*R.side;void tx;void tz;
    const ax=q.x+q.ux*q.h*q.mit,az=q.z+q.uz*q.h*q.mit,bx=q.x+q.ux*(q.h+q.ws)*q.mit,bz=q.z+q.uz*(q.h+q.ws)*q.mit;const ya=gH(ax,az)+LIFT,yb=gH(bx,bz)+LIFT;
    const p2=R.pts[first?1:R.pts.length-2];const ex=q.x-p2.x,ez=q.z-p2.z,el=Math.hypot(ex,ez)||1;const nrm=[ex/el,0,ez/el];
    const v1=CRB.v(ax,ya-0.25,az,...nrm,0,0,0.85,0.85,0.83),v2=CRB.v(ax,ya+q.top,az,...nrm,0,0,0.85,0.85,0.83),v3=CRB.v(bx,yb+q.top,bz,...nrm,0,0,0.85,0.85,0.83),v4=CRB.v(bx,yb-0.45,bz,...nrm,0,0,0.58,0.58,0.56);CRB.quad(v1,v2,v3,v4,nrm);}}
// 모서리 인도(둥근 연석): 두 갈래 중 하나라도 인도가 있으면
for(const cn of corners){if(cn.straight)continue;if(!cn.a.sw&&!cn.b.sw)continue;const arc=arcPts(cn,10);const wsA=2.6;const inner=Math.max(0.35,cn.rc-wsA);
  const pts=arc.map(([cx,sz])=>{const ux=-cx,uz=-sz;return {inX:cn.C[0]+cx*cn.rc,inZ:cn.C[1]+sz*cn.rc,outX:cn.C[0]+cx*inner,outZ:cn.C[1]+sz*inner,top:CURB,ux,uz};});
  // 건물과 겹치면 생략
  if(pts.some(q=>B((q.inX+q.outX)/2,(q.inZ+q.outZ)/2)))continue;sidewalkStrip(pts);
  for(let k=1;k<pts.length;k++)stamp((pts[k-1].inX+pts[k-1].outX)/2,(pts[k-1].inZ+pts[k-1].outZ)/2,(pts[k].inX+pts[k].outX)/2,(pts[k].inZ+pts[k].outZ)/2,(cn.rc-inner)/2+0.1,4);
  cn.mid=[(pts[5].inX+pts[5].outX)/2,(pts[5].inZ+pts[5].outZ)/2];}

/* ── 7. 노면 표시 ── */
const WH=[0.93,0.93,0.9],YE=[0.95,0.72,0.16];
function strip(c,s0,s1,o0,o1,col){if(s1-s0<0.05)return;let prev=null;const n=Math.max(1,Math.ceil((s1-s0)/STEP));
  for(let j=0;j<=n;j++){const s=s0+(s1-s0)*j/n,p=at(c,s);const ax=p.x+p.nx*o0,az=p.z+p.nz*o0,bx=p.x+p.nx*o1,bz=p.z+p.nz*o1;
    const r=[MRK.v(ax,gH(ax,az)+MLIFT,az,0,1,0,0,0,...col),MRK.v(bx,gH(bx,bz)+MLIFT,bz,0,1,0,0,0,...col)];if(prev)MRK.quad(prev[0],prev[1],r[1],r[0],UP);prev=r;}}
function allowed(c,a0,a1){// [a0,a1] 에서 횡단보도 구간을 뺀 구간들
  let out=[[a0,a1]];for(const o of c.cw){const x0=o.s-o.w/2-(o.a.major?3.2:0.6),x1=o.s+o.w/2+(o.a.major?3.2:0.6);out=out.flatMap(([p,q])=>q<=x0||p>=x1?[[p,q]]:[[p,Math.min(q,x0)],[Math.max(p,x1),q]].filter(([u,v])=>v-u>0.3));}return out;}
function line(c,a0,a1,o,lw,col,dash,gap){for(const [p,q] of allowed(c,a0,a1)){if(!dash){strip(c,p,q,o-lw/2,o+lw/2,col);continue;}
  for(let s=p+((Math.floor(p/(dash+gap))+1)*(dash+gap)-p)%(dash+gap);s<q;s+=dash+gap)strip(c,s,Math.min(q,s+dash),o-lw/2,o+lw/2,col);}}
let nDec=0;const decals=[];// {x,z,tx,tz,cell,w,l}
for(const c of CH){const S=c.S;// 같은 속성 구간별로
  let k0=0;for(let k=1;k<=S.length;k++){if(k<S.length&&S[k].a===S[k0].a)continue;const a=S[k0].a;const s0=Math.max(S[k0].s,c.markS),s1=Math.min(S[k-1<S.length?Math.min(k,S.length-1):S.length-1].s,c.len-c.markE);k0=k;
    if(s1-s0<2)continue;if(!a.major){if(a.camp&&!a.park&&c.len>40&&c.S.filter(q=>ras(q.x,q.z)&2).length<c.S.length*0.2)line(c,s0,s1,0,0.12,YE);continue;}const h=a.h,edge=h-0.3;
    line(c,s0,s1,edge,0.15,WH);line(c,s0,s1,-edge,0.15,WH);
    if(!a.one){const nd=Math.max(1,Math.floor(a.lanes/2)),lw=(edge-0.2)/nd;
      line(c,s0,s1,0.125,0.15,YE);line(c,s0,s1,-0.125,0.15,YE);
      for(let j=1;j<nd;j++){line(c,s0,s1,0.2+lw*j,0.13,WH,3,5);line(c,s0,s1,-(0.2+lw*j),0.13,WH,3,5);}}
    else{const lw=(2*edge)/a.lanes;for(let j=1;j<a.lanes;j++)line(c,s0,s1,-edge+lw*j,0.13,WH,3,5);}}}
// 정지선, 횡단보도 줄무늬, 예고 ◇, 글자
for(const c of CH){for(const o of c.cw){const a=o.a,h=o.h,edge=h-0.3;
    for(let off=-h+0.5;off+0.5<=h-0.4;off+=1.0)strip(c,o.s-o.w/2,o.s+o.w/2,off,off+0.5,WH);// 한국식: 차 진행 방향과 나란한 막대
    if(!a.major)continue;const dirs=a.one?[a.ow>=0?1:-1]:[1,-1];
    for(const d of dirs){const sl=o.s-d*(o.w/2+2.2);if(sl<0.5||sl>c.len-0.5)continue;// 정지선(진행 방향 오른쪽 차로만)
      const lo=a.one?-edge:(d>0?0.25:-edge),hi=a.one?edge:(d>0?edge:-0.25);strip(c,sl-0.22,sl+0.22,lo,hi,WH);
      const sd=o.s-d*(o.w/2+28);if(sd>c.markS+3&&sd<c.len-c.markE-3&&!cwNear(c,sd,8)){const nl=a.one?a.lanes:Math.max(1,Math.floor(a.lanes/2));const lw=(a.one?2*edge:edge)/nl;
        for(let j=0;j<nl;j++){const off=a.one?-edge+lw*(j+0.5):d*(edge-lw*(j+0.5));decals.push({c,s:sd,off,d,cell:0,w:1.6,l:3.0});}}
      if(a.camp){const st=o.s-d*(o.w/2+12);if(st>c.markS+3&&st<c.len-c.markE-3&&!cwNear(c,st,4)){const off=a.one?0:d*(edge*0.5);decals.push({c,s:st,off,d,cell:1,w:Math.min(2.8,edge*0.9),l:4.2});}}}}
  // 학교 안 주요 도로: 시작에서 40m 지점에 제한속도 30
  const a=c.S[0].a;if(a.major&&a.camp&&c.len>140){for(const d of a.one?[a.ow>=0?1:-1]:[1,-1]){const s=d>0?c.markS+40:c.len-c.markE-40;if(cwNear(c,s,10))continue;const edge=a.h-0.3;decals.push({c,s,off:a.one?0:d*edge*0.5,d,cell:2,w:2.4,l:2.4});}}}
// 교차로 진입 정지선(교차로에 주요 도로가 둘 이상, 근처에 횡단보도가 없을 때)
for(const J of JUN.values()){if(J.nMajor<2)continue;for(const am of J.arms){if(!am.major)continue;const c=am.c,a=am.e===0?c.S[0].a:c.S[c.S.length-1].a;const edge=a.h-0.3;
  const s=am.e===0?c.markS+0.3:c.len-c.markE-0.3;if(cwNear(c,s,8))continue;const d=am.e===0?-1:1;// 교차로로 들어가는 진행 방향
  if(a.one&&((a.ow>=0?1:-1)!==d))continue;const lo=a.one?-edge:(d>0?0.25:-edge),hi=a.one?edge:(d>0?edge:-0.25);strip(c,s-0.22,s+0.22,lo,hi,WH);}}
/* ── 7b. 실사 디테일: 맨홀, 빗물받이, 균열, 보수 자국, 과속방지턱, 노면 화살표, 버스 정차 표시, 주차장 ── */
let sd2=9157;const rr=()=>{sd2=(sd2*16807)%2147483647;return sd2/2147483647;};
const nCW=(c,s,p)=>!!cwNear(c,s,p);
let nBump=0,nPatch=0,nPark=0,nBus=0;const BUMPS=[];
for(const c of CH){const a0=c.S[0].a;if(c.len<12)continue;
  // 맨홀: 차로 가운데쯤 40~70m 간격
  for(let s=c.markS+15+rr()*30;s<c.len-c.markE-8;s+=40+rr()*30){if(nCW(c,s,2))continue;const a=at(c,s).a;const off=(rr()<0.5?-1:1)*(a.major?(a.h-0.3)*0.5:a.h*0.3);decals.push({c,s,off,d:1,cell:4,w:0.9,l:0.9,rot:rr()*6.28});}
  // 빗물받이: 주요 도로 연석 쪽 25m 간격(양쪽)
  if(a0.major&&a0.sw)for(const sd of [1,-1])for(let s=c.markS+8+rr()*10;s<c.len-c.markE-4;s+=25){if(nCW(c,s,1.5))continue;const a=at(c,s).a;decals.push({c,s,off:sd*(a.h-0.42),d:1,cell:5,w:0.5,l:1.0});}
  // 균열
  for(let s=5+rr()*30;s<c.len-5;s+=18+rr()*40){if(rr()<0.45||nCW(c,s,1))continue;const a=at(c,s).a;const sz=1.6+rr()*2.2;decals.push({c,s,off:(rr()*2-1)*(a.h-1.2),d:1,cell:6,w:sz,l:sz*(0.8+rr()*0.6),rot:rr()*6.28});}
  // 보수 자국(아스팔트 띠, 색만 조금 다름): ASP 에 1cm 위로
  for(let s=10+rr()*50;s<c.len-8;s+=50+rr()*90){if(nCW(c,s,3))continue;const a=at(c,s).a;const L=1.5+rr()*4,o0=(rr()*2-1)*(a.h-1.5),W=0.8+rr()*1.6;const sh=rr()<0.5?0.8:1.12;let pv=null;
    for(const ss of [s,s+L]){const p=at(c,ss);const row=[o0-W/2,o0+W/2].map(o=>{const x=p.x+p.nx*o,z=p.z+p.nz*o;return ASP.v(x,gH(x,z)+LIFT+0.012,z,0,1,0,x*AU+0.37,z*AU+0.61,sh,sh,sh*1.01);});if(pv)ASP.quad(pv[0],pv[1],row[1],row[0],UP);pv=row;}nPatch++;}
  // 과속방지턱: 학교 안 주요 도로, 160m 간격, 횡단보도, 끝에서 떨어진 곳
  if(a0.major&&a0.camp)for(let s=c.markS+60;s<c.len-c.markE-40;s+=160){if(nCW(c,s,22))continue;const a=at(c,s).a,hw=a.h-0.35;const NS=6,NA=Math.max(4,Math.ceil(hw*2/0.6));const rows=[];
    for(let i=0;i<=NS;i++){const fs=i/NS,ss=s-1.8+3.6*fs,y=0.08*Math.sin(Math.PI*fs),p=at(c,ss);const row=[];for(let j=0;j<=NA;j++){const o=-hw+2*hw*j/NA,x=p.x+p.nx*o,z=p.z+p.nz*o;row.push([x,gH(x,z)+LIFT+0.01+y,z]);}rows.push(row);}
    for(let i=0;i<NS;i++)for(let j=0;j<NA;j++){const col=((i+j)%2)?YE:WH;const q=[rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]].map(v=>MRK.v(v[0],v[1],v[2],0,1,0,0,0,...col));MRK.quad(q[0],q[1],q[2],q[3],UP);}
    {const p=at(c,s);BUMPS.push({x:p.x,z:p.z,tx:p.tx,tz:p.tz,h:a.h});}nBump++;}}
// 노면 화살표: 주요 교차로로 들어가는 차로마다(정지선 18m 앞)
for(const J of JUN.values()){if(J.nMajor<2)continue;for(const am of J.arms){if(!am.major)continue;const c=am.c,a=am.e===0?c.S[0].a:c.S[c.S.length-1].a;const d=am.e===0?-1:1;if(a.one&&((a.ow>=0?1:-1)!==d))continue;
  const s=am.e===0?c.markS+18:c.len-c.markE-18;if(s<4||s>c.len-4||nCW(c,s,5))continue;const edge=a.h-0.3,nl=a.one?a.lanes:Math.max(1,Math.floor(a.lanes/2)),lw=(a.one?2*edge:edge-0.2)/nl;
  for(let j=0;j<nl;j++){const off=a.one?-edge+lw*(j+0.5):d*(edge-lw*(j+0.5));decals.push({c,s,off,d,cell:3,w:1.0,l:5.0});}}}
// 버스 정류장 앞: 노란 지그재그 정차 구역 + '버스'
for(const p of D.poi){if(p.t!=="bus_stop")continue;const n=nearestSample(p.c[0],p.c[1],16);if(!n||n.c.len<30)continue;const c=n.c,a=n.a;const sd=n.side,o1=sd*(a.h-0.35),o0=sd*(a.h-2.9);
  const s0=Math.max(2,n.s-10),s1=Math.min(c.len-2,n.s+10);if(s1-s0<8||cwNear(c,n.s,12)||n.s<c.markS||n.s>c.len-c.markE)continue;
  for(let s=s0,k=0;s<s1-0.01;s+=1.25,k++){const A=at(c,s),Bq=at(c,Math.min(s1,s+1.25));const oa=k%2?o0:o1,ob=k%2?o1:o0;const pa=[A.x+A.nx*oa,A.z+A.nz*oa],pb=[Bq.x+Bq.nx*ob,Bq.z+Bq.nz*ob];
    const dx=pb[0]-pa[0],dz=pb[1]-pa[1],L=Math.hypot(dx,dz)||1,ux=-dz/L*0.075,uz=dx/L*0.075;const q=[[pa[0]-ux,pa[1]-uz],[pa[0]+ux,pa[1]+uz],[pb[0]+ux,pb[1]+uz],[pb[0]-ux,pb[1]-uz]].map(v=>MRK.v(v[0],gH(v[0],v[1])+MLIFT,v[1],0,1,0,0,0,...YE));MRK.quad(q[0],q[1],q[2],q[3],UP);}
  strip(c,s0,s1,o1-0.075,o1+0.075,YE);strip(c,s0,s1,o0-0.075,o0+0.075,YE);
  decals.push({c,s:n.s,off:(o0+o1)/2,d:-sd||1,cell:7,w:2.0,l:2.6});nBus++;}
// 주차장(OSM amenity=parking 면): 아스팔트 + 흰 주차 칸
for(const ar of D.a){if(ar.t!=="parking"||ar.p.length<3)continue;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of ar.p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
  if(x1<X0||x0>X1||z1<Z0||z0>Z1||(x1-x0)*(z1-z0)>40000)continue;
  let pts=ar.p.map(q=>new T.Vector2(q[0],q[1]));if(pts.length>3&&pts[0].distanceTo(pts[pts.length-1])<0.1)pts.pop();let tris;try{tris=T.ShapeUtils.triangulateShape(pts,[]);}catch(e){continue;}
  // 안쪽을 잘게 나눠 땅 높이를 따르게: 삼각형을 4m 이하로 쪼갠다
  const sub=(A,Bv,C,lv)=>{const l=Math.max(A.distanceTo(Bv),Bv.distanceTo(C),C.distanceTo(A));if(l>6&&lv<5){const ab=A.clone().add(Bv).multiplyScalar(0.5),bc=Bv.clone().add(C).multiplyScalar(0.5),ca=C.clone().add(A).multiplyScalar(0.5);sub(A,ab,ca,lv+1);sub(ab,Bv,bc,lv+1);sub(ca,bc,C,lv+1);sub(ab,bc,ca,lv+1);return;}
    const v=[A,Bv,C].map(q=>ASP.v(q.x,gH(q.x,q.y)+LIFT,q.y,0,1,0,q.x*AU,q.y*AU,1.04,1.04,1.04));ASP.tri(v[0],v[1],v[2],UP);};
  for(const t of tris)sub(pts[t[0]],pts[t[1]],pts[t[2]],0);
  const pip=(x,z)=>{let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i].x,zi=pts[i].y,xj=pts[j].x,zj=pts[j].y;if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
  for(let j=Math.floor(z0);j<=z1;j++)for(let i=Math.floor(x0);i<=x1;i++)if(pip(i+0.5,j+0.5)){const ii=Math.floor(i-X0),jj=Math.floor(j-Z0);if(ii>=0&&jj>=0&&ii<RW_&&jj<RH_)RAS[jj*RW_+ii]|=1;}
  // 주차 칸: 10m 넘는 변마다 안쪽으로 5m, 2.5m 간격
  const area=pts.reduce((s2,p,i)=>{const q=pts[(i+1)%pts.length];return s2+p.x*q.y-q.x*p.y;},0);const ccw=area>0?1:-1;
  for(let i=0;i<pts.length;i++){const A=pts[i],Bv=pts[(i+1)%pts.length];const L=A.distanceTo(Bv);if(L<10)continue;const tx=(Bv.x-A.x)/L,tz=(Bv.y-A.y)/L;let nx=-tz*ccw,nz=tx*ccw;// 안쪽
    if(!pip(A.x+tx*L/2+nx*2,A.y+tz*L/2+nz*2)){nx=-nx;nz=-nz;}
    for(let s=1.2;s<=L-1.2;s+=2.5){const bx=A.x+tx*s+nx*0.3,bz=A.y+tz*s+nz*0.3,ex=bx+nx*5,ez=bz+nz*5;if(!pip(ex,ez)||B(ex,ez)||B(bx,bz))continue;
      const q=[[bx-tx*0.06,bz-tz*0.06],[bx+tx*0.06,bz+tz*0.06],[ex+tx*0.06,ez+tz*0.06],[ex-tx*0.06,ez-tz*0.06]].map(v=>MRK.v(v[0],gH(v[0],v[1])+MLIFT,v[1],0,1,0,0,0,...WH));MRK.quad(q[0],q[1],q[2],q[3],UP);}}
  nPark++;}
// 아틀라스 1024×512, 4×2 칸: 0 ◇ 1 천천히 2 30 3 직진 화살표 4 맨홀 5 빗물받이 6 균열 7 버스
const AT=document.createElement("canvas");AT.width=1024;AT.height=512;{const g=AT.getContext("2d");g.clearRect(0,0,1024,512);const W="#eeeeea";
  const cell=(i,f)=>{g.save();g.translate((i%4)*256+128,Math.floor(i/4)*256+128);f();g.restore();};
  cell(0,()=>{g.strokeStyle=W;g.lineWidth=14;g.beginPath();g.moveTo(0,-112);g.lineTo(62,0);g.lineTo(0,112);g.lineTo(-62,0);g.closePath();g.stroke();});
  cell(1,()=>{g.fillStyle=W;g.font="bold 72px 'IBM Plex Sans KR','Noto Sans KR',sans-serif";g.textAlign="center";g.textBaseline="middle";["천","천","히"].forEach((t,i)=>g.fillText(t,0,-80+i*80));});
  cell(2,()=>{g.lineWidth=14;g.strokeStyle="#d8352a";g.beginPath();g.arc(0,0,100,0,Math.PI*2);g.stroke();g.fillStyle=W;g.font="bold 104px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("30",0,8);});
  cell(3,()=>{g.fillStyle=W;g.beginPath();g.moveTo(-14,120);g.lineTo(14,120);g.lineTo(14,-50);g.lineTo(42,-50);g.lineTo(0,-124);g.lineTo(-42,-50);g.lineTo(-14,-50);g.closePath();g.fill();});
  cell(4,()=>{const gr=g.createRadialGradient(0,0,20,0,0,118);gr.addColorStop(0,"#5a5853");gr.addColorStop(1,"#3a3936");g.fillStyle=gr;g.beginPath();g.arc(0,0,118,0,Math.PI*2);g.fill();g.strokeStyle="#77746c";g.lineWidth=10;g.stroke();
    g.strokeStyle="#2c2b29";g.lineWidth=5;for(let r=30;r<110;r+=22){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}for(let a=0;a<8;a++){g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a*0.785)*110,Math.sin(a*0.785)*110);g.stroke();}});
  cell(5,()=>{g.fillStyle="#4b4a46";g.fillRect(-60,-120,120,240);g.strokeStyle="#8b8880";g.lineWidth=8;g.strokeRect(-60,-120,120,240);g.fillStyle="#1d1c1a";for(let y=-104;y<104;y+=22)g.fillRect(-46,y,92,12);});
  cell(6,()=>{g.strokeStyle="rgba(22,22,22,1)";g.lineCap="round";let s3=11;const r3=()=>{s3=(s3*16807)%2147483647;return s3/2147483647;};
    const br=(x,y,a,len,w,dep)=>{g.lineWidth=w;g.beginPath();g.moveTo(x,y);let cx=x,cy=y;for(let k=0;k<6;k++){a+=(r3()-0.5)*0.9;cx+=Math.cos(a)*len/6;cy+=Math.sin(a)*len/6;g.lineTo(cx,cy);if(dep<2&&r3()<0.25)br(cx,cy,a+(r3()<0.5?1:-1)*(0.6+r3()*0.6),len*0.45,Math.max(2,w-2),dep+1);}g.stroke();};
    br(-110,-30,0.1,230,6,0);br(-40,60,-0.9,120,4,1);br(20,-90,1.7,140,4,1);});
  cell(7,()=>{g.fillStyle="#f0c23a";g.font="bold 104px 'IBM Plex Sans KR','Noto Sans KR',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("버",0,-58);g.fillText("스",0,62);});}
const cellUV=i=>{const c=i%4,r=Math.floor(i/4);return [c/4,(c+1)/4,1-(r+1)/2,1-r/2];};
for(const dc of decals){const p=at(dc.c,dc.s);let tx=p.tx*dc.d,tz=p.tz*dc.d;if(dc.rot){const cs=Math.cos(dc.rot),sn=Math.sin(dc.rot);[tx,tz]=[tx*cs-tz*sn,tx*sn+tz*cs];}const cx=p.x+p.nx*dc.off,cz=p.z+p.nz*dc.off;
  if(dc.cell>=4&&(ras(cx,cz)&(4|8)))continue;// 인도, 횡단보도 위엔 안 그림
  // 운전자 쪽에서 읽히게: 위(v=1)가 진행 방향. 오른쪽 = 진행방향 오른쪽
  const rx=-tz,rz=tx,[u0,u1,v0,v1]=cellUV(dc.cell);const pt=(fr,fu)=>{const x=cx+rx*fr*dc.w/2+tx*fu*dc.l/2,z=cz+rz*fr*dc.w/2+tz*fu*dc.l/2;return [x,gH(x,z)+MLIFT+0.004,z];};
  const v=[[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]].map(([a,b,uu,vv])=>{const q=pt(a,b);return DEC.v(q[0],q[1],q[2],0,1,0,uu,vv,1,1,1);});DEC.quad(v[0],v[1],v[2],v[3],UP);nDec++;}

/* ── 8. 보행 신호등, 가로수 ── */
const SIG=[];
for(const o of CW){if(!o.sig)continue;const nl=Math.hypot(o.tx,o.tz)||1,nx=-o.tz/nl,nz=o.tx/nl;for(const sd of [1,-1]){const d=o.h+0.55;const x=o.x+nx*d*sd+o.tx/nl*(o.w/2+0.4)*sd,z=o.z+nz*d*sd+o.tz/nl*(o.w/2+0.4)*sd;if(B(x,z))continue;SIG.push({x,z,fx:-nx*sd,fz:-nz*sd});}}
function box(Bd,x,y,z,sx,sy,sz,ry,col){const c=Math.cos(ry),s=Math.sin(ry);const P=(a,b,cc)=>[x+a*c+cc*s,y+b,z-a*s+cc*c];
  const F=[[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]];
  for(const f of F){const n=f[0];const nn=[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c];const vs=f.slice(1).map(q=>{const p=P(q[0]*sx/2,q[1]*sy/2,q[2]*sz/2);return Bd.v(p[0],p[1],p[2],nn[0],nn[1],nn[2],0,0,...col);});Bd.quad(vs[0],vs[1],vs[2],vs[3],nn);}}
const LR=new Bld(),LG=new Bld();
for(const sg of SIG){const y=gH(sg.x,sg.z)+LIFT+CURB,ry=Math.atan2(sg.fx,sg.fz);box(POLE,sg.x,y+1.5,sg.z,0.12,3.0,0.12,ry,[0.42,0.44,0.45]);box(POLE,sg.x+sg.fx*0.12,y+2.45,sg.z+sg.fz*0.12,0.34,0.8,0.18,ry,[0.16,0.17,0.18]);
  box(LR,sg.x+sg.fx*0.22,y+2.64,sg.z+sg.fz*0.22,0.24,0.28,0.02,ry,[1,1,1]);box(LG,sg.x+sg.fx*0.22,y+2.27,sg.z+sg.fz*0.22,0.24,0.28,0.02,ry,[1,1,1]);}
// 가로수 자리: 학교 안 주요 도로 인도, 연석에서 0.9m, 10m 간격
const TREES_=[];
for(const R of RUNS){if(!R.pts[0].major)continue;const c=R.c;const camp=R.pts[0]&&at(c,R.pts[0].s).a.camp;if(!camp&&MOBILE)continue;let last=-1e9;
  for(const q of R.pts){if(q.ws<2.3||q.s-last<10)continue;if(cwNear(c,q.s,4)||q.s-R.pts[0].s<5||R.pts[R.pts.length-1].s-q.s<5)continue;const d=q.h+0.95;const x=q.x+q.ux*d*q.mit,z=q.z+q.uz*d*q.mit;if(B(x,z)||G.buildingAt&&G.buildingAt(x,z,2.2))continue;
    TREES_.push({x,z,y:gH(x,z)+LIFT+CURB,ux:q.ux,uz:q.uz});last=q.s;}}
const MAXT=LOW?350:900;if(TREES_.length>MAXT){const k=TREES_.length/MAXT;const keep=[];for(let i=0;i<TREES_.length;i+=k)keep.push(TREES_[Math.floor(i)]);TREES_.length=0;TREES_.push(...keep);}
for(const t of TREES_){const tx=-t.uz,tz=t.ux;const pt=(a,b)=>[t.x+t.ux*a+tx*b,t.z+t.uz*a+tz*b];const cs=[[-0.6,-0.6],[0.6,-0.6],[0.6,0.6],[-0.6,0.6]].map(([a,b])=>{const p=pt(a,b);return CRB.v(p[0],t.y+0.006,p[1],0,1,0,0,0,0.3,0.27,0.24);});CRB.quad(cs[0],cs[1],cs[2],cs[3],UP);
  const ci=[[-0.45,-0.45],[0.45,-0.45],[0.45,0.45],[-0.45,0.45]].map(([a,b])=>{const p=pt(a,b);return CRB.v(p[0],t.y+0.01,p[1],0,1,0,0,0,0.2,0.17,0.13);});CRB.quad(ci[0],ci[1],ci[2],ci[3],UP);}

/* ── 땅 뚫림 막기: 도로 삼각형(4m 표본)이 땅 메시(약 12×16m 삼각형)의 볼록하게 접힌 선을 건너면 가운데가 땅 아래로 들어가
   잔디가 도로를 뚫고 올라온다. 삼각형마다 변 가운데, 무게중심에서 땅보다 얼마나 낮은지 재서 2m 칸 들어올림 장(FLD)에 쌓고,
   모든 도로 메시와 사람, 차 높이(lift, vehH)에 같은 값을 더한다(들어올리기만 하므로 새로 뚫리는 곳은 생기지 않는다) ── */
const FC=2,FW=Math.ceil(RW_/FC)+1,FH=Math.ceil(RH_/FC)+1,FLD=new Float32Array(FW*FH);
function fBil(A,x,z){let u=(x-X0)/FC-0.5,v=(z-Z0)/FC-0.5;u=Math.max(0,Math.min(FW-1.001,u));v=Math.max(0,Math.min(FH-1.001,v));const i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j,k=j*FW+i;
  return A[k]*(1-fu)*(1-fv)+A[k+1]*fu*(1-fv)+A[k+FW]*(1-fu)*fv+A[k+FW+1]*fu*fv;}
const fAt=(x,z)=>fBil(FLD,x,z);
const PEN_M=0.025,PW=[[0.5,0.5,0],[0,0.5,0.5],[0.5,0,0.5],[1/3,1/3,1/3]];
function penPass(bs){const add=new Float32Array(FW*FH);let n=0;
  for(const b of bs){const P=b.p,I=b.i;for(let t=0;t<I.length;t+=3){const a=I[t]*3,bb=I[t+1]*3,c=I[t+2]*3;let d=0;
    for(const w of PW){const x=P[a]*w[0]+P[bb]*w[1]+P[c]*w[2],z=P[a+2]*w[0]+P[bb+2]*w[1]+P[c+2]*w[2],y=P[a+1]*w[0]+P[bb+1]*w[1]+P[c+1]*w[2];const e=gV(x,z)+PEN_M-y;if(e>d)d=e;}
    if(d<=0.003)continue;n++;d=Math.min(d,0.6);
    // 꼭짓점이 든 칸과 둘레 한 칸까지(쌍선형 보간 값이 꼭짓점에서 d 아래로 떨어지지 않게)
    for(const q of [a,bb,c]){const i=Math.floor((P[q]-X0)/FC),j=Math.floor((P[q+2]-Z0)/FC);
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=FW||jj>=FH)continue;const k=jj*FW+ii;if(add[k]<d)add[k]=d;}}}}
  return {add,n};}
const addF=(A,bs)=>{for(const b of bs){const P=b.p;for(let k=0;k<P.length;k+=3)P[k+1]+=fBil(A,P[k],P[k+2]);}};
// 도로, 인도, 횡단보도(래스터 1|4|8)와 3m 안의 땅 꼭짓점은 15cm 내린다. 그런 칸이 아직 원래 땅이면 덮개 칸으로 바꾼다(같은 높이라 모양은 그대로)
if(PCELL){const t3=performance.now();const GNX=GP.widthSegments,GNZ=GP.heightSegments,N=PN,cwx=SMS.cwx,cwz=SMS.cwz,NZ=SMS.PNZ;DROP=new Uint8Array(PNX*NZ);let nd=0,nc=0;
  const DR=[[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[3,0],[-3,0],[0,3],[0,-3],[2.1,2.1],[-2.1,2.1],[2.1,-2.1],[-2.1,-2.1]];const onR=(x,z)=>{for(const d of DR)if(ras(x+d[0],z+d[1])&13)return true;return false;};
  for(let j=0;j<NZ;j++){const z=Z0+j*cwz;for(let i=0;i<PNX;i++){const x=X0+i*cwx;if(!onR(x,z))continue;if(!(ras(x,z)&13)&&(SMS.bDist(x,z)<3||SMS.pads.some(pd=>pd&&pd.poly&&SMS.pipP(x,z,pd.poly))))continue;DROP[j*PNX+i]=15;nd++;
    const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);
    for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++){if(cx<0||cz<0||cx>=GNX||cz>=GNZ||PCELL[cz*GNX+cx])continue;PCELL[cz*GNX+cx]=1;nc++;
      // 새 칸 꼭짓점 높이 = 원래 땅(이 칸 꼭짓점은 모두 Δ=0 이라 옆 덮개 칸과 같은 값)
      for(let jj=cz*N;jj<=cz*N+N;jj++)for(let ii=cx*N;ii<=cx*N+N;ii++)PH[jj*PNX+ii]=gH0(X0+ii*cwx,Z0+jj*cwz);}}}
  SMS.stats.drop={verts:nd,newCells:nc,ms:Math.round(performance.now()-t3)};}
const penT0=performance.now(),penN=[];
for(let it=0;it<2;it++){const r=penPass([ASP,SWK]);penN.push(r.n);if(!r.n)break;addF(r.add,[ASP,SWK]);for(let k=0;k<FLD.length;k++)FLD[k]+=r.add[k];}
addF(FLD,[CRB,MRK,DEC,POLE,LR,LG]);for(const t of TREES_)t.y+=fAt(t.x,t.z);
const penMs=Math.round(performance.now()-penT0);

/* ── 바닥 텍스처에 도로 자리 칠하기: 3D 도로가 땅과 맞닿는 가장자리, 틈에서 잔디색 대신 아스팔트, 보도 무늬가 보이게.
   1m 래스터에서 한 칸 깎아(네 이웃이 모두 길일 때만) 칠하므로 3D 도로 밖으로 회색이 삐져나오지 않는다. textures.js 바닥 셰이더가
   이 두 색(#d8d3c6 차도, #eee5cc 보도)을 알아보고 아스팔트, 보도블록 무늬로 바꾼다. ?roadpaint=0 끔 ── */
let painted=0;
try{const map=gm&&gm.material&&gm.material.map,cv=map&&map.image;if(cv&&cv.getContext&&qs.get("roadpaint")!=="0"){const ctx=cv.getContext("2d"),kx=cv.width/(X1-X0),kz=cv.height/(Z1-Z0);
  const W13=i=>RAS[i]&13;
  const cls=(i,j)=>{if(i<1||j<1||i>=RW_-1||j>=RH_-1)return 0;const k=j*RW_+i,r=RAS[k];if(!(r&13))return 0;if(!W13(k-1)||!W13(k+1)||!W13(k-RW_)||!W13(k+RW_))return 0;return (r&4)&&!(r&9)?2:1;};
  const COL=["","#d8d3c6","#eee5cc"];
  for(let j=1;j<RH_-1;j++){let i=1;while(i<RW_-1){const c=cls(i,j);if(!c){i++;continue;}let e=i+1;while(e<RW_-1&&cls(e,j)===c)e++;ctx.fillStyle=COL[c];ctx.fillRect(i*kx,j*kz,(e-i)*kx+0.6,kz+0.6);painted+=e-i;i=e;}}
  map.needsUpdate=true;}}catch(e){console.warn("[ROADS] paint",e);}

/* ── 장면에 붙이기 ── */
const root=new T.Group();root.name="roads";
const ldTex=(src,rep)=>{const t=new T.TextureLoader().load(src);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
const off=(m,f,u)=>{m.polygonOffset=true;m.polygonOffsetFactor=f;m.polygonOffsetUnits=u;return m;};
// 품질 '낮음'은 Lambert(젖으면 어둡게만), 그 밖엔 Standard(젖으면 거칠기↓, 하늘 반사 window.Render.envMap)
const PBR=!LOW;
const mkSurf=(col,tex)=>off(PBR?new T.MeshStandardMaterial({color:col,vertexColors:true,map:ldTex(tex),roughness:0.93,metalness:0,envMapIntensity:0.15}):new T.MeshLambertMaterial({color:col,vertexColors:true,map:ldTex(tex)}),-1,-2);
const mAsp=mkSurf(PBR?"#d9d9d9":"#c9c9c9","tex/asphalt.jpg");
const mSwk=mkSurf(PBR?"#f2ede6":"#e6e1da","tex/paver.jpg");
const mCrb=off(new T.MeshLambertMaterial({color:"#cfccc4",vertexColors:true}),-1,-2);
const mMrk=off(new T.MeshLambertMaterial({vertexColors:true}),-2,-6);
const atTex=new T.CanvasTexture(AT);atTex.colorSpace=T.SRGBColorSpace;atTex.anisotropy=8;
const mDec=off(new T.MeshLambertMaterial({map:atTex,transparent:true,alphaTest:0.35,depthWrite:false,vertexColors:true}),-2,-8);
const mPole=new T.MeshLambertMaterial({vertexColors:true});
const mR=new T.MeshBasicMaterial({color:"#ff3b2f"}),mG=new T.MeshBasicMaterial({color:"#2fe06a"});
const add=(b,m,name,shadow)=>{if(!b.i.length)return null;const me=new T.Mesh(b.geo(),m);me.name="roads-"+name;me.receiveShadow=true;me.castShadow=!!shadow;me.matrixAutoUpdate=false;root.add(me);return me;};
// 연석+노면 표시는 같은 재질(정점색)로 합친다: 연석 색을 정점색에 굽는다
{const cc=new T.Color("#cfccc4");const base=MRK.p.length/3;for(let i=0;i<CRB.c.length;i+=3){CRB.c[i]*=cc.r;CRB.c[i+1]*=cc.g;CRB.c[i+2]*=cc.b;}
  for(let k=0;k<CRB.p.length/3;k++)MRK.v(CRB.p[k*3],CRB.p[k*3+1],CRB.p[k*3+2],CRB.n[k*3],CRB.n[k*3+1],CRB.n[k*3+2],0,0,CRB.c[k*3],CRB.c[k*3+1],CRB.c[k*3+2]);for(const i of CRB.i)MRK.i.push(i+base);}
// 구역(청크) 나누기: 삼각형 무게중심으로 CHUNK m 칸에 나눠 담고, 칸마다 재질별 메시 하나(그리기 호출 = 보이는 칸 × 3)
const CHUNK=320,chunks=new Map();
function split(b,m,name){const P=b.p,I=b.i,per=new Map();
  for(let t=0;t<I.length;t+=3){const a=I[t],bb=I[t+1],c=I[t+2];const cx=(P[a*3]+P[bb*3]+P[c*3])/3,cz=(P[a*3+2]+P[bb*3+2]+P[c*3+2])/3;const k=Math.floor(cx/CHUNK)+","+Math.floor(cz/CHUNK);let l=per.get(k);if(!l){l=[];per.set(k,l);}l.push(a,bb,c);}
  for(const [k,tri] of per){const nb=new Bld(),map=new Map();for(const i of tri){let j=map.get(i);if(j===undefined){j=nb.v(P[i*3],P[i*3+1],P[i*3+2],b.n[i*3],b.n[i*3+1],b.n[i*3+2],b.u[i*2],b.u[i*2+1],b.c[i*3],b.c[i*3+1],b.c[i*3+2]);map.set(i,j);}nb.i.push(j);}
    let g=chunks.get(k);if(!g){g=new T.Group();g.name="roads-chunk-"+k;const [cx,cz]=k.split(",").map(Number);g.userData.c=[(cx+0.5)*CHUNK,(cz+0.5)*CHUNK];chunks.set(k,g);root.add(g);}
    const me=new T.Mesh(nb.geo(),m);me.name="roads-"+name;me.receiveShadow=true;me.matrixAutoUpdate=false;g.add(me);if(name==="plain")me.renderOrder=1;}}
split(ASP,mAsp,"asphalt");split(SWK,mSwk,"sidewalk");split(MRK,mMrk,"plain");const mkM=null;
add(DEC,mDec,"decal");add(POLE,mPole,"signal",!LOW);const lr=add(LR,mR,"lampR"),lg=add(LG,mG,"lampG");
// 먼 칸은 숨김(0.4초마다, 카메라 기준)
// 젖은 노면: Roads.setWet(0~1) 로 직접, setWet(null) 이면 비(__g.RAIN)를 보고 저절로 젖었다 마른다
const base={a:mAsp.color.clone(),s:mSwk.color.clone(),m:mMrk.color.clone()};let WET=0,manualWet=null;
function applyWet(k){WET=Math.max(0,Math.min(1,k));mAsp.color.copy(base.a).multiplyScalar(1-0.38*WET);mSwk.color.copy(base.s).multiplyScalar(1-0.3*WET);mMrk.color.copy(base.m).multiplyScalar(1-0.15*WET);
  if(PBR){mAsp.roughness=0.93-0.6*WET;mSwk.roughness=0.9-0.45*WET;const env=window.Render&&Render.envMap;for(const m of [mAsp,mSwk]){if(env&&m.envMap!==env){m.envMap=env;m.needsUpdate=true;}m.envMapIntensity=0.15+1.1*WET;}}}
API.setWet=k=>{manualWet=k==null?null:+k;if(manualWet!=null)applyWet(manualWet);};
API.wet=()=>WET;
const wetTick=()=>{if(manualWet!=null)return;const R0=G.RAIN;const rain=R0&&R0.visible&&R0.material?Math.min(1,R0.material.opacity/0.6):0;const tgt=rain>0.05?Math.min(1,0.4+rain):0;
  const nk=tgt>WET?Math.min(tgt,WET+0.04):Math.max(tgt,WET-0.004);if(Math.abs(nk-WET)>1e-4||(PBR&&window.Render&&Render.envMap&&mAsp.envMap!==Render.envMap))applyWet(nk);};
const FAR=LOW?520:800;const vis=()=>{wetTick();const cam=G.camera;if(!cam)return;const x=cam.position.x,z=cam.position.z;for(const g of chunks.values()){const c=g.userData.c;g.visible=Math.hypot(c[0]-x,c[1]-z)<FAR;}};vis();API._visTimer=setInterval(vis,400);
if(mkM)mkM.renderOrder=1;
// 보행 신호: 게임 속 40초 주기로 초록/빨강
if(lr&&lg){const dimR=new T.Color("#3a1512"),dimG=new T.Color("#123a1d"),onR=new T.Color("#ff3b2f"),onG=new T.Color("#2fe06a");lr.onBeforeRender=()=>{const t=(G.t||0)*60;const ph=(t%40)<18;const blink=(t%40)>14&&(t%40)<18&&(Math.floor(performance.now()/300)%2);mG.color.copy(ph&&!blink?onG:dimG);mR.color.copy(ph?dimR:onR);};}
// 가로수(간단한 느티나무꼴, 렌더 품질 스레드가 Roads.treeSpots()로 바꿔 그릴 수 있음)
if(TREES_.length&&qs.get("roadtrees")!=="0"){const tg=new T.CylinderGeometry(0.13,0.2,2.6,6);tg.translate(0,1.3,0);const cg=new T.IcosahedronGeometry(2.1,1);cg.scale(1,0.85,1);cg.translate(0,4.0,0);
  const tr=new T.InstancedMesh(tg,new T.MeshLambertMaterial({color:"#5d4634"}),TREES_.length),cn=new T.InstancedMesh(cg,new T.MeshLambertMaterial({color:"#ffffff",flatShading:true}),TREES_.length);
  const o3=new T.Object3D(),col=new T.Color();let sd=77;const rr=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  TREES_.forEach((t,i)=>{const sc=0.85+rr()*0.35;o3.position.set(t.x,t.y-0.05,t.z);o3.rotation.set(0,rr()*6.28,0);o3.scale.set(sc,sc*(0.9+rr()*0.25),sc);o3.updateMatrix();tr.setMatrixAt(i,o3.matrix);cn.setMatrixAt(i,o3.matrix);col.setHSL(0.24+rr()*0.06,0.38+rr()*0.15,0.3+rr()*0.08);cn.setColorAt(i,col);});
  for(const m of [tr,cn]){m.castShadow=!LOW;m.receiveShadow=true;m.name="roads-tree";root.add(m);}API.streetTrees=cn;
  // 계절(매시간 13회차): 가로수 351그루가 겨울 눈밭에서도, 가을에도 늘 초록이었다. details.js 숲 나무처럼 계절 색을 입힌다.
  // 가을은 느티나무 적갈색과 은행 노랑을 섞고, 겨울은 잎 진 회갈색에 눈 얹힌 흰빛, 봄은 새잎 연두. 2초마다 계절만 보고 바뀔 때만 색을 다시 쓴다
  {const orig=cn.instanceColor.array.slice(),c=new T.Color(),c2=new T.Color();let cur="";
    const AUT=["#b8662e","#9a4a26","#d4a234","#a9703a","#c98d34"];
    const sea=()=>{const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "summer";};
    // 겨울(14회차): 색만 회갈색이던 둥근 잎 덩어리 대신 잎 진 모양. 줄기에서 갈라진 큰 가지 다섯 개와 잔가지 열다섯 개(삼각 기둥)로 갈아 끼운다.
    // 인스턴스 행렬은 건드리지 않으니(차도 위 숨김 행렬 0 그대로) 그리기 호출, 인스턴스 수 그대로. 그림자도 저절로 앙상해진다
    const sumG=cn.geometry;let winG=null;
    const mkWin=()=>{const parts=[];const add=(g)=>{const n=g.index?g.toNonIndexed():g;parts.push(n);};
      const limb=(ox,oy,oz,t,a,L,r0,r1)=>{const b=new T.CylinderGeometry(r1,r0,L,3,1,true);b.translate(0,L/2,0);b.rotateZ(t);b.rotateY(a);b.translate(ox,oy,oz);add(b);
        return [ox-L*Math.sin(t)*Math.cos(a),oy+L*Math.cos(t),oz+L*Math.sin(t)*Math.sin(a)];};
      for(let k=0;k<5;k++){const a=k*1.2566+0.3,t=0.5+(k%2)*0.18;const tip=limb(0,2.45,0,t,a,1.9,0.1,0.05);
        const mid=[tip[0]*0.55,2.45+(tip[1]-2.45)*0.55,tip[2]*0.55];limb(mid[0],mid[1],mid[2],t+0.45,a+0.6,1.1,0.035,0.012);
        limb(tip[0],tip[1],tip[2],t-0.25,a-0.35,1.25,0.045,0.012);limb(tip[0],tip[1],tip[2],t+0.35,a+0.4,1.05,0.04,0.012);}
      let n=0;for(const g of parts)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
      for(const g of parts){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;g.dispose();}
      const m=new T.BufferGeometry();m.setAttribute("position",new T.BufferAttribute(pos,3));m.setAttribute("normal",new T.BufferAttribute(nor,3));m.computeBoundingSphere();return m;};
    const shape=(s)=>{const w=s==="winter";if(w&&!winG)winG=mkWin();const g=w?winG:sumG;if(cn.geometry!==g){cn.geometry=g;cn.computeBoundingSphere&&cn.computeBoundingSphere();}};
    API.streetTreeShape=shape;
    const tint=()=>{const s=sea();if(s===cur)return;cur=s;try{shape(s);}catch(e){}const a=cn.instanceColor.array;let h=911;const r=()=>{h=(h*16807)%2147483647;return h/2147483647;};
      for(let i=0;i<cn.count;i++){c.setRGB(orig[i*3],orig[i*3+1],orig[i*3+2]);const q=r();
        if(s==="autumn")c.lerp(c2.set(AUT[i%5]),q<0.85?0.75:0.3);else if(s==="winter")c.lerp(c2.set(q<0.3?"#b4b2ad":"#6b5d50"),0.88);else if(s==="spring")c.lerp(c2.set("#94c25e"),0.22);
        a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}cn.instanceColor.needsUpdate=true;API.streetTreeSeason=s;};
    API.streetTreeTint=tint;setInterval(()=>{try{tint();}catch(e){}},2000);setTimeout(()=>{try{tint();}catch(e){}},600);}}
G.scene.add(root);API.root=root;
/* ── 식생 마스크: 차도, 인도, 횡단보도, 주차장(래스터 1|4|8, 주차장은 1로 찍힘)과 그 둘레 pad m. 풀, 덤불, 꽃, 나무를 뿌리는 모든 코드가 이것 하나를 쓴다 ── */
API.blocked=(x,z,pad)=>{if(ras(x,z)&13)return true;pad=pad||0;if(pad<=0)return false;const r=Math.ceil(pad),r2=(pad+0.5)*(pad+0.5);
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if((i||j)&&i*i+j*j<=r2&&(ras(x+i,z+j)&13))return true;}return false;};
// InstancedMesh 에서 마스크에 걸린 인스턴스를 0 크기로(그리기 호출은 그대로). 이미 0 크기인 것은 건너뜀
API.vegCleared=0;
API.clearInstances=(im,pad)=>{if(!im||!im.isInstancedMesh)return 0;const m4=new T.Matrix4(),Z=new T.Matrix4().makeScale(0,0,0);let n=0;
  for(let i=0;i<im.count;i++){im.getMatrixAt(i,m4);const e=m4.elements;if(e[0]===0&&e[5]===0&&e[10]===0)continue;if(API.blocked(e[12],e[14],pad)){im.setMatrixAt(i,Z);n++;}}
  if(n)im.instanceMatrix.needsUpdate=true;API.vegCleared+=n;return n;};
// 차도, 인도 위(와 1m 안)에 선 숲 나무 숨기기(큰 InstancedMesh 중 그림자를 드리우는 것: 본체 숲 줄기, 침엽, 활엽)
let hidden=0;{const m4=new T.Matrix4(),pv=new T.Vector3(),Z=new T.Matrix4().makeScale(0,0,0);
  G.scene.traverse(o=>{if(!o.isInstancedMesh||o.parent===root||o.count<300||!o.castShadow)return;const tree=/Cylinder|Cone|Sphere/.test(o.geometry.type)||!!o.instanceColor;const pad=tree?1.0:0;
    let ch=false;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);pv.setFromMatrixPosition(m4);if(pv.x===0&&pv.z===0)continue;if(API.blocked(pv.x,pv.z,pad)){o.setMatrixAt(i,Z);ch=true;if(o.name!=="roads-tree")hidden++;}
      else if(PCELL&&o.name!=="roads-tree"){const dd=gH(pv.x,pv.z)-gH0(pv.x,pv.z);if(Math.abs(dd)>0.02){m4.elements[13]+=dd;o.setMatrixAt(i,m4);ch=true;}}}if(ch)o.instanceMatrix.needsUpdate=true;});}

/* ── 2b 덮개: 바뀐 땅 칸을 원래 땅 메시에서 빼고(삼각형을 점으로) 같은 재질의 잘게 나눈 덮개로 바꾼다. 클릭 광선은 덮개도 땅으로 본다 ── */
if(PCELL&&gm){const t2=performance.now();const GNX=GP.widthSegments,GNZ=GP.heightSegments,N=PN,cwx=SMS.cwx,cwz=SMS.cwz;
  const VM=new Int32Array(PNX*SMS.PNZ).fill(-1),pos=[],uvs=[],idx=[],bnd=[];const GNm=gm.geometry.attributes.normal.array;
  const cellOn=(cx,cz)=>cx>=0&&cz>=0&&cx<GNX&&cz<GNZ&&PCELL[cz*GNX+cx];
  const nAt=(x,z,o)=>{let u=(x-X0)/(X1-X0)*GNX,v=(z-Z0)/(Z1-Z0)*GNZ;u=Math.max(0,Math.min(GNX-1e-4,u));v=Math.max(0,Math.min(GNZ-1e-4,v));const ix=Math.floor(u),iz=Math.floor(v),fu=u-ix,fv=v-iz,c1=GNX+1;const Y=i=>GNm[i*3+o];
    const a=Y(ix+c1*iz),b=Y(ix+c1*(iz+1)),c=Y(ix+1+c1*(iz+1)),d=Y(ix+1+c1*iz);return fu+fv<=1?a+(d-a)*fu+(b-a)*fv:c+(b-c)*(1-fu)+(d-c)*(1-fv);};
  const vtx=(i,j)=>{const g=j*PNX+i;let k=VM[g];if(k>=0)return k;k=pos.length/3;VM[g]=k;const x=X0+i*cwx,z=Z0+j*cwz;pos.push(x,PH[g]-(DROP?DROP[g]*0.01:0),z);uvs.push((x-X0)/(X1-X0),1-(z-Z0)/(Z1-Z0));
    // 칸 변 위 꼭짓점이고 옆 칸이 원래 땅이면 가장자리(법선을 원래 땅에 맞춤)
    const ca=i%N===0?i/N-1:Math.floor(i/N),cb=Math.floor(i/N),za=j%N===0?j/N-1:Math.floor(j/N),zb=Math.floor(j/N);let edge=false;for(let cz=za;cz<=zb;cz++)for(let cx=ca;cx<=cb;cx++)if(!cellOn(cx,cz))edge=true;if(edge)bnd.push(k);return k;};
  const gi=gm.geometry.index.array;
  for(let cz=0;cz<GNZ;cz++)for(let cx=0;cx<GNX;cx++){if(!PCELL[cz*GNX+cx])continue;const o=(cz*GNX+cx)*6;for(let q=0;q<6;q++)gi[o+q]=0;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const I=cx*N+i,J=cz*N+j;const a=vtx(I,J),b=vtx(I,J+1),c=vtx(I+1,J+1),d=vtx(I+1,J);idx.push(a,b,d,b,c,d);}}
  gm.geometry.index.needsUpdate=true;
  const pg=new T.BufferGeometry();pg.setAttribute("position",new T.Float32BufferAttribute(pos,3));pg.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  pg.setIndex(pos.length/3>65535?new T.Uint32BufferAttribute(idx,1):new T.Uint16BufferAttribute(idx,1));pg.computeVertexNormals();
  {const na=pg.attributes.normal.array;for(const k of bnd){const x=pos[k*3],z=pos[k*3+2];let nx=nAt(x,z,0),ny=nAt(x,z,1),nz=nAt(x,z,2);const l=Math.hypot(nx,ny,nz)||1;na[k*3]=nx/l;na[k*3+1]=ny/l;na[k*3+2]=nz/l;}}
  pg.computeBoundingSphere();const pm=new T.Mesh(pg,gm.material);pm.name="roads-terrain";pm.receiveShadow=gm.receiveShadow;pm.castShadow=gm.castShadow;pm.matrixAutoUpdate=false;pm.updateMatrixWorld(true);G.scene.add(pm);API.terrain=pm;
  const MR=T.Mesh.prototype.raycast;gm.raycast=function(rc,hits){MR.call(this,rc,hits);const n0=hits.length;MR.call(pm,rc,hits);for(let i=n0;i<hits.length;i++)hits[i].object=gm;};
  SMS.stats.meshVerts=pos.length/3;SMS.stats.meshMs=Math.round(performance.now()-t2);}

/* ── 9. 보행 그래프: 인도 노드 추가, 주요 차도 간선은 보행 비용 ↑ ── */
let gStat={};
if(MODE!=="nograph"&&G.ADJ&&G.NODES){const N=G.NODES,ADJ=G.ADJ,hAt=G.hAt;const KI=new Map();N.forEach((n,i)=>{const k=key(n[0],n[1]);if(!KI.has(k))KI.set(k,i);});
  const majorKey=new Set();for(const c of CH)for(const q of c.S)if(q.v&&q.a.major&&q.a.sw)majorKey.add(key(q.x,q.z));
  // 차도 위에 놓인 OSM 보도 노드는 인도 가운데로 옮긴다
  let moved=0;{const swNodes=new Set();for(let i=0;i<D.r.length;i++){const g=tags.get(i);if(!g||!/s/.test(g.f))continue;for(const p of D.r[i].p){const ni=KI.get(key(p[0],p[1]));if(ni!==undefined&&!majorKey.has(key(p[0],p[1])))swNodes.add(ni);}}
    for(const ni of swNodes){const n=N[ni];if(!(ras(n[0],n[1])&2))continue;const ns=nearestSample(n[0],n[1],12,(c,k)=>c.S[k].a.major);if(!ns)continue;const p=at(ns.c,ns.s),nl=Math.hypot(p.nx,p.nz)||1;const d=p.a.h+p.a.ws*0.5;n[0]=p.x+p.nx/nl*d*ns.side;n[1]=p.z+p.nz/nl*d*ns.side;n[2]=hAt(n[0],n[1]);moved++;}}
  // 주요 차도 간선: 보행 비용 4배
  let pen=0;for(let u=0;u<ADJ.length;u++){const ku=key(N[u][0],N[u][1]);if(!majorKey.has(ku))continue;for(const e of ADJ[u]){if(!e[2])continue;const kv=key(N[e[0]][0],N[e[0]][1]);if(majorKey.has(kv)){e[3]=e[1]*4;pen++;}}}
  const addNode=(x,z)=>{N.push([x,z,hAt(x,z)]);ADJ.push([]);return N.length-1;};
  const link=(a,b,mul)=>{const A=N[a],Bn=N[b];const d=Math.max(0.3,Math.hypot(A[0]-Bn[0],A[1]-Bn[1]));const dh=Bn[2]-A[2];mul=mul||1;ADJ[a].push([b,d*(1+Math.max(0,dh)/d*5)*mul,false]);ADJ[b].push([a,d*(1+Math.max(0,-dh)/d*5)*mul,false]);};
  // 인도 노드 사슬
  const runNodes=[];let nn=0;
  for(const R of RUNS){const ids=[];let last=-1e9;R.pts.forEach((q,k)=>{if(k!==R.pts.length-1&&q.s-last<7)return;const d=q.h+q.ws*0.5;const id=addNode(q.x+q.ux*d*q.mit,q.z+q.uz*d*q.mit);ids.push({id,s:q.s});last=q.s;nn++;});
    for(let k=1;k<ids.length;k++)link(ids[k-1].id,ids[k].id);R.ids=ids;runNodes.push(R);
    // 연석에서 내려가 차도 꼭짓점으로(무단횡단 억제를 위해 비용 4배)
    const S=R.c.S;for(const it of ids){const p=at(R.c,it.s);let best=-1,bd=1e9;for(let k=Math.max(0,p.k-3);k<=Math.min(S.length-1,p.k+4);k++){if(!S[k].v)continue;const gi=KI.get(key(S[k].x,S[k].z));if(gi===undefined)continue;const dd=Math.hypot(S[k].x-p.x,S[k].z-p.z);if(dd<bd){bd=dd;best=gi;}}if(best>=0&&bd<10)link(it.id,best,4);}}
  const runEnd=(c,ci,atStart)=>{let best=null;for(const R of runNodes){if(R.c!==c||(R.side>0?0:1)!==ci)continue;const it=atStart?R.ids[0]:R.ids[R.ids.length-1];if(!best||(atStart?it.s<best.s:it.s>best.s))best=it;}return best;};
  const nearRun=(x,z,maxD,side,c)=>{let best=null,bd=maxD;for(const R of runNodes){if(c&&(R.c!==c||R.side!==side))continue;for(const it of R.ids){const n=N[it.id];const d=Math.hypot(n[0]-x,n[1]-z);if(d<bd){bd=d;best=it.id;}}}return best;};
  // 교차로 모서리: 두 갈래의 인도 끝을 잇는다
  let nc=0;for(const cn of corners){const ends=[];for(const [arm,s] of [[cn.a,cn.sa],[cn.b,cn.sb]]){const side=arm.e===0?s:-s;const ci=side>0?0:1;const it=runEnd(arm.c,ci,arm.e===0);if(it)ends.push(it.id);}
    if(ends.length===2){if(cn.mid){const m=addNode(cn.mid[0],cn.mid[1]);link(ends[0],m);link(m,ends[1]);}else link(ends[0],ends[1]);nc++;}
    else if(ends.length===1){const kj=KI.get(cn.J.k);if(kj!==undefined)link(ends[0],kj,1.5);}}
  // 횡단보도: 양쪽 인도 노드를 잇는다(OSM 횡단보도 노드가 있으면 거기에도)
  let nx=0;for(const o of CW){const nl=Math.hypot(o.tx,o.tz)||1,ux=-o.tz/nl,uz=o.tx/nl;const ends=[];
    for(const sd of [1,-1]){const d=o.h+1.3;const x=o.x+ux*d*sd,z=o.z+uz*d*sd;const r=nearRun(x,z,9,sd,o.c);const id=addNode(x,z);if(r!==null)link(id,r);
      // 같은 쪽 다음 인도 노드에도
      const r2=nearRun(x+o.tx/nl*6,z+o.tz/nl*6,9,sd,o.c);if(r2!==null&&r2!==r)link(id,r2);ends.push(id);}
    link(ends[0],ends[1]);const ko=KI.get(key(o.x,o.z));if(o.src==="osm"&&ko!==undefined){link(ends[0],ko);link(ends[1],ko);}
    // 횡단보도 가운데를 지나는 OSM 길 노드(보도선이 차도에 닿는 곳)도
    nx++;}
  // 차도에 닿는 보행로(footway, path): 그 보행로 쪽 인도에 잇는다
  let nf=0;for(const c of CH){for(const q of c.S){if(!q.v||!q.a.sw)continue;const ri=KI.get(key(q.x,q.z));if(ri===undefined)continue;for(const e of ADJ[ri]){if(e[2])continue;const F=N[e[0]];if(e[0]>=N.length-0)continue;
      const side=Math.sign((F[0]-q.x)*q.nx+(F[1]-q.z)*q.nz)||1;const r=nearRun(q.x,q.z,q.a.h+6,side,c);if(r!==null&&r!==e[0]){link(e[0],r);nf++;}}}}
  gStat={nodes:nn,corners:nc,crossLinks:nx,footLinks:nf,penalized:pen,movedSidewalkNodes:moved};}

/* ── API ── */
API.isRoad=(x,z,majorOnly)=>!!(ras(x,z)&(majorOnly?2:1))&&!(ras(x,z)&4);
API.isSidewalk=(x,z)=>!!(ras(x,z)&4);
API.isCrosswalk=(x,z)=>!!(ras(x,z)&8);
API.crossings=()=>CW.map(o=>({x:o.x,z:o.z,dir:[o.tx,o.tz],width:o.w,length:o.h*2,src:o.src,signal:!!o.sig}));
API.roadAt=(x,z)=>{const n=nearestSample(x,z,20);if(!n||n.d>n.a.h+0.5)return null;const p=at(n.c,n.s),nl=Math.hypot(p.nx,p.nz)||1;return {half:n.a.h,lanes:n.a.lanes,oneway:n.a.one?n.a.ow:0,major:n.a.major,type:n.a.t,side:n.side,dist:n.d,nx:p.nx/nl,nz:p.nz/nl,tx:p.tx,tz:p.tz};};
// 진행 방향(a→b) 기준 오른쪽 차로 가운데까지의 거리(m). lane=0 바깥(연석 쪽) 차로, 1 그 안쪽…
API.laneOffset=(edge,lane)=>{let ax,az,bx,bz;if(Array.isArray(edge)){const A=G.NODES[edge[0]],Bn=G.NODES[edge[1]];if(!A||!Bn)return 0;ax=A[0];az=A[1];bx=Bn[0];bz=Bn[1];}else({ax,az,bx,bz}=edge);
  const n=nearestSample((ax+bx)/2,(az+bz)/2,15);if(!n)return 0;const a=n.a;const edgeW=a.h-0.3;lane=lane||0;
  if(a.one){const lw=2*edgeW/a.lanes;return edgeW-lw*(Math.min(lane,a.lanes-1)+0.5);}const nd=Math.max(1,Math.floor(a.lanes/2)),lw=(edgeW-0.2)/nd;return edgeW-lw*(Math.min(lane,nd-1)+0.5);};
API.offsetPath=(pts,lane)=>{if(!pts||pts.length<2)return pts;const out=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const o=API.laneOffset({ax:a[0],az:a[1],bx:b[0],bz:b[1]},lane);out.push([pts[i][0]-dz*o,pts[i][1]+dx*o].concat(pts[i].slice(2)));}return out;};
API.lift=(x,z)=>{const r=ras(x,z);if(!(r&(1|4)))return PCELL&&gHf(x,z)!==null?gV(x,z)-G.hAt(x,z):0;return gH(x,z)-G.hAt(x,z)+LIFT+fAt(x,z)+((r&4)&&!(r&8)?CURB:0);};
// 차가 밟는 높이: 도로 메시와 같은 식(땅 메시 삼각형 + LIFT + 들어올림 장). 연석은 넣지 않고(차도 위), 도로 밖도 끊김 없이 이어진다
API.vehH=(x,z)=>gH(x,z)+LIFT+fAt(x,z);
// 사람, 킥보드가 밟는 높이: 도로, 인도면 그 윗면(인도는 연석 높이), 아니면 땅 메시
API.surfaceH=(x,z)=>{const r=ras(x,z);if(!(r&(1|4)))return gV(x,z);return gH(x,z)+LIFT+fAt(x,z)+((r&4)&&!(r&8)?CURB:0);};
API.raise=fAt;
API.treeSpots=()=>TREES_.map(t=>[t.x,t.z]);
// 길거리 소품(streetscape.js)용 읽기 전용 자료: 사슬(표본 x,z,s,tx,tz,nx,nz,a), 인도 줄(RUNS), 교차로, 과속방지턱 자리
API.chains=()=>CH;API.runs=()=>RUNS;API.junctions=()=>[...JUN.values()];API.bumps=()=>BUMPS;
API.groundHeight=gV;API._dbg={RAS,RW_,RH_,X0,Z0,root};
API.stats={chains:CH.length,junctions:JUN.size,corners:corners.filter(c=>!c.straight).length,crossings:CW.length,osmCrossings:CW.filter(o=>o.src==="osm").length,signals:SIG.length,sidewalkRuns:RUNS.length,
  sidewalkKm:+(RUNS.reduce((s,R)=>s+R.pts[R.pts.length-1].s-R.pts[0].s,0)/1000).toFixed(1),decals:nDec,bumps:nBump,patches:nPatch,parkingLots:nPark,busStops:nBus,trees:TREES_.length,hiddenForestTrees:hidden,
  smooth:SMS.stats||null,verts:{asphalt:ASP.p.length/3,sidewalk:SWK.p.length/3,plain:MRK.p.length/3},chunks:chunks.size,graph:gStat,pen:{passes:penN,ms:penMs},paintedCells:painted,ms:Math.round(performance.now()-t0)};
API.ready=true;
while(RQ.length){const fn=RQ.shift();try{fn(API);}catch(e){console.warn("[ROADS] whenReady",e);}}
}
(function wait(n){const G=window.__g;if(G&&G.scene&&G.D&&G.NODES&&G.hAt){try{start(G);}catch(e){console.warn("[ROADS]",e);API.ready=true;API.error=String(e);}}else if(n<600)setTimeout(()=>wait(n+1),100);})(0);
})();
