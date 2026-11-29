/* 남쪽, 동쪽 구역 건물 묶음 (zone-south.js), 2026-11-29 구역별 건물 에셋 작업
   일반 상자로만 있던 건물들을 나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진(참고만, 픽셀은 쓰지 않음)에 맞춰 절차 모델로 다시 짓는다.
   맡은 동: 수의대 80, 80-1(신축 동물병원), 81, 85 / 행정대학원 57, 57-1 / 환경대학원 82와 옥상 하늘마당 / 호암교수회관 125, 125-1, 125-2, 126, 127 /
     관악사 900, 901, 918~926(919 A, C, D 포함) / 연구공원 940~946, 950 / 130~139동(138 은 b138.js 몫이라 뺌) / 152, 152-1 / 97, 98, 101, 102, 104, 104-1, 105, 150, 153,
     61, 학생군사교육단(이름만 있는 외곽선), 83 /
     (66, 69, 139, 139-1 은 zone-natsci.js, 113 은 zone-humsoc.js, 138 은 b138.js 몫이라 뺌) 백학, 느티나무 어린이집(941, 941-1) / 후문 수위실(144, 기와 지붕 초소, landmarks2.js 의 상자 초소 대신) /
     남쪽 나머지: 국제대학원 140, 치의학대학원 86, 제1파워플랜트(굴뚝), 신림변전소, 총장 공관 121, 교수아파트 122 A~I(둥근 금속 지붕), 교직원아파트.
   방식
   - 재질은 모듈 전체에서 셋: 외벽 아틀라스(MeshStandard, 8 x 4 칸, 한 칸 = 한 베이 x 한 층), 흰 마감과 옥상 아틀라스(Lambert 4 x 4),
     기숙사용 외벽(같은 텍스처, 밤 불빛 곡선만 기숙사). 건물마다 b.mesh 를 재사용(geometry, material 만 교체)해서 그리기 호출은 건물당 2,
     원래 상자(벽 + 지붕 2)와 같다. 수위실만 따로 메시 1개(2 그룹).
   - 밤 창: 발광 맵은 uv1(채널 1)로 칸 번호(정수부) + 아틀라스 위치(소수부)를 받아 NightLights.patch(cells [1,1])가 창마다 따로 켜고 끈다.
   - 형태 부품: 층 띠, 필로티(들인 유리 1층, 기둥, 천장), 유리 계단실, 원통, 출입 캐노피, 처마, 낮은 모임지붕, 층별 셋백, 저층 포디움,
     태양광 지붕(80-1), 유리 경사 지붕(940), 노란 상자와 둥근 창(941-1), 노란 캐노피(941), 옥상 정원(82 하늘마당), 붉은 기둥 띠(132), 옥탑과 실외기.
   - 시야 거리(데스크톱 700m, 휴대폰 450m) 안에서 숨기는 부품 없음(LOD 없음, 건물당 삼각형 수백~2천).
   - 충돌, 길찾기 외곽선 b.p, 건물 카드, 내부 진입(b.door), 이름표 유지. b.fl 은 사진으로 센 층수(추정 포함), b.top, b.H 는 모델 꼭대기.
   - ?zs=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다). ?zs=80,85 처럼 동 목록을 주면 그 동만.
   API: window.ZoneSouth = { ready, off, owns(b), stats, built } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const ZS=QS.get("zs");
const API=window.ZoneSouth={ready:false,off:ZS==="0",stats:{},built:[],owns:()=>false};
if(API.off)return;
const ONLY=ZS&&ZS!=="1"?new Set(ZS.split(",")):null;
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hashS=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

/* ───────── 외벽 칸 ───────── */
const TL={BEI:0,BEIb:1,RED:2,REDb:3,DRK:4,DRKb:5,BRN:6,BRNb:7,STN:8,STNb:9,MTL:10,MTLb:11,BGP:12,BGPb:13,GBL:14,GTE:15,
  GCL:16,DGR:17,DGRb:18,WTE:19,ORG:20,APS:21,APW:22,STO:23,YEL:24,SOL:25,PYR:26,TAN:27,STL:28,CRM:29,HNK:30,GIW:31};
// 마감 칸: 0 흰 1 밝은 회색 2 짙은 회색 3 옥상 회색 4 옥상 초록 5 잔디 6 베이지 7 붉은 벽돌 8 노랑 9 데크 10 흙 11 분홍 12 짙은 갈색 13 청록 14 크림 15 검정
const TR={W:0,LG:1,DG:2,RF:3,RG:4,GR:5,BE:6,RB:7,YE:8,DK:9,SO:10,PK:11,BR:12,TE:13,CR:14,BK:15};

/* ───────── 건물 명세(사진 번호는 /tmp/namu, 나무위키 목록 순서) ─────────
   fl 층수, fh 층고, wall/blank 창 칸과 막힌 칸, alt 다른 면(odd 홀수 변, short 짧은 변), base 1층 칸('pil' 필로티), strip 세로 유리 띠,
   stair 유리 계단실 칸, cyl 원통, bands 층 띠 마감 칸, cap 파라펫 마감, roof 'flat' | 'hip', roofT 옥상 칸, tiers 층별 외곽 줄이기,
   canopy 출입 캐노피, ends 변 양 끝 칸 막힘, dorm 기숙사 불빛 */
const S_=(o)=>Object.assign({fh:3.8,cap:TR.W,roofT:TR.RF,roof:"flat",kit:true},o);
const SPEC={
  // 수의대(사진 079~083)
  "80":S_({fl:3,wall:TL.RED,blank:TL.REDb,alt:{when:"odd",tile:TL.STN,blank:TL.STNb},base:TL.STO,stair:TL.GCL,canopy:1,ends:1,src:"079"}),
  "80-1":S_({fl:4,fh:4.2,wall:TL.GCL,blank:TL.GCL,base:TL.STO,solar:1,cap:TR.LG,kit:false,src:"080"}),
  "81":S_({fl:6,wall:TL.GCL,blank:TL.MTLb,alt:{when:"short",tile:TL.MTLb,blank:TL.MTLb},base:"pil",floorTile:{1:TL.GTE,2:TL.MTL},bands:TR.W,src:"081"}),
  "85":S_({fl:6,wall:TL.STN,blank:TL.STNb,strip:{tile:TL.GTE,at:[0.72]},base:TL.STO,stair:TL.GTE,ends:1,src:"082"}),
  // 행정대학원, 환경대학원(092~095)
  "57":S_({fl:5,wall:TL.WTE,blank:TL.STNb,base:TL.STO,cyl:{corner:0,r:2.8,tile:TL.STNb},bands:TR.TE,ends:1,src:"092"}),
  "57-1":S_({fl:7,fh:3.5,wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.ORG,blank:TL.ORG},base:TL.STO,stair:TL.GCL,src:"093"}),
  "82":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,alt:{when:"short",tile:TL.GTE,blank:TL.GTE},base:TL.STO,garden:1,kit:false,src:"094, 095"}),
  // 환경안전원, 정보화본부, 입학본부, 우정원(110~114)
  "97":S_({fl:4,wall:TL.BEI,blank:TL.BEIb,strip:{tile:TL.GBL,at:[0.22]},ends:1,src:"110"}),
  "98":S_({fl:3,wall:TL.BEI,blank:TL.BEIb,alt:{when:"odd",tile:TL.DGR,blank:TL.DGRb},src:"111"}),
  "102":S_({fl:3,wall:TL.STN,blank:TL.STNb,canopy:1,ends:1,src:"112"}),
  "150":S_({fl:5,wall:TL.RED,blank:TL.REDb,base:TL.STO,ends:1,src:"113"}),
  "153":S_({fl:7,fh:3.6,wall:TL.WTE,blank:TL.STNb,base:TL.STO,src:"114"}),
  // 기초교육원, 학군단, 멀티미디어강의동, 언어교육원 단지, CJ 국제센터(116~123)
  "61":S_({fl:4,wall:TL.GTE,blank:TL.MTLb,alt:{when:"odd",tile:TL.MTL,blank:TL.MTLb},base:TL.STO,eave:{d:2.6,h:0.5,r:TR.LG},canopy:1,src:"116"}),
  "66b":S_({fl:2,wall:TL.RED,blank:TL.REDb,ends:1,src:"117"}),
  "83":S_({fl:4,wall:TL.MTLb,blank:TL.MTLb,alt:{when:"odd",tile:TL.GCL,blank:TL.GCL},base:"pil",cap:TR.LG,src:"118"}),
  "137":S_({fl:5,wall:TL.BRN,blank:TL.BRNb,ends:1,src:"119"}),
  "137-1":S_({fl:6,fh:3.6,wall:TL.MTL,blank:TL.DGRb,alt:{when:"short",tile:TL.DGRb,blank:TL.DGRb},base:TL.STO,src:"120"}),
  "137-2":S_({fl:5,wall:TL.BRN,blank:TL.BRNb,alt:{when:"odd",tile:TL.STN,blank:TL.STNb},base:TL.STO,src:"121"}),
  "152":S_({fl:4,wall:TL.DGR,blank:TL.DGRb,alt:{when:"odd",tile:TL.GCL,blank:TL.GCL},base:TL.STO,eave:{d:2.4,h:0.55,r:TR.DG},src:"122"}),
  "152-1":S_({fl:6,fh:3.6,wall:TL.BEI,blank:TL.BEIb,alt:{when:"odd",tile:TL.DGR,blank:TL.DGRb},base:TL.STO,src:"123"}),
  // 어린이집(124, 125)
  "941":S_({fl:2,wall:TL.BEI,blank:TL.BEIb,cyl:{corner:1,r:4.2,tile:TL.BRNb,up:1.2},yCanopy:1,cap:TR.LG,src:"124"}),
  "941-1":S_({fl:3,wall:TL.YEL,blank:TL.YEL,base:"pil",pilT:TR.YE,cap:TR.YE,src:"125"}),
  // 69, 101, 104, 105(136~141)
  "101":S_({fl:5,wall:TL.BRN,blank:TL.BRNb,base:TL.STO,stair:TL.GCL,src:"137"}),
  "104":S_({fl:3,wall:TL.RED,blank:TL.REDb,canopy:1,ends:1,src:"138"}),
  "104-1":S_({fl:5,wall:TL.CRM,blank:TL.CRM,alt:{when:"short",tile:TL.GCL,blank:TL.GCL},base:TL.STO,src:"139"}),
  "105":S_({fl:5,wall:TL.STN,blank:TL.STNb,cyl:{corner:2,r:3.2,tile:TL.STL,up:2},src:"140, 141"}),
  // 130~139(142~149)
  "130":S_({fl:3,wall:TL.BGP,blank:TL.BGPb,src:"142"}),
  "131":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,base:TL.STO,src:"143"}),
  "132":S_({fl:6,wall:TL.BGP,blank:TL.BGPb,pilaster:TR.RB,src:"144"}),
  "133":S_({fl:5,wall:TL.MTL,blank:TL.MTLb,bands:TR.W,tiers:[[0,2,0],[2,4,1.6],[4,5,3.2]],src:"145"}),
  "135":S_({fl:5,wall:TL.RED,blank:TL.REDb,canopy:1,ends:1,src:"146"}),
  // 연구공원(156~161, 197)
  "940":S_({fl:6,wall:TL.GBL,blank:TL.GBL,tiers:[[0,1,0,TL.STO],[1,6,13]],podRoof:"glass",src:"156"}),
  "942":S_({fl:6,wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},base:TL.STO,cap:TR.LG,src:"157"}),
  "943":S_({fl:7,wall:TL.GBL,blank:TL.GBL,alt:{when:"short",tile:TL.MTLb,blank:TL.MTLb},base:TL.STO,src:"158"}),
  "944":S_({fl:6,wall:TL.GCL,blank:TL.GCL,tiers:[[0,2,0,TL.GCL],[2,6,3]],bands:TR.BR,src:"159"}),
  "945":S_({fl:6,wall:TL.DRKb,blank:TL.DRKb,stripe:{tile:TL.GBL,every:3},base:TL.STO,cap:TR.BR,src:"160"}),
  "946":S_({fl:13,fh:3.0,wall:TL.APS,blank:TL.STNb,dorm:1,src:"197"}),
  "950":S_({fl:5,wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},base:TL.STO,src:"161"}),
  "950b":S_({fl:4,wall:TL.STN,blank:TL.STNb,alt:{when:"odd",tile:TL.GTE,blank:TL.GTE},src:"161"}),
  // 호암교수회관(164~168)
  "125":S_({fl:3,fh:3.6,wall:TL.RED,blank:TL.REDb,base:TL.STO,canopy:1,cap:TR.BR,src:"164"}),
  "125-1":S_({fl:2,fh:4.4,wall:TL.RED,blank:TL.REDb,roof:"hip",roofT:TR.TE,src:"165"}),
  "125-2":S_({fl:3,fh:3.3,wall:TL.RED,blank:TL.REDb,cap:TR.BR,src:"166"}),
  "126":S_({fl:12,fh:3.3,wall:TL.MTL,blank:TL.MTLb,base:TL.STO,src:"167"}),
  "127":S_({fl:12,fh:3.3,wall:TL.CRM,blank:TL.CRM,alt:{when:"odd",tile:TL.RED,blank:TL.REDb},stair:TL.GTE,src:"168"}),
  // 관악사(172, 173, 182~190)
  "900":S_({fl:6,fh:3.2,wall:TL.TAN,blank:TL.TAN,dorm:1,ends:1,src:"172"}),
  "901":S_({fl:9,fh:3.2,wall:TL.TAN,blank:TL.TAN,dorm:1,ends:1,src:"173"}),
  "918":S_({fl:8,fh:3.2,wall:TL.TAN,blank:TL.TAN,bands:TR.CR,dorm:1,src:"182"}),
  "919":S_({fl:12,fh:3.0,wall:TL.APW,blank:TL.APW,stair:TL.GCL,dorm:1,src:"183"}),
  "920":S_({fl:3,wall:TL.BRN,blank:TL.BRNb,alt:{when:"odd",tile:TL.GCL,blank:TL.GCL},base:TL.STO,canopy:1,src:"184"}),
  "921":S_({fl:5,fh:3.1,wall:TL.DRK,blank:TL.DRKb,roof:"hip",roofT:TR.DG,cap:TR.DG,dorm:1,canopy:1,src:"185"})
};
// 남쪽 나머지(110~129번대): 동원생활관, 총장 공관, 교수아파트(사진 032, 170, 171)
// 국제대학원, 치의학대학원 첨단복합단지, 제1파워플랜트, 신림변전소(사진 096, 099, 198, 199)
SPEC["140"]=S_({fl:4,wall:TL.STN,blank:TL.STNb,base:TL.STO,canopy:1,eave:{d:0.8,h:0.7,r:TR.W},src:"096"});
SPEC["86"]=S_({fl:5,wall:TL.CRM,blank:TL.CRM,base:"pil",floorTile:{1:TL.GCL},eave:{d:1.4,h:0.8,r:TR.BR},src:"099"});
SPEC["68"]=S_({fl:2,fh:5.5,wall:TL.RED,blank:TL.REDb,sparse:4,floorTile:{1:TL.STNb},cyl:{corner:0,r:1.7,tile:TL.STNb,up:6},cap:TR.LG,src:"198"});
SPEC["68-1"]=S_({fl:4,wall:TL.CRM,blank:TL.CRM,strip:{tile:TL.GTE,at:[0.3,0.7]},src:"199"});
SPEC["121"]=S_({fl:2,fh:3.6,wall:TL.BEI,blank:TL.BEIb,alt:{when:"odd",tile:TL.APW,blank:TL.APW},cap:TR.W,kit:false,src:"170"});
SPEC["122"]=S_({fl:12,fh:3.0,wall:TL.APW,blank:TL.APW,low:{n:3,tile:TL.BEI},roof:"barrel",roofT:TR.DG,dorm:1,kit:false,src:"171"});
SPEC["936"]=S_({fl:12,fh:3.0,wall:TL.APW,blank:TL.APW,low:{n:2,tile:TL.BEI},dorm:1,src:"171(추정)"});/*i18n-skip*/
for(const d of ["922","923","924","925","926"])SPEC[d]=Object.assign({},SPEC["921"],{src:String(186+(+d-922))});
for(const d of ["919A","919C","919D"])SPEC[d]=SPEC["919"];
// 동 번호 없는 외곽선(이름, 중심)
const NAMED=[["수의대부속 동물병원",[154.1,-679.4],"80-1"],["대림국제관",[252.5,-494.5],"137-2"],["학생군사교육단",[312.5,596.4],"66b"],
  ["국제백신연구소",[781.0,-301.2],"950"],["국제백신연구소",[768.4,-226.7],"950b"],["코웨이 R&D 센터",[835.5,-360.0],"945"],
  ["삼성전자서울대연구소",[833.2,-549.4],"944"],["게스트하우스",[807.5,-623.4],"125-2"],["919D",[691.1,-64.2],"919D"],["919A",[654.9,-159.6],"919A"],["919C",[694.5,-85.1],"919C"],["총장 공관",[561.7,-531.0],"121"],["파워플랜트",[349.1,-466.1],"68"],["신림변전소",[337.4,-518.3],"68-1"],["직원아파트",[774.7,-556.2],"936"],
  ...[["A",[543.7,-556.6]],["B",[578.6,-583.1]],["C",[522.7,-579.5]],["D",[570.3,-613.9]],["E",[527.0,-638.7]],["F",[566.5,-665.2]],["G",[523.1,-665.2]],["H",[560.7,-688.3]],["I",[532.1,-707.0]]].map(([n,c])=>[n,c,"122"])];
function keyOf(b){if(!b)return null;
  if(b.dong){if(b.dong==="950"||b.dong==="945"||b.dong==="944")return null;return SPEC[b.dong]?b.dong:null;}
  for(const [n,c,k] of NAMED)if(b.name===n&&Math.hypot(b.c[0]-c[0],b.c[1]-c[1])<3)return k;return null;}
API.keyOf=keyOf;
const OTHER=b=>{try{const d=b.dong;return !!((window.ZoneNatsci&&ZoneNatsci.owns&&ZoneNatsci.owns(d))||(window.ZoneHumSoc&&!ZoneHumSoc.off&&ZoneHumSoc.owns(b))||(window.ZoneArts&&ZoneArts.owns&&ZoneArts.owns(b))||(window.ZoneEng&&!ZoneEng.off&&ZoneEng.owns&&ZoneEng.owns(b))||(d==="138"&&QS.get("b138")!=="0"));}catch(e){return false;}};
API.owns=b=>{const k=keyOf(b);return !!k&&(!ONLY||ONLY.has(k))&&!OTHER(b);};
API.spec=SPEC;

/* ───────── 기하 도우미 ───────── */
function Acc(){return {p:[],n:[],u:[],u1:[],c:[]};}
// q = [x,y,z, nx,ny,nz, u,v, shade, u1,v1]
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.u1.push(q[9]||0,q[10]||0);A.c.push(q[8],q[8],q[8]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function toGeo(list){const P=[],N=[],U=[],U1=[],K=[];const g=new T.BufferGeometry();let off=0;
  for(const [A,mi] of list){const n=A.p.length/3;if(!n)continue;for(let i=0;i<A.p.length;i++){P.push(A.p[i]);N.push(A.n[i]);K.push(A.c[i]);}
    for(let i=0;i<A.u.length;i++){U.push(A.u[i]);U1.push(A.u1[i]);}g.addGroup(off,n,mi);off+=n;}
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("uv1",new T.Float32BufferAttribute(U1,2));
  g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.computeBoundingSphere();g.computeBoundingBox();return g;}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2;};
function segDist(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function edgeDist(x,z,p){let m=1e9;for(let i=0;i<p.length;i++)m=Math.min(m,segDist(x,z,p[i],p[(i+1)%p.length]));return m;}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.3)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.3)o.pop();
  // 거의 일직선인 점 제거
  for(let it=0;it<3;it++)for(let i=0;i<o.length&&o.length>3;i++){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];
    const cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;if(cr/L<0.25){o.splice(i,1);i--;}}
  return o;}
// 바깥 법선(외곽선 안팎 검사로 확정)
function outN(a,c,P){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;const n=[(c[1]-a[1])/L,-(c[0]-a[0])/L];const m=[(a[0]+c[0])/2+n[0]*0.15,(a[1]+c[1])/2+n[1]*0.15];return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
// d>0 안쪽, d<0 바깥(마이터)
function offsetRaw(p,d){const s=Math.sign(area(p))||1,n=p.length,o=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n];const e1=[b[0]-a[0],b[1]-a[1]],e2=[c[0]-b[0],c[1]-b[1]];const l1=Math.hypot(...e1)||1,l2=Math.hypot(...e2)||1;
    const n1=[-e1[1]/l1*s,e1[0]/l1*s],n2=[-e2[1]/l2*s,e2[0]/l2*s];let m=[n1[0]+n2[0],n1[1]+n2[1]];const ml=Math.hypot(...m);if(ml<1e-3)m=n1;else m=[m[0]/ml,m[1]/ml];
    const k=Math.sign(d)*Math.min(Math.abs(d)/Math.max(0.3,m[0]*n1[0]+m[1]*n1[1]),Math.abs(d)*2.5);o.push([b[0]+m[0]*k,b[1]+m[1]*k]);}return o;}
function inset(p,d){const o=offsetRaw(p,d);for(const q of o)if(!pip(q[0],q[1],p)||edgeDist(q[0],q[1],p)<d*0.5)return null;
  if(Math.sign(area(o))!==Math.sign(area(p))||Math.abs(area(o))<Math.abs(area(p))*0.18)return null;
  // 변이 뒤집히지 않았는지
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=o[i],e=o[(i+1)%o.length];if((b[0]-a[0])*(e[0]-c[0])+(b[1]-a[1])*(e[1]-c[1])<=0)return null;}return o;}
function triangulate(P,holes){try{return T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),(holes||[]).map(h=>h.map(v=>new T.Vector2(v[0],v[1]))));}catch(e){return [];}}

/* ───────── 텍스처(모두 캔버스 절차 생성) ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tx(c,srgb){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const BAYM=3.6,FLM=3.8;// 칸 한 장의 실제 크기(m)
function tileUV(t,fu,fv){const col=t&7,row=t>>3;return [(col+0.008+fu*0.984)/8,1-(row+1)/4+(0.008+fv*0.984)/4];}
function trimUV(r,fu,fv){const col=r&3,row=r>>2;return [(col+0.03+fu*0.94)/4,1-(row+1)/4+(0.03+fv*0.94)/4];}
function facadeAtlas(S){
  const W8=S/8,H4=S/4;const [c,g]=cv(S,S),[ce,ge]=cv(S/2,S/2),[cr,gr]=cv(S/4,S/4);
  ge.fillStyle="#000";ge.fillRect(0,0,S/2,S/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,S/4,S/4);
  const mx=W8/BAYM,my=H4/FLM;let X0=0,Y0=0;
  const at=t=>{X0=(t&7)*W8;Y0=(t>>3)*H4;sd=1000+t*37;};
  // 미터 좌표(왼쪽 아래 0,0) → 픽셀 사각형
  const R=(x0,y0,x1,y1)=>[X0+x0*mx,Y0+H4-y1*my,(x1-x0)*mx,(y1-y0)*my];
  const fill=(col,x0,y0,x1,y1)=>{g.fillStyle=col;const r=R(x0,y0,x1,y1);g.fillRect(r[0],r[1],r[2],r[3]);};
  const emi=(col,x0,y0,x1,y1)=>{ge.fillStyle=col;const r=R(x0,y0,x1,y1);ge.fillRect(r[0]/2,r[1]/2,r[2]/2,r[3]/2);};
  const rm=(rough,metal,x0,y0,x1,y1)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;const r=R(x0,y0,x1,y1);gr.fillRect(r[0]/4,r[1]/4,r[2]/4,r[3]/4);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:245;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(X0+rnd()*W8,Y0+rnd()*H4,1+rnd()*2,1+rnd()*2);}};
  const streaks=()=>{for(let i=0;i<5;i++){const x=X0+rnd()*W8,y=Y0+rnd()*H4*0.6,l=H4*(0.15+rnd()*0.4);const gd=g.createLinearGradient(0,y,0,y+l);gd.addColorStop(0,"rgba(50,45,40,0.10)");gd.addColorStop(1,"rgba(50,45,40,0)");g.fillStyle=gd;g.fillRect(x,y,1.5,l);}};
  const brick=(rgb,joint,vr)=>{fill(joint,0,0,BAYM,FLM);const ch=0.075,cw=0.24;
    for(let r=0,y=0;y<FLM;r++,y+=ch)for(let x=-(r%2)*cw/2;x<BAYM;x+=cw){const k=1-vr/2+rnd()*vr,q=rnd();const m=q<0.1?0.8:q<0.2?1.12:1;
      g.fillStyle=`rgb(${clamp(rgb[0]*k*m,0,255)|0},${clamp(rgb[1]*k*m,0,255)|0},${clamp(rgb[2]*k*m,0,255)|0})`;const r0=R(Math.max(0,x),y,Math.min(BAYM,x+cw),y+ch);g.fillRect(r0[0]+0.5,r0[1]+0.5,Math.max(0.5,r0[2]-1),Math.max(0.5,r0[3]-1));}
    noise(W8*H4/50,0.05);streaks();rm(235,0,0,0,BAYM,FLM);};
  const panel=(col,joint,pw,ph)=>{fill(col,0,0,BAYM,FLM);for(let i=0;i<14;i++){g.fillStyle=`rgba(${rnd()<0.5?0:255},${rnd()<0.5?0:255},${rnd()<0.5?0:255},0.025)`;const r=R(rnd()*BAYM,rnd()*FLM,BAYM,FLM);g.fillRect(r[0],r[1],r[2]*0.4,r[3]*0.3);}
    g.fillStyle=joint;for(let x=0;x<=BAYM+0.01;x+=pw){const r=R(x-0.012,0,x+0.012,FLM);g.fillRect(r[0],r[1],Math.max(1,r[2]),r[3]);}
    for(let y=0;y<=FLM+0.01;y+=ph){const r=R(0,y-0.012,BAYM,y+0.012);g.fillRect(r[0],r[1],r[2],Math.max(1,r[3]));}
    noise(W8*H4/70,0.04);streaks();rm(200,0,0,0,BAYM,FLM);};
  // 창: 깊이 그늘, 유리 그라데이션, 창틀, 창살, 블라인드. 발광 맵에 같은 자리
  const win=(x0,y0,x1,y1,o)=>{o=o||{};const fr=o.frame||"#e9e7e2",gl=o.glass||["#8ea3ad","#3f525c","#26343c"];
    if(o.sill)fill(o.sill,x0-0.06,y0-0.07,x1+0.06,y0);
    fill(fr,x0,y0,x1,y1);const f=o.fw||0.06;const gx0=x0+f,gx1=x1-f,gy0=y0+f,gy1=y1-f;
    const r=R(gx0,gy0,gx1,gy1);const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,gl[0]);gd.addColorStop(0.5,gl[1]);gd.addColorStop(1,gl[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${228+rnd()*20|0},${222+rnd()*20|0},${205+rnd()*20|0},0.75)`;g.fillRect(r[0],r[1],r[2],r[3]*(0.12+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(r[0]+r[2]*0.1,r[1]+2,r[2]*0.16,r[3]*0.55);
    const nm=o.mull==null?1:o.mull;g.fillStyle=fr;for(let k=1;k<=nm;k++){const xx=gx0+(gx1-gx0)*k/(nm+1);fill(fr,xx-0.025,gy0,xx+0.025,gy1);}
    if(o.tr)fill(fr,gx0,gy0+(gy1-gy0)*o.tr-0.025,gx1,gy0+(gy1-gy0)*o.tr+0.025);
    if(o.deep!==false){g.fillStyle="rgba(0,0,0,0.32)";const q=R(x0,y1-0.12,x1,y1);g.fillRect(q[0],q[1],q[2],q[3]);const q2=R(x0,y0,x0+0.08,y1);g.fillRect(q2[0],q2[1],q2[2],q2[3]);}
    rm(40,105,gx0,gy0,gx1,gy1);emi(o.lit||"#fff1d8",gx0,gy0+(gy1-gy0)*0.08,gx1,gy1);};
  const curtain=(cols,mw,trs,frame,o)=>{o=o||{};const r=R(0,0,BAYM,FLM);const gd=g.createLinearGradient(r[0],r[1],r[0]+r[2]*0.7,r[1]+r[3]);gd.addColorStop(0,cols[0]);gd.addColorStop(0.55,cols[1]);gd.addColorStop(1,cols[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    if(o.interior){for(let i=0;i<6;i++){g.fillStyle=`rgba(${200+rnd()*50|0},${200+rnd()*45|0},${190+rnd()*40|0},${0.12+rnd()*0.18})`;const q=R(rnd()*BAYM,0.2+rnd()*1.6,BAYM,FLM);g.fillRect(q[0],q[1],q[2]*0.25,q[3]*0.35);}
      fill("rgba(250,248,240,0.35)",0,FLM-0.45,BAYM,FLM-0.38);}
    for(let k=0;k<3;k++){g.fillStyle="rgba(230,240,250,0.12)";const x=rnd()*BAYM;const q=R(x,0,x+0.3+rnd()*0.5,FLM);g.fillRect(q[0],q[1],q[2],q[3]);}
    rm(o.rough||28,o.metal||110,0,0,BAYM,FLM);
    if(o.spandrel){fill(o.spandrel,0,0,BAYM,o.sh||0.8);rm(150,60,0,0,BAYM,o.sh||0.8);}
    for(let x=0;x<=BAYM+0.01;x+=mw)fill(frame,x-0.03,0,x+0.03,FLM);for(const y of trs)fill(frame,0,y-0.03,BAYM,y+0.03);
    const e0=o.spandrel?(o.sh||0.8)+0.05:0.1;for(let x=0;x<BAYM-0.05;x+=mw)emi(o.lit||"#f3f0e4",x+0.05,e0,Math.min(BAYM,x+mw)-0.05,FLM-0.08);};
  // 0~7 벽돌
  at(TL.BEI);brick([214,186,148],"#cfc3ae",0.16);win(1.05,1.0,2.55,2.7,{sill:"#ece8df"});
  at(TL.BEIb);brick([214,186,148],"#cfc3ae",0.16);
  at(TL.RED);brick([178,92,62],"#c9bba6",0.22);win(1.0,1.0,2.6,2.65,{sill:"#e4ded2"});
  at(TL.REDb);brick([178,92,62],"#c9bba6",0.22);
  at(TL.DRK);brick([112,64,54],"#9a8a80",0.24);fill("#ecebe6",1.15,0.55,2.45,0.95);fill("#ecebe6",1.15,2.75,2.45,3.05);win(1.3,0.95,2.3,2.75,{frame:"#d9d9d4",mull:1});
  at(TL.DRKb);brick([112,64,54],"#9a8a80",0.24);
  at(TL.BRN);brick([150,98,72],"#b9aa98",0.2);win(0.55,0.95,3.05,2.6,{frame:"#4b4644",mull:2,sill:"#cfc8bc"});
  at(TL.BRNb);brick([150,98,72],"#b9aa98",0.2);
  // 8~13 석재, 금속, 베이지 패널
  at(TL.STN);panel("#dedcd6","#bdbab3",1.2,0.95);win(1.0,1.0,2.6,2.55,{frame:"#8d9296",deep:true});
  at(TL.STNb);panel("#dedcd6","#bdbab3",1.2,0.95);
  at(TL.MTL);panel("#e3e5e6","#c3c6c8",3.6,0.95);curtainBand(1.0,2.55,["#9bb2c4","#4c6478","#2c3e4e"],"#d6d9dc",1.2);
  at(TL.MTLb);panel("#e3e5e6","#c3c6c8",1.8,0.95);rm(120,90,0,0,BAYM,FLM);
  at(TL.BGP);panel("#d8c9a8","#bcae90",1.8,1.27);curtainBand(1.1,2.5,["#9cc4b2","#4f8a78","#2f5c50"],"#e8e3d6",0.9);
  at(TL.BGPb);panel("#d8c9a8","#bcae90",1.8,1.27);
  // 14~16 커튼월
  at(TL.GBL);curtain(["#a9c6e6","#4f7fb2","#264a7c"],1.2,[0.9],"#8aa0b6",{spandrel:"#2e4566",sh:0.85,metal:140});
  at(TL.GTE);curtain(["#a7d0cc","#4f9590","#2b5e5c"],1.2,[0.85,2.7],"#c8d4d2",{spandrel:"#36605d",sh:0.75});
  at(TL.GCL);curtain(["#c9d8de","#7d969f","#4b5e66"],1.5,[3.3],"#e9ecee",{interior:true,rough:24,metal:90,lit:"#fff4e0"});
  // 17~20
  at(TL.DGR);panel("#55585d","#45484c",1.2,1.9);win(0.45,0.5,1.05,3.3,{frame:"#3a3c3f",mull:0,blind:false});win(2.55,0.5,3.15,3.3,{frame:"#3a3c3f",mull:0,blind:false});rmOver(160,60);
  at(TL.DGRb);panel("#55585d","#45484c",1.2,1.9);rm(160,60,0,0,BAYM,FLM);
  at(TL.WTE);panel("#ecebe7","#cfcfcb",1.8,1.9);win(0.9,1.0,2.7,2.6,{frame:"#f2f2f0",glass:["#9fd2cc","#4d9d96","#2c6b66"],mull:1});
  at(TL.ORG);panel("#d68f55","#bd7a46",1.2,0.95);win(1.0,1.0,2.6,2.6,{frame:"#efe9df"});
  // 21 아파트(연어색 + 흰 기둥, 발코니 유리 난간) 22 흰 벽 + 연녹 띠
  at(TL.APS);fill("#f0eee9",0,0,BAYM,FLM);fill("#e39b84",0.35,0,3.25,FLM);for(let i=0;i<300;i++){g.fillStyle=`rgba(0,0,0,${rnd()*0.04})`;g.fillRect(X0+rnd()*W8,Y0+rnd()*H4,2,2);}
    win(0.55,0.9,3.05,2.75,{frame:"#dcdad5",mull:2,glass:["#a9bcc6","#5c717c","#36464e"]});fill("rgba(190,215,220,0.55)",0.45,0.25,3.15,1.15);fill("#cfcfcb",0.45,1.12,3.15,1.18);fill("#f3f1ec",0,0,BAYM,0.25);rm(220,0,0,0,BAYM,0.9);
  at(TL.APW);fill("#f1f1ee",0,0,BAYM,FLM);noise(400,0.03);fill("#b8c7b2",0,0,BAYM,0.32);win(0.45,1.0,1.65,2.5,{frame:"#e6e6e2",mull:1});win(2.0,1.0,3.2,2.5,{frame:"#e6e6e2",mull:1});rmOver(220,0,true);
  // 23 1층 상가 유리 24 노란 패널 + 둥근 창
  at(TL.STO);fill("#3b3f43",0,0,BAYM,FLM);curtainSub(0.1,3.25,["#b9ccd4","#6b848e","#3f5058"],"#2f3336",1.2,[2.4]);fill("#d9d6cf",0,3.25,BAYM,FLM);rm(200,0,0,3.25,BAYM,FLM);
  at(TL.YEL);fill("#e8a43a",0,0,BAYM,FLM);noise(500,0.04);rm(140,30,0,0,BAYM,FLM);
    {const r=R(0.9,1.1,2.7,2.7);g.fillStyle="#f6f1e6";g.beginPath();g.ellipse(r[0]+r[2]/2,r[1]+r[3]/2,r[2]/2+3,r[3]/2+3,0.2,0,7);g.fill();
     const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,"#9ec3d2");gd.addColorStop(1,"#3b5c6a");g.fillStyle=gd;g.beginPath();g.ellipse(r[0]+r[2]/2,r[1]+r[3]/2,r[2]/2,r[3]/2,0.2,0,7);g.fill();
     ge.fillStyle="#fff1d8";ge.beginPath();ge.ellipse((r[0]+r[2]/2)/2,(r[1]+r[3]/2)/2,r[2]/4,r[3]/4,0.2,0,7);ge.fill();}
  // 25 태양광 26 유리 지붕 격자
  at(TL.SOL);fill("#c7ccd2",0,0,BAYM,FLM);for(let x=0.05;x<BAYM;x+=1.0)for(let y=0.05;y<FLM;y+=1.65){fill("#23324a",x,y,x+0.95,y+1.6);for(let k=1;k<6;k++)fill("rgba(120,150,190,0.35)",x,y+k*0.27,x+0.95,y+k*0.27+0.01);}rm(60,160,0,0,BAYM,FLM);
  at(TL.PYR);curtain(["#d8e8f0","#9ebfd0","#6f93a6"],1.2,[1.2,2.4,3.6],"#f1f3f4",{rough:22,metal:120});
  // 27 황갈색 벽돌(관악사) 28 스테인리스 29 크림 석재 30 수위실 벽 31 청기와
  at(TL.TAN);brick([196,160,122],"#cdbfa8",0.14);win(1.15,1.05,2.45,2.35,{frame:"#f2f0ea",mull:1,tr:0.72,sill:"#eeeae2"});
  at(TL.STL);fill("#c3c9ce",0,0,BAYM,FLM);for(let x=0;x<BAYM;x+=0.6){const r=R(x,0,x+0.6,FLM);const gd=g.createLinearGradient(r[0],0,r[0]+r[2],0);gd.addColorStop(0,"#dfe4e8");gd.addColorStop(0.5,"#aab2b8");gd.addColorStop(1,"#d3d8dc");g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);}rm(70,220,0,0,BAYM,FLM);
  at(TL.CRM);panel("#e1d3b6","#c9bb9e",1.2,0.95);win(1.0,1.0,2.6,2.6,{frame:"#6d6458"});
  at(TL.HNK);fill("#efe9dc",0,0,BAYM,FLM);noise(300,0.03);brick0(0,0,BAYM,0.95);fill("#d8cfbf",0,0.95,BAYM,1.05);win(0.6,1.1,3.0,2.65,{frame:"#6b5240",mull:2,blind:false});rmOver(220,0,true);
  at(TL.GIW);fill("#3f7f78",0,0,BAYM,FLM);for(let y=0;y<FLM;y+=0.28){fill("rgba(20,55,52,0.55)",0,y,BAYM,y+0.06);for(let x=0;x<BAYM;x+=0.3)fill("rgba(150,210,200,0.22)",x,y+0.08,x+0.12,y+0.26);}rm(120,40,0,0,BAYM,FLM);
  function curtainBand(y0,y1,cols,frame,mw){const r=R(0,y0,BAYM,y1);const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,cols[0]);gd.addColorStop(0.5,cols[1]);gd.addColorStop(1,cols[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    g.fillStyle="rgba(255,255,255,0.12)";g.fillRect(r[0]+r[2]*0.2,r[1],r[2]*0.15,r[3]);for(let x=0;x<=BAYM+0.01;x+=mw)fill(frame,x-0.03,y0,x+0.03,y1);fill(frame,0,y0-0.04,BAYM,y0+0.02);fill(frame,0,y1-0.02,BAYM,y1+0.04);
    fill("rgba(0,0,0,0.25)",0,y1-0.1,BAYM,y1-0.02);rm(30,110,0,y0,BAYM,y1);for(let x=0;x<BAYM-0.05;x+=mw)emi("#fff0d6",x+0.05,y0+0.08,Math.min(BAYM,x+mw)-0.05,y1-0.06);}
  function curtainSub(y0,y1,cols,frame,mw,trs){const r=R(0,y0,BAYM,y1);const gd=g.createLinearGradient(0,r[1],0,r[1]+r[3]);gd.addColorStop(0,cols[0]);gd.addColorStop(0.5,cols[1]);gd.addColorStop(1,cols[2]);g.fillStyle=gd;g.fillRect(r[0],r[1],r[2],r[3]);
    for(let i=0;i<5;i++){g.fillStyle=`rgba(${220+rnd()*30|0},${210+rnd()*30|0},${190+rnd()*30|0},${0.12+rnd()*0.2})`;const q=R(rnd()*BAYM,y0+0.2,BAYM,y0+1.8);g.fillRect(q[0],q[1],q[2]*0.2,q[3]*0.6);}
    for(let x=0;x<=BAYM+0.01;x+=mw)fill(frame,x-0.04,y0,x+0.04,y1);for(const y of trs)fill(frame,0,y-0.03,BAYM,y+0.03);rm(28,100,0,y0,BAYM,y1);
    for(let x=0;x<BAYM-0.05;x+=mw)emi("#fff3dc",x+0.06,y0+0.05,Math.min(BAYM,x+mw)-0.06,y1-0.05);}
  function rmOver(r0,m0,keepWin){if(!keepWin)return;}
  function brick0(x0,y0,x1,y1){const ch=0.075,cw=0.24;fill("#a99a88",x0,y0,x1,y1);for(let r=0,y=y0;y<y1;r++,y+=ch)for(let x=x0-(r%2)*cw/2;x<x1;x+=cw){const k=0.85+rnd()*0.3;g.fillStyle=`rgb(${120*k|0},${58*k|0},${44*k|0})`;const q=R(Math.max(x0,x),y,Math.min(x1,x+cw),Math.min(y1,y+ch));g.fillRect(q[0]+0.5,q[1]+0.5,Math.max(0.5,q[2]-1),Math.max(0.5,q[3]-1));}}
  const map=tx(c,true),em=tx(ce,true),rmt=tx(cr,false);em.wrapS=em.wrapT=T.RepeatWrapping;em.channel=1;return {map,em,rmt};}
function trimAtlas(S){const [c,g]=cv(S,S);const C=S/4;sd=77;
  const cols=["#eceae4","#c3c5c4","#55585c","#8e8f8b","#6f8068","#6c8a46","#d8c7a6","#a55a40","#e9a93a","#9a7350","#5d4836","#d9a3a0","#5a3e32","#4f8f8c","#e8dcc4","#2c2e30"];
  for(let i=0;i<16;i++){const x=(i&3)*C,y=(i>>2)*C;g.fillStyle=cols[i];g.fillRect(x,y,C,C);
    for(let k=0;k<C*C/12;k++){const v=rnd()<0.5?30:240;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.07})`;g.fillRect(x+rnd()*C,y+rnd()*C,1+rnd()*2,1+rnd()*2);}}
  // 잔디, 흙, 데크, 벽돌 결
  for(let k=0;k<500;k++){g.fillStyle=`rgba(${60+rnd()*60|0},${110+rnd()*60|0},${40+rnd()*30|0},0.5)`;g.beginPath();g.arc(C+rnd()*C,C+rnd()*C,0.5+rnd()*2,0,7);g.fill();}
  for(let k=0;k<C;k+=C/8){g.fillStyle="rgba(40,25,15,0.35)";g.fillRect(C,2*C+k,C,1.5);}
  for(let k=0;k<C;k+=C/10){g.fillStyle="rgba(60,40,30,0.45)";g.fillRect(2*C+k,2*C,1,C);g.fillStyle="rgba(120,160,70,0.5)";g.fillRect(2*C+k+3,2*C,2,C);}
  for(let r=0;r<C/4;r++){g.fillStyle="rgba(200,190,175,0.6)";g.fillRect(3*C,C+r*4,C,1);}
  return tx(c,true);}

/* ───────── 밤 불빛 세기 ───────── */
function nightK(G){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

/* ───────── 짓기 ───────── */
let G=null,gh=null,CELL=0;
// 마감 상자(바닥 중심 c, 바닥 y0)
function boxT(A,c,y0,w,h,d,ry,r,k){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[c[0]+lx*cs-lz*sn,y0+ly,c[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]]],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]]],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]]],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]]],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]]],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]]]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const t=trimUV(r,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],t[0],t[1],(k||1)*(n[1]>0?1:n[1]<0?0.62:0.92)];});quad(A,L[0],L[1],L[2],L[3]);}}
// 외벽 칸 한 장(pa→pc 아래 ya, yc 위 y1), 칸 번호 cx, cy
function cellQuad(A,pa,pc,yb,yt,n,tile,cx,cy,ga,gc,fv0,fv1){
  const V=(p,y,fu,fv,g0)=>{const uv=tileUV(tile,fu,fv);const sh=clamp(0.8+0.2*(y-g0)/3,0.8,1);return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],sh,cx+uv[0],cy+uv[1]];};
  quad(A,V(pa,yb[0],0,fv0[0],ga),V(pc,yb[1],1,fv0[1],gc),V(pc,yt,1,fv1,gc),V(pa,yt,0,fv1,ga));}
// 다각형 P 의 벽: 층 f0..f1-1, 층고 fh, 1층 바닥 Y0. tile(e,k,nb,f) → 칸 번호 또는 -1
function walls(A,P,Y0,f0,f1,fh,tile,opt){opt=opt||{};let n=0;
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.4)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/(opt.bay||BAYM)));const e={a,c,L,n:nn,i};
    for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
      const ga=gh(pa[0]+nn[0]*0.8,pa[1]+nn[1]*0.8),gc=gh(pc[0]+nn[0]*0.8,pc[1]+nn[1]*0.8);const cx=(CELL++)%4000;
      for(let f=f0;f<f1;f++){const y0=Y0+f*fh,y1=y0+fh;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
        const tl=tile(e,k,nb,f);if(tl<0)continue;
        cellQuad(A,pa,pc,[Math.min(ba,y1),Math.min(bc,y1)],y1,nn,tl,cx,f+64,ga,gc,[clamp((ba-y0)/fh,0,1),clamp((bc-y0)/fh,0,1)],1);n++;}}}
  return n;}
// 둘레 띠(바깥으로 d, y0~y1). inner: 안쪽 파라펫 면까지(yr)
function ring(A,P,d,y0,y1,r,inner){const Q=offsetRaw(P,-d);const I=inner?offsetRaw(P,0.3):null;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const a=P[i],c=P[j],qa=Q[i],qc=Q[j];const no=outN(a,c,P);
    const V=(p,y,nx,ny,nz,fu,fv,k)=>{const t=trimUV(r,fu,fv);return [p[0],y,p[1],nx,ny,nz,t[0],t[1],k];};
    quad(A,V(qa,y0,no[0],0,no[1],0,0,0.92),V(qc,y0,no[0],0,no[1],1,0,0.92),V(qc,y1,no[0],0,no[1],1,1,0.92),V(qa,y1,no[0],0,no[1],0,1,0.92));
    const ia=I?I[i]:a,ic=I?I[j]:c;quad(A,V(ia,y1,0,1,0,0,0,1),V(ic,y1,0,1,0,1,0,1),V(qc,y1,0,1,0,1,1,1),V(qa,y1,0,1,0,0,1,1));
    if(d>0.02)quad(A,V(a,y0,0,-1,0,0,0,0.6),V(qa,y0,0,-1,0,0,1,0.6),V(qc,y0,0,-1,0,1,1,0.6),V(c,y0,0,-1,0,1,0,0.6));
    if(I&&inner<y1-0.05)quad(A,V(I[i],inner,-no[0],0,-no[1],0,0,0.78),V(I[j],inner,-no[0],0,-no[1],1,0,0.78),V(I[j],y1,-no[0],0,-no[1],1,1,0.78),V(I[i],y1,-no[0],0,-no[1],0,1,0.78));}}
function flat(A,P,y,r,k,holes,down){const ix=triangulate(P,holes);const all=P.concat(...(holes||[]));
  for(const [i,j,l] of ix){const V=v=>{const t=trimUV(r,((v[0]%6)+6)%6/6,((v[1]%6)+6)%6/6);return [v[0],y,v[1],0,down?-1:1,0,t[0],t[1],k||0.92];};tri(A,V(all[i]),V(all[j]),V(all[l]));}
  return ix.length;}
// 낮은 모임지붕: 바깥 처마(d)에서 안쪽(w)으로 rise 만큼 오르고 위는 평평
function hipRoof(A,P,y,d,w,rise,r){const Q=offsetRaw(P,-d),I=inset(P,w)||inset(P,w*0.5);if(!I){flat(A,P,y,r);return;}
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const L=Math.hypot(rise,w+d)||1;const nx=no[0]*rise/L,ny=(w+d)/L,nz=no[1]*rise/L;
    const V=(p,yy,fu,fv)=>{const t=trimUV(r,fu,fv);return [p[0],yy,p[1],nx,ny,nz,t[0],t[1],0.95];};
    quad(A,V(Q[i],y,0,0),V(Q[j],y,1,0),V(I[j],y+rise,1,1),V(I[i],y+rise,0,1));
    const t=trimUV(TR.DG,0.5,0.5);quad(A,[Q[i][0],y,Q[i][1],no[0],0,no[1],t[0],t[1],0.8],[Q[j][0],y,Q[j][1],no[0],0,no[1],t[0],t[1],0.8],[Q[j][0],y-0.35,Q[j][1],no[0],0,no[1],t[0],t[1],0.8],[Q[i][0],y-0.35,Q[i][1],no[0],0,no[1],t[0],t[1],0.8]);
    quad(A,[P[i][0],y-0.35,P[i][1],0,-1,0,t[0],t[1],0.6],[Q[i][0],y-0.35,Q[i][1],0,-1,0,t[0],t[1],0.6],[Q[j][0],y-0.35,Q[j][1],0,-1,0,t[0],t[1],0.6],[P[j][0],y-0.35,P[j][1],0,-1,0,t[0],t[1],0.6]);}
  flat(A,I,y+rise,r,0.95);}
// 교수아파트 지붕: 긴 변 방향으로 누운 둥근 금속 지붕(반원 일부, 높이 2.9m), 앞뒤 1m 내밈
function barrel(A,P,y,r){const le=longestEdge(P);const ux=[(le.c[0]-le.a[0])/le.L,(le.c[1]-le.a[1])/le.L],vx=[-ux[1],ux[0]];
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of P){const u=(q[0]-le.a[0])*ux[0]+(q[1]-le.a[1])*ux[1],v=(q[0]-le.a[0])*vx[0]+(q[1]-le.a[1])*vx[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  u0-=0.8;u1+=0.8;v0-=1;v1+=1;const W=(u,v)=>[le.a[0]+ux[0]*u+vx[0]*v,le.a[1]+ux[1]*u+vx[1]*v];const half=(v1-v0)/2,vm=(v0+v1)/2,H=2.9,N=10;
  const sec=[];for(let i=0;i<=N;i++){const t=-1+2*i/N;sec.push([vm+t*half,H*(1-t*t)]);}
  for(let i=0;i<N;i++){const a=sec[i],b=sec[i+1];const dv=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dv,dy)||1;const nv=-dy/l,ny=dv/l;const nx=vx[0]*nv,nz=vx[1]*nv;
    const V=(u,s2,fu)=>{const p=W(u,s2[0]);const t=trimUV(r,fu,i/N);return [p[0],y+s2[1],p[1],nx,ny,nz,t[0],t[1],0.95];};quad(A,V(u0,a,0),V(u1,a,1),V(u1,b,1),V(u0,b,0));
    const Vd=(u,s2)=>{const p=W(u,s2[0]);const t=trimUV(r,0.5,0.5);return [p[0],y+s2[1]-0.2,p[1],-nx,-ny,-nz,t[0],t[1],0.55];};quad(A,Vd(u0,a),Vd(u0,b),Vd(u1,b),Vd(u1,a));}
  for(const [u,s3] of [[u0,-1],[u1,1]]){const n=[ux[0]*s3,ux[1]*s3];for(let i=0;i<N;i++){const a=sec[i],b=sec[i+1];const t=trimUV(TR.W,0.5,0.5);const V=(s2,dy)=>{const p=W(u,s2[0]);return [p[0],y+s2[1]+dy,p[1],n[0],0,n[1],t[0],t[1],0.9];};
    quad(A,V(a,-0.2),V(b,-0.2),V(b,0),V(a,0));}}}
// 외벽 칸 상자(옆 네 면만, 뚜껑은 마감)
function boxF(A,Tm,c,y0,w,h,d,ry,tile,capR,fh){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,lz)=>[c[0]+lx*cs-lz*sn,c[1]+lx*sn+lz*cs];
  const pts=[P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)];walls(A,pts,y0,0,Math.max(1,Math.round(h/(fh||FLM))),h/Math.max(1,Math.round(h/(fh||FLM))),()=>tile,{bay:Math.min(BAYM,Math.max(w,d))});
  if(capR!=null)boxT(Tm,c,y0+h,w+0.2,0.35,d+0.2,ry,capR,1);}
function cylinder(A,Tm,c,r,yb,yt,tile,capR){const N=16,pts=[];for(let i=0;i<N;i++){const a=i/N*Math.PI*2;pts.push([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]);}
  const nf=Math.max(1,Math.round((yt-yb)/FLM));walls(A,pts,yb,0,nf,(yt-yb)/nf,()=>tile,{bay:2*Math.PI*r/N});flat(Tm,offsetRaw(pts,-0.25),yt,capR==null?TR.W:capR,1);
  ring(Tm,pts,0.25,yt-0.25,yt+0.35,capR==null?TR.W:capR);}
function longestEdge(P){let bi=0,bl=0;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];const L=Math.hypot(q[0]-P[i][0],q[1]-P[i][1]);if(L>bl){bl=L;bi=i;}}return {i:bi,a:P[bi],c:P[(bi+1)%P.length],L:bl,n:outN(P[bi],P[(bi+1)%P.length],P)};}
function edgeFacing(P,dir){// dir 쪽을 가장 많이 향한 긴 변
  let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<5)continue;const n=outN(a,c,P);const s=(n[0]*dir[0]+n[1]*dir[1])*Math.sqrt(L);if(!best||s>best.s)best={s,i,a,c,L,n};}return best||longestEdge(P);}

function buildOne(b,key,MF,MFd,MT){
  const S=SPEC[key];const P0=clean(b.p);if(P0.length<3)return null;
  const F=Acc(),Tm=Acc();sd=Math.floor(hashS(key)*1e6)+3;CELL=Math.floor(hashS(key+"c")*3000);
  let gmax=-1e9,gmin=1e9;for(const v of P0){const h=gh(v[0],v[1]);gmax=Math.max(gmax,h);gmin=Math.min(gmin,h);}
  // 외곽선 안쪽 몇 점도
  const cc=b.c;{const h=gh(cc[0],cc[1]);if(pip(cc[0],cc[1],P0))gmax=Math.max(gmax,h);}
  const fh=S.fh,nf=S.fl,Y0=gmax+0.15;const FMIN=-Math.max(0,Math.ceil((Y0-(gmin-0.6))/fh-0.02));
  const lens=[];for(let i=0;i<P0.length;i++){const c=P0[(i+1)%P0.length];lens.push(Math.hypot(c[0]-P0[i][0],c[1]-P0[i][1]));}
  const med=lens.slice().sort((x,y)=>x-y)[Math.floor(lens.length/2)];
  const altOn=e=>{const a=S.alt;if(!a)return false;if(a.when==="odd")return e.i%2===1;if(a.when==="even")return e.i%2===0;if(a.when==="short")return e.L<med*0.999&&e.L<Math.max(...lens)*0.75;if(a.when==="long")return e.L>=med;return false;};
  const tileFn=(tierBase)=>(e,k,nb,f)=>{
    if(f===0&&tierBase!=null)return tierBase;
    if(f===0&&S.base!=null&&S.base!=="pil")return S.base;
    if(S.floorTile&&S.floorTile[f]!=null&&!altOn(e))return S.floorTile[f];
    let W=S.wall,Bk=S.blank;if(altOn(e)){W=S.alt.tile;Bk=S.alt.blank;}
    if(e.L<6)return Bk;
    if(S.stripe&&k%S.stripe.every===1)return S.stripe.tile;
    if(S.strip&&e.L>=med&&nb>=4&&S.strip.at.some(t=>k===Math.floor(nb*t)))return S.strip.tile;
    if(S.ends&&nb>=5&&(k===0||k===nb-1))return Bk;
    if(S.sparse&&(k%S.sparse)!==1)return Bk;
    if(S.low&&f<S.low.n)return S.low.tile;
    if(f<0)return W;
    return W;};
  const tiers=(S.tiers||[[0,nf,0]]).map(t=>({f0:t[0],f1:t[1],d:t[2],base:t[3]}));
  let polys=[],nW=0,yTop=Y0+nf*fh;
  for(let ti=0;ti<tiers.length;ti++){const t=tiers[ti];let P=P0;if(t.d>0){P=inset(P0,t.d)||inset(P0,t.d*0.5)||P0;}t.P=P;polys.push(P);
    const f0=ti===0?FMIN:t.f0;
    if(ti===0&&S.base==="pil"){// 필로티: 1층은 2.2m 들인 유리벽, 기둥, 천장
      const I=inset(P,2.2)||inset(P,1.2);
      if(I){nW+=walls(F,I,Y0,0,1,fh,()=>TL.STO);nW+=walls(F,P,Y0,f0,0,fh,tileFn(t.base));
        flat(Tm,P,Y0+fh-0.02,TR.W,0.75,[I],true);
        const pc=S.pilT!=null?S.pilT:TR.W;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nb=Math.max(1,Math.round(L/7));const nn=outN(a,c,P);
          for(let k=0;k<nb;k++){const tt=k/nb;const q=[a[0]+(c[0]-a[0])*tt-nn[0]*0.45,a[1]+(c[1]-a[1])*tt-nn[1]*0.45];const g0=gh(q[0],q[1]);boxT(Tm,q,Math.min(g0,Y0)-0.4,0.7,Y0+fh-Math.min(g0,Y0)+0.4,0.7,Math.atan2(c[1]-a[1],c[0]-a[0]),pc,0.95);}}
        nW+=walls(F,P,Y0,1,t.f1,fh,tileFn(t.base));}
      else nW+=walls(F,P,Y0,f0,t.f1,fh,tileFn(t.base));}
    else nW+=walls(F,P,Y0,f0,t.f1,fh,tileFn(t.base));
    // 다음 층 묶음과의 사이: 평평한 지붕 띠
    if(ti<tiers.length-1){const nx=tiers[ti+1];let Pn=P0;if(nx.d>0)Pn=inset(P0,nx.d)||inset(P0,nx.d*0.5)||P0;const yy=Y0+t.f1*fh;
      if(Pn!==P){if(S.podRoof==="glass"){// 940: 포디움 위 유리 경사 지붕(바깥에서 안으로 3m 오름)
          const Mid=offsetRaw(P,(nx.d)*0.55);const rise=3.2;
          for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const L=Math.hypot(rise,nx.d*0.55)||1;const nn=[no[0]*rise/L,(nx.d*0.55)/L,no[1]*rise/L];
            const a=P[i],c=P[j],ma=Mid[i],mc=Mid[j];const Ld=Math.hypot(c[0]-a[0],c[1]-a[1]);const nb=Math.max(1,Math.round(Ld/BAYM));
            for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const L1=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];const A0=L1(a,c,t0),A1=L1(a,c,t1),B0=L1(ma,mc,t0),B1=L1(ma,mc,t1);
              const V=(p,y,fu,fv)=>{const uv=tileUV(TL.PYR,fu,fv);return [p[0],y,p[1],nn[0],nn[1],nn[2],uv[0],uv[1],1,0,0];};quad(F,V(A0,yy,0,0),V(A1,yy,1,0),V(B1,yy+rise,1,1),V(B0,yy+rise,0,1));}}
          flat(Tm,Mid.map(v=>v),yy+rise,TR.RF,0.9,[Pn]);ring(Tm,P,0.4,yy-0.5,yy+0.05,TR.LG);}
        else{ring(Tm,P,0.25,yy-0.4,yy+0.6,S.cap,yy+0.1);flat(Tm,P,yy+0.1,S.roofT,0.88,[Pn]);}}
      else if(S.bands!=null)ring(Tm,P,0.18,yy-0.15,yy+0.15,S.bands);}}
  const PT=polys[polys.length-1];
  // 층 띠
  if(S.bands!=null){for(const t of tiers)for(let f=Math.max(1,t.f0);f<t.f1;f++){const y=Y0+f*fh;ring(Tm,t.P,0.18,y-0.16,y+0.12,S.bands);}}
  // 붉은 기둥 띠(132): 모서리와 7m 마다
  if(S.pilaster!=null){for(let i=0;i<P0.length;i++){const a=P0[i],c=P0[(i+1)%P0.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nn=outN(a,c,P0);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);const nb=Math.max(1,Math.round(L/10.8));
    for(let k=0;k<nb;k++){const tt=k/nb;const q=[a[0]+(c[0]-a[0])*tt+nn[0]*0.2,a[1]+(c[1]-a[1])*tt+nn[1]*0.2];const g0=gh(q[0],q[1]);boxT(Tm,q,g0-0.3,0.55,yTop-g0+0.6,0.4,ry,S.pilaster,0.95);}}}
  // 꼭대기
  if(S.roof==="barrel"){flat(Tm,PT,yTop+0.25,TR.RF,0.86);ring(Tm,PT,0.1,yTop,yTop+0.6,TR.W,yTop+0.25);barrel(Tm,PT,yTop+0.5,S.roofT);}
  else if(S.roof==="hip"){hipRoof(Tm,PT,yTop,0.7,Math.min(5,Math.sqrt(Math.abs(area(PT)))*0.25),1.6,S.roofT);}
  else{const cap=S.eave?S.eave.h:0.9;
    if(S.eave){ring(Tm,PT,S.eave.d,yTop,yTop+S.eave.h,S.eave.r,yTop+0.2);}else ring(Tm,PT,0.12,yTop,yTop+cap,S.cap,yTop+0.25);
    flat(Tm,PT,yTop+0.25,S.garden?TR.LG:S.roofT,0.86);}
  let top=yTop+(S.roof==="hip"?1.6:S.roof==="barrel"?3.4:(S.eave?S.eave.h:0.9));
  // 옥탑, 실외기
  const area0=Math.abs(area(PT));
  if(S.kit&&S.roof!=="hip"&&area0>150){const le=longestEdge(PT);const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);let cx=0,cz=0;for(const v of PT){cx+=v[0];cz+=v[1];}cx/=PT.length;cz/=PT.length;
    if(pip(cx,cz,PT)&&edgeDist(cx,cz,PT)>4){const w=clamp(Math.sqrt(area0)*0.22,4,9);boxT(Tm,[cx,cz],yTop+0.25,w,3.2,w*0.7,ry,TR.W,0.97);boxT(Tm,[cx,cz],yTop+3.45,w+0.3,0.25,w*0.7+0.3,ry,TR.LG,1);top=Math.max(top,yTop+3.7);
      for(let k=0;k<4;k++){const t=0.2+k*0.18;const q=[le.a[0]+(le.c[0]-le.a[0])*t-le.n[0]*2.4,le.a[1]+(le.c[1]-le.a[1])*t-le.n[1]*2.4];if(pip(q[0],q[1],PT)&&edgeDist(q[0],q[1],PT)>1.2)boxT(Tm,q,yTop+0.25,1.3,1.1,0.9,ry,TR.LG,0.85);}}}
  // 유리 계단실: 가장 긴 변 가운데에서 0.8m 내밀고 지붕 위 한 층
  if(S.stair!=null){const le=longestEdge(P0);const t=S.stairAt||0.5;const m=[le.a[0]+(le.c[0]-le.a[0])*t+le.n[0]*0.4,le.a[1]+(le.c[1]-le.a[1])*t+le.n[1]*0.4];const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);
    const g0=Math.min(gh(m[0]+le.n[0],m[1]+le.n[1]),Y0)-0.5;const h=yTop+3.4-g0;boxF(F,Tm,m,g0,4.4,h,1.6,ry,S.stair,TR.W,fh);top=Math.max(top,yTop+3.75);}
  // 원통
  if(S.cyl){const k=S.cyl.corner%P0.length;const v=P0[k];let cx=0,cz=0;for(const q of P0){cx+=q[0];cz+=q[1];}cx/=P0.length;cz/=P0.length;const dx=v[0]-cx,dz=v[1]-cz,dl=Math.hypot(dx,dz)||1;
    const c=[v[0]-dx/dl*S.cyl.r*0.35,v[1]-dz/dl*S.cyl.r*0.35];const g0=Math.min(gh(c[0],c[1]),Y0)-0.5;cylinder(F,Tm,c,S.cyl.r,g0,yTop+(S.cyl.up||0)*fh,S.cyl.tile,TR.W);top=Math.max(top,yTop+(S.cyl.up||0)*fh+0.35);}
  // 출입 캐노피
  if(S.canopy){const e=edgeFacing(P0,[Math.cos(hashS(key)*6.28),Math.sin(hashS(key)*6.28)]);const le=S.canopy===1?longestEdge(P0):e;const m=[(le.a[0]+le.c[0])/2,(le.a[1]+le.c[1])/2];const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);
    const d=2.8,w=Math.min(8,le.L*0.4);const q=[m[0]+le.n[0]*d/2,m[1]+le.n[1]*d/2];boxT(Tm,q,Y0+3.2,w,0.35,d,ry,TR.W,1);
    for(const s of [-1,1]){const p=[m[0]+le.n[0]*(d-0.3)+Math.cos(ry)*s*(w/2-0.3),m[1]+le.n[1]*(d-0.3)+Math.sin(ry)*s*(w/2-0.3)];const g0=gh(p[0],p[1]);boxT(Tm,p,g0-0.2,0.25,Y0+3.2-g0+0.2,0.25,ry,TR.LG,0.95);}}
  // 941 노란 캐노피: 출입 앞 넓은 판 + 기울어진 다리 둘
  if(S.yCanopy){const le=longestEdge(P0);const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);const m=[le.a[0]+(le.c[0]-le.a[0])*0.3+le.n[0]*3.2,le.a[1]+(le.c[1]-le.a[1])*0.3+le.n[1]*3.2];
    boxT(Tm,m,Y0+3.6,9,0.45,6.4,ry,TR.YE,1);for(const s of [-1,1]){const p=[m[0]+Math.cos(ry)*s*2.2,m[1]+Math.sin(ry)*s*2.2];const g0=gh(p[0],p[1]);
      for(let k=0;k<4;k++){const tt=k/4;const q=[p[0]+Math.cos(ry)*s*tt*1.2,p[1]+Math.sin(ry)*s*tt*1.2];boxT(Tm,q,g0+(Y0+3.6-g0)*tt-0.1,0.5,(Y0+3.6-g0)/4+0.25,0.5,ry,TR.YE,0.95);}}}
  // 80-1 태양광 지붕: 지붕 위 1.6m, 2.6m 내밈, 윗면 태양광, 가는 기둥
  if(S.solar){const Q=offsetRaw(PT,-2.6);const yS=yTop+1.6;const ix=triangulate(Q);for(const [i,j,l] of ix){const V=v=>{const uv=tileUV(TL.SOL,((v[0]%BAYM)+BAYM)%BAYM/BAYM,((v[1]%FLM)+FLM)%FLM/FLM);return [v[0],yS+0.3,v[1],0,1,0,uv[0],uv[1],1,0,0];};tri(F,V(Q[i]),V(Q[j]),V(Q[l]));}
    ring(Tm,Q,0,yS,yS+0.3,TR.W);flat(Tm,Q,yS,TR.W,0.7,null,true);for(const v of PT){const q=[v[0]*0.85+b.c[0]*0.15,v[1]*0.85+b.c[1]*0.15];boxT(Tm,q,yTop+0.2,0.25,1.5,0.25,0,TR.W,0.9);}top=yS+0.3;}
  // 82 하늘마당: 옥상 정원(잔디, 텃밭 틀, 데크 길, 퍼걸러, 분홍 창고, 흰 물탱크)
  if(S.garden){const le=longestEdge(PT);const ry=Math.atan2(le.c[1]-le.a[1],le.c[0]-le.a[0]);const ux=[Math.cos(ry),Math.sin(ry)],nx=[-le.n[0],-le.n[1]];
    const I=inset(PT,1.2);if(I)flat(Tm,I,yTop+0.33,TR.GR,0.95);const o=[(le.a[0]+le.c[0])/2+nx[0]*4,(le.a[1]+le.c[1])/2+nx[1]*4];const at=(u,v)=>[o[0]+ux[0]*u+nx[0]*v,o[1]+ux[1]*u+nx[1]*v];
    let nG=0;for(let u=-le.L*0.35;u<le.L*0.25;u+=3.2)for(let v=0;v<12;v+=3.4){const q=at(u,v);if(!pip(q[0],q[1],PT)||edgeDist(q[0],q[1],PT)<2)continue;boxT(Tm,q,yTop+0.3,2.6,0.4,1.4,ry,TR.DK,0.95);boxT(Tm,q,yTop+0.7,2.4,0.04,1.2,ry,TR.SO,1);nG++;}
    for(let u=-le.L*0.35;u<le.L*0.3;u+=2){const q=at(u,-1.6);if(pip(q[0],q[1],PT))boxT(Tm,q,yTop+0.3,2,0.08,1.4,ry,TR.DK,1);}
    const pg=at(le.L*0.32,4);if(pip(pg[0],pg[1],PT)){for(const [du,dv] of [[-2,-1.8],[2,-1.8],[-2,1.8],[2,1.8]]){const q=at(le.L*0.32+du,4+dv);boxT(Tm,q,yTop+0.3,0.18,2.6,0.18,ry,TR.W,1);}
      for(let k=-2;k<=2;k++){const q=at(le.L*0.32+k,4);boxT(Tm,q,yTop+2.9,0.12,0.12,4,ry,TR.W,1);}boxT(Tm,at(le.L*0.32,2.2),yTop+2.8,4.4,0.12,0.12,ry,TR.W,1);boxT(Tm,at(le.L*0.32,5.8),yTop+2.8,4.4,0.12,0.12,ry,TR.W,1);}
    const sh=at(-le.L*0.42,8);if(pip(sh[0],sh[1],PT)){boxT(Tm,sh,yTop+0.3,4,2.8,3,ry,TR.PK,0.95);boxT(Tm,sh,yTop+3.1,4.3,0.15,3.3,ry,TR.W,1);}
    const tk=at(-le.L*0.3,10);if(pip(tk[0],tk[1],PT))boxT(Tm,tk,yTop+0.3,3.6,1.8,2.2,ry,TR.W,1);
    API.stats.garden={beds:nG};top=Math.max(top,yTop+3.1);}
  const geo=toGeo([[F,0],[Tm,1]]);
  const m=b.mesh;if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near!==m.geometry&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far!==m.geometry&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=[S.dorm?MFd:MF,MT];m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.zoneSouth=key;m.updateMatrixWorld(true);
  b.fl=nf;b.h=nf*fh;b.ground=gmin;b.top=top;b.H=top-gmin;if(b.labelS)b.labelS.position.y=b.top+5;
  return {key,dong:b.dong||"",fl:nf,low:-FMIN,walls:nW,tris:geo.attributes.position.count/3};}

/* ───────── 후문 수위실(144): 청기와 팔작지붕, 흰 기둥 넷, 아래 붉은 벽돌 + 창, '안내' 띠 ───────── */
function guardHouse(MF,MT){const LM=window.Landmarks2,s=LM&&LM.guardSpot;if(!s)return null;
  const F=Acc(),Tm=Acc();const c=[s.x,s.z],ry=s.ry,y=gh(s.x,s.z);const cs=Math.cos(ry),sn=Math.sin(ry);const L=(u,v)=>[c[0]+u*cs-v*sn,c[1]+u*sn+v*cs];
  const w=3.4,d=2.6,h=2.7;boxT(Tm,c,y-0.3,w+1.2,0.45,d+1.2,ry,TR.LG,0.95);
  const pts=[L(-w/2,-d/2),L(w/2,-d/2),L(w/2,d/2),L(-w/2,d/2)];walls(F,pts,y+0.15,0,1,h,()=>TL.HNK,{bay:BAYM});
  for(const [u,v] of [[-w/2-0.3,-d/2-0.3],[w/2+0.3,-d/2-0.3],[w/2+0.3,d/2+0.3],[-w/2-0.3,d/2+0.3]])boxT(Tm,L(u,v),y+0.15,0.42,h+0.25,0.42,ry,TR.CR,1);
  boxT(Tm,c,y+h+0.4,w+1.3,0.35,d+1.3,ry,TR.CR,1);boxT(Tm,L(0,-d/2-0.72),y+h+0.42,w+1.0,0.45,0.08,ry,TR.TE,1);
  // 팔작지붕: 처마선 → 용마루, 네 귀 살짝 들림
  const yE=y+h+0.75,yR=y+h+2.3,ew=w/2+1.3,ed=d/2+1.3,rw=w/2-0.2;const lift=0.35;
  const Pt=(u,v,yy)=>{const p=L(u,v);return [p[0],yy,p[1]];};
  const face=(a,b2,c2,d2,nrm)=>{const V=(p,fu,fv)=>{const uv=tileUV(TL.GIW,fu,fv);return [p[0],p[1],p[2],nrm[0],nrm[1],nrm[2],uv[0],uv[1],1,0,0];};quad(F,V(a,0,0),V(b2,1,0),V(c2,1,1),V(d2,0,1));};
  const nv=(u,v)=>{const l=Math.hypot(u,v,1)||1;return [(u*cs-v*sn)/l,1/l,(u*sn+v*cs)/l];};
  face(Pt(-ew,-ed,yE+lift),Pt(ew,-ed,yE+lift),Pt(rw,0,yR),Pt(-rw,0,yR),nv(0,-0.8));
  face(Pt(ew,ed,yE+lift),Pt(-ew,ed,yE+lift),Pt(-rw,0,yR),Pt(rw,0,yR),nv(0,0.8));
  {const V=(p,fu,fv,n)=>{const uv=tileUV(TL.GIW,fu,fv);return [p[0],p[1],p[2],n[0],n[1],n[2],uv[0],uv[1],1,0,0];};const n1=nv(-0.8,0),n2=nv(0.8,0);
    tri(F,V(Pt(-ew,ed,yE+lift),0,0,n1),V(Pt(-ew,-ed,yE+lift),1,0,n1),V(Pt(-rw,0,yR),0.5,1,n1));tri(F,V(Pt(ew,-ed,yE+lift),0,0,n2),V(Pt(ew,ed,yE+lift),1,0,n2),V(Pt(rw,0,yR),0.5,1,n2));}
  // 처마 밑면, 용마루, 절병통
  {const t=trimUV(TR.CR,0.5,0.5);const V=p=>[p[0],p[1],p[2],0,-1,0,t[0],t[1],0.65];quad(Tm,V(Pt(-ew,-ed,yE+lift-0.02)),V(Pt(ew,-ed,yE+lift-0.02)),V(Pt(ew,ed,yE+lift-0.02)),V(Pt(-ew,ed,yE+lift-0.02)));}
  boxT(Tm,c,yR-0.1,rw*2+0.3,0.3,0.4,ry,TR.TE,0.9);boxT(Tm,c,yR+0.2,0.35,0.5,0.35,ry,TR.TE,1);boxT(Tm,c,yR+0.7,0.18,0.35,0.18,ry,TR.TE,1);
  const mesh=new T.Mesh(toGeo([[F,0],[Tm,1]]),[MF,MT]);mesh.name="zs-guard144";mesh.castShadow=true;mesh.receiveShadow=true;G.scene.add(mesh);return mesh;}

function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;const t0=performance.now();
  const SZ=MOBILE?512:1024;const fa=facadeAtlas(SZ);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const mk=()=>{const m=new T.MeshStandardMaterial({color:"#ffffff",map:fa.map,roughness:1,metalness:1,roughnessMap:fa.rmt,metalnessMap:fa.rmt,vertexColors:true,emissive:0xffffff,emissiveMap:fa.em,emissiveIntensity:0,envMapIntensity:0.85});if(env())m.envMap=env();return m;};
  const MF=mk(),MFd=mk();
  const MT=new T.MeshLambertMaterial({color:"#ffffff",map:trimAtlas(MOBILE?128:256),vertexColors:true});
  if(window.NightLights&&NightLights.patch){try{NightLights.patch(MF,{kind:"lab",cells:[1,1],base:1,seed:31});NightLights.patch(MFd,{kind:"dorm",cells:[1,1],base:1,seed:57});}catch(e){}}
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){for(const m of [MF,MFd]){m.envMap=em;m.needsUpdate=true;}}});
  const done=[];const miss=[];
  for(const b of G.B){if(!API.owns(b))continue;const key=keyOf(b);try{const r=buildOne(b,key,MF,MFd,MT);if(r)done.push(r);else miss.push(key);}catch(e){console.warn("[ZoneSouth]",key,e);miss.push(key+":"+e.message);}}
  let guard=null;const tryGuard=(n)=>{if(guard||ONLY&&!ONLY.has("144"))return;const LM=window.Landmarks2;if(LM&&LM.guardSpot){try{guard=guardHouse(MF,MT);API.guard=guard;API.stats.guard=!!guard;}catch(e){console.warn("[ZoneSouth] 수위실",e);}}
    else if(n<120&&!(LM&&(LM.off||LM.ready&&!LM.guardSpot)))setTimeout(()=>tryGuard(n+1),500);};tryGuard(0);
  API.built=done;API.stats.n=done.length;API.stats.miss=miss;API.stats.tris=done.reduce((s,r)=>s+r.tris,0);API.stats.ms=Math.round(performance.now()-t0);API.stats.tex=SZ;
  const tick=()=>{try{const e=nightK(G)*1.15;MF.emissiveIntensity=e;MFd.emissiveIntensity=e;}catch(err){}};setInterval(tick,300);tick();
  API.mats=[MF,MFd,MT];API.ready=true;console.log("[ZoneSouth]",JSON.stringify({n:done.length,miss,tris:API.stats.tris,ms:API.stats.ms}));
  try{dispatchEvent(new CustomEvent("zonesouth:ready"));}catch(e){}}

(function wait(n){const g=window.__g;const BL=window.BUILDINGS;
  if(g&&g.B&&g.scene&&g.hAt&&g.camera&&(!BL||BL.off||BL.ready||n>300)){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("ZoneSouth",f,{dong:"950"}):f)(()=>{try{build();}catch(e){console.warn("[ZoneSouth]",e);API.error=String(e&&e.stack||e);API.ready=true;}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&!Roads.ready&&n<400)return setTimeout(()=>wait(n+1),100);go();}
  else if(n<1500)setTimeout(()=>wait(n+1),100);})(0);
})();
