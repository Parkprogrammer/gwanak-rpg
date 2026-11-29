/* 관악 적응 튜토리얼 (tutorial.js) — window.Tutorial
   core-loop.js의 '첫걸음'(이유 고르기 → 목표 4개)이 끝난 뒤 이어지는 짧은 단계형 퀘스트 체인. 첫걸음을 대신하지 않는다.
   - 단계마다 30초~1분, 실제 행동을 감지해 완료. 화면의 해당 버튼에 고리, 화살표로 짚어 준다. 언제든 '건너뛰기', '끄기'.
   - 첫걸음에서 이미 한 것(말 걸기, 셔틀/학식, 📅 오늘 카드)은 "첫걸음에서 했어요"로 저절로 넘어간다(중복 진입 없음).
   - 신분별로 1~2단계가 바뀐다: 등산객은 연주대 방향(관악산 입구 안내판), 셔틀 기사는 운행 시작, 고양이, 오리는 탈것 단계를 뺀다.
   - 보상은 작게, balance.js(Balance.grant("quest","tut:…"))를 거친다. 끝내면 칭호 「관악 적응 완료」.
   - 이미 하던 플레이어에게는 시작하지 않는다. 다시 보기는 게임 메뉴 › 여정 탭의 '🎓 튜토리얼 다시 보기'에만.
   - 자동 테스트(navigator.webdriver)에서는 꺼져 있고 ?tut=1이면 첫걸음과 상관없이 바로 켠다.
   - 진행 중엔 body.tut-on (알림은 중요 이상만, ui-notify.js).
   저장 localStorage "gwanak-tut-v1" + RPGSave.register("tutorial").
   API: Tutorial.start(), stop(), skip(), state(), steps(), replay() */
(()=>{
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const KEY="gwanak-tut-v1";
const FORCE=/[?&]tut=1/.test(location.search);
const OFF=!!navigator.webdriver&&!FORCE;
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
let S={v:1,st:"idle",i:0,done:[],auto:[],skipped:[],role:null,eligible:false};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null;const phone=()=>matchMedia("(max-width:760px),(max-height:500px) and (pointer:coarse)").matches;const role=()=>T(()=>__rpg.role,null);
const cnt=k=>T(()=>CoreLoop.counters()[k],0)||0;
const intro=()=>T(()=>CoreLoop.S.intro,null);

/* ── 단계 ── 각 단계: id, t(제목), tip(데스크톱)/mtip(휴대폰), at(하이라이트 선택자), begin(), ok(ctx)→bool, pre()→"첫걸음에서 했어요" 이유 */
function hikeEntry(){const p=T(()=>G.poiBy(/^관악산입구 \/ 관악산역$/),null);return p?{x:p.c[0],z:p.c[1]}:{x:-328,z:-561};}
const BASE=[
 {id:"move",t:"직접 걸어 보기",tip:"W A S D(또는 방향키)로 15m 걸어 보세요.",mtip:"왼쪽 아래 조이스틱을 밀어 15m 걸어 보세요.",at:()=>phone()?"#joy":null,keys:["W","A","S","D"],
  begin:c=>{c.d=0;c.p=[G.P.x,G.P.z];},tick:c=>{const P=G.P,k=G.keys||{},j=G.joy||{};const d=Math.hypot(P.x-c.p[0],P.z-c.p[1]);c.p=[P.x,P.z];
    if(d<20&&(k.w||k.a||k.s||k.d||k.arrowup||k.arrowdown||k.arrowleft||k.arrowright||j.on))c.d+=d;c.prog=Math.min(1,c.d/15);return c.d>=15;}},
 {id:"run",t:"달리기",tip:"Shift를 누른 채 3초 달려 보세요. (CapsLock은 달리기 고정)",mtip:"오른쪽 아래 큰 🏃 버튼으로 달리기를 켜고 3초 움직여 보세요.",at:()=>phone()?"#hx-main":null,keys:["Shift"],
  begin:c=>{c.t=0;c.p=[G.P.x,G.P.z];},tick:(c,dt)=>{const P=G.P,k=G.keys||{};const d=Math.hypot(P.x-c.p[0],P.z-c.p[1]);c.p=[P.x,P.z];
    const run=k.shift||T(()=>$("runBtn").classList.contains("on"),false)||T(()=>Move.state().lock||Move.state().auto,false);if(run&&d>0.05&&d<20)c.t+=dt;c.prog=Math.min(1,c.t/3);return c.t>=3;}},
 {id:"talk",t:"E로 말 걸기",tip:"사람 가까이 가면 화면 아래에 'E 말 걸기'가 떠요. E를 눌러 보세요.",mtip:"사람 가까이 가면 큰 버튼이 'E 말 걸기'로 바뀌어요. 눌러 보세요.",at:()=>phone()?"#hx-main":"#hint",keys:["E"],
  pre:()=>{const I=intro();return I&&I.asked&&(I.step>=2||(I.done&&!I.skipped))?"첫걸음에서 했어요":null;},
  begin:c=>{c.b=cnt("talks")+cnt("met");},tick:c=>cnt("talks")+cnt("met")>c.b},
 {id:"map",t:"지도에 웨이포인트 찍기",tip:"M으로 지도를 열고 가고 싶은 곳을 눌러 📍를 찍어 보세요.",mtip:"아래 🗺️ 지도를 열고 가고 싶은 곳을 눌러 📍를 찍어 보세요.",at:()=>T(()=>__ui.mapOpen,false)?"#ui-mapc":"#hx-map",keys:["M"],
  begin:c=>{c.b=T(()=>QuestNav.waypoints().length,0);c.cur=T(()=>QuestNav.current().id,null);},
  tick:c=>{const n=T(()=>QuestNav.waypoints().length,0);const cur=T(()=>QuestNav.current().id,null);return n>c.b||(cur&&cur!==c.cur&&/^(pt:|wp)/.test(cur));}},
 {id:"auto",t:"G로 자동 이동",tip:"G(또는 오른쪽 아래 ▶)를 누르면 추적 중인 목표까지 알아서 가요. 움직이면 멈춰요.",mtip:"오른쪽 아래 ▶ 자동 이동을 눌러 보세요. 조이스틱을 움직이면 멈춰요.",at:()=>"#hx-auto",keys:["G"],
  tick:()=>!!($("qn-auto")&&!$("qn-auto").hidden)||T(()=>!!G.P.mt,false)&&T(()=>QuestNav.path().auto,false)},
 {id:"ride",t:"셔틀이나 택시 타기",tip:"노란 정류장에서 E로 셔틀을 타거나, X(🚕)로 택시를 불러 보세요. 멀리 갈 땐 G가 셔틀을 골라 주기도 해요.",mtip:"정류장에서 큰 버튼(E 셔틀 타기)을 누르거나 🚕로 택시를 불러 보세요.",at:()=>"#hx-taxi",keys:["E","X"],
  pre:()=>{const I=intro();return I&&I.asked&&I.style==="explore"&&I.step>=3&&!I.skipped?"첫걸음에서 셔틀을 탔어요":null;},
  begin:c=>{c.b=cnt("rides");},tick:c=>!!G.P.riding||T(()=>Taxi.riding()||Taxi.state().st!=="idle",false)||cnt("rides")>c.b},
 {id:"scoot",t:"B로 공유 킥보드",tip:"B를 누르면 공유 킥보드를 타요. 오르막도 빨라요. 다시 B로 내려요.",mtip:"오른쪽 아래 🛴를 눌러 공유 킥보드를 타 보세요.",at:()=>"#hx-scoot",keys:["B"],
  tick:()=>T(()=>!!Move.state().ride,false)},
 {id:"life",t:"수업 듣기 또는 학식 먹기",tip:"추적기의 수업 강의실에 들어가 수업을 듣거나, 학생회관 식당에서 밥을 먹어 보세요.",mtip:"추적기의 강의실에 들어가 수업을 듣거나 학생회관 식당에서 밥을 먹어 보세요.",at:()=>"#qn-tracker",
  pre:()=>{const I=intro();return I&&I.asked&&I.style==="achieve"&&I.step>=3&&!I.skipped?"첫걸음에서 학식을 먹었어요":null;},
  begin:c=>{c.b=cnt("meals")+cnt("attend")+cnt("study");},tick:c=>cnt("meals")+cnt("attend")+cnt("study")>c.b,
  nav:()=>{const P=G.P;const cl=(P.classes||[]).filter(c=>c.st==="todo"&&c.b).sort((a,b)=>a.h-b.h)[0];if(cl)return {x:cl.b.c[0],z:cl.b.c[1],title:"수업: "+cl.name,b:cl.b};const su=G.SU;return su&&su.c?{x:su.c[0],z:su.c[1],title:"학생회관 식당",b:su}:null;}},
 {id:"quest",t:"Q로 퀘스트 수첩 보기",tip:"Q(또는 아래 📜 퀘스트)로 받은 부탁과 이야기를 한눈에 봐요.",mtip:"아래 줄의 📜 퀘스트를 눌러 보세요.",at:()=>"#hx-quest",keys:["Q"],
  tick:()=>T(()=>GameMenu.isOpen&&GameMenu.tab==="quests",false)},
 {id:"today",t:"📅 오늘 카드",tip:"아래 📅 오늘: 출석, 오늘의 목표 3개, 럭키 장소가 매일 바뀌어요.",mtip:"아래 줄의 📅 오늘을 눌러 보세요.",at:()=>"#hx-today",
  pre:()=>{const I=intro();return I&&I.asked&&I.done&&!I.skipped?"첫걸음에서 열어 봤어요":null;},
  tick:()=>{const o=$("core-ov");return !!(o&&/^📅/.test(o.getAttribute("aria-label")||""));}}];
// 신분별로 바뀌는 단계
const ROLEV={
 hiker:{life:{id:"hike",t:"연주대 방향으로",tip:"등산객은 관악산 입구 안내판부터. 추적기에 올려 둔 곳으로 G 자동 이동해 보세요. 연주대(629m)는 그 능선 너머예요.",mtip:"관악산 입구 안내판까지 가 보세요. ▶ 자동 이동이 데려다줘요.",at:()=>"#hx-auto",
   begin:c=>{c.b=T(()=>__rpg.stamps.size,0);},tick:c=>{const p=hikeEntry();return T(()=>__rpg.stamps.size,0)>c.b||Math.hypot(G.P.x-p.x,G.P.z-p.z)<25;},nav:()=>{const p=hikeEntry();return {x:p.x,z:p.z,title:"관악산 입구 안내판 (연주대 방향)"};}}},
 driver:{ride:{id:"drive",t:"셔틀 운행 시작",tip:"정류장에서 E로 운전석에 앉으면 운행이 시작돼요. 정류장마다 잠깐 서요.",mtip:"정류장에서 큰 버튼(E)을 눌러 운전석에 앉아 운행을 시작하세요.",at:()=>phone()?"#hx-main":"#hint",keys:["E"],
   tick:()=>!!G.P.riding,nav:()=>{const s=T(()=>Shuttle.stops(),[]);let b=null,bd=1e9;for(const x of s){const d=Math.hypot(x.x-G.P.x,x.z-G.P.z);if(d<bd){bd=d;b=x;}}return b?{x:b.x,z:b.z,title:"가까운 정류장: "+b.name}:null;}}},
 prof:{life:{id:"lect",t:"강의하기 또는 학식",tip:"교수는 시간표의 강의실에 들어가 강의를 열어요. 시간이 멀면 학생회관 학식도 좋아요.",mtip:"추적기의 강의실에 들어가 강의하거나 학식을 먹어 보세요."}},
 cat:{ride:null,scoot:null},duck:{ride:null,scoot:null}};
function steps(){const v=ROLEV[role()]||{};const out=[];for(const s of BASE){const k=s.id;if(k in v){if(v[k]===null)continue;out.push(Object.assign({},s,v[k]));}else out.push(s);}return out;}

/* ── 진행 ── */
let cur=null,ctx={},stepT0=0,last=0;
function step(){return steps()[S.i]||null;}
function begin(){cur=step();ctx={};stepT0=performance.now();if(!cur){finish();return;}
  const why=cur.pre&&T(cur.pre,null);if(why){S.auto.push(cur.id);toastN("✔ "+cur.t+" — "+why,1);S.i++;save();return begin();}
  try{cur.begin&&cur.begin(ctx);}catch(e){console.warn("tut begin",e);}render();}
function complete(skipped){if(!cur)return;const id=cur.id;
  if(skipped)S.skipped.push(id);else{S.done.push(id);try{window.Balance?Balance.grant("quest","tut:"+id,{xp:8}):(window.__rpg&&(__rpg.xp+=8));}catch(_){}snd("good");toastN("🎓 "+cur.t+" 완료 +8 XP",1);}
  S.i++;save();begin();}
function finish(){S.st="done";save();document.body.classList.remove("tut-on");ring(null);try{if(window.Balance)Balance.grant("quest","tut:done",{xp:40,money:3000});}catch(_){}
  try{window.RPGX._story.giveTitle("관악 적응 완료");}catch(_){}
  try{window.Notify?Notify.push({type:"reward",priority:2,icon:"🎓",title:"관악 적응 완료!",text:"칭호 「관악 적응 완료」, 이제 📅 오늘 카드와 추적기를 따라가 보세요. 돈이 필요하면 학생회관 앞 💰 알바 게시판",action:"ach"}):G.toast("🎓 관악 적응 완료! 칭호 「관악 적응 완료」");}catch(_){}
  snd("fanfare");const p=$("tut-panel");if(p)p.remove();try{QuestNav.refresh();}catch(_){}}
function toastN(t,pr){try{window.Notify?Notify.push({type:"quest",title:t,priority:pr||1,icon:"🎓",key:"tut"}):G.toast(t);}catch(_){}}
function start(){if(!G)return false;S.st="on";S.i=0;S.done=[];S.auto=[];S.skipped=[];S.role=role();save();document.body.classList.add("tut-on");
  toastN("🎓 관악 적응 훈련을 시작해요 — 단계마다 1분이면 끝나요",2);begin();return true;}
function stop(){S.st="off";save();cur=null;document.body.classList.remove("tut-on");ring(null);const p=$("tut-panel");if(p)p.remove();
  toastN("튜토리얼을 껐어요. 게임 메뉴 › 여정에서 다시 볼 수 있어요",1);}

/* ── 화면: 안내 패널 + 하이라이트 고리 ── */
function css(){if($("tut-css"))return;const s=document.createElement("style");s.id="tut-css";s.textContent=`
#tut-panel{position:fixed;z-index:9;left:max(10px,env(safe-area-inset-left,0px));top:calc(var(--ui-hud-b,200px) + 8px);width:290px;padding:8px 10px 10px;font-size:13px;line-height:1.45;border:1px solid #f0b33a99;border-radius:14px;box-shadow:0 8px 26px #0008}
#tut-panel .pn-head .pn-t{font-size:14px}
#tut-panel h3{margin:4px 0 2px;font-family:var(--display);font-weight:400;font-size:19px;color:var(--ink)}
#tut-panel .tip{color:#ddd6c6}
#tut-panel .keys{display:flex;gap:4px;margin:6px 0 0}#tut-panel .keys kbd{min-width:28px;height:28px;display:inline-grid;place-items:center;font-size:13px;border:1px solid #ffffff3a;border-bottom-width:3px;border-radius:6px;background:#ffffff14}
#tut-panel .pg{height:6px;border-radius:4px;background:#ffffff1a;overflow:hidden;margin:7px 0 2px}#tut-panel .pg i{display:block;height:100%;background:var(--amber);transition:width .3s}
#tut-panel .dots{display:flex;gap:3px;margin-top:6px}#tut-panel .dots i{flex:1;height:4px;border-radius:2px;background:#ffffff22}#tut-panel .dots i.d{background:var(--teal)}#tut-panel .dots i.c{background:var(--amber)}
#tut-panel .acts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}#tut-panel .acts button{min-height:36px}
#tut-panel .acts .late{border-color:var(--amber);color:var(--amber)}
#tut-ring{position:fixed;z-index:44;pointer-events:none;border:3px solid #f0b33a;border-radius:14px;box-shadow:0 0 0 4px #f0b33a44,0 0 24px #f0b33a88}
#tut-ring::after{content:"▼";position:absolute;left:50%;top:-30px;transform:translateX(-50%);color:#f0b33a;font-size:22px;text-shadow:0 2px 6px #000}
#tut-ring.below::after{content:"▲";top:auto;bottom:-30px}
@media (prefers-reduced-motion:no-preference){#tut-ring{animation:tutP 1.2s ease-in-out infinite}}
body.ui-calm #tut-ring{animation:none}
@keyframes tutP{50%{box-shadow:0 0 0 9px #f0b33a22,0 0 30px #f0b33a}}
body.ui-clean #tut-panel,body.ui-clean #tut-ring{display:none!important}
@media (max-width:760px),(max-height:500px) and (pointer:coarse){
 #tut-panel{left:max(8px,env(safe-area-inset-left,0px));width:calc(100vw - var(--hud-right-w,122px) - 30px);font-size:12.5px;padding:6px 8px 8px}
 #tut-panel h3{font-size:17px}
 body.tut-on #qn-tracker:not(.pn-moved),body.tut-on #hx-now{display:none!important}
}`;document.head.appendChild(s);}
function panel(){let p=$("tut-panel");if(p)return p;css();p=document.createElement("div");p.id="tut-panel";p.className="panel";p.setAttribute("role","region");p.setAttribute("aria-label","튜토리얼");p.innerHTML=`<div class="tb" aria-live="polite"></div>`;document.body.appendChild(p);
  p.addEventListener("click",e=>{const a=e.target.closest("[data-a]");if(!a)return;if(a.dataset.a==="skip")complete(true);else if(a.dataset.a==="off")stop();else if(a.dataset.a==="go"){const n=cur&&cur.nav&&T(cur.nav,null);try{QuestNav.track("tut:step");QuestNav.autoTo("tut:step");}catch(_){}}});
  if(window.Panels)Panels.make(p,{id:"tutorial",title:"관악 적응",icon:"🎓",min:true,close:true,keepOnClose:true,onClose:()=>{stop();}});
  return p;}
let rKey="";
function render(){if(!cur||S.st!=="on")return;const p=panel();const L=steps();const k=cur.id+"|"+phone()+"|"+Math.round((ctx.prog||0)*20)+"|"+(performance.now()-stepT0>60000);if(k===rKey)return;rKey=k;
  const tip=phone()?(cur.mtip||cur.tip):cur.tip;const late=performance.now()-stepT0>60000;
  p.querySelector(".tb").innerHTML=`<div style="font-size:11.5px;color:var(--muted)">단계 ${S.i+1} / ${L.length}</div><h3>${E(cur.t)}</h3><div class="tip">${E(tip)}</div>
    ${!phone()&&cur.keys?`<div class="keys">${cur.keys.map(x=>`<kbd>${E(x)}</kbd>`).join("")}</div>`:""}
    ${ctx.prog!=null?`<div class="pg"><i style="width:${Math.round(ctx.prog*100)}%"></i></div>`:""}
    <div class="dots" aria-hidden="true">${L.map((s,i)=>`<i class="${i<S.i?"d":i===S.i?"c":""}"></i>`).join("")}</div>
    <div class="acts">${cur.nav?`<button type="button" class="pri" data-a="go">▶ 데려다주기</button>`:""}<button type="button" data-a="skip" class="${late?"late":""}">${late?"어렵다면 건너뛰기 ⏭":"건너뛰기"}</button><button type="button" data-a="off">튜토리얼 끄기</button></div>`;}
function ring(sel){let r=$("tut-ring");const el=sel&&document.querySelector(sel);let rc=null;if(el&&!el.hidden){rc=el.getBoundingClientRect();if(!rc.width||rc.bottom<0||rc.top>innerHeight)rc=null;}
  if(!rc){if(r)r.hidden=true;return;}if(!r){css();r=document.createElement("div");r.id="tut-ring";document.body.appendChild(r);}
  r.hidden=false;const pad=5;Object.assign(r.style,{left:(rc.left-pad)+"px",top:(rc.top-pad)+"px",width:(rc.width+pad*2)+"px",height:(rc.height+pad*2)+"px"});r.classList.toggle("below",rc.top<60);}

/* ── 길안내: 지금 단계에 장소가 있으면 추적기에 올린다 ── */
function navGoals(){if(S.st!=="on"||!cur||!cur.nav)return [];const n=T(cur.nav,null);if(!n)return [];return [{id:"tut:step",title:"🎓 "+cur.t,sub:n.title,kind:"main",x:n.x,z:n.z,b:n.b,priority:960,r:12}];}

/* ── 시작 조건 ── */
function eligible(){if(S.eligible)return true;const I=intro();if(I&&(I.asked||(I.done&&!I.skipped))){S.eligible=true;save();return true;}return false;}
function busy(){const c=$("card");if(c&&!c.hidden)return true;return !!($("core-ov")||$("gm-title")||document.querySelector("#gm-menu,.ui-ov:not([hidden]),#net-lobby:not([hidden])"));}
let tk=0,ringSel="";
function tick(){G=window.__g||G;if(!G||!G.P)return;tk++;const started=!!role();if(!started)return;
  if(S.st==="idle"){if(OFF)return;
    if(FORCE){if(!busy()||tk>12)start();return;}
    if(eligible()){const I=intro();if(I&&I.done&&!busy()&&tk>16)start();}return;}
  if(S.st!=="on"||!cur)return;document.body.classList.add("tut-on");
  const now=performance.now(),dt=Math.min(0.5,(now-(last||now))/1000);last=now;
  let ok=false;try{ok=cur.tick?!!cur.tick(ctx,dt):false;}catch(e){console.warn("tut tick",e);}
  if(ok){complete(false);return;}
  if(tk%2===0){render();const sel=T(()=>cur.at&&cur.at(),null);ringSel=sel;ring(sel);}}

function menuHook(){const GM=window.GameMenu;if(!GM||!GM.render||GM.render.__tut)return !!(GM&&GM.render&&GM.render.__tut);const orig=GM.render.journey;
  GM.render.journey=function(body){if(orig)orig.call(this,body);const b=document.createElement("div");b.className="gm-sec";b.style.marginTop="14px";
    b.innerHTML=`<h3>🎓 관악 적응 튜토리얼</h3><p class="note">${S.st==="done"?"다 마쳤어요. ":S.st==="on"?"진행 중이에요. ":""}이동, 달리기, 말 걸기, 지도, 자동 이동, 셔틀/택시, 킥보드, 수업/학식, 퀘스트, 오늘 카드를 1분씩 다시 연습해요.</p>`;
    const bt=document.createElement("button");bt.type="button";bt.textContent="🎓 튜토리얼 다시 보기";bt.onclick=()=>{try{GM.close();}catch(_){}replay();};b.appendChild(bt);body.appendChild(b);};
  GM.render.__tut=1;return true;}
function replay(){const p=$("tut-panel");if(p)p.remove();S.st="idle";save();return start();}

function boot(){if(!window.__g||!window.__g.P){setTimeout(boot,400);return;}G=window.__g;
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(navGoals,"튜토리얼");}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("tutorial",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S,o);if(S.st==="on")S.st="idle";save();}}});}catch(_){}
  // 다시 들어왔을 때 진행 중이던 튜토리얼은 그 단계부터
  if(S.st==="on"&&!OFF){document.body.classList.add("tut-on");setTimeout(begin,1500);}else if(S.st==="on"&&OFF){S.st="idle";}
  let n=0;const mh=()=>{if(!menuHook()&&n++<40)setTimeout(mh,500);};mh();
  setInterval(tick,250);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
window.Tutorial={start,stop,skip:()=>complete(true),replay,state:()=>({st:S.st,i:S.i,step:cur&&cur.id,done:S.done.slice(),auto:S.auto.slice(),skipped:S.skipped.slice(),total:steps().length}),steps:()=>steps().map(s=>s.id),get S(){return S;}};
})();
