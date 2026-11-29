/* 관악 RPG 신분 확장과 직업 단계 (jobs-ext.js) — window.JobsExt
   사용자 "직업군으로 스님 이랑 목사 도 넣고, 스님은 자운암에서 스폰되게 해. 그리고 예를 들어 등산객은 전직으로 등산왕, 산신령까지 할 수 있게
   직업군별 내용도 넣으려고 하는데, 여러 단계의 전직으로 만들고, 전직 조건도 만들어둬. 그리고 재밌는 직업도 더 생각해봐".
   1) 새 신분: 스님(자운암에서 시작, 새벽 예불, 산길 쓸기, 쉼터 차 공양, 명상 MP 보너스, 마음 다스리기), 목사(학생회관 근처, 경청, 고민 상담,
      동아리 모임 지도, 격려), 재밌는 직업 넷: 캠퍼스 고양이 집사, 도서관 사서, 관악산 다람쥐(히든, 동물), 캠퍼스 크리에이터.
      종교인은 존중하는 톤으로 쓴다: 웃음거리로 쓰지 않고, 교리를 말하지 않고, 어느 종교가 낫다고 하지 않는다. 실제 교회 이름, 실존 인물 없음.
      자운암은 지금도 기도하러 오는 실제 암자라서 스님은 '그곳의 스님'이 아니라 그 길을 오가는 가상의 수행자로 쓰고, 소임(주지 등) 이름은 쓰지 않는다.
   2) 직업 단계(🪜): 모든 신분에 기본 + 4단계(Lv 10, 25, 40, 60). 단계는 레벨 + 조건(솜씨, 퀘스트, 몬스터, 보스, 기록, 수집, 업적, 인연, 학점, 역할 수치)
      + 단계 시험(실제 장소 2~3과제, 추적기에 뜸) + 오름식(칭호). 기존 rpg-peak의 1/2/3차 전직(갈래 둘)은 그대로 두고, 2단계는 1차 전직,
      3단계는 2차 전직, 4단계는 3차 전직을 한 뒤에 열린다. 단계 이름은 갈래마다 다를 수 있다(by).
      시험 과제의 자리(tgP), 값(cV), 판정(atTg)과 칭호, 알림, 보상은 rpg-peak의 확장 고리 Peak._ext를 빌려 쓴다.
   3) 새 신분의 1/2/3차 전직 갈래는 Peak.SPECS, Peak.JOBX에 넣는다(스님, 목사). 재밌는 직업은 공통 갈래(현장파, 사람파)를 쓴다.
   저장 RPGSave.register("jobsext"). 옛 세이브는 빈 상태로 시작(단계 0). 보상은 Balance.grant. 치트를 쓴 판은 관악당에 알리지 않는다.
   API: window.JobsExt = {Z, LAD, ROLES, card(), day(), start(), stageOf(role), can(stage), conds(role,stage), steps(role,stage), name(role,stage), val(c), apply, collect} */
(function(){
"use strict";
if(window.JobsExt)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const $=id=>document.getElementById(id);
const QUIET=!!(typeof navigator!=="undefined"&&navigator.webdriver)&&!/[?&]rpg=1/.test((typeof location!=="undefined"&&location.search)||"");
let G=null,A=null,R=null,X=null,PX=null;
const LV=[0,10,25,40,60];
const day=()=>G.dayIdx(),H=()=>G.hourOf();

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,rank:{},trial:{},r:{},told:{},meta:{jaun:0,atJaun:0},cd:{},st:{}});
let Z=fresh();
const my=role=>Z.r[role||R.role]||(Z.r[role||R.role]={});
const today=(o,k)=>o[k]===day();

/* ───────── 위치 도우미 ───────── */
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const door=b=>b?(G.NODES&&G.NODES[b.door]?[G.NODES[b.door][0],G.NODES[b.door][1]]:[b.c[0],b.c[1]]):null;
const poiC=(re,fb)=>T(()=>{const p=G.poiBy(re);return p?[p.c[0],p.c[1]]:null;},null)||fb;
const jaunC=()=>poiC(/^자운암$/,[278,1452]);
const jahaC=()=>T(()=>cen(G.JAHA.p),[76,144]);
const budleC=()=>T(()=>cen(G.BUDLE.p),null)||[G.GATE[0],G.GATE[1]];
const engB=()=>T(()=>{const l=G.LABS.filter(b=>b.c[1]>400);return l[0]||G.LABS[0]||G.LIB;},null);
const near=(c,r)=>!!c&&!G.P.inside&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<(r||24);
const elev=()=>T(()=>G.hAt(G.P.x,G.P.z)+G.BASE,0);
const onMountain=()=>!G.P.inside&&!G.P.riding&&elev()>140;
const inLib=b=>!!b&&(b===G.LIB||(G.LIBS||[]).includes(b)||b.k==="library");
const isFood=b=>!!b&&((G.FOODS||[]).includes(b)||b.k==="food"||b===G.SU);
function moveTo(c){if(!c)return;const P=G.P;if(P.inside&&G.exitBuilding)G.exitBuilding();const f=T(()=>G.freeSpot(c[0],c[1],c[0]+1,c[1]+1),c);P.x=f[0];P.z=f[1];P.mt=null;P.route=[];}
function setJobQuest(title,c,label){const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="job"));
  if(c)P.quests.unshift({rpg:true,kind:"job",type:"rpg",target:{c:[c[0],c[1]],top:G.hAt(c[0],c[1])-6,label:label||"",point:true},title,from:{name:A.roleOf().name,rel:0},done:false});G.markSide&&G.markSide();}
const SHELTERS=[["yaksu",L("약수정 쉼터","Yaksujeong Shelter"),()=>poiC(/^약수정$/,[-342,1446])],["pagoda",L("파고다쉼터","Pagoda Shelter"),()=>poiC(/^파고다쉼터$/,[-338,1617])],
 ["camp",L("관악산 제4야영장","Gwanaksan Campsite 4"),()=>poiC(/제4야영장/,[-267,1723])],["jaun",L("자운암 아래 쉼터","Rest spot below Jaunam"),()=>jaunC()]];

/* ───────── 보상, 알림 ───────── */
const PE=()=>(window.Peak&&Peak._ext)||null;
function gr(kind,target,o){const B=window.Balance;if(B&&B.grant)return B.grant(kind,target,o);const r={};if(o.xp){A.xp(o.xp,o.why||"");r.xp=o.xp;}if(o.money){G.P.pay+=o.money;r.money=o.money;}if(o.rep){G.P.rep+=o.rep;r.rep=o.rep;}return r;}
function note(t,txt,type){if(QUIET)return;const p=PE();if(p&&p.note){p.note(t,txt,type,()=>card());return;}G.toast(t+(txt?", "+txt:""));}
const cheat=()=>T(()=>!!(window.Cheat&&(Cheat.used||Cheat.free)),false);
const xp=(n,why)=>{try{A.xp(n,why||L("직업","Job"));}catch(_){}};
const mpMax=()=>T(()=>Vitals.mpMax(),T(()=>Vitals.mpMax,60));

/* ═════════ 새 신분 ═════════ */
const ROLES={
 monk:{name:L("스님","Buddhist Monk"),icon:"📿",color:"#9c8a6b",tag:L("스님","Monk"),look:"monk",
   pitch:L("관악산 자운암 아래에서 새벽 예불 종소리와 함께 하루를 엽니다. 산길을 쓸고, 등산객 쉼터에서 따뜻한 차를 나누고, 가만히 앉아 마음을 고릅니다. 겨루기보다 비켜 가는 길을 압니다.",
     "Your day begins below Jaunam Hermitage on Gwanaksan with the dawn bell. Sweep the trail, share warm tea at the hikers' shelters, and sit still to settle the mind. You know the way around a fight, not through it."),
   ability:L("마음 다스리기(상태 이상 풀기, 몬스터를 진정시켜 겨루지 않고 지나가기), 명상(MP가 더 빨리 참), 차 공양","Calm the Mind (clear status effects, calm a monster and pass without a bout), meditation (faster MP), tea offering"),
   goals:[["dawn",L("새벽 예불","Dawn service"),3],["sweep",L("산길 쓸기(m)","Trail swept (m)"),600],["tea",L("차 공양","Tea shared"),8],["calm",L("마음 다스리기","Calm the Mind"),4]],
   stats:{STA:5,INT:4,CHA:4,LUK:2},main:"STA",
   sched:[{h:4,m:30,b:"자운암",what:L("새벽 예불","Dawn service")},{h:7,m:0,b:"자운암",what:L("산길 쓸기","Sweeping the trail")},{h:11,m:0,b:"약수정",what:L("쉼터 차 공양","Tea at the shelter")},{h:15,m:0,b:"자운암",what:L("좌선","Sitting meditation")},{h:19,m:0,b:"자운암",what:L("저녁 예불","Evening service")}]},
 pastor:{name:L("목사","Pastor"),icon:"🕊️",color:"#6b83a8",tag:L("목사","Pastor"),look:"pastor",
   pitch:L("학생회관 동아리방 근처에서 캠퍼스 사람들의 이야기를 듣습니다. 학내 종교 동아리 모임을 돕고, 시험과 진로와 외로움을 털어놓는 학생 곁에 앉아 끝까지 들어 줍니다. 말보다 귀가 먼저입니다.",
     "Near the Student Center club rooms, you listen to campus people. Help the campus faith club meet, and sit beside students worried about exams, careers, and loneliness until they finish. Ears first, words second."),
   ability:L("경청(인연이 더 빨리 깊어짐, 작은 미담이 잘 생김), 고민 상담 창구, 격려 한마디","Listening (bonds deepen faster, small acts of kindness happen more), counseling desk, a word of encouragement"),
   goals:[["listen",L("이야기 들어 주기","Stories listened to"),6],["counsel",L("고민 상담","Counseling sessions"),3],["club",L("동아리 모임 돕기","Club meetings helped"),2],["kind",L("작은 미담","Small kindnesses"),2]],
   stats:{STA:3,INT:4,CHA:6,LUK:2},main:"CHA",
   sched:[{h:8,m:30,b:"학생회관",what:L("아침 나눔 돕기","Helping with breakfast")},{h:12,m:0,b:"학생회관",what:L("고민 상담 창구","Counseling desk")},{h:16,m:0,b:"버들골",what:L("학생들과 산책","Walking with students")},{h:19,m:0,b:"학생회관",what:L("동아리 모임","Club meeting")}]},
 butler:{name:L("캠퍼스 고양이 집사","Campus Cat Carer"),icon:"🥫",color:"#d9a066",tag:L("집사","Cat carer"),look:"senior",
   pitch:L("캠퍼스 고양이들의 급식소를 돕니다. 사료와 물을 채우고, 아픈 데는 없는지 멀리서 살피고, 사람 음식을 주려는 사람에게는 정중하게 말립니다. 고양이는 집사를 고르지 않지만, 집사는 매일 옵니다.",
     "Make the rounds of the campus cats' feeding stations. Fill food and water, check from a distance that nobody is hurt, and politely stop people from feeding them human food. Cats don't pick their carers, but carers show up every day."),
   ability:L("급식소 채우기, 건강 살피기, 느린 눈 깜빡임(동물과 겨룰 때 경계가 잘 풀림)","Fill feeding stations, health checks, slow blink (animals relax faster in bouts)"),
   goals:[["feed",L("급식소 채우기","Stations filled"),8],["check",L("건강 살피기","Health checks"),3],["cats",L("만난 캠퍼스 고양이","Campus cats met"),3],["polite",L("사람 음식 말리기","Human food politely stopped"),2]],
   stats:{STA:4,INT:3,CHA:5,LUK:3},main:"CHA",
   sched:[{h:7,m:0,b:"자하연",what:L("급식소 순회","Feeding station rounds")},{h:12,m:0,b:"학생회관",what:L("물그릇 갈기","Changing water bowls")},{h:17,m:0,b:"버들골",what:L("급식소 순회","Feeding station rounds")}]},
 librarian:{name:L("도서관 사서","Librarian"),icon:"🔖",color:"#5b7a5a",tag:L("사서","Librarian"),look:"librarian",
   pitch:L("중앙도서관의 하루를 굴립니다. 반납된 책을 제자리에 꽂고, 주인 없는 짐이 점령한 열람실 자리를 정리하고, 자료를 못 찾아 헤매는 학생에게 길을 알려 줍니다. 규장각의 옛 책도 손봅니다.",
     "Keep the Central Library running. Reshelve returned books, clear reading room seats held by bags with no owners, and guide students lost in the stacks. You also care for the old books at Kyujanggak."),
   ability:L("책 꽂기, 열람실 자리 정리, 자료 찾기 상담, 고문헌 손질","Reshelving, clearing reading room seats, reference help, rare book care"),
   goals:[["shelve",L("책 꽂기(권)","Books reshelved"),80],["seat",L("열람실 자리 정리","Seats cleared"),3],["help",L("자료 찾기 상담","Reference help"),4],["arch",L("고문헌 손질","Rare books cared for"),1]],
   stats:{STA:3,INT:6,CHA:4,LUK:2},main:"INT",
   sched:[{h:9,m:0,b:"중앙도서관",what:L("반납 책 꽂기","Reshelving")},{h:13,m:0,b:"중앙도서관",what:L("자료 찾기 상담","Reference desk")},{h:16,m:0,b:"규장각",what:L("고문헌 손질","Rare book care")},{h:20,m:0,b:"중앙도서관",what:L("열람실 자리 정리","Clearing seats")}]},
 squirrel:{name:L("관악산 다람쥐","Gwanaksan Squirrel"),icon:"🐿️",color:"#a0673a",tag:L("다람쥐","Squirrel"),look:"squirrel",
   pitch:L("관악산 숲의 다람쥐가 됩니다. 도토리를 볼 주머니에 담아 저장 굴에 묻어 두고, 능선을 오르내리세요. 등산객이 과자를 내밀어도 고개를 돌립니다. 사람 음식은 다람쥐 배를 아프게 해요.",
     "Become a squirrel of the Gwanaksan woods. Pack acorns into your cheeks, bury them in your caches, and scamper along the ridges. When hikers hold out snacks, look away. Human food hurts a squirrel's tummy."),
   ability:L("나무 타기(오르막이 훨씬 쉬움), 볼 주머니(도토리 20개), 저장 굴","Tree climbing (slopes are much easier), cheek pouch (20 acorns), caches"),
   goals:[["stash",L("묻어 둔 도토리","Acorns cached"),40],["spots",L("저장 굴","Caches used"),3],["refuse",L("사람 음식 거절","Human food refused"),2],["climb",L("누적 오르막(m)","Total ascent (m)"),300]],
   stats:{STA:5,INT:2,CHA:4,LUK:5},main:"LUK",
   sched:[{h:6,m:0,b:"자운암",what:L("도토리 줍기","Gathering acorns")},{h:12,m:0,b:"약수정",what:L("낮잠","Nap")},{h:16,m:0,b:"버들골",what:L("도토리 묻기","Burying acorns")}]},
 creator:{name:L("캠퍼스 크리에이터","Campus Creator"),icon:"🎥",color:"#e05d8a",tag:L("크리에이터","Creator"),look:"creator",
   pitch:L("관악의 하루를 찍어 올립니다. 명소에서 장면을 모으고 도서관이나 학생회관에서 편집해 올리면 구독자가 늡니다. 지나가는 사람이 화면에 잡히면 먼저 허락을 구하세요. 그게 오래가는 채널의 비결입니다.",
     "Film Gwanak life and post it. Gather shots at landmarks, edit them at the library or Student Center, and watch subscribers grow. If a passerby ends up on camera, ask first. That's the secret of a channel that lasts."),
   ability:L("촬영(명소 여섯 곳), 편집하고 올리기, 허락 받고 찍기","Filming (six landmarks), edit and upload, filming with consent"),
   goals:[["videos",L("올린 영상","Videos posted"),2],["subs",L("구독자","Subscribers"),200],["spots",L("촬영한 명소","Landmarks filmed"),4],["consent",L("허락 받고 찍기","Filmed with consent"),1]],
   stats:{STA:4,INT:3,CHA:6,LUK:3},main:"CHA",
   sched:[{h:10,m:0,b:"정문",what:L("촬영","Filming")},{h:13,m:0,b:"자하연",what:L("촬영","Filming")},{h:16,m:0,b:"학생회관",what:L("편집","Editing")},{h:20,m:0,b:"버들골",what:L("야경 촬영","Night shots")}]}};
const CATS=[
 {id:"monk",hand:L("염주","Prayer beads"),hi:"📿",from:L("관악산 자운암 아래 산길","the mountain trail below Jaunam"),weak:L("산 아래까지 멀다, 겨루기를 하지 않는다, 밤 산길은 어둡다","far from campus, doesn't fight, dark trails at night"),grp:"외부",
  lock:L("불교, 명상 수업 한 번 듣기(불교철학의 이해, 명상과 수행 등, 청강도 됨) 또는 새벽 자운암에서 예불 소리 함께 듣기","Attend one Buddhism or meditation class (Understanding Buddhist Philosophy, Meditation and Practice, auditing counts) or join the dawn service at Jaunam"),
  test:()=>(Z.meta.bud||0)>=1||(Z.meta.yebul||0)>=1,prog:()=>`${L("수업","Class")} ${Math.min(1,Z.meta.bud||0)}/1, ${L("예불","Service")} ${Math.min(1,Z.meta.yebul||0)}/1`},
 {id:"pastor",hand:L("낡은 성경책","A worn Bible"),hi:"📖",from:L("학생회관 동아리방 근처","near the Student Center club rooms"),weak:L("일이 사람 따라 늘어난다, 혼자 쉴 틈이 적다","work grows with the people, little time alone"),grp:"외부",
  lock:L("종교학, 상담 수업 한 번 듣기(성서와 기독교 사상의 이해, 생활지도 및 상담 등, 청강도 됨) 또는 학생회관 종교 동아리 열린 모임 들르기","Attend one religious studies or counseling class (Understanding the Bible and Christian Thought, Guidance and Counseling, auditing counts) or drop by the faith club's open meeting at the Student Center"),
  test:()=>(Z.meta.faithC||0)>=1||(Z.meta.faith||0)>=1,prog:()=>`${L("수업","Class")} ${Math.min(1,Z.meta.faithC||0)}/1, ${L("모임","Meeting")} ${Math.min(1,Z.meta.faith||0)}/1`},
 {id:"rotc",hand:L("학군단 입단 원서","ROTC application form"),hi:"🎖️",from:L("66동 학군단","ROTC (Bldg 66)"),weak:L("새벽 기상, 전공 공부와 훈련을 함께 챙겨야 한다","early mornings, keeping up both studies and training"),grp:"학내",
  lock:L("66동 학군단에서 입단 설명회 듣고 체력 검정 통과하기, 또는 군사학 수업 한 번 듣기","At ROTC (Bldg 66), attend the info session and pass the fitness test, or attend one military science class"),
  test:()=>(Z.meta.mil||0)>=1||((Z.meta.rotcInfo||0)>=1&&(Z.meta.rotcFit||0)>=1),prog:()=>`${L("설명회","Info session")} ${Z.meta.rotcInfo?1:0}/1, ${L("체력 검정","Fitness test")} ${Z.meta.rotcFit?1:0}/1`},
 {id:"butler",hand:L("사료 봉투","A bag of cat food"),hi:"🥫",from:L("자하연","Jahayeon Pond"),weak:L("고양이는 부른다고 오지 않는다, 비 오는 날","cats don't come when called, rainy days"),grp:"학내",
  lock:L("캠퍼스 고양이 한 마리 만나기","Meet one campus cat"),test:()=>G.P.dexC.size>=1,prog:()=>`${Math.min(1,G.P.dexC.size)}/1`},
 {id:"librarian",hand:L("도서관 직원증","Library staff card"),hi:"🔖",from:L("중앙도서관","the Central Library"),weak:L("반납함은 비지 않는다, 시험 기간의 자리 전쟁","the return bin never empties, exam season seat wars"),grp:"학내",
  lock:L("도서관에서 누적 90분 공부하기","Study 90 minutes in total at the library"),test:()=>T(()=>X._ids.J.meta.study,0)>=90,prog:()=>`${Math.min(90,Math.floor(T(()=>X._ids.J.meta.study,0)))}/90`},
 {id:"squirrel",hand:L("(도토리 한 알. 다람쥐니까)","(One acorn. You're a squirrel)"),hi:"🌰",from:L("자운암 능선길 들머리","the start of the Jaunam ridge trail"),weak:L("건물 출입 불가, 사람 음식, 고양이","no buildings, human food, cats"),grp:"히든",
  lock:L("자운암에 한 번 가 보기","Visit Jaunam once"),test:()=>Z.meta.jaun>=1,prog:()=>`${Math.min(1,Z.meta.jaun)}/1`},
 {id:"creator",hand:L("짐벌 달린 휴대폰","A phone on a gimbal"),hi:"🎥",from:L("정문","the Main Gate"),weak:L("조회수는 마음대로 안 된다, 초상권","views do what they want, people's right to their image"),grp:"외부",
  lock:L("관광객과 한 번 이야기하기","Talk with a tourist once"),test:()=>T(()=>X._ids.J.meta.tourTalk,0)>=1,prog:()=>`${Math.min(1,T(()=>X._ids.J.meta.tourTalk,0))}/1`}];
ROLES.rotc={name:L("학군 사관후보생","ROTC Cadet"),icon:"🎖️",color:"#5f6f3a",tag:L("후보생","Cadet"),look:"rotc",
  pitch:L("66동 학군단에서 하루를 시작합니다. 아침 체력 단련과 군사학 수업, 리더십 훈련을 하면서 전공 공부도 놓지 않아야 합니다. 졸업과 함께 장교로 임관하는 날까지 동기들과 발을 맞추세요.",
    "Your day starts at ROTC (Bldg 66). Morning PT, military science classes, and leadership training, all without dropping your major. Keep pace with your fellow cadets until the day you are commissioned at graduation."),
  ability:L("아침 체력 단련(하루 1km), 군사학 수업, 리더십 훈련(인맥), 구령 맞추기","Morning PT (1km a day), military science class, leadership training (connections), calling cadence"),
  goals:[["pt",L("아침 체력 단련","Morning PT"),3],["mil",L("군사학 수업","Military science classes"),2],["lead",L("리더십 훈련","Leadership training"),2],["study",L("도서관 공부(분)","Library study (min)"),120]],
  stats:{STA:6,INT:4,CHA:4,LUK:1},main:"STA",
  sched:[{h:6,m:30,b:"학군단",what:L("아침 체력 단련","Morning PT")},{h:9,m:0,b:"학군단",what:L("군사학 수업","Military science class")},{h:13,m:0,b:"중앙도서관",what:L("전공 공부","Studying for the major")},{h:17,m:0,b:"버들골",what:L("리더십 훈련","Leadership training")}]};
const OPEN_NOW=[];
/* 겉모습(assets.js LOOKS에 더함) */
const LOOKS={monk:{label:L("스님","Monk"),top:["#8a8577","#7f7a6c","#948d7c"],bot:["#8a8577","#7f7a6c"],shoe:["#3a3a3a","#e8e4d8"],extra:["bald"]},
 pastor:{label:L("목사","Pastor"),top:["#2b2f3a","#3a3f4a","#f0eee8"],bot:["#2a2d36","#3a3630"],shoe:["#1a1a1a"],extra:["glasses","book"]},
 librarian:{label:L("사서","Librarian"),top:["#7a8f6a","#c9b79c","#8e7d9c"],bot:["#3a3a40","#46423c"],shoe:["#2a2a2a"],extra:["glasses","lanyard","book"]},
 creator:{label:L("크리에이터","Creator"),top:["#ff6b9a","#ffd166","#06d6a0","#118ab2"],bot:["#2f3542","#3b5b8a"],shoe:["#fff"],extra:["cap","camera"]}};

LOOKS.rotc={label:L("학군 후보생","ROTC cadet"),top:["#5f6f3a","#6b7a45","#4f5d30"],bot:["#3f4a2a","#2f3a22"],shoe:["#1a1a1a"],extra:["cap"]};
/* ───────── 전투 기술(rpg-deep SIG), 몬스터 겨루기 기술(wild.js SK) ───────── */
const stat=k=>T(()=>X._.stat(k),3);
const SKX=(id,n,d,tier,req,kind,cost,extra)=>({id,n,d,branch:"sig",tier,req,max:1,kind,cost:cost||0,...(extra||{})});
const SIG={
 monk:[SKX("mk_breath",L("고요한 숨","Quiet Breath"),L("전투: 체력 35 회복","Battle: recover 35 stamina"),1,[],"active",14,{heal:35}),SKX("mk_still",L("흔들리지 않기","Unshaken"),L("전투: 상대 공격력 30% 감소 (3턴)","Battle: enemy attack −30% (3 turns)"),2,["mk_breath"],"active",12,{fx:{weak:3}}),SKX("mk_mind",L("마음의 중심","Center of the Mind"),L("받는 피해 15% 감소","Damage taken −15%"),3,["mk_still"],"passive")],
 pastor:[SKX("ps_listen",L("끝까지 듣기","Hear Them Out"),L("전투: 상대 1턴 기절","Battle: stun the enemy for 1 turn"),1,[],"active",12,{fx:{stun:1}}),SKX("ps_cheer",L("격려 한마디","A Word of Encouragement"),L("전투: 체력 35 회복","Battle: recover 35 stamina"),2,["ps_listen"],"active",14,{heal:35}),SKX("ps_lamp",L("곁에 있기","Staying Beside"),L("전투: 3턴마다 체력 10 회복","Battle: recover 10 stamina every 3 turns"),3,["ps_cheer"],"passive")],
 butler:[SKX("bt_blink",L("느린 눈 깜빡임","Slow Blink"),L("전투: 상대 공격력 30% 감소 (3턴)","Battle: enemy attack −30% (3 turns)"),1,[],"active",10,{fx:{weak:3}}),SKX("bt_bowl",L("물그릇 갈기","Fresh Water Bowl"),L("전투: 체력 30 회복","Battle: recover 30 stamina"),2,["bt_blink"],"active",14,{heal:30}),SKX("bt_patience",L("기다림","Patience"),L("받는 피해 15% 감소","Damage taken −15%"),3,["bt_bowl"],"passive")],
 librarian:[SKX("lb_shh",L("쉿","Shh"),L("전투: 상대 2턴 기절","Battle: stun the enemy for 2 turns"),1,[],"active",18,{fx:{stun:2}}),SKX("lb_cite",L("출처 대기","Citation Needed"),L("전투: 지능×6 피해","Battle: INT×6 damage"),2,["lb_shh"],"active",22,{dmg:()=>stat("INT")*6}),SKX("lb_index",L("색인의 힘","Power of the Index"),L("주는 피해 10% 증가","Damage dealt +10%"),3,["lb_cite"],"passive")],
 squirrel:[SKX("sq_cheek",L("볼 주머니 펑","Cheek Pouch Pop"),L("전투: 운×5 피해","Battle: LUK×5 damage"),1,[],"active",12,{dmg:()=>stat("LUK")*5}),SKX("sq_acorn",L("도토리 간식","Acorn Snack"),L("전투: 체력 30 회복","Battle: recover 30 stamina"),2,["sq_cheek"],"active",14,{heal:30}),SKX("sq_tail",L("꼬리 균형","Tail Balance"),L("받는 피해 15% 감소","Damage taken −15%"),3,["sq_acorn"],"passive")],
 creator:[SKX("cr_flash",L("조명 켜기","Lights On"),L("전투: 상대 1턴 기절","Battle: stun the enemy for 1 turn"),1,[],"active",12,{fx:{stun:1}}),SKX("cr_thumb",L("썸네일 장인","Thumbnail Master"),L("전투: 매력×6 피해","Battle: CHA×6 damage"),2,["cr_flash"],"active",20,{dmg:()=>stat("CHA")*6}),SKX("cr_algo",L("알고리즘의 선택","Chosen by the Algorithm"),L("주는 피해 10% 증가","Damage dealt +10%"),3,["cr_thumb"],"passive")]};
SIG.rotc=[SKX("rt_cadence",L("구령 맞추기","Call Cadence"),L("전투: 다음 3번 공격 1.5배","Battle: next 3 attacks ×1.5"),1,[],"active",15,{fx:{power:3}}),SKX("rt_march",L("행군의 끈기","Marching Grit"),L("전투: 체력 35 회복","Battle: recover 35 stamina"),2,["rt_cadence"],"active",15,{heal:35}),SKX("rt_lead",L("앞장서기","Lead from the Front"),L("받는 피해 15% 감소","Damage taken −15%"),3,["rt_march"],"passive")];
const mk=(n,e,fx,l)=>({n,e,fx,l});
const WSK={
 monk:[mk(L("합장","Palms together"),"🙏","aura",L("두 손을 모았다. 상대의 기세가 한풀 꺾였다.","You put your palms together. The other side's fervor fades a little.")),
  mk(L("산길 비켜 서기","Step aside on the trail"),"🍃","throw",L("좁은 길에서 먼저 비켜 섰다. 상대가 머쓱해졌다.","You stepped aside first on the narrow path. It looks embarrassed.")),
  mk(L("고요한 숨","Quiet breath"),"🌬️","aura",L("숨을 길게 내쉬었다. 흔들리지 않는다.","A long breath out. Nothing shakes you.")),
  {n:L("마음 다스리기","Calm the Mind"),e:"📿",fx:"aura",sig:"calm",t:L("상대를 진정시켜 겨루지 않고 지나간다","Calms the other side so you can pass without a bout"),l:L("천천히 숨을 고르자 상대도 따라 숨을 골랐다.","As you slowly steady your breath, it steadies its own.")}],
 pastor:[mk(L("끝까지 듣기","Hear them out"),"👂","aura",L("말을 끊지 않았다. 상대가 하고 싶은 말을 다 했다.","You didn't interrupt. It said everything it wanted to.")),
  mk(L("따뜻한 차 한 잔","A warm cup of tea"),"🍵","throw",L("종이컵을 건넸다. 손이 따뜻해졌다.","You handed over a paper cup. Its hands warmed up.")),
  mk(L("격려 한마디","A word of encouragement"),"🌱","throw",L("\"잘하고 있어요.\" 상대가 고개를 들었다.","\"You're doing well.\" It looked up.")),
  {n:L("곁에 있기","Staying beside"),e:"🕊️",fx:"aura",sig:"heal",t:L("기세를 회복한다","Restores your spirit"),l:L("서두르지 않고 곁에 머물렀다.","You stayed beside it without hurrying.")}],
 butler:[mk(L("느린 눈 깜빡임","Slow blink"),"😌","aura",L("눈을 천천히 감았다 떴다. 고양이 말로 '괜찮아'다.","You blinked slowly. In cat, that means \"it's okay.\"")),
  mk(L("사료 바스락","Food bag rustle"),"🥫","throw",L("봉투를 바스락거렸다. 귀가 쫑긋 섰다.","You rustled the bag. Ears perked up.")),
  mk(L("쪼그려 앉기","Crouch down"),"🧎","aura",L("눈높이를 낮췄다. 덜 무서워 보인다.","You lowered your eye level. You look less scary.")),
  {n:L("집사의 인내","Carer's patience"),e:"🐾",fx:"aura",sig:"calm",t:L("등록 확률이 크게 오른다","Greatly raises the chance to register"),l:L("먼저 다가오길 오래 기다렸다.","You waited a long time for it to come to you.")}],
 librarian:[mk(L("쉿","Shh"),"🤫","aura",L("검지를 입술에 댔다. 사방이 조용해졌다.","Finger to lips. Everything went quiet.")),
  mk(L("청구기호 낭독","Call number recital"),"🔖","rain",L("\"811.6 ㄱ 342 v.2 c.3\" 상대가 받아 적다 포기했다.","\"811.6 G 342 v.2 c.3.\" It tried to write it down and gave up.")),
  mk(L("반납 연체 안내","Overdue notice"),"📮","throw",L("연체 일수를 정확히 알려 줬다. 상대가 움찔했다.","You told it exactly how many days overdue. It flinched.")),
  {n:L("서가 정리","Shelf order"),e:"📚",fx:"stamp",sig:"scan",t:L("약점을 찾아 찌른다","Finds and hits a weakness"),l:L("분류표대로 정리하자 빈자리가 보였다.","Sorted by the scheme, the gap stood out.")}],
 squirrel:[mk(L("도토리 던지기","Acorn toss"),"🌰","throw",L("도토리가 통 하고 튀었다.","An acorn bounced off with a tok.")),
  mk(L("나무 뒤로 쏙","Duck behind a tree"),"🌳","aura",L("나무 뒤로 숨었다. 꼬리만 보인다.","You hid behind a tree. Only your tail shows.")),
  mk(L("볼 부풀리기","Puff cheeks"),"🐿️","throw",L("볼이 터질 듯 부풀었다. 상대가 웃음을 참았다.","Your cheeks puffed fit to burst. It tried not to laugh.")),
  {n:L("능선 질주","Ridge dash"),e:"💨",fx:"throw",sig:"hitrun",t:L("치고 빠져 다음 공격을 늦춘다","Hit and run, delaying its next attack"),l:L("바위에서 바위로 뛰었다!","Rock to rock to rock!")}],
 creator:[mk(L("구독과 좋아요","Like and subscribe"),"👍","rain",L("\"구독, 좋아요, 알림 설정!\" 상대가 저도 모르게 눌렀다.","\"Like, subscribe, hit the bell!\" It pressed them without thinking.")),
  mk(L("링라이트","Ring light"),"💡","throw",L("조명을 켰다. 상대가 눈부셔한다.","Light on. It squints.")),
  mk(L("편집점 잡기","Find the cut"),"✂️","aura",L("지금 이 장면은 잘라 낸다. 맞은 적 없다.","This scene gets cut. That hit never happened.")),
  {n:L("떡상 썸네일","Viral thumbnail"),e:"🖼️",fx:"stamp",sig:"burst",t:L("큰 한 방. 다음 턴은 쉰다","A big hit. Rest next turn"),l:L("빨간 화살표와 놀란 얼굴. 조회수가 폭발했다!","Red arrow, shocked face. Views exploded!")}]};

WSK.rotc=[mk(L("구령","Cadence"),"📣","rain",L("\"하나, 둘!\" 박자가 맞자 상대도 발을 맞췄다.","\"One, two!\" Once the beat landed, it fell into step.")),
  mk(L("경례","Salute"),"🫡","throw",L("반듯하게 경례했다. 상대가 얼떨결에 자세를 고쳤다.","A crisp salute. It straightened up without thinking.")),
  mk(L("자세 유지","Hold the stance"),"🧍","aura",L("발끝을 모으고 섰다. 흔들리지 않는다.","Heels together, you stand firm.")),
  {n:L("작전 브리핑","Mission briefing"),e:"🗺️",fx:"stamp",sig:"scan",t:L("약점을 찾아 찌른다","Finds and hits a weakness"),l:L("지형을 읽고 약한 곳을 짚었다.","You read the terrain and found the weak spot.")}];
/* ───────── 스님, 목사의 1/2/3차 전직 갈래 (rpg-peak SPECS, JOBX에 넣는다) ───────── */
function peakSpecs(){const P=window.Peak,X2=PE();if(!P||!X2)return;
  const go=(at,d)=>({k:"go",at,d}),cnt=(c,goal,d)=>({k:"cnt",c,goal,d}),dd=(at,d,fx)=>({k:"do",at,d,fx});
  const task=(m,txt)=>()=>{G.skipMinutes(m);A.st(-6);return txt;};
  if(!P.SPECS.monk)P.SPECS.monk=[
   {id:"zen",n:L("참선의 길","Path of Meditation"),t:L("고요한 수행자","Quiet Practitioner"),d:L("앉아서 마음을 본다","Sit and watch the mind"),p:{sta:0.08,xp:0.01},pd:L("체력 소모 −8%, 경험치 +1%","Stamina use −8%, XP +1%"),
    act:{n:L("🧘 좌선 (1시간, MP 가득, 체력 +20)","🧘 Sitting meditation (1 hr, full MP, +20 stamina)"),w:L("자운암이나 산길","Jaunam or a mountain trail"),ok:()=>near(jaunC(),80)||onMountain(),fx:()=>{G.skipMinutes(60);T(()=>Vitals.restoreMP(9999,L("좌선","Meditation")));A.st(20);gr("explore","spec:zen",{xp:35,why:L("좌선","Meditation")});return L("바람 소리만 남았다. MP 가득, 체력 +20","Only the wind remained. Full MP, +20 stamina");}},cap:{STA:3}},
   {id:"sutra",n:L("경전 공부의 길","Path of the Sutras"),t:L("경을 읽는 사람","Reader of the Sutras"),d:L("읽고 나누며 배운다","Learn by reading and sharing"),p:{study:0.08,met:1},pd:L("공부 인정 +8%, 처음 만난 사람마다 인맥 +1","Study credit +8%, +1 connection per new person"),
    act:{n:L("📖 마음 공부 모임 (1시간)","📖 Mind study circle (1 hr)"),w:L("중앙도서관","Central Library"),at:inLib,fx:()=>{G.skipMinutes(60);gr("social","spec:sutra",{xp:35,rep:3,why:L("마음 공부","Mind study")});return L("세미나실에 열두 명이 둘러앉았다. 인맥 +3","Twelve people sat in a circle in the seminar room. +3 connections");}},cap:{INT:3}}];
  if(!P.SPECS.pastor)P.SPECS.pastor=[
   {id:"counsel",n:L("상담의 길","Path of Counseling"),t:L("들어 주는 사람","The One Who Listens"),d:L("이야기를 끝까지 듣는다","Hear every story to the end"),p:{met:1,luck:0.03},pd:L("처음 만난 사람마다 인맥 +1, 사건 운 +3%","+1 connection per new person, event luck +3%"),
    act:{n:L("☕ 상담 카페 열기 (1시간)","☕ Open a counseling café (1 hr)"),w:L("학생회관","Student Center"),at:b=>b===G.SU,fx:()=>{G.skipMinutes(60);gr("social","spec:counsel",{xp:30,rep:3,why:L("상담","Counseling")});my().counsel=(my().counsel||0)+1;return L("종이컵 여섯 개가 비었다. 고민 상담 +1, 인맥 +3","Six paper cups emptied. +1 counseling, +3 connections");}},cap:{CHA:3}},
   {id:"care",n:L("돌봄의 길","Path of Care"),t:L("나누는 사람","The One Who Shares"),d:L("손으로 돕는다","Help with your hands"),p:{sta:0.06,gig:0.05},pd:L("체력 소모 −6%, 알바 수입 +5%","Stamina use −6%, part-time pay +5%"),
    act:{n:L("🍞 나눔 장터 (40분)","🍞 Sharing market (40 min)"),w:L("식당","Cafeteria"),at:isFood,fx:()=>{G.skipMinutes(40);A.st(10);gr("social","spec:care",{xp:25,rep:2,why:L("나눔","Sharing")});return L("남은 빵과 우유가 금방 동났다. 인맥 +2, 체력 +10","The extra bread and milk ran out fast. +2 connections, +10 stamina");}},cap:{STA:3}}];
  const J=P.JOBX;
  if(!J.zen)J.zen={q1:[go("jaun",L("자운암 마당에 서기","Stand in Jaunam's courtyard")),cnt("dawn",2,L("새벽 예불 2번","Dawn service twice"))],
   n2:L("선방 수행자","Seon Hall Practitioner"),t2:L("선방의 수행자","Of the Seon Hall"),p2:{sta:0.05},o1:{},o2:{},
   q2:[cnt("sweep",600,L("산길 600m 쓸기","Sweep 600m of trail")),go("top",L("능선 최고 지점에서 좌선","Sit at the highest point of the ridge")),cnt("calm",3,L("마음 다스리기 3번","Calm the Mind 3 times"))],
   n3:L("구름 아래 수행자","Practitioner Beneath the Clouds"),t3:L("구름 아래 수행자","Beneath the Clouds"),p3:{sta:0.05,xp:0.02},o3:{},
   q3:[cnt("dawn",6,L("새벽 예불 6번 더","6 more dawn services")),go("camp",L("제4야영장에서 밤 좌선","Night meditation at Campsite 4")),go("jaun",L("자운암 돌계단 쓸기","Sweep Jaunam's stone steps"))]};
  if(!J.sutra)J.sutra={q1:[go("lib",L("중앙도서관 세미나실","Central Library seminar room")),cnt("tea",2,L("차 공양 2번","Share tea twice"))],
   n2:L("경전 강사","Sutra Lecturer"),t2:L("경을 풀어 주는 사람","Explainer of the Sutras"),p2:{study:0.08},o1:{hand:"book"},o2:{},
   q2:[go("kyu",L("규장각에서 옛 판본 보기","View old printings at Kyujanggak")),cnt("tea",5,L("차 공양 5번 더","5 more tea offerings")),dd("su",L("학생회관에서 마음 공부 이야기","Talk about mind study at the Student Center"),task(60,L("질문이 끝나지 않았다. 차가 두 번 식었다.","The questions didn't stop. The tea went cold twice.")))],
   n3:L("관악의 강백","Sutra Master of Gwanak"),t3:L("관악의 강백","Sutra Master of Gwanak"),p3:{study:0.06,luck:0.02},o3:{},
   q3:[cnt("tea",10,L("차 공양 10번 더","10 more tea offerings")),go("jaun",L("자운암에서 경전 읽기","Read sutras at Jaunam")),dd("lib",L("중앙도서관 공개 강독","Open reading at the Central Library"),task(90,L("빈자리가 없었다. 끝나고 다들 조용히 의자를 정리했다.","Not a seat was free. Afterwards everyone quietly put the chairs back.")))]};
  if(!J.counsel)J.counsel={q1:[cnt("listen",3,L("이야기 3번 들어 주기","Listen to 3 stories")),go("su",L("학생회관 동아리방 들르기","Drop by the Student Center club rooms"))],
   n2:L("캠퍼스 상담 목사","Campus Counseling Pastor"),t2:L("캠퍼스의 귀","Ears of the Campus"),p2:{luck:0.03},o1:{hand:"coffee"},o2:{},
   q2:[cnt("listen",6,L("이야기 6번 더","6 more stories")),go("dorm",L("기숙사 앞 밤 산책 상담","Night walk-and-talk outside the dorms")),dd("su",L("학생회관 고민 상담 창구","Student Center counseling desk"),task(60,L("마지막 학생이 일어나며 \"다음 주에 또 와도 돼요?\"라고 물었다.","The last student stood and asked, \"Can I come again next week?\"")))],
   n3:L("마음의 등대","Lighthouse of Hearts"),t3:L("마음의 등대","Lighthouse of Hearts"),p3:{luck:0.03,met:1},o3:{},
   q3:[cnt("listen",10,L("이야기 10번 더","10 more stories")),go("budle",L("버들골에서 졸업생 모임","Alumni gathering at Beodeulgol")),dd("su",L("학생회관에서 마음 쉼터 열기","Open a rest space at the Student Center"),task(90,L("소파 셋이 하루 종일 비지 않았다.","The three sofas were never empty all day.")))]};
  if(!J.care)J.care={q1:[cnt("met",5,L("새 얼굴 5명","5 new faces")),dd("food",L("식당에서 아침 나눔 돕기","Help with breakfast sharing at a cafeteria"),task(40,L("천 원짜리 아침이 따뜻하게 나갔다.","The 1,000-won breakfasts went out warm.")))],
   n2:L("나눔 목사","Sharing Pastor"),t2:L("나눔 지기","Keeper of Sharing"),p2:{gig:0.06},o1:{fit:"apron"},o2:{},
   q2:[cnt("met",10,L("새 얼굴 10명 더","10 more new faces")),go("gate",L("정문 앞 새벽 청소","Dawn cleanup at the Main Gate")),dd("food",L("식당에서 시험 기간 간식 나눔","Exam-week snack sharing at a cafeteria"),task(60,L("포스트잇 응원 쪽지가 간식보다 먼저 떨어졌다.","The sticky-note cheers ran out before the snacks.")))],
   n3:L("관악의 이웃 지기","Keeper of Gwanak's Neighbors"),t3:L("관악의 이웃 지기","Keeper of Gwanak's Neighbors"),p3:{sta:0.05,gig:0.05},o3:{},
   q3:[cnt("met",15,L("새 얼굴 15명 더","15 more new faces")),go("dorm",L("기숙사 짐 옮기기 돕기","Help move dorm boxes")),dd("su",L("학생회관에서 나눔 장터 총정리","Wrap up the sharing market at the Student Center"),task(90,L("남은 물건이 하나도 없었다.","Not a single item was left.")))]};}

/* ═════════ 직업 단계 데이터 ═════════
   s: [이름 또는 {_:기본, 갈래id:이름}, 조건[], 시험 과제[], 오름식 한 줄?]. 레벨은 LV[단계]. k: 단계마다 오르는 작은 상시 효과(rpg-peak bon 키). */
const SKN={study:L("공부 솜씨","Study skill"),body:L("몸 솜씨","Body skill"),hand:L("손재주 솜씨","Handiwork skill"),talk:L("말솜씨 솜씨","Talk skill"),nav:L("길눈 솜씨","Navigation skill")};
const roleNow=()=>R&&R.started?R.role:null;
const C={
 sk:(k,n)=>({d:SKN[k],g:n,v:()=>T(()=>Grow.lv(k),0)}),
 board:n=>({d:L("의뢰 게시판 완료","Board requests done"),g:n,v:()=>T(()=>RPGLife.L().board.doneN,0)}),
 legend:n=>({d:L("전설 퀘스트 완료","Legend quests done"),g:n,v:()=>T(()=>Object.keys(Legends.S.done).length,0)}),
 lgOne:(id,d)=>({d,g:1,v:()=>T(()=>Legends.S.done[id]?1:0,0)}),
 wildW:n=>({d:L("몬스터 겨루기 승리","Monster bouts won"),g:n,v:()=>T(()=>Wild.S.win,0)}),
 dex:n=>({d:L("몬스터 도감 등록","Monster dex entries"),g:n,v:()=>T(()=>Object.keys(Wild.S.reg).length,0)}),
 boss:n=>({d:L("보스 격파(지역 보스, 관악 생활 보스)","Bosses beaten (region and campus life)"),g:n,v:()=>T(()=>Peak.Z.deep.boss,0)+T(()=>Object.values(CampusLife.S.boss).reduce((a,b)=>a+(b>0?1:0),0),0)}),
 raid:n=>({d:L("기말 주간 연쇄 보스 완주","Finals week boss rush clears"),g:n,v:()=>T(()=>Peak.Z.raid.clears,0)}),
 clb:(id,d)=>({d,g:1,v:()=>T(()=>CampusLife.S.boss[id]?1:0,0)}),
 climb:n=>({d:L("누적 오르막(m)","Total ascent (m)"),g:n,v:()=>Math.floor(+R.climb||0)}),
 stamps:()=>({d:L("관악산 스탬프 전부","All Gwanaksan stamps"),g:()=>T(()=>A.HIKE.length,7)||7,v:()=>T(()=>R.stamps.size,0)}),
 expC:(id,d)=>({d,g:1,v:()=>T(()=>Peak.Z.exp.clears[id]?1:0,0)}),
 item:(id,n,d)=>({d,g:n,v:()=>T(()=>Items.count(id),0)}),
 titles:n=>({d:L("모은 칭호","Titles collected"),g:n,v:()=>T(()=>X._story.S.titles.length,0)}),
 bond:n=>({d:L("♥5 인연","Bonds at ♥5"),g:n,v:()=>T(()=>Object.keys(Grow.bonds()).length,0)}),
 gpa:x=>({d:L("학점","GPA"),g:x,v:()=>T(()=>+G.P.gpa,0),f:v=>(+v).toFixed(2)}),
 rep:n=>({d:L("인맥","Connections"),g:n,v:()=>T(()=>+G.P.rep,0)}),
 met:n=>({d:L("아는 얼굴","People you know"),g:n,v:()=>T(()=>G.npcs.reduce((a,x)=>a+(x.met?1:0),0),0)}),
 cnt:(k,n,d)=>({d,g:n,v:()=>Math.floor(+(R.cnt[k]||0))}),
 gv:(k,n,d)=>({d,g:n,v:()=>Math.floor(+T(()=>A.goalVal(k),0)||0)}),
 jj:(k,n,d)=>({d,g:n,v:()=>{const v=T(()=>window.__rpgj[k],0);return Array.isArray(v)?v.length:+v||0;}}),
 my:(k,n,d)=>({d,g:n,v:()=>{const v=my()[k];return Array.isArray(v)?v.length:Math.floor(+v||0);}}),
 study:n=>({d:L("도서관 공부(분)","Library study (min)"),g:n,v:()=>Math.floor(+(R.cnt.study||0))}),
 walk:n=>({d:L("걸은 거리(km)","Distance walked (km)"),g:n,v:()=>Math.floor(T(()=>Peak.Z.walk,0)/1000)}),
 cats:n=>({d:L("만난 캠퍼스 고양이","Campus cats met"),g:n,v:()=>T(()=>G.P.dexC.size,0)})};
/* 시험 과제: go(자리), cnt(값을 더 올리기), dd(그 자리 건물 카드의 과제 버튼), fight(그 자리에서 겨루기). when: 시간 조건 */
const NIGHT=[()=>{const h=H();return h>=20||h<5;},L("밤 8시에서 새벽 5시 사이","between 8 PM and 5 AM")];
const DAWN=[()=>{const h=H();return h>=4&&h<7.5;},L("새벽 4시에서 7시 반 사이","between 4 and 7:30 AM")];
const go=(at,d,w)=>({k:"go",at,d,w}),cnt=(c,goal,d)=>({k:"cnt",c,goal,d}),dd=(at,d,m,txt)=>({k:"do",at,d,m,txt}),fight=(at,foe,d,w)=>({k:"fight",at,foe,d,w});
const MIST={n:L("관악 안개의 주인","Master of the Gwanak Mist"),hp:240,atk:[11,19],moves:[L("능선을 짙은 안개로 덮었다","Covered the ridge in thick mist"),L("이정표를 안개 속에 숨겼다","Hid the trail signs in the mist"),L("차가운 바람으로 발을 붙잡았다","Held your feet with a cold wind"),L("메아리로 길을 헷갈리게 했다","Confused the way with echoes")]};
const LAD={
 student:{b:L("새내기","Freshman"),k:"study",s:[
  [L("헌내기","Sophomore"),[C.gpa(3.0),C.met(15)],[go("lib",L("중앙도서관 열람실 자리 잡기","Get a seat in the Central Library reading room")),cnt("study",60,L("도서관 공부 60분","Study 60 minutes at the library"))]],
  [{_:L("고학번","Upperclassman"),ace:L("과탑","Top of the Department"),hub:L("과대표","Class Representative")},[C.sk("study",3),C.board(3)],[go("su",L("학생회관에서 후배와 밥약","Meal date with a junior at the Student Center")),cnt("met",5,L("새 얼굴 5명","5 new faces"))]],
  [L("졸업반","Senior Year"),[C.gpa(3.3),C.titles(10),C.legend(3)],[cnt("study",300,L("도서관 공부 300분","Study 300 minutes at the library")),dd("admin",L("행정관에 졸업 사정 서류 내기","Submit graduation papers at the Administration Building"),40,L("서류가 한 번에 통과됐다. 기적이다.","The papers went through on the first try. A miracle."))]],
  [L("관악의 전설 졸업생","Legendary Gwanak Graduate"),[C.gpa(3.7),C.bond(3),C.boss(3)],[go("kyu",L("규장각 앞에서 학위복 사진","Graduation gown photo at Kyujanggak")),dd("su",L("학생회관에서 후배에게 노트 물려주기","Hand your notes down to juniors at the Student Center"),40,L("노트 첫 장에 '버티면 된다'라고 적어 두었다.","On the first page you wrote: 'Just hold on.'")),go("gate",L("정문에서 마지막 인사","Final bow at the Main Gate"))]]]},
 grad:{b:L("석사과정","Master's Student"),k:"paper",s:[
  [L("박사과정","PhD Student"),[C.gv("exp",10,L("실험 돌리기","Experiments run")),C.sk("hand",2)],[cnt("paper",10,L("논문 진척 10%","Paper progress 10%")),dd("lab",L("연구실에서 자격시험 준비","Prepare for quals in the lab"),60,L("칠판 한 면을 다 채우고 나서야 의자에 앉았다.","Only after filling the whole board did you sit down."))]],
  [{_:L("박사후연구원","Postdoctoral Researcher"),ind:L("기업 연구소 연구원","Industry Lab Researcher")},[C.sk("study",4),C.board(4)],[go("lib",L("중앙도서관에 학위논문 맡기기","Deposit your dissertation at the Central Library")),dd("eng",L("공대 세미나실에서 학위논문 심사","Dissertation defense in an Engineering seminar room"),90,L("심사위원 다섯 명이 차례로 서명했다.","Five committee members signed one after another."))]],
  [L("신진 교수","New Professor"),[C.titles(10),C.boss(2)],[cnt("paper",30,L("논문 진척 30%","Paper progress 30%")),dd("admin",L("행정관 임용 면접","Hiring interview at the Administration Building"),60,L("마지막 질문은 '왜 관악인가요?'였다. 답은 길지 않았다.","The last question was 'Why Gwanak?' The answer was short."))]],
  [L("석학","Eminent Scholar"),[C.legend(5),C.bond(3),C.raid(1)],[go("kyu",L("규장각 특별 강연","Special lecture at Kyujanggak")),cnt("paper",50,L("논문 진척 50%","Paper progress 50%")),dd("lect",L("강의동 기념 강연","Commemorative lecture in a lecture hall"),90,L("강연이 끝나자 복도에 줄이 생겼다. 질문하려는 학생들이었다.","After the talk a line formed in the hall: students with questions."))]]]},
 prof:{b:L("조교수","Assistant Professor"),k:"prop",s:[
  [L("부교수","Associate Professor"),[C.cnt("lect",8,L("강의 진행","Lectures given")),C.sk("talk",2)],[cnt("lect",2,L("강의 2번","Give 2 lectures")),dd("office",L("연구실에서 승진 서류 정리","Organize promotion papers in your office"),40,L("논문 목록이 두 장을 넘겼다.","Your publication list ran past two pages."))]],
  [L("정교수","Full Professor"),[C.cnt("meet",10,L("대학원생 면담","Grad student meetings")),C.board(3)],[go("lib",L("중앙도서관에서 강의 자료 정리","Organize lecture materials at the Central Library")),dd("admin",L("행정관 승진 심사","Promotion review at the Administration Building"),60,L("심사위원장이 \"이견 없습니다\"라고 말했다.","The committee chair said, \"No objections.\""))]],
  [L("관악 석좌교수","Gwanak Chair Professor"),[C.titles(10),C.legend(3)],[cnt("paper",30,L("논문 진척 30%","Paper progress 30%")),go("kyu",L("규장각 학술 모임","Academic gathering at Kyujanggak"))]],
  [L("명예교수","Professor Emeritus"),[C.bond(3),C.boss(2),C.sk("study",6)],[go("su",L("학생회관 제자 모임","Former students' gathering at the Student Center")),dd("lect",L("강의동에서 마지막 강의","Last lecture in a lecture hall"),90,L("칠판에 첫 강의 때 쓴 문장을 다시 적었다.","You wrote again on the board the sentence from your very first lecture.")),go("gate",L("정문에서 배웅받기","Be seen off at the Main Gate"))]]]},
 staff:{b:L("신규 직원","New Staff"),k:"luck",s:[
  [L("주무관","Officer"),[C.cnt("desk",30,L("민원 처리","Requests handled")),C.cnt("fix",4,L("시설 고장 처리","Facility repairs"))],[cnt("desk",5,L("민원 5건","5 requests")),go("admin",L("행정관 창구 지키기","Keep the Administration Building window open"))]],
  [L("팀장","Team Leader"),[C.sk("talk",3),C.board(3)],[dd("admin",L("행정관 팀 회의 주재","Chair a team meeting at the Administration Building"),40,L("회의가 20분 만에 끝났다. 전설이 될 것이다.","The meeting ended in 20 minutes. A legend is born.")),go("su",L("학생회관 현장 상담","On-site help at the Student Center"))]],
  [L("과장","Section Chief"),[C.titles(8),C.rep(60)],[cnt("desk",15,L("민원 15건","15 requests")),dd("admin",L("행정관 규정 개정 회의","Regulation revision meeting at the Administration Building"),60,L("규정 세 개가 하나로 합쳐졌다.","Three rules merged into one."))]],
  [L("관악 행정의 산증인","Living Witness of Gwanak Administration"),[C.bond(3),C.legend(4),C.boss(2)],[go("kyu",L("규장각 옛 공문서 열람","Read old documents at Kyujanggak")),dd("admin",L("행정관에서 후배 직원 교육","Train junior staff at the Administration Building"),90,L("신규 직원이 메모를 세 장이나 했다.","The new hire took three pages of notes.")),go("gate",L("정문 출근길 인사","Morning greetings at the Main Gate"))]]]},
 hiker:{b:L("등산객","Hiker"),k:"climb",s:[
  [L("산악회원","Mountain Club Member"),[C.climb(300)],[go("yaksu",L("약수정 쉼터까지 오르기","Climb to Yaksujeong Shelter")),cnt("climb",150,L("오르막 150m","Climb 150m"))]],
  [L("등산왕","Hiking King"),[C.stamps(),C.climb(2000)],[go("top",L("능선 최고 지점","Highest point of the ridge")),go("camp",L("관악산 제4야영장","Gwanaksan Campsite 4")),cnt("climb",400,L("오르막 400m","Climb 400m"))]],
  [L("산의 수호자","Guardian of the Mountain"),[C.cnt("guide",15,L("길 안내","Directions given")),C.wildW(20),C.item("pinecone",10,L("솔방울","Pinecones"))],[go("pagoda",L("파고다쉼터 순찰","Patrol Pagoda Shelter")),go("jaun",L("자운암 길 살피기","Check the path to Jaunam")),cnt("guide",3,L("길 안내 3번","Give directions 3 times"))]],
  [L("산신령","Mountain Spirit"),[C.expC("night",L("야간 능선 종주 기록","Night ridge traverse record")),C.clb("cl_b_climb",L("깔딱고개 등반 시합 승리","Win the Kkalddak Pass climbing race")),C.legend(5)],
   [go("top",L("밤의 능선 최고 지점","The ridge's highest point at night"),NIGHT),fight("top",MIST,L("관악 안개의 주인 물리치기","Defeat the Master of the Gwanak Mist"),NIGHT),go("yaksu",L("새벽 약수정에서 하산 안내","Guide hikers down from Yaksujeong at dawn"))],
   L("능선의 안개가 걷히고 첫 햇살이 바위를 비춘다. 산이 당신을 알아본다.","The mist on the ridge lifts and the first sunlight hits the rocks. The mountain knows you.")]]},
 rider:{b:L("초보 라이더","Rookie Rider"),k:"gig",s:[
  [L("동네 라이더","Neighborhood Rider"),[C.jj("deliv",20,L("배달 완료","Deliveries")),C.jj("dongs",8,L("외운 동 번호","Building numbers memorized"))],[go("gate",L("정문 라이더 대기소","Main Gate rider stand")),cnt("walk",2000,L("2km 달리기","Run 2km"))]],
  [{_:L("단골왕","King of Regulars"),bolt:L("관악 번개","Gwanak Lightning"),regular:L("단골왕","King of Regulars")},[C.jj("ontime",30,L("제시간 배달","On-time deliveries")),C.sk("nav",3)],[go("eng",L("공대 꼭대기 배달","Delivery to the top of Engineering")),go("dorm",L("기숙사 야식 배달","Late-night delivery to the dorms"))]],
  [L("배달의 달인","Delivery Master"),[C.jj("deliv",120,L("배달 완료","Deliveries")),C.board(4)],[cnt("walk",5000,L("5km 달리기","Run 5km")),go("lib",L("중앙도서관 앞 간식 배달","Snack delivery outside the Central Library"))]],
  [L("배달의 전설","Delivery Legend"),[C.jj("tips",300000,L("받은 팁(원)","Tips received (won)")),C.boss(2),C.bond(2)],[go("top",L("산꼭대기 배달 한 건","One delivery to the mountaintop")),go("dorm",L("기숙사 새벽 배달","Dawn delivery to the dorms")),go("gate",L("정문까지 질주","Sprint to the Main Gate"))]]]},
 guard:{b:L("수습 지킴이","Trainee Guard"),k:"luck",s:[
  [L("야간 순찰조","Night Patrol"),[C.jj("patrol",40,L("순찰 지점 확인","Patrol points checked"))],[go("budle",L("밤의 버들골 순찰","Night patrol at Beodeulgol"),NIGHT),go("gate",L("정문 초소 교대","Shift change at the Main Gate booth"))]],
  [L("지킴이 반장","Patrol Chief"),[C.jj("guide",15,L("늦은 학생 귀가 안내","Late students sent home")),C.sk("body",3)],[go("eng",L("공대 뒤 초소","Booth behind Engineering"),NIGHT),go("lib",L("중앙도서관 마지막 불 확인","Check the last light at the Central Library"),NIGHT)]],
  [L("관악의 눈","Eyes of Gwanak"),[C.jj("nothing",30,L("\"아무것도 없습니다\"","\"There's nothing there\"")),C.wildW(20)],[go("dorm",L("기숙사 둘레 순찰","Patrol around the dorms"),NIGHT),cnt("walk",6000,L("순찰 6km","Patrol 6km"))]],
  [L("잠들지 않는 수호자","Sleepless Guardian"),[C.jj("calm",10,L("들개 무사히 지나치기","Stray dogs passed safely")),C.boss(2),C.legend(5)],[go("budle",L("밤의 버들골","Beodeulgol at night"),NIGHT),go("eng",L("공대 언덕 마지막 순찰","Last patrol on the Engineering hill"),NIGHT),go("gate",L("새벽 정문에서 해 뜨는 것 보기","Watch the sunrise at the Main Gate"),DAWN)]]]},
 driver:{b:L("셔틀 수습 기사","Trainee Shuttle Driver"),k:"sta",s:[
  [L("정시 운행 기사","On-Time Driver"),[C.gv("pax",150,L("승객 수송","Passengers carried"))],[go("gate",L("정문 정류장","Main Gate stop")),go("eng",L("공대 정류장","Engineering stop"))]],
  [L("노선 반장","Route Chief"),[C.gv("served",60,L("정류장 정차 처리","Stops served")),C.sk("nav",3)],[go("dorm",L("기숙사 정류장","Dorm stop")),go("su",L("학생회관 기사 대기실","Drivers' room at the Student Center"))]],
  [L("순환선의 달인","Loop Line Master"),[C.gv("laps",15,L("왕복 완주","Round trips")),C.titles(8)],[go("lib",L("중앙도서관 정류장","Central Library stop")),go("gate",L("정문 막차","Last bus at the Main Gate"),NIGHT)]],
  [L("노선의 전설","Legend of the Route"),[C.gv("pax",2000,L("승객 수송","Passengers carried")),C.bond(2),C.legend(4)],[go("dorm",L("첫차 기숙사","First bus at the dorms"),DAWN),go("eng",L("공대 꼭대기","Top of Engineering")),go("gate",L("정문 종점","Main Gate terminus"))]]]},
 cook:{b:L("조리 보조","Kitchen Assistant"),k:"gig",s:[
  [L("조리원","Cook"),[C.gv("served",60,L("배식","Meals served"))],[go("su",L("학생회관 식당","Student Center cafeteria")),dd("food",L("식당에서 재료 손질 시험","Prep test at a cafeteria"),30,L("칼질 소리가 고르다.","The knife beats an even rhythm."))]],
  [L("배식의 달인","Serving Master"),[C.gv("perfect",5,L("완벽한 배식","Perfect services")),C.sk("hand",3)],[dd("food",L("식당 점심 러시","Lunch rush at a cafeteria"),40,L("줄이 끊기지 않았는데 아무도 기다리지 않았다.","The line never broke, but no one waited.")),go("dorm",L("기숙사 식당 지원","Help at the dorm cafeteria"))]],
  [L("조리장","Head Cook"),[C.gv("regular",30,L("단골","Regulars")),C.board(4)],[go("su",L("학생회관 식단 회의","Menu meeting at the Student Center")),dd("food",L("식당에서 한 주 식단 짜기","Plan a week's menu at a cafeteria"),60,L("영양사님이 그대로 쓰겠다고 했다.","The dietitian said she'd use it as is."))]],
  [L("학관의 전설","Legend of the Student Cafeteria"),[C.gv("brk",15,L("천원의 아침 근무","1,000-won breakfast shifts")),C.bond(3),C.legend(4)],[dd("food",L("식당에서 전설의 국물","The legendary broth at a cafeteria"),90,L("국자를 내려놓자 박수가 터졌다.","When you put the ladle down, applause broke out.")),go("su",L("학생회관 배식대","Student Center serving line")),go("dorm",L("기숙사 아침 배식","Dorm breakfast service"),DAWN)]]]},
 exchange:{b:L("새 교환학생","New Exchange Student"),k:"xp",s:[
  [L("한국어 중급","Intermediate Korean"),[C.gv("kor",50,L("한국어 실력","Korean level"))],[go("su",L("학생회관 언어교환 모임","Language exchange at the Student Center")),cnt("met",5,L("새 얼굴 5명","5 new faces"))]],
  [L("버디 리더","Buddy Leader"),[C.gv("xch",8,L("언어교환","Language exchanges")),C.met(25)],[go("dorm",L("기숙사 새 교환학생 안내","Show new exchange students around the dorms")),go("jaha",L("자하연 한 바퀴 안내","Guide a walk around Jahayeon"))]],
  [L("명예 관악인","Honorary Gwanakian"),[C.gv("kor",100,L("한국어 실력","Korean level")),C.titles(8)],[go("kyu",L("규장각 견학 통역","Interpret a Kyujanggak tour")),go("budle",L("버들골 국제 피크닉","International picnic at Beodeulgol"))]],
  [L("관악 국제 대사","Gwanak Global Ambassador"),[C.bond(3),C.legend(4),C.boss(2)],[go("gate",L("정문에서 새 학기 환영","Welcome the new semester at the Main Gate")),dd("su",L("학생회관 국제 문화 축제","International culture festival at the Student Center"),90,L("부스 열두 개, 언어는 아홉 개였다.","Twelve booths, nine languages.")),go("jaha",L("자하연에서 작별 사진","Farewell photo at Jahayeon"))]]]},
 gosi:{b:L("고시 새내기","New Exam Candidate"),k:"study",s:[
  [L("독서실 주민","Study Room Resident"),[C.gv("streak",3,L("연속 공부(일)","Study streak (days)"))],[cnt("study",120,L("도서관 공부 120분","Study 120 minutes at the library")),go("lib",L("중앙도서관 단골 자리","Your usual seat at the Central Library"))]],
  [L("순공 장인","Pure Study Artisan"),[C.gv("mock",2,L("모의고사","Mock exams")),C.study(600)],[cnt("study",300,L("도서관 공부 300분","Study 300 minutes at the library")),go("kyu",L("규장각에서 머리 식히기","Clear your head at Kyujanggak"))]],
  [L("합격 유력","Likely to Pass"),[C.gv("prog",100,L("진도(%)","Progress (%)")),C.sk("study",5)],[cnt("study",600,L("도서관 공부 600분","Study 600 minutes at the library")),dd("lib",L("중앙도서관 실전 모의고사","Full mock exam at the Central Library"),180,L("시계를 보지 않고도 시간이 맞았다.","You finished on time without looking at the clock."))]],
  [L("전설의 합격자","Legendary Passer"),[C.gv("mock",8,L("모의고사","Mock exams")),C.legend(4),C.boss(2)],[go("gate",L("정문에서 합격 소식 듣기","Hear the results at the Main Gate")),dd("su",L("학생회관에서 합격 수기 쓰기","Write a passing memoir at the Student Center"),60,L("첫 문장은 '하루도 거르지 않았다'였다.","The first line: 'I didn't skip a single day.'"))]]]},
 alum:{b:L("졸업 1년차","First-Year Alum"),k:"luck",s:[
  [L("선배님","Senior Alum"),[C.gv("treat",3,L("후배 밥 사주기","Meals bought for juniors"))],[go("su",L("학생회관 학식 맛보기","Taste the Student Center cafeteria again")),go("jaha",L("자하연 추억 산책","Memory walk at Jahayeon"))]],
  [L("대선배","Distinguished Senior"),[C.gv("memo",6,L("추억의 장소","Places of memory")),C.rep(40)],[go("lib",L("중앙도서관 옛 자리","Your old seat at the Central Library")),dd("su",L("학생회관 후배 진로 상담","Career chat with juniors at the Student Center"),40,L("'나 때는'을 한 번도 안 했다. 성장했다.","You never once said 'back in my day.' Growth."))]],
  [L("기부왕","Donation King"),[C.gv("donate",200000,L("천원의 식사 기부(원)","1,000-won meal donations (won)")),C.titles(8)],[dd("food",L("식당 기부함 채우기","Fill the cafeteria donation box"),20,L("기부함이 묵직해졌다.","The donation box got heavy.")),go("gate",L("정문 홈커밍 행사","Homecoming at the Main Gate"))]],
  [L("관악의 어른","Elder of Gwanak"),[C.bond(3),C.legend(4),C.boss(2)],[go("kyu",L("규장각 동문 모임","Alumni gathering at Kyujanggak")),dd("su",L("학생회관 장학금 전달식","Scholarship ceremony at the Student Center"),60,L("받는 학생보다 주는 손이 더 떨렸다.","The giving hands shook more than the student's.")),go("budle",L("버들골에서 후배들과 사진","Photo with juniors at Beodeulgol"))]]]},
 visitor:{b:L("견학 온 고1","Visiting Freshman (HS)"),k:"luck",s:[
  [L("수험생","Exam Taker"),[C.gv("photos",6,L("인증샷","Proof photos"))],[go("gate",L("정문 '샤' 앞 인증샷","Proof photo at the Main Gate")),go("lib",L("중앙도서관 견학","Central Library tour"))]],
  [L("합격 기운 충만","Full of Passing Luck"),[C.gv("giun",150,L("합격 기운","Passing luck")),C.gv("ask",8,L("재학생에게 질문","Questions to students"))],[go("jaha",L("자하연에서 소원 빌기","Make a wish at Jahayeon")),go("kyu",L("규장각 앞 기념 사진","Photo at Kyujanggak"))]],
  [L("예비 새내기","Incoming Freshman"),[C.titles(8),C.board(3)],[go("su",L("학생회관 새내기 안내","Freshman orientation at the Student Center")),go("dorm",L("기숙사 미리 보기","Preview the dorms"))]],
  [L("관악의 새 얼굴","New Face of Gwanak"),[C.bond(2),C.legend(4),C.boss(1)],[go("gate",L("정문으로 다시 들어오기","Walk back in through the Main Gate")),go("lib",L("중앙도서관 첫 자리","Your first seat at the Central Library")),go("budle",L("버들골 새내기 모임","Freshman meetup at Beodeulgol"))]]]},
 resident:{b:L("산책 초보","Walking Beginner"),k:"sta",s:[
  [L("동네 산책러","Neighborhood Walker"),[C.gv("walks",4,L("산책 완주","Walks completed"))],[go("jaha",L("자하연 한 바퀴","A loop of Jahayeon")),go("budle",L("버들골 쉼터","Beodeulgol rest spot"))]],
  [L("동네 반장","Neighborhood Captain"),[C.gv("greet",25,L("이웃 인사","Neighbor greetings")),C.sk("talk",3)],[go("gate",L("정문 아침 인사","Morning greetings at the Main Gate"),DAWN),cnt("walk",3000,L("산책 3km","Walk 3km"))]],
  [L("관악의 이웃","Gwanak's Neighbor"),[C.gv("routine",7,L("같은 시간 루틴(일)","Same-time routine (days)")),C.titles(8)],[go("yaksu",L("약수정까지 산책","Walk to Yaksujeong")),cnt("walk",6000,L("산책 6km","Walk 6km"))]],
  [L("관악 산책의 전설","Legend of Gwanak Walks"),[C.bond(3),C.legend(4),C.boss(1)],[go("jaha",L("새벽 자하연","Jahayeon at dawn"),DAWN),go("budle",L("버들골 한 바퀴","A loop of Beodeulgol")),go("top",L("능선 최고 지점까지","All the way to the ridge top"))]]]},
 pungsu:{b:L("풍수 견습","Feng Shui Apprentice"),k:"luck",s:[
  [L("지관","Geomancer"),[C.gv("veins",5,L("지맥 읽기","Veins read"))],[go("gate",L("정문 앞 지맥","Earth vein at the Main Gate")),go("jaha",L("자하연 수기","Water energy at Jahayeon"))]],
  [L("풍수사","Feng Shui Master"),[C.gv("mend",8,L("봉인 보강","Seal reinforcements")),C.sk("nav",3)],[go("budle",L("버들골 봉인 자리","Seal spot at Beodeulgol"),NIGHT),go("lib",L("중앙도서관 앞 기운","Energy outside the Central Library"))]],
  [L("봉인 관리자","Keeper of the Seal"),[C.gv("mend",20,L("봉인 보강","Seal reinforcements")),C.titles(8)],[go("jaun",L("자운암 골짜기 기운","Energy of the Jaunam valley")),go("top",L("능선 최고 지점","Highest point of the ridge"))]],
  [L("관악의 지킴","Warden of Gwanak"),[C.bond(2),C.legend(5),C.boss(2)],[go("gate",L("정문 할아버지께 인사","Greet the old man at the Main Gate")),go("jaun",L("자운암 아래 봉인","Seal below Jaunam"),NIGHT),go("jaha",L("새벽 자하연","Jahayeon at dawn"),DAWN)]]]},
 cat:{b:L("길고양이","Stray Cat"),k:"luck",s:[
  [L("자하연 고양이","Jahayeon Cat"),[C.gv("snack",10,L("간식 얻기","Treats received"))],[go("jaha",L("자하연 명당","Best spot at Jahayeon")),go("su",L("학생회관 뒤 그늘","Shade behind the Student Center"))]],
  [L("명당의 주인","Owner of the Best Spot"),[C.gv("turf",5,L("영역 표시","Territories marked")),C.gv("nap",600,L("낮잠(분)","Naps (min)"))],[go("budle",L("버들골 잔디","Beodeulgol lawn")),go("lib",L("중앙도서관 계단 햇볕","Sunny steps of the Central Library"))]],
  [L("캠퍼스 냥이 대장","Campus Cat Boss"),[C.gv("photo",10,L("사진 찍히기","Photographed")),C.titles(6)],[go("gate",L("정문 순찰","Patrol the Main Gate")),go("dorm",L("기숙사 순찰","Patrol the dorms"))]],
  [L("관악 고양이 전설","Gwanak Cat Legend"),[C.bond(2),C.legend(3),C.wildW(10)],[go("jaha",L("새벽 자하연","Jahayeon at dawn"),DAWN),go("budle",L("버들골 언덕","Beodeulgol hill")),go("jaun",L("자운암 돌계단","Jaunam's stone steps"))]]]},
 duck:{b:L("아기 오리","Duckling"),k:"luck",s:[
  [L("자하연 오리","Jahayeon Duck"),[C.gv("ducklings",5,L("아기 오리 집에 데려오기","Ducklings brought home"))],[go("jaha",L("자하연 한 바퀴 헤엄","Swim a loop of Jahayeon")),go("su",L("학생회관 앞 산책","Waddle outside the Student Center"))]],
  [L("연못의 주인","Master of the Pond"),[C.gv("refuse",10,L("빵 정중히 거절","Bread politely refused")),C.gv("swim",240,L("자하연 수영(분)","Jahayeon swims (min)"))],[go("budle",L("버들골 산책","Walk at Beodeulgol")),go("jaha",L("자하연 가운데","Middle of Jahayeon"))]],
  [L("오리 가족 대장","Duck Family Captain"),[C.gv("cross",10,L("오리 가족 길 건너기","Family road crossings")),C.titles(6)],[go("gate",L("정문까지 줄지어 걷기","Waddle in line to the Main Gate")),go("jaha",L("자하연 귀가","Return to Jahayeon"))]],
  [L("관악 오리 전설","Gwanak Duck Legend"),[C.bond(2),C.legend(3),C.wildW(10)],[go("jaha",L("새벽 자하연 물안개","Dawn mist on Jahayeon"),DAWN),go("budle",L("버들골 언덕","Beodeulgol hill")),go("jaha",L("자하연 한가운데에서 꽥","Quack from the middle of Jahayeon"))]]]},
 president:{b:L("임명 첫해","First Year in Office"),k:"luck",s:[
  [L("순시 다니는","On Rounds"),[C.gv("prPatrol",1,L("캠퍼스 순시 완주","Campus rounds completed"))],[go("gate",L("정문 순시","Main Gate rounds")),go("lib",L("중앙도서관 순시","Central Library rounds"))]],
  [L("연임","Second Term"),[C.gv("prGreet",30,L("총장을 알아본 사람","People who recognized you")),C.board(3)],[go("su",L("학생회관 간담회","Town hall at the Student Center")),go("eng",L("공대 연구실 방문","Visit Engineering labs"))]],
  [L("명예","Emeritus"),[C.titles(10),C.legend(3)],[go("kyu",L("규장각 귀빈 안내","Guide guests at Kyujanggak")),go("dorm",L("기숙사 순시","Dorm rounds"))]],
  [L("관악의 큰 어른","Great Elder of Gwanak"),[C.bond(3),C.legend(5),C.boss(2)],[go("gate",L("정문에서 졸업생 배웅","See graduates off at the Main Gate")),go("jaha",L("자하연 산책","Walk at Jahayeon")),go("budle",L("버들골 축제","Beodeulgol festival"))]]]},
 monk:{b:L("행자","Novice"),k:"sta",s:[
  [L("수행승","Practicing Monk"),[C.my("dawn",3,L("새벽 예불","Dawn services")),C.my("sweep",1000,L("산길 쓸기(m)","Trail swept (m)"))],[go("jaun",L("자운암 마당에 서기","Stand in Jaunam's courtyard")),cnt("tea",3,L("차 공양 3번","Share tea 3 times"))],
   L("새벽 종소리가 골짜기를 따라 내려간다. 오늘부터 산길이 조금 더 가깝다.","The dawn bell rolls down the valley. From today the trail feels a little closer.")],
  [{_:L("선승","Seon Monk"),zen:L("선승","Seon Monk"),sutra:L("강백","Sutra Lecturer")},[C.my("tea",20,L("차 공양","Tea shared")),C.my("calm",8,L("마음 다스리기","Calm the Mind"))],[go("yaksu",L("약수정 쉼터 차 자리 살피기","Check the tea spot at Yaksujeong")),cnt("sweep",500,L("산길 500m 쓸기","Sweep 500m of trail"))]],
  [L("산문의 어른","Elder of the Mountain Gate"),[C.sk("talk",4),C.bond(2),C.my("dawn",15,L("새벽 예불","Dawn services"))],[go("pagoda",L("파고다쉼터","Pagoda Shelter")),go("camp",L("관악산 제4야영장","Gwanaksan Campsite 4")),cnt("calm",3,L("마음 다스리기 3번","Calm the Mind 3 times"))]],
  [L("관악 큰스님","Great Monk of Gwanak"),[C.item("sun_ember",1,L("해돋이 불씨","Sunrise ember")),C.lgOne("jaunam",L("자운암 전설 이야기 마무리","Finish the Jaunam legend")),C.my("tea",60,L("차 공양","Tea shared"))],
   [go("jaun",L("새벽 자운암에서 예불","Dawn service at Jaunam"),DAWN),go("top",L("능선에서 해돋이 맞기","Greet the sunrise on the ridge"),DAWN),go("gate",L("산 아래 정문까지 내려가 사람들 배웅","Walk down to the Main Gate and see people off"))],
   L("등산객도 학생도 걸음을 멈추고 고개를 숙인다. '큰스님'은 이 게임이 붙인 가상의 칭호다.","Hikers and students alike pause and bow. 'Great Monk' is a fictional honorific made up for this game.")]]},
 pastor:{b:L("전도사","Assistant Pastor"),k:"luck",s:[
  [L("목사","Pastor"),[C.my("listen",8,L("이야기 들어 주기","Stories listened to")),C.my("counsel",3,L("고민 상담","Counseling sessions"))],[go("su",L("학생회관 동아리방 들르기","Drop by the Student Center club rooms")),cnt("listen",3,L("이야기 3번 들어 주기","Listen to 3 stories"))]],
  [{_:L("캠퍼스 목사","Campus Pastor"),counsel:L("캠퍼스 상담 목사","Campus Counseling Pastor"),care:L("나눔 목사","Sharing Pastor")},[C.bond(1),C.my("club",5,L("동아리 모임 돕기","Club meetings helped"))],[go("budle",L("버들골에서 학생들과 산책","Walk with students at Beodeulgol")),dd("su",L("학생회관 고민 상담 창구","Student Center counseling desk"),60,L("마지막 학생이 웃으며 일어났다.","The last student stood up smiling."))]],
  [L("동네의 어른","Elder of the Neighborhood"),[C.sk("talk",4),C.my("kind",5,L("작은 미담","Small kindnesses")),C.met(40)],[go("gate",L("정문 앞 새벽 청소 함께하기","Join the dawn cleanup at the Main Gate"),DAWN),cnt("listen",6,L("이야기 6번 더","6 more stories"))]],
  [L("관악의 등불","Lamp of Gwanak"),[C.bond(3),C.legend(4),C.titles(12)],[go("dorm",L("기숙사 앞 시험 기간 간식 나눔","Exam-week snacks outside the dorms"),NIGHT),go("lib",L("중앙도서관 앞 응원 쪽지","Cheer notes outside the Central Library")),dd("su",L("학생회관에서 마음 쉼터 열기","Open a rest space at the Student Center"),90,L("누구든 앉았다 갈 수 있는 자리가 생겼다.","There is now a seat anyone can rest in."))],
   L("오래 들어 준 사람들이 하나둘 찾아와 인사한다. '관악의 등불'은 이 게임이 붙인 가상의 칭호다.","People you listened to over the years drop by to say hello. 'Lamp of Gwanak' is a fictional honorific made up for this game.")]]},
 butler:{b:L("초보 집사","Rookie Cat Carer"),k:"luck",s:[
  [L("급식소 당번","Feeding Station Keeper"),[C.my("feed",10,L("급식소 채우기","Stations filled")),C.cats(3)],[go("jaha",L("자하연 급식소","Jahayeon feeding station")),cnt("feed",3,L("급식소 3번 채우기","Fill stations 3 times"))]],
  [L("캠퍼스 집사","Campus Cat Carer"),[C.my("feed",40,L("급식소 채우기","Stations filled")),C.sk("talk",3)],[go("budle",L("버들골 급식소","Beodeulgol feeding station")),cnt("check",3,L("건강 살피기 3번","3 health checks"))]],
  [L("고양이 돌봄 반장","Cat Care Captain"),[C.my("check",12,L("건강 살피기","Health checks")),C.bond(2)],[go("eng",L("공대 언덕 급식소","Engineering hill feeding station")),go("su",L("학생회관 뒤 급식소","Feeding station behind the Student Center"))]],
  [L("관악 냥이들의 집사장","Chief Carer of Gwanak's Cats"),[C.my("feed",150,L("급식소 채우기","Stations filled")),C.legend(4),C.titles(10)],[go("jaha",L("새벽 자하연 급식소","Jahayeon station at dawn"),DAWN),go("budle",L("버들골 급식소","Beodeulgol feeding station")),cnt("feed",4,L("급식소 4번 채우기","Fill stations 4 times"))]]]},
 librarian:{b:L("사서 보조","Library Assistant"),k:"study",s:[
  [L("열람실 지기","Reading Room Keeper"),[C.my("shelve",60,L("책 꽂기(권)","Books reshelved")),C.my("seat",3,L("열람실 자리 정리","Seats cleared"))],[go("lib",L("중앙도서관 반납함","Central Library return bin")),cnt("shelve",20,L("책 20권 꽂기","Reshelve 20 books"))]],
  [L("주제 전문 사서","Subject Librarian"),[C.my("help",10,L("자료 찾기 상담","Reference help")),C.sk("study",3)],[cnt("help",3,L("자료 찾기 상담 3번","Reference help 3 times")),go("kyu",L("규장각 서고 견학","Tour the Kyujanggak stacks"))]],
  [L("고문헌 사서","Rare Books Librarian"),[C.my("arch",5,L("고문헌 손질","Rare books cared for")),C.legend(3)],[go("kyu",L("규장각 고문헌실","Kyujanggak rare book room")),cnt("arch",2,L("고문헌 손질 2번","Care for rare books twice"))]],
  [L("관악 지식의 문지기","Gatekeeper of Gwanak's Knowledge"),[C.my("shelve",1000,L("책 꽂기(권)","Books reshelved")),C.bond(2),C.boss(2)],[dd("lib",L("중앙도서관 서가 대정리","Great shelf reorganization at the Central Library"),120,L("분류표 한 장이 서가 전체와 맞아떨어졌다.","One classification chart matched the entire stacks.")),go("kyu",L("규장각 특별 전시 준비","Prepare a special exhibit at Kyujanggak")),go("lib",L("중앙도서관 마지막 불 끄기","Turn off the last light at the Central Library"),NIGHT)]]]},
 squirrel:{b:L("아기 다람쥐","Baby Squirrel"),k:"climb",s:[
  [L("도토리 수집가","Acorn Collector"),[C.my("stash",40,L("묻어 둔 도토리","Acorns cached"))],[go("jaun",L("자운암 아래 참나무","Oaks below Jaunam")),cnt("stash",15,L("도토리 15개 묻기","Cache 15 acorns"))]],
  [L("능선 다람쥐","Ridge Squirrel"),[C.climb(800),C.my("spots",3,L("저장 굴","Caches used"))],[go("top",L("능선 최고 지점","Highest point of the ridge")),go("yaksu",L("약수정 바위틈","Rock crevice at Yaksujeong"))]],
  [L("숲의 저장왕","Hoard King of the Forest"),[C.my("stash",300,L("묻어 둔 도토리","Acorns cached")),C.wildW(10)],[go("camp",L("제4야영장 숲","Woods at Campsite 4")),cnt("stash",40,L("도토리 40개 묻기","Cache 40 acorns"))]],
  [L("관악산 다람쥐 대왕","Great Squirrel of Gwanaksan"),[C.my("refuse",10,L("사람 음식 거절","Human food refused")),C.expC("vista",L("전망 포인트 순례 기록","Viewpoint pilgrimage record")),C.legend(3)],[go("top",L("새벽 능선 꼭대기","Ridge top at dawn"),DAWN),go("pagoda",L("파고다쉼터 소나무","Pines at Pagoda Shelter")),go("jaun",L("자운암 돌계단","Jaunam's stone steps"))]]]},
 creator:{b:L("새내기 크리에이터","Rookie Creator"),k:"luck",s:[
  [L("동네 채널","Local Channel"),[C.my("videos",3,L("올린 영상","Videos posted")),C.my("subs",300,L("구독자","Subscribers"))],[go("gate",L("정문 오프닝 촬영","Film an intro at the Main Gate")),cnt("videos",1,L("영상 1편 올리기","Post 1 video"))]],
  [L("캠퍼스 인기 채널","Popular Campus Channel"),[C.my("subs",2000,L("구독자","Subscribers")),C.my("consent",5,L("허락 받고 찍기","Filmed with consent"))],[go("jaha",L("자하연 브이로그","Vlog at Jahayeon")),go("jaun",L("자운암 가는 길 풍경","Scenery on the way to Jaunam"))]],
  [L("관악 대표 크리에이터","Gwanak's Top Creator"),[C.my("videos",25,L("올린 영상","Videos posted")),C.titles(8)],[go("budle",L("버들골 야경","Night view at Beodeulgol"),NIGHT),cnt("videos",2,L("영상 2편 올리기","Post 2 videos"))]],
  [L("전설의 관악 브이로거","Legendary Gwanak Vlogger"),[C.my("subs",30000,L("구독자","Subscribers")),C.bond(2),C.legend(4)],[go("top",L("능선 해돋이 촬영","Film the sunrise on the ridge"),DAWN),go("lib",L("중앙도서관 구독자 모임","Subscriber meetup at the Central Library")),cnt("videos",1,L("기념 영상 올리기","Post a commemorative video"))]]]}};
LAD.rotc={b:L("1년차 후보생","First-Year Cadet"),k:"sta",s:[
  [L("2년차 후보생","Second-Year Cadet"),[C.my("pt",8,L("아침 체력 단련","Morning PT")),C.my("mil",4,L("군사학 수업","Military science classes"))],[go("rotc",L("66동 학군단 아침 점호","Morning roll call at ROTC (Bldg 66)")),cnt("walk",2000,L("구보 2km","Run 2km"))]],
  [L("하계 훈련 수료 후보생","Summer Training Graduate"),[C.sk("body",3),C.my("lead",8,L("리더십 훈련","Leadership training"))],[go("top",L("능선 행군","Ridge march")),go("camp",L("제4야영장 야영 훈련","Camp training at Campsite 4")),go("rotc",L("66동에 수료 보고","Report completion at Bldg 66"))]],
  [L("임관 장교(소위)","Commissioned Officer (2nd Lt.)"),[C.study(600),C.titles(8),C.board(3)],[dd("rotc",L("66동 임관식 예행연습","Commissioning rehearsal at Bldg 66"),60,L("동기들과 줄을 맞춰 섰다. 4년이 한 줄로 정리되는 느낌이다.","You line up with your classmates. Four years fall into a single line.")),go("gate",L("임관식 날 정문에서 가족 맞이","Meet your family at the Main Gate on commissioning day"))],
   L("가족이 계급장을 달아 준다. 함께 버틴 동기들과 마지막으로 구령을 맞춘다.","Your family pins on your rank insignia. One last cadence with the classmates who saw it through with you.")],
  [L("관악 출신 명예 리더","Honored Leader from Gwanak"),[C.bond(3),C.legend(4),C.boss(2)],[go("rotc",L("66동 후배 후보생 격려","Encourage junior cadets at Bldg 66")),go("budle",L("버들골 리더십 강연","Leadership talk at Beodeulgol")),go("gate",L("정문에서 후배들 배웅","See juniors off at the Main Gate"))],
   L("후배 후보생들이 경례로 맞는다. '명예 리더'는 이 게임이 붙인 가상의 칭호다.","Junior cadets greet you with a salute. 'Honored Leader' is a fictional title made up for this game.")]]};
const CER=[null,L("선배가 어깨를 툭 친다. \"이제 제법인데?\"","A senior taps your shoulder. \"Not bad at all now.\""),L("아는 얼굴들이 하나둘 모여 박수를 친다.","Familiar faces gather one by one and clap."),
 L("관악당에 이름이 올랐다. 처음 보는 사람도 먼저 인사를 한다.","Your name is on the Gwanak board. Even strangers greet you first."),L("정문부터 산자락까지 소문이 퍼졌다. 오늘은 관악이 당신을 기억하는 날이다.","Word spread from the Main Gate to the foothills. Today Gwanak remembers you.")];

/* ───────── 단계 판정 ───────── */
const ladOf=role=>LAD[role]||null;
const stageOf=role=>+Z.rank[role||R.role]||0;
const specId=()=>T(()=>Peak.Z.spec[R.role],null);
function name(role,st){const l=ladOf(role);if(!l)return "";if(!st)return l.b;const n=l.s[st-1][0];if(typeof n==="string")return n;const sp=T(()=>Peak.Z.spec[role],null);return (sp&&n[sp])||n._;}
function autoConds(st){const out=[];
  if(st>=2)out.push({d:L("1차 전직","1st job advancement"),g:1,v:()=>specId()?1:0});
  if(st>=3)out.push({d:L("2차 전직","2nd job advancement"),g:1,v:()=>T(()=>Peak.Z.adv[R.role]?1:0,0)});
  if(st>=4)out.push({d:L("3차 전직","3rd job advancement"),g:1,v:()=>T(()=>Peak.Z.adv3[R.role]?1:0,0)});
  return out;}
function conds(role,st){const l=ladOf(role);if(!l||!st||!l.s[st-1])return [];return [{d:"Lv",g:LV[st],v:()=>R.lv},...autoConds(st),...l.s[st-1][1]];}
const gOf=c=>typeof c.g==="function"?c.g():c.g;
const okC=c=>T(()=>+c.v(),0)>=gOf(c);
function steps(role,st){const l=ladOf(role);return l&&l.s[st-1]?l.s[st-1][2]:[];}
function can(st){if(!R||!R.started)return false;const role=R.role;if(!ladOf(role)||stageOf(role)!==st-1||Z.trial[role])return false;return conds(role,st).every(okC);}

/* ───────── 단계 시험 ───────── */
const tgOf=st=>{const p=PE();return p?T(()=>p.tgP[st.at](),null):null;};
const atTg=tg=>{const p=PE();return !!(p&&tg&&T(()=>p.atTg(tg),false));};
const wOk=st=>!st.w||T(()=>st.w[0](),false);
function val(c){const p=PE();if(p&&p.cV[c])return T(()=>+p.cV[c](),0);const v=my()[c];return Array.isArray(v)?v.length:+v||0;}
function trialStart(st){if(!can(st))return false;const role=R.role;Z.trial[role]={st,i:0,base:null};tBase();const s0=steps(role,st)[0];
  note(L("🪜 단계 시험 시작","🪜 Stage trial started"),`${name(role,st)}: ${s0.d}`,"quest");return true;}
function tStep(){const t=R&&R.started&&Z.trial[R.role];return t?steps(R.role,t.st)[t.i]||null:null;}
function tBase(){const t=Z.trial[R.role];if(!t)return;const s=tStep();t.base=s&&s.k==="cnt"?val(s.c):null;}
function tProg(){const t=Z.trial[R.role],s=tStep();if(!s||s.k!=="cnt")return 0;return Math.max(0,val(s.c)-(t.base||0));}
function tAdvance(){const role=R.role,t=Z.trial[role];if(!t)return;const q=steps(role,t.st);t.i++;
  if(t.i>=q.length){Z.trial[role]=null;if(QUIET)riseApply(t.st);else R.queue.push(()=>rise(t.st));return;}
  tBase();note(L("🪜 단계 시험 통과","🪜 Trial step cleared"),`${t.i}/${q.length}, ${q[t.i].d}`,"quest");}
function tTick(){const s=tStep();if(!s)return;if(s.k==="cnt"&&tProg()>=s.goal)tAdvance();else if(s.k==="go"&&wOk(s)&&atTg(tgOf(s)))tAdvance();}
function tDo(s){G.skipMinutes(s.m||30);A.st(-6);G.cardOpen(L("🪜 단계 시험","🪜 Stage trial"),s.d,`<p>${E(s.txt||"")}</p>`);G.act(L("확인","OK"),()=>{G.closeCard();tAdvance();},true);}
function tFight(s){const battle=T(()=>X._deep.battle,null);if(!battle){G.toast(L("전투 모듈이 아직 준비되지 않았어요","The battle module isn't ready yet"));return;}
  const f=s.foe,lv=R.lv;const hpK=1+0.08*lv,atK=1+0.02*lv;const foe={n:f.n,hp:Math.round(f.hp*hpK),atk:[Math.round(f.atk[0]*atK),Math.round(f.atk[1]*atK)],moves:f.moves};
  G.closeCard();battle([foe],{title:"🌫️ "+f.n,sub:s.d,onEnd:(win)=>{if(win){gr("battle","jobsext:fight:"+R.role,{xp:200,money:20000,why:L("보스 격파","Boss defeated")});tAdvance();}
    else G.toast(L("안개가 다시 짙어졌다. 숨을 고르고 다시 도전하세요","The mist thickens again. Catch your breath and try again"));}});}
function riseApply(st){const role=R.role;Z.rank[role]=Math.max(stageOf(role),st);const nm=name(role,st);const p=PE();
  if(p)T(()=>p.title(nm,true));else T(()=>X._story.giveTitle(nm));
  const r=gr("quest","jobsext:rise:"+role+":"+st,{xp:[0,150,300,500,800][st],money:[0,10000,30000,60000,100000][st],why:L("단계 오름","Stage up")});
  if(st>=2&&p)T(()=>p.addRn([0,0,200,400,800][st]));return r||{};}
function rise(st){const role=R.role;const ro=A.roleOf();const prev=name(role,st-1);const r=riseApply(st);const nm=name(role,st);const l=ladOf(role);const own=l&&l.s[st-1]&&l.s[st-1][3];
  try{window.__audio&&__audio.play("levelup");}catch(_){}
  if(!cheat())T(()=>G.post(L("관악당봇","Gwanak Bot"),`${ro.icon} ${prev} → ${nm}`));
  G.cardOpen(L("🪜 단계 오름식","🪜 Stage-up ceremony"),`${ro.icon} ${prev} → ${nm}`,`<p>${E(own||CER[st])}</p><p><b>${E(L("칭호","Title"))}: ${E(nm)}</b></p><p class="note">${E(L("경험치","XP"))} +${r.xp||0}, +${(r.money||0).toLocaleString()}${E(L("원","won"))}${st>=2?`, ${E(L("명성","Fame"))} +${[0,0,200,400,800][st]}`:""}</p><p class="note">${E(bonusText(role))}</p>`);
  G.act(L("고맙습니다","Thank you"),G.closeCard,true);}
/* 단계 상시 효과: 단계마다 경험치 +0.5%, 그 신분다운 효과 하나(운은 +1%, 나머지 +2%) */
const BK={study:L("공부 인정","Study credit"),paper:L("논문 진척","Paper progress"),prop:L("제안서","Proposal"),climb:L("오르막 기록","Ascent record"),gig:L("알바 수입","Part-time pay"),sta:L("체력 아끼기","Stamina saving"),luck:L("사건 운","Event luck"),xp:L("경험치","XP")};
function bonusOf(role,k){const l=ladOf(role);if(!l)return 0;const n=stageOf(role);if(!n)return 0;let v=0;if(k==="xp")v+=0.005*n;if(l.k===k)v+=(k==="luck"?0.01:0.02)*n;return v;}
function bonusText(role){const l=ladOf(role),n=stageOf(role);if(!l||!n)return "";const a=bonusOf(role,l.k),b=l.k==="xp"?0:bonusOf(role,"xp");
  return `${L("단계 효과","Stage bonus")}: ${BK[l.k]} +${(a*100).toFixed(1)}%${b?`, ${BK.xp} +${(b*100).toFixed(1)}%`:""}`;}

/* ───────── 단계 카드 ───────── */
function card(){if(!G||!R||!R.started)return;const role=R.role,l=ladOf(role),ro=A.roleOf();
  if(!l){G.cardOpen(L("🪜 직업 단계","🪜 Job stages"),`${ro.icon} ${ro.name}`,`<p>${E(L("이 신분에는 아직 단계가 없어요.","This identity has no stages yet."))}</p>`);G.act(L("닫기","Close"),G.closeCard,true);return;}
  const cur=stageOf(role),t=Z.trial[role];let h=`<p class="note">${E(L("단계는 레벨과 조건을 채운 뒤 단계 시험(실제 장소)을 마치면 오릅니다. 2단계부터는 고학년 수첩의 1, 2, 3차 전직이 먼저 필요해요. 갈래는 그대로 두고, 갈래마다 단계 이름이 달라질 수 있어요.","Stages rise when you meet the level and conditions, then finish a stage trial at real places. From stage 2 you first need the 1st, 2nd, 3rd job advancements in the Senior Notebook. Your branch stays, and stage names can differ by branch."))}</p>`;
  if(cur)h+=`<p class="note">${E(bonusText(role))}</p>`;
  h+=`<ol style="margin:4px 0;padding-left:20px">`;
  for(let st=0;st<=4;st++){const done=cur>=st,nm=name(role,st);
    h+=`<li style="margin:3px 0${st===cur+1?";font-weight:600":""}">${done?"✅":st===cur+1?"🔸":"🔒"} <b>${E(nm)}</b>${st?` <small>Lv ${LV[st]}</small>`:""}`;
    if(st&&!done){h+=`<ul class="note" style="margin:2px 0;padding-left:16px">${conds(role,st).map(c=>{const v=T(()=>+c.v(),0),g=gOf(c);return `<li>${okC(c)?"☑️":"⬜"} ${E(c.d)} <small>${c.f?c.f(Math.min(v,g)):Math.floor(Math.min(v,g)).toLocaleString()}/${c.f?c.f(g):g.toLocaleString()}</small></li>`;}).join("")}`;
      h+=`<li>📜 ${E(L("단계 시험","Stage trial"))}: ${steps(role,st).map(s=>E(s.d)).join(" → ")}</li></ul>`;}
    h+=`</li>`;}
  h+=`</ol>`;
  if(t){const q=steps(role,t.st),s=q[t.i];const tg=s.k!=="cnt"?tgOf(s):null;
    h+=`<p>📜 ${E(name(role,t.st))} ${t.i+1}/${q.length}: <b>${E(s.d)}</b>${s.k==="cnt"?` <small>${Math.floor(Math.min(s.goal,tProg())).toLocaleString()}/${s.goal.toLocaleString()}</small>`:tg?` <small>${E(tg.label||tg.name||"")}</small>`:""}${s.w?` <small>${E(s.w[1])}</small>`:""}${s.k==="do"?` <small>${E(L("그 건물 카드에 과제 버튼","Task button on that building's card"))}</small>`:""}</p>`;}
  if(role===PRS.role){const t2=sz().prs;h+=`<h4 style="margin:6px 0 2px">🎖️ ${E(PRS.n)}</h4><p class="note">${t2&&t2.done?E(L("완료","Done")):t2?`${t2.i+1}/${PRS.steps.length}: ${E(PRS.steps[t2.i].d)}`:R.lv>=PRS.lv?E(L("시작할 수 있어요","Ready to start")):`Lv ${PRS.lv}`}</p>`;}
  G.cardOpen(L("🪜 직업 단계","🪜 Job stages"),`${ro.icon} ${ro.name}: ${name(role,cur)}`,h);
  if(role===PRS.role&&!sz().prs&&R.lv>=PRS.lv)G.act(`🎖️ ${PRS.n}`,()=>{stStart();card();});
  if(!t&&cur<4&&can(cur+1))G.act(`📜 ${name(role,cur+1)}`,()=>{trialStart(cur+1);card();},true);
  if(t){const s=tStep();if(s&&s.k==="fight"&&atTg(tgOf(s))&&wOk(s))G.act(`⚔️ ${s.foe.n}`,()=>tFight(s),true);
    G.act(L("단계 시험 그만두기","Quit the stage trial"),()=>{Z.trial[role]=null;card();});}
  if(ROLES[role])G.act(L("📿 오늘의 일과","📿 Today's routine"),dayCard);
  G.act(L("닫기","Close"),G.closeCard,true);}
/* 조건이 처음 다 찬 순간 한 번 알린다 */
function eligCheck(){if(!R.started)return;const role=R.role,n=stageOf(role);if(n>=4||Z.trial[role])return;const k=role+":"+(n+1);if(Z.told[k])return;
  if(can(n+1)){Z.told[k]=1;note(L("🪜 단계 시험이 열렸다","🪜 A stage trial is open"),name(role,n+1));}}

/* ═════════ 새 신분의 하루 ═════════ */
const JOB={};
const hasD=(o,k)=>o[k]===day();
/* ── 스님 ── */
function monkDawn(){const s=my();if(hasD(s,"dawnD"))return G.toast(L("오늘 새벽 예불은 이미 올렸어요","You've already held today's dawn service"));s.dawnD=day();s.dawn=(s.dawn||0)+1;
  G.skipMinutes(30);T(()=>Vitals.restoreMP(mpMax()*0.4,L("새벽 예불","Dawn service")));gr("explore","jobsext:monk:dawn",{xp:20,why:L("새벽 예불","Dawn service")});
  G.cardOpen(L("🔔 새벽 예불","🔔 Dawn service"),L("자운암, 동트기 전","Jaunam, before dawn"),`<p>${E(pk([L("범종 소리가 골짜기를 따라 내려간다. 향 냄새, 차가운 돌계단, 아직 깨지 않은 캠퍼스의 불빛.","The temple bell rolls down the valley. Incense, cold stone steps, and the lights of a campus not yet awake."),
    L("어둠 속에서 목탁 소리가 일정하게 이어진다. 숨이 그 박자에 맞춰 느려진다.","The wooden moktak keeps a steady beat in the dark. Your breathing slows to match it."),
    L("새벽 공기가 맑다. 산 아래 기숙사 창문에 불이 하나둘 켜진다.","The dawn air is clear. Below, dorm windows light up one by one.")]))}</p><p class="note">${E(L("MP 회복, 새벽 예불 +1","MP restored, +1 dawn service"))}</p>`);G.act(L("합장하고 나서기","Bow and step out"),G.closeCard,true);}
function monkTea(id,label){const s=my();s.teaD=s.teaD||{};if(s.teaD[id]===day())return G.toast(L("이 쉼터에서는 오늘 이미 차를 나눴어요","You've already shared tea at this shelter today"));s.teaD[id]=day();s.tea=(s.tea||0)+1;
  G.skipMinutes(15);gr("social","jobsext:monk:tea",{xp:10,rep:1,why:L("차 공양","Tea offering")});
  G.toast(`🍵 ${label}: ${pk([L("보온병의 따뜻한 차를 나눴다. 숨을 고르던 등산객이 고개 숙여 인사한다.","You shared warm tea from your thermos. A hiker catching their breath bows."),L("종이컵을 받은 등산객이 \"덕분에 정상까지 가겠네요\"라며 웃는다.","Taking the paper cup, a hiker laughs, \"Now I can make it to the top.\""),L("차 한 잔에 말없이 같이 앉았다. 바람이 지나간다.","Over a cup of tea you sit together in silence. The wind passes.")])}`);}
function monkSweep(){const s=my();if(hasD(s,"swD"))return G.toast(L("오늘 산길 쓸기는 이미 했어요","You've already swept the trail today"));s.swD=day();s.sweep=(s.sweep||0)+200;
  G.skipMinutes(30);A.st(-5);gr("explore","jobsext:monk:sweep",{xp:15,why:L("산길 쓸기","Sweeping the trail")});G.toast(L("🧹 낙엽을 길 가장자리로 모았다. 산길 +200m","🧹 You swept the leaves to the edge of the path. +200m of trail"));}
function calmSelf(){const s=my();if(s.calmT!=null&&G.t-s.calmT<60&&G.t>=s.calmT)return G.toast(L("마음 다스리기는 게임 시간 1시간에 한 번","Calm the Mind once per game hour"));
  if(window.Vitals&&!Vitals.spendMP(15,L("마음 다스리기","Calm the Mind")))return;s.calmT=G.t;s.calm=(s.calm||0)+1;
  const c=T(()=>Grow.cond(),2);if(c<2)T(()=>Grow.setCond(c+1,L("마음을 다스렸다","You calmed your mind")));T(()=>{const o=Vitals.collect();o.caf=[];Vitals.apply(o);});T(()=>Vitals.heal(15,L("마음 다스리기","Calm the Mind")));
  gr("explore","jobsext:calm",{xp:8,why:L("마음 다스리기","Calm the Mind")});G.toast(L("📿 숨을 고르자 몸이 가벼워졌다. 피로와 카페인 떨림이 가라앉는다","📿 As you steady your breath your body lightens. Fatigue and caffeine jitters settle"));}
JOB.monk={start(){const c=jaunC();moveTo([c[0]+5,c[1]+7]);setJobQuest(L("🔔 자운암에서 새벽 예불","🔔 Dawn service at Jaunam"),c,L("자운암","Jaunam Hermitage"));},
 tip(){const h=H();if(h>=4&&h<7.5&&!hasD(my(),"dawnD"))return L("새벽이에요. 자운암 마당에서 E로 새벽 예불을 올리세요.","It's dawn. Press E in Jaunam's courtyard for the dawn service.");
   return L("산길을 걸으면 길이 쓸려요. 쉼터(약수정, 파고다쉼터, 제4야영장, 자운암 아래)에서 E로 차 공양, 가만히 서 있으면 명상으로 MP가 빨리 찹니다.","Walking the trail sweeps it. Press E at shelters (Yaksujeong, Pagoda Shelter, Campsite 4, below Jaunam) to share tea, and stand still to meditate for faster MP.");},
 rows(){const s=my();return [[L("새벽 예불","Dawn service"),(s.dawn||0)],[L("산길 쓸기","Trail swept"),Math.floor(s.sweep||0)+"m"],[L("차 공양","Tea shared"),(s.tea||0)],[L("마음 다스리기","Calm the Mind"),(s.calm||0)]];},
 goal(k){const s=my();return {dawn:s.dawn||0,sweep:Math.floor(s.sweep||0),tea:s.tea||0,calm:s.calm||0}[k];},
 intro(){return `<p>${E(L("동트기 전 관악산. 멀리서 범종 소리가 세 번 울리고, 자운암 돌계단 위로 차가운 공기가 내려앉는다. 산 아래 캠퍼스는 아직 잠들어 있다. 빗자루를 들고 산길로 나선다.","Gwanaksan before dawn. The temple bell sounds three times in the distance, and cold air settles over Jaunam's stone steps. The campus below is still asleep. You take up a broom and step onto the trail."))}</p><p class="note">${E(L("자운암은 지금도 기도하러 오는 실제 암자입니다. 이 게임의 스님은 그 길을 오가는 가상의 수행자예요.","Jaunam is a real hermitage where people still come to pray. The monk in this game is a fictional practitioner who walks that path."))}</p>`;},
 tick(){const P=G.P,s=my();const d=Math.hypot(P.x-(s._px??P.x),P.z-(s._pz??P.z));s._px=P.x;s._pz=P.z;if(onMountain()&&d>0.2&&d<20)s.sweep=(s.sweep||0)+d*0.5;},
 act(){const h=H();if(near(jaunC(),30)&&h>=4&&h<7.5&&!hasD(my(),"dawnD"))return [L("🔔 새벽 예불","🔔 Dawn service"),monkDawn];
   for(const [id,lb,f] of SHELTERS){if(near(f(),26)&&(my().teaD||{})[id]!==day())return [`🍵 ${lb}: ${L("차 공양","Share tea")}`,()=>monkTea(id,lb)];}
   if(onMountain()&&!hasD(my(),"swD"))return [L("🧹 산길 쓸기 (30분)","🧹 Sweep the trail (30 min)"),monkSweep];return null;},
 day(){const s=my();return [[L("🔔 새벽 예불 (4시에서 7시 반, 자운암)","🔔 Dawn service (4 to 7:30 AM, Jaunam)"),hasD(s,"dawnD")],[L("🧹 산길 쓸기 (산길을 걸으면 저절로, 하루 한 번 30분 집중)","🧹 Sweep the trail (automatic as you walk, plus one focused 30 min a day)"),hasD(s,"swD")],
   [L("🍵 쉼터 차 공양 (쉼터 네 곳, 하루 한 번씩)","🍵 Tea at shelters (four shelters, once each a day)"),Object.values(s.teaD||{}).filter(v=>v===day()).length>=4],[L("🧘 명상 (가만히 서 있으면 MP가 빨리 참)","🧘 Meditation (stand still for faster MP)"),null]];},
 abil:[L("📿 마음 다스리기 (MP 15)","📿 Calm the Mind (MP 15)"),calmSelf]};
/* ── 목사 ── */
const WORRY=[[L("\"전과를 할까 말까 석 달째 고민이에요.\"","\"I've been going back and forth about switching majors for three months.\""),L("시간표 두 장을 나란히 놓고 한참 이야기했다. 결정은 본인이 했다.","You talked a long time with two timetables side by side. The decision was theirs.")],
 [L("\"룸메이트랑 말을 안 한 지 일주일 됐어요.\"","\"My roommate and I haven't talked in a week.\""),L("먼저 건넬 첫마디를 같이 골랐다. 귤 하나를 들고 가기로 했다.","Together you picked the first words to say. They decided to bring a tangerine.")],
 [L("\"시험만 보면 머리가 하얘져요.\"","\"My mind goes blank in every exam.\""),L("숨 고르는 법을 같이 해 봤다. 손이 조금 덜 떨린다.","You practiced steadying breaths together. Their hands shake a little less.")],
 [L("\"집이 멀어서 주말마다 혼자예요.\"","\"Home is far, so I'm alone every weekend.\""),L("다음 주말 버들골 산책에 같이 가기로 했다.","They agreed to come on next weekend's walk at Beodeulgol.")]];
const KIND=[L("학생회관 앞에서 누가 떨어뜨린 학생증을 찾아 주는 사람을 봤다","Saw someone return a dropped student ID outside the Student Center"),L("비 오는 날 우산을 같이 쓰자고 한 선배 미담","A senior offered to share an umbrella in the rain"),L("시험 기간 열람실에 누가 귤을 한 알씩 놓고 갔다","During exams someone left a tangerine at every reading room seat"),L("기숙사 엘리베이터에 '힘내요' 쪽지가 붙었다","A 'You've got this' note appeared in the dorm elevator")];
function smallKind(){const p=0.25+T(()=>Peak.bon("luck"),0);if(rr()<p){const s=my();s.kind=(s.kind||0)+1;T(()=>G.post(L("익명","Anonymous"),pk(KIND)));G.toast(L("🌱 작은 미담이 생겼다","🌱 A small kindness happened"));}}
function counsel(b){const s=my();if((s.csD||0)===day()&&(s.csN||0)>=2)return G.toast(L("오늘 상담 창구는 두 번까지","The counseling desk opens twice a day"));if(s.csD!==day()){s.csD=day();s.csN=0;}s.csN++;
  const w=pk(WORRY);G.cardOpen(L("☕ 고민 상담 창구","☕ Counseling desk"),L("학생회관","Student Center"),`<p>${E(w[0])}</p>`);
  G.act(L("끝까지 들어 준다 (40분)","Listen to the end (40 min)"),()=>{G.skipMinutes(40);s.counsel=(s.counsel||0)+1;gr("social","jobsext:pastor:counsel",{xp:20,rep:2,why:L("상담","Counseling")});smallKind();$("cbody").innerHTML=`<p>${E(w[1])}</p>`;$("cacts").innerHTML="";G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);},true);
  G.act(L("바로 해결책부터 말해 준다","Jump straight to solutions"),()=>{G.skipMinutes(10);xp(6);$("cbody").innerHTML=`<p>${E(L("고개를 끄덕였지만 표정은 그대로다. 다음엔 먼저 들어 보자.","They nodded, but their face didn't change. Next time, listen first."))}</p>`;$("cacts").innerHTML="";G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);});}
function cheer(){const s=my();if(s.chT!=null&&G.t-s.chT<60&&G.t>=s.chT)return G.toast(L("격려는 게임 시간 1시간에 한 번","Encouragement once per game hour"));if(window.Vitals&&!Vitals.spendMP(10,L("격려","Encouragement")))return;s.chT=G.t;
  A.st(15);T(()=>Vitals.heal(10,L("격려","Encouragement")));xp(6);G.toast(pk([L("🌱 \"잘하고 있어요.\" 소리 내어 말하니 나도 힘이 난다. 체력 +15","🌱 \"You're doing well.\" Saying it aloud lifts you too. +15 stamina"),L("🌱 오늘 만난 사람들의 얼굴을 떠올렸다. 체력 +15","🌱 You recall the faces you met today. +15 stamina")]));}
JOB.pastor={start(){const c=door(G.SU)||G.GATE;moveTo([c[0]+4,c[1]+4]);setJobQuest(L("🤝 학생회관에서 고민 상담","🤝 Counseling at the Student Center"),c,L("학생회관","Student Center"));},
 tip(){return L("사람에게 말을 걸면 '이야기 들어 주기'(인연이 빨리 깊어짐). 학생회관에서 고민 상담 창구와 동아리 모임 돕기, 아침엔 식당 나눔.","Talk to people to 'listen to their story' (bonds deepen faster). At the Student Center: counseling desk and club meetings. Mornings: help with cafeteria sharing.");},
 rows(){const s=my();return [[L("이야기 들어 주기","Stories listened to"),s.listen||0],[L("고민 상담","Counseling"),s.counsel||0],[L("동아리 모임","Club meetings"),s.club||0],[L("작은 미담","Small kindnesses"),s.kind||0]];},
 goal(k){const s=my();return {listen:s.listen||0,counsel:s.counsel||0,club:s.club||0,kind:s.kind||0}[k];},
 intro(){return `<p>${E(L("학생회관 계단에 앉으니 동아리방 쪽에서 기타 소리가 들린다. 오늘도 누군가는 털어놓을 이야기를 들고 올 것이다. 해 줄 말보다 들어 줄 시간을 먼저 챙긴다.","Sitting on the Student Center steps, you hear a guitar from the club rooms. Today, too, someone will come with something to share. You make time to listen before thinking of what to say."))}</p><p class="note">${E(L("이 게임의 목사는 특정 교회와 관계없는 가상의 인물입니다.","The pastor in this game is a fictional character not tied to any real church."))}</p>`;},
 talk(t){const s=my();if(t._pl===day())return;G.act(L("👂 이야기 들어 주기 (20분)","👂 Listen to their story (20 min)"),()=>{t._pl=day();G.skipMinutes(20);s.listen=(s.listen||0)+1;T(()=>RPGLife.addFr(t,40));t.rel=(t.rel||0)+1;gr("talk","jobsext:pastor:listen",{xp:12,why:L("경청","Listening")});smallKind();
   $("cbody").insertAdjacentHTML("beforeend",`<p class="note">${E(pk([L("말이 끝날 때까지 기다렸다. 상대의 어깨가 조금 내려갔다.","You waited until they finished. Their shoulders dropped a little."),L("\"들어 줘서 고마워요.\" 그 말이면 충분했다.","\"Thanks for listening.\" That was enough."),L("해결책은 없었지만 둘 다 조금 웃었다.","No solutions, but you both smiled a little.")]))}</p>`);});},
 bcard(b){const s=my();if(b===G.SU){if(!hasD(s,"clubD"))G.act(L("📖 학내 종교 동아리 모임 돕기 (1시간)","📖 Help the campus faith club meet (1 hr)"),()=>{s.clubD=day();s.club=(s.club||0)+1;G.skipMinutes(60);gr("social","jobsext:pastor:club",{xp:18,rep:2,why:L("동아리","Club")});
     G.toast(L("동아리방에 여덟 명이 모였다. 기말 걱정을 나누고 서로의 이름을 외웠다. 인맥 +2","Eight gathered in the club room, shared finals worries, and learned each other's names. +2 connections"));G.renderBuildingCard(b);});
   G.act(L("☕ 고민 상담 창구 열기","☕ Open the counseling desk"),()=>counsel(b));}
  if(isFood(b)&&H()>=7&&H()<9.5&&!hasD(s,"brkD"))G.act(L("🍞 아침 나눔 돕기 (30분)","🍞 Help with breakfast sharing (30 min)"),()=>{s.brkD=day();G.skipMinutes(30);gr("social","jobsext:pastor:brk",{xp:12,rep:1,why:L("나눔","Sharing")});smallKind();G.renderBuildingCard(b);});},
 day(){const s=my();return [[L("👂 이야기 들어 주기 (사람마다 하루 한 번)","👂 Listen to stories (once per person a day)"),null],[L("📖 동아리 모임 돕기 (학생회관)","📖 Help a club meeting (Student Center)"),hasD(s,"clubD")],[L("☕ 고민 상담 창구 (학생회관, 하루 두 번)","☕ Counseling desk (Student Center, twice a day)"),(s.csD===day()&&(s.csN||0)>=2)],[L("🍞 아침 나눔 돕기 (식당, 7시에서 9시 반)","🍞 Breakfast sharing (cafeteria, 7 to 9:30 AM)"),hasD(s,"brkD")]];},
 abil:[L("🌱 격려 한마디 (MP 10)","🌱 A word of encouragement (MP 10)"),cheer]};
/* ── 고양이 집사 ── */
const STATIONS=[["jaha",L("자하연 급식소","Jahayeon feeding station"),()=>jahaC()],["su",L("학생회관 뒤 급식소","Feeding station behind the Student Center"),()=>door(G.SU)],["budle",L("버들골 급식소","Beodeulgol feeding station"),()=>budleC()],["eng",L("공대 언덕 급식소","Engineering hill feeding station"),()=>door(engB())]];
function feed(id,lb){const s=my();s.fd=s.fd||{};if(s.fd[id]===day())return G.toast(L("이 급식소는 오늘 이미 채웠어요","This station is already filled today"));s.fd[id]=day();s.feed=(s.feed||0)+1;G.skipMinutes(10);gr("work","jobsext:butler:feed",{xp:10,why:L("급식소","Feeding station")});
  G.toast(`🥫 ${lb}: ${pk([L("사료를 채우고 물그릇을 갈았다. 덤불 속에서 눈 두 개가 반짝인다.","Food filled, water changed. Two eyes glint from the bushes."),L("그릇을 씻어 말리고 새 사료를 부었다. 아무도 안 보지만 다들 보고 있다.","Washed, dried, refilled. Nobody's watching, but everyone is."),L("치즈색 고양이가 멀찍이 앉아 기다린다. 다 놓고 물러서자 그제야 다가온다.","A ginger cat waits at a distance. Only when you step back does it come closer.")])}`);}
function check(){const s=my();if(hasD(s,"ckD"))return G.toast(L("건강 살피기는 하루 한 번","Health checks once a day"));s.ckD=day();s.check=(s.check||0)+1;G.skipMinutes(15);gr("work","jobsext:butler:check",{xp:12,why:L("건강 살피기","Health check")});
  G.toast(pk([L("🩺 멀리서 걸음걸이와 눈곱을 살폈다. 다들 건강하다. 수첩에 적어 두었다.","🩺 From a distance you checked gaits and eyes. All healthy. Noted in your book."),L("🩺 한 녀석이 다리를 살짝 전다. 돌봄 동아리 단톡방에 사진과 위치를 남겼다.","🩺 One is limping slightly. You posted a photo and location to the care group chat.")]));}
JOB.butler={start(){const c=jahaC();moveTo([c[0]+8,c[1]+6]);setJobQuest(L("🥫 급식소 순회","🥫 Feeding station rounds"),c,L("자하연","Jahayeon Pond"));},
 tip(){return L("급식소 네 곳(자하연, 학생회관 뒤, 버들골, 공대 언덕)에서 E로 채우기. 채운 뒤에는 건강 살피기. 사람 음식은 주지 않아요.","Press E at the four stations (Jahayeon, behind the Student Center, Beodeulgol, Engineering hill) to fill them, then do a health check. No human food.");},
 rows(){const s=my();return [[L("급식소 채우기","Stations filled"),s.feed||0],[L("건강 살피기","Health checks"),s.check||0],[L("만난 고양이","Cats met"),T(()=>G.P.dexC.size,0)],[L("사람 음식 말리기","Human food stopped"),s.polite||0]];},
 goal(k){const s=my();return {feed:s.feed||0,check:s.check||0,cats:T(()=>G.P.dexC.size,0),polite:s.polite||0}[k];},
 intro(){return `<p>${E(L("사료 봉투를 어깨에 메고 자하연으로 간다. 고양이들은 집사를 고르지 않는다. 그래도 매일 같은 시간에 오는 사람은 기억한다.","With the bag of food on your shoulder you head to Jahayeon. Cats don't choose their carers. But they remember who comes at the same time every day."))}</p>`;},
 act(){for(const [id,lb,f] of STATIONS){const c=T(f,null);if(near(c,20)){if((my().fd||{})[id]!==day())return [`🥫 ${lb}`,()=>feed(id,lb)];if(!hasD(my(),"ckD"))return [L("🩺 건강 살피기 (15분)","🩺 Health check (15 min)"),check];}}return null;},
 day(){const s=my();return [[L("🥫 급식소 채우기 (네 곳, 하루 한 번씩)","🥫 Fill stations (four, once each a day)"),Object.values(s.fd||{}).filter(v=>v===day()).length>=4],[L("🩺 건강 살피기 (급식소에서, 하루 한 번)","🩺 Health check (at a station, once a day)"),hasD(s,"ckD")]];}};
/* ── 도서관 사서 ── */
JOB.librarian={start(){const c=door(G.LIB)||G.GATE;moveTo([c[0]+4,c[1]+4]);setJobQuest(L("🔖 중앙도서관 반납 책 꽂기","🔖 Reshelve returns at the Central Library"),c,L("중앙도서관","Central Library"));},
 tip(){return L("중앙도서관 건물 카드에서 반납 책 꽂기(하루 네 번), 열람실 자리 정리. 학생에게 말을 걸면 자료 찾기 상담, 규장각에서 고문헌 손질.","From the Central Library card: reshelve returns (four times a day) and clear reading room seats. Talk to students for reference help. Care for rare books at Kyujanggak.");},
 rows(){const s=my();return [[L("책 꽂기","Reshelved"),(s.shelve||0)+L("권","")],[L("자리 정리","Seats cleared"),s.seat||0],[L("자료 찾기 상담","Reference help"),s.help||0],[L("고문헌 손질","Rare books"),s.arch||0]];},
 goal(k){const s=my();return {shelve:s.shelve||0,seat:s.seat||0,help:s.help||0,arch:s.arch||0}[k];},
 intro(){return `<p>${E(L("아침 아홉 시, 반납함이 넘친다. 카트를 밀고 서가 사이로 들어간다. 오늘도 누군가는 '이 책 어디 있어요?'라고 물을 것이다.","9 AM, and the return bin is overflowing. You push the cart into the stacks. Today, too, someone will ask, 'Where is this book?'"))}</p>`;},
 talk(t){const s=my();if(!/fresh|senior|grad|club/.test(t.arch||"")||t._lb===day())return;G.act(L("🔎 자료 찾기 도와주기 (15분)","🔎 Help find materials (15 min)"),()=>{t._lb=day();G.skipMinutes(15);s.help=(s.help||0)+1;T(()=>RPGLife.addFr(t,20));gr("talk","jobsext:lib:help",{xp:10,why:L("자료 찾기","Reference help")});
   $("cbody").insertAdjacentHTML("beforeend",`<p class="note">${E(pk([L("청구기호를 적어 주고 서가까지 같이 걸었다. \"아, 여기 있었구나!\"","You wrote the call number and walked them to the shelf. \"Oh, there it is!\""),L("검색어 두 개를 바꾸자 논문 열두 편이 나왔다.","Changing two search terms turned up twelve papers.")]))}</p>`);});},
 bcard(b){const s=my();
  if(inLib(b)){if(s.shD!==day()){s.shD=day();s.shN=0;}if((s.shN||0)<4)G.act(L("📚 반납 책 꽂기 (30분)","📚 Reshelve returns (30 min)"),()=>{s.shN++;const n=10+Math.floor(rr()*7);s.shelve=(s.shelve||0)+n;G.skipMinutes(30);A.st(-4);gr("work","jobsext:lib:shelve",{xp:12,why:L("책 꽂기","Reshelving")});G.toast(`📚 +${n}`);G.renderBuildingCard(b);},true);
   if(!hasD(s,"seatD"))G.act(L("🪑 열람실 자리 정리 (20분)","🪑 Clear reading room seats (20 min)"),()=>{s.seatD=day();s.seat=(s.seat||0)+1;G.skipMinutes(20);gr("work","jobsext:lib:seat",{xp:10,rep:1,why:L("자리 정리","Clearing seats")});
     G.toast(L("주인 없는 가방 일곱 개에 '30분 뒤 정리합니다' 쪽지를 붙였다. 빈자리를 찾던 학생이 고개를 숙인다.","You tagged seven ownerless bags with 'Clearing in 30 minutes.' A student looking for a seat bows in thanks."));G.renderBuildingCard(b);});}
  const kyu=T(()=>G.BYDONG.get("103")||G.BYDONG.get(103),null);
  if(kyu&&b===kyu&&!hasD(s,"arD"))G.act(L("📜 고문헌 손질 (1시간)","📜 Rare book care (1 hr)"),()=>{s.arD=day();s.arch=(s.arch||0)+1;G.skipMinutes(60);gr("work","jobsext:lib:arch",{xp:25,why:L("고문헌","Rare books")});G.toast(L("면장갑을 끼고 낡은 책등을 한 장씩 펴서 말렸다. 종이 냄새가 오래됐다.","Wearing cotton gloves, you eased open an old spine page by page to dry. The paper smells of centuries."));G.renderBuildingCard(b);});},
 day(){const s=my();return [[L("📚 반납 책 꽂기 (중앙도서관, 하루 네 번)","📚 Reshelve returns (Central Library, four times a day)"),s.shD===day()&&(s.shN||0)>=4],[L("🪑 열람실 자리 정리 (하루 한 번)","🪑 Clear seats (once a day)"),hasD(s,"seatD")],[L("🔎 자료 찾기 상담 (학생에게 말 걸기)","🔎 Reference help (talk to students)"),null],[L("📜 고문헌 손질 (규장각, 하루 한 번)","📜 Rare book care (Kyujanggak, once a day)"),hasD(s,"arD")]];}};
/* ── 관악산 다람쥐 ── */
const STASH=[["jaun",L("자운암 아래 저장 굴","Cache below Jaunam"),()=>jaunC()],["yaksu",L("약수정 바위틈 저장 굴","Cache in the rocks at Yaksujeong"),()=>poiC(/^약수정$/,[-342,1446])],["ridge",L("능선길 들머리 저장 굴","Cache at the ridge trailhead"),()=>[414,972]]];
function acorn(){const s=my();if(s.acT!=null&&G.t-s.acT<20&&G.t>=s.acT)return G.toast(L("이 근처 도토리는 방금 주웠어요. 조금 뒤에","You just gathered acorns here. Try again soon"));const room=20-(s.carry||0);if(room<=0)return G.toast(L("볼 주머니가 가득 찼다. 저장 굴에 묻어 두자","Your cheek pouch is full. Bury them in a cache"));
  s.acT=G.t;const n=Math.min(room,3+Math.floor(rr()*4));s.carry=(s.carry||0)+n;G.skipMinutes(10);xp(5);G.toast(`🌰 +${n} (${s.carry}/20)`);}
function bury(id,lb){const s=my();if(!(s.carry>0))return G.toast(L("볼 주머니가 비었다","Your cheek pouch is empty"));const n=s.carry;s.carry=0;s.stash=(s.stash||0)+n;s.spots=s.spots||[];if(!s.spots.includes(id))s.spots.push(id);G.skipMinutes(10);gr("explore","jobsext:sq:stash",{xp:6+n,why:L("도토리","Acorns")});
  G.toast(`🕳️ ${lb}: +${n}`);}
JOB.squirrel={start(){moveTo([414,972]);G.P.slopeMul=0.4;setJobQuest(L("🌰 자운암 쪽 숲에서 도토리 줍기","🌰 Gather acorns in the woods toward Jaunam"),jaunC(),L("자운암","Jaunam Hermitage"));},
 tip(){const s=my();return (s.carry||0)>=20?L("볼 주머니가 가득! 저장 굴(자운암 아래, 약수정 바위틈, 능선길 들머리)에서 E로 묻어 두세요.","Cheek pouch full! Press E at a cache (below Jaunam, Yaksujeong rocks, ridge trailhead) to bury them."):L("산 숲(해발 110m 위)에서 E로 도토리 줍기. 건물에는 들어갈 수 없고, 사람 음식은 받지 않아요.","Press E in the mountain woods (above 110m) to gather acorns. You can't enter buildings or accept human food.");},
 rows(){const s=my();return [[L("볼 주머니","Cheek pouch"),(s.carry||0)+"/20"],[L("묻어 둔 도토리","Cached"),s.stash||0],[L("저장 굴","Caches"),(s.spots||[]).length+"/3"],[L("사람 음식 거절","Refused"),s.refuse||0]];},
 goal(k){const s=my();return {stash:s.stash||0,spots:(s.spots||[]).length,refuse:s.refuse||0,climb:Math.floor(+R.climb||0)}[k];},
 intro(){return `<p>${E(L("참나무 가지 끝에서 눈을 뜬다. 바람에 도토리가 툭 떨어진다. 겨울은 아직 멀지만 다람쥐는 언제나 바쁘다.","You wake at the tip of an oak branch. An acorn drops in the breeze. Winter is still far off, but a squirrel is always busy."))}</p>`;},
 tick(){if(G.P.slopeMul!==0.4&&!G.P.riding)G.P.slopeMul=0.4;const P=G.P,s=my();const e=elev();const d=Math.hypot(P.x-(s._px??P.x),P.z-(s._pz??P.z));const de=e-(s._pe??e);s._px=P.x;s._pz=P.z;s._pe=e;if(!P.inside&&d>0.1&&d<20&&de>0&&de<5)R.climb=(+R.climb||0)+de;},
 bcard(){G.closeCard();if(G.P.inside&&G.exitBuilding)G.exitBuilding();G.toast(L("다람쥐는 건물에 못 들어가요. 문 앞 화단만 살짝 파 보고 돌아섰다","Squirrels can't go inside. You dug a little in the flowerbed by the door and turned back"));},
 act(){for(const [id,lb,f] of STASH)if(near(T(f,null),24)&&(my().carry||0)>0)return [`🕳️ ${lb}`,()=>bury(id,lb)];if(!G.P.inside&&elev()>110)return [L("🌰 도토리 줍기 (10분)","🌰 Gather acorns (10 min)"),acorn];return null;},
 day(){const s=my();return [[L("🌰 도토리 줍기 (산 숲, 볼 주머니 20개)","🌰 Gather acorns (mountain woods, pouch holds 20)"),(s.carry||0)>=20],[L("🕳️ 저장 굴에 묻기 (세 곳)","🕳️ Bury in caches (three spots)"),null]];}};
/* ── 캠퍼스 크리에이터 ── */
const SHOTS=[["gate",L("정문","Main Gate"),()=>[G.GATE[0],G.GATE[1]]],["jaha",L("자하연","Jahayeon Pond"),()=>jahaC()],["lib",L("중앙도서관 앞","Outside the Central Library"),()=>door(G.LIB)],["budle",L("버들골","Beodeulgol"),()=>budleC()],["jaun",L("자운암 가는 길","The way to Jaunam"),()=>jaunC()],["eng",L("공대 언덕","Engineering hill"),()=>door(engB())]];
function shoot(id,lb){const s=my();s.sd=s.sd||{};if(s.sd[id]===day())return G.toast(L("여기서는 오늘 이미 찍었어요","You've already filmed here today"));s.sd[id]=day();s.foot=(s.foot||0)+1;s.spots=s.spots||[];if(!s.spots.includes(id))s.spots.push(id);G.skipMinutes(20);xp(8);
  if(rr()<0.35&&!QUIET){G.cardOpen(L("🎬 촬영 중","🎬 Filming"),lb,`<p>${E(L("화면 가장자리에 지나가던 학생 얼굴이 또렷하게 잡혔다.","A passing student's face came out clearly at the edge of the frame."))}</p>`);
    G.act(L("다가가 허락을 구한다 (안 되면 지운다)","Ask for permission (delete if not)"),()=>{s.consent=(s.consent||0)+1;G.P.rep+=1;xp(8);$("cbody").innerHTML=`<p>${E(L("\"아, 저 나와도 돼요! 채널 이름이 뭐예요?\" 구독자가 한 명 늘었다. 인맥 +1","\"Oh, it's fine if I'm in it! What's your channel?\" One more subscriber. +1 connection"))}</p>`;s.subs=(s.subs||0)+1;$("cacts").innerHTML="";G.act(L("확인","OK"),G.closeCard,true);},true);
    G.act(L("얼굴을 흐리게 처리한다","Blur the face"),()=>{s.consent=(s.consent||0)+1;xp(5);$("cbody").innerHTML=`<p>${E(L("편집 때 흐림 처리하기로 표시해 두었다.","You marked it to be blurred during editing."))}</p>`;$("cacts").innerHTML="";G.act(L("확인","OK"),G.closeCard,true);});
    G.act(L("그냥 올린다","Just post it"),()=>{s.subs=Math.max(0,(s.subs||0)-20);$("cbody").innerHTML=`<p>${E(L("댓글에 '허락은 받으셨어요?'가 달렸다. 그 장면을 잘라 다시 올렸다. 구독자 −20","A comment asks, 'Did you get permission?' You cut the scene and reposted. −20 subscribers"))}</p>`;$("cacts").innerHTML="";G.act(L("확인","OK"),G.closeCard,true);});}
  else G.toast(`🎬 ${lb}: ${L("좋은 장면을 건졌다","Got a good shot")} (${s.foot})`);}
function upload(b){const s=my();if((s.foot||0)<2)return G.toast(L("장면이 두 개는 있어야 영상이 돼요","You need at least two shots to make a video"));G.skipMinutes(60);A.st(-6);
  const add=Math.round(s.foot*(30+stat("CHA")*8)*(1+0.1*Math.min(20,s.videos||0))*(0.7+rr()*0.6));s.videos=(s.videos||0)+1;s.subs=(s.subs||0)+add;s.foot=0;gr("work","jobsext:cr:upload",{xp:25,why:L("영상","Video")});
  G.cardOpen(L("💻 영상 올리기","💻 Upload"),L("편집 끝","Editing done"),`<p>${E(pk([L("썸네일을 세 번 바꿨다. 결국 첫 번째로 돌아갔다.","You changed the thumbnail three times and went back to the first."),L("배경 음악 저작권을 두 번 확인했다.","You double-checked the music license."),L("자막 오타를 올리고 나서 발견했다. 고정 댓글로 사과했다.","You found a subtitle typo after posting and apologized in a pinned comment.")]))}</p><p class="note">${E(L("구독자","Subscribers"))} +${add.toLocaleString()}, ${E(L("영상","Videos"))} ${s.videos}</p>`);
  G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);}
JOB.creator={start(){moveTo([G.GATE[0]+8,G.GATE[1]+8]);setJobQuest(L("🎬 정문에서 첫 장면 찍기","🎬 Film your first shot at the Main Gate"),[G.GATE[0],G.GATE[1]],L("정문","Main Gate"));},
 tip(){return L("명소 여섯 곳(정문, 자하연, 중앙도서관 앞, 버들골, 자운암 가는 길, 공대 언덕)에서 E로 촬영, 장면이 둘 넘으면 중앙도서관이나 학생회관에서 편집하고 올리기. 사람이 찍히면 먼저 허락을.","Press E at six landmarks (Main Gate, Jahayeon, outside the Central Library, Beodeulgol, the way to Jaunam, Engineering hill) to film. With two or more shots, edit and upload at the Central Library or Student Center. Ask before filming people.");},
 rows(){const s=my();return [[L("구독자","Subscribers"),(s.subs||0).toLocaleString()],[L("올린 영상","Videos"),s.videos||0],[L("모은 장면","Shots"),s.foot||0],[L("허락 받고 찍기","With consent"),s.consent||0]];},
 goal(k){const s=my();return {videos:s.videos||0,subs:s.subs||0,spots:(s.spots||[]).length,consent:s.consent||0}[k];},
 intro(){return `<p>${E(L("짐벌을 펴고 정문 '샤' 아래에서 녹화 버튼을 누른다. \"안녕하세요, 오늘은 관악의 하루를 보여 드릴게요.\" 첫 문장은 늘 어색하다.","You unfold the gimbal and hit record under the Main Gate. \"Hi everyone, today I'll show you a day at Gwanak.\" The first line is always awkward."))}</p>`;},
 act(){for(const [id,lb,f] of SHOTS){const c=T(f,null);if(near(c,26)&&(my().sd||{})[id]!==day())return [`🎬 ${lb} ${L("촬영 (20분)","(film, 20 min)")}`,()=>shoot(id,lb)];}return null;},
 bcard(b){if(inLib(b)||b===G.SU)G.act(L("💻 영상 편집하고 올리기 (1시간)","💻 Edit and upload a video (1 hr)"),()=>upload(b),(my().foot||0)>=2);},
 day(){const s=my();return [[L("🎬 명소 촬영 (여섯 곳, 하루 한 번씩)","🎬 Film landmarks (six, once each a day)"),Object.values(s.sd||{}).filter(v=>v===day()).length>=6],[L("💻 편집하고 올리기 (장면 2개 이상)","💻 Edit and upload (2+ shots)"),null]];}};

/* ── 학군 사관후보생 ── */
const rotcB=()=>T(()=>G.BYDONG.get("66")||G.BYDONG.get(66),null);
function rotcLead(){const s=my();if(hasD(s,"ldD"))return G.toast(L("리더십 훈련은 하루 한 번","Leadership training once a day"));s.ldD=day();s.lead=(s.lead||0)+1;G.skipMinutes(40);A.st(-8);gr("social","jobsext:rotc:lead",{xp:18,rep:2,why:L("리더십 훈련","Leadership training")});
  G.toast(pk([L("🧭 조를 나눠 지도 읽기 훈련을 했다. 길을 잃은 조를 먼저 찾아 데려왔다. 인맥 +2","🧭 Map-reading drill in teams. You found the lost team first and brought them back. +2 connections"),L("🧭 후배 후보생에게 구령을 넘겨 주고 뒤에서 박자를 맞춰 줬다. 인맥 +2","🧭 You handed the cadence to a junior cadet and kept the beat from behind. +2 connections")]));}
function rotcCall(){const s=my();if(s.cdT!=null&&G.t-s.cdT<60&&G.t>=s.cdT)return G.toast(L("구령 맞추기는 게임 시간 1시간에 한 번","Call cadence once per game hour"));if(window.Vitals&&!Vitals.spendMP(10,L("구령","Cadence")))return;s.cdT=G.t;A.st(20);xp(6);G.toast(L("📣 \"하나, 둘, 셋, 넷!\" 발걸음이 가벼워졌다. 체력 +20","📣 \"One, two, three, four!\" Your steps feel lighter. +20 stamina"));}
JOB.rotc={start(){const b=rotcB();const c=door(b)||[275.9,591.1];moveTo([c[0]+4,c[1]+4]);setJobQuest(L("🎖️ 66동 학군단 아침 점호","🎖️ Morning roll call at ROTC (Bldg 66)"),c,L("학군단","ROTC"));},
 tip(){const h=H();if(h>=6&&h<8&&!hasD(my(),"ptD"))return L("아침 체력 단련 시간. 바깥을 1km 걷거나 뛰면 끝나요.","Morning PT time. Walk or run 1km outside to finish.");return L("66동 학군단 건물 카드에서 군사학 수업, 버들골이나 66동에서 리더십 훈련. 전공 공부(도서관)도 함께 챙기세요.","From the ROTC (Bldg 66) card: military science class. Leadership training at Beodeulgol or Bldg 66. Keep up your library study too.");},
 rows(){const s=my();return [[L("아침 체력 단련","Morning PT"),s.pt||0],[L("군사학 수업","Military science"),s.mil||0],[L("리더십 훈련","Leadership"),s.lead||0],[L("도서관 공부","Library study"),Math.floor(R.cnt.study||0)+L("분","min")]];},
 goal(k){const s=my();return {pt:s.pt||0,mil:s.mil||0,lead:s.lead||0,study:Math.floor(R.cnt.study||0)}[k];},
 intro(){return `<p>${E(L("새벽 여섯 시, 66동 앞 마당. 동기들이 하나둘 모여 줄을 맞춘다. 오늘도 구령으로 시작해서 전공 수업으로 이어지는 하루다.","6 AM in the yard by Bldg 66. Classmates gather and fall in line. Another day that starts with cadence and runs into your major classes."))}</p><p class="note">${E(L("학군단(ROTC)은 대학 생활과 군사 교육을 함께 하고 졸업과 함께 장교로 임관하는 과정입니다. 이 게임의 훈련 장면과 단계 이름은 가볍게 만든 가상의 표현이에요.","ROTC combines university life with military training, leading to a commission as an officer at graduation. Training scenes and stage names in this game are light, fictional depictions."))}</p>`;},
 tick(){const P=G.P,s=my(),h=H();const d=Math.hypot(P.x-(s._px??P.x),P.z-(s._pz??P.z));s._px=P.x;s._pz=P.z;
   if(h>=6&&h<8&&!P.inside&&!P.riding&&d>0.1&&d<20&&!hasD(s,"ptD")){if(s.ptDay!==day()){s.ptDay=day();s.ptM=0;}s.ptM+=d;if(s.ptM>=1000){s.ptD=day();s.pt=(s.pt||0)+1;gr("explore","jobsext:rotc:pt",{xp:15,why:L("체력 단련","PT")});G.toast(L("🏃 아침 체력 단련 끝! 땀이 식는 바람이 시원하다","🏃 Morning PT done! The breeze cools the sweat"));}}},
 act(){if(near(budleC(),70)&&!hasD(my(),"ldD"))return [L("🧭 리더십 훈련 (40분)","🧭 Leadership training (40 min)"),rotcLead];return null;},
 bcard(b){if(b!==rotcB())return;const s=my();if(!hasD(s,"milD"))G.act(L("📘 군사학 수업 (75분)","📘 Military science class (75 min)"),()=>{s.milD=day();s.mil=(s.mil||0)+1;G.skipMinutes(75);gr("study","jobsext:rotc:mil",{xp:20,why:L("군사학","Military science")});G.toast(L("지도 기호와 리더십 사례를 배웠다. 노트 두 쪽이 찼다","You learned map symbols and leadership cases. Two pages of notes"));G.renderBuildingCard(b);},true);
   if(!hasD(s,"ldD"))G.act(L("🧭 리더십 훈련 (40분)","🧭 Leadership training (40 min)"),()=>{G.closeCard();rotcLead();});},
 day(){const s=my();return [[L("🏃 아침 체력 단련 (6시에서 8시, 바깥 1km)","🏃 Morning PT (6 to 8 AM, 1km outside)"),hasD(s,"ptD")],[L("📘 군사학 수업 (66동, 하루 한 번)","📘 Military science (Bldg 66, once a day)"),hasD(s,"milD")],[L("🧭 리더십 훈련 (버들골이나 66동)","🧭 Leadership training (Beodeulgol or Bldg 66)"),hasD(s,"ldD")],[L("📚 전공 공부 (도서관)","📚 Major study (library)"),null]];},
 abil:[L("📣 구령 맞추기 (MP 10)","📣 Call cadence (MP 10)"),rotcCall]};

/* ═════════ 해금 경로: 그 신분다운 경험 하나 ═════════
   수업(실제 2026-1 강좌명): 불교, 명상 → 스님 / 기독교, 성서, 종교학, 상담 → 목사 / 군사학, 안보 → 학군단. 시간표에 있으면 출석, 없으면 그 시간 그 건물에서 청강. */
const CRS={bud:/불교|명상과 수행/,faithC:/기독교|성서|종교학의 이해|세계종교|인간과 종교|상담과 생활지도|생활지도 및 상담/,mil:/군사학|안보론/};/*i18n-skip*/
const CRSN={bud:L("스님","Monk"),faithC:L("목사","Pastor"),mil:L("학군 사관후보생","ROTC Cadet")};
function courseTick(){for(const c of (G.P.classes||[])){if(c._jx||!(c.st==="done"||c.st==="late"))continue;c._jx=1;for(const k in CRS)if(CRS[k].test(c.name||"")){Z.meta[k]=(Z.meta[k]||0)+1;}}}
function auditBtns(b){const w=T(()=>G.wday(),-1),h=H();const ad=Z.meta.ad||(Z.meta.ad={});
  for(const c of (G.COURSES||[])){let k=null;for(const kk in CRS)if(CRS[kk].test(c.name)){k=kk;break;}if(!k)continue;
    for(const x of (c.slots||[])){if(x.d!==w||x.b!==b||h<x.s/60-0.5||h>x.e/60)continue;const key=c.code+":"+day();if(ad[key])continue;
      G.act(`📖 ${c.name} ${L("청강 (75분)","(audit, 75 min)")}`,()=>{for(const q in ad)if(!q.endsWith(":"+day()))delete ad[q];ad[key]=1;Z.meta[k]=(Z.meta[k]||0)+1;G.skipMinutes(75);xp(15,L("청강","Audit"));
        G.cardOpen(L("📖 청강","📖 Auditing"),c.name,`<p>${E(L("맨 뒷자리에 앉아 끝까지 들었다. 칠판 한쪽에 적힌 낯선 낱말 몇 개를 노트에 옮겼다.","You sat in the back row and listened to the end, copying a few unfamiliar words from the board."))}</p><p class="note">${E(L("이 수업과 이어진 신분이 있어요","This class is linked to an identity"))}: ${E(CRSN[k])}</p>`);G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);});return;}}}
function yebul(){const s=Z.meta;if(s.ybD===day())return;s.ybD=day();s.yebul=(s.yebul||0)+1;G.skipMinutes(30);T(()=>Vitals.restoreMP(mpMax()*0.2,null));xp(12);
  G.cardOpen(L("🔔 새벽 예불 소리","🔔 The dawn service"),L("자운암, 동트기 전","Jaunam, before dawn"),`<p>${E(L("마당 끝에 조용히 서서 범종 소리와 목탁 소리를 들었다. 아무도 말을 걸지 않았고, 그게 좋았다. 내려가는 길이 조금 가볍다.","You stood quietly at the edge of the courtyard and listened to the bell and the moktak. No one spoke to you, and that was good. The way down feels lighter."))}</p>`);G.act(L("합장하고 내려가기","Bow and head down"),G.closeCard,true);}
function faithMeet(b){const s=Z.meta;s.fmD=day();s.faith=(s.faith||0)+1;G.skipMinutes(30);xp(10);G.P.rep+=1;
  G.cardOpen(L("🕯️ 종교 동아리 열린 모임","🕯️ Faith club open meeting"),L("학생회관 동아리방","Student Center club room"),`<p>${E(L("믿는 사람도, 아닌 사람도 둘러앉아 한 주 동안 있었던 일을 이야기했다. 아무도 무엇을 권하지 않았다. 귤 한 봉지가 돌았다.","Believers and non-believers sat in a circle and talked about their week. No one pushed anything. A bag of tangerines went around."))}</p><p class="note">${E(L("인맥 +1","+1 connection"))}</p>`);G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);}
function rotcInfo(b){Z.meta.rotcInfo=1;G.skipMinutes(40);xp(10);
  G.cardOpen(L("📋 학군단 입단 설명회","📋 ROTC info session"),L("66동 학군단","ROTC (Bldg 66)"),`<p>${E(L("선배 후보생이 화면을 넘기며 설명한다. 대학 생활과 군사 교육을 함께 하고, 방학에는 훈련을 받고, 졸업과 함께 장교로 임관하는 과정이라고. 질문 시간에 손이 여럿 올라갔다.","A senior cadet clicks through slides: university life together with military training, training during breaks, and a commission as an officer at graduation. Many hands went up at Q&A."))}</p><p class="note">${E(L("다음 단계: 체력 검정 (66동)","Next: fitness test (Bldg 66)"))}</p>`);G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);}
function rotcFit(b){const P=G.P;if(Z.meta.fitD===day())return G.toast(L("체력 검정은 하루 한 번. 내일 다시","One fitness test a day. Try again tomorrow"));if(P.st<40)return G.toast(L("체력이 40은 있어야 해요. 쉬고 오세요","You need at least 40 stamina. Rest first"));Z.meta.fitD=day();
  A.st(-25);G.skipMinutes(30);const sc=stat("STA")*7+P.st*0.4+rr()*35;const ok=sc>=55;if(ok)Z.meta.rotcFit=1;xp(ok?20:8);
  G.cardOpen(L("🏃 체력 검정","🏃 Fitness test"),ok?L("합격","Passed"):L("아쉽게 불합격","Just missed"),`<p>${E(ok?L("마지막 바퀴에서 숨이 턱까지 찼지만 기록 안에 들어왔다. 선배가 엄지를 들어 줬다.","Breath ragged on the last lap, but you made the time. A senior gave you a thumbs-up."):L("팔굽혀펴기 마지막 몇 개가 모자랐다. \"내일 다시 와요. 다들 그렇게 해요.\"","A few push-ups short at the end. \"Come back tomorrow. Everyone does."))}</p>`);G.act(L("확인","OK"),()=>G.renderBuildingCard(b),true);}
function pathBcard(b){if(!R.started)return;auditBtns(b);const h=H();
  if(b===G.SU&&R.role!=="pastor"&&Z.meta.fmD!==day()&&((h>=12&&h<14)||(h>=18&&h<21)))G.act(L("🕯️ 종교 동아리 열린 모임 들르기 (30분)","🕯️ Drop by the faith club's open meeting (30 min)"),()=>faithMeet(b));
  if(b===rotcB()&&R.role!=="rotc"){if(!Z.meta.rotcInfo)G.act(L("📋 학군단 입단 설명회 듣기 (40분)","📋 Attend the ROTC info session (40 min)"),()=>rotcInfo(b));else if(!Z.meta.rotcFit)G.act(L("🏃 체력 검정 도전 (30분)","🏃 Take the fitness test (30 min)"),()=>rotcFit(b));}}
const yebulAct=()=>{if(R.role==="monk"||G.P.inside)return null;const h=H();if(near(jaunC(),35)&&h>=4&&h<7.5&&Z.meta.ybD!==day())return [L("🔔 새벽 예불 소리 함께 듣기 (30분)","🔔 Join the dawn service quietly (30 min)"),yebul];return null;};
/* 옛 신분의 해금 조건도 쉽게(경험 하나): rpg-ids CAT 항목을 고쳐 쓴다 */
function relax(){const C0=T(()=>X._ids.CAT,null);if(!C0)return;const J=X._ids.J,M=()=>window.__rpgm||{};const metN=()=>G.npcs.reduce((a,n)=>a+(n.met?1:0),0);
  const hike=()=>R.role==="hiker"?R.stamps.size:((J.wallet.hiker||{}).stamps||[]).length;
  const RL={driver:[L("셔틀 2번 타기","Ride the shuttle twice"),()=>J.meta.rides>=2,()=>`${Math.min(2,J.meta.rides)}/2`],
   cook:[L("학식 3번 먹기 (또는 천원의 아침 한 번)","Eat at the cafeteria 3 times (or one 1,000-won breakfast)"),()=>J.meta.meals>=3||(M().brk||0)>=1,()=>`${Math.min(3,J.meta.meals)}/3`],
   exchange:[L("아는 사람 6명 만들기","Get to know 6 people"),()=>metN()>=6,()=>`${Math.min(6,metN())}/6`],
   gosi:[L("도서관에서 누적 60분 공부하기","Study 60 minutes in total at the library"),()=>J.meta.study>=60,()=>`${Math.min(60,Math.floor(J.meta.study))}/60`],
   alum:[L("어느 신분으로든 Lv 3 달성하기","Reach Lv 3 with any identity"),()=>J.meta.maxLv>=3,()=>`Lv ${Math.min(3,J.meta.maxLv)}/3`],
   visitor:[L("관광객과 한 번 이야기하기","Talk with a tourist once"),()=>J.meta.tourTalk>=1,()=>`${Math.min(1,J.meta.tourTalk)}/1`],
   resident:[L("관악산 스탬프 하나 찍기(등산객) 또는 버들골 산책","Get one Gwanaksan stamp (as a hiker) or walk at Beodeulgol"),()=>hike()>=1||(Z.meta.budle||0)>=1,()=>`${Math.min(1,hike())}/1`],
   cat:[L("캠퍼스 고양이 한 마리 만나기","Meet one campus cat"),()=>G.P.dexC.size>=1,()=>`${Math.min(1,G.P.dexC.size)}/1`],
   duck:[L("자하연에 두 번 들르기","Visit Jahayeon twice"),()=>(J.meta.jaha||0)>=2,()=>`${Math.min(2,J.meta.jaha||0)}/2`],
   pungsu:[L("봉인의 고리 3개 (신분 3개를 Lv 3까지)","3 seal rings (3 identities to Lv 3)"),()=>T(()=>X._ids.ringCount(),0)>=3,()=>`${Math.min(3,T(()=>X._ids.ringCount(),0))}/3`]};
  for(const c of C0){const r=RL[c.id];if(r&&!c._jx){c._jx=1;c.lock=r[0];c.test=r[1];c.prog=r[2];}}}

/* ═════════ 전문연구요원 이야기 (대학원생) ═════════
   제도 개요(확인한 범위): 병역법에 따른 제도로, 석사 이상 학위를 받고 자연계 박사과정에 있는 사람 가운데 선발되면 의무종사기간 3년 동안 연구 분야에서 일한다.
   선발에는 영어 성적, 한국사능력검정, 석사 성적이 쓰이고, 의무종사기간 중 4주 군사교육(교육소집)을 받는다. 지방병무청 승인이 필요하다.
   출처: 아주대 대학원 전문연구요원 안내(ajou.ac.kr/gs/bachelor/rnd.do), 서울대 데이터사이언스대학원 2026 전기 편입대상자 선발 공고. 자세한 기준은 해마다 공고를 따른다.
   톤: 군 복무를 존중한다. 다른 길(현역 입대)을 낮추지 않고, 병역을 피하는 방법으로 그리지 않는다. */
const PRS={id:"prs",role:"grad",lv:3,n:L("전문연구요원의 길","The Path of a Technical Research Personnel"),steps:[
  {k:"do",at:"lab",d:L("연구실에서 지도교수님과 진로 면담","Career talk with your advisor in the lab"),m:40,txt:L("\"박사과정에 가면 전문연구요원으로 편입하는 길이 있어요. 병역법에 따른 제도라서 학교 공고에 맞춰 선발돼야 하고, 영어 성적이랑 한국사 시험, 석사 성적을 봐요. 연구로 의무를 다하는 자리니까 가볍게 생각하면 안 돼요.\"",
    "\"In the PhD program there's a path to be placed as technical research personnel. It's a system under the Military Service Act, so you have to be selected through the school's notice: English score, Korean history exam, and master's grades. It's a way of fulfilling your duty through research, so don't take it lightly.\"")},
  {k:"do",at:"admin",d:L("행정관에서 선발 공고와 서류 확인","Check the selection notice and documents at the Administration Building"),m:30,txt:L("공고문을 출력했다. 영어 성적, 한국사능력검정, 석사 성적표, 지도교수 확인서. 체크리스트에 칸이 열 개다.","You printed the notice. English score, Korean History certificate, master's transcript, advisor's confirmation. Ten boxes on the checklist.")},
  {k:"cnt",c:"study",goal:120,d:L("영어와 한국사 시험 준비 (도서관 공부 120분)","Prepare for the English and Korean history exams (120 min library study)")},
  {k:"go",at:"gate",d:L("정문에서 입대하는 연구실 동기 배웅","See off a labmate enlisting at the Main Gate"),txt:L("동기가 머리를 짧게 자르고 왔다. \"너는 연구 열심히 해. 나는 몸 건강히 다녀올게.\" 서로 다른 자리지만 둘 다 같은 의무를 하러 가는 거라고, 둘 다 알고 있다. 버스가 모퉁이를 돌 때까지 손을 흔들었다.",
    "Your labmate came with a fresh buzz cut. \"You work hard on your research. I'll come back healthy.\" Different posts, same duty, and both of you know it. You waved until the bus turned the corner.")},
  {k:"cnt",c:"paper",goal:10,d:L("연구실 생활과 복무의 균형 (논문 진척 10%)","Balancing lab life and service (paper progress 10%)")},
  {k:"do",at:"lab",d:L("연구실에서 편입 승인 소식 듣기","Hear the approval news in the lab"),m:20,txt:L("승인 통보가 왔다. 의무종사기간 3년, 그 사이 4주 군사교육도 받는다. 출퇴근 기록을 꼼꼼히 남기기로 했다. 이제 연구실이 곧 복무하는 자리다. 입대한 동기에게 먼저 소식을 전했다.",
    "The approval arrived. Three years of mandatory service, including four weeks of military training. You resolve to keep careful attendance records. The lab is now your post. You told your enlisted labmate first.")}],
  done:L("연구실 문에 이름표가 하나 더 붙었다. 칭호 「전문연구요원」. 단, 게임 속 설명은 제도 개요일 뿐, 실제 기준은 해마다 학교 공고와 병무청 안내를 따른다.","One more name tag on the lab door. Title: 'Technical Research Personnel'. The game only sketches the system; actual rules follow each year's school notice and Military Manpower Administration guidance.")};
const sz=()=>Z.st||(Z.st={});
function stStart(){const S=sz();if(S.prs||R.role!==PRS.role||R.lv<PRS.lv)return false;S.prs={i:0,base:null,done:0};stBase();note(`🎖️ ${PRS.n}`,PRS.steps[0].d,"quest");return true;}
function stCur(){const t=sz().prs;return t&&!t.done&&R.role===PRS.role?PRS.steps[t.i]:null;}
function stBase(){const t=sz().prs,s=stCur();if(t)t.base=s&&s.k==="cnt"?val(s.c):null;}
function stNext(){const t=sz().prs;t.i++;if(t.i>=PRS.steps.length){t.done=1;T(()=>PE().title(L("전문연구요원","Technical Research Personnel"),true));gr("quest","jobsext:prs",{xp:300,money:30000,why:L("이야기 완료","Story complete")});
    if(!QUIET)R.queue.push(()=>{G.cardOpen(`🎖️ ${PRS.n}`,L("이야기 완료","Story complete"),`<p>${E(PRS.done)}</p>`);G.act(L("확인","OK"),G.closeCard,true);});return;}
  stBase();note(`🎖️ ${PRS.n} ${t.i}/${PRS.steps.length}`,PRS.steps[t.i].d,"quest");}
function stTick(){if(!R.started)return;const S=sz();if(R.role===PRS.role&&R.lv>=PRS.lv&&!S.prs&&!Z.told.prs){Z.told.prs=1;note(`🎖️ ${PRS.n}`,L("직업 단계 카드에서 이야기를 시작할 수 있어요","You can start this story from the job stage card"));}
  const s=stCur();if(!s)return;const t=S.prs;
  if(s.k==="cnt"&&val(s.c)-(t.base||0)>=s.goal)stNext();
  else if(s.k==="go"&&atTg(tgOf(s))){if(s.txt&&!QUIET){G.cardOpen(`🎖️ ${PRS.n}`,s.d,`<p>${E(s.txt)}</p>`);G.act(L("확인","OK"),G.closeCard,true);}stNext();}}
function stBcard(b){const s=stCur();if(!s||s.k!=="do")return;const tg=tgOf(s);if(tg&&(tg.pred?tg.pred(b):tg===b))G.act(`🎖️ ${s.d}`,()=>{G.skipMinutes(s.m||30);G.cardOpen(`🎖️ ${PRS.n}`,s.d,`<p>${E(s.txt)}</p>`);G.act(L("확인","OK"),()=>{G.closeCard();stNext();},true);},true);}
const prsBon=k=>k==="paper"&&R&&R.started&&R.role==="grad"&&T(()=>sz().prs.done,0)?0.03:0;

/* 사건 카드 */
const EVENTS=[
 {id:"jx_monk_lost",t:L("길을 묻는 등산객","A hiker asks the way"),b:L("갈림길에서 등산객이 지도를 거꾸로 들고 서 있다. \"연주대가 이쪽 맞아요?\"","At a fork, a hiker stands holding the map upside down. \"Is Yeonjudae this way?\""),roles:["monk"],when:()=>true,
  ch:[[L("갈림길까지 같이 걸어 준다 (15분)","Walk them to the fork (15 min)"),()=>{G.skipMinutes(15);G.P.rep+=1;A.xp(12);return L("\"감사합니다, 스님.\" 등산객이 합장을 따라 했다. 인맥 +1","\"Thank you.\" The hiker copied your bow. +1 connection");}],[L("손으로 방향을 알려 준다","Point the way"),()=>{A.xp(6);return L("등산객이 고개를 숙이고 올라갔다.","The hiker bowed and headed up.");}]]},
 {id:"jx_monk_trash",t:L("쉼터의 빈 병","Empty bottles at the shelter"),b:L("쉼터 의자 밑에 빈 페트병 세 개가 굴러다닌다.","Three empty plastic bottles roll under the shelter bench."),roles:["monk"],when:()=>true,
  ch:[[L("주워서 바랑에 넣는다","Pick them up and pack them out"),()=>{A.xp(12);my("monk").sweep=(my("monk").sweep||0)+50;return L("산이 조금 가벼워졌다. 산길 +50m","The mountain got a little lighter. +50m of trail");}],[L("쉼터 안내판에 분리수거함 위치를 적어 둔다","Note the recycling bin location on the shelter sign"),()=>{A.xp(10);return L("다음 사람이 읽을 것이다.","The next person will read it.");}]]},
 {id:"jx_pastor_rain",t:L("비 오는 동아리방","Rain at the club room"),b:L("비가 쏟아지자 우산 없는 학생들이 학생회관 처마 밑에 모였다.","When the rain pours, students without umbrellas gather under the Student Center eaves."),roles:["pastor"],when:()=>true,
  ch:[[L("동아리방 문을 열고 들어오라고 한다","Open the club room and invite them in"),()=>{G.P.rep+=2;A.xp(12);return L("컵라면 냄새와 웃음소리가 찼다. 인맥 +2","The room filled with instant noodles and laughter. +2 connections");}],[L("우산을 빌려준다","Lend your umbrella"),()=>{A.xp(10);A.st(-5);return L("나는 젖었지만 기분은 맑다. 체력 −5","You got wet, but your mood is clear. −5 stamina");}]]},
 {id:"jx_butler_food",t:L("과자를 주려는 사람","Someone offering snacks"),b:L("급식소 앞에서 누가 고양이에게 과자를 주려 한다.","Someone at the feeding station is about to give a cat snacks."),roles:["butler"],when:()=>true,
  ch:[[L("사람 음식은 짜서 아프다고 정중히 말한다","Politely explain human food is too salty and makes them sick"),()=>{my("butler").polite=(my("butler").polite||0)+1;A.xp(12);return L("\"아, 몰랐어요!\" 과자는 주머니로 돌아갔다.","\"Oh, I didn't know!\" The snack went back in the pocket.");}],[L("급식소 안내문을 가리킨다","Point to the station's notice"),()=>{my("butler").polite=(my("butler").polite||0)+1;A.xp(8);return L("안내문을 읽고 고개를 끄덕였다.","They read it and nodded.");}]]},
 {id:"jx_sq_snack",t:L("등산객의 과자","A hiker's snack"),b:L("쉬던 등산객이 과자 한 조각을 내민다. 짭짤한 냄새가 난다.","A resting hiker holds out a piece of snack. It smells salty."),roles:["squirrel"],when:()=>true,
  ch:[[L("고개를 돌리고 도토리를 찾으러 간다","Turn away and go look for acorns"),()=>{my("squirrel").refuse=(my("squirrel").refuse||0)+1;A.xp(12);return L("등산객이 \"그래, 네 밥은 따로 있지\"라며 과자를 넣었다.","The hiker says, \"Right, you have your own food,\" and puts it away.");}],[L("한 입만…","Just one bite…"),()=>{A.st(-10);return L("짜고 달다. 배가 살살 아프다. 체력 −10","Salty and sweet. Your tummy aches. −10 stamina");}]]},
 {id:"jx_lib_quiet",t:L("열람실의 통화","A phone call in the reading room"),b:L("열람실 한가운데서 누가 작은 소리로 통화를 하고 있다. 주변이 힐끗거린다.","Someone is quietly on the phone in the middle of the reading room. People glance over."),roles:["librarian"],when:()=>true,
  ch:[[L("다가가 복도를 손짓한다","Walk over and gesture to the hallway"),()=>{G.P.rep+=1;A.xp(10);return L("고개를 숙이고 복도로 나갔다. 열람실이 다시 조용해졌다. 인맥 +1","They bowed and stepped out. The room went quiet again. +1 connection");}],[L("'통화는 복도에서' 안내판을 하나 더 붙인다","Put up another 'Calls in the hallway' sign"),()=>{A.xp(8);return L("안내판이 셋이 됐다.","Now there are three signs.");}]]}];

/* ───────── 일과 카드(새 신분) ───────── */
function dayCard(){if(!R.started)return;const d=JOB[R.role];const ro=A.roleOf();if(!d){card();return;}
  const rows=(d.day?d.day():[]).map(([t,done])=>`<li>${done===true?"✅":done===false?"⬜":"▫️"} ${E(t)}</li>`).join("");
  G.cardOpen(L("📿 오늘의 일과","📿 Today's routine"),`${ro.icon} ${ro.name}`,`<ul class="note">${rows}</ul><p class="note">${E(d.tip?d.tip():"")}</p>`);
  const a=d.act&&d.act();if(a)G.act(a[0],()=>{G.closeCard();a[1]();},true);
  if(d.abil)G.act(d.abil[0],()=>{G.closeCard();d.abil[1]();});
  G.act(L("🪜 직업 단계","🪜 Job stages"),card);G.act(L("닫기","Close"),G.closeCard,true);}

/* ───────── 겨루기 중 스님의 진정: 필살기(마음 다스리기)를 쓰면 몬스터가 길을 비켜 준다 ───────── */
function wildCalm(){if(!R.started||R.role!=="monk")return;const W=window.Wild;const m=T(()=>W.target,null);if(!m||m.st==="leave")return;
  if(m._jxB==null){m._jxB=+m.bonus||0;return;}
  if((+m.bonus||0)>=m._jxB+0.34&&!m._jxDone){m._jxDone=1;setTimeout(()=>{try{if(m.st!=="leave")W.finish(m,"calm");}catch(_){}const s=my();s.calm=(s.calm||0)+1;gr("explore","jobsext:wildcalm",{xp:10,why:L("마음 다스리기","Calm the Mind")});
    G.toast(pk([L("📿 상대가 숨을 고르더니 천천히 길을 비켜 주었다","📿 It caught its breath and slowly stepped off the path"),L("📿 서로 고개를 숙이고 각자의 길로 갔다","📿 You both bowed and went your own ways")]));},1200);}}

/* ───────── 붙이기 ───────── */
function addLooks(){const AS=window.ASSETS;if(!AS||!AS.looks)return false;for(const k in LOOKS)if(!AS.looks[k])AS.looks[k]=LOOKS[k];
  if(AS.ROLE_LOOK){AS.ROLE_LOOK.butler="senior";}
  if(AS.NONHUMAN&&AS.NONHUMAN.cat&&!AS.NONHUMAN.squirrel&&AS.buildCat)AS.NONHUMAN.squirrel={...AS.NONHUMAN.cat,objScale:0.36,build:()=>AS.buildCat("#9a6233",L("다람쥐","Squirrel"))};return true;}
function unlockOpen(){const J=T(()=>X._ids.J,null);if(J)for(const id of OPEN_NOW)J.unlocked.add(id);}
function collect(){const o=JSON.parse(JSON.stringify(Z));for(const k in o.r)for(const kk of Object.keys(o.r[k]))if(kk[0]==="_")delete o.r[k][kk];return o;}
function applyS(o){Z=fresh();if(o&&typeof o==="object"&&o.v===1){for(const k of ["rank","trial","r","told","cd","st"])if(o[k]&&typeof o[k]==="object")Z[k]=o[k];if(o.meta)Object.assign(Z.meta,o.meta);
  for(const k in Z.rank)Z.rank[k]=cl(+Z.rank[k]||0,0,4);for(const k in Z.trial){const t=Z.trial[k];if(!t||!LAD[k]||!(t.st>=1&&t.st<=4)||!steps(k,t.st)[t.i])Z.trial[k]=null;}}}
function boot(){X=window.RPGX;if(!X||!X._ids||!X._deep||!window.RPG||!window.RPG._||!window.__g||!window.__rpg||!window.Peak||!window.Peak._ext||!window.RPGSave){setTimeout(boot,120);return;}
  G=window.__g;A=window.RPG._;R=window.__rpg;PX=window.Peak._ext;
  addLooks()||setTimeout(addLooks,1500);
  for(const id in ROLES){if(!A.ROLES[id])T(()=>RPGRoles.register(id,{...ROLES[id],ranks:[LAD[id].b,...LAD[id].s.map(s=>typeof s[0]==="string"?s[0]:s[0]._)]}));}
  for(const k in JOB){const f=JOB[k].start;if(f&&!f._jx){JOB[k].start=function(){const P=G.P;P.tt=[];P.profOf=new Map();P.major=null;return f.apply(this,arguments);};JOB[k].start._jx=1;}}
  const ids=X._ids;for(const c of CATS)if(!ids.CAT.find(x=>x.id===c.id))ids.CAT.push(c);Object.assign(ids.JOB,JOB);
  Object.assign(X._deep.SIG,SIG);T(()=>{for(const k in WSK)if(!Wild.SK[k])Wild.SK[k]=WSK[k];});
  for(const e of EVENTS)if(!A.EVENTS.find(x=>x.id===e.id))A.EVENTS.push(e);
  unlockOpen();peakSpecs();relax();setTimeout(relax,3000);
  // rpg-peak 시험 값과 자리에 새 신분 것을 더한다
  for(const k of ["pt","mil","lead","dawn","sweep","tea","calm","listen","counsel","club","kind","feed","check","shelve","seat","help","arch","stash","refuse","videos","subs","consent"])if(!PX.cV[k])PX.cV[k]=()=>{const v=my()[k];return Array.isArray(v)?v.length:+v||0;};
  if(!PX.cV.board)PX.cV.board=()=>T(()=>RPGLife.L().board.doneN,0);
  if(!PX.tgP.jaun)PX.tgP.jaun=()=>({c:jaunC(),label:L("자운암","Jaunam Hermitage"),r:32,point:true});
  if(!PX.tgP.rotc)PX.tgP.rotc=()=>rotcB()||G.ADMIN;
  if(!PX.tgP.jaha)PX.tgP.jaha=()=>({c:jahaC(),label:L("자하연","Jahayeon Pond"),r:45,point:true});
  T(()=>Peak.addBon(k=>R&&R.started?bonusOf(R.role,k):0));T(()=>Peak.addBon(prsBon));
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("rankName",()=>{if(!R.started||!stageOf(R.role)||!LAD[R.role])return;return `${A.roleOf().name}, ${name(R.role,stageOf(R.role))}`;},true);
  chain("interact",()=>{if(!R.started||G.P.inside)return;const d=JOB[R.role];const a=(d&&d.act&&d.act())||yebulAct();if(a){a[1]();return true;}},true);
  chain("hint",()=>{if(!R.started||G.P.inside||G.P.riding)return;const d=JOB[R.role];const a=(d&&d.act&&T(()=>d.act(),null))||T(yebulAct,null);if(a)return `<kbd>E</kbd> ${E(a[0])}`;},true);
  chain("bcard",b=>{if(!R.started)return;try{pathBcard(b);stBcard(b);}catch(e){console.warn("jobsext path",e);}const s=tStep();if(s&&s.k==="do"){const tg=tgOf(s);if(tg&&(tg.pred?tg.pred(b):tg===b))G.act(`📜 ${s.d}`,()=>tDo(s),true);}});
  const bsh=X.sideHTML;X.sideHTML=()=>{const prev=bsh?bsh()||"":"";if(!R.started||!LAD[R.role])return prev;const t=Z.trial[R.role],n=stageOf(R.role);if(!n&&!t&&R.lv<LV[1]-2)return prev;
    return prev+`<div class="note jx-line" style="cursor:pointer">🪜 ${E(name(R.role,n))}${t?` 📜 ${t.i+1}/${steps(R.role,t.st).length}`:can(n+1)?" ✨":""}</div>`;};
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+(R.started&&LAD[R.role]?`<p><button type="button" class="jx-open">🪜 ${E(L("직업 단계","Job stages"))}: ${E(name(R.role,stageOf(R.role)))}</button>${JOB[R.role]?` <button type="button" class="jx-day">${E(L("📿 오늘의 일과","📿 Today's routine"))}</button>`:""}</p>`:"");
  const bsr=X.statRows;X.statRows=(...a)=>{const r=(bsr?bsr(...a):null)||[];if(!R.started||!LAD[R.role]||!stageOf(R.role))return r;return r.concat([[L("단계","Stage"),name(R.role,stageOf(R.role))]]);};
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest;if(!t)return;if(e.target.closest(".jx-line,.jx-open")){e.preventDefault();card();}else if(e.target.closest(".jx-day")){e.preventDefault();dayCard();}});
  chain("frame",()=>{const now=performance.now();if(now-(boot.t||0)<500)return;boot.t=now;if(!R.started)return;
    try{const P=G.P;const nj=near(jaunC(),45);if(nj&&!Z.meta.atJaun)Z.meta.jaun=(Z.meta.jaun||0)+1;Z.meta.atJaun=nj?1:0;
      if(R.role==="monk"&&window.Vitals&&!P.inside&&!P.riding){const mv=Math.hypot(P.x-(boot.px??P.x),P.z-(boot.pz??P.z));boot.still=mv<0.05?(boot.still||0)+0.5:0;if(boot.still>=3&&!T(()=>Wild.target,null))T(()=>Vitals.restoreMP(mpMax()*0.004,null));}
      boot.px=P.x;boot.pz=P.z;
      courseTick();stTick();if(near(budleC(),70))Z.meta.budle=1;tTick();wildCalm();if(now-(boot.e||0)>3000){boot.e=now;eligCheck();}}catch(e){console.warn("jobsext tick",e);}});
  // 세이브를 불러오면 rpg-ids가 열린 신분을 다시 만든다: 처음부터 열린 새 신분을 다시 넣는다
  const SV=window.RPGSave;if(!SV._jx){SV._jx=1;const a0=SV.apply;SV.apply=(o,opt)=>{const ok=a0(o,opt);try{unlockOpen();}catch(_){}return ok;};}
  try{SV.register("jobsext",{collect,apply:applyS});}catch(_){}
  try{window.QuestNav&&QuestNav.register(()=>{if(!R.started)return [];const t=Z.trial[R.role],s=tStep();if(!t||!s)return [];const q=steps(R.role,t.st);
    const o={id:"jx:"+R.role+":"+t.st+":"+t.i,title:`🪜 ${name(R.role,t.st)} ${t.i+1}/${q.length}`,sub:s.d,kind:"main",reward:[0,150,300,500,800][t.st]};const tg=s.k!=="cnt"?tgOf(s):null;
    if(tg&&!tg.pred){if(tg.point){o.x=tg.c[0];o.z=tg.c[1];o.r=tg.r||22;}else{o.b=tg;o.inside=s.k==="do";}}return [o];},L("직업 단계 시험","Job stage trial"));}catch(_){}
  try{window.QuestNav&&QuestNav.register(()=>{if(!R.started)return [];const s=stCur(),t=sz().prs;if(!s)return [];const o={id:"jx:prs:"+t.i,title:`🎖️ ${PRS.n} ${t.i+1}/${PRS.steps.length}`,sub:s.d,kind:"side",reward:300};
    const tg=s.k!=="cnt"?tgOf(s):null;if(tg&&!tg.pred){if(tg.point){o.x=tg.c[0];o.z=tg.c[1];o.r=tg.r||22;}else{o.b=tg;o.inside=s.k==="do";}}return [o];},PRS.n);}catch(_){}
  // 첫 화면(정문)이 이미 떠 있으면 새 신분이 보이게 다시 그린다
  try{if(!R.started&&!$("card").hidden&&$("roleGrid")&&!document.querySelector('#roleGrid [data-role="monk"]'))ids.gate();}catch(_){}
  X._jobsext=window.JobsExt;console.log("[JobsExt] ready");}
window.JobsExt={get Z(){return Z;},PRS,CRS,relax,stStart,stCur,stNext,LAD,ROLES,CATS,JOB,LV,card,day:()=>dayCard(),start:st=>trialStart(st),stageOf,can,conds,steps,name,val,tStep,tAdvance,tick:()=>tTick(),bonusOf,collect,apply:applyS,
  _test:{rise:st=>riseApply(st)}};
boot();
})();
