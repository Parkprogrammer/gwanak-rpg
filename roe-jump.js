/* 관악산 노루 점핑 (roe-jump.js) — window.RoeJump
   사용자: "노루도 추가해. 관악 마운틴 노루 점핑 관련 퀘스트도 넣고."
   실화: 1981년 서울대 입시 면접에서 '관악산에 노루가 뛰논다'를 영어로 말해 보라는 질문에 한 지원자가 'Kwanak mountain 노루 jumping'이라고 답한 일이
   신문에 실렸다(서울신문 2019년 5월 20일 칼럼, 경향신문 1981년 1월 29일자 인용). 같은 기록에 'teacher of 법대', 'you need no energy'도 있다.
   당시 면접으로 떨어진 사람은 없었다. 지원자의 이름은 기록에 없고, 여기 나오는 선배와 면접관은 지어낸 인물이다. 놀리지 않고 귀여운 일화로 다룬다.
   - 전설 'roe_jump'(legends/p30-roe-jumping.json) 다섯 단계: 법대 앞 이야기 → 15동 면접 재현(답마다 따뜻한 결말) → 공대 계곡길 입구 소문
     → 숲 가장자리에서 노루의 마음 얻기(이 파일: 뛰지 말고 다가가 가만히 6초, 깃발 roe_trust) → 노루를 따라 점프 코스 완주(깃발 roe_course) → 전망 바위.
   - 점프 코스: 공대 계곡길 숲길 약 160m(오르막). 빛나는 발자국을 따라 통나무 7개를 뛰어넘고, 개울 세 곳은 징검돌 사이를 뛰어 건넌다. 체크포인트 둘.
     점프는 Space 또는 J, 휴대폰은 오른쪽 아래 🦌 버튼. 한 번에 체력 2(모자라면 낮고 짧은 점프). 통나무에 걸리면 뒤로 밀리고, 물에 빠지거나 등산로를
     7m 넘게 벗어나면 마지막 체크포인트로. 시간은 게임 배속을 반영한 시간(배속으로 기록을 줄일 수 없다).
   - 다 푼 뒤에는 '노루 점핑 타임 어택'(Scores 'deer_jump', 낮을수록 좋음). 게임 하루 한 번 완주 보너스(Balance 'roejump').
   - 노루를 처음 가까이서 보면 전설 도감 이스터에그 '관악산 노루를 만났다', 흰 노루는 '흰 노루'.
   - 특수 NPC '노루 jumping 선배': 낮에는 법대(15, 17동) 사이, 새벽과 저녁에는 버들골 가장자리. 세 문장을 말버릇처럼 쓰고, 지쳐 보이면
     "you need no energy!" 하며 체력을 조금 채워 준다(게임 하루 한 번). 퀘스트 안내자.
   - 점프 높이는 scene.onBeforeRender에서 내 아바타 높이에만 더한다(본체 수정 없음). 코스 소품은 그리기 호출 3개(소품, 물, 발자국), 450m 밖 숨김.
   ?roejump=0 끄기. API: window.RoeJump = {PTS, MEET, START, FINISH, LOGS, STREAMS, CPS, LEN, at, proj, water, jumpH, sim, S, start, stop, state} */
(function(){
"use strict";
if(window.RoeJump)return;
/* ───────── 코스 (순수 데이터, Node 테스트가 읽는다) ───────── */
const PTS=[[114,1557],[130,1583],[141,1615],[167,1670],[178,1704]]; // campus.json '서울대공대계곡길'(찻길에서 20m 넘게 떨어진 숲길 부분), 끝은 언덕 꼭대기 전망 바위
const MEET=[127,1558],START=PTS[0],FINISH=PTS[PTS.length-1],TRAILHEAD=[96,1300];
const CUM=[0];for(let i=1;i<PTS.length;i++)CUM.push(CUM[i-1]+Math.hypot(PTS[i][0]-PTS[i-1][0],PTS[i][1]-PTS[i-1][1]));
const LEN=CUM[CUM.length-1];
const LOGS=[16,30,58,70,82,118,138];
const STREAMS=[{a:40,b:49,stones:[41.5,44.5,47.5]},{a:96,b:108,stones:[97.5,100.5,103.5,106.5]},{a:146,b:152,stones:[147.5,150.5]}]; // 징검돌 지름 1.8m, 물 틈 1.2m
const CPS=[0,54,112];
const STONE_R=0.9,HALF=4,OFF=7,LOG_H=0.32,JT=0.62,JH=1.0,JT_W=0.42,JH_W=0.5,COST=2;
function at(s){s=Math.max(0,Math.min(LEN,s));let i=1;while(i<CUM.length-1&&CUM[i]<s)i++;const a=PTS[i-1],b=PTS[i],L=CUM[i]-CUM[i-1]||1,k=(s-CUM[i-1])/L;
  return {x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,dx:(b[0]-a[0])/L,dz:(b[1]-a[1])/L};}
function proj(x,z){let best=null;for(let i=1;i<PTS.length;i++){const a=PTS[i-1],b=PTS[i],L=CUM[i]-CUM[i-1]||1,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
  let t=(x-a[0])*ux+(z-a[1])*uz;t=Math.max(0,Math.min(L,t));const px=a[0]+ux*t,pz=a[1]+uz*t,d=Math.hypot(x-px,z-pz);
  if(!best||d<best.d){const side=Math.sign(ux*(z-a[1])-uz*(x-a[0]))||1;best={s:CUM[i-1]+t,d,side};}}return best;}
const water=s=>{for(const w of STREAMS)if(s>w.a&&s<w.b&&!w.stones.some(q=>Math.abs(s-q)<STONE_R))return w;return null;};
const jumpH=(t,weak)=>{const T=weak?JT_W:JT,H=weak?JH_W:JH;if(t<0||t>T)return 0;const k=t/T;return 4*H*k*(1-k);};
const cpBefore=s=>{let c=0;for(const q of CPS)if(q<=s+0.01)c=q;return c;};
/* 한 판 흉내(Node 테스트용): bot(s,h,air)가 참이면 그 자리에서 점프. 속도 v(m/s), dt 간격. 돌려주기 {done,time,fails} */
function sim(bot,o){o=o||{};const v=o.v||7,dt=o.dt||0.02;let s=0,t=0,jt=-1,weak=false,fails=0,st=o.st==null?100:o.st,prev=0;
  for(let n=0;n<200000&&s<LEN-2;n++){t+=dt;if(jt>=0){jt+=dt;if(jt>(weak?JT_W:JT))jt=-1;}const h=jt>=0?jumpH(jt,weak):0;
    if(jt<0&&bot(s,h)){weak=st<COST;if(!weak)st-=COST;jt=0;}
    prev=s;s+=v*dt;const H=jt>=0?jumpH(jt,weak):0;
    let fail=null;for(const g of LOGS)if(prev<g&&s>=g&&H<LOG_H){fail="log";s=g-2.5;break;}
    if(!fail&&H<0.05&&water(s))fail="water";
    if(fail){fails++;if(fail==="water"){s=cpBefore(s);jt=-1;}if(fails>400||t>3600)return {done:false,time:t,fails};}
    st=Math.min(100,st+dt*0.4);}
  return {done:s>=LEN-2,time:t,fails};}
const API=window.RoeJump={PTS,MEET,START,FINISH,TRAILHEAD,CUM,LEN,LOGS,STREAMS,CPS,STONE_R,HALF,OFF,LOG_H,JT,JH,at,proj,water,jumpH,sim,cpBefore,state:"idle"};
if(typeof document==="undefined"||/[?&]roejump=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("roe-jump.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;   // 3D 글자(말풍선, 표지판)에 쓸 때만. 짝은 L(...)로 등록해 둔다
const $=id=>document.getElementById(id);
const ST=K.store("roejump",()=>({v:1,best:0,runs:0,day:-1,seen:0,white:0,trust:false,course:false,buff:-1,npcTalk:0}));
const S=()=>ST.S;API.S=()=>ST.S;
K.cap("roejump",{label:L("노루 점핑","Roe deer jumping"),xp:120,money:6000,rep:3,free:2});
const LG=()=>window.Legends;
const lstep=()=>T(()=>{const s=LG().S;if(s.done.roe_jump)return 9;const i=s.step.roe_jump;return i==null?-1:i;},-1);
const setFlag=f=>{try{LG().S.flags[f]=true;}catch(_){}};
const yAt=(G,x,z)=>T(()=>G.hAt(x,z)+(window.Roads&&Roads.lift?Roads.lift(x,z):0),0);

K.ready(G=>{
const TH=window.THREE;
// 저장된 깃발 되살리기(전설 저장과 따로 남겨 둔다)
setTimeout(()=>{if(S().trust)setFlag("roe_trust");if(S().course)setFlag("roe_course");},3000);
const CR=()=>T(()=>window.Critters.roe,null);

/* ───────── 화면: 진행 줄, 점프 버튼 ───────── */
const css=document.createElement("style");css.textContent=`#roe-hud{position:fixed;left:50%;transform:translateX(-50%);top:calc(58px + env(safe-area-inset-top,0px));z-index:5;padding:6px 14px;border-radius:12px;background:#1b2733e6;color:#f3ecd9;border:1px solid #f2c46b;font:600 15px 'IBM Plex Sans KR',sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;text-align:center}
#roe-hud small{display:block;font-weight:400;opacity:.8;font-size:12px}
#roe-jbtn{position:fixed;right:calc(92px + env(safe-area-inset-right,0px));bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:6;width:84px;height:84px;border-radius:50%;border:3px solid #f2c46b;background:#3a2a1ee6;color:#fff3d6;font:700 15px 'IBM Plex Sans KR',sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#roe-jbtn:active{transform:scale(.94);background:#5a3e26}`;document.head.appendChild(css);
const hud=document.createElement("div");hud.id="roe-hud";hud.hidden=true;document.body.appendChild(hud);
const jb=document.createElement("button");jb.type="button";jb.id="roe-jbtn";jb.hidden=true;jb.innerHTML="🦌<br>"+E(L("점프","Jump"));document.body.appendChild(jb);
jb.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();jump();});
function setHud(main,sub){if(main==null){hud.hidden=true;return;}hud.hidden=false;hud.innerHTML=E(main)+(sub?`<small>${E(sub)}</small>`:"");}

/* ───────── 점프 ───────── */
const J={t:-1,weak:false,h:0,lastY:NaN};
function jump(){if(!(R.state==="run"||R.state==="count"))return false;if(J.t>=0)return false;const P=G.P;J.weak=(P.st||0)<COST;if(!J.weak)P.st=Math.max(0,P.st-COST);J.t=0;K.snd("tap");return true;}
addEventListener("keydown",e=>{if(!(R.state==="run"||R.state==="count"))return;const k=(e.key||"").toLowerCase();if(/^(INPUT|TEXTAREA)$/.test(T(()=>document.activeElement.tagName,"")))return;
  if(k===" "||k==="j"){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)jump();}
  else if(k==="escape"){e.preventDefault();e.stopImmediatePropagation();stop(L("노루 점핑을 그만뒀어요","You stopped the roe deer jumping"));}},true);
{const sc=G.scene,ob=sc.onBeforeRender;sc.onBeforeRender=function(){if(ob)try{ob.apply(this,arguments);}catch(_){}
  try{const o=G.P.obj;if(!o)return;if(J.h>0.001){if(Math.abs(o.position.y-J.lastY)>1e-6){o.position.y+=J.h;J.lastY=o.position.y;}}else J.lastY=NaN;}catch(_){}};}

/* ───────── 코스 소품 (가까이 갈 때 한 번 만든다) ───────── */
let props=null;
function build(){if(props)return props;const A=window.ASSETS;const lib=A&&A._lib;if(!lib)return null;const {part,merge,box,cyl,ICO,CYL,MAT}=lib;const parts=[];
  for(const s of LOGS){const p=at(s),nx=-p.dz,nz=p.dx,y=yAt(G,p.x,p.z),ry=Math.atan2(-nz,nx);
    parts.push(part(CYL,"#6b4a2e",p.x,y+0.22,p.z,0,ry,Math.PI/2,0.44,4.6,0.44));
    for(const e of [-1,1])parts.push(part(CYL,"#c9a777",p.x+nx*2.31*e,y+0.22,p.z+nz*2.31*e,0,ry,Math.PI/2,0.4,0.03,0.4));
    parts.push(box("#4f6b32",p.x+nx*0.8,y+0.46,p.z+nz*0.8,0.3,0.06,0.2,0,ry,0),box("#3e3022",p.x-nx*1.2,y+0.42,p.z-nz*1.2,0.1,0.12,0.1));}
  const wpos=[];
  for(const w of STREAMS){for(const q of w.stones){const p=at(q),y=yAt(G,p.x,p.z);parts.push(part(ICO,"#9aa0a3",p.x,y+0.08,p.z,0,q,0,1.8,0.34,1.7),part(ICO,"#b7bcbe",p.x+0.1,y+0.17,p.z,0,q,0,1.2,0.18,1.1));}
    for(const e of [-1,1])for(let s=w.a;s<w.b;s+=1.6){const p=at(s);const nx=-p.dz,nz=p.dx;parts.push(part(ICO,"#7d8487",p.x+nx*(HALF+0.4)*e,yAt(G,p.x,p.z)+0.1,p.z+nz*(HALF+0.4)*e,0,s,0,0.6,0.35,0.55));}
    const steps=Math.ceil((w.b-w.a)/0.8);for(let i=0;i<steps;i++){const s0=w.a+i*(w.b-w.a)/steps,s1=w.a+(i+1)*(w.b-w.a)/steps,p0=at(s0),p1=at(s1);
      const q=(p,e)=>[p.x-p.dz*HALF*e,yAt(G,p.x-p.dz*HALF*e,p.z+p.dx*HALF*e)+0.05,p.z+p.dx*HALF*e];
      const a=q(p0,-1),b=q(p0,1),c=q(p1,1),d=q(p1,-1);wpos.push(...a,...c,...b,...a,...d,...c);}}
  for(const s of CPS.slice(1)){const p=at(s);for(const e of [-1,1]){const x=p.x-p.dz*(HALF+0.6)*e,z=p.z+p.dx*(HALF+0.6)*e,y=yAt(G,x,z);
    parts.push(cyl("#7a5a3c",x,y+0.7,z,0.05,1.4),box("#e9776b",x+p.dx*0.22,y+1.25,z+p.dz*0.22,0.4,0.22,0.02,0,Math.atan2(p.dx,p.dz)+Math.PI/2,0),box("#f6f1e4",x+p.dx*0.22,y+1.25,z+p.dz*0.22,0.13,0.22,0.025,0,Math.atan2(p.dx,p.dz)+Math.PI/2,0));}}
  {const y=yAt(G,FINISH[0],FINISH[1]);parts.push(part(ICO,"#8d9396",FINISH[0]+2.5,y+0.4,FINISH[1]+1.5,0,0.4,0,3.2,1.1,2.4),part(ICO,"#a3a9ac",FINISH[0]+2.3,y+0.9,FINISH[1]+1.3,0,1,0,2.0,0.5,1.5));}
  const g=merge(parts);const m=new TH.Mesh(g,MAT);m.castShadow=false;m.receiveShadow=true;G.scene.add(m);
  const wg=new TH.BufferGeometry();wg.setAttribute("position",new TH.BufferAttribute(new Float32Array(wpos),3));wg.computeVertexNormals();
  const wm=new TH.Mesh(wg,new TH.MeshLambertMaterial({color:0x6fa9c9,transparent:true,opacity:0.72,depthWrite:false,emissive:0x0d2433}));wm.renderOrder=2;G.scene.add(wm);
  // 빛나는 발자국: 1.6m마다 좌우 번갈아
  const hg=(()=>{const sh=pts=>{const s=new TH.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new TH.ShapeGeometry(s);};
    const a=sh([[-0.015,-0.1],[-0.075,-0.075],[-0.09,0.03],[-0.055,0.11],[-0.015,0.09]]),b=sh([[0.015,-0.1],[0.015,0.09],[0.055,0.11],[0.09,0.03],[0.075,-0.075]]);
    const pos=[...a.toNonIndexed().attributes.position.array,...b.toNonIndexed().attributes.position.array];const r=new TH.BufferGeometry();r.setAttribute("position",new TH.BufferAttribute(new Float32Array(pos),3));r.rotateX(-Math.PI/2);r.scale(1.6,1,1.6);return r;})();
  const nH=Math.floor(LEN/1.6);const hm=new TH.InstancedMesh(hg,new TH.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.8,depthWrite:false,blending:TH.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2}),nH);
  const M=new TH.Matrix4(),Q=new TH.Quaternion(),V=new TH.Vector3(),SC=new TH.Vector3(1,1,1),Y=new TH.Vector3(0,1,0);
  for(let i=0;i<nH;i++){const s=i*1.6+0.8,p=at(s),e=i%2?1:-1,x=p.x-p.dz*0.25*e,z=p.z+p.dx*0.25*e;Q.setFromAxisAngle(Y,Math.atan2(p.dx,p.dz));M.compose(V.set(x,yAt(G,x,z)+0.05,z),Q,SC);hm.setMatrixAt(i,M);}
  hm.frustumCulled=false;hm.renderOrder=3;G.scene.add(hm);
  props={m,wm,hm};return props;}
const signs=[];
function showProps(on,prints){if(on&&!props)build();if(!props)return;props.m.visible=props.wm.visible=on;props.hm.visible=on&&prints;
  if(on&&!signs.length){try{signs.push(K.sign(START[0]+3,START[1]-3,[tr(L("노루 점핑","Roe deer jumping")),tr(L("발자국을 따라 뛰어 보자","Follow the hoofprints"))],{bg:"#5a3e26"}));
    signs.push(K.sign(FINISH[0]-2.5,FINISH[1]-2,[tr(L("계곡 전망 바위","Valley overlook rock")),tr(L("관악산에 노루가 뛰논다","Roe deer frolic on Gwanaksan"))],{bg:"#2f5d2a"}));}catch(_){}}}

/* ───────── 노루와 친해지기 (전설 4단계) ───────── */
const TR={t:0,scared:0,toast:0};
function trustTick(rdt,pv){const C=CR();if(!C)return;const P=G.P;const d=Math.hypot(P.x-MEET[0],P.z-MEET[1]);
  if(d>140){if(TR.on){C.guideOff();TR.on=false;}setHud(null);return;}
  if(!TR.on){C.guideOn(MEET[0],MEET[1],0);TR.on=true;TR.t=0;}
  if(S().trust){setFlag("roe_trust");setHud(null);return;}
  const g=C.guide,dg=Math.hypot(P.x-g.x,P.z-g.z);
  if(TR.scared>0){TR.scared-=rdt;if(TR.scared<=0)C.goTo(MEET[0],MEET[1],3);setHud(L("🦌 노루가 놀랐어요","🦌 The deer got startled"),L("뛰지 말고 천천히 다가가 보자","Don't run, approach slowly"));return;}
  if(pv>9.5&&dg<30){TR.t=0;TR.scared=8;const p=at(42);C.goTo(p.x,p.z,9);if(performance.now()-TR.toast>15000){TR.toast=performance.now();K.toast(L("노루가 놀라 껑충 달아났다. 뛰지 말고 천천히!","The deer bounded away in fright. Don't run, go slowly!"));}return;}
  if(dg<9&&pv<1){TR.t+=rdt;}else if(dg>=9)TR.t=Math.max(0,TR.t-rdt*0.5);
  if(dg<26)setHud(dg<9?L("🦌 가만히... {#}/6초","🦌 Stay still... {#}/6 s",Math.min(6,Math.floor(TR.t))):L("🦌 천천히 다가가 9m 안에서 가만히 있기","🦌 Walk up slowly and stand still within 9 m"),L("숨을 고르고 노루와 눈을 맞춰 보자","Catch your breath and meet the deer's eyes"));else setHud(null);
  if(TR.t>=6){S().trust=true;ST.save();setFlag("roe_trust");setHud(null);const p=at(4);C.goTo(p.x,p.z,3);K.snd("good");}}

/* ───────── 점프 코스 경주 ───────── */
const R=API.R={state:"idle",t:0,s:0,cp:0,fails:0,count:0,mode:"quest",prevS:0,msg:0};
Object.defineProperty(API,"state",{get:()=>R.state});
const unlocked=()=>{const k=lstep();return k>=4;};
function start(){const P=G.P;if(R.state!=="idle"||P.inside||P.riding)return false;if(!unlocked())return false;
  R.mode=lstep()===4?"quest":"attack";const p=at(0.5);P.x=p.x;P.z=p.z;P.yaw=Math.atan2(p.dx,p.dz);P.mt=null;P.route=[];
  R.state="count";R.count=3;R.t=0;R.s=0;R.cp=0;R.fails=0;R.prevS=0;J.t=-1;J.h=0;jb.hidden=false;showProps(true,true);
  const C=CR();if(C){const q=at(7);C.guideOn(q.x,q.z,-Math.atan2(q.dz,q.dx));}
  try{T(()=>Move.autorun(false,true));}catch(_){}
  K.toast(L("노루가 뒤를 돌아본다. 준비!","The deer looks back. Ready!"));K.snd("rumor");return true;}
function stop(msg){if(R.state==="idle")return;R.state="idle";J.t=-1;J.h=0;jb.hidden=true;setHud(null);if(msg)K.toast(msg);}
function back(to,msg){const P=G.P,p=at(to+0.5);P.x=p.x;P.z=p.z;P.yaw=Math.atan2(p.dx,p.dz);P.mt=null;R.prevS=to+0.5;J.t=-1;J.h=0;R.fails++;K.snd("bad");
  if(performance.now()-R.msg>900){R.msg=performance.now();K.toast(msg);}}
function finish(){const secs=Math.round(R.t*10)/10;R.state="idle";jb.hidden=true;J.h=0;J.t=-1;S().runs++;
  const first=!S().best||secs<S().best;if(first)S().best=secs;ST.save();
  const C=CR();if(C){C.goTo(FINISH[0]+3,FINISH[1]+4,6);}
  setHud(L("🦌 완주! {s}초","🦌 Finished! {s} s",secs.toFixed(1)),R.fails?L("넘어진 횟수 {#}","Stumbles: {#}",R.fails):L("한 번도 안 넘어졌다!","Not a single stumble!"));setTimeout(()=>{if(R.state==="idle")setHud(null);},6000);
  K.score("deer_jump",secs,{better:"low",unit:"s",name:L("노루 점핑 타임 어택","Roe deer jumping time attack")});
  let bonus="";if(S().day!==K.day()){S().day=K.day();ST.save();const r=K.grant("roejump","daily",{xp:60,money:3000,why:L("노루 점핑 완주","Roe deer jumping finish")});const t=K.gotTxt(r);if(t)bonus=" "+L("오늘의 완주 보너스 {s}","Today's finish bonus {s}",t);}
  if(R.mode==="quest"){S().course=true;ST.save();setFlag("roe_course");K.toast(L("노루를 따라 전망 바위까지 왔다! 기록 {s}초.","You followed the deer all the way to the overlook rock! Time {s} s.",secs.toFixed(1))+bonus);}
  else K.toast(L("노루 점핑 {s}초{s}","Roe deer jumping {s} s{s}",secs.toFixed(1),first?L(", 내 최고 기록!",", personal best!"):"")+bonus);
  K.snd("levelup");}
function raceTick(rdt){const P=G.P,sp=Math.max(0.0001,G.speed||1),gdt=rdt*sp;
  if(R.state==="count"){R.count-=rdt;setHud(R.count>0?L("🦌 {#}","🦌 {#}",Math.ceil(R.count)):L("🦌 출발!","🦌 Go!"),L("Space 또는 J, 휴대폰은 🦌 버튼으로 점프","Jump with Space or J, or the 🦌 button on phones"));
    const p=at(0.5);P.x=p.x;P.z=p.z;if(R.count<=0){R.state="run";K.snd("good");}return;}
  if(R.state!=="run")return;if(P.inside||P.riding){stop(L("노루 점핑이 끝났어요","The roe deer jumping ended"));return;}
  R.t+=gdt;
  if(J.t>=0){J.t+=gdt;if(J.t>(J.weak?JT_W:JT))J.t=-1;}J.h=J.t>=0?jumpH(J.t,J.weak):0;
  const pr=proj(P.x,P.z);const s=pr.s;
  if(pr.d>OFF){back(cpBefore(R.prevS),L("등산로 밖은 식생 보호 구역이에요. 체크포인트로!","Off the trail is a plant protection zone. Back to the checkpoint!"));return;}
  if(pr.d<HALF+0.5){for(const g of LOGS)if(R.prevS<g&&s>=g&&J.h<LOG_H){back(g-2.5,L("통나무에 걸려 휘청! 뛰어넘자.","Tripped on a log! Jump over it."));return;}
    if(J.h<0.05&&water(s)){back(cpBefore(s),L("첨벙! 징검돌 사이는 뛰어 건너요.","Splash! Jump between the stepping stones."));return;}}
  R.prevS=s;const cp=cpBefore(s);if(cp>R.cp){R.cp=cp;K.snd("coin");}
  // 안내 노루: 내 앞 9~13m를 껑충껑충
  const C=CR();if(C){const ahead=Math.min(LEN,s+11),q=at(ahead);C.goTo(q.x,q.z,Math.max(5,Math.min(12,(ahead-proj(C.guide.x,C.guide.z).s)*1.2)));}
  const ci=CPS.indexOf(R.cp);setHud(L("🦌 노루 점핑 {s}초","🦌 Roe deer jumping {s} s",R.t.toFixed(1)),L("체크포인트 {#}/{#}, 남은 거리 {#}m","Checkpoint {#}/{#}, {#} m to go",ci,CPS.length-1,Math.max(0,Math.round(LEN-s))));
  if(s>=LEN-2)finish();}

/* ───────── 노루 목격(이스터에그, 칭찬) ───────── */
addEventListener("gwanak:roe",e=>{const d=e.detail||{};if(d.type!=="seen")return;S().seen++;if(d.white)S().white++;ST.save();
  try{const LS=LG().S;if(!LS.eggs.roe_seen)LG().egg("roe_seen");if(d.white&&!LS.eggs.roe_white)LG().egg("roe_white");}catch(_){}
  if(d.white)NPC.whiteNews=true;});

/* ───────── 특수 NPC: 노루 jumping 선배 ───────── */
const NPC={obj:null,x:0,z:0,tx:0,tz:0,bub:null,bubT:0,sayT:8,whiteNews:false,spot:null};
const NAME=L("노루 jumping 선배","The '노루 jumping' senior");
const SRC=L("실화: 서울신문 2019.5.20 칼럼, 경향신문 1981.1.29 기사 인용. 선배는 지어낸 인물.","True story: Seoul Shinmun column (May 20, 2019) citing Kyunghyang Shinmun (Jan 29, 1981). The senior is fictional.");
const LAW=()=>{const b=T(()=>G.BYDONG.get("15"),null),c=T(()=>G.BYDONG.get("17"),null);const a=b&&b.c||[59.5,-33.9],d=c&&c.c||[72.2,-89.5];return [(a[0]+d[0])/2+14,(a[1]+d[1])/2];};
const BUD=()=>{const B=G.BUDLE;if(!B||!B.p)return [446,380];const c=B.c||[B.p.reduce((s,q)=>s+q[0],0)/B.p.length,B.p.reduce((s,q)=>s+q[1],0)/B.p.length];const q=B.p[0];return [q[0]+(c[0]-q[0])*0.25,q[1]+(c[1]-q[1])*0.25];};
function freeNear(p){for(let r=0;r<30;r+=2)for(let a=0;a<6.28;a+=0.8){const x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r;if(!G.buildingAt(x,z,1.5))return [x,z];}return p;}
function npcHome(){const h=K.hour();const base=(h>=9&&h<17)?LAW():BUD();return freeNear(base);}
function npcBuild(){if(NPC.obj)return;let o=null;try{o=ASSETS.makePerson("prof",{top:"#7a5636",bot:"#3b3b44",extra:["cap"]});}catch(_){}if(!o)o=G.person("#7a5636");
  const lab=T(()=>G.makeLabel(tr(NAME),tr(L("1981년 면접 동문","1981 interview alum"))),null);if(lab){lab.scale.multiplyScalar(0.55);lab.position.y=2.55;o.add(lab);}
  const h=npcHome();NPC.x=NPC.tx=h[0];NPC.z=NPC.tz=h[1];o.position.set(NPC.x,yAt(G,NPC.x,NPC.z),NPC.z);G.scene.add(o);NPC.obj=o;}
function bubble(txt){if(!NPC.obj)return;if(NPC.bub){NPC.obj.remove(NPC.bub);T(()=>{NPC.bub.material.map.dispose();NPC.bub.material.dispose();});}const s=T(()=>G.makeLabel(tr(txt)),null);if(!s)return;s.scale.multiplyScalar(0.5);s.position.y=3.3;NPC.obj.add(s);NPC.bub=s;NPC.bubT=4.5;}
const QUIPS=[L("Kwanak mountain 노루 jumping!","Kwanak mountain 노루 jumping!"),L("teacher of 법대에게 인사했니?","Said hi to the teacher of 법대?"),L("you need no energy! 참으라는 뜻이야","you need no energy! It means hang in there"),L("영어는 마음이야. 뜻만 통하면 돼","English is about heart. As long as it gets across"),L("1981년 1월, 그날도 이렇게 추웠지","January 1981. It was this cold that day too"),L("노루는 오늘도 뛴다. 관악산에서","The deer still jumps today. On Gwanaksan")];
function npcTick(rdt){const P=G.P;const d=Math.hypot(P.x-NPC.x,P.z-NPC.z);if(!NPC.obj){if(d<400||Math.hypot(P.x-LAW()[0],P.z-LAW()[1])<400)npcBuild();else return;}
  const o=NPC.obj;o.visible=!P.inside&&Math.hypot(G.camera.position.x-NPC.x,G.camera.position.z-NPC.z)<260;
  // 집 자리 바꾸기(낮 법대, 새벽과 저녁 버들골): 멀면 순간 이동(아무도 안 볼 때), 가까우면 어슬렁
  if(!NPC.tick||NPC.tick--<=0){NPC.tick=180;const h=npcHome();if(Math.hypot(h[0]-NPC.x,h[1]-NPC.z)>60&&d>120){NPC.x=NPC.tx=h[0];NPC.z=NPC.tz=h[1];}else if(d>4){const a=Math.random()*6.28,r=2+Math.random()*6;const q=freeNear([h[0]+Math.cos(a)*r,h[1]+Math.sin(a)*r]);NPC.tx=q[0];NPC.tz=q[1];}}
  const dx=NPC.tx-NPC.x,dz=NPC.tz-NPC.z,dl=Math.hypot(dx,dz);if(dl>0.2&&d>3.5){const s=Math.min(dl,1.3*rdt*Math.max(1,G.speed||1));NPC.x+=dx/dl*s;NPC.z+=dz/dl*s;o.rotation.y=Math.atan2(dx,dz);}else if(d<8)o.rotation.y=Math.atan2(P.x-NPC.x,P.z-NPC.z);
  o.position.set(NPC.x,yAt(G,NPC.x,NPC.z),NPC.z);
  if(NPC.bubT>0){NPC.bubT-=rdt;if(NPC.bubT<=0&&NPC.bub){o.remove(NPC.bub);NPC.bub=null;}}
  NPC.sayT-=rdt;if(d<14&&NPC.sayT<=0&&!P.inside){NPC.sayT=10+Math.random()*8;
    if(NPC.whiteNews)bubble(L("흰 노루를 봤다고? 1981년에도 못 본 거야!","You saw a white roe deer? Not even 1981 had that!"));
    else if((P.st||0)<35)bubble(L("you need no energy! 자, 이리 와 봐","you need no energy! Here, come over"));
    else bubble(QUIPS[Math.floor(Math.random()*QUIPS.length)]);}}
function npcCard(){const P=G.P,k=lstep();S().npcTalk++;ST.save();const lines=[];
  const atLaw=Math.hypot(P.x-LAW()[0],P.z-LAW()[1])<90;
  lines.push(L("\"Kwanak mountain 노루 jumping! 아, 반가워서 그래. 1981년식 인사야.\"","\"Kwanak mountain 노루 jumping! Oh, I'm just happy to see you. It's a 1981-style greeting.\""));
  if(atLaw)lines.push(L("\"teacher of 법대에게 인사했니? 법대 교수님 말이야. 그 해 면접 기록에 그렇게 남았거든. 지금 생각하면 그 말도 참 다정해.\"","\"Did you say hi to the teacher of 법대? He means a law school professor. That's how it went down in that year's interview record. Thinking back, it's a rather sweet way to put it.\""));
  else lines.push(L("\"그 해 면접에서는 '관악산에 노루가 뛰논다'를 영어로 해 보라고 했어. 누군가 Kwanak mountain 노루 jumping이라고 했지. 신문에도 났고. 떨어진 사람은 없었어.\"","\"That year's interview asked us to say 'Roe deer frolic on Gwanaksan' in English. Someone said Kwanak mountain 노루 jumping. It made the papers. Nobody failed.\""));
  let buff="";if((P.st||0)<50&&S().buff!==K.day()){S().buff=K.day();ST.save();const mx=T(()=>window.Vitals.stMax,100)||100;P.st=Math.min(mx,(P.st||0)+20);buff=L("체력 +20","Stamina +20");
    lines.push(L("\"you need no energy! 너는 참아 다오, 그 말을 그렇게 옮겼다더라. 그래도 참지 말고 이거 마셔. 보리차야.\"","\"you need no energy! That's how 'please bear with it' got translated, they say. But don't bear it, drink this. It's barley tea.\""));}
  if(NPC.whiteNews){NPC.whiteNews=false;lines.push(L("\"흰 노루를 봤다며? 색만 다른 똑같은 노루야. 그래도 그런 날은 평생 기억나지.\"","\"You saw a white roe deer? Same deer, just a different color. Still, you remember days like that forever.\""));}
  if(k<0)lines.push(L("\"법대 앞에 가 보게. 그 해 이야기를 해 줄 사람이 있을 거야.\"","\"Head to the front of the law school. Someone there will tell you about that year.\""));
  else if(k<=1)lines.push(L("\"15동에 면접 재현 부스가 있대. 어떤 답을 해도 괜찮아. 그 해에도 다 괜찮았어.\"","\"There's an interview reenactment booth in Bldg 15. Any answer is fine. It was all fine that year too.\""));
  else if(k<=3)lines.push(L("\"공대 계곡길로 가. 노루는 뛰는 사람을 싫어해. 천천히 가서 가만히 있어 봐.\"","\"Go up the engineering valley trail. Deer don't like people who run. Walk slowly and just stand still.\""));
  else if(k===4)lines.push(L("\"이제 자네 차례야. 노루 따라 뛰어. 진짜 Kwanak mountain 노루 jumping!\"","\"Now it's your turn. Follow the deer and jump. A real Kwanak mountain 노루 jumping!\""));
  else lines.push(S().best?L("\"자네 기록이 {s}초라고? 내가 다 뿌듯하네. 하루 한 번은 노루 보러 가.\"","\"Your record is {s} seconds? I'm so proud. Go see the deer once a day.\"",S().best.toFixed(1)):L("\"그 칭호, 자랑스럽게 달고 다녀. 나도 그 문장이 자랑스러워.\"","\"Wear that title proudly. I'm proud of that sentence too.\""));
  G.cardOpen("🦌 "+NAME,L("1981년 면접 동문(지어낸 인물)","1981 interview alum (fictional)"),`${lines.map(s=>`<p>${E(s)}</p>`).join("")}${buff?`<p class="note">${E(buff)}</p>`:""}<p class="note" style="opacity:.75">${E(SRC)}</p>`);
  G.act(L("고마워요","Thanks"),G.closeCard,true);K.snd("rumor");}
K.spot(()=>NPC.obj&&!G.P.inside&&Math.hypot(G.P.x-NPC.x,G.P.z-NPC.z)<4.5,npcCard,()=>L("{s}와 이야기하기","Talk to {s}",tr(NAME)));
K.spot(()=>R.state==="idle"&&unlocked()&&!G.P.inside&&Math.hypot(G.P.x-START[0],G.P.z-START[1])<7,start,()=>lstep()===4?L("🦌 노루 따라 점프 코스 시작","🦌 Start the jump course with the deer"):L("🦌 노루 점핑 타임 어택 (최고 {s})","🦌 Roe deer jumping time attack (best {s})",S().best?S().best.toFixed(1)+"s":"-"));

/* ───────── 매 프레임 ───────── */
let last=performance.now(),pv=0,px0=G.P.x,pz0=G.P.z,slow=0;
function frame(now){const rdt=Math.min(0.1,(now-last)/1000);last=now;
  try{const P=G.P,sp=Math.max(0.0001,G.speed||1);const mv=Math.hypot(P.x-px0,P.z-pz0)/Math.max(0.001,rdt)/sp;px0=P.x;pz0=P.z;pv+=(mv-pv)*Math.min(1,rdt*6);
    raceTick(rdt);
    if(R.state==="idle"){const k=lstep();
      if(k===3&&!P.inside)trustTick(rdt,pv);
      else if(TR.on&&k!==3){TR.on=false;}
      // 출발점의 안내 노루(4단계, 다 푼 뒤 타임 어택)
      if(k>=4&&!TR.on){const C=CR();const dS=Math.hypot(P.x-START[0],P.z-START[1]);if(C){if(dS<120&&!C.guide.active){const q=at(6);C.guideOn(q.x,q.z,-Math.atan2(q.dz,q.dx));}else if(dS>160&&C.guide.active&&!NPC.finishWait)C.guideOff();}}}
    if((slow+=rdt)>0.5){slow=0;const dc=Math.hypot(P.x-146,P.z-1630);const k=lstep();showProps(dc<450&&k>=3,k>=4||R.state!=="idle");}
    if(props&&props.hm.visible)props.hm.material.opacity=0.55+Math.sin(now/380)*0.25;
    npcTick(rdt);}catch(e){if(!API._err){API._err=1;console.warn("[roe-jump]",e);}}
  requestAnimationFrame(frame);}
requestAnimationFrame(frame);
Object.assign(API,{start,stop,jump,NPC,npcCard,build,get J(){return J;},trust:()=>TR,ready:true});
console.log("[ROEJUMP] ready, course",Math.round(LEN)+"m");
});
})();
