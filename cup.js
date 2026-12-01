/* 단과대 대항전과 경쟁 입구 (cup.js) — window.Cup, window.CompHub
   "경쟁 요소도 넣고 재미있는 것을 넣자", "랭킹을 올리면서 참여를 유도하자" (2026-11-29). 길드워2 WvW식 주간 팀 대항과
   스플래툰 페스식 '작은 편도 이길 수 있는' 점수 규칙을 단과대로 옮겼다.
   - 팀: 내 단과대(Persona 학과), 학부생이 아니면 응원할 단과대를 고른다. 한 주(한국 시간 월요일 0시) 동안 고정.
   - 점수: 하는 일 그대로(경험치, 알바, 의뢰, 전설, 야생 승리, 동아리 활동, 빛알) + 다른 모듈의 Cup.add(월드 이벤트, 도전장, 동아리 리그).
     하루 400점 상한(서버 cup.js와 같다). 그래서 오래 붙어 있는 사람보다 매일 조금씩 하는 사람이 유리하다.
   - 순위: 함께하기 서버가 있으면 진짜 합계(server/cup.js), 없으면 '연습 리그'(재학생 비율로 만든 가상 상대, 주마다 기세가 바뀜).
     팀 점수 = 합계 / 루트(인원).
   - 주간 결산: 새 주에 처음 들어오면 지난주 순위 카드(막대가 차오르는 연출), 등수만큼 보상(Balance.grant "cup"), 1위면 칭호.
     결과 카드는 그림(PNG)으로 저장, 공유할 수 있다. 우승 단과대 건물 앞에는 일주일 동안 깃발이 선다(메시 3개, 600m 밖에서는 숨김).
   - 다크 패턴 없음: 돈 결제 없음, 놓쳐도 영구 손해 없음(지난주 보상은 다음에 들어와도 받는다), 휴식 안내는 켜고 끌 수 있다.
   - 랭킹: window.Scores.report("cup", 누계) (없으면 'gwanak:score' 이벤트). 치트를 쓴 판, 총장은 올리지 않는다.
   - CompHub: 🏆 경쟁 창 하나에 대항전, 학기 패스, 동아리 리그, 도전장, 월드 이벤트를 모은다. 모듈은 CompHub.add(id,{icon,name,sub,open,badge}).
   저장: localStorage gwanak-cup-v1 + RPGSave.register("cup"). 테스트: node tests/compnode.js */
(function(){
"use strict";
if(window.Cup)return;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const KEY="gwanak-cup-v1",KST=9*3600e3,DAY=864e5,CAP=400,MSG=80;
const weekNo=(t=Date.now())=>Math.floor((Math.floor((t+KST)/DAY)-4)/7);
const dayNo=(t=Date.now())=>Math.floor((t+KST)/DAY);
const COLS=["인문대학","사회과학대학","자연과학대학","경영대학","공과대학","농업생명과학대학","미술대학","사범대학","생활과학대학","수의과대학","약학대학","음악대학","학부대학","첨단융합학부"];
const CEN={"인문대학":"College of Humanities","사회과학대학":"College of Social Sciences","자연과학대학":"College of Natural Sciences","경영대학":"Business School","공과대학":"College of Engineering","농업생명과학대학":"College of Agriculture and Life Sciences","미술대학":"College of Fine Arts","사범대학":"College of Education","생활과학대학":"College of Human Ecology","수의과대학":"College of Veterinary Medicine","약학대학":"College of Pharmacy","음악대학":"College of Music","학부대학":"Faculty of Liberal Education","첨단융합학부":"Dept. of Intelligence and Information Convergence"};
for(const k in CEN)L(k,CEN[k]);
const SHORT={"인문대학":"인문대","사회과학대학":"사회대","자연과학대학":"자연대","경영대학":"경영대","공과대학":"공대","농업생명과학대학":"농생대","미술대학":"미대","사범대학":"사범대","생활과학대학":"생과대","수의과대학":"수의대","약학대학":"약대","음악대학":"음대","학부대학":"학부대학","첨단융합학부":"첨융"};/*i18n-skip*/
const SEN={"인문대":"Humanities","사회대":"Social Sci.","자연대":"Natural Sci.","경영대":"Business","공대":"Engineering","농생대":"Agri & Life","미대":"Fine Arts","사범대":"Education","생과대":"Human Ecology","수의대":"Vet Med","약대":"Pharmacy","음대":"Music","첨융":"Convergence"};/*i18n-skip*/
for(const k in SEN)L(k,SEN[k]);
const COLOR={"인문대학":"#c0504d","사회과학대학":"#4f81bd","자연과학대학":"#2e9e6b","경영대학":"#8064a2","공과대학":"#e46c0a","농업생명과학대학":"#77933c","미술대학":"#d6589b","사범대학":"#31859c","생활과학대학":"#e2a700","수의과대학":"#7f6a4d","약학대학":"#3aa6a0","음악대학":"#9b59d0","학부대학":"#6d7b8d","첨단융합학부":"#1f77b4"};
const BLD={"인문대학":/^인문대학|^인문관1$/,"사회과학대학":/^사회과학관/,"자연과학대학":/^자연과학대학/,"경영대학":/SK경영관|경영/,"공과대학":/^공과대학|^제1공학관/,"농업생명과학대학":/^농업생명과학대학$/,"미술대학":/^미술대학/,"사범대학":/^사범관1|^사범/,"생활과학대학":/^생활과학대학/,"수의과대학":/^수의과대학/,"약학대학":/^약학대학/,"음악대학":/^음악대학/,"학부대학":/중앙도서관|^행정관/,"첨단융합학부":/데이터사이언스|^제2공학관/};
// 재학생 비율(연습 리그 상대 인원), persona.js의 표가 있으면 그것을 쓴다
const SHARE0={"인문대학":.09,"사회과학대학":.1,"자연과학대학":.11,"경영대학":.07,"공과대학":.26,"농업생명과학대학":.08,"미술대학":.04,"사범대학":.08,"생활과학대학":.04,"수의과대학":.03,"약학대학":.03,"음악대학":.04,"학부대학":.05,"첨단융합학부":.02};
L("단과대 대항전","College Cup");L("🏆 경쟁","🏆 Compete");L("경쟁","Compete");
L("하루 상한","daily cap");L("팀 점수","team score");L("내 기여","my share");L("인원","members");
L("연습 리그 (혼자 하기: 가상 상대)","Practice league (solo: virtual rivals)");L("실시간 리그 (함께하기 서버 합계)","Live league (server totals)");
L("응원할 단과대를 골라요","Pick a college to cheer for");L("이번 주 우리 팀","Our team this week");
L("점수는 하던 일 그대로 쌓여요: 경험치, 알바, 의뢰, 전설, 야생 승리, 동아리 활동, 빛알, 월드 이벤트, 도전장.","Points come from what you already do: XP, gigs, requests, legends, wild wins, club activities, light orbs, world events, duels.");
L("하루 400점까지 쌓여요. 매일 조금씩 하는 쪽이 유리해요.","Up to 400 points a day. A little every day beats one long session.");
L("팀 점수는 합계를 루트(인원)로 나눈 값이라 작은 단과대도 우승할 수 있어요.","Team score is total divided by the square root of members, so small colleges can win too.");
L("지난주 결과","Last week");L("결산 보기","Show results");L("그림으로 저장","Save as image");L("공유","Share");L("닫기","Close");
L("주간 결산","Weekly results");L("우승!","Champions!");L("보상 받기","Claim reward");L("받았어요","Claimed");
L("우승 단과대의 기둥","Pillar of the Champion College");L("대항전 단골","Cup Regular");
L("휴식 안내","Break reminders");L("켜기","On");L("끄기","Off");
L("한참 놀았어요. 물 한 잔 하고 기지개 켜고 와요. (설정의 편의 칸에서 주기를 바꾸거나 끌 수 있어요)","You've been playing a while. Grab some water and stretch. (Change or turn off the interval in Settings, Convenience)");
L("치트를 쓴 판은 대항전 서버와 랭킹에 올리지 않아요.","Runs with cheats are not sent to the Cup server or rankings.");
L("총장은 대항전에 점수를 보태지 않아요.","The president does not add Cup points.");
L("단과대 바꾸기는 다음 주부터 돼요","You can change college from next week");
L("랭킹 보기","View rankings");L("선두","Leading");L("우승 깃발","Champion flag");
L("대항전 +{s}점","Cup +{s} pts");L("오늘 {s}/400점","Today {s}/400 pts");L("이번 주 내 기여 {s}점","My share this week: {s} pts");
L("{s}위","#{s}");L("지난주 {s} 우승","Last week's champion: {s}");L("우리 단과대 {s}위","Our college: #{s}");
L("보상: {s} XP, {s}원","Reward: {s} XP, {s} won");L("{s}명","{s} members");
L("경험치","XP");L("알바","Gigs");L("의뢰","Requests");L("전설","Legends");L("야생 승리","Wild wins");L("동아리","Clubs");L("빛알","Orbs");L("월드 이벤트","World events");L("도전장","Duels");L("동아리 리그","Club league");L("학기 패스","Semester pass");
L("오늘 들어온 점수","Points today");L("우리 단과대 응원하기","Cheer for our college");L("응원을 보냈어요! 같은 단과대 사람들에게 힘이 돼요","Cheer sent! It lifts your college mates");
L("관악 단과대 대항전","Gwanak College Cup");L("주차","week");

let S={v:1,col:null,colWk:-1,wk:-1,day:-1,used:0,wkPts:0,tot:0,src:{},hist:{},srv:null,srvAt:0,pend:0,last:{},claim:{},rest:true,playMs:0,restAt:0,cheer:-1};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null;
const role=()=>T(()=>R.role,"student");
const cheat=()=>T(()=>!!(window.Cheat&&(Cheat.used||Cheat.free)),false);
const isPres=()=>role()==="president";
const clean=()=>!cheat()&&!isPres();
const online=()=>T(()=>window.__net&&__net.status()==="online",false);
function report(kind,v,o){if(!clean())return;o=o||{};try{if(window.Scores&&typeof Scores.report==="function"){Scores.report(kind,v,o);return;}}catch(_){}
  try{dispatchEvent(new CustomEvent("gwanak:score",{detail:{kind,value:v,better:o.better||"high",unit:o.unit||""}}));}catch(_){}}
function myMajorCol(){const m=T(()=>Persona.me().major,null);if(m&&COLS.includes(m.college))return m.college;const p=T(()=>G.P.major,null);if(COLS.includes(p))return p;
  if(p&&/자유전공/.test(p))return "학부대학";return null;}
function college(){roll();if(S.col&&S.colWk===weekNo())return S.col;const m=myMajorCol();if(m){S.col=m;S.colWk=weekNo();save();return m;}
  if(S.col){S.colWk=weekNo();save();return S.col;}return null;}
function pick(c){if(!COLS.includes(c))return false;if(S.col&&S.colWk===weekNo()&&S.wkPts>0&&S.col!==c){toast(L("단과대 바꾸기는 다음 주부터 돼요","You can change college from next week"));return false;}S.col=c;S.colWk=weekNo();save();return true;}
function toast(t){try{G.toast(t);}catch(_){}}
function roll(){const w=weekNo(),d=dayNo();
  if(S.wk!==w){if(S.wk>=0&&S.wkPts>0){S.hist[S.wk]={col:S.col,pts:S.wkPts,src:S.src,sim:null};S.hist[S.wk].sim=simBoard(S.wk,S.col,S.wkPts,1);}
    const ks=Object.keys(S.hist).map(Number).sort((a,b)=>a-b);while(ks.length>8)delete S.hist[ks.shift()];
    S.wk=w;S.wkPts=0;S.src={};S.srv=null;if(S.colWk!==w&&!myMajorCol()){}save();}
  if(S.day!==d){S.day=d;S.used=0;save();}}

/* ── 연습 리그: 재학생 비율과 주마다 바뀌는 기세로 만든 가상 상대 ── */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;}
function shares(){const t=T(()=>Persona.MAJOR_TABLE,null);if(!t||!t.length)return SHARE0;const m={};let tot=0;for(const x of t){if(/Y/.test(x.f||""))continue;const c=COLS.includes(x.c)?x.c:null;if(!c)continue;m[c]=(m[c]||0)+x.n;tot+=x.n;}
  for(const c of COLS)m[c]=tot?(m[c]||0)/tot:SHARE0[c];return m;}
function simBoard(wk,myCol,myPts,frac){const sh=shares();if(frac==null){const t0=(wk*7+4)*DAY-KST;frac=Math.max(0.02,Math.min(1,(Date.now()-t0)/(7*DAY)));}
  const out={};for(const c of COLS){const n=Math.max(2,Math.round(2+sh[c]*55));const mood=0.55+hash(wk+":"+c)*0.9;const per=150*mood*7*frac;
    let p=Math.round(n*per),nn=n;if(c===myCol){p+=myPts;nn+=1;}out[c]=[p,nn];}return out;}
const teamScore=(p,n)=>Math.round((p||0)/Math.sqrt(Math.max(1,n||0)));
function board(){roll();const live=S.srv&&S.srv.wk===S.wk&&Date.now()-S.srvAt<15*60e3;
  const raw=live?Object.assign({},...COLS.map(c=>({[c]:S.srv.col[c]||[0,0]}))):simBoard(S.wk,college(),S.wkPts);
  const rows=COLS.map(c=>({c,p:raw[c][0],n:raw[c][1],s:teamScore(raw[c][0],raw[c][1])})).sort((a,b)=>b.s-a.s);rows.forEach((r,i)=>r.rank=i+1);
  return {live,rows};}
function myRank(){const c=college();const b=board();const r=b.rows.find(x=>x.c===c);return r?r.rank:null;}

/* ── 점수 쌓기 ── */
const SRCN={xp:"경험치",gig:"알바",quest:"의뢰",legend:"전설",wild:"야생 승리",club:"동아리",orb:"빛알",event:"월드 이벤트",duel:"도전장",league:"동아리 리그",pass:"학기 패스"};
function add(pts,src,opt){opt=opt||{};roll();if(!T(()=>R.started,false))return 0;const c=college();if(!c)return 0;
  pts=Math.max(0,Math.floor(pts||0));const room=Math.max(0,CAP-S.used);const got=Math.min(pts,room);if(!got)return 0;
  S.used+=got;S.wkPts+=got;S.tot+=got;S.src[src||"etc"]=(S.src[src||"etc"]||0)+got;if(clean()){S.pend+=got;if(opt.ev!=null)S.pendEv=opt.ev;}save();
  if(got>=5&&!opt.quiet)pop(`🏆 ${L("대항전 +{s}점","Cup +{s} pts").replace("{s}",got)}`);
  if(clean())report("cup",S.tot,{unit:"점"});
  try{window.CompHub&&CompHub.refresh();}catch(_){}
  return got;}
let popEl=null,popT=0;function pop(t){if(document.body.classList.contains("ui-clean"))return;if(!popEl){popEl=document.createElement("div");popEl.id="cup-pop";popEl.style.cssText="position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:58;background:rgba(20,24,30,.85);color:#ffd36b;padding:4px 12px;border-radius:12px;font:600 13px sans-serif;pointer-events:none;transition:opacity .4s";document.body.appendChild(popEl);}
  popEl.textContent=t;popEl.style.opacity="1";clearTimeout(popT);popT=setTimeout(()=>{if(popEl)popEl.style.opacity="0";},1600);}
/* 하던 일 감시: 값이 늘어난 만큼만(신분 바꾼 틱처럼 크게 뛰면 무시) */
function counters(){return {xp:T(()=>R.xpDay,null),gig:T(()=>Gigs.S.cnt,null),quest:T(()=>RPGLife.L().board.doneN,null),legend:T(()=>Object.keys(Legends.S.done).length,null),
  wild:T(()=>Wild.S.win,null),club:T(()=>Clubs.C.actN,null),orb:T(()=>Collect.got.size,null)};}
const RATE={xp:1/15,gig:4,quest:6,legend:10,wild:3,club:3,orb:1},JUMP={xp:800,gig:3,quest:4,legend:3,wild:5,club:3,orb:20};
function watch(){const c=counters();for(const k in c){const v=c[k];if(v==null)continue;const o=S.last[k];S.last[k]=v;if(o==null||v<o)continue;const d=v-o;if(!d||d>JUMP[k])continue;
  if(k==="xp"){S.xpCarry=(S.xpCarry||0)+d*RATE.xp;const n=Math.floor(S.xpCarry);if(n>0){S.xpCarry-=n;add(n,"xp",{quiet:n<5});}}else add(Math.round(d*RATE[k]),k);}}

/* ── 서버 ── */
let lastSend=0,lastQ=0;
function clubs(){return T(()=>Clubs.C.joined.slice(0,3),[]).filter(k=>/^[a-z0-9_]{1,16}$/.test(k));}
function sync(force){if(!online()||!clean())return;const now=Date.now();const n=T(()=>__net,null);if(!n||!n._send)return;
  if(S.pend>0&&now-lastSend>30e3){const p=Math.min(MSG,S.pend);const m={t:"cup",c:college(),p,k:clubs()};if(S.pendEv!=null){m.ev=S.pendEv;S.pendEv=null;}if(m.c&&n._send(m)){lastSend=now;S.pend-=p;save();}}
  else if((force||now-lastQ>120e3)&&now-lastQ>4000){lastQ=now;n._send({t:"cupq"});}}
function onMsg(m){if(!m||m.t!=="cup"||m.slow)return;S.srv={wk:m.wk,col:m.col||{},club:m.club||[],ev:m.ev||null,prev:m.prev||null,mine:m.mine||null};S.srvAt=Date.now();
  if(m.prev&&S.hist[m.prev.wk])S.hist[m.prev.wk].srv=m.prev.col;if(m.mine&&m.mine.col&&m.mine.col!==S.col){S.col=m.mine.col;S.colWk=weekNo();}
  save();try{window.CompHub&&CompHub.refresh();}catch(_){}try{for(const f of LIS)f(S.srv);}catch(_){}}
const LIS=[];

/* ── 주간 결산 ── */
const PRIZE=[[300,30000],[220,20000],[160,15000]],PRIZE_ELSE=[100,8000];
function resultOf(wk){const h=S.hist[wk];if(!h)return null;const raw=h.srv?Object.assign({},...COLS.map(c=>({[c]:h.srv[c]||[0,0]}))):h.sim||simBoard(wk,h.col,h.pts,1);
  const rows=COLS.map(c=>({c,p:raw[c][0],n:raw[c][1],s:teamScore(raw[c][0],raw[c][1])})).sort((a,b)=>b.s-a.s);rows.forEach((r,i)=>r.rank=i+1);
  const me=rows.find(r=>r.c===h.col);return {wk,col:h.col,pts:h.pts,rows,rank:me?me.rank:null,live:!!h.srv,src:h.src||{}};}
function pendingResult(){const ks=Object.keys(S.hist).map(Number).filter(k=>!S.claim[k]&&S.hist[k].pts>0).sort((a,b)=>b-a);return ks.length?resultOf(ks[0]):null;}
function claim(wk){const r=resultOf(wk);if(!r||S.claim[wk])return null;const pr=r.rank&&r.rank<=3?PRIZE[r.rank-1]:PRIZE_ELSE;const mult=Math.min(1,0.4+r.pts/1000);
  const xp=Math.round(pr[0]*mult),money=Math.round(pr[1]*mult/100)*100;let got={xp,money};
  try{if(window.Balance&&Balance.grant){if(!Balance.caps.cup)Balance.caps.cup={label:"단과대 대항전",xp:400,money:40000,rep:5,free:2};got=Balance.grant("cup","cup:"+wk,{xp,money,why:"단과대 대항전 결산"})||got;}else{G.P.pay+=money;RPG._.xp(xp,"단과대 대항전");}}catch(_){}/*i18n-skip*/
  S.claim[wk]={rank:r.rank,xp:got.xp||0,money:got.money||0};
  if(r.rank===1&&r.pts>=200)giveTitle("우승 단과대의 기둥");
  const n=Object.keys(S.claim).length;if(n>=4)giveTitle("대항전 단골");save();report("cup",S.tot,{unit:"점"});return S.claim[wk];}
function giveTitle(t){try{const St=RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);toast("🏅 "+L("칭호 획득","Title earned")+": "+t);}return;}}catch(_){}toast("🏅 "+t);}
function shortName(c){return L(SHORT[c]||c,SEN[SHORT[c]]||CEN[c]||c);}
function resultCard(r){if(!r||!G)return;const top=r.rows[0];const max=Math.max(1,...r.rows.map(x=>x.s));const done=S.claim[r.wk];
  const win=r.rank===1;snd(win?"levelup":"good");
  G.cardOpen("🏆 "+L("주간 결산","Weekly results"),`${r.wk%100}${L("주차","week")}, ${r.live?L("실시간 리그 (함께하기 서버 합계)","Live league (server totals)"):L("연습 리그 (혼자 하기: 가상 상대)","Practice league (solo: virtual rivals)")}`,
   `<p style="text-align:center;font-size:18px">${win?"🎉 ":""}<b style="color:${COLOR[top.c]}">${E(top.c)}</b> ${L("우승!","Champions!")}</p>
    <div id="cup-bars">${r.rows.map(x=>`<div style="display:flex;align-items:center;gap:6px;margin:2px 0;${x.c===r.col?"font-weight:700":""}"><span style="width:26px;text-align:right">${x.rank}</span><span style="width:64px;white-space:nowrap;overflow:hidden">${E(shortName(x.c))}</span><span style="flex:1;background:#ffffff14;border-radius:4px;height:12px;overflow:hidden"><i data-w="${Math.round(x.s/max*100)}" style="display:block;height:100%;width:0;background:${COLOR[x.c]};transition:width 1.2s cubic-bezier(.2,.8,.2,1) ${x.rank*60}ms"></i></span><small style="width:46px;text-align:right">${x.s}</small></div>`).join("")}</div>
    <p>${L("우리 단과대 {s}위","Our college: #{s}").replace("{s}",r.rank)} (${E(r.col)}), ${L("이번 주 내 기여 {s}점","My share this week: {s} pts").replace("{s}",r.pts)}</p>
    ${done?`<p class="note">✅ ${L("받았어요","Claimed")}: +${done.xp} XP, +${done.money.toLocaleString()}원</p>`:""}`);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const i of document.querySelectorAll("#cup-bars i"))i.style.width=i.dataset.w+"%";}));
  if(!done)G.act("🎁 "+L("보상 받기","Claim reward"),()=>{const c=claim(r.wk);if(c)toast(`🏆 +${c.xp} XP, +${c.money.toLocaleString()}원`);resultCard(r);},true);
  G.act("🖼 "+L("그림으로 저장","Save as image"),()=>shareImg(r));G.act(L("닫기","Close"),()=>G.closeCard());}
/* 공유 카드: 캔버스 한 장(600x340) */
function drawCard(r){const c=document.createElement("canvas");c.width=600;c.height=340;const x=c.getContext("2d");const top=r.rows[0];
  const g=x.createLinearGradient(0,0,600,340);g.addColorStop(0,"#1b2330");g.addColorStop(1,COLOR[top.c]||"#334");x.fillStyle=g;x.fillRect(0,0,600,340);
  x.fillStyle="#ffd36b";x.font="bold 22px sans-serif";x.fillText("🏆 "+L("관악 단과대 대항전","Gwanak College Cup")+"  "+(r.wk%100)+L("주차","week"),24,40);
  x.fillStyle="#fff";x.font="bold 34px sans-serif";x.fillText(shortName(top.c)+" "+L("우승!","Champions!"),24,92);
  const max=Math.max(1,...r.rows.map(q=>q.s));r.rows.slice(0,6).forEach((q,i)=>{const y=124+i*28;x.fillStyle=q.c===r.col?"#ffd36b":"#dfe6ee";x.font=(q.c===r.col?"bold ":"")+"16px sans-serif";x.fillText(q.rank+". "+shortName(q.c),24,y+14);
    x.fillStyle="#ffffff22";x.fillRect(170,y,300,16);x.fillStyle=COLOR[q.c];x.fillRect(170,y,300*q.s/max,16);x.fillStyle="#fff";x.fillText(String(q.s),480,y+14);});
  x.fillStyle="#fff";x.font="15px sans-serif";x.fillText(L("우리 단과대 {s}위","Our college: #{s}").replace("{s}",r.rank)+", "+L("이번 주 내 기여 {s}점","My share this week: {s} pts").replace("{s}",r.pts),24,312);
  x.fillStyle="#ffffffaa";x.font="12px sans-serif";x.fillText("SNU Online / gwanak-rpg",440,330);return c;}
function shareImg(r){try{const c=drawCard(r);c.toBlob(b=>{if(!b)return;const f=new File([b],"gwanak-cup.png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:L("관악 단과대 대항전","Gwanak College Cup")}).catch(()=>{});return;}
  const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="gwanak-cup.png";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);},"image/png");}catch(e){console.warn("cup share",e);}}

/* ── 우승 깃발 (지난주 우승, 없으면 지금 선두) ── */
let flag=null,flagCol=null;
function flagCollege(){const live=S.srv&&S.srv.prev&&S.srv.prev.col;if(live){const rows=COLS.map(c=>({c,s:teamScore(...(live[c]||[0,0]))})).sort((a,b)=>b.s-a.s);if(rows[0].s>0)return {c:rows[0].c,lead:false};}
  const r=resultOf(S.wk-1);if(r)return {c:r.rows[0].c,lead:false};const b=board();return {c:b.rows[0].c,lead:true};}
function bldOf(c){const re=BLD[c];if(!re||!G||!G.NAMED)return null;return G.NAMED.find(b=>re.test(b.name))||null;}
function buildFlag(){const TH=window.THREE;if(!TH||!G||!G.scene)return;const f=flagCollege();if(!f)return;if(flag&&flagCol===f.c+f.lead)return;
  if(flag){G.scene.remove(flag);flag.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});flag=null;}
  const b=bldOf(f.c);if(!b)return;const n=b.door!=null&&G.NODES&&G.NODES[b.door];const d=n?[n[0],n[1]]:[b.c[0],b.c[1]];let vx=d[0]-b.c[0],vz=d[1]-b.c[1];const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;
  let x=d[0]+vx*5+vz*3,z=d[1]+vz*5-vx*3;const fs=T(()=>G.freeSpot(x,z,x+1,z),null);if(fs){x=fs[0];z=fs[1];}
  const cv=document.createElement("canvas");cv.width=256;cv.height=160;const cx=cv.getContext("2d");cx.fillStyle=COLOR[f.c];cx.fillRect(0,0,256,160);cx.fillStyle="#ffd36b";cx.fillRect(0,0,256,14);cx.fillRect(0,146,256,14);
  cx.fillStyle="#fff";cx.textAlign="center";cx.font="bold 54px sans-serif";cx.fillText("🏆",128,74);cx.font="bold 30px sans-serif";cx.fillText(shortName(f.c),128,122);cx.font="14px sans-serif";cx.fillText(f.lead?L("선두","Leading"):L("우승 깃발","Champion flag"),128,141);
  const tex=new TH.CanvasTexture(cv);tex.colorSpace=TH.SRGBColorSpace||tex.colorSpace;const g=new TH.Group();
  const pole=new TH.Mesh(new TH.CylinderGeometry(0.07,0.09,7,6),new TH.MeshLambertMaterial({color:0xd8d2c0}));pole.position.y=3.5;
  const cloth=new TH.Mesh(new TH.PlaneGeometry(2.4,1.5,6,1),new TH.MeshBasicMaterial({map:tex,side:TH.DoubleSide}));cloth.position.set(1.25,6.1,0);cloth.name="cupCloth";
  const top=new TH.Mesh(new TH.SphereGeometry(0.18,8,6),new TH.MeshBasicMaterial({color:0xffd36b}));top.position.y=7.1;
  g.add(pole,cloth,top);g.position.set(x,T(()=>G.hAt(x,z),0),z);g.rotation.y=Math.atan2(vx,vz)+Math.PI/2;g.name="cupFlag";g.userData.col=f.c;G.scene.add(g);flag=g;flagCol=f.c+f.lead;}
let flagCullT=0;
function flagFrame(){if(document.hidden||!flag||!G||!G.P)return;const now=performance.now();
  if(!flag.visible&&now-flagCullT<250)return;flagCullT=now;
  const v=Math.hypot(flag.position.x-G.P.x,flag.position.z-G.P.z)<420;flag.visible=v;if(!v)return;
  const cl=flag.children[1];const p=cl.geometry.attributes.position;const t=now/600;for(let i=0;i<p.count;i++){const px=p.getX(i);p.setZ(i,Math.sin(t+px*2.2)*0.12*(px+1.2)/2.4);}p.needsUpdate=true;}

/* ── 휴식 안내 (끌 수 있음) ── */
function restTick(dt){if(document.hidden)return;S.playMs+=dt;if(!S.rest)return;const per=window.UIOpt?UIOpt.restMs():3600e3;/* 설정 › 휴식 안내 주기 */if(!per)return;if(S.playMs-S.restAt>=per){S.restAt=S.playMs;save();
  const t=L("한참 놀았어요. 물 한 잔 하고 기지개 켜고 와요. (설정의 편의 칸에서 주기를 바꾸거나 끌 수 있어요)","You've been playing a while. Grab some water and stretch. (Change or turn off the interval in Settings, Convenience)");
  try{if(window.Notify&&Notify.push){Notify.push({title:"☕ "+t,type:"system"});return;}}catch(_){}toast("☕ "+t);}}

/* ── 창 ── */
function bar(r,max,mine){return `<div style="display:flex;align-items:center;gap:6px;margin:2px 0;${mine?"font-weight:700":""}"><span style="width:22px;text-align:right">${r.rank}</span><span style="width:62px;white-space:nowrap;overflow:hidden">${E(shortName(r.c))}</span><span style="flex:1;background:#ffffff14;border-radius:4px;height:10px;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(r.s/max*100)}%;background:${COLOR[r.c]}"></i></span><small style="width:70px;text-align:right">${r.s} (${L("{s}명","{s} members").replace("{s}",r.n)})</small></div>`;}
function open(){G=window.__g||G;if(!G)return;roll();sync(true);const c=college();
  if(!c){G.cardOpen("🏆 "+L("단과대 대항전","College Cup"),L("응원할 단과대를 골라요","Pick a college to cheer for"),`<p class="note">${L("팀 점수는 합계를 루트(인원)로 나눈 값이라 작은 단과대도 우승할 수 있어요.","Team score is total divided by the square root of members, so small colleges can win too.")}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${COLS.map(k=>`<button type="button" data-c="${E(k)}" style="border-left:6px solid ${COLOR[k]}">${E(k)}</button>`).join("")}</div>`);
    $("cbody").querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{if(pick(b.dataset.c))open();});G.act(L("닫기","Close"),()=>G.closeCard());return;}
  const b=board();const max=Math.max(1,...b.rows.map(r=>r.s));const me=b.rows.find(r=>r.c===c);const pr=pendingResult();
  const srcs=Object.entries(S.src).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${E(L(SRCN[k]||k,k))} ${v}`).join(", ");
  const prevW=T(()=>flagCollege(),null);
  G.cardOpen("🏆 "+L("단과대 대항전","College Cup"),b.live?L("실시간 리그 (함께하기 서버 합계)","Live league (server totals)"):L("연습 리그 (혼자 하기: 가상 상대)","Practice league (solo: virtual rivals)"),
   `<p>${L("이번 주 우리 팀","Our team this week")}: <b style="color:${COLOR[c]}">${E(c)}</b>, ${L("우리 단과대 {s}위","Our college: #{s}").replace("{s}",me?me.rank:"?")}</p>
    <p>${L("이번 주 내 기여 {s}점","My share this week: {s} pts").replace("{s}",S.wkPts)}, ${L("오늘 {s}/400점","Today {s}/400 pts").replace("{s}",S.used)}<br><small class="note">${srcs}</small></p>
    <div style="height:6px;background:#333;border-radius:3px;margin:4px 0 8px"><i style="display:block;height:100%;width:${Math.round(S.used/CAP*100)}%;background:${COLOR[c]};border-radius:3px"></i></div>
    ${b.rows.map(r=>bar(r,max,r.c===c)).join("")}
    ${prevW&&!prevW.lead?`<p class="note">🚩 ${L("지난주 {s} 우승","Last week's champion: {s}").replace("{s}",E(prevW.c))}</p>`:""}
    <p class="note">${L("점수는 하던 일 그대로 쌓여요: 경험치, 알바, 의뢰, 전설, 야생 승리, 동아리 활동, 빛알, 월드 이벤트, 도전장.","Points come from what you already do: XP, gigs, requests, legends, wild wins, club activities, light orbs, world events, duels.")} ${L("하루 400점까지 쌓여요. 매일 조금씩 하는 쪽이 유리해요.","Up to 400 points a day. A little every day beats one long session.")} ${L("팀 점수는 합계를 루트(인원)로 나눈 값이라 작은 단과대도 우승할 수 있어요.","Team score is total divided by the square root of members, so small colleges can win too.")}</p>
    ${cheat()?`<p class="note">${L("치트를 쓴 판은 대항전 서버와 랭킹에 올리지 않아요.","Runs with cheats are not sent to the Cup server or rankings.")}</p>`:""}${isPres()?`<p class="note">${L("총장은 대항전에 점수를 보태지 않아요.","The president does not add Cup points.")}</p>`:""}`);
  if(pr)G.act("🎁 "+L("지난주 결과","Last week"),()=>resultCard(pr),true);
  const last=resultOf(S.wk-1);if(last&&!pr)G.act(L("지난주 결과","Last week"),()=>resultCard(last));
  if(S.cheer!==dayNo())G.act("📣 "+L("우리 단과대 응원하기","Cheer for our college"),()=>{S.cheer=dayNo();save();add(10,"etc");try{window.__net&&__net.emote&&__net.emote("📣");}catch(_){}toast("📣 "+L("응원을 보냈어요! 같은 단과대 사람들에게 힘이 돼요","Cheer sent! It lifts your college mates"));open();});
  if(window.Scores&&Scores.open)G.act("📊 "+L("랭킹 보기","View rankings"),()=>Scores.open("cup"));
  G.act(L("닫기","Close"),()=>G.closeCard());}

/* ── 경쟁 입구 CompHub ── */
const HUBI={};let hubOv=null;
function hubAdd(id,o){HUBI[id]=o;refresh();}
function refresh(){if(hubOv)hubRender();const b=$("compBtn");if(b){const n=Object.values(HUBI).reduce((s,o)=>s+(T(()=>typeof o.badge==="function"?o.badge():o.badge,0)?1:0),0);b.textContent=L("🏆 경쟁","🏆 Compete")+(n?" •":"");}}
function hubCss(){if($("cmp-css"))return;const s=document.createElement("style");s.id="cmp-css";s.textContent=`#cmp-ov{position:fixed;inset:0;z-index:89;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.25)}
#cmp-ov .box{width:min(400px,94vw);max-height:86vh;overflow:auto;background:rgba(20,24,30,.97);color:#f3efe6;border:1px solid #ffffff22;border-radius:14px;padding:10px 12px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#cmp-ov h3{margin:2px 0 8px;font-size:16px;display:flex}#cmp-ov h3 span{flex:1}#cmp-ov h3 button{background:none;border:0;color:#aaa;font-size:16px;cursor:pointer}
#cmp-ov .it{display:block;width:100%;text-align:left;margin:0 0 6px;padding:8px 10px;border-radius:10px;border:1px solid #4a505a;background:#2a2f37;color:#fff;font:inherit;font-size:14px;cursor:pointer}
#cmp-ov .it small{display:block;color:#a9a395;font-size:12px;margin-top:2px}#cmp-ov .it em{float:right;font-style:normal;color:#f0b33a;font-size:12px}
#cmp-ov .opt{font-size:12px;color:#a9a395;margin-top:6px}#cmp-ov .opt button{font-size:12px;padding:2px 8px}
@media (max-width:720px){#cmp-ov{align-items:flex-end}#cmp-ov .box{width:100vw;border-radius:14px 14px 0 0}}`;document.head.appendChild(s);}
function hubRender(){if(!hubOv)return;const box=hubOv.querySelector(".box");
  box.innerHTML=`<h3><span>${L("🏆 경쟁","🏆 Compete")}</span><button type="button" aria-label="close">✕</button></h3>${Object.entries(HUBI).map(([id,o])=>{const bd=T(()=>typeof o.badge==="function"?o.badge():o.badge,"");const sb=T(()=>typeof o.sub==="function"?o.sub():o.sub,"");
    return `<button type="button" class="it" data-id="${E(id)}">${E(o.icon||"")} ${E(o.name)}${bd?`<em>${E(bd)}</em>`:""}<small>${E(sb||"")}</small></button>`;}).join("")}
   <div class="opt">☕ ${L("휴식 안내","Break reminders")}: <button type="button" data-rest="1">${S.rest?L("켜기","On"):L("끄기","Off")}</button></div>`;}
function hubOpen(){G=window.__g||G;if(hubOv){hubClose();return;}hubCss();hubOv=document.createElement("div");hubOv.id="cmp-ov";hubOv.innerHTML=`<div class="box" role="dialog"></div>`;
  hubOv.onclick=e=>{if(e.target===hubOv||e.target.closest("h3 button")){hubClose();return;}if(e.target.closest("[data-rest]")){S.rest=!S.rest;save();hubRender();return;}const b=e.target.closest(".it");if(b){const o=HUBI[b.dataset.id];hubClose();try{o&&o.open();}catch(err){console.warn("CompHub",err);}}};
  document.body.appendChild(hubOv);hubRender();}
function hubClose(){if(hubOv){hubOv.remove();hubOv=null;}}
addEventListener("keydown",e=>{if(hubOv&&e.key==="Escape"){hubClose();e.stopPropagation();}},true);
window.CompHub={add:hubAdd,open:hubOpen,close:hubClose,refresh,items:HUBI};
hubAdd("cup",{icon:"🏆",name:L("단과대 대항전","College Cup"),open,sub:()=>{const c=college();if(!c)return L("응원할 단과대를 골라요","Pick a college to cheer for");const r=myRank();return `${shortName(c)} ${L("{s}위","#{s}").replace("{s}",r)}, ${L("오늘 {s}/400점","Today {s}/400 pts").replace("{s}",S.used)}`;},badge:()=>pendingResult()?"🎁":""});

/* ── 부팅 ── */
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!G.scene||!R){setTimeout(boot,600);return;}
  try{window.__net&&__net.on&&__net.on("msg",onMsg);}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("cup",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){const keep={rest:S.rest,playMs:S.playMs,restAt:S.restAt};S=Object.assign({},S,o,keep);S.used=Math.min(CAP,Math.max(0,S.used|0));S.last={};save();}}});}catch(_){}
  const addBtn=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(addBtn,500);return;}if($("compBtn"))return;const x=document.createElement("button");x.type="button";x.id="compBtn";x.textContent=L("🏆 경쟁","🏆 Compete");x.title=L("단과대 대항전","College Cup");x.onclick=()=>hubOpen();btns.appendChild(x);};addBtn();
  try{if(window.Panels&&Panels.register)Panels.register({id:"comp-hub",title:L("🏆 경쟁","🏆 Compete"),sub:L("단과대 대항전","College Cup"),open:hubOpen,group:"놀거리"});}catch(_){}
  let lt=performance.now(),acc=0,shown=false;
  setInterval(()=>{const now=performance.now(),dt=Math.min(5000,now-lt);lt=now;if(!T(()=>R.started,false))return;roll();watch();sync();restTick(dt);
    acc+=dt;if(acc>20000||!flag){acc=0;try{buildFlag();}catch(e){}}
    if(!shown&&!navigator.webdriver){const pr=pendingResult();if(pr&&$("card")&&$("card").hidden){shown=true;setTimeout(()=>{if($("card").hidden)resultCard(pr);},4000);}}},2000);
  const raf=()=>{try{flagFrame();}catch(_){}requestAnimationFrame(raf);};requestAnimationFrame(raf);}
boot();
window.Cup={COLS,COLOR,SHORT,add,college,pick,open,board,myRank,teamScore,simBoard,resultOf,pendingResult,claim,resultCard,drawCard,report,sync,onMsg,weekNo,dayNo,clean,on:f=>LIS.push(f),
  get S(){return S;},_roll:roll,_watch:watch,get flag(){return flag;},buildFlag,shortName,CAP};
})();
