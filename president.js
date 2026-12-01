/* 총장 (president.js) — 관악 RPG의 디버그 역할
   "총장"은 실존 인물이 아니라 게임 속 직함일 뿐이다. 권능은 모두 내 화면 안에서만 작동한다
   (서버에는 평소처럼 위치 좌표만 가고, 공동 보스 실제 피해는 net.js의 보통 상한 그대로).

   ── 고르는 법 ──
, 역할 고르기 카드에 '👑 총장 (디버그)'가 보이는 경우: 주소에 ?role=president 또는 ?debug=1, 또는 '이동' 설정의 디버그 모드.
, 고르면 비밀번호 창 → window.__net.presidentAuth(key) 가 ok일 때만 역할이 적용된다(멀티 접속 중이면 서버가 확인,
     혼자 하기면 config.js의 해시와 비교). 비밀번호는 어디에도 저장하지 않는다. ?role=president로 들어와도 비밀번호 창이 먼저.
, 역할은 로드 즉시 window.RPGRoles.register("president", def, hidden)로 등록(저장 불러오기용). def.start 고리가 인증을 확인해,
     확인 전이면 새내기로 되돌리고 비밀번호 창을 연다(?role=president, 역할 카드, 저장 불러오기 모두 같은 길).

   ── 총장 패널 (F10 또는 👑) ──
   이동: 장소 검색, 큰 지도에서 고르기, 명소/전설/주요 장소 목록으로 순간이동, 되돌리기(F9), 즐겨찾기 1~5(Alt+숫자 가기, Alt+Shift+숫자 저장),
         캠퍼스 순시(명소 자동 순회), 비행(F7, PageUp/PageDown 고도), 벽 통과(F6), 이동 배율 1~10×
   시간: 시각(앞으로만), 요일, 다음 날, 게임 속도, 날씨(맑음, 비, 폭우), 학기 행사, 계절
   시험: 공동 보스 미리보기(내 화면에만 소환, 때리기), 경험치, 돈, 아이템, 체력, 여행 수첩, 도시전설 열기
   사람: 가까운 NPC 정보, 소환, 찾아가기, 고양이 소환
   보기: 정보 오버레이(F8: FPS, 좌표, 해발, 건물), 스크린샷용 UI 숨기기(H로 복귀)
   덤: 👑 이름표와 총장 전용 칭호, NPC들이 총장을 알아본다.
   API window.President = {on, teleport(x,z,label) (총장일 때만), open(tab), close, tp(name|[x,z]), auth(), patrol(), search(q), S} */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pk=a=>a[Math.floor(Math.random()*a.length)];
const QS=location.search,qRole=(QS.match(/[?&]role=([a-z]+)/)||[])[1],DEBUGQ=/[?&]debug=1/.test(QS);
const SKEY="gwanak.president.v1";
let S={fav:[null,null,null,null,null],ov:false};try{Object.assign(S,JSON.parse(localStorage.getItem(SKEY)||"{}")||{});}catch(_){}
const saveS=()=>{try{localStorage.setItem(SKEY,JSON.stringify(S));}catch(_){}};
const debugOn=()=>{if(DEBUGQ||qRole==="president")return true;try{return !!(window.Move?Move.S.debug:JSON.parse(localStorage.getItem("gwanak.move.v1")||"{}").debug);}catch(_){return false;}};
let G=null,A=null;
const PS={on:false,authed:false,tab:"tp",cnt:{tp:0,patrol:0,greet:0,lm:0},greeted:new Set(),lmSeen:new Set(),patrol:null,fps:0,frames:0,fpsT:performance.now()};
const toast=t=>{try{G.toast(t);}catch(_){}};
const xp=(n,why)=>{try{A.xp(n,why);}catch(_){}};
const title=t=>{try{const st=window.RPGX&&RPGX._story;if(st&&st.giveTitle){if(!st.S.titles.includes(t))st.giveTitle(t);else{st.S.title=t;st.setTag();}}}catch(_){}};
const MV=()=>window.Move;

/* ───────── 역할 정의 (인증 뒤에만 등록) ───────── */
const DEF={name:"총장",icon:"👑",color:"#c9a227",tag:"👑 총장",hidden:true,look:"admin",sidLabel:"임명번호",
  pitch:"(디버그) 관악캠퍼스 총장으로 임명됐어요. 순간이동, 비행, 벽 통과, 시간과 날씨 바꾸기 등 권능이 많은 테스트용 역할이에요. 권능은 내 화면 안에서만 작동합니다.",
  ability:"총장 패널(F10, 👑): 순간이동, 비행, 벽 통과, 이동 배율, 시각, 날씨, 계절, 보스 미리보기, 보상 주기, NPC 소환, 정보 오버레이",
  goals:[["prTp","순간이동",10],["prPatrol","캠퍼스 순시 완주",1],["prGreet","총장을 알아본 사람",10],["prLm","순간이동으로 명소 들르기",8]],
  stats:{STA:6,INT:6,CHA:8,LUK:6},main:"CHA",ranks:["임명 첫해","순시 다니는","연임","명예","관악의 큰 어른"],
  sched:[{h:9,m:0,b:"행정관",what:"집무, 결재"},{h:12,m:0,b:"학생회관",what:"학식 점검"},{h:14,m:0,b:"",what:"캠퍼스 순시"},{h:17,m:0,b:"행정관",what:"회의"}],
  start(opt,g){G=g;if(!A)A=window.RPG&&window.RPG._;
    // 비밀번호 확인 전에는 총장이 될 수 없다: 학생으로 되돌리고 비밀번호 창
    if(!authedNow()){setTimeout(()=>{try{A.startRole("student");}catch(_){}auth(true);},0);return;}
    const P=g.P;P.tt=[];P.profOf=new Map();P.major=null;
    const b=g.ADMIN;if(b){const d=g.NODES[b.door]||[b.c[0],b.c[1]];const f=g.freeSpot(d[0],d[1],b.c[0],b.c[1]);P.x=f[0];P.z=f[1];}
    PS.on=true;setTimeout(()=>{title("관악의 총장");showCrown();toast("👑 총장 패널: F10 또는 👑 버튼");},200);},
  goalVal(k){return k==="prTp"?PS.cnt.tp:k==="prPatrol"?PS.cnt.patrol:k==="prGreet"?PS.cnt.greet:k==="prLm"?PS.cnt.lm:null;},
  tip(){return "F10 총장 패널, F9 되돌리기, F7 비행, F6 벽 통과, F8 정보, 큰 지도(M)에서 '순간이동'";},
  statRows(){return [["순간이동",PS.cnt.tp+"회"],["알아본 사람",PS.cnt.greet+"명"]];},
  intro(){return `<p>총장실은 행정관(60동)에 있어요. F10이나 👑 버튼으로 총장 패널을 열면 순간이동, 비행, 시간, 날씨를 마음대로 바꿀 수 있어요. 모든 권능은 내 화면 안에서만 작동하고, 다른 사람에게는 평소처럼 보여요.</p>`;},
  weekStory(){return `총장은 이번 주 ${PS.cnt.tp}번 순간이동하고 ${PS.cnt.greet}명에게 인사를 받았다. 캠퍼스는 오늘도 무사하다.`;}};
const authedNow=()=>{if(PS.authed)return true;try{return !!(window.__net&&__net.presidentOk&&__net.presidentOk());}catch(_){return false;}};
function register(){if(window.RPGRoles&&RPGRoles.get&&RPGRoles.get("president"))return;
  if(window.RPGRoles&&RPGRoles.register)RPGRoles.register("president",DEF);else if(A&&A.ROLES)A.ROLES.president=DEF;
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("president",{collect:()=>({cnt:PS.cnt,lm:[...PS.lmSeen],greeted:PS.greeted.size}),apply:o=>{if(o&&o.cnt)Object.assign(PS.cnt,o.cnt);if(o&&o.lm)PS.lmSeen=new Set(o.lm);}});}catch(_){}}

/* ───────── 비밀번호 확인 ───────── */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitNet(ms){const t0=Date.now();while(!(window.__net&&__net.presidentAuth)){if(Date.now()-t0>(ms||15000))return null;await sleep(200);}return window.__net;}
function become(){PS.authed=true;register();const R=A&&A.R;
  if(R&&R.role==="president"&&R.started&&PS.on){showCrown();G.closeCard();return;}
  try{G.closeCard();A.startRole("president");}catch(e){console.warn("president start",e);}
  try{G.closeCard();if(A.intro)A.intro();}catch(_){}
  G.post&&G.post("관악당봇","👑 총장님이 캠퍼스 순시를 시작하셨습니다");}
async function auth(fromGate){if(!G||!A){G=window.__g;A=window.RPG&&window.RPG._;if(!G||!A){toast("아직 불러오는 중이에요");return;}}
  if(authedNow()){become();return;}if($("pr-key"))return;
  G.cardOpen("👑 총장 임명","비밀번호 확인",`${fromGate?'<p class="note">비밀번호 확인 전이라 우선 새내기로 시작했어요. 확인되면 바로 총장으로 바뀝니다.</p>':""}<p>총장은 권능이 많은 디버그 역할이라 비밀번호가 있어야 해요. 멀티플레이에 접속해 있으면 서버가, 혼자 하기면 이 기기의 설정 해시로 확인합니다. 입력한 비밀번호는 저장하지 않아요.</p>
    <input type="password" id="pr-key" autocomplete="off" placeholder="총장 비밀번호" style="width:100%;box-sizing:border-box;padding:8px 10px;border-radius:9px;border:1px solid #ffffff40;background:#101921;color:#f3ecd9;font:inherit">
    <p class="note" id="pr-msg" role="status"></p>`);
  const inp=$("pr-key");const go=async()=>{const v=inp.value;if(!v){$("pr-msg").textContent="비밀번호를 넣어 주세요.";return;}$("pr-msg").textContent="확인 중…";
    const N=await waitNet();if(!N){$("pr-msg").textContent="인증 모듈(net.js)을 찾지 못했어요. 새로고침해 주세요.";return;}
    let r=null;try{r=await N.presidentAuth(v);}catch(e){r={ok:false,msg:"확인 중 오류가 났어요."};}inp.value="";
    if(r&&r.ok){toast(r.msg||"총장 권한이 확인됐어요");become();}else{$("pr-msg").textContent=(r&&r.msg)||"비밀번호가 맞지 않아요.";inp.focus();}};
  ["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,e=>{e.stopPropagation();if(t==="keydown"&&e.key==="Enter"){e.preventDefault();go();}if(t==="keydown"&&e.key==="Escape")G.closeCard();}));
  G.act("확인",go,true);G.act("역할 고르기로",()=>{try{A.rolePicker();}catch(_){G.closeCard();}});setTimeout(()=>inp.focus(),50);}
// 역할 고르기 카드에 총장 버튼 붙이기 (디버그일 때만)
function pickerWatch(){const cb=$("cbody");if(!cb)return;const fix=()=>{const grid=$("roleGrid");if(!grid)return;const ex=grid.querySelector('[data-role="president"]');
    if(ex){if(!ex.__pr){ex.__pr=1;ex.onclick=()=>auth();ex.innerHTML=`<b>👑 총장 (디버그)</b><br><small>순간이동, 비행, 시간과 날씨 바꾸기 등 테스트용 권능. 비밀번호가 필요해요.</small>`;}return;}
    if(!debugOn())return;
    const b=document.createElement("button");b.type="button";b.dataset.role="president";b.innerHTML=`<b>👑 총장 (디버그)</b><br><small>순간이동, 비행, 시간과 날씨 바꾸기 등 테스트용 권능. 비밀번호가 필요해요.</small>`;b.onclick=auth;grid.appendChild(b);};
  new MutationObserver(fix).observe(cb,{childList:true,subtree:true});fix();}

/* ───────── 장소 찾기, 순간이동 ───────── */
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const door=b=>{const n=b.door!=null&&G.NODES[b.door];return n?[n[0],n[1]]:[b.c[0],b.c[1]];};
function lmList(){const T=window.Tour;if(!T||!T.LM||!T.POS)return [];return T.LM.filter(l=>T.POS[l.id]).map(l=>({label:l.name,sub:"명소, "+(l.cat||""),x:T.POS[l.id].c[0],z:T.POS[l.id].c[1],id:l.id,done:!!(T.S&&T.S.stamps&&T.S.stamps[l.id])}));}
function legendList(){const Lg=window.Legends;if(!Lg||!Lg.L||!Lg.place)return [];const out=[];for(const l of Lg.L.legends||[]){const st=(l.steps||[])[0];if(!st||!st.at)continue;let p=null;try{p=Lg.place(st.at);}catch(_){}if(p&&p.c)out.push({label:(l.emoji||"👻")+" "+l.name,sub:"전설, "+(p.label||""),x:p.c[0],z:p.c[1]});}return out;}
function keyPlaces(){const out=[];const add=(label,c)=>{if(c)out.push({label,x:c[0],z:c[1]});};
  add("정문",G.GATE);if(G.LIB)add("중앙도서관",door(G.LIB));if(G.SU)add("학생회관",door(G.SU));if(G.ADMIN)add("행정관(총장실)",door(G.ADMIN));
  if(G.JAHA)add("자하연",cen(G.JAHA.p));if(G.BUDLE)add("버들골",cen(G.BUDLE.p));const m=G.poiBy&&G.poiBy(/^관악산$/);if(m)add("관악산",m.c);
  for(const s of G.STOPS||[])add("🚏 "+s.name,s.c);return out;}
function search(q){q=String(q||"").trim();if(!q)return [];const ql=q.toLowerCase(),out=[],seen=new Set();const push=o=>{const k=Math.round(o.x)+","+Math.round(o.z);if(seen.has(k))return;seen.add(k);out.push(o);};
  for(const b of G.B){if(!b.label)continue;if(b.dong===q||(b.al||[]).includes(q)||b.label.toLowerCase().includes(ql)||(b.en||"").toLowerCase().includes(ql)){const d=door(b);push({label:b.label,sub:"건물",x:d[0],z:d[1],b});}if(out.length>10)break;}
  for(const l of lmList())if(l.label.includes(q))push(l);
  for(const k of keyPlaces())if(k.label.includes(q))push(k);
  for(const a of G.D.a||[])if(a.n&&a.n.includes(q)){const c=cen(a.p);push({label:a.n,sub:"장소",x:c[0],z:c[1]});}
  for(const p of G.D.poi||[])if(p.n&&p.n.includes(q))push({label:p.n,sub:"지점",x:p.c[0],z:p.c[1]});
  if(!out.length&&window.__net&&__net.place){const r=__net.place(q);if(r)push({label:q,sub:"장소 이름",x:r[0],z:r[1]});}
  return out.slice(0,14);}
function tp(x,z,label,b){if(!MV())return false;if(Array.isArray(x)){label=z;[x,z]=x;}if(typeof x==="string"){const r=search(x)[0];if(!r){toast("장소를 못 찾았어요: "+x);return false;}return tp(r.x,r.z,r.label,r.b);}
  return MV().tp(x,z,{label,b});}
function onTp(x,z){if(!PS.on)return;PS.cnt.tp++;if(PS.cnt.tp===30)title("순간이동의 달인");
  for(const l of lmList())if(!PS.lmSeen.has(l.id)&&Math.hypot(l.x-x,l.z-z)<45){PS.lmSeen.add(l.id);PS.cnt.lm=PS.lmSeen.size;}
  if(PS.tab==="tp"&&isOpen())render();}
// 캠퍼스 순시: 명소를 차례로 순간이동
function patrol(){if(PS.patrol){clearInterval(PS.patrol.t);PS.patrol=null;toast("순시를 멈췄어요");render();return;}
  const L=lmList();const stops=L.length?L:keyPlaces();if(!stops.length)return;let i=0;
  const step=()=>{if(!PS.patrol)return;if(i>=stops.length){clearInterval(PS.patrol.t);PS.patrol=null;PS.cnt.patrol++;title("순시의 달인");xp(80,"캠퍼스 순시");toast("🧭 캠퍼스 순시 완료! 명소 "+stops.length+"곳");render();return;}
    const s=stops[i++];tp(s.x,s.z,`순시 ${i}/${stops.length}, ${s.label}`);PS.patrol.i=i;if(isOpen())render();};
  PS.patrol={t:setInterval(step,3500),i:0,n:stops.length};step();render();}

/* ───────── 시간, 날씨, 계절 ───────── */
let skipping=false;
async function skipTo(target){if(skipping)return;const m=target-G.t;if(m<=0.1){toast("시간은 앞으로만 갈 수 있어요");return;}skipping=true;toast("⏩ 시간을 넘기는 중… ("+Math.round(m)+"분)");
  try{while(G.t<target-0.01){G.skipMinutes(Math.min(240,target-G.t));await new Promise(r=>requestAnimationFrame(r));}}catch(e){console.warn(e);}skipping=false;G.markSide&&G.markSide();toast("🕰️ "+G.dateOf(G.dayIdx())+" "+fmt(G.t));render();}
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");};
function nextAt(h){const d=Math.floor(G.t/1440);let t=d*1440+h*60;if(t<=G.t+0.5)t+=1440;return t;}
function nextWday(w){const d=G.dayIdx();let k=(w-d%7+7)%7;if(k===0)k=7;return (d+k)*1440+9*60;}
function setWeather(kind){const M=window.Mind;const h=G.hourOf();
  if(M&&M.W){M.W.rain=kind==="clear"?null:{h0:Math.max(0,h-0.02),h1:23.99,heavy:kind==="heavy"};M.W.weather=kind==="clear"?"맑음":kind==="heavy"?"폭우":"비";}
  document.body.classList.toggle("mind-rain",kind!=="clear");
  dispatchEvent(new CustomEvent("gwanak:weather",{detail:{weather:kind==="clear"?"맑음":kind==="heavy"?"폭우":"비",rain:kind!=="clear",heavy:kind==="heavy",by:"president"}}));
  toast(kind==="clear"?"☀️ 맑게 갰어요":kind==="heavy"?"⛈️ 폭우":"🌧️ 비가 와요");}
function setSeason(s){try{if(window.Tour&&Tour.setSeason)Tour.setSeason(s);else document.body.dataset.season=s;}catch(e){console.warn(e);}
  try{const SE=window.ASSETS&&ASSETS.season;if(SE){if(SE.apply&&s!=="auto")SE.apply(s);else if(SE.check)SE.check();}}catch(_){}
  toast("계절: "+({auto:"자동",spring:"봄",summer:"여름",autumn:"가을",winter:"겨울"}[s]||s));}

/* ───────── 공동 보스 미리보기 (내 화면에만) ───────── */
const BP={g:null,hp:0,max:400,kind:null};
function bossSpawn(kind){const GB=window.GwanakBoss;if(!GB){toast("보스 모델(boss-fx.js)이 아직 없어요");return;}bossClear();const P=G.P;const [fx,fz]=(()=>{const v=new THREE.Vector3();G.camera.getWorldDirection(v);const L=Math.hypot(v.x,v.z)||1;return [v.x/L,v.z/L];})();
  const x=P.x+fx*16,z=P.z+fz*16;const g=GB.make(kind,GB.names&&GB.names[kind]);g.position.set(x,G.hAt(x,z),z);g.rotation.y=Math.atan2(P.x-x,P.z-z);
  const lab=G.makeLabel("👑 미리보기, "+((GB.names&&GB.names[kind])||kind),"내 화면에만, 패널에서 때리기");lab.position.y=(g.userData.labelY||9)+0.8;g.add(lab);G.scene.add(g);
  BP.g=g;BP.kind=kind;BP.hp=BP.max;render();}
function bossHit(d,crit){const GB=window.GwanakBoss;if(!BP.g||!GB||BP.hp<=0)return;BP.hp=Math.max(0,BP.hp-d);try{GB.hit(BP.g,d,{crit});}catch(_){}
  if(BP.hp<=0){const g=BP.g;toast("💥 미리보기 보스 격파");try{GB.down(g).then(()=>{try{GB.dispose(g);}catch(_){}if(BP.g===g)BP.g=null;render();});}catch(_){bossClear();}}render();}
function bossClear(){const GB=window.GwanakBoss;if(BP.g){try{GB?GB.dispose(BP.g):G.scene.remove(BP.g);}catch(_){G.scene.remove(BP.g);}BP.g=null;}}

/* ───────── 보상 ───────── */
function grant(o){try{if(window.RPGSave&&RPGSave.grant)return RPGSave.grant({...o,silent:true,note:"👑 총장 권능"});}catch(e){console.warn(e);}
  if(o.money)G.P.pay+=o.money;if(o.xp)xp(o.xp,"총장");G.markSide&&G.markSide();}
function items(){try{const I=RPGX._.ITEMS;return Object.keys(I).map(k=>[k,I[k].n||k]);}catch(_){return [];}}

/* ───────── NPC ───────── */
function nearNpcs(n){const P=G.P;return G.npcs.map(m=>({m,d:m.loc?(m.loc.c?Math.hypot(m.loc.c[0]-P.x,m.loc.c[1]-P.z):9e9):Math.hypot(m.x-P.x,m.z-P.z)})).sort((a,b)=>a.d-b.d).slice(0,n||8);}
function summon(n){const P=G.P;if(!n)return;if(n.loc){try{G.npcLeave(n);}catch(_){n.loc=null;n.vis=true;n.obj.visible=true;}}
  const a=Math.random()*6.28;const f=G.freeSpot(P.x+Math.cos(a)*3,P.z+Math.sin(a)*3,P.x,P.z);n.x=f[0];n.z=f[1];n.path=[[P.x+Math.cos(a)*2.4,P.z+Math.sin(a)*2.4]];n.dest=null;n.panic=10;n.vis=true;n.obj.visible=true;
  try{G.say(n,pk(["총장님, 부르셨어요?","네, 총장님!","제가 무슨 잘못을…?","순시 중이세요?"]));}catch(_){}}
function npcInfo(n){const AR=(G.ARCH&&G.ARCH[n.arch])||{};let mind=null;try{mind=window.Mind&&Mind.mindOf?Mind.mindOf(n):null;}catch(_){}
  const h=G.hourOf();const now=(n.sched||[]).filter(s=>h>=s.h0&&h<s.h1).map(s=>(s.b&&s.b.label)||s.b).filter(Boolean);
  const rows=[["역할",AR.label||n.arch],["지금",n.loc?(n.loc.label||"실내"):"밖, "+Math.round(Math.hypot(n.x-G.P.x,n.z-G.P.z))+"m"],["일정",now.join(", ")||"-"],["친밀도",n.rel||0],["소문",n.rum?n.rum.size:0]];
  if(mind)for(const k of ["mood","stress","style","talksToday"])if(mind[k]!=null)rows.push([{mood:"기분",stress:"스트레스",style:"말투",talksToday:"오늘 대화"}[k],typeof mind[k]==="number"?Math.round(mind[k]):mind[k]]);
  G.cardOpen("👑 인사 기록부",n.name,`<dl class="bfacts">${rows.map(([a,b])=>`<dt>${E(a)}</dt><dd>${E(b)}</dd>`).join("")}</dl>`);
  G.act("내 앞으로 부르기",()=>{summon(n);G.closeCard();},true);G.act("찾아가기",()=>{const c=n.loc&&n.loc.c?door(n.loc):[n.x,n.z];tp(c[0],c[1],n.name);G.closeCard();});G.act("닫기",G.closeCard);}

/* ───────── 화면 ───────── */
function css(){if($("pr-css"))return;const s=document.createElement("style");s.id="pr-css";s.textContent=`
#pr-panel{position:fixed;left:max(10px,env(safe-area-inset-left,0px));top:calc(var(--ui-hud-b,190px) + 8px);width:340px;max-height:calc(100% - var(--ui-hud-b,190px) - 22px);min-height:220px;overflow:auto;z-index:6;padding:8px 10px 10px;font-size:12.5px;box-shadow:0 8px 26px #0008;border:1px solid #c9a22780}
#pr-panel h3{margin:8px 0 4px;font-size:13px;color:#f0d27a}#pr-panel .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#pr-panel .tabs{display:flex;gap:3px;flex-wrap:wrap;position:sticky;top:-8px;background:inherit;padding:2px 0 6px;z-index:1}#pr-panel .tabs button.on,#pr-panel button.on{background:#c9a227;color:#1b2733}
#pr-panel .chips{display:flex;flex-wrap:wrap;gap:4px}#pr-panel .chips button{font-size:11.5px;padding:3px 7px}#pr-panel .done{opacity:.6}
#pr-panel input[type=search],#pr-panel select{width:100%;box-sizing:border-box;padding:6px 8px;border-radius:8px;border:1px solid #ffffff40;background:#101921;color:#f3ecd9;font:inherit}
#pr-panel .res button{display:block;width:100%;text-align:left;margin:2px 0;font-size:12px}#pr-panel .res small{opacity:.7}
#pr-panel .fav{display:grid;grid-template-columns:18px 1fr auto auto;gap:4px;align-items:center;margin:2px 0}
#pr-panel .hd{display:flex;align-items:center;gap:6px}#pr-panel .hd b{flex:1;color:#f0d27a}
#pr-panel .npc{display:grid;grid-template-columns:1fr auto auto auto;gap:4px;align-items:center;margin:2px 0}
#pr-crown{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(212px + env(safe-area-inset-bottom,0px));z-index:4;width:42px;height:42px;border-radius:50%;font-size:20px;padding:0;background:#1b2733cc;border:1px solid #c9a227;box-shadow:0 4px 12px #0006}
#pr-ov{position:fixed;left:50%;transform:translateX(-50%);top:calc(6px + env(safe-area-inset-top,0px));z-index:7;background:#0b1118d9;color:#bfe8c8;font:11.5px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:4px 10px;border-radius:8px;border:1px solid #c9a22766;pointer-events:none;white-space:pre}
body.pr-open #mini,body.pr-open #ui-minicap,body.pr-open #ui-miniov,body.pr-open #qn-miniov,body.pr-open #pr-crown,body.pr-open #mv-chip{visibility:hidden}
body.ui-clean #pr-panel,body.ui-clean #pr-crown,body.ui-clean #pr-ov,body.smash #pr-crown{display:none!important}
@media (max-width:760px){#pr-panel{left:6px;right:6px;width:auto;top:auto;bottom:calc(8px + env(safe-area-inset-bottom,0px));max-height:56vh}#pr-crown{bottom:calc(160px + env(safe-area-inset-bottom,0px));left:18px}}`;document.head.appendChild(s);}
function showCrown(){css();if(!$("pr-crown")){const b=document.createElement("button");b.type="button";b.id="pr-crown";b.className="panel";b.textContent="👑";b.title="총장 패널 (F10)";b.setAttribute("aria-label","총장 패널 열기");b.onclick=()=>isOpen()?close():open();document.body.appendChild(b);}
  const btns=document.querySelector("#hud .btns");if(btns&&!$("prHudBtn")){const b=document.createElement("button");b.type="button";b.id="prHudBtn";b.textContent="👑";b.title="총장 패널 (F10)";b.onclick=()=>isOpen()?close():open();btns.appendChild(b);}
  if(S.ov)overlay(true);}
const isOpen=()=>!!($("pr-panel")&&!$("pr-panel").hidden);
function open(tab){if(!PS.on){if(debugOn())auth();else toast("총장만 쓸 수 있어요");return;}css();if(tab)PS.tab=tab;let el=$("pr-panel");
  if(!el){el=document.createElement("div");el.id="pr-panel";el.className="panel";el.setAttribute("role","dialog");el.setAttribute("aria-label","총장 패널");document.body.appendChild(el);
    ["keydown","keyup","keypress"].forEach(t=>el.addEventListener(t,e=>{if(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"){if(e.key==="Escape"&&t==="keydown"){e.target.blur();}e.stopPropagation();}}));}
  el.hidden=false;document.body.classList.add("pr-open");render();try{window.__audio&&__audio.play("open");}catch(_){}}
function close(){const el=$("pr-panel");if(el)el.hidden=true;document.body.classList.remove("pr-open");}
const TABS=[["tp","이동"],["time","시간, 날씨"],["test","시험"],["npc","사람"],["view","보기"]];
const btn=(id,label,cls)=>`<button type="button" data-a="${id}" class="${cls||""}">${label}</button>`;
let lastQ="";
function render(){const el=$("pr-panel");if(!el||el.hidden)return;const M=MV(),F=M?M.free:{},P=G.P;let h=`<div class="tabs">${TABS.map(([k,l])=>`<button type="button" data-tab="${k}" class="${PS.tab===k?"on":""}">${l}</button>`).join("")}<span style="flex:1"></span><button type="button" data-a="close" aria-label="닫기">✕</button></div>`;
  if(PS.tab==="tp"){h+=`<div class="hd"><b>👑 순간이동</b>${btn("map","🗺️ 지도에서")}${btn("back","↩ 되돌리기")}</div>
    <input type="search" id="pr-q" placeholder="장소 검색 (동 번호, 건물, 명소, 장소 이름)" value="${E(lastQ)}" autocomplete="off"><div class="res" id="pr-res"></div>
    <div class="row" style="margin-top:6px">${btn("patrol",PS.patrol?`⏹ 순시 멈추기 (${PS.patrol.i}/${PS.patrol.n})`:"🧭 캠퍼스 순시 (명소 자동 순회)",PS.patrol?"on":"")}</div>
    <h3>즐겨찾기</h3>${S.fav.map((f,i)=>`<div class="fav"><b>${i+1}</b><span>${f?E(f.label):'<span class="note">비어 있음</span>'}</span>${f?btn("favgo:"+i,"가기"):""}${btn("favset:"+i,"여기 저장")}</div>`).join("")}<p class="note">Alt+숫자 가기, Alt+Shift+숫자 저장</p>
    <h3>주요 장소</h3><div class="chips">${keyPlaces().map((k,i)=>btn("kp:"+i,E(k.label))).join("")}</div>
    <h3>명소 (여행 수첩)</h3><div class="chips">${lmList().map((k,i)=>btn("lm:"+i,(k.done?"✓ ":"")+E(k.label),k.done?"done":"")).join("")||'<span class="note">여행 모듈이 없어요</span>'}</div>
    <h3>전설의 장소</h3><div class="chips">${legendList().slice(0,40).map((k,i)=>btn("lg:"+i,E(k.label))).join("")||'<span class="note">전설 팩을 불러오는 중이거나 없어요</span>'}</div>
    <h3>권능 이동</h3><div class="row">${btn("fly",(F.fly?"🕊️ 비행 켬":"🕊️ 비행")+" F7",F.fly?"on":"")}${btn("noclip",(F.noclip?"👻 벽 통과 켬":"👻 벽 통과")+" F6",F.noclip?"on":"")}${btn("ride","🛴 탈것 B")}${btn("auto","⇡ 자동 달리기 R")}</div>
    <label class="row" style="margin-top:4px">고도 <input type="range" id="pr-alt" min="2" max="200" value="${Math.round(F.alt||25)}" style="flex:1"><output>${Math.round(F.alt||25)}m</output></label>
    <label class="row">속도 <input type="range" id="pr-mult" min="1" max="10" value="${(M&&(F.on?F.mult:M.mult))||1}" style="flex:1"><output>×${(M&&(F.on?F.mult:M.mult))||1}</output></label>`;}
  else if(PS.tab==="time"){const w=["월","화","수","목","금","토","일"];
    h+=`<div class="hd"><b>🕰️ ${E(G.dateOf(G.dayIdx()))} ${fmt(G.t)}</b></div>
    <h3>시각으로 (앞으로만)</h3><div class="chips">${[7,9,12,15,18,21,0].map(x=>btn("at:"+x,String(x).padStart(2,"0")+":00")).join("")}${btn("plus:10","+10분")}${btn("plus:60","+1시간")}${btn("plus:360","+6시간")}</div>
    <h3>요일로 (다음 그 요일 09:00)</h3><div class="chips">${w.map((x,i)=>btn("wd:"+i,x)).join("")}${btn("tomorrow","다음 날 08:00")}</div>
    <h3>게임 속도</h3><div class="chips">${[0.25,1,4,16,60].map(x=>btn("spd:"+x,"×"+(x===0.25?"¼":x),G.speed===x?"on":"")).join("")}${btn("spd:0","정지",G.speed===0?"on":"")}</div>
    <h3>날씨</h3><div class="chips">${btn("wx:clear","☀️ 맑음")}${btn("wx:rain","🌧️ 비")}${btn("wx:heavy","⛈️ 폭우")}</div>
    <h3>학기 행사</h3><div class="chips">${window.Mind&&Mind.trigger?[["fest","🎉 축제"],["exam","📚 시험 기간"],["fair","🎪 동아리 박람회"],["none","평범한 날"]].map(([k,l])=>btn("ev:"+k,l)).join(""):'<span class="note">NPC 모듈이 없어요</span>'}</div>
    <h3>계절</h3><div class="chips">${[["auto","자동"],["spring","🌸 봄"],["summer","🌿 여름"],["autumn","🍁 가을"],["winter","❄️ 겨울"]].map(([k,l])=>btn("sea:"+k,l,document.body.dataset.season===k?"on":"")).join("")}</div>`;}
  else if(PS.tab==="test"){const GB=window.GwanakBoss;
    h+=`<h3>⚔️ 공동 보스 미리보기 <span class="note">(내 화면에만)</span></h3>${GB?`<div class="chips">${GB.kinds.map(k=>btn("boss:"+k,E((GB.names&&GB.names[k])||k),BP.kind===k&&BP.g?"on":"")).join("")}</div>
      ${BP.g?`<div class="row" style="margin-top:4px"><span>체력 ${BP.hp}/${BP.max}</span>${btn("bhit","👊 때리기 F")}${btn("bcrit","💥 치명타")}${btn("bkill","☠️ 쓰러뜨리기")}${btn("bclear","치우기")}</div>`:""}`:'<p class="note">boss-fx.js가 아직 없어요</p>'}
    <h3>🎁 주기</h3><div class="chips">${btn("g:xp100","경험치 +100")}${btn("g:xp1000","경험치 +1000")}${btn("g:m1","관악페이 +1만")}${btn("g:m10","+10만")}${btn("g:st","체력 가득")}</div>
    ${items().length?`<div class="row" style="margin-top:4px"><select id="pr-item">${items().map(([k,n])=>`<option value="${E(k)}">${E(n)}</option>`).join("")}</select>${btn("g:item","아이템 주기")}</div>`:""}
    <h3>📚 보기</h3><div class="chips">${window.Tour?btn("tour","🧭 여행 수첩, 모든 명소"):""}${window.Legends?btn("legends","👻 도시전설 전체"):""}${window.GameMenu?btn("menu","📋 게임 메뉴"):""}</div>`;}
  else if(PS.tab==="npc"){h+=`<h3>👥 가까운 사람</h3>${nearNpcs(10).map(({m,d},i)=>`<div class="npc"><span>${E(m.name)} <small class="note">${E(((G.ARCH&&G.ARCH[m.arch])||{}).label||m.arch)}, ${d>8e9?"?":Math.round(d)+"m"}${m.loc?", 실내":""}</small></span>${btn("ni:"+i,"정보")}${btn("ns:"+i,"부르기")}${btn("ng:"+i,"가기")}</div>`).join("")}
    <div class="chips" style="margin-top:6px">${btn("nrand","🎲 아무나 부르기")}${btn("ncat","🐈 고양이 부르기")}${btn("nrefresh","새로 고침")}</div>`;}
  else if(PS.tab==="view"){const N=window.__net;
    h+=`<h3>🔎 보기</h3><div class="chips">${btn("ov",S.ov?"📊 정보 오버레이 켬 (F8)":"📊 정보 오버레이 (F8)",S.ov?"on":"")}${btn("clean","📸 스크린샷 모드 (UI 숨김, H로 복귀)")}</div>
    <h3>🛡️ 권한</h3><p class="note">서버 총장 권한: ${N&&N.presidentOk&&N.presidentOk()?"확인됨 ✅":"이 화면에서만"}, 권능은 내 화면 안에서만 작동해요. 공동 보스 피해는 보통 사람과 같아요.</p>
    <h3>⌨️ 단축키</h3><p class="note">F10 패널, F9 되돌리기, F8 정보, F7 비행, F6 벽 통과, PageUp/PageDown 고도, Alt+1~5 즐겨찾기, B 탈것, R 자동 달리기, CapsLock 달리기 고정</p>
    <h3>📈 이번 주</h3><p class="note">순간이동 ${PS.cnt.tp}회, 순시 ${PS.cnt.patrol}회, 알아본 사람 ${PS.cnt.greet}명, 들른 명소 ${PS.cnt.lm}곳</p>`;}
  el.innerHTML=h;
  el.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{PS.tab=b.dataset.tab;render();});
  el.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>act(b.dataset.a));
  const q=$("pr-q");if(q){const show=()=>{lastQ=q.value;const R=search(q.value);$("pr-res").innerHTML=R.map((r,i)=>`<button type="button" data-r="${i}">${E(r.label)} <small>${E(r.sub||"")}</small></button>`).join("")||(q.value.trim()?'<span class="note">찾는 장소가 없어요</span>':"");
      $("pr-res").querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{const r=R[+b.dataset.r];tp(r.x,r.z,r.label,r.b);});};
    q.oninput=show;q.onkeydown=e=>{if(e.key==="Enter"){const f=$("pr-res").querySelector("button");f&&f.click();}};if(lastQ)show();}
  const al=$("pr-alt");if(al)al.oninput=()=>{MV().setFree({alt:+al.value});al.nextElementSibling.textContent=al.value+"m";};
  const mu=$("pr-mult");if(mu)mu.oninput=()=>{const v=+mu.value;MV().mult=v;MV().setFree({mult:v});mu.nextElementSibling.textContent="×"+v;};}
function act(a){const M=MV(),P=G.P;const [k,v]=a.split(":");
  switch(k){case "close":close();break;case "map":try{__ui.openMap();toast("지도에서 건물이나 빈 곳을 누르고 '✨ 순간이동'");}catch(_){}break;case "back":M&&M.back();break;case "patrol":patrol();break;
    case "favgo":{const f=S.fav[+v];if(f)tp(f.x,f.z,f.label);break;}case "favset":favSet(+v);break;
    case "kp":{const p=keyPlaces()[+v];if(p)tp(p.x,p.z,p.label);break;}case "lm":{const p=lmList()[+v];if(p)tp(p.x,p.z,p.label);break;}case "lg":{const p=legendList()[+v];if(p)tp(p.x,p.z,p.label);break;}
    case "fly":M.setFree({fly:!M.free.fly});toast(M.free.fly?"🕊️ 비행 (PageUp/PageDown 고도, F7 끄기)":"착지");render();break;
    case "noclip":M.setFree({noclip:!M.free.noclip});toast(M.free.noclip?"👻 벽 통과":"벽 통과 끔");render();break;
    case "ride":M.ride();break;case "auto":M.autorun();break;
    case "at":skipTo(nextAt(+v));break;case "plus":skipTo(G.t+(+v));break;case "wd":skipTo(nextWday(+v));break;case "tomorrow":skipTo((G.dayIdx()+1)*1440+8*60);break;
    case "spd":G.setSpeed(+v);render();break;case "wx":setWeather(v);break;case "ev":try{Mind.trigger(v);}catch(_){}break;case "sea":setSeason(v);setTimeout(render,50);break;
    case "boss":bossSpawn(v);break;case "bhit":bossHit(15+Math.round(Math.random()*15),false);break;case "bcrit":bossHit(60,true);break;case "bkill":bossHit(BP.hp,true);break;case "bclear":bossClear();render();break;
    case "g":{if(v==="xp100")grant({xp:100});else if(v==="xp1000")grant({xp:1000});else if(v==="m1")grant({money:10000});else if(v==="m10")grant({money:100000});else if(v==="st"){P.st=(window.Vitals?Vitals.stMax:100);toast("체력 가득");}else if(v==="item"){const s=$("pr-item");if(s)grant({items:[s.value]});}break;}
    case "tour":try{Tour.open();}catch(_){}break;case "legends":try{Legends.open();}catch(_){}break;case "menu":try{GameMenu.open("char");}catch(_){}break;
    case "ni":{const n=nearNpcs(10)[+v];if(n)npcInfo(n.m);break;}case "ns":{const n=nearNpcs(10)[+v];if(n){summon(n.m);render();}break;}case "ng":{const n=nearNpcs(10)[+v];if(n){const c=n.m.loc&&n.m.loc.c?door(n.m.loc):[n.m.x,n.m.z];tp(c[0],c[1],n.m.name);}break;}
    case "nrand":summon(pk(G.npcs));render();break;case "ncat":{const c=pk(G.CATS||[]);if(c){c.x=P.x+2;c.z=P.z+2;c.tx=c.x;c.tz=c.z;c.nap=5;toast("🐈 "+c.name+" 왔다냥");}break;}case "nrefresh":render();break;
    case "ov":overlay(!S.ov);render();break;
    case "clean":close();try{__uiLayout.setClean(true);}catch(_){document.body.classList.add("ui-clean");}toast("H를 누르면 UI가 돌아와요");break;}}
function favSet(i){const P=G.P;let nb=null,nd=80;for(const b of G.NAMED||[]){const d=Math.hypot(b.c[0]-P.x,b.c[1]-P.z);if(d<nd){nd=d;nb=b;}}S.fav[i]={x:+P.x.toFixed(1),z:+P.z.toFixed(1),label:(nb?nb.label+" 근처":"지점 "+Math.round(P.x)+","+Math.round(P.z))};saveS();toast(`⭐ 즐겨찾기 ${i+1} 저장`);render();}

/* 정보 오버레이 */
let ovT=null;
function overlay(on){S.ov=!!on;saveS();let el=$("pr-ov");if(!on){if(el)el.remove();clearInterval(ovT);ovT=null;return;}css();
  if(!el){el=document.createElement("div");el.id="pr-ov";el.setAttribute("aria-hidden","true");document.body.appendChild(el);}
  clearInterval(ovT);ovT=setInterval(()=>{const P=G.P,b=P.inside||G.buildingAt(P.x,P.z)||G.facing,M=MV(),st=M?M.state():{};
    el.textContent=`FPS ${PS.fps}  x ${P.x.toFixed(1)}  z ${P.z.toFixed(1)}  해발 ${Math.round(G.hAt(P.x,P.z)+G.BASE)}m${st.alt>0.5?` (+${Math.round(st.alt)}m)`:""}\n`+
      `건물 ${b?(b.dong?b.dong+"동 ":"")+(b.label||"이름 없음")+(P.inside?" (안)":""):"-"}  ${G.dateOf(G.dayIdx())} ${fmt(G.t)} ×${G.speed}${st.ride?"  🛴":""}${st.free&&st.free.fly?"  🕊️":""}${st.free&&st.free.noclip?"  👻":""}${st.steps?"  계단":""}`;},250);}

/* ───────── 입력 ───────── */
addEventListener("keydown",e=>{if(!G||!PS.on)return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;const M=MV();
  if(e.key==="F10"){e.preventDefault();isOpen()?close():open();}
  else if(e.key==="F9"){e.preventDefault();M&&M.back();}
  else if(e.key==="F8"){e.preventDefault();overlay(!S.ov);}
  else if(e.key==="F7"&&M){e.preventDefault();act("fly");}
  else if(e.key==="F6"&&M){e.preventDefault();act("noclip");}
  else if(e.altKey&&/^Digit[1-5]$/.test(e.code)){e.preventDefault();const i=+e.code.slice(5)-1;if(e.shiftKey)favSet(i);else act("favgo:"+i);}
  else if((e.key==="f"||e.key==="F")&&BP.g&&!e.repeat){const p=BP.g.position;if(Math.hypot(p.x-G.P.x,p.z-G.P.z)<40){e.preventDefault();bossHit(15+Math.round(Math.random()*15),Math.random()<0.15);}}});

/* 큰 지도: 건물, 빈 곳, 이벤트 고른 패널에 '✨ 순간이동' 붙이기 ('여기로 걷기' 버튼을 가로채서 그 자리로) */
function mapWatch(){const add=()=>{const pk2=$("ui-pick");if(!pk2||!PS.on)return;const go=pk2.querySelector("#ui-go");const acts=go&&go.parentNode;if(!acts||acts.querySelector("#pr-tp"))return;
    const b=document.createElement("button");b.type="button";b.id="pr-tp";b.textContent="✨ 순간이동";b.style.cssText="border-color:#c9a227";
    b.onclick=()=>{const M=MV();if(!M)return;M.interceptNextWalk((x,z,bb)=>{tp(x,z,bb&&bb.label||"지도에서 고른 곳",bb||null);});go.click();try{__ui.closeMap();}catch(_){}};acts.insertBefore(b,go);};
  const watch=()=>{const pk2=$("ui-pick");if(!pk2){setTimeout(watch,800);return;}new MutationObserver(add).observe(pk2,{childList:true,subtree:true});add();};watch();}

/* ───────── 훅: 프레임, NPC가 총장을 알아봄 ───────── */
const GREET=["어… 총장님 아니세요?","총장님, 안녕하세요!","헉 총장님이다","총장님 학식 드시러 오셨어요?","총장님, 셔틀 좀 늘려 주세요!","총장님 오늘 순시 중이세요?","사진 한 장만 같이 찍어도 될까요?"];
let chatT=0;
const MINE={
  frame(rdt){if(!G)return;PS.frames++;const now=performance.now();if(now-PS.fpsT>1000){PS.fps=Math.round(PS.frames*1000/(now-PS.fpsT));PS.frames=0;PS.fpsT=now;}
    if(BP.g&&window.GwanakBoss){try{GwanakBoss.update(BP.g,rdt,BP.hp/BP.max);}catch(_){}}
    if(!PS.on||G.P.inside)return;chatT-=rdt;if(chatT<=0){chatT=6+Math.random()*6;const P=G.P;const near=G.npcs.filter(n=>n.vis&&Math.hypot(n.x-P.x,n.z-P.z)<22);
      if(near.length){const n=pk(near);try{G.say(n,pk(GREET));}catch(_){}if(!PS.greeted.has(n.id!=null?n.id:n.name)){PS.greeted.add(n.id!=null?n.id:n.name);PS.cnt.greet++;}}}},
  talk(t){if(!PS.on||!t||t.isCat)return;const cb=$("cbody");if(!cb)return;const p=document.createElement("p");p.className="note";p.textContent="👑 "+pk(["(자세를 고쳐 앉으며) 총장님, 무슨 일로 여기까지…","총장님이 직접 말을 거시다니!","(주변을 둘러보며) 다들 총장님 오신 거 알아?","총장님, 건의 사항이 하나 있는데요…"]);cb.insertBefore(p,cb.firstChild);
    const id=t.id!=null?t.id:t.name;if(!PS.greeted.has(id)){PS.greeted.add(id);PS.cnt.greet++;}}};
const prevD=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prevD&&prevD.get?prevD.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}let r2;try{r2=mine(...a);}catch(e){console.warn("President "+k,e);}return r!==undefined?r:r2;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prevD&&prevD.set)prevD.set(v);else baseVal=v||{};}});}catch(e){window.RPG=px;}

function init(){G=window.__g;A=window.RPG&&window.RPG._;pickerWatch();mapWatch();
  const hookTp=()=>{if(window.Move){Move.on("tp",onTp);}else setTimeout(hookTp,300);};hookTp();
  if(qRole==="president")setTimeout(()=>{if(!PS.on&&!$("pr-key"))auth(true);},2500);}
const wait=setInterval(()=>{const g=window.__g,a=window.RPG&&window.RPG._;if(g&&g.P&&g.camera&&a&&a.R&&(a.R.started||a.R.pendingRole||$("roleGrid")||a.R.bootT!=null)){clearInterval(wait);init();}},250);

// 저장 불러오기(validate)가 역할 표를 보므로 로드 즉시 등록한다(hidden). 실제 적용은 start 고리의 비밀번호 확인을 거친다
(function reg(){if(window.RPGRoles&&RPGRoles.register){try{register();}catch(e){console.warn("president register",e);}}else if(!window.__g)setTimeout(reg,50);else{A=window.RPG&&window.RPG._;if(A)register();}})();
window.President={get on(){return PS.on;},teleport:(x,z,label)=>PS.on?tp(+x,+z,label||"지정한 곳"):false,open,close,tp,auth,patrol,search,S,PS,skipTo,setWeather,setSeason,bossSpawn,bossHit,summon};
})();
