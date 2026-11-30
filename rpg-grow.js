/* 관악 RPG 성장 심화 (rpg-grow.js) — window.Grow
   "게임 플레이 요소를 심화하도록 해보자". 이미 있는 시스템(능력치, 사건 카드, 하트, 알바, 학점, 장학금, 학기 주간)을 서로 잇는 층.
   새 화면은 카드 하나(🌱 솜씨 카드)뿐이고, 나머지는 기존 카드(사건, 대화, 건물, 역할 상태)와 알림(Notify)에 붙는다.

   1) 솜씨 5가지: 📖 공부, 💪 몸, 🔧 손재주, 💬 말솜씨, 🧭 길눈. 레벨업이 아니라 '한 일'로 오른다(Lv 0~10).
      출처: 도서관 공부 분, 출석, 걸은 거리, 오르막, 알바 종류, 시설 수리, 실험, 대화 수, 처음 만난 사람, 새 건물, 스탬프, 배달.
      효과: Lv 3, 6, 9마다 능력치 +1(공부, 손재주→지능, 몸→체력, 말솜씨→매력, 길눈→운. RPGX._.stat 감싸기라 저장값은 안 바뀐다),
            공부: 도서관 공부 시간 +3%/단계, 시험 점수. 몸: 평지 걷기 체력 소모 −3%/단계. 길눈: 오르막 체력 소모 −5%/단계.
            손재주: 알바 수입 +4%/단계(Balance 'gig'로 따로 지급). 말솜씨: 약속 우정 +8%/단계.
            사건 카드에 솜씨가 있어야 보이는 선택지(🔓)가 생기고, 모자라면 '🔒 ○○ n이면 다른 길이 보일 텐데' 귀띔.
   2) 컨디션: 몇 시에 잤는지가 다음 날을 정한다. 24시 전 😄 상쾌(경험치 ×1.1, 14시까지), 2시 전 🙂 보통, 5시 전 😪 피곤(×0.9),
      그 뒤나 안 자면 🥴 녹초(×0.75, 체력 60에서 시작, 공부 솜씨 덜 오름). 기숙사 낮잠(12~18시, 하루 1번)과
      버들골에서 30분 쉬기로 한 단계씩 회복. 함께하기(공동 시계)에서는 밤에 기숙사에서 체력이 가득 찰 때를 잠으로 본다.
   3) 인연 약속: ♥2 이상인 사람과 대화하면 '🤝 약속 잡기'. 학식, 도서관, 버들골 산책, 학생회관 수다 중 시간과 장소를 정하고
      그 시간에 그 자리에 가면 장면과 함께 우정(좋아하는 일이면 1.5배), 솜씨, 컨디션 보상. 놓치면 우정이 깎인다. 추적기(QuestNav)에 뜬다.
      ♥5 인연 혜택: 교수 → 공부 솜씨 +25%, 고학번 → 사건 운, 대학원생 → 손재주 +25%, 새내기 → 말솜씨 +25%, 식당 직원 → 밥 먹으면 체력 +10.
      동료(파티)와 함께 도서관에 있으면 공부가 더 된다.
   4) 주간 시험과 회고: 새내기, 교환학생은 금요일 10~18시 강의동에서 '📝 이번 주 시험'. 점수는 이번 주 공부 분, 출석, 공부 솜씨,
      지능, 컨디션, 약간의 운(시드 고정)으로 정하고 항목별로 보여 준다. 학점이 오르내리고(학기 중간, 기말 주간은 두 배) 그 학점이
      알바 게시판 장학금(3.3 이상)으로 이어진다. 7일마다 모든 신분에 '🗓️ 주간 회고' 카드: 솜씨 변화, 잠, 약속, 시험, 학점을 돌아보고
      다음 주 다짐(솜씨 하나 ×1.5)을 고른다. 다짐한 솜씨가 한 단계 이상 오르면 다음 회고에서 보너스.
   저장: RPGSave.register("grow"). 보상은 Balance.grant. 매 프레임 일은 없고 frame 고리에서 0.5초에 한 번만 본다.
   API: window.Grow = {Z, SK, lv(k), add(k,xp), card(), cond(), setCond(n), sleepAt(h), appt(), makeAppt(n,kind), fulfil(), exam(b), review(), stat(k), _base()} */
(function(){
"use strict";
if(window.Grow)return;
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const $=id=>document.getElementById(id);
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
let G=null,A=null,R=null,X=null;
const H=()=>G.hourOf(),day=()=>G.dayIdx(),wd=()=>G.wday();
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};

/* ───────── 솜씨 ───────── */
const SK={
 study:{n:"공부",e:"📖",st:"INT",d:"도서관 공부, 출석"},
 body:{n:"몸",e:"💪",st:"STA",d:"걷기, 오르막"},
 hand:{n:"손재주",e:"🔧",st:"INT",d:"알바, 수리, 실험"},
 talk:{n:"말솜씨",e:"💬",st:"CHA",d:"대화, 새 얼굴, 약속"},
 nav:{n:"길눈",e:"🧭",st:"LUK",d:"새 건물, 스탬프, 배달"}};
const KEYS=Object.keys(SK);
const MAXL=10,need=l=>30+25*l;
const fresh=()=>({v:1,sk:Object.fromEntries(KEYS.map(k=>[k,{x:0,l:0}])),focus:null,focusW:-1,focusL:0,
  cond:2,condDay:-1,awake:null,napDay:-1,restDay:-1,sleeps:[],
  appt:null,apptOk:0,apptMiss:0,exam:{},wk:null,revW:0,revSnap:null,gpa0:null});
let Z=fresh();
const lv=k=>Z.sk[k]?Z.sk[k].l:0;
function fmul(k){let m=1;if(Z.focus===k&&Z.focusW===wk())m*=1.5;const b=bonds();
  if(k==="study"&&b.prof)m*=1.25;if(k==="hand"&&b.grad)m*=1.25;if(k==="talk"&&b.fresh)m*=1.25;
  if(k==="study"){if(Z.cond===0)m*=0.6;else if(Z.cond===3)m*=1.2;}try{if(window.Skills&&Skills.growMul)m*=Skills.growMul(k)||1;}catch(_){}return m;} /* 스킬트리 g_ 키와 장비 공부, 말솜씨 특성 (skills-ext.js) */
function add(k,x,raw){const s=Z.sk[k];if(!s||!(x>0))return 0;if(!raw)x*=fmul(k);if(s.l>=MAXL)return 0;s.x+=x;let up=0;
  while(s.l<MAXL&&s.x>=need(s.l)){s.x-=need(s.l);s.l++;up++;}if(s.l>=MAXL)s.x=0;
  if(up)levelUp(k);return x;}
function levelUp(k){const s=SK[k],l=lv(k);const st=l%3===0?` 능력치 ${({INT:"지능",STA:"체력",CHA:"매력",LUK:"운"})[s.st]} +1.`:"";
  const msg=`${s.e} ${s.n} 솜씨 Lv ${l}`;const txt=effTxt(k)+st;
  if(window.Notify&&Notify.push)Notify.push({type:"reward",title:msg,text:txt,icon:s.e,priority:2,action:()=>card()});else G.toast(msg+", "+txt);
  try{window.__audio&&__audio.play("levelup");}catch(_){}}
function effTxt(k){const l=lv(k);switch(k){
  case "study":return `도서관 공부 +${3*l}%, 시험 점수 +${(2.5*l).toFixed(1)}`;
  case "body":return `평지 걷기 체력 소모 −${3*l}%`;
  case "hand":return `알바 수입 +${4*l}%`;
  case "talk":return `약속 우정 +${8*l}%`;
  case "nav":return `오르막 체력 소모 −${5*l}%`;}return "";}
/* 능력치 보너스: Lv 3, 6, 9마다 +1 */
function statBonus(k){let v=0;for(const s of KEYS)if(SK[s].st===k)v+=Math.floor(lv(s)/3);return v;}

/* ───────── 인연 ───────── */
const ARCHN={fresh:"새내기",senior:"고학번",grad:"대학원생",prof:"교수",staff:"식당 직원",club:"동아리 회장",tour:"관광객"};
let bondC={t:0,v:{}};
function bonds(){const now=performance.now();if(now-bondC.t<3000)return bondC.v;const v={};const L=window.RPGLife;
  if(L&&L.hearts&&G)for(const n of G.npcs){if(n.fake||!n.met)continue;try{if(L.hearts(n)>=5)v[n.arch]=n;}catch(_){}}bondC={t:now,v};return v;}
const BOND_TXT={prof:"교수: 공부 솜씨 +25%",senior:"고학번: 사건 카드 운 +5%",grad:"대학원생: 손재주 솜씨 +25%",fresh:"새내기: 말솜씨 솜씨 +25%",staff:"식당 직원: 밥 먹으면 체력 +10"};

/* ───────── 컨디션 ───────── */
const COND=[["🥴","녹초",0.75],["😪","피곤",0.9],["🙂","보통",1],["😄","상쾌",1.1]];
const condMul=()=>{const c=Z.cond;if(c===3&&H()>=14)return 1;return COND[c][2];};
function setCond(n,why){n=cl(n|0,0,3);const was=Z.cond;Z.cond=n;Z.condDay=day();if(was!==n&&why&&G&&A&&R&&R.started)note(`${COND[n][0]} 컨디션 ${COND[n][1]}`,why);}
function note(title,text,type){if(QUIET)return;try{if(window.Notify&&Notify.push){Notify.push({type:type||"system",title,text:text||"",icon:"🌱",priority:1,key:"grow:"+title});return;}}catch(_){}G.toast(title+(text?", "+text:""));}
function sleepAt(bedH){/* bedH: 잠든 시각(0~24, 21시 이후는 21~24, 새벽은 0~8) */let c;
  if(bedH>=12)c=3;else if(bedH<2)c=2;else if(bedH<5)c=1;else c=0;
  Z.sleeps.push({d:day(),h:Math.round(bedH*10)/10,c});if(Z.sleeps.length>14)Z.sleeps.shift();
  Z.awake=G.t;setCond(c,c===3?"일찍 푹 잤다. 오후 2시까지 경험치 ×1.1":c===2?"그럭저럭 잤다":c===1?"늦게 잤다. 경험치 ×0.9, 낮잠이나 버들골에서 쉬면 나아진다":"거의 못 잤다. 경험치 ×0.75, 체력 60");
  if(c===0)G.P.st=Math.min(G.P.st,60);}

/* ───────── 이번 주 ───────── */
const wk=()=>Math.floor(day()/7);
const isStu=()=>R&&(R.role==="student"||R.role==="exchange");
function wkSnap(){return {w:wk(),d0:day(),study:+(R.cnt.study||0),attend:+(R.cnt.attend||0),miss:countMiss()};}
function countMiss(){return T(()=>G.P.classes.filter(c=>c.st==="miss").length,0);}

/* ───────── 감시: 0.5초마다 바뀐 값으로 솜씨, 컨디션, 약속을 처리 ───────── */
let P0=null;// 지난 값
function snap(){const P=G.P,L=T(()=>window.RPGLife.L(),null),Gg=window.Gigs&&Gigs.S;
  return {t:G.t,x:P.x,z:P.z,st:P.st,inside:P.inside,riding:!!P.riding,study:+(R.cnt.study||0),attend:+(R.cnt.attend||0),climb:+(R.climb||0),
    fix:+(R.cnt.fix||0),exp:+(R.cnt.exp||0),desk:+(R.cnt.desk||0),meals:+(R.cnt.meals||0),talk:T(()=>L.cnt.talk,0),met:G.npcs.reduce((a,n)=>a+(n.met?1:0),0),
    dexB:P.dexB.size,stamps:R.stamps?R.stamps.size:0,gd:Gg?Gg.day:null,gn:Gg?{...(Gg.n||{})}:{},gtot:Gg?(Gg.total||0):0,
    serve:T(()=>L.cook.serve,0),party:T(()=>X._deep.D.party.length,0)};}
const GIGK={serve:"body",shelf:"study",tutor:"talk",lab:"hand",busk:"talk",deliv:"nav",staff:"body"};
let walkAcc=0,climbAcc=0,restAcc=0,lastMove=0;
function tick(){if(!R.started){P0=null;return;}const s=snap(),p=P0;P0=s;if(!p)return;
  const P=G.P,dt=s.t-p.t;
  // 잠 감지: 혼자 하기는 시간이 4시간 넘게 뛰어 8시 무렵에 내림, 함께하기는 밤에 기숙사에서 체력이 가득
  const hNow=H();
  if(dt>=240&&hNow>=7.8&&hNow<8.5){const bh=((p.t%1440)+1440)%1440/60;sleepAt(bh);}
  else if(window.__mclock&&s.st>=(window.Vitals?Vitals.stMax:100)-0.5&&p.st<(window.Vitals?Vitals.stMax:100)*0.85&&(hNow>=21||hNow<6)&&P.inside&&(G.DORMS||[]).includes(P.inside)){sleepAt(hNow);}
  // 안 자고 하루를 넘김(밤샘)
  if(Z.awake==null)Z.awake=G.t;
  if(G.t-Z.awake>=1320&&Z.cond>0&&dt<240){Z.awake=G.t-600;setCond(0,"밤을 새웠다. 경험치 ×0.75, 낮잠이 필요하다");}
  // 공부
  const dS=s.study-p.study;if(dS>0&&dS<400){add("study",dS/3);
    const extra=dS*(0.03*lv("study")+(s.party&&P.inside&&P.inside.k==="library"?0.3:0));if(extra>0)R.cnt.study+=extra,s.study+=extra;
    if(s.party&&P.inside&&P.inside.k==="library")add("talk",dS/12);}
  const dA=s.attend-p.attend;if(dA>0&&dA<5)add("study",6*dA);
  // 걷기, 오르막: 솜씨와 체력 환급
  const mv=Math.hypot(s.x-p.x,s.z-p.z);const walking=!s.riding&&!s.inside&&!p.inside&&mv<40;
  if(walking&&mv>0.3){lastMove=G.t;walkAcc+=mv;while(walkAcc>=100){walkAcc-=100;add("body",1);}}
  const dC=s.climb-p.climb;if(walking&&dC>0&&dC<30){climbAcc+=dC;while(climbAcc>=5){climbAcc-=5;add("body",1);add("nav",0.5);}}
  const dSt=p.st-s.st;if(walking&&dSt>0&&dSt<10&&dt<30){const up=Math.max(0,dC)*0.35;const flat=Math.max(0,dSt-up);
    const back=flat*0.03*lv("body")+Math.min(up,dSt)*0.05*lv("nav");if(back>0){P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+back);s.st=P.st;}}
  // 사람
  const dT=s.talk-p.talk;if(dT>0&&dT<10)add("talk",4*dT);const dM=s.met-p.met;if(dM>0&&dM<10)add("talk",5*dM);
  const dD=s.desk-p.desk;if(dD>0&&dD<10)add("talk",2*dD);
  // 손
  const dF=s.fix-p.fix;if(dF>0&&dF<5)add("hand",10*dF);const dE=s.exp-p.exp;if(dE>0&&dE<5)add("hand",8*dE);
  const dV=s.serve-p.serve;if(dV>0&&dV<30)add("hand",1.5*dV);
  // 길
  const dB=s.dexB-p.dexB;if(dB>0&&dB<5)add("nav",6*dB);const dP=s.stamps-p.stamps;if(dP>0&&dP<5)add("nav",12*dP);
  // 밥: 식당 직원 인연
  const dMl=s.meals-p.meals;if(dMl>0&&dMl<4&&bonds().staff){P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+10*dMl);}
  // 알바: 종류별 솜씨와 손재주 보너스
  if(s.gd!=null&&s.gd===p.gd){let earned=s.gtot-p.gtot;for(const id in s.gn){const d=(s.gn[id]||0)-(p.gn[id]||0);if(d>0&&d<5){add(GIGK[id]||"hand",10*d);add("hand",4*d);}}
    if(earned>0&&lv("hand")>0){const bonus=Math.round(earned*0.04*lv("hand")/100)*100;if(bonus>0){const got=T(()=>Balance.grant("gig","gig:hand",{money:bonus,why:"손재주"}),null);
      const m=got?got.money||0:(P.pay+=bonus,bonus);if(m>0)note(`🔧 손재주 보너스 +${m.toLocaleString()}원`,"","reward");s.gtot=Gigs.S.total||s.gtot;}}}
  // 버들골에서 쉬기
  if(!P.inside&&!s.riding&&dt>0&&dt<30){const a=budl();if(a&&Math.hypot(P.x-a.c[0],P.z-a.c[1])<a.r&&mv<0.5){restAcc+=dt;if(restAcc>=30&&Z.restDay!==day()){restAcc=0;Z.restDay=day();P.st=Math.min((window.Vitals?Vitals.stMax:100),P.st+15);try{window.Persona&&Persona.stressEvent&&Persona.stressEvent("rest",3,true);}catch(_){}
        setCond(Math.min(3,Z.cond+1),"버들골 바람을 쐬었다. 머리가 맑아졌다, 체력 +15");}}else restAcc=0;}
  // 약속
  apptTick();
  // 이번 주, 회고, 시험 결시
  if(!Z.wk||Z.wk.w!==wk()){const old=Z.wk;if(old&&isStu()&&!Z.exam[old.w]&&old.w<wk()&&(old.d0==null||old.d0<=old.w*7+4)){Z.exam[old.w]={miss:1};const gp=G.P.gpa;G.P.gpa=Math.max(0,gp-0.03);note("📝 지난주 시험을 보지 않았다","학점 −0.03");}
    Z.wk=wkSnap();}
  if(day()>=7&&wk()>Z.revW&&!QUIET&&!revQueued){revQueued=true;R.queue.push(review);}}
let revQueued=false,budlC=null;
function budl(){if(budlC!==null)return budlC;const a=G.D&&G.D.a&&G.D.a.find(a=>a.n==="버들골");if(!a){budlC=false;return null;}
  const c=[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];budlC={c,r:60,top:G.hAt(c[0],c[1])-6,label:"버들골",point:true};return budlC;}

/* ───────── 사건 카드 선택지 (솜씨가 있어야 보임) ───────── */
const EXTRA={
 shower:["nav",2,"건물 사이 처마 길로 돌아간다",()=>{A.xp(10,"길눈");return "공대 쪽 지붕 있는 길을 아는 사람만 아는 길. 한 방울도 안 맞았다.";}],
 shuttle_full:["body",3,"계단 지름길로 뛰어 올라간다",()=>{A.st(-4);A.xp(18,"지름길");return "단련된 다리로 셔틀보다 먼저 도착했다. 체력 −4";}],
 idcard:["talk",2,"관악당에 올리고 직접 전해 준다",()=>{G.P.rep+=3;A.xp(18,"선행");return "학생증 주인과 연락처를 주고받았다. 같은 교양 수업을 듣는 사이였다. 인맥 +3";}],
 senior_meal:["talk",3,"따라가서 졸업 선배 연락처까지 받는다",()=>{G.skipMinutes(50);A.st(35);G.P.rep+=4;A.xp(22,"인맥");return "순댓국 한 그릇에 인턴 정보 둘. 인맥 +4";}],
 group_proj:["talk",3,"역할을 깔끔하게 나눠 공지한다",()=>{G.P.gpa=Math.min(4.3,G.P.gpa+0.05);A.xp(22,"조율");return "표 하나로 정리하니 다들 군말 없이 움직였다. 학점 +0.05, 체력은 그대로";}],
 sugang:["hand",2,"수강 신청 요령대로 침착하게 누른다",()=>{A.xp(25,"수강 성공");return "새로고침 대신 정확한 한 번. 원하던 교양을 잡았다.";}],
 prof_hall:["study",3,"예습한 내용으로 깊게 질문한다",()=>{G.P.gpa=Math.min(4.3,G.P.gpa+0.04);A.xp(18);return "교수님이 '연구실에 한번 와요'라고 하셨다. 학점 +0.04";}],
 lab_conflict:["talk",3,"두 연구실 일정표를 맞춰 준다",()=>{A.stat("paper",6,0,100);A.mental(4);A.xp(18);return "옆 연구실이 고맙다며 장비 시간을 더 줬다. 논문 +6%, 멘탈 +4";}],
 simple_fix:["study",4,"스크립트로 그림을 다시 뽑는다",()=>{A.st(-8);A.stat("paper",10,0,100);A.xp(22);return "예전에 짜 둔 코드 덕에 두 시간 만에 끝났다. 논문 +10%, 체력 −8";}],
 lab_dinner:["talk",2,"한 시간만 있다가 웃으며 나온다",()=>{G.skipMinutes(60);A.mental(15);A.stat("paper",2,0,100);A.xp(12);return "분위기도 챙기고 실험도 챙겼다. 멘탈 +15, 논문 +2%";}],
 reviewer2:["study",5,"리뷰어 논문의 한계를 정확히 짚는다",()=>{A.stat("paper",10,0,100);A.xp(25,"반박 성공");return "에디터가 '설득력 있는 답변'이라고 했다. 논문 +10%";}],
 grade_mail:["talk",2,"짧고 친절한 답장과 예시 답안",()=>{G.skipMinutes(10);if(A.R.role==="prof")A.R.s.evalBonus=(A.R.s.evalBonus||0)+0.15;A.xp(12);return "10분 만에 끝. 학생이 '이해됐습니다!'라고 답장했다.";}],
 committee:["talk",4,"다른 교수님과 반씩 나눠 맡자고 제안",()=>{G.P.rep+=2;A.xp(18);return "학과장님이 좋은 생각이라며 웃었다. 인맥 +2, 제안서 시간은 지켰다.";}],
 president:["hand",2,"고장 난 게시판 자석부터 고쳐 둔다",()=>{G.P.rep+=3;A.xp(18);return "순시 때 '여긴 관리가 잘 되네요' 한마디. 인맥 +3";}],
 festival_booth:["talk",3,"규정 안에서 되는 방법을 찾아 준다",()=>{A.R.cnt.desk++;A.R.cnt.deskOk++;G.P.rep+=2;A.xp(15);return "보완 서류로 접수 처리. 회장이 고맙다고 음료를 보냈다. 인맥 +2";}],
 lost_fresh:["nav",3,"공대 가는 숨은 오솔길을 알려 준다",()=>{A.R.cnt.guide++;G.P.rep+=2;A.xp(22,"길 안내");return "5분 만에 도착했다는 감사 문자가 왔다. 인맥 +2";}],
 fork:["nav",3,"능선과 계곡 사이 숨은 샛길",()=>{A.st(2);A.R.climb+=40;A.xp(18,"샛길");return "그늘과 전망을 다 챙겼다. 오르막 +40m, 체력 +2";}],
 wifi:["hand",2,"공유기를 재부팅하고 제출",()=>{A.xp(12);return "랜선을 뽑았다 꽂으니 살아났다. 3분 전 제출.";}],
 coffee:["hand",3,"텀블러를 꺼내 할인받는다",()=>{A.pay(-2200);A.st(15);A.mental(5);return "텀블러 할인 300원. 체력 +15";}]};
let hintNext=null;
function hookEvents(){const EV=A.EVENTS||[];for(const e of EV){const x=EXTRA[e.id];if(!x||e.__grow)continue;e.__grow=1;const base=e.ch;const [k,need_,lbl,fn]=x;
    const opt=["🔓 "+SK[k].n+" "+need_+": "+lbl,()=>{add(k,6,true);return fn();}];
    Object.defineProperty(e,"ch",{configurable:true,get(){if(lv(k)>=need_)return base.concat([opt]);
      if(!hintNext){hintNext=`🔒 ${SK[k].e} ${SK[k].n} ${need_}이면 다른 길이 보일 텐데`;setTimeout(()=>{const b=$("cbody");if(hintNext&&b&&b.querySelector(".evc")&&!b.querySelector(".grow-lock"))b.insertAdjacentHTML("beforeend",`<p class="note grow-lock">${E(hintNext)}</p>`);hintNext=null;},0);}
      return base;},set(v){/* 다른 모듈이 바꿔도 무시하지 않게 */Object.defineProperty(e,"ch",{value:v,writable:true,configurable:true});}});}}

/* ───────── 인연 약속 ───────── */
const AK={
 meal:{n:"학식 같이 먹기",e:"🍱",win:[[11.5,13.5],[17.5,19]],place:n=>{const F=G.FOODS.filter(b=>b.k==="food");return (F.length?F:G.FOODS)[hash(n.name)%(F.length||G.FOODS.length)];},
   fx:()=>{A.st(20);add("talk",8,true);return "체력 +20";},line:["\"여기 제육 맛집인 거 알아?\" 식판 위로 수다가 이어졌다.","반찬 하나씩 바꿔 먹었다. 별것 아닌데 웃음이 났다."]},
 study:{n:"도서관에서 같이 공부",e:"📚",win:[[14,17]],place:()=>G.LIB,
   fx:()=>{R.cnt.study=(R.cnt.study||0)+30;add("study",15,true);return "공부 30분 인정, 공부 솜씨";},line:["말없이 나란히 앉아 있었을 뿐인데 진도가 두 배로 나갔다.","모르는 문제를 서로 설명해 주다 보니 둘 다 이해했다."]},
 walk:{n:"버들골 산책",e:"🌿",win:[[17,19.5]],place:()=>budl(),
   fx:()=>{setCond(Math.min(3,Z.cond+1));add("nav",8,true);try{window.Persona&&Persona.stressEvent&&Persona.stressEvent("rest",2,true);}catch(_){}return "컨디션 한 단계 회복, 스트레스 조금";},line:["잔디에 앉아 해 지는 관악산을 봤다. 말이 필요 없었다.","풍산마당 계단에 앉아 서로의 고민을 하나씩 털어놨다."]},
 club:{n:"학생회관에서 수다",e:"☕",win:[[19,21.5]],place:()=>G.SU,
   fx:()=>{G.P.rep+=1;add("talk",12,true);return "인맥 +1, 말솜씨";},line:["학관 라운지에서 시간 가는 줄 몰랐다. 다음 약속도 잡혔다.","자판기 커피 두 잔으로 두 시간을 떠들었다."]}};
const LIKE={fresh:["club","meal"],senior:["meal","walk"],grad:["study","meal"],prof:["study","walk"],staff:["walk","club"],club:["club","walk"],tour:["walk","meal"]};
function npcOf(a){return a&&G.npcs.find(n=>n.id===a.id&&n.name===a.name);}
function apptPlace(a){const k=AK[a.kind];if(a.b!=null&&G.B[a.b])return G.B[a.b];return k.place(npcOf(a)||{name:a.name});}
function slotFor(kind){const k=AK[kind],h=H(),d=day();for(const w of k.win)if(h<w[1]-0.5)return {day:d,h0:w[0],h1:w[1]};return {day:d+1,h0:k.win[0][0],h1:k.win[0][1]};}
const hm=h=>`${Math.floor(h)}:${String(Math.round((h%1)*60)).padStart(2,"0")}`;
function makeAppt(n,kind){const k=AK[kind];if(!k||!n)return null;const s=slotFor(kind);const pl=k.place(n);if(!pl)return null;
  Z.appt={id:n.id,name:n.name,arch:n.arch,kind,day:s.day,h0:s.h0,h1:s.h1,b:pl.i!=null&&G.B[pl.i]===pl?pl.i:null};
  note(`🤝 ${n.name}와 약속`,`${s.day===day()?"오늘":"내일"} ${hm(s.h0)}~${hm(s.h1)}, ${k.n}`,"quest");return Z.appt;}
function apptCard(n){const L=window.RPGLife;const like=LIKE[n.arch]||[];
  G.cardOpen("🤝 약속 잡기",`${n.name}, ${L?L.heartStr(n):""}`,`<p>언제, 어디서 볼까요? 시간에 맞춰 그 자리에 가면 함께 시간을 보내요. 못 가면 서운해해요.</p><p class="note">${like.length?`${E(n.name)}은(는) ${like.map(k=>AK[k].n).join(", ")}을(를) 좋아하는 것 같다.`:""}</p>`);
  for(const kind of Object.keys(AK)){const s=slotFor(kind),k=AK[kind];G.act(`${k.e} ${k.n} (${s.day===day()?"오늘":"내일"} ${hm(s.h0)}~${hm(s.h1)})${like.includes(kind)?" ♥":""}`,()=>{makeAppt(n,kind);G.closeCard();},like[0]===kind);}
  G.act("다음에",G.closeCard);}
function apptHere(a){const pl=apptPlace(a);if(!pl)return false;const P=G.P;if(pl.point)return !P.inside&&Math.hypot(P.x-pl.c[0],P.z-pl.c[1])<(pl.r||40);return P.inside===pl;}
let apptBusy=false;
function apptTick(){const a=Z.appt;if(!a)return;const d=day(),h=H();
  if(d>a.day||(d===a.day&&h>=a.h1)){const n=npcOf(a);Z.appt=null;Z.apptMiss++;if(n&&window.RPGLife)RPGLife.addFr(n,-25);note(`💔 ${a.name}와의 약속을 놓쳤다`,"우정 −25","social");return;}
  if(d===a.day&&h>=a.h0&&apptHere(a)&&!apptBusy){if($("card").hidden)fulfil();
    else if(G.P.inside&&!a.ping&&[...document.querySelectorAll("#cacts button")].some(x=>x.textContent==="나가기")){a.ping=1;G.renderBuildingCard(G.P.inside);}}}
function fulfil(){const a=Z.appt;if(!a)return false;const n=npcOf(a),k=AK[a.kind];Z.appt=null;Z.apptOk++;
  const like=(LIKE[a.arch]||[]).includes(a.kind);let pts=Math.round(40*(like?1.5:1)*(1+0.08*lv("talk")));
  if(n&&window.RPGLife)RPGLife.addFr(n,pts);if(n){n.rel=(n.rel||0)+1;n.met=true;}
  // 함께하는 동안 NPC가 옆에 와 있게(밖에 있을 때만)
  if(n&&!G.P.inside&&n.x!=null){n.x=G.P.x+1.6;n.z=G.P.z+0.8;}
  const fx=k.fx();T(()=>Balance.grant("social","appt:"+a.id,{xp:25,why:"약속"}),null)||A.xp(25,"약속");
  const line=k.line[hash(a.name+day())%k.line.length];
  apptBusy=true;G.cardOpen(`${k.e} ${a.name}와 ${k.n}`,like?"좋아하는 일이었다":"약속을 지켰다",`<p>${E(line)}</p><p class="note">우정 +${pts}${like?" (좋아하는 일 ×1.5)":""}, ${E(fx)}, 경험치 +25</p>`);
  G.act("좋았다",()=>{apptBusy=false;if(G.P.inside)G.renderBuildingCard(G.P.inside);else G.closeCard();},true);setTimeout(()=>{apptBusy=false;},3000);return true;}

/* ───────── 주간 시험 ───────── */
function examKind(){const s=T(()=>window.RPGLife.semNow(),null);const id=s&&s.id;return id==="exam"?["중간고사",2]:id==="exam2"?["기말고사",2]:["주간 쪽지시험",1];}
function examOpen(){return isStu()&&wd()===4&&H()>=10&&H()<18&&!Z.exam[wk()];}
function examScore(){const w=Z.wk||wkSnap();const study=Math.max(0,(R.cnt.study||0)-w.study),att=Math.max(0,(R.cnt.attend||0)-w.attend),miss=Math.max(0,countMiss()-w.miss);
  const salt=T(()=>Balance.state().salt,"")||"";const luck=(hash(salt+"|exam|"+wk()+"|"+R.role)%11)-5;
  const parts=[["기본",40],["이번 주 공부 "+Math.floor(study)+"분",Math.min(25,Math.round(study/6))],["출석 "+att+"번",Math.min(15,att*3)-Math.min(10,miss*3)],
    ["📖 공부 솜씨 Lv "+lv("study"),Math.round(2.5*lv("study"))],["지능 "+stat("INT"),Math.round(stat("INT")*0.8)],["컨디션 "+COND[Z.cond][1],[-12,-5,0,5][Z.cond]],["시험 운",luck]];
  {const lp=T(()=>window.LectureFun.examPart(wk()),null);if(lp)parts.push(lp);} /* 수업 카드에서 배운 것 문제(lecture-fun.js) */
  const score=cl(parts.reduce((a,p)=>a+p[1],0),0,100);return {parts,score};}
const GRADES=[[90,"A+",0.12],[85,"A",0.09],[80,"A−",0.06],[75,"B+",0.03],[70,"B",0.01],[65,"B−",0],[60,"C+",-0.02],[50,"C",-0.04],[40,"D",-0.07],[0,"F",-0.1]];
function exam(b){if(!isStu())return null;const [nm,wt]=examKind();const {parts,score}=examScore();const g=GRADES.find(x=>score>=x[0]);
  const dg=Math.round(g[2]*wt*100)/100;const P=G.P;const g0=P.gpa;P.gpa=cl(P.gpa+dg,0,4.3);G.skipMinutes(60);A.st(-10);
  Z.exam[wk()]={s:score,g:g[1],k:nm};const xp=Math.round(score*0.8*wt);T(()=>Balance.grant("study","exam:"+wk(),{xp,why:nm}),null)||A.xp(xp,nm);add("study",10,true);
  if(wt>1&&g[1]==="A+")T(()=>X._.give("exam_crown",true));
  const sch=T(()=>Gigs.S&&P.gpa>=3.3,false);
  {G.cardOpen(`📝 ${nm} 결과: ${g[1]}`,`${score}점, 학점 ${g0.toFixed(2)} → ${P.gpa.toFixed(2)}`,`<dl class="sum">${parts.map(p=>`<dt>${E(p[0])}</dt><dd>${p[1]>0?"+":""}${p[1]}</dd>`).join("")}</dl>
    <p class="note">${wt>1?"학기 시험 주간이라 학점 변화 두 배. ":""}${sch?"학점 3.3 이상이면 알바 게시판에서 성적 장학금을 받을 수 있어요.":"학점 3.3을 넘기면 성적 장학금이 열려요."} 공부 시간과 출석, 잠이 다음 시험을 바꿔요.</p>`);
    G.act("확인",()=>{if(b&&G.P.inside===b)G.renderBuildingCard(b);else G.closeCard();},true);}
  return {score,grade:g[1],dg};}

/* ───────── 주간 회고와 다짐 ───────── */
function review(){revQueued=false;const w=wk();if(w<=Z.revW){return;}const prevW=Z.revW;Z.revW=w;
  const snap0=Z.revSnap||{};const now=Object.fromEntries(KEYS.map(k=>[k,lv(k)]));
  const ups=KEYS.filter(k=>now[k]>(snap0[k]||0)).map(k=>`${SK[k].e} ${SK[k].n} ${snap0[k]||0} → ${now[k]}`);
  const sl=Z.sleeps.filter(s=>s.d>=prevW*7&&s.d<w*7);const good=sl.filter(s=>s.c===3).length,bad=sl.filter(s=>s.c===0).length;
  const ex=Z.exam[w-1];const gp=G.P.gpa,g0=Z.gpa0==null?gp:Z.gpa0;
  let bonus="";if(Z.focus&&Z.focusW===w-1&&now[Z.focus]>Z.focusL){const got=T(()=>Balance.grant("daily","grow:focus:"+w,{xp:60,why:"다짐"}),null);if(!got)A.xp(60,"다짐");bonus=`<p>✅ 지난주 다짐(${SK[Z.focus].e} ${SK[Z.focus].n})을 지켰다! 경험치 +60</p>`;}
  const okA=Z.apptOk-(snap0._ok||0),missA=Z.apptMiss-(snap0._miss||0);
  Z.revSnap={...now,_ok:Z.apptOk,_miss:Z.apptMiss};Z.gpa0=gp;
  G.cardOpen(`🗓️ ${w}주차 회고`,"지난 7일 돌아보기, 다음 주 다짐 고르기",`${bonus}<dl class="sum"><dt>오른 솜씨</dt><dd>${ups.length?E(ups.join(", ")):"없음. 한 가지를 꾸준히 해 보자"}</dd>
    <dt>잠</dt><dd>푹 잔 밤 ${good}, 밤샘 ${bad} (지금 ${COND[Z.cond][0]} ${COND[Z.cond][1]})</dd><dt>약속</dt><dd>지킴 ${okA}, 놓침 ${missA}</dd>
    ${isStu()?`<dt>시험</dt><dd>${ex?ex.miss?"결시":`${E(ex.k)} ${ex.g} (${ex.s}점)`:"없음"}</dd><dt>학점</dt><dd>${g0.toFixed(2)} → ${gp.toFixed(2)}</dd>`:""}</dl>
    <p>다음 주에는 무엇에 힘을 줄까요? 고른 솜씨는 1.5배로 오르고, 한 단계 이상 올리면 다음 회고에서 보너스가 있어요.</p>`);
  for(const k of KEYS)G.act(`${SK[k].e} ${SK[k].n} (Lv ${lv(k)})`,()=>{setFocus(k);G.closeCard();},k===KEYS.reduce((a,b)=>lv(b)<lv(a)?b:a));G.act("다짐 없이",G.closeCard);}
function setFocus(k){if(!SK[k])return;Z.focus=k;Z.focusW=wk();Z.focusL=lv(k);note(`🎯 이번 주 다짐: ${SK[k].e} ${SK[k].n}`,"이 솜씨가 1.5배로 오른다","quest");}

/* ───────── 솜씨 카드 ───────── */
function stat(k){return T(()=>X._.stat(k),0);}
function bar(k){const s=Z.sk[k];const p=s.l>=MAXL?100:Math.round(100*s.x/need(s.l));return `<div class="bar" style="height:5px;margin:2px 0 6px"><i style="width:${p}%"></i></div>`;}
function card(){if(!G)return;const b=bonds();const a=Z.appt;
  const rows=KEYS.map(k=>{const s=SK[k];return `<div><b>${s.e} ${s.n} Lv ${lv(k)}</b>${Z.focus===k&&Z.focusW===wk()?" 🎯":""} <small class="note">${E(s.d)}</small><br><small>${E(effTxt(k))}${lv(k)>=3?`, ${({INT:"지능",STA:"체력",CHA:"매력",LUK:"운"})[s.st]} +${Math.floor(lv(k)/3)}`:""}</small>${bar(k)}</div>`;}).join("");
  const bl=Object.keys(b).filter(k=>BOND_TXT[k]).map(k=>`<li>${E(b[k].name)} (${E(ARCHN[k]||k)}) ${E(BOND_TXT[k])}</li>`).join("");
  G.cardOpen("🌱 솜씨와 컨디션",`${COND[Z.cond][0]} ${COND[Z.cond][1]}, 경험치 ×${condMul()}`,`${rows}
   <h4 style="margin:6px 0 2px">약속</h4><p class="note">${a?`${E(a.name)}, ${a.day===day()?"오늘":"내일"} ${hm(a.h0)}~${hm(a.h1)} ${E(AK[a.kind].n)}`:"♥2 이상인 사람에게 말을 걸어 약속을 잡아 보세요."} 지킨 약속 ${Z.apptOk}, 놓친 약속 ${Z.apptMiss}</p>
   <h4 style="margin:6px 0 2px">인연 혜택 (♥5)</h4>${bl?`<ul class="note">${bl}</ul>`:`<p class="note">교수, 고학번, 대학원생, 새내기, 식당 직원과 ♥5가 되면 혜택이 생겨요.</p>`}
   <p class="note">잠: 24시 전에 자면 상쾌, 밤을 새우면 녹초. 낮잠(기숙사)과 버들골 쉬기로 회복.${isStu()?" 금요일 10~18시 강의동에서 이번 주 시험.":""}</p>`);
  if(!(Z.focus&&Z.focusW===wk()))for(const k of KEYS)G.act(`🎯 ${SK[k].n}`,()=>{setFocus(k);card();});
  G.act("닫기",G.closeCard,true);}

/* ───────── 저장 ───────── */
function collect(){return JSON.parse(JSON.stringify(Z));}
function applyS(o){if(!o||typeof o!=="object")return;const f=fresh();Z=Object.assign(f,o);for(const k of KEYS){const s=(o.sk||{})[k]||{};Z.sk[k]={x:+s.x||0,l:cl(+s.l||0,0,MAXL)};}Z.cond=cl(+Z.cond||0,0,3);if(!Array.isArray(Z.sleeps))Z.sleeps=[];if(!Z.exam||typeof Z.exam!=="object")Z.exam={};P0=null;revQueued=false;bondC.t=0;}

/* ───────── 붙이기 ───────── */
function boot(){X=window.RPGX;if(!X||!X._life||!X._deep||!window.RPG||!window.RPG._||!window.__g||!window.RPGSave){setTimeout(boot,80);return;}
  if(!X._goals&&(boot.n=(boot.n||0)+1)<60){setTimeout(boot,80);return;}
  G=window.__g;A=window.RPG._;R=window.__rpg;
  const base={...X};const chain=(k,fn)=>{X[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  // 능력치 보너스(전투, 스킬이 읽는 RPGX._.stat)
  if(X._&&X._.stat&&!X._.stat.__grow){const f=X._.stat;X._.stat=k=>f(k)+statBonus(k);X._.stat.__grow=1;}
  // 경험치 배율(컨디션), 운(고학번 인연, 길눈 운 보너스)
  const bx=X.xpMul;X.xpMul=(...a)=>((bx?bx(...a):1)||1)*(R.started?condMul():1);
  const bl=X.luck;X.luck=(...a)=>((bl?bl(...a):0)||0)+(bonds().senior?0.05:0)+statBonus("LUK")*0.015;
  chain("start",()=>{P0=null;Z.awake=null;});
  const bsr=X.statRows;X.statRows=(...a)=>{const r=(bsr?bsr(...a):null)||[];return R.started?r.concat([["컨디션",COND[Z.cond][0]+" "+COND[Z.cond][1]]]):r;};
  const bsh=X.sideHTML;X.sideHTML=()=>{const prev=bsh?bsh()||"":"";if(!R.started)return prev;const a=Z.appt;
    return prev+`<div class="note grow-line" style="cursor:pointer" title="솜씨 카드 열기">🌱 ${KEYS.map(k=>SK[k].e+lv(k)).join(" ")} ${COND[Z.cond][0]}${a?` 🤝 ${E(a.name)} ${hm(a.h0)}`:""}</div>`;};
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+`<h4 style="margin:6px 0 2px">솜씨</h4><p>${KEYS.map(k=>`${SK[k].e} ${SK[k].n} ${lv(k)}`).join(", ")}, 컨디션 ${COND[Z.cond][0]} ${COND[Z.cond][1]} <button type="button" class="grow-open">🌱 솜씨 카드</button></p>`;
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest(".grow-line,.grow-open");if(t){e.preventDefault();card();}});
  chain("storyTalk",t=>{if(!R.started||!t||t.fake||R.role==="cat"||R.role==="duck")return;const L=window.RPGLife;if(!L||!L.hearts)return;
    if(Z.appt&&Z.appt.id===t.id&&Z.appt.name===t.name){const a=Z.appt;const body=$("cbody");if(body)body.insertAdjacentHTML("beforeend",`<p class="note">🤝 약속: ${a.day===day()?"오늘":"내일"} ${hm(a.h0)}~${hm(a.h1)}, ${E(AK[a.kind].n)}</p>`);return;}
    if(!Z.appt&&L.hearts(t)>=2)G.act("🤝 약속 잡기",()=>apptCard(t));});
  chain("bcard",b=>{if(!R.started)return;const P=G.P,h=H();const a=Z.appt;
    if(a&&a.day===day()&&h>=a.h0&&h<a.h1&&apptPlace(a)===b)G.act(`🤝 ${a.name} 만나기 (${AK[a.kind].n})`,()=>fulfil(),true);
    if(examOpen()&&(G.LECTS||[]).includes(b)){const [nm,wt]=examKind();G.act(`📝 이번 주 시험: ${nm}${wt>1?" (학점 두 배)":""}`,()=>{if(T(()=>window.LectureFun.preExam(nm,wt,b,()=>exam(b)),false))return;exam(b);},true);}
    if((G.DORMS||[]).includes(b)&&h>=12&&h<18&&Z.napDay!==day()&&R.role!=="cat"&&R.role!=="duck")G.act("😴 낮잠 (1시간)",()=>{Z.napDay=day();G.skipMinutes(60);A.st(25);setCond(Math.min(2,Math.max(Z.cond,0)+1),"한숨 자고 나니 개운하다, 체력 +25");G.renderBuildingCard(b);});});
  chain("frame",()=>{const now=performance.now();if(now-(tick.t||0)<500)return;tick.t=now;try{tick();}catch(e){console.warn("grow tick",e);}});
  hookEvents();
  try{RPGSave.register("grow",{collect,apply:applyS});}catch(_){}
  // 추적기: 약속 장소
  try{window.QuestNav&&QuestNav.register(()=>{const a=Z.appt;if(!a||!R.started)return [];const pl=apptPlace(a);if(!pl)return [];const k=AK[a.kind];
      const o={id:"grow:appt:"+a.id+":"+a.day,title:`🤝 ${a.name}와 ${k.n}`,sub:`${a.day===day()?"오늘":"내일"} ${hm(a.h0)}~${hm(a.h1)}`,kind:"side",reward:40,startsIn:Math.max(0,Math.round(((a.day*24+a.h0)-(day()*24+H()))*60))};
      if(pl.point){o.x=pl.c[0];o.z=pl.c[1];o.r=pl.r||40;}else{o.b=pl;o.inside=true;}return [o];},"인연 약속");}catch(_){}
  if(isStu())try{window.QuestNav&&QuestNav.register(()=>examOpen()?[{id:"grow:exam:"+wk(),title:"📝 이번 주 시험",sub:"강의동 아무 곳, 18시까지",kind:"class",b:(G.LECTS||[])[0],inside:true,reward:50}]:[],"주간 시험");}catch(_){}
  X._grow=window.Grow;
  console.log("[Grow] ready");}
window.Grow={get Z(){return Z;},SK,AK,lv,add:(k,x)=>add(k,x,true),card,cond:()=>Z.cond,setCond,sleepAt,appt:()=>Z.appt,makeAppt,fulfil,exam,examScore,review,setFocus,stat,bonds,collect,apply:applyS,tick:()=>tick(),_base:()=>P0};
boot();
})();
