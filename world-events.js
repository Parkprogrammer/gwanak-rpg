/* 월드 이벤트 타임 (world-events.js) — window.WorldEv
   길드워2의 '모든 맵에서 같은 시각에 시작하는 월드 보스'처럼, 한국 시간으로 정해진 때 캠퍼스 전체 이벤트가 열린다.
   매시 :10, :40에 6분 (공동 보스 :20 :50, 번개 모임 :00 :30과 안 겹친다). 혼자 하기에서도 같은 시각이라 친구와 약속하기 쉽다.
   회차(30분 단위 slot)마다 셋 중 하나가 돌아가며 열린다:
     📝 중간고사 폭풍: 내 주변에 '문제지 회오리' 6개가 생긴다. 가까이 가면(4m) 걷어 낸다. 하나에 12점.
     🖱️ 수강신청 대란: 9시 정각의 그 화면. 담아 둔 세 과목을 정원이 차기 전에 누른다. 빠를수록 점수.
     💺 열람실 자리 전쟁: 빈자리가 초록으로 깜박일 때 누른다(8번).
   기여: 점수만큼 단과대 대항전(Cup.add, 회차 번호를 같이 보내 서버가 '이번 회차 단과대 기여'를 따로 센다), 경험치(Balance "event"),
   랭킹 window.Scores.report("wev", 누계). 회차마다 한 번만 보상(놓쳐도 30분 뒤 다음 회차가 있다. 영구 손해 없음).
   알림: 2분 전 Notify, 진행 중에는 화면 위 가운데 작은 띠(참여 버튼). 자동 테스트(navigator.webdriver)에서는 띠, 알림을 끈다.
   저장: localStorage gwanak-wev-v1 + RPGSave.register("wev"). 테스트: node tests/compnode.js */
(function(){
"use strict";
if(window.WorldEv)return;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const KEY="gwanak-wev-v1",KST=9*3600e3,SLOT=1800e3,START=10*60e3,LEN=6*60e3;
const KINDS=[
 {id:"storm",ic:"📝",n:L("중간고사 폭풍","Midterm Storm"),d:L("캠퍼스에 문제지 회오리가 몰아쳐요. 가까이 가서 걷어 내요.","Exam-paper whirlwinds sweep the campus. Walk up to them to clear them.")},
 {id:"reg",ic:"🖱️",n:L("수강신청 대란","Course Registration Rush"),d:L("9시 정각의 그 화면. 담아 둔 세 과목을 정원이 차기 전에 눌러요.","That 9 o'clock screen. Grab your three saved courses before they fill up.")},
 {id:"seat",ic:"💺",n:L("열람실 자리 전쟁","Reading Room Seat War"),d:L("빈자리가 초록으로 깜박일 때 눌러요.","Tap when a free seat blinks green.")}];
L("월드 이벤트","World event");L("참여","Join");L("곧 시작","Starting soon");L("진행 중","Live");L("다음 이벤트","Next event");L("이번 회차 단과대 기여","College share this round");
L("이번 회차는 이미 보상을 받았어요","You already got this round's reward");L("이벤트 시간이 아니에요","No event right now");
L("월드 이벤트 시간표","World event schedule");L("매시 :10, :40에 6분 동안 (한국 시간). 공동 보스(:20, :50), 번개 모임(:00, :30)과 엇갈려요.","Every hour at :10 and :40 for 6 minutes (KST). Alternates with co-op bosses (:20, :50) and meetups (:00, :30).");
L("문제지 회오리 {s}/{s}","Paper whirlwinds {s}/{s}");L("{s}분 {s}초 남음","{s}m {s}s left");L("{s}분 뒤","in {s} min");L("{s}점 획득","{s} pts earned");
L("월드 이벤트 2분 전: {s}","World event in 2 minutes: {s}");L("월드 이벤트 시작: {s}","World event started: {s}");
L("과목을 정원 전에 담았어요","Got the course before it filled");L("정원 마감","Class full");L("담아 둔 과목","Saved courses");
L("열람실","Reading room");L("자리 잡았다!","Got a seat!");L("놓쳤다","Missed");L("결과","Result");L("내 누적 기여","My total");L("기록","Records");
L("가상 상대 기준(혼자 하기)","vs virtual rivals (solo)");L("회오리를 걷어 냈다 +12","Cleared a whirlwind +12");L("닫기","Close");L("시작","Start");
const COURSES=["대학글쓰기 1","미적분학 1","일반물리학","경제원론","통계학","프로그래밍 기초","철학개론","심리학개론","한국사","대학영어 2","일반화학","선형대수"];/*i18n-skip*/
const CEN=["College Writing 1","Calculus 1","General Physics","Principles of Economics","Statistics","Intro to Programming","Intro to Philosophy","Intro to Psychology","Korean History","College English 2","General Chemistry","Linear Algebra"];
COURSES.forEach((k,i)=>L(k,CEN[i]));

let S={v:1,done:{},tot:0,best:{},n:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null;
const now=()=>T(()=>window.__net&&__net.now?__net.now():Date.now(),Date.now());
const slotNo=(t=now())=>Math.floor((t+KST)/SLOT);
function kindOf(slot){return KINDS[((slot%KINDS.length)+KINDS.length)%KINDS.length];}
/* 지금 상태: {slot, kind, live, startAt, endAt, left} */
function state(t=now()){const s=slotNo(t),base=s*SLOT-KST,st=base+START,en=st+LEN;
  if(t>=st&&t<en)return {slot:s,kind:kindOf(s),live:true,startAt:st,endAt:en,left:en-t};
  const ns=t<st?s:s+1,nst=ns*SLOT-KST+START;return {slot:ns,kind:kindOf(ns),live:false,startAt:nst,endAt:nst+LEN,left:nst-t};}
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return [Math.floor(s/60),s%60];};
function toast(t){try{G.toast(t);}catch(_){}}
function notify(t){if(navigator.webdriver)return;try{if(window.Notify&&Notify.push){Notify.push({title:t,type:"event",priority:2});return;}}catch(_){}toast(t);}

/* ── 보상 ── */
function reward(slot,kind,score){if(S.done[slot])return null;score=Math.max(0,Math.min(100,Math.round(score)));S.done[slot]={k:kind,s:score};
  const ks=Object.keys(S.done).map(Number).sort((a,b)=>a-b);while(ks.length>60)delete S.done[ks.shift()];
  S.tot+=score;S.n++;S.best[kind]=Math.max(S.best[kind]||0,score);save();
  const xp=Math.round(20+score*1.2);let got={xp};
  try{if(window.Balance&&Balance.grant){if(!Balance.caps.wev)Balance.caps.wev={label:"월드 이벤트",xp:500,money:20000,rep:6,free:4};got=Balance.grant("wev","wev:"+kind,{xp,why:"월드 이벤트"})||got;}else RPG._.xp(xp,"월드 이벤트");}catch(_){}
  let cup=0;try{cup=window.Cup?Cup.add(score,"event",{ev:slot}):0;}catch(_){}
  try{window.Cup&&Cup.report("wev",S.tot,{unit:"점"});}catch(_){}
  try{window.CompHub&&CompHub.refresh();}catch(_){}
  return {score,xp:got.xp||0,cup};}

/* ── 📝 중간고사 폭풍: 3D 회오리 6개(스프라이트 하나씩, 이벤트가 끝나면 지운다) ── */
let storm=null;
function stormTex(TH){const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");const g=x.createRadialGradient(64,64,6,64,64,62);g.addColorStop(0,"#ffffffee");g.addColorStop(.5,"#9fb6ff88");g.addColorStop(1,"#9fb6ff00");x.fillStyle=g;x.fillRect(0,0,128,128);
  x.font="56px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("📝",64,66);const t=new TH.CanvasTexture(c);t.colorSpace=TH.SRGBColorSpace||t.colorSpace;return t;}
function stormStart(st){const TH=window.THREE;if(!TH||!G||!G.scene||storm&&storm.slot===st.slot)return;stormEnd();const P=G.P;const tex=stormTex(TH);const mat=new TH.SpriteMaterial({map:tex,transparent:true,depthWrite:false});
  const pts=[];let tries=0;while(pts.length<6&&tries++<60){const a=Math.random()*Math.PI*2,r=40+Math.random()*110;let x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;const f=T(()=>G.freeSpot(x,z,x+1,z),null);if(f){x=f[0];z=f[1];}
    if(pts.some(p=>Math.hypot(p.x-x,p.z-z)<25))continue;const s=new TH.Sprite(mat);s.scale.set(3.2,3.2,1);s.position.set(x,T(()=>G.hAt(x,z),0)+2.2,z);s.name="wevStorm";G.scene.add(s);pts.push({x,z,s,got:false});}
  storm={slot:st.slot,pts,mat,tex,got:0};try{QuestNav&&QuestNav.refresh&&QuestNav.refresh();}catch(_){}}
function stormEnd(){if(!storm)return;for(const p of storm.pts)if(p.s.parent)p.s.parent.remove(p.s);storm.mat.dispose();storm.tex.dispose();storm=null;try{QuestNav&&QuestNav.refresh&&QuestNav.refresh();}catch(_){}}
function stormTick(){if(!storm||!G||!G.P)return;const P=G.P;const t=performance.now()/400;for(const p of storm.pts){if(p.got)continue;p.s.material.rotation=t;
    if(!P.inside&&Math.hypot(P.x-p.x,P.z-p.z)<4.2){p.got=true;storm.got++;p.s.visible=false;snd("good");toast("🌪️ "+L("회오리를 걷어 냈다 +12","Cleared a whirlwind +12"));
      if(storm.got>=storm.pts.length||storm.got>=6){const r=reward(storm.slot,"storm",storm.got*12+28);if(r)toast(`📝 ${L("{s}점 획득","{s} pts earned").replace("{s}",r.score)}`);}}}
  const st=state();if(!st.live||st.slot!==storm.slot){if(!S.done[storm.slot]&&storm.got)reward(storm.slot,"storm",storm.got*12);stormEnd();}}

/* ── 🖱️ 수강신청 대란 (카드 안 미니게임, 약 20초) ── */
let game=null;
function endGame(){if(game){clearInterval(game.iv);clearTimeout(game.t);}game=null;}
function gReg(el,done){const pick=[];while(pick.length<3){const i=Math.floor(Math.random()*COURSES.length);if(!pick.includes(i))pick.push(i);}
  const cap=COURSES.map(()=>20+Math.floor(Math.random()*20));const got=new Set();let t0=performance.now(),score=0;
  el.innerHTML=`<p class="note">${L("담아 둔 과목","Saved courses")}: ${pick.map(i=>"<b>"+E(COURSES[i])+"</b>").join(", ")}</p><div class="wevG" style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px"></div><p class="note wevS"></p>`;
  const Gd=el.querySelector(".wevG"),St=el.querySelector(".wevS");
  const draw=()=>{Gd.innerHTML=COURSES.map((c,i)=>{const full=cap[i]<=0,mine=got.has(i),want=pick.includes(i);return `<button type="button" data-i="${i}" ${full||mine?"disabled":""} style="padding:6px 4px;font-size:12px;${want?"border:2px solid #f0b33a;":""}${mine?"background:#2e7d4f;":""}">${E(c)}<br><small>${mine?"✅":full?L("정원 마감","Class full"):cap[i]}</small></button>`;}).join("");};
  draw();game={el,iv:setInterval(()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}for(let i=0;i<cap.length;i++)if(!got.has(i))cap[i]=Math.max(0,cap[i]-(Math.random()<0.75?Math.ceil(Math.random()*3):0));draw();
    if(pick.every(i=>got.has(i)||cap[i]<=0)){const s=score;endGame();setTimeout(()=>done(s),400);}},350)};
  Gd.onclick=e=>{const b=e.target.closest("button");if(!b||!game)return;const i=+b.dataset.i;if(cap[i]<=0||got.has(i))return;got.add(i);snd("click");
    if(pick.includes(i)){const sec=(performance.now()-t0)/1000;score+=Math.max(12,Math.round(34-sec*2));St.textContent="✅ "+L("과목을 정원 전에 담았어요","Got the course before it filled");}else{score=Math.max(0,score-5);St.textContent="❌";}draw();};}
/* ── 💺 열람실 자리 전쟁 ── */
function gSeat(el,done){let round=0,score=0,lit=-1,litAt=0;el.innerHTML=`<p class="note">${L("열람실","Reading room")}</p><div class="wevG" style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px">${Array.from({length:24},(_,i)=>`<button type="button" data-i="${i}" style="height:30px;padding:0;background:#3a3f48">💺</button>`).join("")}</div><p class="note wevS">0/8</p>`;
  const bs=[...el.querySelectorAll("[data-i]")],St=el.querySelector(".wevS");
  const next=()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}if(lit>=0)bs[lit].style.background="#3a3f48";if(round>=8){const s=score;endGame();setTimeout(()=>done(Math.min(100,s)),300);return;}
    lit=Math.floor(Math.random()*24);litAt=performance.now();bs[lit].style.background="#3fbf6a";round++;game.t=setTimeout(()=>{if(game){St.textContent=`${L("놓쳤다","Missed")} ${round}/8`;next();}},Math.max(520,1100-round*60));};
  el.querySelector(".wevG").onclick=e=>{const b=e.target.closest("button");if(!b||!game)return;const i=+b.dataset.i;clearTimeout(game.t);
    if(i===lit){const ms=performance.now()-litAt;score+=Math.max(5,Math.round(14-ms/90));snd("click");St.textContent=`${L("자리 잡았다!","Got a seat!")} ${round}/8`;}else{snd("error");St.textContent=`${L("놓쳤다","Missed")} ${round}/8`;}next();};
  game={el};game.t=setTimeout(next,600);}
function play(){G=window.__g||G;const st=state();if(!st.live){toast(L("이벤트 시간이 아니에요","No event right now"));return;}if(S.done[st.slot]){toast(L("이번 회차는 이미 보상을 받았어요","You already got this round's reward"));return;}
  const k=st.kind;if(k.id==="storm"){stormStart(st);toast(`${k.ic} ${k.n}: ${k.d}`);try{if(!$("card").hidden)G.closeCard();}catch(_){}return;}
  endGame();G.cardOpen(`${k.ic} ${k.n}`,L("월드 이벤트","World event"),`<p class="note">${E(k.d)}</p><div id="wevGame"></div>`);G.act(L("닫기","Close"),()=>{endGame();G.closeCard();});
  (k.id==="reg"?gReg:gSeat)($("wevGame"),score=>{const r=reward(st.slot,k.id,score);snd(r&&r.score>=60?"levelup":"good");result(k,r,st.slot);});}
function shares(slot){const srv=T(()=>Cup.S.srv,null);if(srv&&srv.ev&&srv.ev.id===slot)return {live:true,col:srv.ev.col};
  if(!window.Cup)return null;const col={};for(const c of Cup.COLS){const h=Math.abs(Math.sin(slot*12.9898+c.length*78.233)*43758.5)%1;col[c]=Math.round(40+h*400);}const me=T(()=>Cup.college(),null);if(me&&S.done[slot])col[me]+=S.done[slot].s;return {live:false,col};}
function shareHTML(slot){const sh=shares(slot);if(!sh)return "";const rows=Object.entries(sh.col).sort((a,b)=>b[1]-a[1]).slice(0,5);const me=T(()=>Cup.college(),null);
  return `<p class="note">${L("이번 회차 단과대 기여","College share this round")}${sh.live?"":" ("+L("가상 상대 기준(혼자 하기)","vs virtual rivals (solo)")+")"}</p>${rows.map(([c,v],i)=>`<div style="${c===me?"font-weight:700":""}">${i+1}. ${E(Cup.shortName(c))} <small>${v}</small></div>`).join("")}`;}
function result(k,r,slot){if(!G)return;G.cardOpen(`${k.ic} ${k.n}`,L("결과","Result"),`<p style="text-align:center;font-size:20px">${r?L("{s}점 획득","{s} pts earned").replace("{s}",r.score):"-"}</p>${r?`<p class="note">+${r.xp} XP, 🏆 +${r.cup}</p>`:""}${shareHTML(slot)}`);G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function open(){G=window.__g||G;if(!G)return;const st=state();const [m,s]=mmss(st.left);const nx=[0,1,2].map(i=>{const sl=(st.live?st.slot+1:st.slot)+i;const k=kindOf(sl);const at=new Date(sl*SLOT-KST+START+KST);return `${k.ic} ${E(k.n)} <small>${String(at.getUTCHours()).padStart(2,"0")}:${String(at.getUTCMinutes()).padStart(2,"0")}</small>`;});
  G.cardOpen("⚡ "+L("월드 이벤트 시간표","World event schedule"),st.live?`${st.kind.ic} ${st.kind.n}, ${L("{s}분 {s}초 남음","{s}m {s}s left").replace("{s}",m).replace("{s}",s)}`:L("다음 이벤트","Next event")+" "+L("{s}분 뒤","in {s} min").replace("{s}",Math.ceil(st.left/60000)),
   `<p class="note">${L("매시 :10, :40에 6분 동안 (한국 시간). 공동 보스(:20, :50), 번개 모임(:00, :30)과 엇갈려요.","Every hour at :10 and :40 for 6 minutes (KST). Alternates with co-op bosses (:20, :50) and meetups (:00, :30).")}</p>
    ${st.live?`<p><b>${st.kind.ic} ${E(st.kind.n)}</b>: ${E(st.kind.d)}</p>${storm&&storm.slot===st.slot?`<p>${L("문제지 회오리 {s}/{s}","Paper whirlwinds {s}/{s}").replace("{s}",storm.got).replace("{s}",storm.pts.length)}</p>`:""}${shareHTML(st.slot)}`:""}
    <p>${nx.join("<br>")}</p><p class="note">${L("내 누적 기여","My total")} ${S.tot}, ${L("기록","Records")}: ${KINDS.map(k=>`${k.ic} ${S.best[k.id]||0}`).join(" ")}</p>`);
  if(st.live&&!S.done[st.slot])G.act("⚡ "+L("참여","Join"),play,true);G.act(L("닫기","Close"),()=>G.closeCard());}

/* ── 띠와 알림 ── */
let band=null,lastNote=-1,lastStart=-1;
function bandTick(){const st=state();const show=st.live&&!S.done[st.slot]&&!navigator.webdriver&&!document.body.classList.contains("ui-clean");
  if(!st.live&&st.left<=120e3&&lastNote!==st.slot){lastNote=st.slot;notify("⚡ "+L("월드 이벤트 2분 전: {s}","World event in 2 minutes: {s}").replace("{s}",st.kind.n));}
  if(st.live&&lastStart!==st.slot){lastStart=st.slot;if(!S.done[st.slot]){notify("⚡ "+L("월드 이벤트 시작: {s}","World event started: {s}").replace("{s}",st.kind.n));snd("click");}}
  if(!show){if(band)band.style.display="none";return;}
  if(!band){band=document.createElement("div");band.id="wev-band";band.style.cssText="position:fixed;left:50%;top:38px;transform:translateX(-50%);z-index:57;background:rgba(40,30,80,.9);color:#fff;border:1px solid #9f8cff66;border-radius:14px;padding:4px 6px 4px 12px;font:600 13px sans-serif;display:flex;gap:8px;align-items:center";
    band.innerHTML=`<span class="t"></span><button type="button" style="padding:2px 10px;border-radius:10px">${L("참여","Join")}</button>`;band.querySelector("button").onclick=e=>{e.stopPropagation();play();};band.querySelector(".t").onclick=()=>open();document.body.appendChild(band);}
  band.style.display="flex";const [m,s]=mmss(st.left);band.querySelector(".t").textContent=`⚡ ${st.kind.ic} ${st.kind.n} ${m}:${String(s).padStart(2,"0")}${storm&&storm.slot===st.slot?` (${storm.got}/${storm.pts.length})`:""}`;}
function navItems(){if(!storm)return [];return storm.pts.filter(p=>!p.got).slice(0,1).map(p=>({id:"wev:storm",title:"📝 "+L("중간고사 폭풍","Midterm Storm"),sub:L("문제지 회오리 {s}/{s}","Paper whirlwinds {s}/{s}").replace("{s}",storm.got).replace("{s}",storm.pts.length),kind:"event",x:p.x,z:p.z,priority:880,r:4,reward:12}));}
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!G.scene||!R){setTimeout(boot,700);return;}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("wev",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,done:{},tot:0,best:{},n:0},o);save();}}});}catch(_){}
  try{QuestNav&&QuestNav.register&&QuestNav.register(navItems,"월드 이벤트");}catch(_){}
  try{window.CompHub&&CompHub.add("wev",{icon:"⚡",name:L("월드 이벤트","World event"),open,sub:()=>{const st=state();return st.live?`${st.kind.ic} ${st.kind.n}, ${L("진행 중","Live")}`:`${st.kind.ic} ${st.kind.n}, ${L("{s}분 뒤","in {s} min").replace("{s}",Math.ceil(st.left/60000))}`;},badge:()=>{const st=state();return st.live&&!S.done[st.slot]?L("진행 중","Live"):"";}});}catch(_){}
  setInterval(()=>{if(!T(()=>R.started,false))return;bandTick();stormTick();},500);}
boot();
window.WorldEv={KINDS,state,slotNo,kindOf,play,open,reward,get S(){return S;},get storm(){return storm;},stormStart,stormEnd,_game:()=>game};
})();
