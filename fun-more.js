/* 재미 더하기 2 (fun-more.js) — window.FunMore
   project/memory/balance-audit.md '재미 아이디어 10' 가운데 혼자서도 도는 것들. 벌주는 장치, 놓치면 사라지는 보상, 결제 없음.
   1) 지금 하면 좋은 것: Balance.today()에서 오늘 보상이 가장 많이 남은 종류를 골라 화면에 한 줄(가까운 장소까지 거리). 누르면 길 안내, ✕로 접기(게임 하루 동안).
   2) 새 놀이가 열리는 순간: 정한 레벨(3, 5, 8, 12, 15, 20, 28, 30, 35, 50, 75, 100)에 이미 있는 콘텐츠 문턱과 짝지은 짧은 연출 카드. 캐릭터마다 한 번.
   3) 오늘의 변주: 실제 날짜마다 활동 종류 하나에 경험치 +30%(연속 조건 없음, 놓쳐도 손해 없음).
   7) 수집 마무리 도우미: 빛알, 골프공, 관악 몬스터 도감이 90%를 넘으면 남은 것 가운데 가까운 것부터 힌트(근처 건물, 시간대)를 보여 준다.
   8) 중간 목표 상점 '생활 장비'(학생회관 카드, 놀거리): 10~50만 원짜리 실제 효과가 있는 물건(기어 자전거, 노이즈캔슬링 이어폰, 스마트워치, 킥보드 정기권, 1인용 밥솥).
   9) 깜짝 상자: 한 번 접속하는 동안 서로 다른 활동 5가지를 하면 작은 상자(재료나 꾸미기 조각, 약간의 돈). 실제 하루 3번까지.
   보너스는 Balance.log(판정 기록)를 1초마다 보고 그 종류로 '받은' 경험치에 비율만큼 더한다(Balance.pass로 상한을 다시 거치지 않음, fun-boost.js와 같은 방식).
   다른 모듈이 보너스를 더하려면 FunMore.addBonus(kind => 비율), 활동을 듣으려면 FunMore.onKind((kind, xp) => ...).
   총장, 치트 판, 자동 테스트(navigator.webdriver, ?fm=1이면 켬)에서는 알림과 보너스를 쉰다.
   저장: RPGSave.register("funmore") {v, ul:{lv:1}, gear:{id:1}, kick:만료 게임일, rice:마지막 게임일}, 기기 localStorage "gwanak.funmore.v1" {hide, box:{d,n}, var}
   API: window.FunMore = {S, varKind(date?), pick(), hint(), unlockAt(lv), UNLOCKS, GEAR, buyGear(id), openGear(), openHints(), hints(), box(), addBonus, onKind, _kind(kind,xp), _sess} */
(function(){
"use strict";
if(window.FunMore)return;
const L=(k,e,...a)=>{let s=window.I18N&&I18N.L?I18N.L(k,e):k;if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>a[i]==null?"":String(a[i++]));}return s;};
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver&&!/[?&]fm=1/.test(location.search);
const LS="gwanak.funmore.v1";
let S={v:1,ul:{},gear:{},kick:-1,rice:-1};
let D={hide:"",box:{d:"",n:0},var:""};try{Object.assign(D,JSON.parse(localStorage.getItem(LS)||"{}"));}catch(_){}
const saveD=()=>{try{localStorage.setItem(LS,JSON.stringify(D));}catch(_){}};
let G=null,A=null,R=null;
const realDay=t=>{const d=t?new Date(t):new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
const off=()=>!R||!R.started||R.role==="president"||T(()=>window.Cheat.free,false);
const needAt=lv=>T(()=>A.needAt(lv),lv<=10?60+40*lv:lv<=40?460+20*(lv-10):1060+12*(lv-40));
const dist=(x,z)=>Math.hypot(x-G.P.x,z-G.P.z);
function note(title,text,icon,act){if(QUIET)return;try{if(window.Notify&&Notify.push){Notify.push({type:"reward",title,text:text||"",icon:icon||"✨",priority:1,key:"fm:"+title,action:act});return;}}catch(_){}T(()=>G.toast(title+(text?", "+text:"")));}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}

/* ── 활동 종류 ── */
const KM={
  study:  {e:"📚",n:L("수업, 공부","Classes and study"),go:L("강의나 도서관 공부","a lecture or library study"),re:/중앙도서관|관정/},
  work:   {e:"💼",n:L("일, 알바","Work and part-time jobs"),go:L("알바나 근무","a part-time job or shift"),re:/학생회관/},
  explore:{e:"🧭",n:L("탐험, 수집","Exploring and collecting"),go:L("명소 탐험, 빛알 줍기","sightseeing or Light Seeds"),re:/규장각|박물관|미술관/},
  quest:  {e:"📜",n:L("부탁, 의뢰","Requests and quests"),go:L("NPC 부탁이나 의뢰","an NPC request or quest"),re:/행정관|학생회관/},
  battle: {e:"⚔️",n:L("겨루기, 보스","Battles and bosses"),go:L("길가 몬스터 겨루기","a roadside monster battle"),re:null},
  talk:   {e:"💬",n:L("대화, 관계","Talking and friendship"),go:L("NPC와 이야기","chatting with NPCs"),re:/학생회관|자하연/},
  social: {e:"👥",n:L("함께하기","Playing together"),go:L("다른 사람과 같이 놀기","playing with others"),re:null},
  event:  {e:"🃏",n:L("사건 카드","Event cards"),go:L("걷다 만나는 사건","events you run into while walking"),re:null}};
const VAR=["quest","study","work","explore","battle","social","talk","event"];
function varKind(t){return VAR[hash("var:"+realDay(t))%VAR.length];}
const VAR_BONUS=0.3;

/* ── 8) 생활 장비 ── */
const GEAR=[
  {id:"gbike",e:"🚲",won:180000,n:L("기어 자전거","Geared bicycle"),d:L("내 자전거가 빨라지고 오르막이 덜 힘들어요","Your own bike gets faster and climbs hills more easily")},
  {id:"anc",e:"🎧",won:120000,n:L("노이즈캔슬링 이어폰","Noise-cancelling earphones"),d:L("수업, 공부 경험치 +8%","+8% XP from classes and study"),kind:"study",b:0.08},
  {id:"watch",e:"⌚",won:320000,n:L("스마트워치","Smartwatch"),d:L("탐험, 수집 경험치 +8%, 추천 한 줄에 거리 표시","+8% XP from exploring, distance shown in the hint line"),kind:"explore",b:0.08},
  {id:"kick",e:"🛴",won:100000,n:L("공유 킥보드 정기권 (게임 30일)","Shared scooter pass (30 game days)"),d:L("잠금 해제 무료, 분당 요금 절반","Free unlock, half price per minute"),pass:30},
  {id:"rice",e:"🍚",won:150000,n:L("1인용 밥솥","Mini rice cooker"),d:L("게임 하루마다 아침 기력 +15","+15 stamina every game morning")},
  {id:"lamp",e:"💡",won:450000,n:L("눈 편한 스탠드와 의자 세트","Ergonomic lamp and chair set"),d:L("일, 알바 경험치 +6%, 공부 +4%","+6% XP from work, +4% from study"),kind:"work",b:0.06,kind2:"study",b2:0.04}];
const GBY=Object.fromEntries(GEAR.map(g=>[g.id,g]));
const has=id=>id==="kick"?S.kick>=T(()=>G.dayIdx(),0):!!S.gear[id];
function gearBonus(kind){let b=0;for(const g of GEAR)if(S.gear[g.id]){if(g.kind===kind)b+=g.b;if(g.kind2===kind)b+=g.b2;}return b;}
let base=null;
function applyGear(){const M=window.Move;if(!M)return;
  if(M.VEH&&M.VEH.bike){const v=M.VEH.bike;if(!base)base={bike:{mult:v.mult,up:v.up},sh:M.SHARE?{unlock:M.SHARE.unlock,perMin:M.SHARE.perMin}:null};
    if(S.gear.gbike){v.mult=3.3;v.up=3.5;}else{v.mult=base.bike.mult;v.up=base.bike.up;}}
  if(M.SHARE&&base&&base.sh){if(has("kick")){M.SHARE.unlock=0;M.SHARE.perMin=Math.round(base.sh.perMin/2);}else{M.SHARE.unlock=base.sh.unlock;M.SHARE.perMin=base.sh.perMin;}}}
function buyGear(id){const g=GBY[id];if(!g||!G)return false;if(g.pass?false:S.gear[id]){G.toast(L("이미 가진 물건이에요","You already own this"));return false;}
  const need=T(()=>Cheat.need(g.won),g.won);if(G.P.pay<need){G.toast(L("관악페이가 모자라요","Not enough GwanakPay"));return false;}
  G.P.pay-=T(()=>Cheat.cost(g.won),g.won);
  if(g.pass){const d=T(()=>G.dayIdx(),0);S.kick=Math.max(S.kick,d)+g.pass;}else S.gear[id]=1;
  applyGear();T(()=>__audio.play("good"));note(L("🛍️ 새 물건","🛍️ New gear"),g.e+" "+g.n+": "+g.d,g.e);return true;}
function riceTick(){if(!S.gear.rice)return;const d=T(()=>G.dayIdx(),0);if(S.rice===d)return;const h=T(()=>G.hourOf(),12);if(h<5||h>11)return;S.rice=d;
  const mx=T(()=>Vitals.stMax(),100);T(()=>Balance.pass(()=>{G.P.st=Math.min(mx,G.P.st+15);}));note(L("🍚 갓 지은 밥","🍚 Freshly cooked rice"),L("기력 +15","+15 stamina"),"🍚");}
function openGear(back){if(!G)return;back=back||(()=>G.P.inside?G.renderBuildingCard(G.P.inside):G.closeCard());
  const d=T(()=>G.dayIdx(),0);
  const rows=GEAR.map(g=>{const own=g.pass?has("kick"):!!S.gear[g.id];const st=g.pass&&own?L("{#}일 남음","{#} days left",S.kick-d):own?L("가짐","Owned"):"";
    return `<button type="button" data-fg="${g.id}" ${own&&!g.pass?"disabled":""}><b>${g.e} ${E(g.n)}</b>, ${g.won.toLocaleString()}${E(L("원","won"))}${st?` <small>(${E(st)})</small>`:""}<br><small>${E(g.d)}</small></button>`;}).join("");
  G.cardOpen(L("🛍️ 생활 장비","🛍️ Everyday gear"),L("관악페이 {s}원","GwanakPay {s} won",G.P.pay.toLocaleString()),
    `<p class="note">${E(L("탈것보다 가까운 목표. 사면 바로 효과가 붙어요","Goals closer than a car. Effects apply right away"))}</p><div class="perks">${rows}</div>`);
  const cb=$("cbody");cb.onclick=e=>{const t=e.target.closest("button[data-fg]");if(!t)return;buyGear(t.dataset.fg);openGear(back);};
  G.act(L("돌아가기","Back"),()=>{cb.onclick=null;back();},true);}

/* ── 2) 새 놀이가 열리는 순간 ── */
const UNLOCKS=[
  [3,"🌿",L("관악 몬스터 도감","Gwanak monster guide"),L("길가에서 만난 몬스터를 도감에 실어 봐요 (Y)","Register roadside monsters in your guide (Y)"),()=>Wild.openDex()],
  [5,"🎣",L("자하연 낚시","Fishing at Jahayeon"),L("자하연, 호수공원, 계곡에서 낚싯대를 드리워요","Cast a line at Jahayeon, the lake park or the valley"),()=>Fishing.open()],
  [8,"🧩",L("학과 미니게임","Department mini games"),L("학과 건물에 들어가면 🎓 버튼으로 그 학과다운 놀이","Enter a department building and press 🎓 for its own game"),null],
  [12,"🏆",L("동아리 리그","Club league"),L("대표 동아리로 리그 점수를 쌓아 다른 동아리와 겨뤄요","Earn league points with your main club"),()=>ClubLeague.open()],
  [15,"🏳️",L("거점 쟁탈전","Campus siege"),L("학과끼리 퍼즐 점수로 거점 16곳을 차지해요","Departments compete on puzzles to hold 16 sites"),()=>Siege.open()],
  [20,"👹",L("연쇄 보스 1단계와 주간 보스","Boss chain tier 1 and weekly boss"),L("명성과 고레벨 의뢰도 같이 열려요","Fame and high-level requests open too"),null],
  [28,"🔥",L("연쇄 보스 2단계","Boss chain tier 2"),L("한층 센 보스들이 이어서 나와요","Tougher bosses in a row"),null],
  [30,"🕳️",L("관악 심연","Gwanak Abyss"),L("301동 지하의 끝없는 층 던전","The endless dungeon under Bldg 301"),null],
  [35,"⚡",L("연쇄 보스 3단계","Boss chain tier 3"),L("2단계를 깼다면 다음 줄이 열려요","Opens after you clear tier 2"),null],
  [50,"👑",L("연쇄 보스 전설","Legendary boss chain"),L("가장 긴 보스 사슬에 도전해요","Take on the longest boss chain"),null],
  [75,"🌌",L("심연 전설 층","Legendary Abyss floors"),L("심연 층마다 보상이 두 배","Double rewards on each Abyss floor"),null],
  [100,"✨",L("백 번째 금빛","Hundredth gold"),L("탈것 하나에 금빛 색이 열려요","A gold finish for one of your vehicles"),null]];
const unlockAt=lv=>UNLOCKS.find(u=>u[0]===lv)||null;
function cine(u){if(QUIET)return;css();const el=document.createElement("div");el.className="fm-cine";
  el.innerHTML=`<i class="bar t"></i><i class="bar b"></i><div class="cd"><div class="em">${u[1]}</div><small>${E(L("Lv {#}에 새로 열렸어요","New at Lv {#}",u[0]))}</small><b>${E(u[2])}</b><p>${E(u[3])}</p><div class="bt">${u[4]?`<button type="button" data-go="1">${E(L("가 볼게요","Show me"))}</button>`:""}<button type="button">${E(L("좋아요","Nice"))}</button></div></div>`;
  let gone=false;const close=()=>{if(gone)return;gone=true;el.classList.add("out");setTimeout(()=>el.remove(),400);};
  el.onclick=e=>{const b=e.target.closest("button");if(b&&b.dataset.go)T(()=>u[4]());close();};
  document.body.appendChild(el);T(()=>__audio.play("badge"));setTimeout(close,9000);}
function onLevel(lv){if(off())return;const u=unlockAt(lv);if(!u)return;const k=R.role+":"+lv;if(S.ul[k])return;S.ul[k]=1;setTimeout(()=>cine(u),1600);}

/* ── 3) 보너스 지켜보기와 9) 깜짝 상자 ── */
const bonusFns=[],kindFns=[];
const SESS_KINDS=["prop","talk","event","quest","study","work","explore","battle","social"];
let sess=new Set(),acc=0,seen=new WeakSet(),primed=false;
function bonusFor(kind){if(off()||QUIET)return 0;let b=(kind===varKind()?VAR_BONUS:0)+gearBonus(kind);for(const f of bonusFns){const v=+T(()=>f(kind),0);if(v>0)b+=v;}return Math.min(1,b);}
function give(n,why){n=Math.round(n);if(n<1)return 0;const f=()=>A.xp(Math.max(1,Math.round(n/T(()=>A.mulEff(),1))),why);T(()=>{if(window.Balance&&Balance.pass)Balance.pass(f);else f();});return n;}
function onKind(kind,xp){for(const f of kindFns)T(()=>f(kind,xp));
  if(off())return;const b=bonusFor(kind);if(b>0)acc+=xp*b;if(acc>=1){const n=Math.floor(acc);acc-=n;give(n,L("오늘의 변주와 장비","Daily twist and gear"));}
  if(SESS_KINDS.includes(kind)&&!sess.has(kind)){sess.add(kind);if(sess.size>=5){sess=new Set();box();}}}
function watch(){const B=window.Balance;if(!B||!B.log)return;for(const e of B.log){if(seen.has(e))continue;seen.add(e);if(!primed)continue;if(e.cur!=="xp"||!(e.out>0))continue;onKind(e.kind,e.out);}primed=true;}
function box(){if(off())return null;const d=realDay();if(D.box.d!==d)D.box={d,n:0};if(D.box.n>=3)return null;D.box.n++;saveD();
  const rnd=Math.random;let got="";
  const C=window.Cosmetics;const pool=C?Object.values(C.ITEMS||{}).filter(it=>it.get&&(it.get.drop||it.get.shop||it.get.free)&&!C.owned(it.id)&&it.rar<=2):[];
  if(pool.length&&rnd()<0.4){const it=pool[Math.floor(rnd()*pool.length)];if(T(()=>C.grant(it.id,L("깜짝 상자","Surprise box"),true),false))got=it.icon+" "+it.n;}
  if(!got){const I=window.Items,M=T(()=>I.D.MATS,[]).filter(m=>(m.rar||0)<=2);if(M.length){const m=M[Math.floor(rnd()*M.length)];const n=1+Math.floor(rnd()*2);T(()=>I.add(m.id,n));got=T(()=>I.name(m.id),m.id)+" ×"+n;}}
  const won=3000;T(()=>Balance.pass(()=>{G.P.pay+=won;}));
  T(()=>__audio.play("badge"));note(L("🎁 깜짝 상자","🎁 Surprise box"),L("다섯 가지 다른 일을 했어요. {s}, 관악페이 +{s}원","You did five different things. {s}, +{s} won",got||L("간식 쿠폰","a snack coupon"),won.toLocaleString()),"🎁");
  return got||"coupon";}

/* ── 1) 지금 하면 좋은 것 ── */
function nearB(re){if(!re)return null;let best=null,bd=1e9;for(const b of G.NAMED||[]){if(!re.test(b.name||""))continue;const d=dist(b.c[0],b.c[1]);if(d<bd){bd=d;best=b;}}return best?{b:best,d:bd}:null;}
function pick(){const B=window.Balance;if(!B||!B.today)return null;const t=T(()=>B.today(),null);if(!t||t.pres)return null;const v=varKind();
  let best=null,bs=-1;for(const k of Object.keys(KM)){const c=t.kinds[k];if(!c||!c.cap)continue;if(k==="social"&&T(()=>__net.status(),"off")!=="online")continue;
    const s=c.left/c.cap*(k===v?1.3:1)+c.left/2000;if(c.left>20&&s>bs){bs=s;best=k;}}
  if(!best)return null;return {kind:best,left:t.kinds[best].left,boost:best===v,place:nearB(KM[best].re)};}
function hint(){const p=pick();if(!p)return null;const m=KM[p.kind];let s=L("💡 지금: {s} {s}","💡 Now: {s} {s}",m.e,m.go);
  if(p.boost)s+=L(" (오늘 +30%)"," (+30% today)");
  if(p.place){const nm=String(p.place.b.name).replace(/^\d+(-\d+)?동\s*/,"")||p.place.b.name;s+=", "+nm+(has("watch")?" "+Math.round(p.place.d/10)*10+"m":"");}
  return {text:s,p};}
let pill=null,pillT=0,lastHint=null;
function css(){if($("fm-css"))return;const st=document.createElement("style");st.id="fm-css";st.textContent=`
#fm-pill{position:fixed;right:10px;z-index:4;display:flex;align-items:center;gap:4px;max-width:min(320px,72vw);font:12px/1.35 system-ui,sans-serif;color:#f2efe6;background:rgba(24,30,38,.78);border-radius:10px;padding:4px 4px 4px 8px;backdrop-filter:blur(3px);user-select:none}
#fm-pill span{flex:1;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#fm-pill button{background:none;border:0;color:#aab;font-size:12px;min-width:26px;min-height:22px;cursor:pointer}
body.ui-clean #fm-pill,body.pr-open #fm-pill,body.smash #fm-pill{display:none!important}@media (max-width:760px){#fm-pill{font-size:11px;right:6px}}
.fm-cine{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(5,8,12,.35);animation:fmIn .35s ease-out;font-family:system-ui,sans-serif}
.fm-cine.out{opacity:0;transition:opacity .4s}.fm-cine .bar{position:absolute;left:0;right:0;height:12vh;background:#000;animation:fmBar .5s ease-out}.fm-cine .t{top:0}.fm-cine .b{bottom:0}
.fm-cine .cd{position:relative;width:min(360px,86vw);text-align:center;color:#fff6df;padding:18px 16px;border-radius:16px;background:linear-gradient(160deg,#20324a,#151b26);border:1px solid #f0b33a66;box-shadow:0 12px 50px #000a;animation:fmPop .6s cubic-bezier(.2,1.4,.4,1)}
.fm-cine .em{font-size:54px;line-height:1.1}.fm-cine small{display:block;color:#f0b33a;letter-spacing:.05em;margin-top:6px}.fm-cine b{display:block;font-size:20px;margin:4px 0}.fm-cine p{margin:4px 0 12px;color:#d8d2c2;font-size:14px}
.fm-cine .bt{display:flex;gap:8px;justify-content:center}.fm-cine button{min-height:36px;padding:6px 14px;border-radius:10px;border:1px solid #f0b33a;background:#f0b33a22;color:#fff;font:inherit;cursor:pointer}.fm-cine button[data-go]{background:#f0b33a;color:#1b1305;font-weight:700}
@keyframes fmIn{from{opacity:0}}@keyframes fmBar{from{height:0}}@keyframes fmPop{from{transform:scale(.6);opacity:0}}`;document.head.appendChild(st);}
function pillTick(){if(QUIET)return;css();const gd=String(T(()=>G.dayIdx(),0));
  if(!pill){pill=document.createElement("div");pill.id="fm-pill";pill.innerHTML=`<span></span><button type="button" aria-label="${E(L("접기","Hide"))}">✕</button>`;document.body.appendChild(pill);
    pill.querySelector("span").onclick=()=>{const h=lastHint;if(!h)return;const pl=h.p.place;
      if(pl&&window.QuestNav&&QuestNav.trackPoint){T(()=>QuestNav.trackPoint(pl.b.c[0],pl.b.c[1],KM[h.p.kind].e+" "+pl.b.name,{inside:pl.b}));}
      else if(h.p.kind==="social"&&window.NetWho)T(()=>NetWho.open());else G.toast(h.text);};
    pill.querySelector("button").onclick=()=>{D.hide=gd;saveD();pill.hidden=true;G.toast(L("오늘은 추천 한 줄을 접어 둘게요","Hint line hidden for today"));};}
  const h=off()||D.hide===gd||document.body.classList.contains("ui-map")?null:hint();lastHint=h;
  if(!h){pill.hidden=true;return;}pill.hidden=false;const sp=pill.querySelector("span");if(sp.textContent!==h.text)sp.textContent=h.text;
  const bc=$("bal-chip");const r=bc&&!bc.hidden?bc.getBoundingClientRect():null;const phone=matchMedia("(max-width:760px)").matches;
  if(phone){pill.style.bottom="auto";pill.style.top=(r&&r.height?r.bottom+4:58)+"px";}else{pill.style.top="auto";pill.style.bottom=(r&&r.height?innerHeight-r.top+4:44)+"px";}}

/* ── 7) 수집 마무리 도우미 ── */
const nearName=(x,z)=>{let best=null,bd=1e9;for(const b of G.NAMED||[]){const d=Math.hypot(x-b.c[0],z-b.c[1]);if(d<bd){bd=d;best=b;}}return best&&bd<300?best.name:L("캠퍼스 바깥 길","off-campus paths");};
function hints(){const out=[];const C=window.Collect;
  if(C&&C.SEEDS&&C.SEEDS.length){const tot=C.SEEDS.length,n=C.got.size;if(n/tot>=0.9&&n<tot){const left=C.SEEDS.filter(s=>!C.got.has(s.id)).sort((a,b)=>dist(a.x,a.z)-dist(b.x,b.z)).slice(0,3);
    out.push({e:"✨",n:L("빛알","Light Seeds"),have:n,tot,list:left.map(s=>L("{s} 근처","near {s}",nearName(s.x,s.z))+(s.kind==="night"?L(", 밤에만",", night only"):s.kind==="sleep"?L(", 구역 탐험 50% 뒤",", after 50% zone exploration"):""))});}}
  if(C&&C.BALLS&&C.BALLS.length){const tot=C.BALLS.length,n=C.golfGot.size;if(n/tot>=0.9&&n<tot)out.push({e:"⛳",n:L("녹슨 골프공","Rusty golf balls"),have:n,tot,list:C.BALLS.filter(b=>!C.golfGot.has(b.id)).slice(0,3).map(b=>L("{s} 근처 풀숲","bushes near {s}",nearName(b.x,b.z)))});}
  const W=window.Wild;if(W&&W.WILD){let reg={};try{reg=(JSON.parse(localStorage.getItem("gwanak-wild-v1")||"{}")||{}).reg||{};}catch(_){}
    const pool=W.WILD.filter(w=>!w.quest);const n=pool.filter(w=>reg[w.id]).length;if(pool.length&&n/pool.length>=0.9&&n<pool.length){
      out.push({e:"🌿",n:L("관악 몬스터 도감","Gwanak monster guide"),have:n,tot:pool.length,list:pool.filter(w=>!reg[w.id]).slice(0,3).map(w=>(w.e||"❔")+" "+((W.CLUE&&W.CLUE[w.id])||L("오늘의 몬스터 소문을 들어 봐요","Listen for today's monster rumors")))});}}
  return out;}
let hintSeen={};
function hintTick(){if(off())return;for(const h of hints()){if(hintSeen[h.n])continue;hintSeen[h.n]=1;note(L("🧩 거의 다 모았어요","🧩 Almost complete"),L("{s} {#}/{#}: 남은 것의 힌트가 열렸어요 (놀거리)","{s} {#}/{#}: hints for the rest are open (Fun menu)",h.n,h.have,h.tot),"🧩",openHints);}}
function openHints(){if(!G)return;const hs=hints();const body=hs.length?hs.map(h=>`<h4>${h.e} ${E(h.n)} <small>${h.have}/${h.tot}</small></h4><ul>${h.list.map(t=>`<li>${E(t)}</li>`).join("")}</ul>`).join("")
  :`<p class="note">${E(L("빛알, 골프공, 몬스터 도감 가운데 90%를 넘긴 것이 생기면 남은 것의 힌트가 여기 나와요","When a collection passes 90%, hints for the rest show up here"))}</p>`;
  G.cardOpen(L("🧩 수집 마무리 도우미","🧩 Collection helper"),L("가까운 것부터 셋","The three nearest first"),body);G.act(L("닫기","Close"),()=>G.closeCard(),true);}

/* ── 연결 ── */
function boot(){G=window.__g;A=window.RPG&&window.RPG._;R=window.__rpg;if(!G||!G.P||!A||!R||!window.RPGX||!window.RPGSave){setTimeout(boot,300);return;}
  try{RPGSave.register("funmore",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{S={v:1,ul:{},gear:{},kick:-1,rice:-1};if(o&&o.v===1)Object.assign(S,o);applyGear();}});}catch(_){}
  const X=window.RPGX;const bl=X.levelUp;X.levelUp=(...a)=>{const r=bl?bl(...a):undefined;try{onLevel(+a[0]);}catch(e){console.warn("[FunMore]",e);}return r;};
  const bc=X.bcard;X.bcard=b=>{const r=bc?bc(b):undefined;try{if(R.started&&b&&b===G.SU)G.act(L("🛍️ 생활 장비","🛍️ Everyday gear"),()=>openGear(()=>G.renderBuildingCard(b)));}catch(e){}return r;};
  const addHub=()=>{if(!window.FunHub)return false;FunHub.add("gear",{label:L("🛍️ 생활 장비","🛍️ Everyday gear"),sub:L("10~50만 원짜리 쓸모 있는 물건","Useful things for 100k to 500k won"),fn:()=>openGear(()=>G.closeCard())});
    FunHub.add("hints",{label:L("🧩 수집 마무리 도우미","🧩 Collection helper"),sub:L("90%를 넘긴 수집품의 남은 힌트","Hints once a collection passes 90%"),fn:openHints});return true;};
  let ht=0;const tryHub=()=>{if(!addHub()&&ht++<15)setTimeout(tryHub,2000);};tryHub();
  let n=0;setInterval(()=>{n++;watch();if(!R.started)return;applyGear();
    if(n%3===0){pillTick();riceTick();}
    if(n%5===1){const d=realDay();if(D.var!==d&&!off()){D.var=d;saveD();const m=KM[varKind()];note(L("🎲 오늘의 변주","🎲 Today's twist"),L("오늘은 {s} {s}의 날: 경험치 +30%","Today is {s} {s} day: +30% XP",m.e,m.n),"🎲");}}
    if(n%20===7)hintTick();},1000);
  console.log("[FunMore] ready");}
window.FunMore={get S(){return S;},KM,VAR,varKind,pick,hint,unlockAt,UNLOCKS,GEAR,buyGear,openGear,openHints,hints,box,bonusFor,
  addBonus:f=>{if(typeof f==="function")bonusFns.push(f);},onKind:f=>{if(typeof f==="function")kindFns.push(f);},_kind:onKind,_watch:watch,_level:onLevel,get _sess(){return sess;},_applyGear:applyGear};
boot();
})();
