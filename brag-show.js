/* 자랑하기 (brag-show.js) — brag.js 위에 얹는다. window.BragShow
   - 프로필 카드: 이름, 칭호, 레벨, 신분, 전직, 업적 점수, 대표 업적 3개, 희귀 수집, 진열장, 꾸민 모습(작은 별도 렌더러로 한 번 찍고 바로 버림)을
     1080x1350 캔버스 PNG로 만든다. '자랑하기'는 공유 시트(navigator.share, 파일 지원 시), 안 되면 PNG 내려받기. 문구 복사도 있다.
   - 진열장: 영웅, 전설 업적과 극악 수집을 해내면 트로피가 진열장에 들어가고, 기숙사 방(dorm-room.js) 가구로도 받는다.
     기숙사 방 코드로 친구가 구경할 수 있고(기존 기능), 진열장 코드(BRAG1:...)를 붙여 넣으면 남의 진열장을 읽기 전용으로 본다.
     서버 프로토콜은 바꾸지 않았다. 함께하기에서 남에게 저절로 보이는 것은 칭호와 꾸미기(오라 포함)뿐이다.
   - 희귀 칭호 10개: RPGX._more.TITLES에 조건과 함께 넣는다(머리 위 칭호 고르기에서 고른다).
   - 오라와 발자국: 옷장(V) '머리 위 효과'에 오라 6종(잠금 조건 있음). 발밑 빛 고리와 도는 빛 조각, 걸으면 색 발자국.
     look.fx로 서버를 그대로 지나가므로(영문 12자 id) 함께하기에서 다른 사람에게도 보인다. 발자국은 InstancedMesh 하나(그리기 호출 1),
     오라 재질은 종류마다 하나를 함께 쓴다. 보이는 다른 사람 오라는 가까운 8명까지만 움직인다. */
(function(){
"use strict";
if(window.BragShow)return;
let B=null,G=null,T3=null;
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const $=id=>document.getElementById(id);
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};

/* ───────── 진열장 트로피 → 기숙사 방 가구 ───────── */
/* key → [이름, 아이콘, 종류, 높이, 색, 어디서] */
const CASE={
 cup_e:[L("영웅 업적 트로피","Epic achievement trophy"),"🏆","floor",26,"#c58bff",L("영웅 업적을 해내면","From an epic achievement")],
 cup_l:[L("전설 업적 트로피","Legendary achievement trophy"),"🏆","floor",30,"#ffcc4d",L("전설 업적을 해내면","From a legendary achievement")],
 var:[L("변종 몬스터 유리 진열장","Variant monster glass case"),"🗄️","floor",44,"#8fe3ff",L("극악 변종을 도감에 실으면","From logging an ultra rare variant")],
 combo:[L("때와 곳 사진 액자","Right moment photo frame"),"🖼️","wall",0,"#2d3047",L("때와 곳 조합을 맞추면","From hitting a time and place combo")],
 roof:[L("옥상 열쇠 꾸러미","Bundle of roof keys"),"🗝️","wall",0,"#c8a24a",L("옥상 50곳","From 50 rooftops")],
 front:[L("관악당 1면 액자","Framed Gwanakdang front page"),"📰","wall",0,"#e8e2d0",L("주간호 1면에 실리면","From making the front page")],
 books:[L("독서왕 책장","Bookworm shelf"),"📚","floor",48,"#7a4a2a",L("도서관 책을 다 읽으면","From finishing every library book")],
 globe:[L("관악 순례 지구본","Pilgrim's globe"),"🌏","floor",22,"#3d7fb5",L("500km를 걸으면","From walking 500 km")],
 year:[L("일 년 기념 케이크 모형","One year cake model"),"🎂","floor",18,"#f4b6c8",L("게임 속 일 년","From one in-game year")],
 term:[L("24절기 족자","Solar terms scroll"),"🎋","wall",0,"#6aa35a",L("24절기를 다 맞으면","From all 24 solar terms")]};
const dormId=k=>"br_"+k;
function dormAdd(){const D=window.DormRoom;if(!D||!D.CAT)return false;for(const [k,c] of Object.entries(CASE)){const id=dormId(k);if(!D.CAT[id])D.CAT[id]=[c[0],c[1],c[2],1,1,c[3],c[4],"keep",0];}return true;}
/* 진열장 넣기: S.showcase = [{k, from, t}] (같은 from은 한 번만) */
function put(k,from,silent){const S=B.S;if(!CASE[k])return false;if(S.showcase.some(x=>x.k===k&&x.from===from))return false;S.showcase.push({k,from,t:Date.now()});B.touch();B.save();
  if(dormAdd()){try{DormRoom.give(dormId(k),L("진열장","Trophy case"));}catch(_){}}
  if(!silent)B.notify(B.F(L("🏆 진열장에 들어갔다: {s}","🏆 Added to your trophy case: {s}"),CASE[k][1]+" "+CASE[k][0]));return true;}

/* ───────── 희귀 칭호 ───────── */
const V=()=>B.V;
const RT=[
 ["br_t500",L("업적 사냥꾼","Achievement hunter"),()=>B.points()>=500,L("업적 점수 500점","500 achievement points")],
 ["br_t2000",L("업적의 산","Mountain of achievements"),()=>B.points()>=2000,L("업적 점수 2,000점","2,000 achievement points")],
 ["br_t5000",L("관악 명예의 전당","Gwanak Hall of Famer"),()=>B.points()>=5000,L("업적 점수 5,000점","5,000 achievement points")],
 ["br_tvar",L("천에 하나를 본 사람","Saw the one in a thousand"),()=>V().vars()>=1,L("극악 변종 1종","1 ultra rare variant")],
 ["br_tvar6",L("변종 도감의 주인","Master of variants"),()=>V().vars()>=B.TOT.vars,L("극악 변종 전부","Every ultra rare variant")],
 ["br_troof",L("옥상의 주인","Lord of the rooftops"),()=>V().roof()>=B.TOT.roofs,L("모든 옥상","Every rooftop")],
 ["br_tyear",L("관악에서 일 년 산 사람","Lived a year in Gwanak"),()=>V().days()>=365,L("게임 속 365일","365 in-game days")],
 ["br_tcmb",L("때와 곳을 아는 자","Knows the time and place"),()=>V().combo()>=1,L("때와 곳 조합 1개","1 time and place combo")],
 ["br_tterm",L("절기를 걷는 사람","Walker of the solar terms"),()=>V().terms()>=24,L("24절기 전부","All 24 solar terms")],
 ["br_tread",L("관악 애독자","Devoted reader"),()=>V().read()>=B.TOT.postsAll&&V().arts()>=B.TOT.arts&&B.booksDone()>=B.TOT.books,L("명예의 전당, 기사, 책 전부","Every post, article and book")]];
function titlesAdd(){const M=window.RPGX&&RPGX._more;if(!M||!M.TITLES)return false;for(const t of RT)if(!M.TITLES.some(x=>x[0]===t[0]))M.TITLES.push(t);return true;}

/* ───────── 오라와 발자국 ───────── */
const AURA={
 aurgold:{n:L("황금 오라","Golden aura"),c:"#ffcc4d",lock:L("업적 점수 1,000점이면 열려요","Unlocks at 1,000 achievement points"),ok:()=>B.points()>=1000},
 aurrain:{n:L("무지개 오라","Rainbow aura"),c:"rainbow",lock:L("극악 변종을 도감에 실으면 열려요","Unlocks when you log an ultra rare variant"),ok:()=>V().vars()>=1},
 aurmoon:{n:L("달빛 오라","Moonlight aura"),c:"#bcd4ff",lock:L("때와 곳 조합 3개를 맞추면 열려요","Unlocks after 3 time and place combos"),ok:()=>V().combo()>=3},
 aurleaf:{n:L("사계절 오라","Four seasons aura"),c:"season",lock:L("24절기 가운데 12개를 맞으면 열려요","Unlocks after 12 solar terms"),ok:()=>V().terms()>=12},
 aurink:{n:L("잉크 오라","Ink aura"),c:"#5b7bd6",lock:L("명예의 전당 글을 다 읽으면 열려요","Unlocks when you read every Hall of Fame post"),ok:()=>V().read()>=B.TOT.postsAll},
 aursun:{n:L("노을 오라","Sunset aura"),c:"#ff8a4a",lock:L("옥상 30곳에 오르면 열려요","Unlocks after 30 rooftops"),ok:()=>V().roof()>=30}};
function customAdd(){const C=window.Custom;if(!C||!C.OPTS||!C.UNLOCK)return false;const fx=C.OPTS.fx;
  for(const [id,a] of Object.entries(AURA)){if(!fx.some(x=>x[0]===id))fx.push([id,a.n]);if(!C.UNLOCK[id])C.UNLOCK[id]=[a.lock,()=>{try{return a.ok();}catch(_){return false;}}];}
  if(!C.avatar.__br){const a0=C.avatar;C.avatar=function(look){const g=a0.apply(this,arguments);try{if(g&&look&&AURA[look.fx])attach(g,look.fx);}catch(e){console.warn("BragShow aura",e);}return g;};C.avatar.__br=1;}
  return true;}
const seasonCol=()=>{const m=B.month();return m>=3&&m<=5?"#f7a8c4":m<=8?"#7fd27a":m<=11?"#f08a3a":"#eef4ff";};
const colOf=(id,t)=>{const c=AURA[id].c;if(c==="rainbow"){const C=new T3.Color();C.setHSL(((t||performance.now()/1000)*0.15)%1,0.85,0.6);return C;}return new T3.Color(c==="season"?seasonCol():c);};
const MAT={};let GEO=null;
function mats(id){if(MAT[id])return MAT[id];const T=T3;const c=colOf(id);
  const ring=new T.MeshBasicMaterial({color:c,transparent:true,opacity:0.55,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  const mote=new T.MeshBasicMaterial({color:c,transparent:true,opacity:0.9,depthWrite:false,blending:T.AdditiveBlending});return MAT[id]={ring,mote};}
const live=new Set();
function attach(g,id){if(!T3)T3=window.THREE;if(!T3||!AURA[id])return;detach(g);const T=T3;if(!GEO)GEO={ring:new T.RingGeometry(0.72,0.86,28),mote:new T.OctahedronGeometry(0.055,0)};
  const m=mats(id);const grp=new T.Group();grp.name="brAura";const r=new T.Mesh(GEO.ring,m.ring);r.rotation.x=-Math.PI/2;r.position.y=0.07;r.renderOrder=3;grp.add(r);
  for(let i=0;i<4;i++){const s=new T.Mesh(GEO.mote,m.mote);s.userData.k=i;grp.add(s);}grp.userData.id=id;grp.userData.t=Math.random()*9;g.add(grp);g.userData.brAura=grp;live.add(g);}
function detach(g){const a=g&&g.userData.brAura;if(a){g.remove(a);g.userData.brAura=null;}live.delete(g);}
/* 발자국 */
const FP={im:null,n:64,i:0,age:null,last:new WeakMap()};
function fpInit(){if(FP.im||!G||!G.scene)return;const T=T3;const geo=new T.CircleGeometry(0.1,8);geo.rotateX(-Math.PI/2);geo.scale(0.8,1,1.3);
  const mat=new T.MeshBasicMaterial({transparent:true,opacity:0.75,depthWrite:false});FP.im=new T.InstancedMesh(geo,mat,FP.n);FP.im.instanceMatrix.setUsage(T.DynamicDrawUsage);
  FP.im.frustumCulled=false;FP.im.renderOrder=2;FP.age=new Float32Array(FP.n).fill(99);const M=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<FP.n;i++){FP.im.setMatrixAt(i,M);FP.im.setColorAt(i,new T.Color("#fff"));}
  FP.im.count=FP.n;G.scene.add(FP.im);}
const _M=()=>FP._m||(FP._m=new T3.Matrix4()),_Q=()=>FP._q||(FP._q=new T3.Quaternion()),_V=()=>FP._v||(FP._v=new T3.Vector3()),_S=()=>FP._s||(FP._s=new T3.Vector3()),_Y=()=>FP._y||(FP._y=new T3.Vector3(0,1,0));
function step(g,wp){const id=g.userData.brAura&&g.userData.brAura.userData.id;if(!id)return;const lp=FP.last.get(g);
  if(!lp){FP.last.set(g,{x:wp.x,z:wp.z,s:1});return;}const dx=wp.x-lp.x,dz=wp.z-lp.z,d=Math.hypot(dx,dz);if(d<0.62)return;if(d>6){lp.x=wp.x;lp.z=wp.z;return;}
  lp.s=-lp.s;const yaw=Math.atan2(dx,dz),ox=Math.cos(yaw)*0.13*lp.s,oz=-Math.sin(yaw)*0.13*lp.s;lp.x=wp.x;lp.z=wp.z;
  const i=FP.i=(FP.i+1)%FP.n;FP.age[i]=0;const y=(()=>{try{return G.hAt(wp.x,wp.z);}catch(_){return wp.y;}})();
  _V().set(wp.x+ox,(Number.isFinite(y)?Math.max(y,wp.y-0.2):wp.y)+0.05,wp.z+oz);_Q().setFromAxisAngle(_Y(),yaw);_S().set(1,1,1);_M().compose(_V(),_Q(),_S());FP.im.setMatrixAt(i,_M());
  FP.im.setColorAt(i,colOf(id));FP.im.instanceMatrix.needsUpdate=true;if(FP.im.instanceColor)FP.im.instanceColor.needsUpdate=true;FP.pos=FP.pos||[];FP.pos[i]=_M().clone();}
let acc=0;const WP=()=>FP._w||(FP._w=new T3.Vector3());
function frame(dt){if(document.hidden)return;if(!T3)T3=window.THREE;if(!T3||!G)return;dt=Math.min(0.1,dt||0.016);
  acc+=dt;if(acc>0.5){acc=0;own();}
  if(!live.size&&!FP.im)return;
  const t=performance.now()/1000;
  // 오라 움직이기(내 것 + 가까운 8명)
  const me=G.P.obj;for(const g of live){if(g.parent)g.userData.brSeen=1;else if(g.userData.brSeen)live.delete(g);}let list=[...live].filter(g=>g.parent);if(list.length>9){list.sort((a,b)=>a.getWorldPosition(WP()).distanceToSquared(me.position)-b.getWorldPosition(WP()).distanceToSquared(me.position));list=list.slice(0,9);}
  for(const g of list){const a=g.userData.brAura;if(!a)continue;a.userData.t+=dt;const k=a.userData.t;
    for(const c of a.children){if(c.userData.k==null)continue;const ang=k*1.6+c.userData.k*Math.PI/2;c.position.set(Math.cos(ang)*0.62,0.5+Math.sin(k*2+c.userData.k)*0.35+c.userData.k*0.22,Math.sin(ang)*0.62);c.rotation.y=k*3;}
    a.children[0].material.opacity=0.38+0.2*Math.sin(k*2.2);}
  for(const id in MAT){const c=AURA[id].c;if(c==="rainbow"||c==="season"){const col=colOf(id,t);MAT[id].ring.color.copy(col);MAT[id].mote.color.copy(col);}}
  // 발자국
  if(FP.im){for(const g of list)step(g,g.getWorldPosition(WP()));let ch=false;for(let i=0;i<FP.n;i++){if(FP.age[i]>=8)continue;FP.age[i]+=dt;const s=FP.age[i]>=8?0:Math.max(0,1-FP.age[i]/8);
      if(FP.pos&&FP.pos[i]){_M().copy(FP.pos[i]);_S().set(s,1,s);const e=_M().elements;e[0]*=s;e[1]*=s;e[2]*=s;e[8]*=s;e[9]*=s;e[10]*=s;FP.im.setMatrixAt(i,_M());ch=true;}}
    if(ch)FP.im.instanceMatrix.needsUpdate=true;}}
function own(){const C=window.Custom;if(!C||!G.P||!G.P.obj)return;const id=C.S&&C.S.on&&AURA[C.S.fx]&&C.unlocked(C.S.fx)?C.S.fx:null;const o=G.P.obj;const cur=o.userData.brAura;
  if(id&&(!cur||cur.userData.id!==id||cur.parent!==o)){attach(o,id);fpInit();if(!B.S.flags.aura){B.S.flags.aura=1;B.touch();}}
  else if(!id&&cur)detach(o);if(live.size&&!FP.im)fpInit();}

/* ───────── 꾸민 모습 한 장 찍기 ───────── */
function avatarShot(w,h){try{const T=window.THREE,C=window.Custom,A=window.ASSETS;if(!T||!A||!A.makePerson)return null;
  const look=C&&C.pub?C.pub():null;let m=null;if(look)m=C.avatar(look);if(!m){const kind=(A.stats&&A.stats.player)||"fresh";m=A.makePerson(kind,{});}
  try{A.forget&&A.forget(m);}catch(_){}const r=m.userData&&m.userData.rig;if(r)for(const l of [r.lL,r.lR,r.aL,r.aR])if(l)l.visible=true;
  const rd=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});rd.setPixelRatio(1);rd.setSize(w,h,false);
  const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x556070,1.6));const d=new T.DirectionalLight(0xffffff,1.7);d.position.set(2,4,3);sc.add(d);
  const cam=new T.PerspectiveCamera(26,w/h,0.1,50);cam.position.set(0,1.15,5.2);cam.lookAt(0,0.98,0);m.rotation.y=0.45;sc.add(m);
  const id=C&&C.S&&C.S.on?C.S.fx:null;if(id&&AURA[id]){attach(m,id);live.delete(m);const a=m.userData.brAura;a.children.forEach((c,i)=>{if(c.userData.k!=null){const ang=i*1.4;c.position.set(Math.cos(ang)*0.62,0.6+i*0.25,Math.sin(ang)*0.62);}});}
  rd.render(sc,cam);const cv=document.createElement("canvas");cv.width=w;cv.height=h;cv.getContext("2d").drawImage(rd.domElement,0,0);
  m.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry!==(GEO&&GEO.ring)&&o.geometry!==(GEO&&GEO.mote))o.geometry.dispose();});rd.dispose();try{rd.forceContextLoss();}catch(_){}return cv;}catch(e){console.warn("BragShow shot",e);return null;}}

/* ───────── 프로필 카드 ───────── */
const R=()=>window.__rpg||{};
function info(){const T=B.T,ro=T(()=>RPG._.ROLES[R().role],null);
  return {name:T(()=>__net.me().name,null)||L("관악 사람","Gwanak player"),title:T(()=>window.__rpgs.title,null),lv:T(()=>R().lv,1),hi:T(()=>Peak.hiLv(),0),
    role:ro?ro.name:L("관악 사람","Gwanak player"),icon:ro?ro.icon:"🙂",job:T(()=>Peak.jobName(),null),fame:T(()=>Peak.Z.rn.rank,0),pts:B.points(),
    n:Object.keys(B.S.got).length,tot:B.ACH.length,days:B.V.days(),top:B.top(3),km:B.V.km()};}
function rareList(){const S=B.S,out=[];const v=B.V;
  if(B.rareItems)for(const r of B.rareItems())out.push(r);
  if(v.shiny()>0)out.push(["✨",B.F(L("반짝이 {#}종","{#} shinies"),v.shiny())]);
  if(v.roof()>0)out.push(["🪜",B.F(L("옥상 {#}곳","{#} rooftops"),v.roof())]);
  if(v.terms()>0)out.push(["🎋",B.F(L("절기 {#}/24","Solar terms {#}/24"),v.terms())]);
  if(v.issues()>0)out.push(["📰",B.F(L("주간호 {#}부","{#} issues"),v.issues())]);
  const et=B.T(()=>Endgame.Z.trophies.length,0);if(et>0)out.unshift(["🏆",B.F(L("랭킹 트로피 {#}개","{#} ranking trophies"),et)]);
  return out.slice(0,6);}
function wrap(c,text,x,y,maxW,lh,maxL){const words=String(text).split(/(\s+)/);let line="",n=0;for(const w of words){const t=line+w;if(c.measureText(t).width>maxW&&line){c.fillText(line.trim(),x,y);y+=lh;n++;line=w.trimStart();if(maxL&&n>=maxL)return y;}else line=t;}if(line)c.fillText(line.trim(),x,y);return y+lh;}
const FONT=`"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif`,EMO=`"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
function card(){const W=1080,H=1350,cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");const I=info();
  const best=I.top[0]?B.TIERS[I.top[0].t].c:"#6fa8ff";const t=(s)=>tr(s);
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,"#141a24");g.addColorStop(0.55,"#1d2433");g.addColorStop(1,"#2b2238");c.fillStyle=g;c.fillRect(0,0,W,H);
  c.globalAlpha=0.18;c.fillStyle=best;c.beginPath();c.arc(W*0.82,H*0.12,330,0,7);c.fill();c.globalAlpha=1;
  c.strokeStyle=best;c.lineWidth=6;c.strokeRect(24,24,W-48,H-48);
  c.fillStyle="#f0b33a";c.font=`800 34px ${FONT}`;c.textBaseline="top";c.fillText("SNU Online",64,58);c.fillStyle="#a9a395";c.font=`500 26px ${FONT}`;c.fillText(t(L("관악 프로필 카드","Gwanak profile card")),262,64);
  // 모습
  c.fillStyle="rgba(255,255,255,.05)";c.fillRect(64,120,400,560);const shot=avatarShot(400,560);if(shot)c.drawImage(shot,64,120);else{c.font=`220px ${EMO}`;c.textAlign="center";c.fillText(I.icon,264,300);c.textAlign="left";}
  // 이름과 칭호
  let x=500,y=132;c.fillStyle="#fff";c.font=`800 64px ${FONT}`;c.fillText(I.name.slice(0,12),x,y);y+=84;
  if(I.title){const tc=B.T(()=>Titles.color(I.title),null)||"#ffcc4d";c.fillStyle=tc;c.font=`700 36px ${FONT}`;c.fillText("「"+t(I.title)+"」",x,y);const gr=B.T(()=>{const g=Titles.gradeOf(I.title);return g==="h"?L("숨은 칭호","Hidden title"):Titles.GR[g].n;},null);if(gr){const w=c.measureText("「"+t(I.title)+"」").width;c.font=`600 22px ${FONT}`;c.fillText(t(gr),x+w+14,y+10);}y+=56;}
  {const nt=B.T(()=>window.__rpgs.titles.length,0),nc=B.T(()=>Cosmetics.ownedCount(),0);if(nt||nc){c.fillStyle="#c8bfa9";c.font=`500 26px ${FONT}`;c.fillText(B.F(t(L("칭호 {#}개, 꾸미기 {#}가지","{#} titles, {#} outfit items")),nt,nc),x,y);y+=44;}}
  c.fillStyle="#e8e2d6";c.font=`600 34px ${FONT}`;c.fillText(`${I.icon} ${t(I.role)}  Lv ${I.lv}${I.hi>I.lv?` (${t(L("최고","best"))} ${I.hi})`:""}`,x,y);y+=52;
  if(I.job){c.fillStyle="#9fd3ff";c.font=`600 30px ${FONT}`;c.fillText(t(L("전직","Class"))+": "+t(I.job),x,y);y+=48;}
  if(I.fame){c.fillStyle="#c8bfa9";c.font=`500 28px ${FONT}`;c.fillText(B.F(t(L("명성 {#}등급","Fame rank {#}")),I.fame),x,y);y+=44;}
  // 점수 상자
  y=Math.max(y+10,470);c.fillStyle="rgba(255,204,77,.12)";c.fillRect(x,y,516,190);c.strokeStyle="#ffcc4d88";c.lineWidth=2;c.strokeRect(x,y,516,190);
  c.fillStyle="#ffcc4d";c.font=`900 84px ${FONT}`;c.fillText(I.pts.toLocaleString(),x+24,y+18);c.fillStyle="#f1ece2";c.font=`600 28px ${FONT}`;c.fillText(t(L("업적 점수","achievement points")),x+26,y+112);
  c.fillStyle="#c8bfa9";c.font=`500 26px ${FONT}`;c.fillText(B.F(t(L("업적 {#}/{#}, 관악에서 {#}일, {#}km 걸음","{#}/{#} achievements, {#} days, {#} km walked")),I.n,I.tot,I.days,Math.round(I.km)),x+26,y+150);
  // 대표 업적
  y=720;c.fillStyle="#fff";c.font=`800 38px ${FONT}`;c.fillText(t(L("대표 업적","Top achievements")),64,y);y+=60;
  if(!I.top.length){c.fillStyle="#a9a395";c.font=`500 28px ${FONT}`;c.fillText(t(L("아직 없음. 곧 생길 예정","None yet. Coming soon")),64,y);y+=60;}
  for(const a of I.top){const tc=B.TIERS[a.t];c.fillStyle="rgba(255,255,255,.05)";c.fillRect(64,y,952,92);c.fillStyle=tc.c;c.fillRect(64,y,10,92);
    c.font=`52px ${EMO}`;c.fillText(a.ic,92,y+18);c.fillStyle="#fff";c.font=`700 34px ${FONT}`;c.fillText(t(a.n),170,y+12);c.fillStyle=tc.c;c.font=`600 24px ${FONT}`;c.fillText(t(tc.n)+"  "+t(a.d),170,y+56);y+=106;}
  // 희귀 수집과 진열장
  y=Math.max(y+8,1110);c.fillStyle="#fff";c.font=`800 34px ${FONT}`;c.fillText(t(L("희귀 수집과 진열장","Rare finds and trophies")),64,y);y+=54;
  const rare=rareList(),cs=B.S.showcase.slice(-8);let cx=64;
  for(const r of rare){c.font=`40px ${EMO}`;c.fillText(r[0],cx,y);c.fillStyle="#e8e2d6";c.font=`600 22px ${FONT}`;const lbl=t(r[1]);c.fillText(lbl,cx+50,y+10);cx+=Math.max(150,c.measureText(lbl).width+70);if(cx>900)break;}
  if(!rare.length){c.fillStyle="#a9a395";c.font=`500 24px ${FONT}`;c.fillText(t(L("극악 수집은 아직 ???","Extreme collection: still ???")),64,y+8);}
  y+=62;cx=64;for(const s of cs){c.font=`46px ${EMO}`;c.fillText(CASE[s.k][1],cx,y);cx+=64;}
  c.fillStyle="#7d786e";c.font=`500 22px ${FONT}`;c.fillText(new Date().toISOString().slice(0,10)+"  yj-yu.github.io/gwanak-rpg  "+t(L("비공식 팬 게임","Unofficial fan game")),64,H-74);
  B.S.cards++;if(Math.floor(B.hour()*60)%1440===4*60+44){B.S.flags.c444=1;}B.touch();B.save();B.check();return cv;}
function summary(){const I=info();return B.F(L("[SNU Online] {s} Lv {#}, 업적 {#}점 ({#}/{#}). 대표 업적: {s}","[SNU Online] {s} Lv {#}, {#} pts ({#}/{#}). Top: {s}"),I.name,I.lv,I.pts,I.n,I.tot,I.top.map(a=>tr(a.n)).join(", ")||"-");}
async function share(cv){B.S.shares++;B.touch();B.save();B.check();const file=await new Promise(r=>cv.toBlob(b=>r(b),"image/png"));const name="snu-online-profile.png";
  try{const f=new File([file],name,{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:"SNU Online",text:summary()});return "shared";}}catch(e){if(e&&e.name==="AbortError")return "abort";}
  download(cv,name);return "saved";}
function download(cv,name){const a=document.createElement("a");a.href=cv.toDataURL("image/png");a.download=name||"snu-online-profile.png";document.body.appendChild(a);a.click();a.remove();}
function cardTab(bd){bd.innerHTML=`<p class="note">${B.E(L("지금 내 모습과 기록으로 자랑용 카드를 만듭니다. 이름, 칭호, 레벨, 전직, 대표 업적 3개, 희귀 수집, 진열장, 꾸민 모습이 들어가요. 학번은 넣지 않아요.","Builds a share card from your current look and records: name, title, level, class, top 3 achievements, rare finds, trophies and outfit. Your student ID is never included."))}</p>
  <div><button type="button" class="btn pri" data-a="make">🪪 ${B.E(L("카드 만들기","Make card"))}</button></div><div id="bs-out" style="margin-top:10px"></div>`;
  bd.querySelector("[data-a=make]").onclick=()=>{const out=$("bs-out");out.innerHTML=`<p class="note">${B.E(L("찍는 중...","Rendering..."))}</p>`;
    setTimeout(()=>{const cv=card();const img=new Image();img.src=cv.toDataURL("image/png");img.style.cssText="width:min(360px,100%);border-radius:12px;display:block;margin:8px 0;box-shadow:0 6px 24px rgba(0,0,0,.5)";
      out.innerHTML="";out.appendChild(img);const row=document.createElement("div");
      row.innerHTML=`<button type="button" class="btn pri" data-b="share">📣 ${B.E(L("자랑하기","Brag"))}</button><button type="button" class="btn" data-b="save">💾 ${B.E(L("PNG 저장","Save PNG"))}</button><button type="button" class="btn" data-b="copy">📋 ${B.E(L("문구 복사","Copy text"))}</button>`;out.appendChild(row);
      row.querySelector("[data-b=share]").onclick=async()=>{const r=await share(cv);if(r==="saved")B.notify(L("공유를 못 해서 PNG로 저장했어요","Sharing unavailable, saved as PNG"));};
      row.querySelector("[data-b=save]").onclick=()=>download(cv);
      row.querySelector("[data-b=copy]").onclick=()=>{try{navigator.clipboard.writeText(summary());B.notify(L("복사했어요","Copied"));}catch(_){}};},30);};}

/* ───────── 진열장 화면, 코드 ───────── */
const enc=o=>"BRAG1:"+btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec=s=>{try{s=String(s||"").trim();if(!s.startsWith("BRAG1:"))return null;const o=JSON.parse(decodeURIComponent(escape(atob(s.slice(6)))));return o&&typeof o==="object"?o:null;}catch(_){return null;}};
function myCode(){const I=info();return enc({n:I.name.slice(0,16),lv:I.lv|0,p:I.pts|0,a:I.n|0,ti:I.title?String(I.title).slice(0,20):"",t:I.top.map(a=>a.id),c:B.S.showcase.slice(-24).map(s=>s.k),r:rareList().map(r=>r[0]+" "+r[1]).slice(0,6)});}
function shelf(items,el){const E=B.E;if(!items.length){el.innerHTML=`<p class="note">${E(L("진열장이 비어 있어요. 영웅, 전설 업적이나 극악 수집을 해내면 트로피가 들어옵니다.","The case is empty. Epic and legendary achievements and extreme finds bring trophies."))}</p>`;return;}
  el.innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;padding:10px;border-radius:12px;background:linear-gradient(#3a2a1e,#2a1e15);border:2px solid #5a4030">${items.map(s=>{const c=CASE[s.k];if(!c)return "";const a=s.from&&B.BY[s.from];
    return `<div style="text-align:center;padding:8px 4px;border-radius:8px;background:rgba(255,255,255,.06);border-bottom:4px solid #6b4a32"><div style="font-size:34px">${c[1]}</div><div style="font-size:12px;font-weight:700">${E(c[0])}</div><div class="note">${E(a?a.n:c[5])}</div></div>`;}).join("")}</div>`;}
function caseTab(bd){const E=B.E;bd.innerHTML=`<p class="note">${E(L("트로피는 기숙사 방(U) 가구로도 들어가요. 방 코드로 친구가 구경할 수 있고, 아래 진열장 코드를 보내면 친구가 내 진열장을 볼 수 있어요.","Trophies also arrive as furniture for your dorm room (U). Friends can visit with your room code, or view this case with the code below."))}</p><div id="bs-shelf"></div>
  <h3>${E(L("진열장 코드","Trophy case code"))}</h3><button type="button" class="btn" data-a="code">📋 ${E(L("내 진열장 코드 복사","Copy my case code"))}</button>${window.DormRoom?`<button type="button" class="btn" data-a="room">🏠 ${E(L("내 방 열기","Open my room"))}</button>`:""}
  <h3>${E(L("친구 진열장 구경","Visit a friend's case"))}</h3><input id="bs-in" placeholder="BRAG1:..." style="width:min(420px,100%);padding:7px;border-radius:8px;border:1px solid #4a5363;background:#10141a;color:#fff"> <button type="button" class="btn" data-a="view">👀 ${E(L("보기","View"))}</button><div id="bs-view" style="margin-top:10px"></div>`;
  shelf(B.S.showcase,$("bs-shelf"));const et=B.T(()=>Endgame.Z.trophies.slice(-12),[]);
  if(et.length){const d=document.createElement("div");d.innerHTML=`<h3>${E(L("랭킹 트로피","Ranking trophies"))}</h3><div class="flt">${et.map(t=>`<button type="button" class="on">🏆 ${E(String(t.t||"").slice(0,30))}</button>`).join("")}</div>`;$("bs-shelf").appendChild(d);}const inp=$("bs-in");["keydown","keyup","keypress"].forEach(k=>inp.addEventListener(k,e=>e.stopPropagation()));
  bd.querySelector("[data-a=code]").onclick=()=>{const c=myCode();try{navigator.clipboard.writeText(c);B.notify(L("진열장 코드를 복사했어요","Case code copied"));}catch(_){inp.value=c;}};
  const rb=bd.querySelector("[data-a=room]");if(rb)rb.onclick=()=>{B.close();DormRoom.open();};
  bd.querySelector("[data-a=view]").onclick=()=>{const o=dec(inp.value),out=$("bs-view");if(!o){out.innerHTML=`<p class="note">${E(L("코드를 읽지 못했어요","Could not read that code"))}</p>`;return;}
    const top=(Array.isArray(o.t)?o.t:[]).map(id=>B.BY[id]).filter(Boolean);
    out.innerHTML=`<div class="post"><b>${E(String(o.n||"?").slice(0,16))}</b>${o.ti?` <span style="color:#ffcc4d">「${E(String(o.ti).slice(0,20))}」</span>`:""}<div class="note">Lv ${o.lv|0}, ${E(B.F(L("업적 {#}점, {#}개","{#} pts, {#} achievements"),o.p|0,o.a|0))}</div>
      <div>${top.map(a=>`<span style="margin-right:10px">${a.ic} ${E(a.n)}</span>`).join("")}</div><div class="note">${(Array.isArray(o.r)?o.r:[]).slice(0,6).map(x=>E(String(x).slice(0,24))).join(", ")}</div></div><div id="bs-shelf2"></div>`;
    shelf((Array.isArray(o.c)?o.c:[]).filter(k=>CASE[k]).slice(0,24).map(k=>({k})),$("bs-shelf2"));};}

/* ───────── 업적 → 진열장 ───────── */
function onEarn(a){if(a.t===5)put("cup_l",a.id);else if(a.t===4)put("cup_e",a.id);
  const map={roof50:"roof",bookAll:"books",km500:"globe",day365:"year",term24:"term",h_selfnews:"front",cmb1:"combo",var1:"var"};if(map[a.id])put(map[a.id],a.id);}

function boot(){B=window.Brag;G=window.__g;T3=window.THREE;if(!B||!G||!G.P){setTimeout(boot,600);return;}
  B.tab("card",L("🪪 프로필 카드","🪪 Profile card"),cardTab,10);B.tab("case",L("🏆 진열장","🏆 Trophy case"),caseTab,20);B.on("earn",onEarn);
  let n=0;(function wait(){const a=dormAdd(),b=titlesAdd(),c=customAdd();if((!a||!b||!c)&&n++<60)setTimeout(wait,1000);})();
  const X=window.RPGX;if(X){const bf=X.frame;X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame(a[0]||0.016);}catch(e){console.warn("BragShow frame",e);}return r;};}
  else setInterval(()=>{try{frame(0.05);}catch(_){}},50);}
boot();
window.BragShow={CASE,AURA,RT,put,card,share,summary,myCode,dec,enc,attach,detach,avatarShot,get live(){return live.size;}};
})();
