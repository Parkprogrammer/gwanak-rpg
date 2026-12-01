/* trails.js — 관악산 등산 코스: 흙길, 돌계단, 나무 계단, 이정표, 길가 숲, 계곡물 (2026-11-29, 등산로 스레드)
   사용자: "등산 코스들도 나무 채우고 냇가 만들면서 예쁘게 채워. 관악산 등반 코스 인터넷에서 참고해"
   참고(위치와 특징만): 서울시 내 손안에 서울 '관악산 계곡 나들길'(관악산공원 입구에서 신림계곡 따라 호수공원 자하정까지 약 3.2km, 완만한 계곡길),
   관악구청 관악산 소개(호수공원 정자, 나무다리, 인공섬), '관악산 서울대코스'(공학관 쪽 출발, 계곡길 돌계단, 깔딱고개 지나 연주대).
   코스(campus.json OSM 길 그대로, 지도 범위 z 1824 까지):
   A 관악산 계곡길: 호수공원 동쪽 길(OSM 403) → 계곡 따라 남동(405) → 약수정(257) → 파고다쉼터(240, 273, 274) → 제4야영장 갈래(267), 능선 쪽(262, 263)
   B 서울대 공대 계곡길: 윗공대 계단길(254) → '서울대공대계곡길'(280, 281, 279, 깔딱고개 방향)
   C 자운암 능선길: 연구공원 뒤(247) → 자운암 돌계단(212) → '자운암능선'(214 서쪽 부분)
   - 길: 폭 2.3m 흙 리본(지형 높이 Roads.groundHeight), 가파르면 계단(A 통나무, B 돌, C 섞음), 아주 가파르면 로프 난간.
   - 이정표: 코스 시작, 끝, 350m 마다, 등산객 스탬프 자리(약수정, 파고다쉼터, 제4야영장, 자운암)에 나무 기둥 + 방향판(뾰족한 끝이 가리킴).
   - 숲: 길 양옆 2.4~11m 에 네 줄 엇갈림 활엽수(참나무, 느티, 단풍, 벚 조금), 길가 바위, 덤불. forest.js 텍스처 숲 지붕은 길과 물길을 따라 파낸다(Forest.carve).
   - 계곡물: 골짜기 바닥을 따라(K.traceStream: 길 옆을 가로질러 가장 낮은 곳) 얕은 물줄기(흐르는 잔물결), 물길 바닥 자갈, 물가 바위, 물속 돌,
     완만한 곳마다 작은 소(웅덩이), 길과 엇갈리는 곳은 돌다리(식물원 안은 나무다리). 식물원 옆 도림천 상류 물줄기(garden.js 가 길을 정함)도 여기서 그린다.
   - 흙길은 지형을 따르는 노면 텍스처를 쓰고, 계단·다리·이정표·물길 바닥은 구역별로 같은 아틀라스를 쓴다.
     나무, 바위는 64m 칸으로 나눠 카메라 둘레(데스크톱 320m, 휴대폰 170m)만 채운다. 휴대폰은 줄 수, 상한을 줄이고 나무 그림자 끔.
   ?trails=0 끄기. API: window.Trails = {ready, off, stats, courses, streams, root} */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
const API=window.Trails={ready:false,off:QS.get("trails")==="0",stats:{},courses:[],streams:[]};
if(API.off)return;
const COURSES=[
  {id:"A",ko:"관악산 계곡길",start:"관악산 호수공원",steps:"wood",
    ways:[[[-331,285],[-312,561]],[[-312,561],[-306,568]],[[-306,568],[-137,1088]],[[-137,1088],[-132,1098]],[[-132,1098],[-135,1146]],[[-135,1146],[-150,1161]],[[-150,1161],[-344,1458]],[[-344,1458],[-337,1470]],[[-337,1470],[-346,1557]],[[-346,1557],[-350,1596]],[[-350,1596],[-350,1609]],[[-350,1609],[-350,1616]],[[-350,1616],[-353,1665]],[[-353,1665],[-354,1678]],[[-354,1678],[-336,1777]],[[-336,1777],[-314,1834]]],
    branches:[[[-350,1616],[-181,1722]]]},
  {id:"B",ko:"서울대 공대 계곡길",start:"윗공대",steps:"stone",ways:[[[96,1288],[99,1548]],[[99,1548],[195,1763]],[[195,1763],[200,1772]],[[200,1772],[485,1856]]],branches:[]},
  {id:"C",ko:"자운암 능선길",start:"연구공원",steps:"mix",ways:[[[414,972],[267,1394]]],branches:[[[238,1380],[264,1394]]],ridge:true}];
const STAMPS=[["약수정 쉼터",/^약수정$/,[-342,1446]],["파고다쉼터",/^파고다쉼터$/,[-338,1617]],["관악산 제4야영장",/제4야영장/,[-267,1723]],["자운암",/^자운암$/,[278,1452]]];

const t0=performance.now();
function boot(){const G=window.__g,T=window.THREE,K=window.NatureKit,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!G.D||!T||!K)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&el<40000)return setTimeout(boot,400);
  if(!(window.ASSETS&&ASSETS.ready)&&el<45000)return setTimeout(boot,400);
  if(window.Garden&&!Garden.off&&!Garden.ready&&!Garden.error&&el<60000)return setTimeout(boot,400);
  const run=()=>{try{build(G,T,K);}catch(e){console.warn("[TRAILS]",e);API.error=String(e&&e.stack||e);API.ready=true;}};
  if(window.BuildQueue)BuildQueue.add("TRAILS",run,{x:-250,z:800});else run();}
setTimeout(boot,1100);

function build(G,T,K){const tb=performance.now();
const R=(window.Roads&&Roads.ready&&!Roads.off)?Roads:null;
const gH=(R&&R.groundHeight)?R.groundHeight:G.hAt;
const LOW=K.LOW,MOB=K.MOBILE,DET=LOW?0:1;
const rr=K.rng(4242017);
const [BX0,BZ0,BX1,BZ1]=G.D.bounds;
const inMap=(x,z)=>x>BX0+15&&x<BX1-15&&z>BZ0+15&&z<BZ1-15;
const bld=(x,z,p)=>!!(G.buildingAt&&G.buildingAt(x,z,p||0));
const paved=(x,z)=>!!R&&(R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z));
const GD=window.Garden&&Garden.ready?Garden:null;
const inGarden=(x,z,pad)=>!!(GD&&GD.inside&&GD.inside(x,z,pad));
const tr=K.tr;const add=K.add,box=K.box,rod=K.rod,quad=K.quad;const M4=new T.Matrix4();
const atlas=K.atlas(1024,1024);const W=K.Buf();
// Keep each step, bridge and sign intact in one tile, with bounds from its actual vertices.
const propTiles=new Map();
function propsAt(x,z){
  const key=Math.floor(x/256)+","+Math.floor(z/256);
  let buffer=propTiles.get(key);
  if(!buffer){buffer=K.Buf();propTiles.set(key,buffer);}
  return buffer;
}

/* 1) 코스 길 찾기 */
function findWay(a,b){let best=null;for(const r of G.D.r||[]){if(!r.p||r.p.length<2||!/footway|path|steps|track/.test(r.t))continue;const f=r.p[0],l=r.p[r.p.length-1];
  const d1=Math.hypot(f[0]-a[0],f[1]-a[1])+Math.hypot(l[0]-b[0],l[1]-b[1]),d2=Math.hypot(f[0]-b[0],f[1]-b[1])+Math.hypot(l[0]-a[0],l[1]-a[1]);const d=Math.min(d1,d2);
  if(d<5&&(!best||d<best[0]))best=[d,d1<=d2?r.p.map(p=>[p[0],p[1]]):r.p.map(p=>[p[0],p[1]]).reverse(),r.t];}return best?{p:best[1],t:best[2]}:null;}
// 자운암능선(214)은 서쪽 부분만
function ridgeWay(){const r=(G.D.r||[]).find(r=>r.n==="자운암능선");if(!r)return null;const p=r.p.filter(q=>q[0]<=640).map(q=>[q[0],q[1]]);return p.length>3?{p:p[0][0]>p[p.length-1][0]?p:p.reverse(),t:"path"}:null;}
const clip=P_=>{const out=[];let run=[];for(const q of P_){if(inMap(q[0],q[1]))run.push(q);else{if(run.length>1)out.push(run);run=[];}}if(run.length>1)out.push(run);return out;};
const LINES=[];// 모든 코스 선(트리 비움, 거리 판단)
for(const C of COURSES){C.lines=[];C.chain=[];
  for(const [a,b] of C.ways){const w=findWay(a,b);if(!w){C.miss=(C.miss||0)+1;continue;}for(const q of clip(w.p)){C.lines.push({p:q,t:w.t});LINES.push(q);}
    // 사슬(이정표 거리용): 앞 끝과 이어지게
    const q=w.p.filter(p=>inMap(p[0],p[1]));if(q.length<2)continue;if(C.chain.length){const e=C.chain[C.chain.length-1];if(Math.hypot(q[q.length-1][0]-e[0],q[q.length-1][1]-e[1])<Math.hypot(q[0][0]-e[0],q[0][1]-e[1]))q.reverse();}for(const p of q)C.chain.push(p);}
  if(C.ridge){const w=ridgeWay();if(w){for(const q of clip(w.p)){C.lines.push({p:q,t:"path"});LINES.push(q);}C.ridgeLine=w.p;}}
  for(const [a,b] of C.branches){const w=findWay(a,b);if(!w)continue;for(const q of clip(w.p)){C.lines.push({p:q,t:w.t,branch:1});LINES.push(q);}}}
API.paths=LINES;
const TH=K.segHash(LINES,10);const trailDist=(x,z)=>TH.dist(x,z);

/* 2) 계곡물 */
const STREAMS=[];
const sCost=(own)=>(x,z)=>(bld(x,z,2.5)||paved(x,z)?60:0)+(inGarden(x,z,1)?40:0)+(!inMap(x,z)?90:0)+(trailDist(x,z)<2.4?6:0);
function lineOf(C,a,b){const w=findWay(a,b);return w?w.p:null;}
{// A: 405 계곡(위 → 아래) + 403 남쪽 끝(호수공원 남쪽 물가까지)
  const w405=lineOf(COURSES[0],[-306,568],[-137,1088]),w403=lineOf(COURSES[0],[-331,285],[-312,561]);
  if(w405&&w403){const g=w405.slice().reverse();const tail=w403.slice().reverse().filter(p=>p[1]>452);for(const p of tail)g.push(p);g.push([-323,447]);
    STREAMS.push({id:"A1",ko:"신림계곡",guide:g,pts:K.traceStream(g,{gH,maxOff:22,minOff:3.5,step:4,cost:sCost()})});}
  const w257=lineOf(COURSES[0],[-150,1161],[-344,1458]);if(w257)STREAMS.push({id:"A2",ko:"약수정 계곡",guide:w257,pts:K.traceStream(w257,{gH,maxOff:22,minOff:3.5,step:4,cost:sCost()})});
  const w280=lineOf(COURSES[1],[99,1548],[195,1763]);if(w280)STREAMS.push({id:"B1",ko:"공대 계곡",guide:w280,pts:K.traceStream(w280,{gH,maxOff:20,minOff:3.5,step:4,cost:sCost()})});
  if(GD&&GD.stream&&GD.stream.length>4)STREAMS.push({id:"S1",ko:"도림천 상류",pts:GD.stream,garden:true});}
for(const s of STREAMS){const P_=s.pts;let L=0;s.S=K.resample(P_,1.4);L=s.S.length?s.S[s.S.length-1].s:0;s.len=L;
  const h0=gH(P_[0][0],P_[0][1]),h1=gH(P_[P_.length-1][0],P_[P_.length-1][1]);s.down=h0>=h1?1:-1;s.drop=+Math.abs(h0-h1).toFixed(1);}
const SH=K.segHash(STREAMS.map(s=>s.pts),8);const streamDist=(x,z)=>SH.dist(x,z);
API.streams=STREAMS.map(s=>({id:s.id,ko:s.ko,len:Math.round(s.len),drop:s.drop,start:s.pts[0].map(v=>+v.toFixed(1)),end:s.pts[s.pts.length-1].map(v=>+v.toFixed(1))}));

/* 3) 길 리본, 계단, 로프 난간 */
const soil={positions:[],uv:[],indices:[]};
let nSteps=0,nRope=0;
for(const C of COURSES){C.lines.forEach((Ln,li)=>{const S=K.resample(Ln.p,1.0);if(S.length<2)return;const h=Ln.branch?1.0:1.18,lift=0.06+(li%5)*0.004;
  const Y=S.map(s=>gH(s.x,s.z));
  for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1];if(paved(a.x,a.z)&&paved(b.x,b.z))continue;const ja=1+0.14*Math.sin(a.s*0.5+li),jb=1+0.14*Math.sin(b.s*0.5+li);
    const A=[a.x-a.tz*h*ja,0,a.z+a.tx*h*ja],B=[a.x+a.tz*h*ja,0,a.z-a.tx*h*ja],Cq=[b.x+b.tz*h*jb,0,b.z-b.tx*h*jb],Dq=[b.x-b.tz*h*jb,0,b.z+b.tx*h*jb];for(const q of [A,B,Cq,Dq])q[1]=gH(q[0],q[2])+lift;
    const first=soil.positions.length/3;
    soil.positions.push(...A,...Dq,...Cq,...B);
    soil.uv.push(-h*ja/3.2,a.s/3.2,-h*jb/3.2,b.s/3.2,h*jb/3.2,b.s/3.2,h*ja/3.2,a.s/3.2);
    // At a tight hairpin an inside edge can fold back across the next section.
    const ring=[A,Dq,Cq,B];
    for(let j=1;j<=2;j++){
      const mid=ring[j],end=ring[j+1],up=(mid[2]-A[2])*(end[0]-A[0])-(mid[0]-A[0])*(end[2]-A[2]);
      if(up<0)soil.indices.push(first,first+j+1,first+j);
      else soil.indices.push(first,first+j,first+j+1);
    }}
  // 계단: 4m 창 기울기 > 0.16 이면 0.22m 오를 때마다 한 칸
  let acc=0,lastY=Y[0],ropePrev=null,ropeLast=-9;
  for(let i=1;i<S.length;i++){const s=S[i];const i0=Math.max(0,i-2),i1=Math.min(S.length-1,i+2);const gr=Math.abs(Y[i1]-Y[i0])/Math.max(0.5,S[i1].s-S[i0].s);
    if(paved(s.x,s.z)){lastY=Y[i];continue;}
    const P=propsAt(s.x,s.z);
    if(gr>0.16){acc=Math.abs(Y[i]-lastY);if(acc>=0.22){lastY=Y[i];const stone=C.steps==="stone"||(C.steps==="mix"&&gr>0.3)||(C.steps==="wood"&&gr>0.42);const ry=Math.atan2(s.tx,s.tz);// 길 가로 방향이 로컬 x
          const y=gH(s.x,s.z);if(stone){box(P,s.x,y+0.02,s.z,h*2+0.1,0.24,0.5,ry,[0.56+rr()*0.06,0.55+rr()*0.06,0.51+rr()*0.05]);}
          else{rod(P,[s.x-s.tz*h,y+0.06,s.z+s.tx*h],[s.x+s.tz*h,y+0.06,s.z-s.tx*h],0.085,"#6a4b31");for(const sd of [-1,1])rod(P,[s.x+s.tz*h*sd*1.02,y-0.1,s.z-s.tx*h*sd*1.02],[s.x+s.tz*h*sd*1.02,y+0.18,s.z-s.tx*h*sd*1.02],0.04,"#5a3f2a");}
          nSteps++;}}else lastY=Y[i];
    // 로프 난간: 기울기 > 0.3 인 곳 왼쪽, 2.5m 마다
    if(gr>0.3&&s.s-ropeLast>=2.5){ropeLast=s.s;const x=s.x-s.tz*(h+0.35),z=s.z+s.tx*(h+0.35),y=gH(x,z);rod(P,[x,y-0.2,z],[x,y+0.95,z],0.045,"#7a5a3c");const top=[x,y+0.85,z];
      if(ropePrev&&Math.hypot(ropePrev[0]-x,ropePrev[2]-z)<3.4){const mid=[(ropePrev[0]+x)/2,(ropePrev[1]+top[1])/2-0.08,(ropePrev[2]+z)/2];rod(P,ropePrev,mid,0.02,"#c9b48a");rod(P,mid,top,0.02,"#c9b48a");nRope++;}ropePrev=top;}
    else if(gr<=0.3&&s.s-ropeLast>3)ropePrev=null;}});}

/* 4) 물: 물줄기 리본, 물길 바닥, 소, 다리 */
const ROCKS=[],TREES=[];
const rockAt=(x,z,s,col,sink,sq)=>{ROCKS.push({x,z,y:gH(x,z)-(sink==null?0.15:sink)*s,s:[s*(0.9+rr()*0.5),s*(sq||1)*(0.55+rr()*0.4),s*(0.8+rr()*0.4)],r:rr()*6.28,c:col});};
const GREY=()=>{const k=0.42+rr()*0.16;return [k*1.02,k,k*0.94];};
let nPools=0,nBridges=0;const POOLS=[];
for(const st of STREAMS){const S=st.S;if(S.length<3)continue;const halfW=i=>0.7+0.35*Math.sin(S[i].s*0.08+st.id.length)+0.2*Math.sin(S[i].s*0.31);
  // 소 자리: 60m 마다 기울기가 가장 낮은 곳
  const poolAt=new Set();for(let s0=25;s0<st.len-20;s0+=58){let best=null;for(let i=0;i<S.length;i++){if(S[i].s<s0||S[i].s>s0+40)continue;const j=Math.min(S.length-1,i+3),k=Math.max(0,i-3);const g=Math.abs(gH(S[j].x,S[j].z)-gH(S[k].x,S[k].z));if(trailDist(S[i].x,S[i].z)<4.5||paved(S[i].x,S[i].z))continue;if(!best||g<best[0])best=[g,i];}
    if(best&&best[0]<1.6){poolAt.add(best[1]);}}
  for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1];const skip=paved(a.x,a.z)||paved(b.x,b.z)||bld(a.x,a.z,0.3)||bld(b.x,b.z,0.3)||(!st.garden&&(inGarden(a.x,a.z,0)));if(skip)continue;
    const wa=halfW(i),wb=halfW(i+1);const L=[[a.x-a.tz*wa,a.z+a.tx*wa],[a.x+a.tz*wa,a.z-a.tx*wa],[b.x+b.tz*wb,b.z-b.tx*wb],[b.x-b.tz*wb,b.z+b.tx*wb]];
    const v0=a.s/5,v1=b.s/5;const pts=L.map(q=>[q[0],gH(q[0],q[1])+0.08,q[1]]);
    // 물(위로 보이게 감김 순서): uv 는 흐름 방향
    const tri=[[0,1,2],[0,2,3]],uvs=[[0,v0],[1,v0],[1,v1],[0,v1]];for(const t of tri){const p0=pts[t[0]],p1=pts[t[1]],p2=pts[t[2]];const cr=(p1[0]-p0[0])*(p2[2]-p0[2])-(p1[2]-p0[2])*(p2[0]-p0[0]);const ord=cr<0?t:[t[0],t[2],t[1]];
      for(const k of ord){const q=pts[k];W.p.push(q[0],q[1],q[2]);W.n.push(0,1,0);W.c.push(1,1,1);W.u.push(uvs[k][0]*0.6,uvs[k][1]*st.down);W.l.push(0);}}
    // 물길 바닥(젖은 자갈): 더 넓게
    const wa2=wa+0.55,wb2=wb+0.55;const Bq=[[a.x-a.tz*wa2,a.z+a.tx*wa2],[a.x+a.tz*wa2,a.z-a.tx*wa2],[b.x+b.tz*wb2,b.z-b.tx*wb2],[b.x-b.tz*wb2,b.z+b.tx*wb2]].map(q=>[q[0],gH(q[0],q[1])+0.045,q[1]]);
    const k=0.85+0.15*Math.sin(a.s*0.9);quad(propsAt(a.x,a.z),Bq[0],Bq[1],Bq[2],Bq[3],[[0.33*k,0.31*k,0.27*k],[0.36*k,0.34*k,0.3*k],[0.33*k,0.31*k,0.27*k],[0.3*k,0.29*k,0.26*k]]);
    // 물가 바위, 물속 돌
    if(rr()<(LOW?0.35:0.6)){const sd=rr()<0.5?-1:1,o=wa+0.4+rr()*0.9;const x=a.x+(-a.tz)*o*sd,z=a.z+a.tx*o*sd;if(trailDist(x,z)>1.6)rockAt(x,z,0.45+rr()*0.75,GREY(),0.2);}
    if(rr()<(LOW?0.12:0.25)){const o=(rr()-0.5)*wa*1.4;rockAt(a.x-a.tz*o,a.z+a.tx*o,0.25+rr()*0.3,GREY(),0.25,0.7);}
    if(poolAt.has(i)){// 소: 둥근 물 + 돌 테
      const R0=1.9+rr()*1.1,ring=[];for(let k2=0;k2<18;k2++){const an=k2/18*Math.PI*2,kk=1+0.15*Math.sin(an*3+i);ring.push([a.x+Math.cos(an)*R0*kk,a.z+Math.sin(an)*R0*kk*0.85]);}
      let hi=-1e9;for(const q of ring)hi=Math.max(hi,gH(q[0],q[1]));hi=Math.max(hi,gH(a.x,a.z));const yy=Math.min(hi,gH(a.x,a.z)+0.7)+0.06;
      const c=ring.map(q=>new T.Vector2(q[0],q[1])),tri2=T.ShapeUtils.triangulateShape(c,[]);for(const t of tri2){const q3=t.map(k3=>ring[k3]);const cr=(q3[1][0]-q3[0][0])*(q3[2][1]-q3[0][1])-(q3[1][1]-q3[0][1])*(q3[2][0]-q3[0][0]);const o3=cr<0?q3:[q3[0],q3[2],q3[1]];
        for(const q of o3){W.p.push(q[0],yy,q[1]);W.n.push(0,1,0);W.c.push(0.85,0.92,0.95);W.u.push(q[0]*0.15,q[1]*0.15);W.l.push(0);}}
      for(let k2=0;k2<ring.length;k2++){if(k2%3===1)continue;const q=ring[k2];rockAt(q[0],q[1],0.55+rr()*0.5,GREY(),0.18);}
      POOLS.push([+a.x.toFixed(1),+a.z.toFixed(1)]);nPools++;}}
  // 다리: 물줄기와 길(코스 길, 식물원 길)이 엇갈리는 곳
  const paths=[...LINES.map(p=>({p,garden:false})),...((GD&&GD.paths)||[]).map(p=>({p,garden:true}))];
  for(const pa of paths){for(const X of K.crossings(st.pts,pa.p)){if(paved(X.x,X.z))continue;nBridges++;const P=propsAt(X.x,X.z);const tx=X.btx,tz=X.btz,nx=-tz,nz=tx;const half=1.0,len=3.2;
    const y=Math.max(gH(X.x-tx*len/2,X.z-tz*len/2),gH(X.x+tx*len/2,X.z+tz*len/2),gH(X.x,X.z))+0.22;const ry=Math.atan2(-tz,tx);
    if(pa.garden){// 나무다리: 판 + 난간
      box(P,X.x,y,X.z,len+0.6,0.14,half*2,ry,"#8a6440");for(let t=-len/2;t<=len/2;t+=0.3)box(P,X.x+tx*t,y+0.08,X.z+tz*t,0.24,0.03,half*2+0.04,ry,"#a37a50");
      for(const sd of [-1,1]){const ax=X.x-tx*len/2+nx*half*sd,az=X.z-tz*len/2+nz*half*sd,bx=X.x+tx*len/2+nx*half*sd,bz=X.z+tz*len/2+nz*half*sd;rod(P,[ax,y,az],[ax,y+0.9,az],0.05,"#6b4a30",true);rod(P,[bx,y,bz],[bx,y+0.9,bz],0.05,"#6b4a30",true);
        const mx=(ax+bx)/2,mz=(az+bz)/2;rod(P,[ax,y+0.85,az],[mx,y+0.95,mz],0.04,"#6b4a30",true);rod(P,[mx,y+0.95,mz],[bx,y+0.85,bz],0.04,"#6b4a30",true);}}
    else{// 돌다리: 넓적돌 셋 + 받침돌
      for(const o of [-0.62,0,0.62]){const k=0.9+rr()*0.15;box(P,X.x+nx*o,y-0.04+rr()*0.03,X.z+nz*o,len+0.3,0.22,0.58,ry+(rr()-0.5)*0.05,[0.6*k,0.58*k,0.54*k]);}
      for(const sd of [-1,1])rockAt(X.x+tx*sd*(len/2+0.2),X.z+tz*sd*(len/2+0.2),0.9,GREY(),0.35,0.8);}}}}

/* 5) 이정표 */
function drawSign(lines,bg){return atlas.draw(256,64,(g,x,y,w,h)=>{g.fillStyle=bg||"#5b3e27";g.fillRect(x,y,w,h);g.strokeStyle="rgba(255,240,210,0.6)";g.lineWidth=3;g.strokeRect(x+3,y+3,w-6,h-6);K.text(g,lines,x+6,y+4,w-12,h-8,{c:"#fff4dc"});});}
function arrowBoard(P,x,y,z,dirx,dirz,uv,len){// 판: 로컬 +x 가 가리키는 방향, 끝을 뾰족하게
  const ry=Math.atan2(-dirz,dirx);M4.makeRotationY(ry);M4.setPosition(x+dirx*len/2,y,z+dirz*len/2);M4.scale(new T.Vector3(len,0.3,0.05));add(P,new T.BoxGeometry(1,1,1),M4,"#ffffff",uv);
  const g=new T.CylinderGeometry(0.21,0.21,0.05,3,1);g.rotateX(Math.PI/2);M4.makeRotationY(ry);M4.setPosition(x+dirx*(len+0.06),y,z+dirz*(len+0.06));add(P,g,M4,"#5b3e27");g.dispose();}
let nSigns=0;const SIGNS=[];
function signpost(x,z,up,down){const P=propsAt(x,z),y=gH(x,z);box(P,x,y+1.1,z,0.13,2.4,0.13,0,"#6b4a30");box(P,x,y+2.33,z,0.18,0.06,0.18,0,"#4a3220");
  if(up)arrowBoard(P,x,y+2.0,z,up.dx,up.dz,drawSign([up.t]),1.25);if(down)arrowBoard(P,x,y+1.6,z,down.dx,down.dz,drawSign([down.t]),1.25);nSigns++;SIGNS.push([+x.toFixed(1),+z.toFixed(1)]);}
for(const C of COURSES){const S=K.resample(C.chain,2);if(S.length<4)continue;const Y=S.map(s=>gH(s.x,s.z));const upDir=Y[Y.length-1]>Y[0]?1:-1;
  const topName=C.id==="C"?"자운암 능선":"연주대 방면";
  for(let i=0;i<S.length;i+=175){const s=S[Math.min(i,S.length-1)];const j=Math.min(S.length-1,i+3),k=Math.max(0,i-3);let tx=S[j].x-S[k].x,tz=S[j].z-S[k].z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
    const off=1.9;const x=s.x-tz*off,z=s.z+tx*off;if(paved(x,z)||bld(x,z,0.5)||streamDist(x,z)<1.5)continue;
    const dist=upDir>0?s.s:(S[S.length-1].s-s.s);const ud={dx:tx*upDir,dz:tz*upDir},dd={dx:-tx*upDir,dz:-tz*upDir};
    signpost(x,z,Object.assign(ud,{t:tr(topName)}),i===0?null:Object.assign(dd,{t:tr(C.start)+" "+(dist/1000).toFixed(1)+"km"}));}
  // 코스 시작 큰 안내판
  {const s=upDir>0?S[0]:S[S.length-1],n=upDir>0?S[3]:S[S.length-4];let tx=n.x-s.x,tz=n.z-s.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const x=s.x+tz*2.6,z=s.z-tx*2.6;
    if(!paved(x,z)&&!bld(x,z,0.5)){const P=propsAt(x,z),y=gH(x,z),face=Math.atan2(-tx,-tz);const uv=atlas.draw(300,170,(g,X,Y0,w,h)=>{g.fillStyle="#2f4a2a";g.fillRect(X,Y0,w,h);g.fillStyle="#7a5434";g.fillRect(X,Y0,w,40);
        K.text(g,[{t:tr("관악산 등산로"),c:"#fff2d0"}],X,Y0,w,40);K.text(g,[tr(C.ko),{t:tr("산불 조심, 정해진 길로 다녀요"),k:0.42,w:"500",c:"#dfe8c8"}],X+6,Y0+48,w-12,h-56);});
      const ry=Math.atan2(tx,tz);for(const sd of [-1,1])box(P,x+Math.cos(ry)*0.75*sd,y+0.9,z-Math.sin(ry)*0.75*sd,0.14,1.8,0.14,ry,"#5a3f2a");
      M4.makeRotationY(ry);M4.setPosition(x,y+1.45,z);M4.scale(new T.Vector3(1.6,0.9,0.07));add(P,new T.BoxGeometry(1,1,1),M4,"#ffffff",uv);
      box(P,x,y+1.98,z,1.9,0.1,0.4,ry,"#4a3220");C.head=[+x.toFixed(1),+z.toFixed(1)];}}}
// 스탬프 자리 말뚝
const STAMPAT=[];for(const [name,re,fb] of STAMPS){const poi=(G.poiBy&&G.poiBy(re))||null;const c=poi?poi.c:fb;let best=null;for(const L of LINES)for(const p of K.resample(L,2)){const d=Math.hypot(p.x-c[0],p.z-c[1]);if(!best||d<best[0])best=[d,p];}
  if(!best||best[0]>60)continue;const p=best[1];const x=p.x-p.tz*2.2,z=p.z+p.tx*2.2;if(paved(x,z))continue;const P=propsAt(x,z),y=gH(x,z);
  const uv=atlas.draw(220,90,(g,X,Y0,w,h)=>{g.fillStyle="#7a2f22";g.fillRect(X,Y0,w,h);g.strokeStyle="#f3d9a4";g.lineWidth=4;g.strokeRect(X+4,Y0+4,w-8,h-8);K.text(g,[tr(name),{t:tr("등산 스탬프"),k:0.45,w:"500",c:"#f3d9a4"}],X+6,Y0+6,w-12,h-12);});
  const ry=Math.atan2(p.tx,p.tz);box(P,x,y+0.7,z,0.16,1.4,0.16,0,"#5a3f2a");M4.makeRotationY(ry);M4.setPosition(x,y+1.45,z);M4.scale(new T.Vector3(0.9,0.38,0.06));add(P,new T.BoxGeometry(1,1,1),M4,"#ffffff",uv);
  STAMPAT.push({name,at:[+x.toFixed(1),+z.toFixed(1)],fromPoi:+best[0].toFixed(1)});}

/* 6) 길가 숲, 바위, 덤불 */
const ROWS=LOW?[[2.6,0.85],[5.4,0.75],[8.6,0.6]]:[[2.4,0.88],[4.8,0.82],[7.6,0.72],[10.8,0.6]];
const KINDS=["oak","oak","oak","zelkova","zelkova","maple","oak","maple","ginkgo","oak","zelkova","cherry"];
const SHRUB=()=>{const k=rr();return k<0.75?[0.24+rr()*0.06,0.36+rr()*0.08,0.18+rr()*0.05]:[0.36,0.42,0.22];};
for(const C of COURSES)C.lines.forEach((Ln,li)=>{const S=K.resample(Ln.p,3.1);for(const s of S){for(const sd of [-1,1])for(const [o0,pr] of ROWS){if(rr()>pr)continue;const o=o0+(rr()-0.5)*1.4,j=(rr()-0.5)*2.2;
      const x=s.x-s.tz*o*sd+s.tx*j,z=s.z+s.tx*o*sd+s.tz*j;if(!inMap(x,z))continue;if(trailDist(x,z)<1.9||streamDist(x,z)<2.2)continue;if(paved(x,z)||(R&&R.blocked&&R.blocked(x,z,1))||bld(x,z,2.2)||inGarden(x,z,2))continue;
      const kind=KINDS[Math.floor(rr()*KINDS.length)];const sc=0.75+rr()*0.5;TREES.push({x,z,s:sc,kind,r:rr()*6.28,v:rr()<0.35?1:0});}
    // 길가 바위, 덤불
    if(rr()<0.32){const sd=rr()<0.5?-1:1,o=1.6+rr()*1.2;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;if(trailDist(x,z)>1.3&&!paved(x,z)&&!bld(x,z,0.5)&&!inGarden(x,z,0))rockAt(x,z,0.35+rr()*0.6,GREY(),0.2);}
    if(rr()<(LOW?0.12:0.22)){const sd=rr()<0.5?-1:1,o=5+rr()*7;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;if(trailDist(x,z)>3&&!paved(x,z)&&!bld(x,z,1)&&!inGarden(x,z,0)&&streamDist(x,z)>1.5)rockAt(x,z,1.0+rr()*1.4,GREY(),0.35);}
    if(rr()<(LOW?0.35:0.6)){const sd=rr()<0.5?-1:1,o=1.7+rr()*2.8;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;if(trailDist(x,z)>1.4&&streamDist(x,z)>1.6&&!paved(x,z)&&!bld(x,z,0.5)&&!inGarden(x,z,0)){const sc=0.7+rr()*0.8;ROCKS.push({x,z,y:gH(x,z)-0.08,s:[sc*1.1,sc*0.9,sc],r:rr()*6.28,c:SHRUB(),shrub:1});}}}});
// 물가에도 나무 몇 줄(계곡 그늘)
for(const st of STREAMS){if(st.garden)continue;for(const s of K.resample(st.pts,4)){for(const sd of [-1,1]){if(rr()>0.7)continue;const o=2.6+rr()*4;const x=s.x-s.tz*o*sd,z=s.z+s.tx*o*sd;
  if(!inMap(x,z)||trailDist(x,z)<1.9||streamDist(x,z)<2.2||paved(x,z)||bld(x,z,2)||inGarden(x,z,2))continue;TREES.push({x,z,s:0.8+rr()*0.45,kind:rr()<0.3?"zelkova":"oak",r:rr()*6.28,v:rr()<0.4?1:0});}}}

/* 7) 메시 */
const root=new T.Group();root.name="trails";
let soilGeo;
if(R?.fitTrailGeometry){
  soilGeo=R.fitTrailGeometry(batch=>{
    for(let i=0;i<soil.uv.length/2;i++)batch.v(soil.positions[3*i],soil.positions[3*i+1],soil.positions[3*i+2],
      0,1,0,soil.uv[2*i],soil.uv[2*i+1],1,1,1);
    batch.i=soil.indices;
  });
  soilGeo.deleteAttribute("color");
}else{
  soilGeo=new T.BufferGeometry();
  soilGeo.setAttribute("position",new T.Float32BufferAttribute(soil.positions,3));
  soilGeo.setAttribute("uv",new T.Float32BufferAttribute(soil.uv,2));
  soilGeo.setIndex(soil.indices);
}
soilGeo.computeVertexNormals();
const earth=new T.Mesh(soilGeo,new T.MeshLambertMaterial({map:K.trailSoilTexture(G.renderer)}));
earth.name="trails-soil";earth.receiveShadow=true;earth.matrixAutoUpdate=false;root.add(earth);
const mProps=K.propsMat(atlas.finish());
let propsVerts=0;
for(const buffer of propTiles.values()){
  if(!buffer.p.length)continue;
  const props=new T.Mesh(K.geo(buffer),mProps);
  props.name="trails-props";props.receiveShadow=true;props.matrixAutoUpdate=false;
  props.userData.__pfDone=1; // Terrain-aligned batches are already placed, including short sections at tile edges.
  root.add(props);propsVerts+=props.geometry.attributes.position.count;
}
propTiles.clear();
const mWater=K.streamMat();const water=new T.Mesh(K.geo(W),mWater);water.name="trails-water";water.matrixAutoUpdate=false;water.renderOrder=2;root.add(water);
{let lt=performance.now();water.onBeforeRender=()=>{const n=performance.now(),dt=Math.min(0.1,(n-lt)/1000);lt=n;mWater.userData.rip.offset.y-=dt*0.35;mWater.userData.rip.offset.x+=dt*0.01;};}
const mLeaf=K.leafMat({flatShading:true});
const C1=new T.Color(),tc=K.rng(99);
const treeItems=TREES.map(t=>{const y=gH(t.x,t.z)-0.1;const c=K.treeColor(t.kind,tc,C1);return {x:t.x,z:t.z,kind:t.kind,m:K.mat(t.x,y,t.z,t.r,t.s,t.s*(0.9+rr()*0.25),t.s),c:[c.r,c.g,c.b]};});
const rockItems=ROCKS.map(t=>({x:t.x,z:t.z,shrub:t.shrub,m:K.mat(t.x,t.y,t.z,t.r,t.s[0],t.s[1],t.s[2],(rr()-0.5)*0.4,(rr()-0.5)*0.4),c:t.c}));
const TCAP=MOB?800:(LOW?1300:2000),RCAP=MOB?800:2000,TRAD=MOB?170:300,RRAD=MOB?130:220;
const imT=new T.InstancedMesh(WoodlandTrees.geometry("broad",6.8,5),WoodlandTrees.material("broad"),TCAP);imT.name="trails-trees";imT.castShadow=!LOW;imT.receiveShadow=true;imT.frustumCulled=false;imT.count=0;
const imR=new T.InstancedMesh(K.rockGeo(0),mLeaf,RCAP);imR.name="trails-rocks";imR.receiveShadow=true;imR.castShadow=false;imR.frustumCulled=false;imR.count=0;
imT.setColorAt(0,C1.set(1,1,1));imR.setColorAt(0,C1.set(1,1,1));
for(const im of [imT,imR]){im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.userData.trails=1;root.add(im);}
// Keep the photographed engineering entrance paving clear, including the tree crowns.
const outsideEntrance=(item,pad)=>!window.EngTowers?.inDoorWalk?.(item.x,item.z,pad);
const CIT=K.cellInstancer(imT,treeItems.filter(t=>outsideEntrance(t,2)),TRAD);
const CIR=K.cellInstancer(imR,rockItems.filter(t=>outsideEntrance(t,.5)),RRAD);
G.scene.add(root);API.root=root;
// 숲 지붕 파내기(길 5.5m, 물 4.5m)
try{if(window.Forest&&Forest.carve){const L=[];for(const p of LINES)for(const q of K.resample(p,6))L.push([q.x,q.z,5.5]);for(const st of STREAMS)for(const q of K.resample(st.pts,6))L.push([q.x,q.z,4.5]);Forest.carve(L);API.stats.carved=L.length;}}catch(e){}
// 코스 상자(멀면 전체 숨김)
let bb=[1e9,1e9,-1e9,-1e9];for(const p of LINES)for(const q of p){bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.min(bb[1],q[1]);bb[2]=Math.max(bb[2],q[0]);bb[3]=Math.max(bb[3],q[1]);}
let lastSea=K.season();
const tick=()=>{const c=G.camera;if(!c)return;const x=c.position.x,z=c.position.z;const dx=Math.max(bb[0]-x,0,x-bb[2]),dz=Math.max(bb[1]-z,0,z-bb[3]);root.visible=Math.hypot(dx,dz)<(MOB?500:800);if(!root.visible)return;
  const s=K.season();if(s!==lastSea){lastSea=s;const r=K.rng(99);CIT.recolor(it=>{const c2=K.treeColor(it.kind,r,C1);it.c=[c2.r,c2.g,c2.b];});}
  CIT.fill(x,z);CIR.fill(x,z);};
tick();API._tick=setInterval(tick,450);
API.courses=COURSES.map(C=>({id:C.id,ko:C.ko,lines:C.lines.length,len:Math.round(C.chain.reduce((a,p,i)=>i?a+Math.hypot(p[0]-C.chain[i-1][0],p[1]-C.chain[i-1][1]):0,0)),miss:C.miss||0,head:C.head||null}));
API.stats=Object.assign(API.stats,{courses:API.courses,streams:API.streams,pools:POOLS,bridges:nBridges,steps:nSteps,ropes:nRope,signs:SIGNS,stamps:STAMPAT,trees:TREES.length,rocks:ROCKS.length,
  propsVerts,waterVerts:W.p.length/3,caps:[TCAP,RCAP],radius:[TRAD,RRAD],drawCalls:root.children.length,ms:Math.round(performance.now()-tb)});
API.shown=()=>({trees:CIT.st.shown,rocks:CIR.st.shown});
API.ready=true;console.log("[TRAILS]",JSON.stringify(Object.assign({},API.stats,{signs:SIGNS.length,pools:POOLS.length})));}
})();
