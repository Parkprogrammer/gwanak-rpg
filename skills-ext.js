/* 관악 RPG 월드 기술, 직업 고유 기술, 빠른 칸 (skills-ext.js) — window.Skills
   사용자 "스킬도 더 추가하고 업데이트해", "각각(직업마다) 재밌는 스킬이 있음 좋겠네".
   1) 월드 기술(ACT): 스킬트리(rpg-tree.js)의 wa 노드로 배운다. MP(vitals.js)와 대기 시간(실제 초), 기술 단계 1~5(효과, 지속이 늘고 대기는 줄어든다).
      전력 질주, 숨 고르기, 깔딱고개 돌파, 집중 모드, 전교 1등 모드, 즉석 수리, 채집 눈, 밤샘 공방, 고양이 부르기, 흥정, 응원 함성, 축제 무대,
      길 찾기 표시, 셔틀 시간표 감지, 행운의 동전, 학식 레이더, 도시락, 커피, 잔치 상, 스케치 산책, 앙코르, 조용한 감상, 관악 예술제, 집합!, 작전 타임, 총동원령.
   2) 직업 고유 기술(JOB): 신분마다 셋(직업 단계 0, 2, 4에서 열림, jobs-ext.js 사다리). 처음 열리면 1단계는 공짜, 2~5단계는 스킬 점수로 올린다(window.Tree.addSink).
      쓸 때마다 그 직업다운 한 줄(연출 대사)이 뜬다. 표에 없는 신분은 주 능력치로 만든 기본 세 기술. 대학원생은 전문연구요원의 길을 마치면 하나 더.
      다른 모듈이 직업 기술을 더 넣는 고리: Skills.register(role, def) (예: busker.js가 버스커 연주 기술을 넣는다).
   3) 상시 효과 키(스킬트리 + 직업 상시 + 지금 걸린 버프): Skills.bon(k).
      spd(평지 속도, P.spdMul에 곱함, 탈것 탈 때는 안 씀), slope(오르막 감속 줄이기, P.slopeMul), i_*(items.js perk에 더해짐: 제작, 할인, 판매, 채집, 드랍, 버스킹),
      k_<종류>(Balance.grant 경험치 배율: study, explore, battle, work, quest, social, talk, siege, 놀이 활동 k_mini), party(근처 파티원 한 명마다, 3명까지),
      g_<솜씨>(rpg-grow 솜씨 성장 배율, 장비의 '공부 솜씨', '말솜씨 솜씨' 특성도 여기서 실제로 먹는다), food(식사 때 HP, 기력 추가 회복), mpc(MP 절약), cdr(대기 줄이기).
      옛 키(study, sta, gig, luck, xp, paper, climb)는 window.Peak.addBon으로 rpg-peak 합계에 들어간다.
   4) 빠른 칸: 다섯 칸, 키 1~5(카드, 전투, 미니게임 중에는 안 먹음), 화면 아래 가운데 작은 버튼 줄(휴대폰은 누르기). 칸이 비면 줄이 숨는다.
   가볍게: 0.25초 간격 타이머 하나(보이지 않으면 쉼), DOM은 바뀔 때만, 비콘은 메시 하나를 다시 쓴다.
   저장: window.RPGSave.register("skills") {v, bar, jl, jsp}. 대기 시간과 버프는 저장하지 않는다.
   API: window.Skills = {ACT, JOB, bon(k), use(key), bind(slot,key), autoBind(key), bindCard(key,back), actHTML(id,lv), jobList(role), jobHTML(), jobActs(back),
        register(role,def), growMul(k), buffs(), collect, apply} */
(function(){
"use strict";
if(window.Skills)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);
const now=()=>performance.now();
let G=null,A=null,R=null;
const NOW_TEST=!!(typeof navigator!=="undefined"&&navigator.webdriver);

/* ───────── 기술 틀 ─────────
   def: {i, mp, cd(초), dur(초), b:{키:값} 버프, h:{hp,st,mp} 최대치 비율 회복, sp 특수, spv, say:[ko,en]} 또는 상시 {p:{키:값}} */
const AC=(i,mp,cd,dur,b,h,sp,spv)=>({i,mp,cd,dur:dur||0,b:b||null,h:h||null,sp:sp||null,spv:spv==null?null:spv});
const ACT={
 sprint:AC("🏃",10,25,6,{spd:0.4}),
 breath:AC("😮‍💨",10,45,0,null,{st:0.2}),
 ridge:AC("⛰️",20,90,30,{slope:0.8,spd:0.2}),
 focus:AC("🎯",15,180,120,{study:0.2,k_study:0.1}),
 topmode:AC("🥇",40,900,300,{study:0.6,k_study:0.3,xp:0.03},{mp:0.3}),
 fixit:AC("🔩",15,300,120,{i_craft:0.15}),
 forage:AC("🌿",8,60,90,{i_gather:0.2},null,"forage"),
 forge:AC("🔥",40,900,300,{i_craft:0.25,k_work:0.3}),
 cat:AC("🐈",8,60,0,null,null,"cat"),
 haggle:AC("🤝",12,300,120,{i_buy:0.1,i_sell:0.15}),
 cheer:AC("📣",20,240,180,{k_social:0.1,party:0.04,xp:0.02},{st:0.1},"cheer"),
 stage:AC("🎤",40,900,300,{k_social:0.4,k_talk:0.4,k_mini:0.4,party:0.05},null,"cheer"),
 path:AC("📍",8,30,0,null,null,"path"),
 shuttle:AC("🚌",5,10,0,null,null,"shuttle"),
 lucky:AC("🪙",18,300,90,{i_luck:0.3,luck:0.05}),
 radar:AC("🍚",6,20,0,null,null,"radar"),
 lunchbox:AC("🍱",15,300,0,null,{hp:0.25,st:0.3}),
 coffee:AC("☕",0,240,0,null,{mp:0.15,st:0.1}),
 feast:AC("🍖",40,1200,300,{food:0.3,k_social:0.3,party:0.04},{hp:1,st:1},"cheer"),
 sketch:AC("✏️",12,240,180,{k_explore:0.2,k_mini:0.2}),
 encore:AC("👏",15,300,180,{i_busk:0.3,k_social:0.1}),
 muse:AC("🖼️",10,300,0,null,{mp:0.2},"mental",4),
 festival:AC("🎆",40,1200,300,{k_mini:0.5,k_explore:0.5,k_social:0.5,i_busk:0.5}),
 rally:AC("🚩",15,240,180,{k_battle:0.15,party:0.03},null,"cheer"),
 tactic:AC("🧠",20,300,120,{k_battle:0.2,k_siege:0.2,spd:0.1}),
 muster:AC("🥁",45,1200,300,{party:0.08,k_battle:0.4,k_siege:0.4,k_quest:0.3},{st:0.3},"cheer")};
/* 쓸 때 뜨는 한 줄 */
const SAY={
 sprint:L("다리에 불이 붙었다.","Your legs catch fire."),breath:L("후, 하. 숨이 돌아왔다.","Inhale, exhale. Your breath is back."),
 ridge:L("깔딱고개가 평지처럼 보인다. 착각이어도 좋다.","The killer slope looks flat. Even if it's an illusion, fine."),
 focus:L("주변 소리가 꺼졌다. 지금은 나와 책뿐.","The world goes quiet. Just you and the book."),
 topmode:L("전교 1등의 눈빛. 형광펜이 떨린다.","The eyes of the top student. Your highlighter trembles."),
 fixit:L("테이프와 케이블 타이면 대부분 고쳐진다.","Tape and zip ties fix most things."),forge:L("공방 불이 꺼지지 않는다. 오늘 밤은 길다.","The workshop lights stay on. It's a long night."),
 haggle:L("'학생인데 조금만 깎아 주세요.' 사장님이 웃었다.","\"I'm a student, a little discount?\" The owner laughed."),
 cheer:L("힘내자! 목소리가 캠퍼스에 울린다.","Let's go! Your voice rings across campus."),stage:L("조명이 켜졌다. 모두가 무대를 본다.","The lights come on. Everyone looks at the stage."),
 lucky:L("동전을 튕겼다. 앞면. 오늘은 된다.","You flip a coin. Heads. Today's the day."),lunchbox:L("엄마 손맛 비슷한 도시락. 비슷하다.","A lunchbox that tastes almost like home. Almost."),
 coffee:L("향만 맡아도 MP가 차는 것 같다.","Just the smell seems to refill your MP."),feast:L("상다리가 휘어진다. 다 같이 먹자!","The table is groaning. Everyone, dig in!"),
 sketch:L("연필 끝으로 캠퍼스를 옮긴다.","You carry the campus onto paper with a pencil."),encore:L("'앙코르!' 누가 먼저 외쳤는지는 비밀.","\"Encore!\" Who shouted first is a secret."),
 muse:L("그림 한 점 앞에서 오래 서 있었다. 마음이 차분해진다.","You stand before a painting a long time. Your mind calms."),
 festival:L("관악 예술제 개막! 캠퍼스가 무대가 된다.","The Gwanak Arts Festival opens! The campus becomes a stage."),
 rally:L("'집합!' 한마디에 모두가 모였다.","\"Fall in!\" And everyone gathers."),tactic:L("작전 타임. 화이트보드에 화살표가 늘어난다.","Time out. Arrows multiply on the whiteboard."),
 muster:L("북소리가 울린다. 관악이 하나가 된다.","The drums sound. Gwanak becomes one.")};


/* ───────── 직업 고유 기술 ───────── */
const P_=o=>({p:o});
const J=(st,n,i,def,say)=>({st,n,...def,i,say:say||null});
const JOB={
 student:[J(0,L("벼락치기 근성","Cram Grit"),"📚",P_({study:0.03,k_study:0.03})),
  J(2,L("중도 오픈런","Library Open Run"),"🏃",AC(0,12,90,60,{spd:0.3,study:0.15}),L("8시 정각. 열람실 문이 열리는 소리가 출발 총성처럼 들린다.","8 AM sharp. The reading room door sounds like a starting pistol.")),
  J(4,L("졸업 학점 몰아치기","Final Semester Blitz"),"🎓",AC(0,30,600,300,{study:0.5,k_study:0.3,xp:0.04}),L("남은 학점을 세어 보니 손가락이 모자라다. 지금부터 전설이다.","You count your remaining credits and run out of fingers. The legend starts now."))],
 grad:[J(0,L("실험 노트","Lab Notebook"),"🧪",P_({paper:0.03,k_work:0.02})),
  J(2,L("밤샘 실험","All-nighter Experiment"),"🌙",AC(0,18,400,300,{paper:0.2,k_work:0.2},{mp:0.2}),L("새벽 3시, 데이터가 드디어 예쁘게 나왔다. 아무도 못 봤다.","3 AM, the data finally looks pretty. Nobody was there to see it.")),
  J(4,L("학회 기조 강연","Keynote Talk"),"🎤",AC(0,30,900,300,{xp:0.05,k_study:0.3,k_talk:0.3}),L("슬라이드 한 장에 하고 싶은 말을 다 넣는 데 성공했다. 글씨 크기 8.","You fit everything into one slide. Font size 8.")),
  J("prs",L("연구 복무의 끈기","Research Service Grit"),"🎖️",P_({paper:0.02,k_work:0.04}))],
 prof:[J(0,L("명강의 목소리","Lecture Hall Voice"),"🎙️",P_({k_study:0.04,k_talk:0.03})),
  J(2,L("오피스 아워","Office Hours"),"🚪",AC(0,15,400,300,{party:0.05,k_social:0.2},null,"rep",1),L("문을 열어 두자 질문이 줄을 섰다. 한 명은 그냥 간식 먹으러 왔다.","You leave the door open and questions line up. One student just came for snacks.")),
  J(4,L("석학의 통찰","Eminent Insight"),"💡",AC(0,35,1200,600,{paper:0.3,study:0.3,xp:0.05}),L("칠판에 식 하나를 썼을 뿐인데 강의실이 조용해졌다.","You wrote one equation on the board and the room went silent."))],
 staff:[J(0,L("규정집 암기","Rulebook by Heart"),"📘",P_({luck:0.01,k_work:0.04})),
  J(2,L("원스톱 처리","One-stop Service"),"🗂️",AC(0,15,400,300,{k_work:0.4,gig:0.1}),L("서류 세 장, 도장 하나, 대기 0명. 창구에 후광이 비친다.","Three forms, one stamp, zero queue. The counter glows.")),
  J(4,L("행정의 산증인","Living Archive of Admin"),"🏛️",AC(0,30,1200,600,{i_buy:0.05,i_sell:0.1,k_work:0.4,luck:0.03}),L("'그 규정, 2009년에 바뀌었어요.' 모두가 고개를 끄덕였다.","\"That rule changed in 2009.\" Everyone nodded."))],
 hiker:[J(0,L("능선 감각","Ridge Sense"),"🥾",P_({slope:0.05})),
  J(2,L("깔딱고개 돌파","Breakneck Pass Breakthrough"),"⛰️",AC(0,14,120,30,{slope:0.7,spd:0.1}),L("숨이 깔딱 넘어가기 직전, 다리가 알아서 올라간다.","Right before you run out of breath, your legs climb on their own.")),
  J(4,L("산의 숨결","Breath of the Mountain"),"🌄",AC(0,35,900,300,{climb:0.3,slope:0.5},{st:1,hp:0.3}),L("능선의 바람이 등을 민다. 산이 오늘은 내 편이다.","The ridge wind pushes your back. The mountain is on your side today."))],
 rider:[J(0,L("골목 지름길","Alley Shortcuts"),"🛵",P_({spd:0.02})),
  J(2,L("피크 타임 질주","Rush Hour Dash"),"⚡",AC(0,14,120,30,{spd:0.3,gig:0.1}),L("'도착 2분 전' 알림보다 내가 먼저 도착했다.","You arrived before your own '2 minutes away' notification.")),
  J(4,L("관악 번개 배달","Gwanak Lightning Delivery"),"🌩️",AC(0,30,600,60,{spd:0.5,slope:0.4}),L("공대 꼭대기까지 짜장면이 불기 전에. 이것이 전설의 속도.","Noodles to the top of the engineering hill before they get soggy. Legendary speed."))],
 guard:[J(0,L("야간 순찰 눈","Night Patrol Eyes"),"🔦",P_({i_luck:0.03})),
  J(2,L("손전등 비추기","Flashlight Sweep"),"🔦",AC(0,10,60,120,{luck:0.03},null,"path"),L("손전등 빛이 닿자 길이 하나 드러났다. 고양이도 하나 드러났다.","The flashlight reveals a path. And a cat.")),
  J(4,L("캠퍼스 수호","Campus Guardian"),"🛡️",AC(0,30,900,300,{k_battle:0.3,k_siege:0.3,luck:0.04}),L("오늘 밤 관악은 안전하다. 내가 서 있으니까.","Gwanak is safe tonight. Because you're standing here."))],
 duck:[J(0,L("물갈퀴","Webbed Feet"),"🦆",P_({sta:0.03})),
  J(2,L("꽥 신호","Quack Signal"),"📣",AC(0,10,180,180,{k_social:0.2},null,"cheer"),L("꽥! 근처 사람들이 다 돌아봤다. 성공이다.","Quack! Everyone nearby turned around. Success.")),
  J(4,L("자하연의 주인","Lord of Jahayeon"),"👑",AC(0,30,900,300,{luck:0.05},{hp:0.4,st:0.4}),L("잉어들이 길을 비켜 준다. 자하연은 오늘 당신의 것.","The carp make way. Jahayeon is yours today."))],
 driver:[J(0,L("배차 감각","Dispatch Sense"),"🚌",P_({k_work:0.04})),
  J(2,L("셔틀 시간표 통달","Timetable Mastery"),"🕒",AC(0,4,10,0,null,null,"shuttle"),L("눈을 감아도 다음 셔틀이 보인다.","Even with eyes closed, you can see the next shuttle.")),
  J(4,L("정시 운행의 신","God of On-time Service"),"⏱️",AC(0,30,900,300,{gig:0.15,k_work:0.4,spd:0.1}),L("1초도 늦지 않았다. 승객들이 시계를 맞췄다.","Not a second late. Passengers set their watches by you."))],
 cat:[J(0,L("고양이 걸음","Cat Steps"),"🐾",P_({spd:0.02,slope:0.03})),
  J(2,L("골골송","Purr Song"),"🎶",AC(0,12,180,180,{k_talk:0.2},{hp:0.25}),L("골골골... 지나가던 사람이 가방을 내려놓고 앉았다.","Purrrr... a passerby put down their bag and sat.")),
  J(4,L("캠퍼스 고양이 대장","Boss of the Campus Cats"),"😼",AC(0,25,900,300,{luck:0.05,i_luck:0.1},null,"catAll"),L("꼬리를 한 번 세우자 동네 고양이들이 모였다. 회의 시작.","You raise your tail once and the neighborhood cats gather. Meeting starts."))],
 cook:[J(0,L("손맛","The Touch"),"🥄",P_({food:0.05})),
  J(2,L("대량 조리","Batch Cooking"),"🍲",AC(0,15,400,300,{k_work:0.3,gig:0.1}),L("국자 하나로 300인분. 팔뚝이 기억한다.","300 servings with one ladle. Your forearms remember.")),
  J(4,L("전설의 국물","Legendary Broth"),"🍜",AC(0,30,1200,600,{food:0.3},{hp:1,st:1}),L("한 숟갈 뜨자 시험 기간의 피로가 녹았다.","One spoonful melts away exam week."))],
 exchange:[J(0,L("눈치 회화","Read-the-room Korean"),"🗣️",P_({k_talk:0.05})),
  J(2,L("언어 교환","Language Exchange"),"🌐",AC(0,12,400,300,{k_talk:0.3,k_social:0.2}),L("'대박'과 'awesome'을 교환했다. 공정한 거래였다.","You traded 'daebak' for 'awesome'. A fair deal.")),
  J(4,L("세계 시민","Global Citizen"),"🌍",AC(0,30,1200,600,{xp:0.04,party:0.05,luck:0.03}),L("학식 줄에서 다섯 나라 말이 들린다. 모두 같은 메뉴를 기다린다.","Five languages in the cafeteria line, all waiting for the same menu."))],
 gosi:[J(0,L("철벽 집중","Iron Focus"),"📖",P_({study:0.04})),
  J(2,L("독서실 모드","Study Room Mode"),"🔇",AC(0,15,400,300,{study:0.35,k_study:0.2}),L("휴대폰을 사물함에 넣었다. 세상이 조용해졌다.","Phone in the locker. The world went quiet.")),
  J(4,L("합격 기운","Aura of Passing"),"✨",AC(0,35,1200,600,{study:0.6,luck:0.05}),L("어디선가 '합격' 두 글자가 보이는 것 같다. 기분 탓이라도 좋다.","You think you see the word PASSED somewhere. Even if it's in your head, fine."))],
 alum:[J(0,L("선배의 여유","Senior's Calm"),"☕",P_({luck:0.015})),
  J(2,L("밥 사 주기","Buying a Meal"),"🍱",AC(0,12,600,300,{party:0.04,k_social:0.2},null,"rep",2),L("'선배가 쏜다!' 지갑은 얇아도 마음은 두껍다.","\"My treat!\" Thin wallet, thick heart.")),
  J(4,L("동문회 인맥","Alumni Network"),"🤝",AC(0,30,1200,600,{i_buy:0.06,k_quest:0.3,luck:0.04}),L("명함 한 장이 문 세 개를 열었다.","One business card opened three doors."))],
 visitor:[J(0,L("두리번 탐험","Wide-eyed Wandering"),"👀",P_({k_explore:0.05})),
  J(2,L("인증샷","Proof Shot"),"📸",AC(0,10,120,180,{k_explore:0.3},null,"path"),L("정문 앞에서 브이. 다음 명소가 손짓한다.","V-sign at the Main Gate. The next sight beckons.")),
  J(4,L("관악 투어 완주","Full Campus Tour"),"🗺️",AC(0,25,900,300,{spd:0.15,k_explore:0.5}),L("다리가 아픈 만큼 추억이 쌓였다.","Your legs hurt exactly as much as the memories you made."))],
 resident:[J(0,L("동네 산책로","Neighborhood Trail"),"🐕",P_({sta:0.03})),
  J(2,L("강아지 산책","Dog Walk"),"🐶",AC(0,10,180,120,{spd:0.1},{st:0.3}),L("강아지가 앞장선다. 누가 누구를 산책시키는지 모르겠다.","The dog leads. Hard to say who's walking whom.")),
  J(4,L("동네 사랑방","Neighborhood Lounge"),"🏡",AC(0,25,1200,600,{party:0.05,k_social:0.3,food:0.2}),L("평상에 귤 한 봉지. 지나가던 사람이 다 앉았다.","A bag of tangerines on the bench. Everyone passing by sat down."))],
 pungsu:[J(0,L("명당 감각","Feel for Auspicious Spots"),"🧭",P_({luck:0.02})),
  J(2,L("지세 읽기","Reading the Land"),"🌀",AC(0,12,180,120,{i_luck:0.2},null,"forage"),L("나침반 바늘이 떨린다. 저기, 좋은 기운이 있다.","The compass needle trembles. There, good energy.")),
  J(4,L("관악의 기운","Energy of Gwanak"),"🔥",AC(0,35,1200,600,{luck:0.06,i_luck:0.2,xp:0.03}),L("관악산의 불기운을 공부 기운으로 돌렸다. 계산상으로는.","You turned Gwanaksan's fire energy into study energy. On paper, anyway."))],
 monk:[J(0,L("고요한 숨","Quiet Breath"),"🍃",P_({sta:0.03,mpc:0.05})),
  J(2,L("새벽 종소리","Dawn Bell"),"🔔",AC(0,0,600,0,null,{mp:0.5,st:0.2},"mental",5),L("멀리서 종소리가 울린다. 마음이 맑게 가라앉는다.","A bell sounds in the distance. The mind settles clear.")),
  J(4,L("구름 아래 좌선","Meditation Beneath the Clouds"),"☁️",AC(0,0,1800,600,{xp:0.03,study:0.2},{hp:1,mp:1,st:0.5}),L("구름이 천천히 지나간다. 서두를 일은 하나도 없다.","Clouds drift slowly by. Nothing needs hurrying."))],
 pastor:[J(0,L("끝까지 듣기","Listening to the End"),"👂",P_({k_talk:0.05})),
  J(2,L("격려 한마디","A Word of Encouragement"),"🕊️",AC(0,15,400,300,{k_social:0.2,party:0.03},null,"cheer"),L("'오늘도 잘 버텼어요.' 그 한마디에 누군가 어깨를 폈다.","\"You made it through today.\" Someone straightened their shoulders.")),
  J(4,L("마음의 등대","Lighthouse of Hearts"),"🕯️",AC(0,30,1200,600,{party:0.06,luck:0.04,k_talk:0.3},null,"rep",2),L("늦은 밤에도 불이 켜진 방이 있다는 것만으로 든든하다.","Just knowing one room stays lit late at night is a comfort."))],
 rotc:[J(0,L("아침 구보","Morning Run"),"🎖️",P_({spd:0.02,sta:0.02})),
  J(2,L("구령 맞추기","Calling Cadence"),"📢",AC(0,12,180,60,{spd:0.2,slope:0.3}),L("하나, 둘! 발이 저절로 박자를 맞춘다.","One, two! Your feet find the beat on their own.")),
  J(4,L("지휘 훈련","Command Training"),"🧭",AC(0,30,900,300,{k_battle:0.3,k_siege:0.3,party:0.04}),L("작전 지도 위에 동기들의 얼굴이 하나씩 떠오른다. 모두 함께 간다.","Your fellow cadets' faces come to mind over the map. Everyone goes together."))],
 butler:[J(0,L("느린 눈 깜빡임","Slow Blink"),"😌",P_({k_talk:0.03,i_luck:0.02})),
  J(2,L("고양이 부르기","Calling the Cats"),"🥫",AC(0,6,45,0,null,null,"cat"),L("사료 봉투를 살짝 흔들었다. 바스락 소리는 고양이의 언어다.","You shake the food bag gently. Rustling is the language of cats.")),
  J(4,L("급식소 대순회","Grand Feeding Round"),"🐈",AC(0,25,900,300,{luck:0.05,k_explore:0.3},null,"catAll"),L("물그릇 셋, 밥그릇 셋, 고양이 셋. 오늘도 무사하다.","Three water bowls, three food bowls, three cats. All well today."))],
 librarian:[J(0,L("청구기호 암기","Call Numbers by Heart"),"🔖",P_({study:0.03})),
  J(2,L("자료 찾기","Reference Search"),"🔍",AC(0,10,120,180,{k_study:0.2},null,"path"),L("'그 책은 4층 서가 끝, 왼쪽에서 세 번째 칸이요.'","\"That book? 4th floor, end of the stacks, third shelf from the left.\"")),
  J(4,L("고요의 열람실","Reading Room of Silence"),"🤫",AC(0,30,1200,600,{study:0.5,mpc:0.2}),L("쉿. 그 한 글자에 열람실 전체가 고요해졌다.","Shh. One syllable and the entire reading room fell silent."))],
 squirrel:[J(0,L("나무 타기","Tree Climbing"),"🌳",P_({slope:0.08})),
  J(2,L("도토리 냄새","Acorn Sniff"),"🌰",AC(0,8,120,120,{i_gather:0.3},null,"forage"),L("킁킁. 이 근처에 묻어 둔 게 있었던 것 같은데.","Sniff sniff. Pretty sure you buried something around here.")),
  J(4,L("숲의 질주","Forest Dash"),"💨",AC(0,25,600,60,{spd:0.4,slope:0.6}),L("꼬리를 휘날리며 나무 사이를 날았다. 등산객이 사진을 놓쳤다.","Tail flying, you zip between trees. A hiker missed the photo."))],
 creator:[J(0,L("편집 감각","Editing Instinct"),"🎬",P_({k_explore:0.03,k_mini:0.03})),
  J(2,L("라이브 켜기","Going Live"),"🔴",AC(0,15,400,300,{k_social:0.3,k_mini:0.3}),L("'잠깐, 지나가시는 분 화면에 나와도 괜찮으세요?' 허락부터 받는 게 우리 채널 규칙.","\"Excuse me, okay if you're on screen?\" Asking first is our channel's rule.")),
  J(4,L("알고리즘의 선택","Chosen by the Algorithm"),"📈",AC(0,35,1200,600,{xp:0.05,luck:0.05,k_explore:0.4}),L("조회수 그래프가 관악산 능선처럼 솟았다.","Your view graph shot up like the Gwanaksan ridge."))],
 clicker:[J(0,L("광클 손가락","Rapid-click Finger"),"🖱️",P_({k_mini:0.06})),
  J(2,L("수강신청 모드","Registration Mode"),"⌨️",AC(0,12,300,120,{k_mini:0.4,mpc:0.2}),L("서버 시간 59.99초. 손가락이 이미 눌렀다.","Server clock at 59.99. Your finger already clicked.")),
  J(4,L("0.01초의 신","God of 0.01 Seconds"),"⚡",AC(0,30,900,300,{k_mini:0.8,xp:0.03}),L("모니터가 당신의 클릭을 따라오지 못했다.","The monitor couldn't keep up with your clicks."))],
 clubpres:[J(0,L("동아리방 열쇠","Club Room Key"),"🔑",P_({k_social:0.05})),
  J(2,L("번개 소집","Flash Meetup"),"📣",AC(0,15,400,300,{party:0.05},null,"cheer"),L("'오늘 7시 버들골!' 단톡방의 숫자가 빠르게 사라진다.","\"Beodeulgol at 7!\" The unread counts vanish fast.")),
  J(4,L("연합 축제","Club Alliance Festival"),"🎪",AC(0,35,1200,600,{k_social:0.4,party:0.06,k_mini:0.3}),L("부스 마흔 개, 예산은 비밀, 웃음은 무제한.","Forty booths, budget classified, laughter unlimited."))],
 gardener:[J(0,L("흙 손","Soil Hands"),"🌱",P_({i_gather:0.05})),
  J(2,L("물 주기","Watering"),"💧",AC(0,10,300,180,{i_gather:0.3},{st:0.3,hp:0.2}),L("화단에 물을 주니 나도 같이 살아난다.","Watering the flowerbed brings you back to life too.")),
  J(4,L("꽃길 만들기","Paving a Flower Path"),"🌷",AC(0,30,1200,600,{spd:0.1,luck:0.05,i_gather:0.5}),L("걷는 길마다 꽃이 핀 것 같다. 기분만은 확실하다.","Flowers seem to bloom wherever you walk. The mood, at least, is certain."))],
 catphoto:[J(0,L("숨죽이기","Holding Your Breath"),"📷",P_({k_explore:0.04})),
  J(2,L("고양이 기다리기","Waiting for the Cat"),"⏳",AC(0,8,90,180,{k_explore:0.2},null,"cat"),L("쪼그려 앉은 지 20분. 드디어 고양이가 렌즈를 봤다.","Twenty minutes crouching. The cat finally looked at the lens.")),
  J(4,L("인생 사진","Photo of a Lifetime"),"🖼️",AC(0,30,900,300,{k_explore:0.5,i_luck:0.2}),L("셔터를 누르는 순간 바람이 멈췄다. 이건 걸작이다.","The wind stopped as you pressed the shutter. This one's a keeper."))],
 stargazer:[J(0,L("밤눈","Night Eyes"),"🔭",P_({k_explore:0.03,luck:0.01})),
  J(2,L("별자리 길잡이","Star Navigation"),"⭐",AC(0,10,120,120,{slope:0.3},null,"path"),L("북극성을 찾았다. 길도 같이 찾았다.","Found Polaris. Found the way too.")),
  J(4,L("유성우의 밤","Night of the Meteor Shower"),"🌠",AC(0,35,1200,600,{luck:0.08,xp:0.03}),L("소원을 빌 틈도 없이 별이 쏟아진다. 셋 다 빌었다.","Stars pour down too fast for wishes. You made three anyway."))],
 menuchef:[J(0,L("간 보기","Taste Testing"),"🧂",P_({food:0.05})),
  J(2,L("신메뉴 시식회","New Menu Tasting"),"🍛",AC(0,15,400,300,{k_social:0.2,food:0.3},{st:0.2}),L("'이거... 학식 맞아요?' 최고의 칭찬이다.","\"Is this... really cafeteria food?\" Highest praise.")),
  J(4,L("학식 혁명","Cafeteria Revolution"),"🍽️",AC(0,30,1200,600,{gig:0.1,food:0.4,party:0.04}),L("줄이 건물 밖까지 이어졌다. 메뉴판에 내 이름이 올랐다.","The line went out the door. Your name is on the menu board."))],
 tourguide:[J(0,L("깃발 들기","Raising the Flag"),"🚩",P_({party:0.02})),
  J(2,L("투어 동선","Tour Route"),"🗺️",AC(0,10,120,120,{spd:0.15},null,"path"),L("'자, 여기 보시면!' 손끝이 가리킨 곳에 다음 명소가 있다.","\"And if you look over here!\" The next sight is right where you point.")),
  J(4,L("관악 명예 해설","Honorary Campus Narrator"),"🎙️",AC(0,30,1200,600,{k_explore:0.4,party:0.05,k_talk:0.3}),L("정문 이야기부터 자하연 잉어 소문까지, 투어가 박수로 끝났다.","From the Main Gate story to the Jahayeon carp rumors, the tour ended in applause."))],
 tutor:[J(0,L("설명 요령","Explaining Tricks"),"✏️",P_({k_study:0.04})),
  J(2,L("핵심 정리","Key Summary"),"📝",AC(0,15,400,300,{study:0.3,k_study:0.3}),L("A4 한 장에 한 학기가 들어갔다.","A whole semester on one A4 page.")),
  J(4,L("합격 제자","Student Who Passed"),"🏅",AC(0,30,1200,600,{gig:0.15,k_study:0.4,xp:0.03}),L("'선생님 덕분에 붙었어요!' 이 문자 하나로 1년을 버틴다.","\"I passed thanks to you!\" That one text keeps you going for a year."))],
 reporter:[J(0,L("취재 수첩","Reporter's Notebook"),"🗒️",P_({k_explore:0.03,k_talk:0.03})),
  J(2,L("현장 출동","On the Scene"),"🚨",AC(0,12,120,30,{spd:0.3},null,"path"),L("제보 들어왔다! 펜 뚜껑은 달리면서 연다.","Tip just came in! You uncap your pen mid-run.")),
  J(4,L("특종","The Scoop"),"📰",AC(0,30,1200,600,{luck:0.06,xp:0.04,k_quest:0.3}),L("단독. 관악당 첫 화면이 내 기사로 바뀌었다.","Exclusive. The front page is your story."))],
 cheer:[J(0,L("목 풀기","Warming Up the Voice"),"🗣️",P_({party:0.02,k_social:0.03})),
  J(2,L("응원 함성","Cheer Shout"),"📣",AC(0,15,300,300,{party:0.05},null,"cheer"),L("'관악! 관악!' 함성이 건물 사이에 메아리친다.","\"Gwanak! Gwanak!\" The chant echoes between buildings.")),
  J(4,L("관악 대응원","Grand Gwanak Rally"),"🎉",AC(0,35,1200,600,{party:0.08,k_battle:0.3,k_siege:0.3}),L("응원봉 수천 개가 같은 박자로 흔들린다. 지는 법을 잊었다.","Thousands of light sticks wave in sync. You've forgotten how to lose."))],
 lostfound:[J(0,L("주인 찾기 감","Knack for Owners"),"🧤",P_({i_luck:0.03})),
  J(2,L("분실물 탐지","Lost Item Radar"),"🔎",AC(0,10,120,120,{i_luck:0.2},null,"forage"),L("벤치 밑에 우산, 또 우산. 우산은 왜 매번 혼자 남을까.","Under the bench: an umbrella, and another. Why are umbrellas always left behind?")),
  J(4,L("잃어버린 것들의 지도","Map of Lost Things"),"🗺️",AC(0,30,1200,600,{i_luck:0.3,luck:0.05,k_quest:0.3}),L("캠퍼스의 모든 잃어버린 것들이 머릿속 지도에 점으로 떠올랐다.","Every lost thing on campus lights up as a dot on your mental map."))],
 busker:[J(0,L("거리의 목청","Street Voice"),"🎸",P_({i_busk:0.06}))],   // 연주 기술은 busker.js가 Skills.register("busker",...)로 넣는다
 yaksuman:[J(0,L("약수 한 바가지","A Dipper of Spring Water"),"🫗",P_({sta:0.03,food:0.03})),
  J(2,L("약수터 체조","Spring Exercises"),"🤸",AC(0,10,300,0,null,{st:0.4,hp:0.2}),L("허리 돌리고, 팔 돌리고, '하나 둘!' 지나가던 등산객도 따라 한다.","Twist the waist, swing the arms, \"one, two!\" Passing hikers join in.")),
  J(4,L("관악산 터줏대감","Old-timer of Gwanaksan"),"🏔️",AC(0,30,1200,600,{slope:0.5,luck:0.04,climb:0.2}),L("'이 길은 내가 40년 다녔어.' 산길이 고개를 끄덕인다.","\"I've walked this trail forty years.\" The trail nods."))]};
/* 표에 없는 신분: 주 능력치로 만든 기본 셋 */
const GEN={STA:[{sta:0.03,spd:0.02},{spd:0.3,slope:0.3},{sta:0.06,slope:0.5,xp:0.03}],INT:[{study:0.03,k_study:0.03},{study:0.3,k_study:0.2},{study:0.5,xp:0.04}],
 CHA:[{k_talk:0.04,party:0.02},{k_social:0.3,party:0.04},{party:0.06,k_talk:0.3,xp:0.03}],LUK:[{luck:0.015,i_luck:0.03},{i_luck:0.2,luck:0.03},{luck:0.06,i_luck:0.25,xp:0.03}]};
const GENN=[L("몸에 밴 습관","Ingrained Habit"),L("직업 비기","Trade Secret"),L("직업의 정점","Peak of the Trade")];
const GENSAY=[L("오늘따라 손에 일이 착착 붙는다.","Today the work just clicks."),L("이 일의 정점에 선 기분이다.","You feel like you're at the peak of this trade.")];
function genFor(role){const m=T(()=>A.ROLES[role].main,"CHA");const g=GEN[m]||GEN.CHA;const ic=T(()=>A.ROLES[role].icon,"⭐");
  return [{st:0,n:GENN[0],i:ic,p:g[0]},{st:2,n:GENN[1],...AC(0,15,400,300,g[1]),i:"✨",say:GENSAY[0]},{st:4,n:GENN[2],...AC(0,30,1200,600,g[2]),i:"🌟",say:GENSAY[1]}];}
/* 다른 모듈이 직업 기술을 넣는 고리. def: {id?, n, i, st(직업 단계, 기본 0), p:{} 상시 또는 mp, cd, dur, b, h, sp, say, run(lv)→한 줄} */
function register(role,def){if(!role||!def||!def.n)return false;const list=JOB[role]||(JOB[role]=T(()=>genFor(role).slice(0,1),[]));
  const d=Object.assign({st:0,i:"⭐",mp:0,cd:60,dur:0,b:null,h:null,sp:null,spv:null},def);
  const at=d.id?list.findIndex(x=>x.id===d.id):-1;if(at>=0)list[at]=d;else list.push(d);return true;}
const jobList=role=>{role=role||(R&&R.role);if(!role)return [];return JOB[role]||(JOB[role]=genFor(role));};
const stageNow=()=>T(()=>window.JobsExt.stageOf(R.role),0)||0;
const prsDone=()=>!!T(()=>window.JobsExt.Z.st.prs.done,0);
const jUnlocked=s=>s.st==="prs"?(R.role==="grad"&&prsDone()):stageNow()>=(+s.st||0);
const jCost=s=>(+s.st||0)>=4?2:1;

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,bar:[null,null,null,null,null],jl:{},jsp:0});
let Z=fresh();
const jl=(role,i)=>{const m=Z.jl[role]||{};return m[i]|0;};
function jLevel(role,i){const s=jobList(role)[i];if(!s||!R||role!==R.role||!jUnlocked(s))return 0;return Math.max(1,jl(role,i));}
function jUp(i){const role=R.role,s=jobList(role)[i];if(!s||!jUnlocked(s))return false;const lv=jLevel(role,i);if(lv>=5)return false;const c=jCost(s);
  if(T(()=>window.Tree.points().left,0)<c){G.toast(L("스킬 점수가 모자라요","Not enough skill points"));return false;}
  (Z.jl[role]=Z.jl[role]||{})[i]=lv+1;Z.jsp+=c;bonC=null;G.toast(`${s.i} ${s.n} Lv ${lv+1}`);return true;}

/* ───────── 기술 찾기: 키는 트리 기술 id 또는 "j:역할:번호" ───────── */
function resolve(key){if(!key||!R||!R.started)return null;
  if(key.startsWith("j:")){const [,role,ix]=key.split(":");const s=jobList(role)[+ix];if(!s||s.p||role!==R.role)return null;const lv=jLevel(role,+ix);if(!lv)return null;return {key,d:s,lv,n:s.n,i:s.i,say:s.say};}
  const d=ACT[key];if(!d)return null;const node=Object.values(T(()=>window.Tree.NODES,{})).find(n=>n.fx.t==="wa"&&n.fx.id===key);if(!node)return null;const lv=T(()=>window.Tree.rank(node.id),0);if(!lv)return null;
  return {key,d,lv,n:node.n,i:d.i,say:SAY[key]||null};}
const sc=lv=>1+0.25*(lv-1);
const val=(d,lv)=>({mp:Math.round(d.mp*(1-Math.min(0.4,bon("mpc")))),cd:Math.max(3,Math.round(d.cd*(1-0.06*(lv-1))*(1-Math.min(0.4,bon("cdr"))))),dur:Math.round((d.dur||0)*(1+0.15*(lv-1)))});

/* ───────── 버프와 상시 합 ───────── */
let buffs=[];let bonC=null;
function mine(k){if(!bonC||now()-bonC.t>500){const v={};const t=now();buffs=buffs.filter(b=>b.until>t);for(const b of buffs)for(const q in b.b)v[q]=(v[q]||0)+b.b[q];
    if(R&&R.started){jobList(R.role).forEach((s,i)=>{if(!s.p)return;const lv=jLevel(R.role,i);if(!lv)return;for(const q in s.p)v[q]=(v[q]||0)+s.p[q]*sc(lv);});}
    bonC={t,v};}return bonC.v[k]||0;}
const bon=k=>T(()=>window.Tree.bon(k),0)+mine(k);
function addBuff(src,b,dur,lv,i,n){const m=sc(lv);const o={};for(const k in b)o[k]=b[k]*m;buffs=buffs.filter(x=>x.src!==src);buffs.push({src,b:o,until:now()+dur*1000,i,n});bonC=null;T(()=>window.Tree.invalidate());}

/* ───────── 특수 효과 ───────── */
L("{s}까지 약 {#}m","About {#}m to {s}");L("가 볼 만한 곳이 근처에 없어요","Nothing new to explore nearby");L("{s}: 다음 셔틀 {#}분 뒤 ({s})","{s}: next shuttle in {#} min ({s})");
L("근처에 정류장이 없어요","No stop nearby");L("{s}이(가) 이쪽으로 온다","{s} is coming your way");L("고양이들이 모여든다","The cats gather around");L("고양이가 근처에 없어요","No cats nearby");
L("채집할 곳이 근처에 없어요","No gathering spots nearby");L("근처 식당이 없어요","No cafeteria nearby");L("파티원 {#}명이 함께 힘을 냈다","{#} party members cheer with you");
let beacon=null,beaconT=0;
function mark(x,z,col){if(!G||!G.scene||!window.THREE)return;try{if(!beacon){beacon=new THREE.Mesh(new THREE.CylinderGeometry(0.9,0.9,70,8,1,true),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.35,depthWrite:false,side:THREE.DoubleSide}));beacon.renderOrder=5;G.scene.add(beacon);}
  beacon.material.color.set(col||0xffd166);beacon.position.set(x,(G.hAt(x,z)||0)+35,z);beacon.visible=true;beaconT=now()+25000;}catch(_){}}
const dist=(x,z)=>Math.hypot(x-G.P.x,z-G.P.z);
function nearest(list,fx){let b=null,bd=1e9;for(const o of list){const c=fx(o);if(!c)continue;const d=dist(c[0],c[1]);if(d<bd){bd=d;b=[o,c,d];}}return b;}
const SP={
 path(lv){const P=G.P;const r=400+150*lv;const nb=nearest((G.NAMED||[]).filter(b=>b&&b.c&&!P.dexB.has(b.i)),b=>b.c);
  if(nb&&nb[2]<r){mark(nb[1][0],nb[1][1]);return `${nb[0].label||nb[0].name}까지 약 ${Math.round(nb[2])}m`;}
  const hk=nearest(T(()=>A.HIKE,[]).filter(h=>!T(()=>R.stamps.has(h.id),false)),h=>h.c);if(hk&&hk[2]<r*1.5){mark(hk[1][0],hk[1][1],0x9be27a);return `${hk[0].name}까지 약 ${Math.round(hk[2])}m`;}
  return "가 볼 만한 곳이 근처에 없어요";},
 shuttle(lv){const S=window.Shuttle;const st=T(()=>S.stops(),[]);if(!st.length)return "근처에 정류장이 없어요";const sorted=st.map(s=>[s,dist(s.x,s.z)]).sort((a,b)=>a[1]-b[1]).slice(0,lv>=3?2:1);
  const out=[];for(const [s] of sorted){const nb=T(()=>S.nextBus(s.id),null);if(nb)out.push(`${s.name}: 다음 셔틀 ${Math.round(nb.min)}분 뒤 (${nb.lineName||nb.line||""})`);}
  if(sorted[0])mark(sorted[0][0].x,sorted[0][0].z,0x6cc8ff);return out.join(" / ")||"근처에 정류장이 없어요";},
 cat(lv,all){const C=G.CATS||[];if(!C.length)return "고양이가 근처에 없어요";const P=G.P;const r=all?1e9:150+80*lv;const pick=all?C:[nearest(C,c=>[c.x,c.z])].filter(x=>x&&x[2]<r).map(x=>x[0]);
  if(!pick.length)return "고양이가 근처에 없어요";pick.forEach((c,j)=>{c.nap=0;c.tx=P.x+Math.cos(j*2.1)*2.5;c.tz=P.z+Math.sin(j*2.1)*2.5;});return all?"고양이들이 모여든다":`${pick[0].name}이(가) 이쪽으로 온다`;},
 catAll(lv){return SP.cat(lv,true);},
 forage(lv){const I=window.Items;const gp=T(()=>I.GP,[]).filter(p=>!(T(()=>I.S.gat[p.d.id],0)>Date.now()));const nb=nearest(gp,p=>[p.x,p.z]);
  if(!nb||nb[2]>300+100*lv)return "채집할 곳이 근처에 없어요";mark(nb[1][0],nb[1][1],0x9be27a);return `${nb[0].d.n}까지 약 ${Math.round(nb[2])}m`;},
 radar(){const nb=nearest(G.FOODS||[],b=>b.c);if(!nb)return "근처 식당이 없어요";mark(nb[1][0],nb[1][1],0xff9f43);return `${nb[0].label||nb[0].name}까지 약 ${Math.round(nb[2])}m`;},
 cheer(){const n=Math.min(3,T(()=>window.NetWho.partyNear(G.P.x,G.P.z,60),0)||0);T(()=>{if(window.__net&&__net.me&&__net.me())__net.emote("📣");});return n?`파티원 ${n}명이 함께 힘을 냈다`:"";},
 rep(lv,v){G.P.rep=(G.P.rep||0)+(v||1);return "";},
 mental(lv,v){T(()=>A.mental(v||3));return "";}};

/* ───────── 쓰기 ───────── */
const cdUntil={};
L("아직 쓸 수 없어요 ({#}초)","Not ready yet ({#}s)");L("MP가 모자라요","Not enough MP");L("배우지 않은 기술이에요","You haven't learned that skill");L("{#}초","{#}s");
function use(key){const o=resolve(key);if(!o){if(G)G.toast("배우지 않은 기술이에요");return false;}const d=o.d,lv=o.lv,v=val(d,lv);const t=now();
  if(cdUntil[key]>t){G.toast(`아직 쓸 수 없어요 (${Math.ceil((cdUntil[key]-t)/1000)}초)`);return false;}
  if(v.mp>0){if(window.Vitals){if(!window.Vitals.spendMP(v.mp,o.n)){G.toast("MP가 모자라요");return false;}}}
  cdUntil[key]=t+v.cd*1000*(NOW_TEST&&/[?&]skillfast=1/.test(location.search)?0.01:1);
  const msgs=[];
  try{if(d.run){const m=d.run(lv);if(m)msgs.push(m);}
    let mul=1;if(d.sp==="cheer"){const m=SP.cheer();if(m)msgs.push(m);mul=1+0.5*Math.min(3,T(()=>window.NetWho.partyNear(G.P.x,G.P.z,60),0)||0);}
    else if(d.sp&&SP[d.sp]){const m=SP[d.sp](lv,d.spv);if(m)msgs.push(m);}
    if(d.b&&v.dur>0){const b={};for(const k in d.b)b[k]=d.b[k]*mul;addBuff(key,b,v.dur,lv,o.i,o.n);}
    if(d.h){const m=1+0.2*(lv-1);const P=G.P;
      if(d.h.hp&&window.Vitals)window.Vitals.heal(window.Vitals.max*Math.min(1,d.h.hp*m),o.n);
      if(d.h.mp&&window.Vitals)window.Vitals.restoreMP(window.Vitals.mpMax*Math.min(1,d.h.mp*m),o.n);
      if(d.h.st){const mx=window.Vitals?window.Vitals.stMax:100;P.st=Math.min(mx,(P.st||0)+mx*Math.min(1,d.h.st*m));}}}catch(e){console.warn("[Skills]",e);}
  try{window.__audio&&__audio.play("levelup");}catch(_){}
  G.toast(`${o.i} ${o.n}`);if(o.say)G.toast(o.say);for(const m of msgs)G.toast(m);paint(true);return true;}

/* ───────── 효과 연결 ───────── */
let spdBase=null,spdSet=null,slBase=null,slSet=null;
function applyMove(){const P=G.P;if(!P)return;const on=R&&R.started&&!P.riding;
  const f=on?1+Math.min(0.6,bon("spd")):1;const s=on?Math.max(0.15,1-Math.min(0.85,bon("slope"))):1;
  if(Math.abs(f-1)<0.001){if(spdSet!==null){if(P.spdMul===spdSet)P.spdMul=spdBase;spdBase=spdSet=null;}}
  else{if(spdSet===null||P.spdMul!==spdSet)spdBase=P.spdMul||1;P.spdMul=spdBase*f;spdSet=P.spdMul;}
  const cur=P.slopeMul==null?1:P.slopeMul;
  if(Math.abs(s-1)<0.001){if(slSet!==null){if(P.slopeMul===slSet)P.slopeMul=slBase;slBase=slSet=null;}}
  else{if(slSet===null||P.slopeMul!==slSet)slBase=cur;P.slopeMul=slBase*s;slSet=P.slopeMul;}}
let meals=-1;
function watchMeals(){const P=G.P;const n=Object.values(P.ateMeal||{}).filter(Boolean).length;if(meals<0||n<meals){meals=n;return;}
  if(n>meals){meals=n;const f=Math.min(1,bon("food"));if(f>0){T(()=>window.Vitals.heal(window.Vitals.max*0.35*f,L("든든한 한 끼","A hearty meal")));const mx=T(()=>window.Vitals.stMax,100);P.st=Math.min(mx,(P.st||0)+20*f);}}}
const CORE=new Set(["study","explore","battle","work","quest","social","talk","siege","daily","gig","event","pass","wev","trade","misc"]);
function wrapGrant(){const B=window.Balance;if(!B||!B.grant||B.grant.__sk)return;const g0=B.grant;
  const g=function(kind,target,o){try{if(o&&o.xp>0&&R&&R.started){let b=bon("k_"+kind);if(!CORE.has(kind))b+=bon("k_mini");
      const pn=Math.min(3,T(()=>window.NetWho.partyNear(G.P.x,G.P.z,60),0)||0);if(pn)b+=bon("party")*pn;b=Math.min(1,b);if(b>0)o=Object.assign({},o,{xp:Math.round(o.xp*(1+b))});}}catch(_){}
    return g0.call(this,kind,target,o);};g.__sk=1;B.grant=g;}
function growMul(k){let m=1+Math.min(1,bon("g_"+k));if(k==="study"||k==="talk")m+=Math.min(0.5,T(()=>window.Items.perk(k),0)||0);return m;}

/* ───────── 빠른 칸 ───────── */
function bind(slot,key){if(slot<0||slot>4)return;for(let i=0;i<5;i++)if(Z.bar[i]===key)Z.bar[i]=null;Z.bar[slot]=key;paint(true);}
function autoBind(key){if(Z.bar.includes(key))return;const i=Z.bar.findIndex(x=>!x||!resolve(x));if(i>=0)bind(i,key);}
L("빠른 칸 고르기","Choose a quick slot");L("칸 {#}: {s}","Slot {#}: {s}");L("빠른 칸에 넣기: {s}","Put in a quick slot: {s}");L("칸 {#}","Slot {#}");L("비어 있음","Empty");L("돌아가기","Back");L("빼기","Remove");
function bindCard(key,back){const o=resolve(key);if(!o)return;let h=`<p class="note">${E(L("키 1~5 또는 화면 아래 버튼으로 써요.","Use with keys 1 to 5 or the buttons at the bottom of the screen."))}</p>`;
  G.cardOpen("빠른 칸 고르기",`${o.i} ${o.n}`,h);
  for(let i=0;i<5;i++){const cur=resolve(Z.bar[i]);G.act(`칸 ${i+1}: ${cur?cur.i+" "+cur.n:L("비어 있음","Empty")}`,()=>{bind(i,key);back?back():G.closeCard();});}
  if(Z.bar.includes(key))G.act("빼기",()=>{Z.bar=Z.bar.map(x=>x===key?null:x);paint(true);back?back():G.closeCard();});
  G.act("돌아가기",()=>back?back():G.closeCard(),true);}
L("빠른 기술","Quick Skills");L("끌어서 옮기기","Drag to move");
let bar=null,grip=null,slotsBox=null,last="";
function css(){if($("sk-css"))return;const s=document.createElement("style");s.id="sk-css";s.textContent=`
#sk-bar{position:fixed;right:calc(50% + 296px);bottom:calc(8px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:4px;padding:4px 6px;border-radius:14px;background:rgba(20,26,36,.84);border:1px solid #3a4b5c;box-shadow:0 6px 20px #0007;z-index:7;pointer-events:auto}
@media (max-width:1220px){#sk-bar:not(.pn-moved){right:auto;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(var(--hud-bar-h,64px) + 12px + env(safe-area-inset-bottom,0px))}}
#sk-bar .pn-grip{cursor:grab;padding:0 3px;font-size:13px;opacity:.55;user-select:none;-webkit-user-select:none;touch-action:none}
#sk-bar .sk-slots{display:flex;align-items:center;gap:5px}
#sk-bar button{pointer-events:auto;position:relative;width:42px;height:42px;border-radius:11px;border:1px solid #5a6270;background:rgba(23,34,44,.92);color:#fff;font-size:19px;padding:0;touch-action:manipulation;cursor:pointer}
#sk-bar button:hover,#sk-bar button:focus-visible{border-color:#f0b33a}
#sk-bar button.cd{opacity:.55}#sk-bar button .k{position:absolute;left:3px;top:1px;font-size:9px;color:#aab}#sk-bar button .c{position:absolute;inset:auto 0 2px 0;font-size:10px;color:#ffd166;text-align:center}
#sk-bar .bf{align-self:center;font-size:11px;color:#ffd166;background:rgba(20,26,36,.75);border-radius:8px;padding:2px 6px;pointer-events:none;white-space:nowrap}
body.ui-clean #sk-bar,body.smash #sk-bar,body.ph-sheet #sk-bar,body.hx-imm #sk-bar,body.ui-typing #sk-bar,body.tour-photo #sk-bar,body.wl-fight #sk-bar,body.minigame-open #sk-bar,body:has(#card:not([hidden])) #sk-bar,body:has(.ui-ov:not([hidden])) #sk-bar,body:has(#gm-menu:not([hidden])) #sk-bar{display:none!important}
@media (max-width:760px),(max-height:500px) and (pointer:coarse){#sk-bar:not(.pn-moved){right:auto;left:50%;transform:translateX(-50%);bottom:calc(var(--hud-bar-h,62px) + 8px + env(safe-area-inset-bottom,0px))}#sk-bar button{width:38px;height:38px;font-size:17px}}`;document.head.appendChild(s);}
function ensurePanel(){if(!bar||bar.dataset.pn||!window.Panels||!grip)return;
  try{window.Panels.make(bar,{id:"skbar",title:L("빠른 기술","Quick Skills"),icon:"⚡",handle:grip,min:true,close:true});}catch(_){}}
function paint(force){if(!G||!R)return;const t=now();const slots=Z.bar.map(k=>resolve(k));
  const bfs=buffs.filter(b=>b.until>t);
  const sig=slots.map((o,i)=>o?o.key+(cdUntil[o.key]>t?Math.ceil((cdUntil[o.key]-t)/1000):0):"-").join("|")+"#"+bfs.map(b=>b.i+Math.ceil((b.until-t)/1000)).join(",");
  if(!force&&sig===last){ensurePanel();return;}last=sig;
  const any=slots.some(Boolean);if(!any&&!bfs.length){if(bar)bar.style.display="none";return;}
  if(!bar){css();bar=document.createElement("div");bar.id="sk-bar";
    grip=document.createElement("span");grip.className="pn-grip";grip.textContent="⠿";grip.title=L("끌어서 옮기기","Drag to move");
    slotsBox=document.createElement("div");slotsBox.className="sk-slots";
    bar.append(grip,slotsBox);document.body.appendChild(bar);
    bar.addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;e.preventDefault();use(b.dataset.k);});}
  ensurePanel();
  if(!bar.classList.contains("pn-closed"))bar.style.display="flex";
  slotsBox.innerHTML=slots.map((o,i)=>{if(!o)return "";const c=cdUntil[o.key]>t?Math.ceil((cdUntil[o.key]-t)/1000):0;return `<button type="button" data-k="${E(o.key)}" class="${c?"cd":""}" title="${E(o.n)}"><span class="k">${i+1}</span>${o.i}${c?`<span class="c">${c}</span>`:""}</button>`;}).join("")
    +(bfs.length?`<span class="bf">${bfs.map(b=>`${b.i}${Math.ceil((b.until-t)/1000)}`).join(" ")}</span>`:"");}
addEventListener("keydown",e=>{if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!/^[1-5]$/.test(e.key))return;if(!G||!R||!R.started)return;
  const tg=e.target&&e.target.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tg||""))return;const card=$("card");if(card&&!card.hidden)return;if(G.SM&&G.SM.on)return;
  if(document.querySelector("#mg-ov:not([hidden]),.mg-overlay,.minigame-open"))return;
  const key=Z.bar[+e.key-1];if(!key)return;e.preventDefault();use(key);});

/* ───────── 화면 글 ───────── */
L("MP","MP");L("대기","Cooldown");L("지속","Duration");L("즉시","Instant");L("회복","Recovery");L("효과","Effect");
L("길 찾기: 아직 안 가 본 가까운 건물이나 스탬프에 빛기둥","Pathfinding: a light pillar on the nearest unvisited building or stamp");L("가까운 셔틀 정류장과 다음 셔틀","Nearest shuttle stop and next shuttle");
L("가까운 캠퍼스 고양이가 다가온다","The nearest campus cat comes to you");L("캠퍼스 고양이가 모두 모인다","All the campus cats gather");L("가까운 채집 지점에 빛기둥","A light pillar on the nearest gathering spot");
L("가까운 식당에 빛기둥","A light pillar on the nearest cafeteria");L("근처 파티원 수만큼 버프가 커진다","Buff grows with nearby party members");L("인맥","Connections");L("멘탈","Mental");
const SPN={path:"길 찾기: 아직 안 가 본 가까운 건물이나 스탬프에 빛기둥",shuttle:"가까운 셔틀 정류장과 다음 셔틀",cat:"가까운 캠퍼스 고양이가 다가온다",catAll:"캠퍼스 고양이가 모두 모인다",forage:"가까운 채집 지점에 빛기둥",radar:"가까운 식당에 빛기둥",cheer:"근처 파티원 수만큼 버프가 커진다"};
function defHTML(d,lv){if(d.p){return Object.keys(d.p).map(k=>T(()=>`<span>${E(window.Tree.PKN[k]||k)}</span> <b>+${Math.round(d.p[k]*sc(lv)*1000)/10}%</b>`,"")).join(", ");}
  const v=val(d,lv);const parts=[];if(d.b)for(const k in d.b)parts.push(`<span>${E(T(()=>window.Tree.PKN[k],k))}</span> <b>+${Math.round(d.b[k]*sc(lv)*1000)/10}%</b>`);
  if(d.h)for(const k in d.h){const m=Math.round(Math.min(1,d.h[k]*(1+0.2*(lv-1)))*100);parts.push(`<b>${k==="hp"?"HP":k==="mp"?"MP":"ST"} +${m}%</b>`);}
  if(d.sp&&SPN[d.sp])parts.push(`<span>${E(SPN[d.sp])}</span>`);if(d.sp==="rep")parts.push(`<span>${E(L("인맥","Connections"))}</span> <b>+${d.spv||1}</b>`);if(d.sp==="mental")parts.push(`<span>${E(L("멘탈","Mental"))}</span> <b>+${d.spv||3}</b>`);
  parts.push(`<span>${E(v.dur?L("지속","Duration"):L("즉시","Instant"))}</span>${v.dur?` <b>${v.dur}초</b>`:""}`);
  parts.push(`<b>MP ${v.mp}</b>`,`<span>${E(L("대기","Cooldown"))}</span> <b>${v.cd}초</b>`);return parts.join(", ");}
const actHTML=(id,lv)=>ACT[id]?defHTML(ACT[id],lv):"";
L("🎖️ 직업 고유 기술","🎖️ Job signature skills");L("직업 단계 {#}에서 열려요","Unlocks at job stage {#}");L("전문연구요원의 길을 마치면 열려요","Unlocks after completing the Technical Research Personnel path");
L("처음 열리면 1단계는 공짜, 단계를 올리면 스킬 점수가 들어요. 쓸 때마다 그 직업다운 한 줄이 떠요.","Level 1 is free when unlocked; raising levels costs skill points. Each use shows a line in the spirit of the job.");
L("상시","Passive");L("기술","Active");
function jobHTML(){if(!R||!R.started)return "";const list=jobList(R.role);const ro=T(()=>A.roleOf(),{icon:"",name:""});
  let h=`<h4 style="margin:8px 0 2px">${E(L("🎖️ 직업 고유 기술","🎖️ Job signature skills"))} <small>${ro.icon} ${E(ro.name)}, ${E(T(()=>window.JobsExt.name(R.role,stageNow()),""))}</small></h4><p class="note">${E(L("처음 열리면 1단계는 공짜, 단계를 올리면 스킬 점수가 들어요. 쓸 때마다 그 직업다운 한 줄이 떠요.","Level 1 is free when unlocked; raising levels costs skill points. Each use shows a line in the spirit of the job."))}</p><ul class="note" style="padding-left:16px">`;
  list.forEach((s,i)=>{const lv=jLevel(R.role,i);const lock=s.st==="prs"?L("전문연구요원의 길을 마치면 열려요","Unlocks after completing the Technical Research Personnel path"):`직업 단계 ${s.st}에서 열려요`;
    h+=`<li style="margin:3px 0">${s.i} <b>${E(s.n)}</b> <small>${E(s.p?L("상시","Passive"):L("기술","Active"))}${lv?` Lv ${lv}/5`:""}</small><br>${lv?defHTML(s,lv):`<span>${E(lock)}</span>`}${lv&&lv<5?`<br><small><span>${E(L("다음 단계","Next level"))}</span>: ${defHTML(s,lv+1)}</small>`:""}</li>`;});
  return h+"</ul>";}
function jobActs(back){if(!R||!R.started)return;jobList(R.role).forEach((s,i)=>{const lv=jLevel(R.role,i);if(!lv)return;
  if(lv<5)G.act(`⬆ ${s.i} ${s.n} Lv ${lv+1} (${L("점수","Points")} ${jCost(s)})`,()=>{jUp(i);back&&back();});
  if(!s.p){const key=`j:${R.role}:${i}`;G.act(`⚡ ${s.i} ${s.n}`,()=>{G.closeCard();use(key);});if(!Z.bar.includes(key))G.act(`빠른 칸에 넣기: ${s.n}`,()=>bindCard(key,back));}});}

/* ───────── 저장, 붙이기 ───────── */
function collect(){return JSON.parse(JSON.stringify(Z));}
function apply(o){Z=fresh();if(o&&o.v===1){if(Array.isArray(o.bar))for(let i=0;i<5;i++)Z.bar[i]=typeof o.bar[i]==="string"?o.bar[i]:null;
    Z.jl=o.jl&&typeof o.jl==="object"?o.jl:{};let sp=0;for(const r in Z.jl)for(const i in Z.jl[r]){const lv=Z.jl[r][i]|0;const s=(JOB[r]||[])[+i];sp+=Math.max(0,lv-1)*(s?jCost(s):1);}Z.jsp=sp;}
  bonC=null;last="";}
let lastRole=null;
function tick(){if(document.hidden||!G||!R)return;try{applyMove();}catch(_){}
  if(!R.started)return;
  try{watchMeals();}catch(_){}
  if(beacon&&beacon.visible&&now()>beaconT)beacon.visible=false;
  if(lastRole!==R.role){lastRole=R.role;bonC=null;
    for(let i=0;i<5;i++){const k=Z.bar[i];if(k&&k.startsWith("j:")&&!k.startsWith(`j:${R.role}:`))Z.bar[i]=null;}
    jobList(R.role).forEach((s,i)=>{if(!s.p&&jLevel(R.role,i)===1&&!jl(R.role,i))autoBind(`j:${R.role}:${i}`);});
    paint(true);}
  wrapGrant();paint(false);}
function boot(){G=window.__g;A=T(()=>window.RPG._,null);R=window.__rpg;if(!G||!A||!R||!window.Tree||!window.Peak||!window.RPGSave||!G.P){setTimeout(boot,150);return;}
  window.Peak.addBon(k=>R.started?mine(k):0);
  window.Tree.addSink(()=>Z.jsp);window.Tree.onReset(()=>{Z.jl={};Z.jsp=0;bonC=null;});
  try{window.RPGSave.register("skills",{collect,apply});}catch(_){}
  setInterval(tick,250);console.log("[Skills] ready");}
function trimCd(sec){const d=(+sec||0)*1000;if(d<=0)return;for(const k in cdUntil)if(cdUntil[k]>0)cdUntil[k]=Math.max(0,cdUntil[k]-d);paint(true);}
window.Skills={ACT,JOB,SAY,bon,mine,addBuff,use,bind,autoBind,bindCard,actHTML,defHTML,jobList,jobHTML,jobActs,jLevel,jUp,register,growMul,resolve,val,trimCd,
  buffs:()=>buffs.slice(),cdLeft:k=>Math.max(0,(cdUntil[k]||0)-now())/1000,get Z(){return Z;},collect,apply,_sp:SP,_tick:()=>tick()};
boot();
})();
