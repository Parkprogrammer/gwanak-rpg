/* 관악 RPG 고레벨 성장과 엔드게임 (rpg-peak.js) — window.Peak
   사용자 "레벨링 시스템도 좀 더 고레벨을 위한 것도 만들고, 컨텐츠를 보강하자".
   진단(2026-11-29): 레벨 상한 없음, 특성은 Lv 10 무렵 바닥남(빈 카드), 신분 등급은 Lv 13에서 끝, Lv 20부터는 할 일이 같은 일의 반복뿐.
   여기서 붙이는 것(새 화면은 '🏔️ 고학년 수첩' 카드 하나, 나머지는 기존 카드, 건물 카드, 알림, 추적기에 붙는다):
   1) 전직: 1차(Lv 10) 신분마다 두 갈래, 2차(Lv 25) 갈래마다 상위 직업. 전직마다 그 직업다운 시험 2~3단계(실제 캠퍼스 장소, 추적기에 뜸),
      전직식(카드, 칭호, 차림 변화). 1차: 상시 효과와 하루 한 번 전문 기술, 2차: 추가 상시 효과와 능력치 +3. 갈래 바꾸기 200,000원.
      진로 전직: 새내기→대학원생, 대학원생→교수, 등산객→지킴이, 라이더→셔틀 기사 등. 1차 전직 뒤 Lv 20(또는 2차 전직)이면 새 신분증을 Lv 10에서 시작.
   2) 명성 (Lv 20): 그 뒤로 얻는 경험치의 30%가 명성으로도 쌓이고, 레벨 상한(Lv 40)에서는 100%가 명성으로 간다. 800점마다 명성 등급 하나,
      등급마다 명성 점수 1점을 작은 보너스 6갈래(갈래마다 10점 상한)에 나눠 넣는다. 등급은 끝없이 오르고 효과는 작게 묶인다.
   3) 고레벨 도전 (Lv 20): 주간 도전 3개(14종에서 주마다 돌아가며, 세이브마다 다른 순서), 기말 주간 연쇄 보스(기존 보스 셋을 이어 싸움,
      보통/어려움/악몽), 숨은 탐험 4코스(야간 능선 종주, 새벽 캠퍼스 종단, 순환도로 한 바퀴, 전망 포인트 순례)의 게임 시간 기록.
   4) 위신: 명성 칭호, 꾸미기 해금(왕관, 망토, 메달을 다른 길로도), 탈것 도장 3종(경차나 세단을 가진 사람만), 명예의 벽(이 기기 기록).
   5) 새 학기: 4주(28일)를 살고 Lv 10이 넘은 캐릭터는 '다음 학기'로 넘어간다. 레벨, 전직, 명성은 그대로, 학기 유산(작은 영구 보너스) 하나를
      고르고, 2학기부터만 나오는 사건 카드 8장과 명성 +10%/학기(최대 +30%)가 열린다.
   곡선: rpg.js need()는 Lv 10까지 60+40×Lv, 그 뒤 460+20×(Lv−10), 상한 Lv 40. balance.js 곡선 계수 0.1→0.03.
   저장 RPGSave.register("peak"). 보상은 Balance.grant. 기록은 치트를 쓴 판이면 명예의 벽에 '치트'로 표시하고 기기 기록에는 안 올린다.
   API: window.Peak = {Z, SPECS, card(), pickSpec(id), useAct(), gain(xp), alloc(k), week(), claimCheck(), raid(tier), expStart(id), expTick(), nextSem(legacy), bon(k)} */
(function(){
"use strict";
if(window.Peak)return;
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const $=id=>document.getElementById(id);
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};
const won=n=>Math.round(n).toLocaleString()+"원";
let G=null,A=null,R=null,X=null;
const day=()=>G.dayIdx(),H=()=>G.hourOf();
const ACT_MP=20,LVCAP=Infinity,SPEC_LV=10,ACT_LV=10,CAP_LV=25,PEAK_LV=20,RN_NEED=800,RN_RATE=0.3,RESPEC=200000;

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,spec:{},actDay:{},rn:{pts:0,rank:0,free:0,a:{sta:0,luck:0,gig:0,study:0,xp:0,morn:0}},
  wk:{w:-1,ids:[],base:{},done:{}},wkAll:0,wkTotal:0,medals:0,walk:0,
  raid:{day:-1,best:{},clears:0,tier:0,wkClear:-1},exp:{run:null,best:{},clears:{}},
  sem:{n:1,legacy:[],offered:0},skin:null,hall:[],titles:[],jq:{},adv:{},career:{},adv3:{},deep:{day:{},best:{},clears:{},turns:{},boss:0}});
let Z=fresh();
const roleSpec=()=>R&&R.started?Z.spec[R.role]||null:null;

/* ───────── 전직 갈래(1차) ─────────
   p: 상시 효과 {study, paper, prop, climb, gig, sta, luck, met, guide, lect, desk, fix}
   act: 하루 한 번, MP 20(vitals.js). at(b)이면 그 건물 카드에, 아니면 수첩 카드에서. cap: Lv 25 능력치 */
const inLib=b=>b&&(b===G.LIB||(G.LIBS||[]).includes(b));
const mountain=()=>!G.P.inside&&G.hAt(G.P.x,G.P.z)+G.BASE>150;
const outside=()=>!G.P.inside&&!G.P.riding;
const SPECS={
 student:[
  {id:"ace",n:"수석 트랙",t:"관악 수석",d:"시험과 학점에 모든 걸 건다",p:{study:0.15},pd:"도서관 공부 인정 +15%",
   act:{n:"🧠 몰입 공부 (1시간에 2시간 인정)",w:"중앙도서관",at:inLib,fx:()=>{G.skipMinutes(60);R.cnt.study=(R.cnt.study||0)+120;A.st(-8);gr("study","spec:ace",{xp:40,why:"몰입 공부"});return "도서관 공부 120분 인정, 체력 −8";}},cap:{INT:3}},
  {id:"hub",n:"마당발 트랙",t:"캠퍼스 마당발",d:"아는 사람이 곧 실력",p:{met:1,luck:0.04},pd:"처음 만난 사람마다 인맥 +1, 사건 운 +4%",
   act:{n:"📣 번개 모임 열기 (40분)",w:"학생회관",at:b=>b===G.SU,fx:()=>{G.skipMinutes(40);gr("social","spec:hub",{xp:35,rep:3,why:"번개 모임"});A.st(10);return "열두 명이 모였다. 인맥 +3, 체력 +10";}},cap:{CHA:3}}],
 grad:[
  {id:"lab",n:"연구 트랙",t:"논문 기계",d:"졸업은 논문으로 한다",p:{paper:0.2},pd:"논문 진척 +20%",
   act:{n:"📑 학회 발표 준비 (1시간)",w:"내 연구실",at:b=>b===R.lab,fx:()=>{G.skipMinutes(60);A.stat("paper",8,0,100);A.mental(5);gr("work","spec:lab",{xp:35,why:"논문"});return "발표 슬라이드 완성. 논문 +8%, 멘탈 +5";}},cap:{INT:3}},
  {id:"ind",n:"산학 트랙",t:"산학협력의 귀재",d:"연구로 밥값을 번다",p:{gig:0.15},pd:"알바 수입 +15%",
   act:{n:"🤝 기업 과제 회의 (1시간)",w:"연구실 건물",at:b=>b===R.lab||(G.LABS||[]).includes(b),fx:()=>{G.skipMinutes(60);gr("work","spec:ind",{money:30000,xp:20,why:"근무"});A.mental(5);return "과제비 일부가 인건비로 나왔다. +30,000원, 멘탈 +5";}},cap:{CHA:3}}],
 prof:[
  {id:"res",n:"연구중심",t:"연구의 별",d:"연구실이 곧 무대",p:{paper:0.2,prop:0.15},pd:"논문 진척 +20%, 제안서 +15%",
   act:{n:"🔬 연구실 세미나 (1시간)",w:"내 연구실",at:b=>b===R.office,fx:()=>{G.skipMinutes(60);A.stat("paper",6,0,100);R.cnt.meet=(R.cnt.meet||0)+1;gr("work","spec:res",{xp:35,why:"논문"});return "대학원생 셋이 발표했다. 논문 +6%, 면담 +1";}},cap:{INT:3}},
  {id:"edu",n:"교육중심",t:"명강의 교수",d:"강의실이 곧 무대",p:{lect:0.1},pd:"강의할 때마다 강의평가 +0.1",
   act:{n:"🎤 공개 특강 (1시간)",w:"강의동",at:b=>(G.LECTS||[]).includes(b),fx:()=>{G.skipMinutes(60);R.s.evalBonus=(R.s.evalBonus||0)+0.2;gr("study","spec:edu",{xp:30,rep:3,why:"강의"});return "복도까지 사람이 섰다. 강의평가 +0.2, 인맥 +3";}},cap:{CHA:3}}],
 staff:[
  {id:"desk",n:"민원 달인",t:"창구의 전설",d:"어떤 서류든 한 번에",p:{desk:1},pd:"민원 3건마다 인맥 +1",
   act:{n:"📋 서류 일괄 처리 (1시간)",w:"행정관",at:b=>b===G.ADMIN,fx:()=>{G.skipMinutes(60);R.cnt.desk+=3;R.cnt.deskOk+=3;gr("work","spec:desk",{xp:35,why:"민원"});return "밀린 서류 세 건을 정확하게 끝냈다. 민원 +3";}},cap:{CHA:3}},
  {id:"fac",n:"시설 장인",t:"캠퍼스 해결사",d:"고장 난 건 다 내 손으로",p:{fix:1,sta:0.08},pd:"시설 처리 때 경험치 +15, 체력 소모 −8%",
   act:{n:"🧰 순회 점검 (1시간)",w:"아무 건물",at:b=>!!b,fx:()=>{G.skipMinutes(60);R.cnt.fix=(R.cnt.fix||0)+1;gr("work","spec:fac",{xp:35,why:"시설"});return "새는 배관 하나를 미리 잡았다. 시설 처리 +1";}},cap:{STA:3}}],
 hiker:[
  {id:"keeper",n:"관악산 지킴이",t:"관악산 지킴이",d:"산을 아끼는 사람",p:{guide:1,luck:0.04},pd:"길 안내마다 인맥 +1, 운 +4%",
   act:{n:"🧹 등산로 정화 (40분)",w:"해발 150m 위 산길",ok:mountain,fx:()=>{G.skipMinutes(40);gr("explore","spec:keeper",{xp:35,rep:3,why:"탐험"});return "봉투 두 개를 채워 내려왔다. 인맥 +3";}},cap:{LUK:3}},
  {id:"rock",n:"바위 타기",t:"바위 위의 사람",d:"길이 없으면 바위로",p:{climb:0.25},pd:"오르막 기록 +25%",
   act:{n:"🧗 바위 오르기 (30분)",w:"해발 150m 위 산길",ok:mountain,fx:()=>{G.skipMinutes(30);R.climb=(R.climb||0)+80;A.st(-12);gr("explore","spec:rock",{xp:35,why:"탐험"});return "손끝이 하얗게 질렸다. 오르막 +80m, 체력 −12";}},cap:{STA:3}}],
 rider:[
  {id:"bolt",n:"속도왕",t:"관악 번개",d:"가장 빠른 배달",p:{sta:0.1},pd:"체력 소모 −10%",
   act:{n:"⚡ 번개 배달 한 건",w:"바깥 아무 곳",ok:outside,fx:()=>{G.skipMinutes(20);A.st(-10);gr("work","spec:bolt",{money:12000,xp:20,why:"배달"});return "공대 꼭대기까지 12분. +12,000원, 체력 −10";}},cap:{STA:3}},
  {id:"regular",n:"단골왕",t:"단골 부자",d:"부르면 나만 찾는다",p:{gig:0.12},pd:"알바 수입 +12%",
   act:{n:"🍜 단골 가게 순회 (40분)",w:"식당",at:b=>(G.FOODS||[]).includes(b),fx:()=>{G.skipMinutes(40);gr("work","spec:regular",{money:6000,rep:3,why:"배달"});return "사장님이 음료를 쥐여 줬다. +6,000원, 인맥 +3";}},cap:{CHA:3}}],
 cook:[
  {id:"taste",n:"손맛",t:"관악의 손맛",d:"한 번 먹으면 또 온다",p:{luck:0.04,met:1},pd:"사건 운 +4%, 처음 온 손님마다 인맥 +1",
   act:{n:"🍲 오늘의 특식 연구 (1시간)",w:"식당",at:b=>(G.FOODS||[]).includes(b),fx:()=>{G.skipMinutes(60);gr("work","spec:taste",{xp:35,rep:2,why:"신메뉴"});return "국물 맛이 한 단계 깊어졌다. 인맥 +2";}},cap:{CHA:3}},
  {id:"swift",n:"배식 번개",t:"배식 번개",d:"줄이 줄어드는 속도",p:{sta:0.1},pd:"체력 소모 −10%",
   act:{n:"🥢 재료 미리 손질 (40분)",w:"식당",at:b=>(G.FOODS||[]).includes(b),fx:()=>{G.skipMinutes(40);A.st(15);gr("work","spec:swift",{xp:30,why:"손질"});return "내일 아침이 편해졌다. 체력 +15";}},cap:{STA:3}}],
 _:[
  {id:"field",n:"현장파",t:"발로 뛰는 사람",d:"몸으로 부딪힌다",p:{sta:0.08},pd:"체력 소모 −8%",
   act:{n:"💪 몰아치기 (체력 +30)",w:"어디서나",ok:()=>true,fx:()=>{A.st(30);return "숨을 고르고 다시 달린다. 체력 +30";}},cap:{STA:3}},
  {id:"people",n:"사람파",t:"동네 인기인",d:"사람을 따라 다닌다",p:{luck:0.04,met:1},pd:"사건 운 +4%, 처음 만난 사람마다 인맥 +1",
   act:{n:"💬 동네 마실 (40분)",w:"바깥 아무 곳",ok:outside,fx:()=>{G.skipMinutes(40);gr("talk","spec:people",{xp:25,rep:2,why:"인맥"});A.st(5);return "모르는 사이였던 셋과 인사했다. 인맥 +2";}},cap:{CHA:3}}]};
const specsFor=role=>SPECS[role]||SPECS._;
const findSpec=(role,id)=>specsFor(role).find(s=>s.id===id)||SPECS._.find(s=>s.id===id)||null;
const specOf=()=>{const id=roleSpec();return id?findSpec(R.role,id):null;};

/* ───────── 명성 보너스 ───────── */
const RN={
 sta:{n:"덜 지치는 몸",e:"🦵",per:0.01,d:p=>`체력 소모 −${p}%`},
 luck:{n:"관악의 운",e:"🍀",per:0.005,d:p=>`사건 운 +${(p*0.5).toFixed(1)}%`},
 gig:{n:"일머리",e:"💼",per:0.01,d:p=>`알바 수입 +${p}%`},
 study:{n:"엉덩이 힘",e:"📚",per:0.01,d:p=>`공부 인정 +${p}%`},
 xp:{n:"관록",e:"🎓",per:0.005,d:p=>`경험치 +${(p*0.5).toFixed(1)}%`},
 morn:{n:"아침형 인간",e:"🌅",per:2,d:p=>`아침 체력 +${p*2}`}};
const RN_MAX=10;
/* 학기 유산: 학기마다 하나씩 */
const LEGACY={
 notes:{n:"선배의 노트",d:"공부 인정 +5%",b:{study:0.05}},legs:{n:"단련된 다리",d:"체력 소모 −4%",b:{sta:0.04}},
 friends:{n:"넓은 인맥",d:"사건 운 +2%",b:{luck:0.02}},thrift:{n:"알뜰한 손",d:"알바 수입 +5%",b:{gig:0.05}},
 veteran:{n:"관록의 학번",d:"경험치 +3%",b:{xp:0.03}}};
/* 상시 효과 합: 전직 + 명성 + 학기 유산 */
const EXB=[];
function bon(k){let v=0;for(const f of EXB){try{v+=+f(k)||0;}catch(_){}}const s=specOf();if(s&&s.p[k])v+=s.p[k];if(s&&Z.adv[R.role]&&JOBX[s.id]&&JOBX[s.id].p2[k])v+=JOBX[s.id].p2[k];if(s&&Z.adv3[R.role]&&JOBX[s.id]&&JOBX[s.id].p3&&JOBX[s.id].p3[k])v+=JOBX[s.id].p3[k];
  if(RN[k])v+=(Z.rn.a[k]||0)*RN[k].per;
  for(const id of Z.sem.legacy){const l=LEGACY[id];if(l&&l.b[k])v+=l.b[k];}return v;}
function capStat(k){const s=specOf();return s&&Z.adv[R.role]&&s.cap[k]?s.cap[k]+(Z.adv3[R.role]?2:0):0;}

/* ───────── 알림, 보상 ───────── */
function note(title,text,type,act){if(QUIET)return;try{if(window.Notify&&Notify.push){Notify.push({type:type||"reward",title,text:text||"",icon:"🏔️",priority:2,key:"peak:"+title,action:act||(()=>card())});return;}}catch(_){}G.toast(title+(text?", "+text:""));}
function gr(kind,target,o){const B=window.Balance;if(B&&B.grant)return B.grant(kind,target,o);const r={};if(o.xp){A.xp(o.xp,o.why||"");r.xp=o.xp;}if(o.money){G.P.pay+=o.money;r.money=o.money;}if(o.rep){G.P.rep+=o.rep;r.rep=o.rep;}return r;}
const cheat=()=>T(()=>!!(window.Cheat&&(Cheat.used||Cheat.free)),false);
const multi=()=>T(()=>!!(window.GwanakMode&&GwanakMode.isMulti()),false)||!!window.__mclock;
function title(t,set){if(!Z.titles.includes(t))Z.titles.push(t);if(set){T(()=>X._story.giveTitle(t));return;}
  T(()=>{const S=X._story.S;if(!S.titles.includes(t)){S.titles.push(t);note("🎖️ 칭호 획득: "+t,"칭호 고르기에서 바꿔 달 수 있어요");}});}

/* ───────── 명성 ───────── */
function gain(x){if(!R||!R.started||!(x>0)||R.lv<PEAK_LV)return 0;const rate=RN_RATE;const mul=1+0.1*Math.min(3,Z.sem.n-1);
  const add=x*rate*mul;addRn(add);return add;}
function addRn(n){Z.rn.pts+=n;let up=0;while(Z.rn.pts>=RN_NEED){Z.rn.pts-=RN_NEED;Z.rn.rank++;Z.rn.free++;up++;}
  if(up){const r=Z.rn.rank;note(`🌟 명성 ${r}등급`,`명성 점수 +${up}. 고학년 수첩에서 보너스를 고르세요`);
    for(let q=r-up+1;q<=r;q++){const tt={1:"이름이 알려지기 시작한",10:"관악의 얼굴",25:"관악의 기둥",50:"살아 있는 관악 전설",100:"관악 그 자체"}[q];if(tt)title(tt);}}
  return up;}
function alloc(k){if(!RN[k]||Z.rn.free<1||(Z.rn.a[k]||0)>=RN_MAX)return false;Z.rn.free--;Z.rn.a[k]=(Z.rn.a[k]||0)+1;return true;}

/* ───────── 주간 도전 ───────── */
const wkNo=()=>Math.floor(day()/7);
const metN=()=>G.npcs.reduce((a,n)=>a+(n.met?1:0),0);
const NONHUM=()=>R.role==="cat"||R.role==="duck"||R.role==="squirrel";
const NOSTUDY=()=>NONHUM()||R.role==="driver"||R.role==="hiker"||R.role==="rider"||R.role==="visitor";
const CH={
 study:{n:"도서관 공부 600분",e:"📚",goal:600,v:()=>+(R.cnt.study||0),ok:()=>!NOSTUDY()},
 walk:{n:"걸어서 15km",e:"🚶",goal:15000,v:()=>Z.walk,f:v=>(v/1000).toFixed(1)+"km"},
 climb:{n:"오르막 600m",e:"⛰️",goal:600,v:()=>+(R.climb||0)},
 wildw:{n:"야생 기싸움 5번 이기기",e:"🐾",goal:5,v:()=>Wild.S.win,ok:()=>!!(window.Wild&&Wild.S)},
 wildr:{n:"도감 새로 2종 싣기",e:"📸",goal:2,v:()=>Object.keys(Wild.S.reg||{}).length,ok:()=>!!(window.Wild&&Wild.S)},
 appt:{n:"약속 3번 지키기",e:"🤝",goal:3,v:()=>Grow.Z.apptOk,ok:()=>!!window.Grow&&!NONHUM()},
 gig:{n:"알바로 150,000원",e:"💼",goal:150000,v:()=>Gigs.S.total,ok:()=>!!(window.Gigs&&Gigs.S)&&!NONHUM(),f:v=>won(v)},
 board:{n:"의뢰 6건 끝내기",e:"📌",goal:6,v:()=>RPGLife.L().board.doneN,ok:()=>!!(window.RPGLife&&RPGLife.L)},
 raid:{n:"연쇄 보스 한 번 끝까지",e:"🔥",goal:1,v:()=>Z.raid.clears,ok:()=>!NONHUM()},
 exp:{n:"숨은 탐험 한 코스 완주",e:"🗺️",goal:1,v:()=>Object.values(Z.exp.clears).reduce((a,b)=>a+b,0)},
 events:{n:"사건 카드 8장",e:"🃏",goal:8,v:()=>R.log.length},
 cells:{n:"탐험 안개 30칸 걷어내기",e:"🌫️",goal:30,v:()=>Explore.S.cells.length,ok:()=>!!(window.Explore&&Explore.S&&Explore.S.cells)},
 wins:{n:"전투 6번 이기기",e:"⚔️",goal:6,v:()=>X._deep.D.wins,ok:()=>!!(X&&X._deep&&X._deep.D)},
 met:{n:"새 얼굴 10명",e:"👋",goal:10,v:()=>metN()},
 h_deep:{h:1,n:"고난도 지역 두 번 탐사 완주",e:"🕳️",goal:2,v:()=>Object.values(Z.deep.clears).reduce((a,b)=>a+b,0)},
 h_legend:{h:1,n:"연쇄 보스 전설 완주",e:"👑",goal:1,v:()=>Z.raid.legend||0,ok:()=>R.lv>=50&&!NONHUM()},
 h_hard:{h:1,n:"연쇄 보스 어려움 이상 두 번",e:"🔥",goal:2,v:()=>Z.raid.hard||0,ok:()=>!NONHUM()},
 h_study:{h:1,n:"도서관 공부 1,200분",e:"📚",goal:1200,v:()=>+(R.cnt.study||0),ok:()=>!NOSTUDY()},
 h_walk:{h:1,n:"걸어서 30km",e:"🚶",goal:30000,v:()=>Z.walk,f:v=>(v/1000).toFixed(1)+"km"},
 h_boss:{h:1,n:"지역 보스 셋 쓰러뜨리기",e:"🗡️",goal:3,v:()=>Z.deep.boss},
 h_climb:{h:1,n:"오르막 1,500m",e:"⛰️",goal:1500,v:()=>+(R.climb||0)}};
const chOk=id=>{const c=CH[id];return T(()=>(c.ok?c.ok():true)&&isFinite(+c.v()),false);};
const chVal=id=>T(()=>+CH[id].v()||0,0);
function rollWeek(){const w=wkNo();if(Z.wk.w===w)return;const salt=T(()=>Balance.state().salt,"")||"peak";
  const pool=Object.keys(CH).filter(chOk).sort((a,b)=>hash(salt+"|"+w+"|"+a)-hash(salt+"|"+w+"|"+b));const hard=hiLv()>=50;
  const ids=hard?pool.filter(k=>CH[k].h).slice(0,2).concat(pool.filter(k=>!CH[k].h).slice(0,1)):pool.filter(k=>!CH[k].h).slice(0,3);
  Z.wk={w,ids,base:{},done:{}};for(const id of Z.wk.ids)Z.wk.base[id]=chVal(id);lastCh={};}
const chProg=id=>Math.max(0,chVal(id)-(Z.wk.base[id]||0));
const hiLv=()=>Math.max(R.lv,T(()=>+window.__rpgid.meta.maxLv||0,0));
/* 신분증을 갈아 끼우면 R.cnt 같은 값이 통째로 바뀐다: 그 차이는 진행으로 치지 않는다 */
let lastCh={};
function chRebase(changed){for(const id of Z.wk.ids){const v=chVal(id);if(changed&&lastCh[id]!=null)Z.wk.base[id]=(Z.wk.base[id]||0)+(v-lastCh[id]);lastCh[id]=v;}}
function claimCheck(){if(!R.started||hiLv()<PEAK_LV)return 0;rollWeek();let n=0;
  for(const id of Z.wk.ids){if(Z.wk.done[id])continue;const c=CH[id];if(chProg(id)>=c.goal){Z.wk.done[id]=1;n++;Z.wkTotal++;Z.medals++;
    const hd=!!c.h;const r=gr("quest","peak:wk:"+id,{xp:hd?400:220,money:hd?40000:20000,why:"주간 도전"});addRn(hd?300:150);
    note(`🏅 주간 도전 달성: ${c.e} ${c.n}`,`경험치 +${r.xp||0}, +${(r.money||0).toLocaleString()}원, 명성 +${hd?300:150}, 도전 메달 +1`);}}
  if(n&&Z.wk.ids.length&&Z.wk.ids.every(id=>Z.wk.done[id])&&!Z.wk.all){Z.wk.all=1;Z.wkAll++;addRn(300);note("🏆 이번 주 도전 모두 달성","명성 +300");if(Z.wkAll>=4)title("한 주도 쉬지 않는");}
  return n;}

/* ───────── 기말 주간 연쇄 보스 ───────── */
const TIERS=[null,{n:"보통",hp:0.75,atk:1,lv:20},{n:"어려움",hp:1.05,atk:1.05,lv:28},{n:"악몽",hp:1.25,atk:1.1,lv:35},{n:"전설",hp:1.5,atk:1.15,lv:50}];
function tierOpen(t){if(t===1)return R.lv>=20;if(t===2)return R.lv>=28||Z.rn.rank>=5;if(t===3)return (R.lv>=35||Z.rn.rank>=15)&&Z.raid.tier>=2;if(t===4)return R.lv>=50&&Z.raid.tier>=3;return false;}
function raidFoes(t){const tb=TIERS[t],lv=R.lv,sem=1+0.08*Math.min(3,Z.sem.n-1);const BS=T(()=>X._.BOSSES,[])||[];
  const hpK=(1+0.1*(lv-1))*tb.hp*sem,atK=(1+0.02*lv)*tb.atk;
  const sc=(f,n)=>({n,hp:Math.round(f.hp*hpK),atk:[Math.round(f.atk[0]*atK),Math.round(f.atk[1]*atK)],moves:f.moves});
  const seat=BS.find(b=>b.id==="seatwar")||{hp:90,atk:[6,12],moves:["'5분만요' 메모를 붙였다","외투로 의자 두 개를 점령했다"]};
  const mine=BS.find(b=>b.role===R.role)||BS.find(b=>b.id==="midterm")||{hp:120,atk:[8,16],moves:["킬러 문항을 던졌다","남은 시간 10분을 외쳤다"]};
  const ai=T(()=>X._deep.BOSS,null)||{hp:180,atk:[10,17],moves:["'그 답은 틀렸습니다' 공격","과제 마감을 1시간 앞당겼다"]};
  const out=[sc(seat,"기말 주간 자리맡기 군단"),sc(mine,"기말판 "+(mine.n||"대마왕")),sc(ai,"채점 모드 AI 조교")];
  if(t>=4)out.push(sc({hp:220,atk:[12,19],moves:["결재란을 하나 더 그렸다","'원본 대조 필요' 도장을 찍었다","서류를 한 층 더 쌓았다"]},"무한 결재 서류 탑"));return out;}
let raidBusy=false;
function raid(t){t=t||1;if(!R.started||!tierOpen(t)){G.toast("아직 이 난이도는 열리지 않았어요");return false;}
  if(Z.raid.day===day()){G.toast("연쇄 보스는 게임 하루에 한 번. 내일 다시 오세요");return false;}
  const battle=T(()=>X._deep.battle,null);if(!battle){G.toast("전투 모듈이 아직 준비되지 않았어요");return false;}
  Z.raid.day=day();raidBusy=true;const foes=raidFoes(t);let i=0,turns=0;const tb=TIERS[t];
  const done=(win,fled)=>{raidBusy=false;const cleared=win?foes.length:i;const exam2=T(()=>RPGLife.semNow().id==="exam2",false)?1.5:1;
    const r=cleared?gr("battle","peak:raid:"+t,{xp:Math.round(70*t*cleared*exam2),money:Math.round(8000*t*cleared*exam2),why:"보스 격파"}):{};
    let extra="";if(win){Z.raid.clears++;Z.raid.tier=Math.max(Z.raid.tier,t);const k="t"+t;const best=Z.raid.best[k];
      if(best==null||turns<best){Z.raid.best[k]=turns;record("raid","연쇄 보스 "+tb.n,turns,"턴");extra+=` 새 기록 ${turns}턴!`;}
      if(Z.raid.wkClear!==wkNo()*10+t){Z.raid.wkClear=wkNo()*10+t;addRn(200*t);Z.medals++;extra+=` 이번 주 첫 완주: 명성 +${200*t}, 도전 메달 +1.`;}
      if(t>=2)Z.raid.hard=(Z.raid.hard||0)+1;if(t>=4){Z.raid.legend=(Z.raid.legend||0)+1;title("전설의 기말 생존자");}
      if(t===3)title("기말을 이긴 사람");}
    else if(!fled)G.P.st=Math.max(G.P.st,15);
    G.cardOpen(win?"🔥 연쇄 보스 완주!":"연쇄 보스 끝",`${tb.n}, ${cleared}/${foes.length} 격파, ${turns}턴`,`<p>${win?"셋째 보스가 무너졌다. 열람실에 불이 하나둘 꺼진다.":fled?"오늘은 여기까지. 숨을 고르고 내일 다시.":"쓰러졌다. 체력 15로 정신을 차렸다."}</p><p class="note">경험치 +${r.xp||0}, +${(r.money||0).toLocaleString()}원${exam2>1?" (기말 주간 1.5배)":""}.${E(extra)}</p>`);
    G.act("확인",G.closeCard,true);};
  const next=()=>{const f=foes[i];battle([f],{title:`🔥 기말 주간 연쇄 보스 ${i+1}/${foes.length}`,sub:tb.n,onEnd:(win,fled,B)=>{turns+=(B&&B.turn||0)+1;if(!win)return done(false,fled);i++;
    if(i>=foes.length)return done(true);
    G.cardOpen("숨 고르기",`${i}/${foes.length} 격파, 체력 ${Math.round(G.P.st)}`,`<p>${i===1?"자리맡기 메모가 흩어졌다. 복도 끝에서 시험지 넘기는 소리.":"마지막 문이 열린다. 서버실의 팬 소리가 커진다."}</p><p class="note">다음 보스: ${E(foes[i].n)} (${foes[i].hp})</p>`);
    G.act("물 한 모금 마시고 다음으로 (체력 +40)",()=>{A.st(40);next();},true);G.act("여기서 멈춘다 (지금까지 보상)",()=>done(false,true));}});};
  G.cardOpen("🔥 기말 주간 연쇄 보스",tb.n,`<p>열람실 불이 꺼지지 않는 기말 주간. 보스 셋이 차례로 나온다. 사이사이 한 번씩 숨을 고를 수 있다.</p><p class="note">${foes.map(f=>E(f.n)+" "+f.hp).join(", ")}</p>`);
  G.act("시작",next,true);G.act("나중에",()=>{raidBusy=false;Z.raid.day=-1;G.closeCard();});return true;}

/* ───────── 숨은 탐험 (게임 시간 기록) ───────── */
const near=(p,r)=>{const P=G.P;if(p.b&&P.inside===p.b)return true;return !P.inside&&Math.hypot(P.x-p.c[0],P.z-p.c[1])<(r||p.r||22);};
const bPt=(b,label)=>b?{c:b.c,b,label:label||b.label||b.name,r:30}:null;
const poi=(re,label)=>{const p=T(()=>G.poiBy(re),null);return p?{c:p.c,label,r:22}:null;};
function topPt(){if(topPt.c)return topPt.c;const height=window.MountainTerrain?.checkpointHeight||G.hAt;
  const [X0,Z0,X1,Z1]=G.D.bounds;let best=null;for(let x=X0+40;x<X1-40;x+=20)for(let z=Z0+40;z<Z1-40;z+=20){const e=height(x,z);if(!best||e>best[2])best=[x,z,e];}
  topPt.c={c:[best[0],best[1]],label:"연주대 방향 능선 최고 지점",r:24};return topPt.c;}
const EXPS={
 night:{n:"야간 능선 종주",e:"🌙",d:"밤 8시에서 새벽 2시 사이에 출발. 산 쉼터 셋을 지나 능선 최고 지점까지, 걸어서만.",lim:150,
   when:()=>{const h=H();return h>=20||h<2;},pts:()=>[poi(/^약수정$/,"약수정 쉼터"),poi(/^파고다쉼터$/,"파고다쉼터"),poi(/제4야영장/,"관악산 제4야영장"),topPt()]},
 dawn:{n:"새벽 캠퍼스 종단",e:"🌅",d:"새벽 4시에서 6시 반 사이에 출발. 정문에서 중앙도서관, 공대 끝을 지나 기숙사까지.",lim:80,
   when:()=>{const h=H();return h>=4&&h<6.5;},pts:()=>[{c:G.GATE,label:"정문",r:30},bPt(G.LIB,"중앙도서관"),bPt(G.BYDONG.get("301")||G.BYDONG.get(301),"301동"),bPt((G.DORMS||[])[0],"기숙사")]},
 loop:{n:"순환도로 한 바퀴",e:"🔁",d:"언제든. 순환도로 정류장 여섯 곳을 차례로, 걸어서.",lim:100,when:()=>true,
   pts:()=>{const S=G.STOPS||[];if(S.length<6)return [];const k=S.length/6;return [0,1,2,3,4,5].map(i=>{const s=S[Math.floor(i*k)];return {c:s.c,label:s.name+" 정류장",r:18};});}},
 vista:{n:"전망 포인트 순례",e:"🔭",d:"낮(7~18시)에 출발. 캠퍼스 높은 자리 넷을 도는 길.",lim:160,when:()=>{const h=H();return h>=7&&h<18;},
   pts:()=>{const V=T(()=>Explore.VISTA,[])||[];return V.slice(0,4).map(v=>({c:v.c,label:v.name,r:20}));}}};
function expPts(id){const e=EXPS[id];const p=T(()=>e.pts(),[])||[];return p.every(Boolean)&&p.length>=3?p:null;}
const banned=()=>{const P=G.P;return !!(P.riding||T(()=>Vehicles.driving(),false)||T(()=>Taxi.riding(),false));};
function expStart(id){const e=EXPS[id];if(!e||!R.started)return false;if(R.lv<PEAK_LV){G.toast(`Lv ${PEAK_LV}부터 열려요`);return false;}
  if(Z.exp.run){G.toast("이미 탐험 중이에요");return false;}if(!e.when()){G.toast("지금은 출발할 수 없는 시간이에요");return false;}if(banned()){G.toast("탈것에서 내린 뒤 걸어서 출발하세요");return false;}
  const pts=expPts(id);if(!pts){G.toast("이 코스는 지금 지도에서 찾을 수 없어요");return false;}
  Z.exp.run={id,i:0,t0:G.t,lim:e.lim};note(`${e.e} ${e.n} 출발`,`첫 지점: ${pts[0].label}. 제한 ${e.lim}분(게임 시간), 걸어서만`,"quest");return true;}
function expTick(){const run=Z.exp.run;if(!run)return;const e=EXPS[run.id],pts=expPts(run.id);if(!e||!pts){Z.exp.run=null;return;}
  const el=G.t-run.t0;
  if(banned()){Z.exp.run=null;note(`${e.e} ${e.n} 실패`,"탈것을 탔다. 이 코스는 걸어서만","system");return;}
  if(el>run.lim){Z.exp.run=null;note(`${e.e} ${e.n} 시간 초과`,`${run.lim}분 안에 끝내지 못했다. 다시 도전해 보세요`,"system");return;}
  const p=pts[run.i];if(!near(p))return;run.i++;
  if(run.i<pts.length){note(`${e.e} ${run.i}/${pts.length} ${p.label}`,`다음: ${pts[run.i].label}, ${Math.round(el)}분 지남`,"quest");return;}
  Z.exp.run=null;const mins=Math.round(el*10)/10;const first=!Z.exp.clears[run.id];Z.exp.clears[run.id]=(Z.exp.clears[run.id]||0)+1;
  const best=Z.exp.best[run.id];const nb=best==null||mins<best;if(nb){Z.exp.best[run.id]=mins;record("exp",e.n,mins,"분");}
  const r=gr("explore","peak:exp:"+run.id,{xp:first?300:120,money:first?15000:5000,why:"탐험"});if(first)addRn(250);
  if(Object.keys(EXPS).every(k=>Z.exp.clears[k]))title("관악의 모든 길을 걸은");
  note(`${e.e} ${e.n} 완주! ${mins}분`,`${nb?"새 기록! ":""}경험치 +${r.xp||0}${first?", 명성 +250":""}`);}

/* ───────── 전직 (1차 Lv 10, 2차 Lv 25) ─────────
   1차 전직 = 위 SPECS의 갈래. 전직 시험(2단계)을 끝내면 전직식: 칭호, 차림 변화, 상시 효과와 전문 기술.
   2차 전직 = 갈래마다 상위 직업 하나. 시험 3단계 뒤 전직식: 칭호, 차림, 추가 상시 효과 p2와 능력치 cap.
   시험 단계 k: go(그 자리에 가기), do(그 자리 건물 카드에서 과제 버튼), cnt(값을 goal만큼 더 올리기). */
const bld=d=>T(()=>G.BYDONG.get(String(d))||G.BYDONG.get(+d),null);
const tgP={lib:()=>G.LIB,su:()=>G.SU,admin:()=>G.ADMIN,lab:()=>R.lab||(G.LABS||[])[0],office:()=>R.office||(G.LECTS||[])[0],
  lect:()=>({pred:b=>(G.LECTS||[]).includes(b),label:"강의동 아무 곳"}),food:()=>({pred:b=>(G.FOODS||[]).includes(b),label:"식당 아무 곳"}),
  any:()=>({pred:b=>!!b,label:"건물 아무 곳"}),eng:()=>bld(301)||G.LIB,kyu:()=>bld(103)||G.LIB,dorm:()=>(G.DORMS||[])[0],
  gate:()=>({c:G.GATE,label:"정문",r:30,point:true}),budle:()=>T(()=>{const a=G.BUDLE.p;return {c:[a.reduce((s,q)=>s+q[0],0)/a.length,a.reduce((s,q)=>s+q[1],0)/a.length],label:"버들골",r:60,point:true};},null)||({c:G.GATE,label:"정문",r:30,point:true}),
  yaksu:()=>{const p=poi(/^약수정$/,"약수정 쉼터");return p&&{...p,point:true};},pagoda:()=>{const p=poi(/^파고다쉼터$/,"파고다쉼터");return p&&{...p,point:true};},
  camp:()=>{const p=poi(/제4야영장/,"관악산 제4야영장");return p&&{...p,point:true};},top:()=>({...topPt(),point:true})};
const cV={study:()=>+(R.cnt.study||0),paper:()=>+(R.s.paper||0),prop:()=>+(R.s.prop||0),met:()=>metN(),gig:()=>T(()=>Gigs.S.total,0)||0,lect:()=>+(R.cnt.lect||0),
  desk:()=>+(R.cnt.desk||0),fix:()=>+(R.cnt.fix||0),guide:()=>+(R.cnt.guide||0),climb:()=>+(R.climb||0),walk:()=>Z.walk,serve:()=>T(()=>RPGLife.L().cook.serve,0)||0};
const go=(at,d)=>({k:"go",at,d}),cnt=(c,goal,d)=>({k:"cnt",c,goal,d}),dd=(at,d,fx)=>({k:"do",at,d,fx});
const task=(m,txt)=>()=>{G.skipMinutes(m);A.st(-6);return txt;};
const JOBX={
 ace:{q1:[cnt("study",90,"중앙도서관에서 90분 공부"),dd("lect","강의동에서 질문 노트 제출",task(30,"교수님이 노트 끝에 '좋은 질문'이라고 적어 주셨다."))],
  n2:"조기 졸업 후보",t2:"조기 졸업 후보",p2:{study:0.1},o1:{hand:"book"},o2:{hat:"gradcap"},
  q2:[cnt("study",300,"한 학기치 공부 300분"),go("kyu","규장각에서 옛 책 열람"),dd("lib","중앙도서관에서 졸업 논술 모의시험",task(90,"마지막 줄까지 썼다. 손목이 얼얼하다."))]},
 hub:{q1:[cnt("met",5,"새 얼굴 5명 만나기"),dd("su","학생회관에서 동아리 연합 회의",task(40,"회의록에 내 이름이 세 번 나왔다."))],
  n2:"축제 기획단장",t2:"축제 기획단장",p2:{luck:0.03},o1:{neck:"lanyard"},o2:{hand:"megaphone"},
  q2:[cnt("met",10,"새 얼굴 10명 더"),go("budle","버들골 잔디에서 번개 모임"),dd("su","학생회관에서 축제 기획안 발표",task(60,"박수가 길었다. 예산은 짧았다."))]},
 lab:{q1:[cnt("paper",10,"논문 진척 10%"),dd("lab","연구실에서 실험 노트 정리",task(40,"반년치 노트에 색인이 생겼다."))],
  n2:"박사후 연구원 후보",t2:"포닥 후보",p2:{paper:0.15},o1:{fit:"labcoat"},o2:{face:"roundglass"},
  q2:[cnt("paper",25,"논문 진척 25% 더"),go("lib","중앙도서관에서 학술 자료 검색"),dd("eng","공대 세미나실에서 공개 발표",task(60,"질문 세 개를 모두 받아냈다."))]},
 ind:{q1:[cnt("gig",50000,"일해서 50,000원 벌기"),dd("lab","연구실에서 기업 회의 자료 준비",task(40,"슬라이드 마지막 장에 회사 로고가 들어갔다."))],
  n2:"창업 연구원",t2:"실험실 창업가",p2:{gig:0.1},o1:{fit:"blazer"},o2:{hand:"laptop"},
  q2:[cnt("gig",150000,"일해서 150,000원 더"),go("eng","공대에서 시제품 시연"),dd("admin","행정관에 산학 계약서 제출",task(40,"도장 여섯 개를 받았다."))]},
 res:{q1:[cnt("paper",10,"논문 진척 10%"),dd("office","연구실에서 연구 계획서 정리",task(40,"다음 3년이 표 한 장에 들어갔다."))],
  n2:"연구소장",t2:"연구소장",p2:{prop:0.15},o1:{face:"roundglass"},o2:{neck:"necktie"},
  q2:[cnt("prop",40,"제안서 40% 더"),go("lib","중앙도서관에서 선행 연구 정리"),dd("admin","행정관에서 연구소 설립 심사",task(60,"심사위원들이 고개를 끄덕였다."))]},
 edu:{q1:[cnt("lect",2,"강의 2번 하기"),dd("lect","강의동에서 강의 자료 공개",task(30,"수강생 게시판에 감사 글이 올라왔다."))],
  n2:"올해의 명강의 교수",t2:"올해의 명강의",p2:{lect:0.1},o1:{neck:"necktie"},o2:{neck:"medal"},
  q2:[cnt("lect",5,"강의 5번 더"),go("su","학생회관에서 학생 간담회"),dd("lect","강의동에서 공개 특강 리허설",task(60,"빈 강의실에서 혼자 박수를 쳤다."))]},
 desk:{q1:[cnt("desk",10,"민원 10건 처리"),dd("admin","행정관에서 규정집 개정안 검토",task(40,"모순되는 조항 두 개를 찾아냈다."))],
  n2:"행정의 달인",t2:"행정의 달인",p2:{luck:0.03},o1:{neck:"lanyard"},o2:{hand:"folder"},
  q2:[cnt("desk",25,"민원 25건 더"),go("su","학생회관에서 현장 상담"),dd("admin","행정관에서 창구 매뉴얼 작성",task(60,"신규 직원이 읽고 바로 따라 했다."))]},
 fac:{q1:[cnt("fix",3,"시설 고장 3건 처리"),dd("any","아무 건물에서 배전반 점검",task(40,"차단기 하나가 미리 나갔다. 다행히 지금."))],
  n2:"시설 총괄",t2:"시설 총괄",p2:{sta:0.05},o1:{hat:"hardhat"},o2:{neck:"whistle"},
  q2:[cnt("fix",8,"시설 고장 8건 더"),go("eng","공대 기계실 순회"),dd("admin","행정관에 시설 보고서 제출",task(40,"보고서가 내년 예산안에 그대로 실렸다."))]},
 keeper:{q1:[go("yaksu","약수정 쉼터까지 오르기"),cnt("guide",2,"길 안내 2번")],
  n2:"관악산 숲 해설가",t2:"숲 해설가",p2:{luck:0.03},o1:{hat:"hikerhat"},o2:{neck:"whistle"},
  q2:[go("pagoda","파고다쉼터 들르기"),go("camp","제4야영장 둘러보기"),cnt("climb",400,"오르막 400m")]},
 rock:{q1:[cnt("climb",200,"오르막 200m"),go("top","능선 최고 지점")],
  n2:"암벽 등반 리더",t2:"바위의 대장",p2:{climb:0.15},o1:{back:"bigpack"},o2:{hand:"poles"},
  q2:[cnt("climb",600,"오르막 600m 더"),go("camp","제4야영장에서 장비 점검"),go("top","능선 최고 지점에 다시")]},
 bolt:{q1:[cnt("walk",3000,"3km 달리기"),go("gate","정문 찍고 오기")],
  n2:"관악 퀵 레전드",t2:"퀵 레전드",p2:{sta:0.05},o1:{hat:"helmet"},o2:{fx:"fxstar"},
  q2:[cnt("walk",10000,"10km 더"),go("eng","공대 꼭대기 배달"),go("dorm","기숙사 배달")]},
 regular:{q1:[cnt("gig",30000,"일해서 30,000원"),dd("food","식당에서 단골 인사",task(30,"사장님이 내 이름을 외웠다."))],
  n2:"배달 동네 대장",t2:"동네 대장",p2:{gig:0.08},o1:{back:"bag"},o2:{hand:"shopbag"},
  q2:[cnt("gig",120000,"일해서 120,000원 더"),go("su","학생회관 단골 모임"),dd("food","식당에서 단골 장부 정리",task(40,"단골이 마흔 명이 넘었다."))]},
 taste:{q1:[cnt("serve",20,"20명 배식"),dd("food","식당에서 신메뉴 시식회",task(40,"남긴 사람이 한 명도 없었다."))],
  n2:"학식 총괄 셰프",t2:"총괄 셰프",p2:{luck:0.03},o1:{hat:"chefcap"},o2:{neck:"medal"},
  q2:[cnt("serve",60,"60명 더 배식"),go("su","학생회관 식당 견학"),dd("food","식당에서 한 주 식단 짜기",task(60,"영양사님이 그대로 쓰겠다고 했다."))]},
 swift:{q1:[cnt("serve",20,"20명 배식"),dd("food","식당에서 배식 동선 다시 짜기",task(30,"줄이 1분 빨라졌다."))],
  n2:"배식 지휘관",t2:"배식 지휘관",p2:{sta:0.05},o1:{fit:"apron"},o2:{neck:"whistle"},
  q2:[cnt("serve",60,"60명 더 배식"),go("dorm","기숙사 식당 지원"),dd("food","식당에서 러시 훈련",task(40,"신입이 국자를 제대로 잡았다."))]},
 field:{q1:[cnt("walk",3000,"3km 걷기"),cnt("climb",100,"오르막 100m")],
  n2:"현장 반장",t2:"현장 반장",p2:{sta:0.05},o1:{fit:"track"},o2:{hat:"cap"},
  q2:[cnt("walk",10000,"10km 더"),cnt("climb",300,"오르막 300m 더"),go("gate","정문에서 마무리")]},
 people:{q1:[cnt("met",5,"새 얼굴 5명"),go("su","학생회관 들르기")],
  n2:"동네 대표",t2:"동네 대표",p2:{luck:0.03},o1:{hand:"coffee"},o2:{neck:"scarf"},
  q2:[cnt("met",12,"새 얼굴 12명 더"),go("budle","버들골에서 모임"),dd("su","학생회관에서 동네 회의",task(40,"안건 세 개가 다 통과됐다."))]}};
const advOf=()=>R&&R.started&&!!Z.adv[R.role]&&!!specOf();
const jobName=()=>{const s=specOf();if(!s)return null;return Z.adv3[R.role]&&JOBX[s.id].n3?JOBX[s.id].n3:advOf()?JOBX[s.id].n2:s.n;};
const jn=(st,id)=>st===1?(findSpec(R.role,id)||{n:id}).n:st===2?JOBX[id].n2:JOBX[id].n3;
const tgOf=st=>T(()=>tgP[st.at](),null);
function atTg(tg){if(!tg)return false;const P=G.P;if(tg.pred)return (!!P.inside&&tg.pred(P.inside))||(!P.inside&&(G.NAMED||G.B||[]).some(b=>!b.collapsed&&tg.pred(b)&&Math.hypot(P.x-b.c[0],P.z-b.c[1])<30));if(!tg.point&&(G.B||[]).includes(tg))return P.inside===tg||(!P.inside&&Math.hypot(P.x-tg.c[0],P.z-tg.c[1])<30);return near(tg,tg.r);}
const tgLabel=tg=>tg?(tg.label||tg.name||""):"";
function jqStart(stage,id){const s=findSpec(R.role,id);if(!s)return false;const q=JOBX[id]["q"+stage];Z.jq[R.role]={stage,id,i:0,base:null};jqBase();
  note(`📜 ${stage}차 전직 시험: ${jn(stage,id)}`,`${q.length}단계. 첫 과제: ${q[0].d}`,"quest");return true;}
function jqBase(){const j=Z.jq[R.role];if(!j)return;const st=JOBX[j.id]["q"+j.stage][j.i];j.base=st&&st.k==="cnt"?T(()=>cV[st.c](),0):null;}
function jqStep(){const j=Z.jq[R.role];return j?JOBX[j.id]["q"+j.stage][j.i]:null;}
function jqProg(){const j=Z.jq[R.role],st=jqStep();if(!st||st.k!=="cnt")return 0;return Math.max(0,T(()=>cV[st.c](),0)-(j.base||0));}
function jqAdvance(){const j=Z.jq[R.role];const q=JOBX[j.id]["q"+j.stage];j.i++;if(j.i>=q.length){Z.jq[R.role]=null;if(QUIET)ceremonyApply(j.stage,j.id);else R.queue.push(()=>ceremony(j.stage,j.id));return;}
  jqBase();note(`📜 전직 시험 ${j.i}/${q.length} 통과`,`다음: ${q[j.i].d}`,"quest");}
function jqTick(){const st=jqStep();if(!st)return;if(st.k==="cnt"&&jqProg()>=st.goal)jqAdvance();else if(st.k==="go"&&atTg(tgOf(st)))jqAdvance();}
function ceremonyApply(stage,id){const s=findSpec(R.role,id),x=JOBX[id];if(stage===1){const was=Z.spec[R.role];Z.spec[R.role]=id;if(was!==id)Z.adv[R.role]=0;title(s.t,true);}
  else if(stage===2){Z.adv[R.role]=1;title(x.t2,true);}else{Z.adv3[R.role]=1;title(x.t3,true);}
  const o=x["o"+stage]||{};const prev={};const C=window.Custom;if(C&&C.set&&C.S){for(const k in o){prev[k]=C.S[k];T(()=>C.set(k,o[k]));}}
  gr("quest","peak:job"+stage+":"+id,{xp:[0,200,400,600][stage],why:"전직 퀘스트"});if(stage>=2)addRn(stage===2?300:600);return prev;}
function ceremony(stage,id){const s=findSpec(R.role,id),x=JOBX[id];const ro=T(()=>A.roleOf(),{icon:"",name:""});
  const prev=ceremonyApply(stage,id);const nm=jn(stage,id);const changed=Object.keys(prev).filter(k=>T(()=>Custom.S[k],null)!==prev[k]);
  try{window.__audio&&__audio.play("levelup");}catch(_){}G.post("관악당봇",`${ro.name} 한 명이 '${nm}'(으)로 전직했습니다`);
  const ab=stage===3?`추가 상시: ${Object.entries(x.p3).map(([k,v])=>PK[k]+(v<1?" +"+Math.round(v*100)+"%":" +"+v)).join(", ")}<br>능력치 +2 더`:stage===1?`상시: ${s.pd}<br>전문 기술(하루 한 번): ${E(s.act.n)}, ${E(s.act.w)}`:`추가 상시: ${Object.entries(x.p2).map(([k,v])=>PK[k]+" +"+Math.round(v*100)+"%").join(", ")}<br>능력치: ${Object.entries(s.cap).map(([k,v])=>({INT:"지능",STA:"체력",CHA:"매력",LUK:"운"})[k]+" +"+v).join(", ")}`;
  G.cardOpen(`🎖️ ${stage}차 전직식`,`${ro.icon} ${ro.name} → ${nm}`,`<p>${stage===3?"정문부터 본관까지 사람들이 줄지어 박수를 친다. 오늘의 주인공은 당신이다.":stage===1?"시험지를 걷어 간 선배가 어깨를 툭 친다. \"이제 너도 이쪽 사람이네.\"":"강당 맨 앞줄에 이름표가 붙어 있다. 박수 소리 사이로 이름이 불린다."}</p><p><b>칭호 「${E(stage===1?s.t:stage===2?x.t2:x.t3)}」</b></p><p class="note">${ab}</p>${changed.length?`<p class="note">차림이 바뀌었다(꾸미기에서 언제든 되돌릴 수 있다).</p>`:""}`);
  if(changed.length)G.act("차림은 원래대로",()=>{for(const k of changed)T(()=>Custom.set(k,prev[k]));G.closeCard();});G.act("고맙습니다",G.closeCard,true);}
const PK={xp:"경험치",met:"새 얼굴 인맥",study:"공부 인정",paper:"논문",prop:"제안서",climb:"오르막",gig:"알바 수입",sta:"체력 아끼기",luck:"사건 운",lect:"강의평가"};
/* 진로 전직: 다른 신분으로 갈아타며 Lv 10에서 시작(1차 전직 바로 가능) */
const CAREER=[{from:"student",to:"grad",n:"대학원 진학"},{from:"grad",to:"prof",n:"교수 임용"},{from:"hiker",to:"guard",n:"캠퍼스 지킴이 특채"},{from:"rider",to:"driver",n:"셔틀 기사 채용"},{from:"gosi",to:"alum",n:"합격하고 동문으로"},{from:"exchange",to:"grad",n:"관악 대학원 진학"}];
const lvOfId=id=>R.started&&R.role===id?R.lv:T(()=>window.__rpgid.wallet[id].lv,0)||0;
const careerOk=c=>R.started&&R.role===c.from&&!!Z.spec[c.from]&&(Z.adv[c.from]||R.lv>=20||T(()=>window.Academia.careerPass(c.to),false))&&!Z.career[c.to]&&!!T(()=>A.ROLES[c.to],null);
function career(c){if(!careerOk(c))return false;const tl=lvOfId(c.to);const J=window.__rpgid;
  if(tl>=10){Z.career[c.to]={lv:10,done:true};addRn(300);note(`🛤️ ${c.n}`,"이미 그 신분증이 있어 명성 +300으로 대신");return true;}
  Z.career[c.to]={lv:10,done:false};T(()=>J.unlocked.add(c.to));title(`${c.n}의 길`);
  if(!QUIET){const ro=A.ROLES[c.to];G.cardOpen(`🛤️ 진로 전직: ${c.n}`,`${ro.icon} ${ro.name} 신분증 발급`,`<p>쌓아 온 경험이 새 자리로 이어진다. 새 신분증은 Lv 10에서 시작해 바로 1차 전직을 할 수 있다. 지금 신분증도 그대로 남는다.</p>`);
    G.act("지갑 열기",()=>T(()=>RPGJobs.wallet()),true);G.act("나중에",G.closeCard);}
  return true;}
function careerTick(){const c=Z.career[R.role];if(c&&!c.done){if(R.lv<c.lv){R.lv=c.lv;R.xp=0;}c.done=true;note("🛤️ 진로 전직 완료",`Lv ${c.lv}에서 시작. 고학년 수첩에서 1차 전직을 고르세요`);}}

/* ───────── 3차 전직 (Lv 40) ─────────
   갈래마다 최종 직업. 이름은 모두 가상의 칭호다(실존 인물, 실제 상 이름 없음). p3 상시 효과, 능력치 +2 더, 칭호, 차림 */
const J3={
 ace:["관악 최우등 졸업생","전설의 수석",{study:0.1,xp:0.02},{fx:"fxbook"},[cnt("study",600,"한 학기치 공부 600분 더"),go("kyu","규장각에서 고문헌 해제 쓰기"),dd("lib","중앙도서관 지하 서고에서 졸업 논문 마무리",task(120,"마지막 각주를 달았다. 새벽 세 시였다."))]],
 hub:["관악 축제의 아이콘","축제의 얼굴",{luck:0.03,met:1},{fx:"fxheart"},[cnt("met",15,"새 얼굴 15명 더"),go("budle","버들골에서 밤 축제 사전 답사"),dd("su","학생회관에서 연합축제 총괄 회의",task(90,"부스 마흔 개의 자리가 정해졌다."))]],
 lab:["노벨 후보설 연구자","노벨 후보설의 주인공",{paper:0.2},{fx:"fxstar"},[cnt("paper",40,"논문 진척 40% 더"),go("eng","공대 심야 실험실 점검"),dd("lib","중앙도서관에서 평생 연구 계획 발표",task(120,"질의응답이 한 시간 넘게 이어졌다."))]],
 ind:["관악 밸리 창업가","관악 밸리의 별",{gig:0.12},{hand:"laptop"},[cnt("gig",300000,"일해서 300,000원 더"),go("gate","정문 밖 투자자 미팅"),dd("admin","행정관에서 기술 이전 계약",task(90,"계약서에 연구실 이름이 먼저 적혔다."))]],
 res:["학장 후보","학장 후보",{prop:0.15,paper:0.1},{neck:"bowtie"},[cnt("prop",60,"제안서 60% 더"),go("kyu","규장각에서 학교 역사 자료 열람"),dd("admin","행정관에서 단과대 발전 계획 발표",task(120,"박수가 회의실 밖까지 들렸다."))]],
 edu:["명예교수 추대 후보","명예교수 후보",{lect:0.15,luck:0.02},{neck:"medal"},[cnt("lect",8,"강의 8번 더"),go("su","학생회관 졸업생 간담회"),dd("lect","강의동에서 마지막 강의 리허설",task(90,"칠판 가득 첫 강의 때 쓴 문장을 다시 적었다."))]],
 desk:["행정의 전설","행정의 전설",{luck:0.04},{hand:"folder"},[cnt("desk",40,"민원 40건 더"),go("kyu","규장각에서 옛 공문서 보존 작업"),dd("admin","행정관에서 규정 전면 개정",task(120,"규정집이 절반 두께가 됐다."))]],
 fac:["캠퍼스 총감독","캠퍼스 총감독",{sta:0.06},{hat:"hardhat"},[cnt("fix",15,"시설 고장 15건 더"),go("eng","공대 기계실 심야 점검"),dd("admin","행정관에 10년 시설 계획 제출",task(90,"건물마다 수명이 표 한 장에 정리됐다."))]],
 keeper:["관악산 산신령급 산악인","산신령급 산악인",{luck:0.04,climb:0.1},{fx:"halo"},[cnt("climb",1000,"오르막 1,000m 더"),go("top","한밤 능선 최고 지점"),go("yaksu","새벽 약수정에서 하산 안내")]],
 rock:["관악 바위의 전설","바위의 전설",{climb:0.2},{back:"bigpack"},[cnt("climb",1500,"오르막 1,500m 더"),go("top","능선 최고 지점에 세 번째로"),go("camp","제4야영장에서 후배 지도")]],
 bolt:["관악 바람의 배달왕","바람의 배달왕",{sta:0.06},{fx:"fxfire"},[cnt("walk",20000,"20km 더"),go("top","산꼭대기 배달 한 건"),go("gate","정문까지 질주")]],
 regular:["관악 골목 대장","골목 대장",{gig:0.1,luck:0.02},{hand:"shopbag"},[cnt("gig",250000,"일해서 250,000원 더"),go("dorm","기숙사 단골 모임"),dd("food","식당에서 골목 지도 완성",task(60,"단골 가게 지도가 벽에 붙었다."))]],
 taste:["관악 학식의 명장","학식의 명장",{luck:0.04},{hat:"chefcap"},[cnt("serve",120,"120명 더 배식"),go("dorm","기숙사 식당 비법 전수"),dd("food","식당에서 전설의 국물 완성",task(120,"국자를 내려놓자 박수가 터졌다."))]],
 swift:["배식의 신","배식의 신",{sta:0.06},{fit:"apron"},[cnt("serve",120,"120명 더 배식"),go("su","학생회관 점심 러시 지원"),dd("food","식당에서 1분 배식 신기록",task(60,"초시계가 59초에서 멈췄다."))]],
 field:["관악 현장의 전설","현장의 전설",{sta:0.06},{hat:"cap"},[cnt("walk",20000,"20km 더"),cnt("climb",600,"오르막 600m 더"),go("top","능선 최고 지점")]],
 people:["관악의 이장님","관악의 이장님",{luck:0.04,met:1},{neck:"scarf"},[cnt("met",20,"새 얼굴 20명 더"),go("budle","버들골 마을 잔치"),dd("su","학생회관에서 관악 주민 대회",task(90,"안건마다 박수로 통과됐다."))]]};
for(const id in J3){const [n3,t3,p3,o3,q3]=J3[id];Object.assign(JOBX[id],{n3,t3,p3,o3,q3});}
const adv3=()=>R&&R.started&&!!Z.adv3[R.role]&&!!specOf();

/* ───────── 레벨 구간 (상한 없음) ───────── */
const BANDS=[[40,"관악의 고수","3차 전직, 관악산 정상 야간 지역"],[50,"반백의 관악인","지하 서고 깊은 층, 연쇄 보스 전설 난이도, 고레벨 주간 도전"],[60,"관악 육십 계단","옛 시설 유적"],[75,"구름 위의 관악인","심층 지역 전설 모드"],[100,"관악의 백","백 번째 계단 기념식, 금빛 백 도장"]];
function bandCheck(){for(const [lv,t] of BANDS)if(R.lv>=lv&&!Z.titles.includes(t)){title(t);if(lv===100&&!QUIET)R.queue.push(()=>{G.cardOpen("🏛️ 백 번째 계단","Lv 100",`<p>정문에서 연주대 방향 능선까지, 계단을 세다 포기한 지 오래다. 오늘 관악은 당신을 '관악의 백'이라 부른다.</p>`);G.act("계속",G.closeCard,true);});}}

/* ───────── 고난도 지역: 층을 내려가는 탐사 ─────────
   하루 한 번 지역마다. 층마다 문 셋(전투, 보물, 쉼터, 사건), 마지막 층에 지역 보스. Lv 75부터 전설 모드(층 두 배, 적 1.5배) */
const RG={
 summit:{n:"관악산 정상 야간 능선",e:"🌙",lv:40,fl:5,w:"밤 8시에서 새벽 4시, 능선 최고 지점 근처",ok:()=>{const h=H(),t=topPt();return (h>=20||h<4)&&!G.P.inside&&Math.hypot(G.P.x-t.c[0],G.P.z-t.c[1])<80;},
   foes:[["길을 지우는 밤안개",50,[6,11],["앞이 하얘졌다","발밑을 감췄다"]],["미끄러운 이슬 바위",60,[7,12],["발을 헛디디게 했다","무릎을 노렸다"]],["꺼져 가는 손전등",45,[6,10],["깜빡였다","배터리 경고를 띄웠다"]],["능선의 칼바람",65,[8,13],["옷깃을 파고들었다","모자를 날렸다"]]],
   boss:["관악 안개의 주인",200,[11,18],["능선 전체를 안개로 덮었다","길을 거꾸로 돌려놓았다","별빛을 가렸다"]],room:["바위 틈으로 서울 야경이 보인다.","풀벌레 소리가 끊겼다.","누군가 쌓은 돌탑이 바람에 흔들린다."]},
 tunnel:{n:"중앙도서관 지하 서고 깊은 층",e:"🕯️",lv:50,fl:6,w:"중앙도서관 건물 카드",ok:()=>inLib(G.P.inside),
   foes:[["반납 안 된 책 더미",55,[7,12],["책장을 무너뜨렸다","연체료를 들이밀었다"]],["깜빡이는 형광등 무리",50,[6,11],["눈을 어지럽혔다","윙 소리를 냈다"]],["길 잃은 열람 카드",45,[6,10],["청구기호를 뒤섞었다","목록을 지웠다"]],["습기 먹은 고서의 먼지",60,[8,13],["재채기를 부르는 먼지를 뿜었다","종이를 날렸다"]]],
   boss:["지하 서고의 자리맡기왕",230,[12,19],["'여기 사람 있어요' 메모 천 장을 붙였다","책상 열두 개를 한꺼번에 점령했다","열람실 불을 껐다"]],room:["계단이 한 층 더 이어진다. 안내도에 없는 층이다.","오래된 청구기호 카드가 바닥에 흩어져 있다.","어디선가 책장 넘기는 소리."]},
 ruins:{n:"체육관 뒤 옛 시설 유적",e:"🏚️",lv:60,fl:7,w:"체육관(71동) 건물 카드",ok:()=>{const b=bld(71);return b?G.P.inside===b:G.P.inside===G.SU;},
   foes:[["녹슨 배관의 울림",60,[8,13],["쇳소리를 냈다","물방울을 떨어뜨렸다"]],["멈춘 기계의 그림자",65,[8,14],["톱니를 돌렸다","증기를 뿜었다"]],["낡은 안전 표지판",50,[7,11],["'출입 금지'를 외쳤다","화살표를 거꾸로 돌렸다"]],["바닥 타일 균열",55,[7,12],["발밑을 갈랐다","먼지를 피웠다"]]],
   boss:["옛 기계실의 멈춘 시계탑",260,[13,20],["시곗바늘을 거꾸로 돌렸다","종을 열두 번 울렸다","시간을 멈춘 척했다"]],room:["물 빠진 옛 수조 바닥에 낙엽이 쌓여 있다.","벽에 오래된 시간표가 남아 있다.","천장에서 빛 한 줄기가 들어온다."]}};
const rgOpen=id=>R.lv>=RG[id].lv;
let rgBusy=false;
function rgFoe(f,fl,leg){const lv=R.lv,k=(1+0.1*(lv-1))*(1+0.08*fl)*(leg?1.5:1),a=(1+0.02*lv)*(1+0.03*fl)*(leg?1.15:1);return {n:f[0],hp:Math.round(f[1]*k),atk:[Math.round(f[2][0]*a),Math.round(f[2][1]*a)],moves:f[3]};}
function deep(id,force){const g=RG[id];if(!g||!R.started)return false;if(!rgOpen(id)){G.toast(`Lv ${g.lv}부터 열려요`);return false;}
  if(Z.deep.day[id]===day()){G.toast("이 지역은 게임 하루에 한 번. 내일 다시 오세요");return false;}if(!force&&!g.ok()){G.toast(g.w+"에서 들어갈 수 있어요");return false;}
  const battle=T(()=>X._deep.battle,null);if(!battle)return false;Z.deep.day[id]=day();rgBusy=true;
  const leg=R.lv>=75,N=g.fl*(leg?2:1),run={fl:1,xp:0,money:0,turns:0};const pick=a=>a[Math.floor(Math.random()*a.length)];
  const finish=(boss,down)=>{rgBusy=false;const r=(run.xp||run.money)?gr("explore","peak:deep:"+id,{xp:run.xp,money:run.money,why:"탐험"}):{};const reached=run.fl-(boss?0:1);
    if((Z.deep.best[id]||0)<reached)Z.deep.best[id]=reached;let ex="";
    if(boss){Z.deep.clears[id]=(Z.deep.clears[id]||0)+1;Z.deep.boss++;const k=id+(leg?":전설":"");const b=Z.deep.turns[k];if(b==null||run.turns<b){Z.deep.turns[k]=run.turns;record("deep",g.n+(leg?" 전설":""),run.turns,"턴");ex+=` 새 기록 ${run.turns}턴!`;}
      if(Z.deep.clears[id]===1){addRn(400);title(g.boss[0]+"을 넘어선");ex+=" 첫 완주: 명성 +400.";}}
    if(down)G.P.st=Math.max(G.P.st,15);
    G.cardOpen(boss?`${g.e} ${g.n} 완주!`:`${g.e} 탐사 끝`,`${reached}/${N}층${leg?", 전설 모드":""}`,`<p>${boss?"지역의 주인이 물러났다. 돌아오는 길이 이상하게 짧다.":down?"쓰러졌다. 체력 15로 정신을 차렸다.":"챙길 것만 챙겨 올라왔다."}</p><p class="note">경험치 +${r.xp||0}, +${(r.money||0).toLocaleString()}원.${E(ex)}</p>`);G.act("확인",G.closeCard,true);return true;};
  const fight=boss=>{const f=boss?rgFoe(g.boss,run.fl,leg):rgFoe(pick(g.foes),run.fl,leg);
    battle([f],{title:`${g.e} ${boss?"보스: "+f.n:g.n}`,sub:`${run.fl}/${N}층`,onEnd:(win,fled,B)=>{run.turns+=(B&&B.turn||0)+1;if(!win)return finish(false,!fled);run.xp+=boss?260:40;run.money+=boss?20000:2000;if(boss)return finish(true);
      G.cardOpen("이겼다",`${run.fl}/${N}층`,`<p>${E(f.n)}이(가) 물러났다.</p>`);G.act("더 깊이",()=>{run.fl++;room();},true);G.act("올라간다",()=>finish(false));}});};
  const room=()=>{if(run.fl===N){G.cardOpen(`${g.e} ${run.fl}/${N}층`,"마지막 층",`<p>공기가 무겁다. ${E(g.boss[0])}이(가) 기다리고 있다.</p>`);G.act("⚔️ 맞선다",()=>fight(true),true);G.act("돌아간다",()=>finish(false));return;}
    const L={f:"⚔️ 맞서기",t:"💰 뒤져 보기",r:"🛋️ 숨 고르기",e:"❓ 수상한 것"};const ds=[0,1,2].map(()=>pick(["f","f","t","r","e"]));
    G.cardOpen(`${g.e} ${g.n} ${run.fl}/${N}층`,`체력 ${Math.round(G.P.st)}, 하나를 고르세요`,`<p>${E(pick(g.room))}</p>`);
    ds.forEach((d,i)=>G.act(`${i+1}. ${L[d]}`,()=>enter(d),i===0));G.act("올라간다 (지금까지 얻은 것 챙김)",()=>finish(false));};
  const nextFl=()=>{run.fl++;room();};
  const enter=d=>{if(d==="f")return fight(false);
    if(d==="t"){const m=1000*(1+Math.floor(run.fl/2));run.money+=m;run.xp+=15;G.cardOpen("💰 뒤져 보기","",`<p>쓸 만한 것을 찾았다. +${m.toLocaleString()}원 (나올 때 받음)</p>`);G.act("다음 층",nextFl,true);return;}
    if(d==="r"){A.st(30);G.cardOpen("🛋️ 숨 고르기","",`<p>잠깐 앉아 숨을 골랐다. 체력 +30</p>`);G.act("다음 층",nextFl,true);return;}
    const lucky=Math.random()<0.5+T(()=>X.luck(),0);G.cardOpen("❓ 수상한 것","",`<p>${lucky?"숨겨진 지름길을 찾았다. 한 층을 건너뛴다.":"함정이었다. 체력 −12"}</p>`);if(lucky)run.fl=Math.min(N-1,run.fl+1);else A.st(-12);G.act("다음 층",nextFl,true);};
  G.cardOpen(`${g.e} ${g.n}`,`${N}층${leg?", 전설 모드":""}, 게임 하루 한 번`,`<p>${E(g.room[0])} 아래로 내려갈수록 적이 강해지고, 마지막 층에 ${E(g.boss[0])}.</p>`);
  G.act("내려간다",room,true);G.act("나중에",()=>{rgBusy=false;Z.deep.day[id]=-1;G.closeCard();});return true;}

/* ───────── 명예의 벽 ───────── */
const HALL_LS="gwanak.peak.hall.v1";
function record(kind,what,v,unit){const ent={kind,what,v,unit,d:day(),role:R.role,lv:R.lv,cheat:cheat(),multi:multi()};
  Z.hall=Z.hall.filter(h=>h.what!==what).concat([ent]);
  if(!ent.cheat)try{const L=JSON.parse(localStorage.getItem(HALL_LS)||"[]");const ro=T(()=>A.ROLES[R.role].name,R.role);L.push({what,v,unit,role:ro,lv:R.lv,at:Date.now()});
    const by={};for(const h of L){(by[h.what]=by[h.what]||[]).push(h);}const out=[];for(const k in by)out.push(...by[k].sort((a,b)=>a.v-b.v).slice(0,5));localStorage.setItem(HALL_LS,JSON.stringify(out));}catch(_){}}
function hallHTML(){let dev=[];try{dev=JSON.parse(localStorage.getItem(HALL_LS)||"[]");}catch(_){}
  const by={};for(const h of dev)(by[h.what]=by[h.what]||[]).push(h);
  const mine=Z.hall.map(h=>`<li>${E(h.what)}: <b>${h.v}${E(h.unit)}</b> (${E(T(()=>A.ROLES[h.role].name,h.role))} Lv ${h.lv}${h.cheat?", 치트":""}${h.multi?", 함께하기":""})</li>`).join("");
  const devs=Object.keys(by).map(k=>`<li>${E(k)}: ${by[k].sort((a,b)=>a.v-b.v).slice(0,3).map((h,i)=>`${["🥇","🥈","🥉"][i]} ${h.v}${E(h.unit)} ${E(h.role)}`).join(", ")}</li>`).join("");
  return `<p class="note">이 캐릭터: 명성 ${Z.rn.rank}등급, 주간 도전 ${Z.wkTotal}개, 연쇄 보스 완주 ${Z.raid.clears}번, ${Z.sem.n}학기째</p>${mine?`<ul class="note">${mine}</ul>`:""}${devs?`<h4 style="margin:6px 0 2px">이 기기 최고 기록</h4><ul class="note">${devs}</ul>`:""}`;}

/* ───────── 위신: 꾸미기 해금, 탈것 도장 ───────── */
const ownsCar=()=>T(()=>Vehicles.owned().some(id=>id==="ray"||id==="sl63"),false);
const ownsSedan=()=>T(()=>Vehicles.owned().includes("sl63"),false);
const SKINS={
 gold:{n:"금박 도장",c:"#ffe3a3",em:"#3a2a06",need:"명성 10등급, 경차나 세단",ok:()=>Z.rn.rank>=10&&ownsCar()},
 dawn:{n:"새벽 남색 광택",c:"#b9c6ff",em:"#0d1430",need:"숨은 탐험 두 코스 완주, 경차나 세단",ok:()=>Object.keys(Z.exp.clears).length>=2&&ownsCar()},
 gold100:{n:"백 번째 금빛",c:"#fff1b8",em:"#5a4210",need:"Lv 100, 탈것 아무거나",ok:()=>R.lv>=100&&T(()=>Vehicles.owned().length>0,false)},
 ember:{n:"기말 붉은 줄",c:"#ffb3a6",em:"#3a0d08",need:"연쇄 보스 악몽 완주, AMG SL 63",ok:()=>Z.raid.tier>=3&&ownsSedan()}};
const skinMats={};
function skinTick(){const D=T(()=>Vehicles._D,null);if(!D||!D.on||!D.mesh)return;const want=Z.skin&&SKINS[Z.skin]&&SKINS[Z.skin].ok()?Z.skin:null;const m=D.mesh;
  if((m.__peak||null)===want)return;if(!m.__mat0)m.__mat0=m.material;
  if(!want){m.material=m.__mat0;m.__peak=null;return;}
  if(!skinMats[want]){const k=m.__mat0.clone();k.color.set(SKINS[want].c);if(k.emissive)k.emissive.set(SKINS[want].em);skinMats[want]=k;}m.material=skinMats[want];m.__peak=want;}
function hookCustom(){const C=window.Custom;if(!C||!C.UNLOCK||C.UNLOCK.__peak)return;C.UNLOCK.__peak=1;
  const or=(id,txt,f)=>{const o=C.UNLOCK[id];if(!o)return;C.UNLOCK[id]=[o[0].replace(/ 열려요$/,"")+", 또는 "+txt+" 열려요",()=>{try{if(o[1]())return true;}catch(_){}return T(f,false);}];};
  or("crown","명성 10등급이면",()=>Z.rn.rank>=10);or("cape","2차 전직을 하면",()=>Object.values(Z.adv).some(Boolean));or("medal","주간 도전을 4개 해내면",()=>Z.wkTotal>=4);or("wings","숨은 탐험을 완주하면",()=>Object.keys(Z.exp.clears).length>=1);or("rocketpack","Lv 50이면",()=>R.lv>=50);or("fxfire","Lv 60이면",()=>R.lv>=60);or("pethaetae","Lv 75면",()=>R.lv>=75);}

/* ───────── 새 학기 ───────── */
const semReady=()=>R&&R.started&&R.lv>=SPEC_LV&&day()>=28*Z.sem.n;
const SEMEV=[
 {id:"pk_returnee",t:"복학생 선배의 질문",b:"군대에서 막 돌아온 선배가 '요즘 수강신청 어떻게 해?'라고 묻는다.",
  ch:[["처음부터 차근차근 알려 준다 (20분)",()=>{G.skipMinutes(20);G.P.rep+=2;A.xp(20,"인맥");return "선배가 학식을 사 주겠다고 했다. 인맥 +2";}],["앱 하나만 알려 준다",()=>{A.xp(8);return "선배가 '세상 좋아졌네'라며 웃었다.";}]]},
 {id:"pk_photo",t:"졸업 사진 촬영 날",b:"자하연 앞에 학사모 쓴 사람들이 줄 서 있다. 사진사가 '한 장만 찍어 주실래요?'라고 부탁한다.",
  ch:[["구도까지 잡아 찍어 준다",()=>{G.P.rep+=2;A.xp(15,"사진");return "단체 사진이 잘 나왔다며 다들 고개를 숙였다. 인맥 +2";}],["바빠서 지나간다",()=>"멀리서 '하나, 둘, 셋!' 소리가 들렸다."]]},
 {id:"pk_ta",t:"조교 제안",b:"지난 학기 강의를 들은 교수 연구실에서 '이번 학기 조교 해 볼래요?' 메일이 왔다.",
  ch:[["수락한다",()=>{A.st(-10);A.xp(30,"근무");G.P.pay+=20000;return "채점 더미가 왔다. 체력 −10, 조교비 +20,000원";}],["정중히 사양",()=>{A.st(5);return "이번 학기는 내 공부에 집중하기로 했다.";}]]},
 {id:"pk_season",t:"계절학기 소식",b:"방학에 계절학기로 졸업 학점을 채울 수 있다는 공지가 떴다.",
  ch:[["신청해 둔다 (−30,000원)",()=>{G.P.pay-=30000;G.P.gpa=Math.min(4.3,G.P.gpa+0.03);A.xp(15);return "여름이 바빠졌다. 학점 +0.03";}],["방학은 쉬어야 한다",()=>{A.st(10);return "벌써 바다 생각이 난다. 체력 +10";}]]},
 {id:"pk_clean",t:"학기말 대청소",b:"동아리방 구석에서 3년 전 축제 현수막과 정체불명의 냄비가 나왔다.",
  ch:[["다 같이 치운다 (40분)",()=>{G.skipMinutes(40);A.st(-8);G.P.rep+=2;A.xp(18);return "바닥이 보인다. 인맥 +2, 체력 −8";}],["현수막만 기념으로 챙긴다",()=>{A.xp(6);return "다음 축제 때 다시 걸기로 했다.";}]]},
 {id:"pk_junior",t:"새내기의 고민 상담",b:"동아리 새내기가 '선배, 전과할까요 말까요?'라며 진지하게 묻는다.",
  ch:[["경험담을 솔직하게 들려준다 (30분)",()=>{G.skipMinutes(30);G.P.rep+=3;A.xp(20,"인맥");return "새내기가 메모장을 꺼냈다. 인맥 +3";}],["'네가 하고 싶은 걸 해'",()=>{A.xp(6);return "새내기가 고개를 끄덕였지만 표정은 그대로였다.";}]]},
 {id:"pk_festival2",t:"2학기 축제 준비",b:"가을 축제 주점 메뉴를 정해야 한다. 회의가 벌써 두 시간째다.",
  ch:[["메뉴를 셋으로 줄이자고 한다",()=>{A.xp(18);G.P.rep+=1;return "회의가 10분 만에 끝났다. 인맥 +1";}],["조용히 간식을 돌린다 (−5,000원)",()=>{G.P.pay-=5000;A.st(8);G.P.rep+=2;return "분위기가 풀렸다. 인맥 +2";}]]},
 {id:"pk_scholar",t:"장학 면접",b:"성적 우수 장학금 면접 자리. 교수님이 '지난 학기 가장 기억에 남는 수업은?'이라고 묻는다.",
  ch:[["실험 실패담으로 솔직하게",()=>A.good(0.6)?(G.P.pay+=50000,A.xp(25),"면접관들이 웃었다. 장학금 +50,000원"):(A.xp(10),"좋은 대화였지만 이번엔 다른 사람에게 돌아갔다.")],["준비한 답을 또박또박",()=>{A.xp(15);return "무난했다. 결과는 다음 주.";}]]}];
function hookSemEvents(){const EV=A.EVENTS;if(!EV||EV.__peak)return;EV.__peak=1;for(const e of SEMEV)EV.push({...e,when:()=>Z.sem.n>=2});}
function semCard(){if(!semReady()){card();return;}const opts=Object.keys(LEGACY).filter(k=>!Z.sem.legacy.includes(k));
  G.cardOpen(`🎓 ${Z.sem.n+1}학기 시작`,"레벨, 전직, 명성은 그대로 간다",`<p>${Z.sem.n}학기를 무사히 버텼다. 새 학기에는 처음 보는 사건이 생기고(2학기부터만 나오는 사건 8장), 명성이 학기마다 10%씩 더 쌓인다(최대 30%). 연쇄 보스는 조금 더 단단해진다.</p><p>지난 학기에서 하나를 가져가세요.</p>`);
  for(const k of opts)G.act(`${LEGACY[k].n}: ${LEGACY[k].d}`,()=>{nextSem(k);G.closeCard();},k===opts[0]);if(!opts.length)G.act("그냥 넘어간다",()=>{nextSem(null);G.closeCard();},true);
  G.act("아직 이 학기에 남는다",G.closeCard);}
function nextSem(k){if(!semReady())return false;Z.sem.n++;if(k&&LEGACY[k]&&!Z.sem.legacy.includes(k))Z.sem.legacy.push(k);R.evDone=new Set([...R.evDone].filter(id=>!/^pk_/.test(id)));
  title(`${Z.sem.n}학기째 관악인`);note(`🎓 ${Z.sem.n}학기 시작`,k?`학기 유산: ${LEGACY[k].n}`:"");return true;}

/* ───────── 전문 기술 ───────── */
function actOk(s,b){const a=s.act;if(!a)return false;if(a.at)return !!a.at(b!==undefined?b:G.P.inside);return a.ok?!!a.ok():false;}
function useAct(b){const s=specOf();if(!s||R.lv<ACT_LV)return null;const k=R.role;if(Z.actDay[k]===day()){G.toast("전문 기술은 게임 하루에 한 번");return null;}
  if(!actOk(s,b)){G.toast(`${s.act.w}에서 쓸 수 있어요`);return null;}if(window.Vitals&&!Vitals.spendMP(ACT_MP,"전문 기술"))return null;Z.actDay[k]=day();const out=s.act.fx();
  G.cardOpen(s.act.n,`${s.n}, 전문 기술`,`<p>${E(out)}</p>`);G.act("확인",()=>{if(G.P.inside&&b)G.renderBuildingCard(b);else G.closeCard();},true);return out;}
function pickSpec(id){if(!R.started||R.lv<SPEC_LV)return false;const s=specsFor(R.role).find(x=>x.id===id);if(!s)return false;const cur=Z.spec[R.role];
  if(cur===id)return true;if(!cur){if(Z.jq[R.role])return false;return jqStart(1,id);}
  const P=G.P;if(P.pay<T(()=>Cheat.need(RESPEC),RESPEC)){G.toast("다시 고르려면 "+won(RESPEC)+"이 필요해요");return false;}P.pay-=T(()=>Cheat.cost(RESPEC),RESPEC);
  Z.spec[R.role]=id;Z.adv[R.role]=0;Z.jq[R.role]=null;title(s.t,true);note(`🧭 전직 갈래 변경: ${s.n}`,`${s.pd}. 2차 전직은 다시 해야 해요`);return true;}

/* ───────── 감시: 0.5초마다 ───────── */
let P0=null,lastXd=null;
function snap(){const P=G.P;return {x:P.x,z:P.z,inside:P.inside,riding:!!P.riding,study:+(R.cnt.study||0),paper:+(R.s.paper||0),prop:+(R.s.prop||0),climb:+(R.climb||0),
  gig:T(()=>Gigs.S.total,0)||0,gd:T(()=>Gigs.S.day,null),met:metN(),guide:+(R.cnt.guide||0),lect:+(R.cnt.lect||0),desk:+(R.cnt.desk||0),fix:+(R.cnt.fix||0),role:R.role,lv:R.lv};}
let deskAcc=0;
function tick(){if(!R.started){P0=null;return;}const s=snap(),p=P0;P0=s;
  // 명성: 하루 경험치(R.xpDay, Balance가 깎은 뒤 값)의 증가분
  const xd=+R.xpDay||0;if(lastXd==null)lastXd=xd;let dx=xd-lastXd;if(dx<0)dx=xd;lastXd=xd;if(dx>0&&dx<5000)gain(dx);
  careerTick();if(p&&p.lv!==s.lv)bandCheck();
  if(p&&p.role!==s.role){chRebase(true);return;}chRebase(false);
  if(!p||p.lv>s.lv)return;
  const P=G.P;const mv=Math.hypot(s.x-p.x,s.z-p.z);if(!s.riding&&!s.inside&&!p.inside&&mv>0.3&&mv<40&&!T(()=>Vehicles.driving(),false))Z.walk+=mv;
  // 상시 효과
  const dS=s.study-p.study,bs=bon("study");if(dS>0&&dS<400&&bs>0){R.cnt.study+=dS*bs;s.study=+R.cnt.study;}
  const dP=s.paper-p.paper,bp=bon("paper");if(dP>0&&dP<40&&bp>0){R.s.paper=Math.min(100,R.s.paper+dP*bp);s.paper=R.s.paper;}
  const dPr=s.prop-p.prop,bq=bon("prop");if(dPr>0&&dPr<40&&bq>0){R.s.prop=Math.min(100,R.s.prop+dPr*bq);s.prop=R.s.prop;}
  const dC=s.climb-p.climb,bc=bon("climb");if(dC>0&&dC<30&&bc>0){R.climb+=dC*bc;s.climb=R.climb;}
  const dM=s.met-p.met;if(dM>0&&dM<10&&bon("met")>0)gr("talk","peak:met",{rep:dM});
  const dG=s.guide-p.guide;if(dG>0&&dG<5&&bon("guide")>0)gr("talk","peak:guide",{rep:dG});
  const dL=s.lect-p.lect;if(dL>0&&dL<5&&bon("lect")>0&&R.role==="prof")R.s.evalBonus=(R.s.evalBonus||0)+0.1*dL;
  const dD=s.desk-p.desk;if(dD>0&&dD<10&&bon("desk")>0){deskAcc+=dD;while(deskAcc>=3){deskAcc-=3;gr("work","peak:desk",{rep:1});}}
  const dF=s.fix-p.fix;if(dF>0&&dF<5&&bon("fix")>0)gr("work","peak:fix",{xp:15*dF,why:"시설"});
  const bg=bon("gig");if(s.gd!=null&&s.gd===p.gd&&bg>0){const earned=s.gig-p.gig;if(earned>0&&earned<300000){const m=Math.round(earned*bg/100)*100;if(m>0){gr("work","peak:gig",{money:m});s.gig=T(()=>Gigs.S.total,s.gig);}}}
  jqTick();expTick();claimCheck();skinTick();
  if(semReady()&&Z.sem.offered<Z.sem.n&&!QUIET){Z.sem.offered=Z.sem.n;R.queue.push(semCard);}}

/* ───────── 고학년 수첩 카드 ───────── */
function card(){if(!G||!R.started)return;const lv=R.lv;const s=specOf();
  let h=`<p class="note">Lv ${lv}${(BANDS.find(b=>b[0]>lv)||[])[0]?`, 다음 구간 Lv ${BANDS.find(b=>b[0]>lv)[0]}: ${BANDS.find(b=>b[0]>lv)[2]}`:""}, ${Z.sem.n}학기째${Z.sem.legacy.length?", 학기 유산: "+Z.sem.legacy.map(k=>LEGACY[k].n).join(", "):""}</p>`;
  // 전직
  h+=`<h4 style="margin:6px 0 2px">🧭 전직${jobName()?": "+E(jobName()):""}</h4>`;const jq=Z.jq[R.role];
  if(lv<SPEC_LV)h+=`<p class="note">Lv ${SPEC_LV}에 1차 전직, Lv ${CAP_LV}에 2차 전직. 이 신분의 갈래: ${specsFor(R.role).map(x=>E(x.n)+" → "+E(JOBX[x.id].n2)).join(", ")}</p>`;
  if(jq){const q=JOBX[jq.id]["q"+jq.stage],st=q[jq.i];const tg=st.k!=="cnt"?tgOf(st):null;
    h+=`<p>📜 ${jq.stage}차 전직 시험 ${jq.i+1}/${q.length}: <b>${E(st.d)}</b>${st.k==="cnt"?` (${Math.floor(Math.min(st.goal,jqProg())).toLocaleString()}/${st.goal.toLocaleString()})`:tg?` <small>${E(tgLabel(tg))}</small>`:""}${st.k==="do"?" <small>그 건물 카드에 과제 버튼</small>":""}</p>`;}
  else if(lv>=SPEC_LV&&!s)h+=`<p class="note">갈래 하나를 골라 1차 전직 시험(2단계)을 보세요. 신분증마다 따로 고르고, 전직 뒤에는 ${won(RESPEC)}으로 갈래를 바꿀 수 있어요.</p>`;
  if(s){const x=JOBX[s.id];h+=`<p><b>${E(s.n)}</b> 「${E(s.t)}」 ${E(s.pd)}<br><small>전문 기술: ${E(s.act.n)}, ${E(s.act.w)}${Z.actDay[R.role]===day()?", 오늘 씀":""}</small></p>
    <p class="note">3차 전직 ${Z.adv3[R.role]?"완료":"(Lv 40)"}: <b>${E(x.n3)}</b> 「${E(x.t3)}」</p><p class="note">2차 전직 ${Z.adv[R.role]?"완료":`(Lv ${CAP_LV})`}: <b>${E(x.n2)}</b> 「${E(x.t2)}」, ${Object.entries(x.p2).map(([k,v])=>PK[k]+" +"+Math.round(v*100)+"%").join(", ")}, ${Object.entries(s.cap).map(([k,v])=>({INT:"지능",STA:"체력",CHA:"매력",LUK:"운"})[k]+" +"+v).join(", ")}</p>`;}
  {const cs=CAREER.filter(c=>c.from===R.role&&T(()=>A.ROLES[c.to],null));if(cs.length)h+=`<p class="note">🛤️ 진로 전직: ${cs.map(c=>`${E(c.n)} (${E(A.ROLES[c.to].name)}, ${Z.career[c.to]?"했음":careerOk(c)?"지금 가능":"1차 전직 뒤 Lv 20 또는 2차 전직"})`).join(", ")}</p>`;}
  // 명성
  h+=`<h4 style="margin:6px 0 2px">🌟 명성 ${Z.rn.rank}등급${Z.rn.free?` (남은 점수 ${Z.rn.free})`:""}</h4>`;
  if(lv<PEAK_LV&&!Z.rn.rank)h+=`<p class="note">Lv ${PEAK_LV}부터 얻는 경험치의 30%가 명성으로도 쌓여요. ${RN_NEED}점마다 등급이 오르고 작은 보너스를 하나씩 골라요.</p>`;
  else h+=`<div class="bar" style="height:5px;margin:2px 0 4px"><i style="width:${Math.round(100*Z.rn.pts/RN_NEED)}%"></i></div><p class="note">${Object.keys(RN).map(k=>`${RN[k].e} ${RN[k].n} ${Z.rn.a[k]||0}/${RN_MAX}`).join(", ")}${Z.sem.n>1?`, 학기 보너스 명성 +${Math.min(30,10*(Z.sem.n-1))}%`:""}</p>`;
  // 주간 도전
  h+=`<h4 style="margin:6px 0 2px">🏅 이번 주 도전 (도전 메달 ${Z.medals})</h4>`;
  if(hiLv()<PEAK_LV)h+=`<p class="note">Lv ${PEAK_LV}부터 주마다 도전 셋이 나와요.</p>`;
  else{rollWeek();h+=`<ul class="note">${Z.wk.ids.map(id=>{const c=CH[id],v=Math.min(c.goal,chProg(id));return `<li>${Z.wk.done[id]?"✅":"⬜"} ${c.e} ${E(c.n)} <span>${c.f?c.f(v):Math.floor(v)}/${c.f?c.f(c.goal):c.goal}</span></li>`;}).join("")}</ul><p class="note">하나마다 경험치 220, 20,000원, 명성 150. 셋 다 하면 명성 300 더.</p>`;}
  // 연쇄 보스, 탐험
  h+=`<h4 style="margin:6px 0 2px">🔥 기말 주간 연쇄 보스</h4><p class="note">중앙도서관 건물 카드에서. 게임 하루에 한 번, 보스 셋을 이어서. 기록: ${[1,2,3].map(t=>TIERS[t].n+" "+(Z.raid.best["t"+t]!=null?Z.raid.best["t"+t]+"턴":(tierOpen(t)?"-":"🔒"))).join(", ")}</p>`;
  h+=`<h4 style="margin:6px 0 2px">🗺️ 숨은 탐험 (게임 시간 기록)</h4><ul class="note">${Object.entries(EXPS).map(([k,e])=>`<li>${e.e} <b>${E(e.n)}</b> ${E(e.d)} 제한 ${e.lim}분${Z.exp.best[k]!=null?`, 내 기록 ${Z.exp.best[k]}분`:""}</li>`).join("")}</ul>`;
  if(Z.exp.run){const e=EXPS[Z.exp.run.id],pts=expPts(Z.exp.run.id)||[];h+=`<p>진행 중: ${e.e} ${E(e.n)} ${Z.exp.run.i}/${pts.length}, 다음 ${E((pts[Z.exp.run.i]||{}).label||"")}, ${Math.round(G.t-Z.exp.run.t0)}/${Z.exp.run.lim}분</p>`;}
  h+=`<h4 style="margin:6px 0 2px">🕳️ 고난도 지역</h4><ul class="note">${Object.entries(RG).map(([k,g])=>`<li>${g.e} <b>${E(g.n)}</b> (Lv ${g.lv}) ${E(g.w)}, ${g.fl}층${rgOpen(k)?`, 최고 ${Z.deep.best[k]||0}층, 완주 ${Z.deep.clears[k]||0}`:" 🔒"}</li>`).join("")}</ul>`;
  // 위신
  const sk=Object.entries(SKINS).map(([k,v])=>`${v.ok()?(Z.skin===k?"✅ ":""):"🔒 "}${E(v.n)} <small>(${E(v.need)})</small>`).join(", ");
  h+=`<h4 style="margin:6px 0 2px">🚘 탈것 도장</h4><p class="note">${sk}</p><h4 style="margin:6px 0 2px">🏛️ 명예의 벽</h4>${hallHTML()}`;
  if(semReady())h+=`<p>🎓 이번 학기를 다 살았어요. 다음 학기로 넘어갈 수 있어요.</p>`;
  G.cardOpen("🏔️ 고학년 수첩",`${T(()=>A.roleOf().icon,"")} ${E(T(()=>A.roleOf().name,""))}, Lv ${lv}`,h);
  if(lv>=SPEC_LV&&!jq)for(const x of specsFor(R.role))if(!s||s.id!==x.id)G.act(s?`🧭 갈래 바꾸기: ${x.n} (${won(RESPEC)})`:`📜 1차 전직 시험: ${x.n} (${x.pd})`,()=>{if(pickSpec(x.id))card();},!s&&x===specsFor(R.role)[0]);
  if(s&&!Z.adv[R.role]&&!jq&&lv>=CAP_LV)G.act(`📜 2차 전직 시험: ${JOBX[s.id].n2}`,()=>{jqStart(2,s.id);card();},true);
  if(s&&Z.adv[R.role]&&!Z.adv3[R.role]&&!jq&&lv>=40)G.act(`📜 3차 전직 시험: ${JOBX[s.id].n3}`,()=>{jqStart(3,s.id);card();},true);
  for(const [k,g] of Object.entries(RG))if(rgOpen(k)&&Z.deep.day[k]!==day()&&g.ok())G.act(`${g.e} ${g.n} 탐사`,()=>deep(k));
  if(jq)G.act("전직 시험 그만두기",()=>{Z.jq[R.role]=null;card();});
  for(const c of CAREER)if(careerOk(c))G.act(`🛤️ 진로 전직: ${c.n}`,()=>career(c));
  if(s&&Z.actDay[R.role]!==day()&&actOk(s))G.act(s.act.n,()=>useAct(G.P.inside),true);
  if(Z.rn.free)for(const k of Object.keys(RN))if((Z.rn.a[k]||0)<RN_MAX)G.act(`🌟 ${RN[k].e} ${RN[k].n} → ${RN[k].d((Z.rn.a[k]||0)+1)}`,()=>{alloc(k);card();});
  if(lv>=PEAK_LV&&!Z.exp.run)for(const [k,e] of Object.entries(EXPS))if(e.when()&&expPts(k))G.act(`${e.e} ${e.n} 출발`,()=>{if(expStart(k))G.closeCard();});
  if(Z.exp.run)G.act("탐험 그만두기",()=>{Z.exp.run=null;card();});
  for(const [k,v] of Object.entries(SKINS))if(v.ok()&&Z.skin!==k)G.act(`🚘 ${v.n} 입히기`,()=>{Z.skin=k;card();});if(Z.skin)G.act("🚘 원래 도장으로",()=>{Z.skin=null;card();});
  if(semReady())G.act(`🎓 ${Z.sem.n+1}학기로`,semCard,true);
  G.act("닫기",G.closeCard,true);}

/* ───────── 저장 ───────── */
function collect(){return JSON.parse(JSON.stringify(Z));}
function applyS(o){if(!o||typeof o!=="object"||o.v!==1){Z=fresh();P0=null;lastXd=null;return;}const f=fresh();Z=Object.assign(f,o);
  Z.rn=Object.assign(f.rn,o.rn||{});Z.rn.a=Object.assign(fresh().rn.a,(o.rn||{}).a||{});for(const k in Z.rn.a)Z.rn.a[k]=cl(+Z.rn.a[k]||0,0,RN_MAX);
  Z.rn.rank=Math.max(0,+Z.rn.rank||0);Z.rn.free=cl(+Z.rn.free||0,0,Z.rn.rank);Z.rn.pts=cl(+Z.rn.pts||0,0,RN_NEED);
  Z.wk=Object.assign(f.wk,o.wk||{});Z.raid=Object.assign(f.raid,o.raid||{});Z.exp=Object.assign(f.exp,o.exp||{});Z.sem=Object.assign(f.sem,o.sem||{});for(const k of ["jq","adv","career","adv3"])if(!Z[k]||typeof Z[k]!=="object")Z[k]={};Z.deep=Object.assign(f.deep,o.deep||{});for(const k of ["day","best","clears","turns"])if(!Z.deep[k]||typeof Z.deep[k]!=="object")Z.deep[k]={};Z.sem.n=Math.max(1,+Z.sem.n||1);
  if(!Array.isArray(Z.hall))Z.hall=[];if(!Array.isArray(Z.titles))Z.titles=[];P0=null;lastXd=null;}

/* ───────── 붙이기 ───────── */
function boot(){X=window.RPGX;if(!X||!X._deep||!window.RPG||!window.RPG._||!window.__g||!window.__rpg||!window.RPGSave){setTimeout(boot,100);return;}
  if(!X._grow&&(boot.n=(boot.n||0)+1)<80){setTimeout(boot,100);return;}
  G=window.__g;A=window.RPG._;R=window.__rpg;
  const base={...X};const chain=(k,fn)=>{X[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  if(X._&&X._.stat&&!X._.stat.__peak){const f=X._.stat;X._.stat=k=>f(k)+(R.started?capStat(k):0);X._.stat.__peak=1;}
  const bx=X.xpMul;X.xpMul=(...a)=>((bx?bx(...a):1)||1)*(R.started?1+bon("xp"):1);
  const bl=X.luck;X.luck=(...a)=>((bl?bl(...a):0)||0)+(R.started?bon("luck"):0);
  const bs=X.staRefund;X.staRefund=(...a)=>((bs?bs(...a):0)||0)+(R.started?bon("sta"):0);
  chain("start",()=>{P0=null;});
  chain("newDay",()=>{const m=(Z.rn.a.morn||0)*2;if(m&&R.started)G.P.st=Math.min((window.Vitals?Vitals.stMax:100),G.P.st+m);});
  chain("levelUp",lv=>{if(lv===SPEC_LV)note("📜 1차 전직이 열렸다",`고학년 수첩에서 갈래를 골라 전직 시험을 보세요: ${specsFor(R.role).map(s=>s.n).join(", ")}`);
    if(lv===CAP_LV&&specOf()&&!Z.adv[R.role])note("📜 2차 전직이 열렸다",JOBX[specOf().id].n2);if(lv===PEAK_LV)note("🌟 명성과 고레벨 도전이 열렸다","주간 도전, 연쇄 보스, 숨은 탐험");
    if(lv===40&&specOf()&&Z.adv[R.role])note("📜 3차 전직이 열렸다",JOBX[specOf().id].n3);{const b=BANDS.find(x=>x[0]===lv);if(b)note(`🏔️ Lv ${lv} 구간`,b[2]);}bandCheck();});
  const bsr=X.statRows;X.statRows=(...a)=>{const r=(bsr?bsr(...a):null)||[];if(!R.started||R.lv<SPEC_LV)return r;const s=specOf();return r.concat([["직업",jobName()||(Z.jq[R.role]?"전직 시험 중":"전직 가능")]].concat(R.lv>=PEAK_LV?[["명성","★"+Z.rn.rank+(Z.rn.free?" (+"+Z.rn.free+")":"")]]:[]));};
  const bsh=X.sideHTML;X.sideHTML=()=>{const prev=bsh?bsh()||"":"";if(!R.started||R.lv<SPEC_LV-2)return prev;const s=specOf();const run=Z.exp.run;
    const wk=hiLv()>=PEAK_LV&&Z.wk.w===wkNo()?` 🏅 ${Z.wk.ids.filter(id=>Z.wk.done[id]).length}/${Z.wk.ids.length}`:"";
    return prev+`<div class="note peak-line" style="cursor:pointer" title="고학년 수첩 열기">🏔️ ${jobName()?E(jobName()):Z.jq[R.role]?"📜 전직 시험 "+(Z.jq[R.role].i+1)+"단계":R.lv>=SPEC_LV?"전직 가능":"Lv "+SPEC_LV+" 전직"}${R.lv>=PEAK_LV?` 🌟${Z.rn.rank}${Z.rn.free?"+":""}`:""}${wk}${run?` ${EXPS[run.id].e} ${run.i}/${(expPts(run.id)||[]).length}`:""}</div>`;};
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+(R.lv>=SPEC_LV-2?`<p><button type="button" class="peak-open">🏔️ 고학년 수첩</button></p>`:"");
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest(".peak-line,.peak-open");if(t){e.preventDefault();card();}});
  chain("bcard",b=>{if(!R.started)return;const s=specOf();
    {const st=jqStep();if(st&&st.k==="do"){const tg=tgOf(st);if(tg&&(tg.pred?tg.pred(b):tg===b))G.act(`📜 전직 시험: ${st.d}`,()=>{const out=st.fx();G.cardOpen("📜 전직 시험",st.d,`<p>${E(out)}</p>`);G.act("확인",()=>{G.closeCard();jqAdvance();},true);},true);}}
    if(s&&R.lv>=ACT_LV&&s.act.at&&Z.actDay[R.role]!==day()&&actOk(s,b))G.act(s.act.n,()=>useAct(b));
    for(const [k,g] of Object.entries(RG))if(k!=="summit"&&rgOpen(k)&&Z.deep.day[k]!==day()&&!rgBusy&&g.ok())G.act(`${g.e} ${g.n} 탐사`,()=>deep(k));
    if(inLib(b)&&R.lv>=PEAK_LV&&Z.raid.day!==day()&&!raidBusy){for(const t of [4,3,2,1])if(tierOpen(t)){G.act(`🔥 기말 주간 연쇄 보스 (${TIERS[t].n})`,()=>raid(t));}}});
  chain("interact",()=>{if(!R.started||G.P.inside||G.P.riding||!NONHUM())return;const st=jqStep();if(!st||st.k!=="do"||!atTg(tgOf(st)))return;
    const out=st.fx();G.cardOpen("📜 전직 시험",st.d,`<p>${E(out)}</p>`);G.act("확인",()=>{G.closeCard();jqAdvance();},true);return true;});
  chain("hint",h=>{if(h||!R.started||G.P.inside||G.P.riding||!NONHUM())return;const st=jqStep();if(st&&st.k==="do"&&atTg(tgOf(st)))return `<kbd>E</kbd> 📜 ${E(st.d)}`;});
  chain("frame",()=>{const now=performance.now();if(now-(tick.t||0)<500)return;tick.t=now;try{tick();}catch(e){console.warn("peak tick",e);}});
  hookSemEvents();hookCustom();setTimeout(hookCustom,3000);
  try{RPGSave.register("peak",{collect,apply:applyS});}catch(_){}
  try{window.QuestNav&&QuestNav.register(()=>{const run=Z.exp.run;if(!run||!R.started)return [];const e=EXPS[run.id],pts=expPts(run.id);if(!pts)return [];const p=pts[run.i];if(!p)return [];
    const o={id:"peak:exp:"+run.id+":"+run.i,title:`${e.e} ${e.n} ${run.i+1}/${pts.length}`,sub:`${p.label}, ${Math.max(0,Math.round(run.lim-(G.t-run.t0)))}분 남음`,kind:"side",reward:120};
    if(p.b){o.b=p.b;}else{o.x=p.c[0];o.z=p.c[1];o.r=p.r||22;}return [o];},"숨은 탐험");}catch(_){}
  const pickTg=tg=>{if(!tg||!tg.pred)return tg;const P=G.P;if(P.inside&&tg.pred(P.inside))return P.inside;const pool=(G.NAMED||G.B||[]).filter(b=>!b.collapsed&&tg.pred(b));if(!pool.length)return G.SU||G.LIB;let best=pool[0],bd=1e9;for(const b of pool){const d=Math.hypot(b.c[0]-P.x,b.c[1]-P.z);if(d<bd){bd=d;best=b;}}return best;};
  try{window.QuestNav&&QuestNav.register(()=>{if(!R.started)return [];const j=Z.jq[R.role],st=jqStep();if(!j||!st)return [];const q=JOBX[j.id]["q"+j.stage];
    const o={id:"peak:job:"+R.role+":"+j.stage+":"+j.i,title:`📜 ${j.stage}차 전직 시험 ${j.i+1}/${q.length}`,sub:st.d,kind:"main",reward:j.stage===1?200:400};const tg=st.k!=="cnt"?pickTg(tgOf(st)):null;
    if(!tg)return [];if(tg.point){o.x=tg.c[0];o.z=tg.c[1];o.r=tg.r||22;}else{o.b=tg;o.inside=!NONHUM();}return [o];},"전직 시험");}catch(_){}
  X._peak=window.Peak;console.log("[Peak] ready");}
window.Peak={get Z(){return Z;},SPECS,RN,CH,EXPS,SKINS,LEGACY,TIERS,LVCAP,card,pickSpec,useAct,gain,alloc,week:()=>{rollWeek();return Z.wk;},chProg,claimCheck,raid,raidFoes,expStart,expTick,expPts,
  nextSem,semReady,semCard,bon,collect,apply:applyS,tick:()=>tick(),specOf,JOBX,CAREER,jqStart,jqStep,jqProg,jqAdvance,ceremony,career,careerOk,jobName,RG,deep,BANDS,bandCheck,tierOpen,addBon:f=>{if(typeof f==="function")EXB.push(f);},hiLv:()=>hiLv(),addRn:n=>addRn(n),record:(k,w,v,u)=>record(k,w,v,u)};
/* 확장 고리(jobs-ext.js): 새 신분의 갈래는 SPECS, JOBX에 넣고, 직업 단계 시험은 같은 자리(tgP), 값(cV), 판정(atTg)을 빌려 쓴다 */
window.Peak._ext={tgP,cV,atTg,near,poi,topPt,title,note,gr,addRn,bld,metN,inLib,outside,mountain,pickTg:tg=>{if(!tg||!tg.pred)return tg;const P=G.P;if(P.inside&&tg.pred(P.inside))return P.inside;const pool=(G.NAMED||G.B||[]).filter(b=>!b.collapsed&&tg.pred(b));if(!pool.length)return G.SU||G.LIB;let best=pool[0],bd=1e9;for(const b of pool){const d=Math.hypot(b.c[0]-P.x,b.c[1]-P.z);if(d<bd){bd=d;best=b;}}return best;}};
boot();
})();
