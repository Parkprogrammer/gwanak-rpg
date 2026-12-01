/* 38개 전 신분 1차, 2차, 3차 전직 갈래 확장 (job-specs.js) — window.JobSpecs
   rpg-peak.js 기본 7종 + jobs-ext.js 2종(스님, 목사) 외 나머지 29개 모든 신분에
   고유한 1차(Lv 10), 2차(Lv 25), 3차(Lv 40) 전직 갈래(총 58개 트랙)와 전문 기술, 전직 시험을 등록한다.
   동물 신분(cat, duck, squirrel)과 셔틀 기사(driver)는 건물 출입 없이 야외에서 100% 완료 가능하도록 구성.
   idle-mods.js가 게임이 뜬 뒤 쉬는 틈에 읽어 초기 부팅 용량 예산에 영향을 주지 않는다.
   API: window.JobSpecs = { ready, ROLES, install() } */
(function(){
"use strict";
if(window.JobSpecs)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const T=(f,d)=>{try{const v=f();return v===undefined||v===null?d:v;}catch(_){return d;}};

let G=null,A=null,R=null,PK=null,PX=null;
const go=(at,d)=>({k:"go",at,d}),cnt=(c,goal,d)=>({k:"cnt",c,goal,d});
const task=(m,txt)=>()=>{G.skipMinutes(m);A.st(-6);return txt;};
const dd=(at,d,m,txt)=>({k:"do",at,d,fx:typeof m==="function"?m:task(m,txt)});
const outOk=()=>!G.P.inside&&!G.P.riding;
const inLib=b=>!!b&&(b===G.LIB||(G.LIBS||[]).includes(b));
const isFood=b=>!!b&&((G.FOODS||[]).includes(b)||b.k==="food"||b===G.SU);
const isLect=b=>!!b&&(G.LECTS||[]).includes(b);
const isBld=d=>b=>!!b&&(b===T(()=>PX.bld(d),null));
const gr=(kind,key,o)=>{try{return PX.gr(kind,key,o);}catch(_){if(o.xp)A.xp(o.xp,o.why||"");if(o.money)G.P.pay+=o.money;if(o.rep)G.P.rep+=o.rep;return o;}};

function actOut(n,w,m,stDelta,kind,key,rw,msg){
  return {n,w,ok:outOk,fx:()=>{if(m)G.skipMinutes(m);if(stDelta)A.st(stDelta);if(rw)gr(kind,key,rw);return msg;}};
}
function actAny(n,w,m,stDelta,kind,key,rw,msg){
  return {n,w,ok:()=>true,fx:()=>{if(m)G.skipMinutes(m);if(stDelta)A.st(stDelta);if(rw)gr(kind,key,rw);return msg;}};
}
function actBld(n,w,atFn,m,stDelta,kind,key,rw,msg){
  return {n,w,at:atFn,fx:()=>{if(m)G.skipMinutes(m);if(stDelta)A.st(stDelta);if(rw)gr(kind,key,rw);return msg;}};
}

const ADDED=[];

function buildDefs(){
  const S={},J={};
  const add=(role,branches)=>{
    S[role]=[];
    for(const b of branches){
      S[role].push({id:b.id,n:b.n1,t:b.t1,d:b.d1,p:b.p1,pd:b.pd1,act:b.act,cap:b.cap});
      J[b.id]={q1:b.q1,n2:b.n2,t2:b.t2,p2:b.p2,o1:b.o1||{},o2:b.o2||{},q2:b.q2,n3:b.n3,t3:b.t3,p3:b.p3,o3:b.o3||{},q3:b.q3};
    }
  };

  /* 1. 캠퍼스 지킴이 (guard) */
  add("guard",[
    {id:"nightwatch",n1:L("야간 순찰대","Night Watch"),t1:L("새벽 순찰관","Dawn Patrolman"),d1:L("밤길의 모든 불빛을 챙긴다","Keep watch over every lamp along the night roads"),
      p1:{sta:0.08,luck:0.02},pd1:L("체력 소모 −8%, 사건 운 +2%","Stamina use −8%, event luck +2%"),cap:{STA:3},
      act:actOut(L("🔦 심야 구간 합동 순찰 (40분)","🔦 Late-night sector patrol (40 min)"),L("바깥 아무 곳","Anywhere outdoors"),40,-4,"work","spec:nightwatch",{xp:35,rep:2,why:L("순찰","Patrol")},L("가로등 깜빡임 두 곳을 미리 신고했다. 인맥 +2","Reported two flickering streetlamps early. +2 connections")),
      q1:[cnt("walk",2500,L("순찰 2.5km 걷기","Walk 2.5km on patrol")),go("gate",L("정문 초소 점호","Roll call at Main Gate post"))],
      n2:L("관악 야간 반장","Gwanak Night Captain"),t2:L("밤의 수호자","Guardian of the Night"),p2:{sta:0.06},o1:{hat:"cap"},o2:{neck:"whistle"},
      q2:[cnt("walk",8000,L("순찰 8km 더 걷기","Walk 8km more on patrol")),go("budle",L("버들골 외곽 점검","Inspect Budeulgol perimeter")),dd("admin",L("행정관에 야간 순찰 일지 제출","Submit night patrol log at Admin Building"),30,L("단 한 건의 사고도 없었다는 기록이 남았다.","Not a single incident recorded all week."))],
      n3:L("관악 안전 총괄 반장","Gwanak Safety Commander"),t3:L("꺼지지 않는 등불","Unfading Lantern"),p3:{sta:0.06,xp:0.02},o3:{fx:"fxstar"},
      q3:[cnt("walk",15000,L("순찰 15km 더 걷기","Walk 15km more on patrol")),go("top",L("산자락 경계 능선 점검","Inspect mountain perimeter ridge")),dd("admin",L("행정관 안전 대책 회의 참석","Attend campus safety council at Admin Building"),60,L("캠퍼스 전역의 어두운 골목에 새 조명이 설치됐다.","New lamps were approved for every dark corner of campus."))]},
    {id:"safety",n1:L("안전 안내관","Safety Guide"),t1:L("길잡이 지킴이","Guiding Guard"),d1:L("헤매는 사람을 먼저 발견한다","Spot lost visitors before they ask"),
      p1:{met:1,luck:0.03},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +3%","+1 connection per new person, event luck +3%"),cap:{CHA:3},
      act:actOut(L("🦺 안전 길 안내 캠페인 (30분)","🦺 Campus safety guide campaign (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,6,"social","spec:safety",{xp:30,rep:3,why:L("안내","Guidance")},L("늦은 밤 귀가하는 학생 셋을 정류장까지 배웅했다. 인맥 +3","Escorted three late-night students to the shuttle stop. +3 connections")),
      q1:[cnt("met",5,L("새 얼굴 5명 안내","Meet 5 new faces")),go("jaha",L("자하연 산책로 안전 점검","Check Jahayeon walkway safety"))],
      n2:L("캠퍼스 안전 대사","Campus Safety Ambassador"),t2:L("관악의 길잡이","Guide of Gwanak"),p2:{luck:0.04},o1:{neck:"lanyard"},o2:{neck:"whistle"},
      q2:[cnt("met",12,L("새 얼굴 12명 더","12 more new faces")),go("dorm",L("관악사 귀가길 점검","Check Gwanaksa return path")),dd("su",L("학생회관에서 안전 지도 배포","Hand out safety maps at Student Center"),40,L("새내기들이 지도를 소중히 접어 주머니에 넣었다.","Freshmen tucked the safety maps carefully into their pockets."))],
      n3:L("관악 평화 수호관","Keeper of Gwanak Peace"),t3:L("모두의 지킴이","Everyone's Guardian"),p3:{luck:0.04,met:1},o3:{neck:"medal"},
      q3:[cnt("met",20,L("새 얼굴 20명 더","20 more new faces")),go("gate",L("정문 안전 초소 총괄","Oversee Main Gate safety post")),dd("admin",L("행정관에 캠퍼스 안전 백서 제출","File campus safety white paper at Admin Building"),60,L("백서 첫 장에 '안전은 인사에서 시작한다'고 적었다.","On page one you wrote: 'Safety begins with a greeting.'"))]}
  ]);

  /* 2. 셔틀 기사 (driver) — 100% 야외/탑승 가능 */
  add("driver",[
    {id:"ontime",n1:L("정시 운행파","Punctual Driver"),t1:L("초침의 기사","Clockwork Driver"),d1:L("1교시 지각생을 구하는 정확한 운행","Exact timing that saves 9 AM commuters"),
      p1:{sta:0.08,xp:0.01},pd1:L("체력 소모 −8%, 경험치 +1%","Stamina use −8%, XP +1%"),cap:{STA:3},
      act:actAny(L("⏱️ 순환도로 배차 간격 맞추기 (20분)","⏱️ Sync loop-road headway (20 min)"),L("어디서나","Anywhere"),20,10,"work","spec:ontime",{xp:35,money:8000,why:L("셔틀 운행","Shuttle run")},L("정문에서 공대까지 1초 오차 없이 도착했다! +8,000원, 체력 +10","Arrived from Main Gate to Engineering on the dot! +8,000 won, +10 stamina")),
      q1:[cnt("walk",2000,L("순환 코스 2km 점검","Cover 2km along loop route")),go("gate",L("정문 첫차 정류장 확인","Check Main Gate first-bus stop"))],
      n2:L("무사고 베테랑 기사","Accident-Free Veteran"),t2:L("관악의 시계","Clock of Gwanak"),p2:{sta:0.06},o1:{hat:"cap"},o2:{neck:"scarf"},
      q2:[cnt("walk",6000,L("코스 6km 더 점검","Cover 6km more")),go("eng",L("공대 윗공대 회차 구간 확인","Check upper Engineering turnaround")),go("dorm",L("관악사 정류장 점검","Check Gwanaksa stop"))],
      n3:L("순환도로의 전설","Legend of the Loop Road"),t3:L("지각을 막는 영웅","Hero Against Tardiness"),p3:{sta:0.06,xp:0.02},o3:{fx:"fxstar"},
      q3:[cnt("walk",12000,L("코스 12km 더 점검","Cover 12km more")),go("lib",L("중앙도서관 정류장 야간 점검","Night check at Central Library stop")),go("gate",L("정문 차고지 무사고 완주","Accident-free finish at Main Gate"))]},
    {id:"friendly",n1:L("친절 안내파","Friendly Driver"),t1:L("따뜻한 핸들","Warm Wheel"),d1:L("타는 손님마다 인사를 건넨다","Greet every boarding passenger warmly"),
      p1:{met:1,luck:0.03},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +3%","+1 connection per new person, event luck +3%"),cap:{CHA:3},
      act:actAny(L("🚌 따뜻한 안내 방송 (20분)","🚌 Warm shuttle announcement (20 min)"),L("어디서나","Anywhere"),20,10,"social","spec:friendly",{xp:30,rep:3,why:L("안내 방송","Announcement")},L("\"오늘 시험 잘 보세요!\" 승객들이 웃으며 손을 흔들었다. 인맥 +3","\"Good luck on exams today!\" Riders smiled and waved. +3 connections")),
      q1:[cnt("met",5,L("손님 5명과 인사","Greet 5 passengers")),go("su",L("학생회관 정류장 들르기","Stop by Student Center stop"))],
      n2:L("관악 인기 기사님","Beloved Gwanak Driver"),t2:L("아침의 미소","Morning Smile"),p2:{luck:0.04},o1:{neck:"lanyard"},o2:{hand:"coffee"},
      q2:[cnt("met",12,L("손님 12명과 더 인사","Greet 12 more passengers")),go("jaha",L("자하연 앞 정류장 안내","Guide at Jahayeon stop")),go("budle",L("버들골 정류장 인사","Greet at Budeulgol stop"))],
      n3:L("캠퍼스의 큰형님 기사","Big-Hearted Campus Driver"),t3:L("관악의 목소리","Voice of Gwanak"),p3:{luck:0.04,met:1},o3:{neck:"medal"},
      q3:[cnt("met",20,L("손님 20명과 더 인사","Greet 20 more passengers")),go("dorm",L("관악사 새벽 첫차 인사","Dawn greeting at Gwanaksa")),go("gate",L("정문에서 만차 손님 배웅","See off full bus at Main Gate"))]}
  ]);

  /* 3. 교환학생 (exchange) */
  add("exchange",[
    {id:"culture",n1:L("문화 탐방파","Culture Explorer"),t1:L("관악 문화 탐험가","Gwanak Culture Explorer"),d1:L("캠퍼스 구석구석 한국 문화를 체험한다","Experience Korean campus culture corner to corner"),
      p1:{luck:0.04,sta:0.05},pd1:L("사건 운 +4%, 체력 소모 −5%","Event luck +4%, stamina use −5%"),cap:{LUK:3},
      act:actOut(L("📷 문화 탐방 일기 쓰기 (30분)","📷 Write culture diary (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"explore","spec:culture",{xp:35,rep:2,why:L("문화 탐방","Culture tour")},L("규장각 기와와 자하연 풍경을 두 언어로 기록했다. 인맥 +2","Recorded Kyujanggak tiles and Jahayeon in two languages. +2 connections")),
      q1:[go("kyu",L("규장각 옛 책 둘러보기","Explore old books at Kyujanggak")),go("jaha",L("자하연 풍경 스케치","Sketch scenery at Jahayeon"))],
      n2:L("관악 문화 기록가","Gwanak Culture Chronicler"),t2:L("두 문화의 눈","Eyes of Two Cultures"),p2:{luck:0.04},o1:{neck:"camera"},o2:{hand:"book"},
      q2:[cnt("walk",8000,L("캠퍼스 탐방 8km","Explore 8km on foot")),go("yaksu",L("관악산 약수정 체험","Experience Yaksujeong spring")),dd("lib",L("중앙도서관에서 한국어 독서 노트 정리","Organize Korean reading notes at Central Library"),40,L("한 학기 동안 배운 한국어 표현이 백 줄을 넘겼다.","Over a hundred Korean phrases learned this semester."))],
      n3:L("국경 없는 문화 대사","Borderless Culture Ambassador"),t3:L("관악 세계 홍보대사","Global Gwanak Ambassador"),p3:{luck:0.05,xp:0.02},o3:{fx:"fxheart"},
      q3:[cnt("walk",15000,L("탐방 15km 더","Explore 15km more")),go("top",L("관악산 능선 인증","Summit ridge photo")),dd("su",L("학생회관에서 교환학생 문화전 열기","Host exchange culture showcase at Student Center"),60,L("고향 사진과 관악 사진이 나란히 전시됐다.","Photos of home and Gwanak hung side by side."))]},
    {id:"global",n1:L("글로벌 교류파","Global Connector"),t1:L("언어 교환 리더","Language Exchange Leader"),d1:L("어디서나 먼저 말을 걸어 친구가 된다","Make friends anywhere by saying hello first"),
      p1:{met:1,study:0.08},pd1:L("새 얼굴마다 인맥 +1, 공부 인정 +8%","+1 connection per new person, study credit +8%"),cap:{CHA:3},
      act:actBld(L("🗣️ 언어 교환 카페 열기 (40분)","🗣️ Host language exchange café (40 min)"),L("학생회관","Student Center"),b=>b===G.SU,40,8,"social","spec:global",{xp:35,rep:3,why:L("언어 교환","Language exchange")},L("여섯 나라 언어가 한 테이블에서 섞여 웃음꽃이 폈다. 인맥 +3","Six languages mixed around one table in laughter. +3 connections")),
      q1:[cnt("met",5,L("캠퍼스 친구 5명 사귀기","Make 5 campus friends")),dd("su",L("학생회관에서 버디 모임","Buddy meetup at Student Center"),30,L("첫 버디와 다음 주 학식 약속을 잡았다.","Made cafeteria lunch plans with your first buddy."))],
      n2:L("국제 교류 동아리장","Global Club Lead"),t2:L("세계의 친구","Friend to the World"),p2:{study:0.08},o1:{hand:"coffee"},o2:{neck:"lanyard"},
      q2:[cnt("met",12,L("친구 12명 더 사귀기","Make 12 more friends")),go("budle",L("버들골 다국적 피크닉","International picnic at Budeulgol")),dd("su",L("학생회관에서 글로벌 나이트 진행","Host Global Night at Student Center"),50,L("노래와 퀴즈로 강당이 가득 찼다.","Songs and quizzes packed the hall."))],
      n3:L("관악 글로벌 브리지","Gwanak Global Bridge"),t3:L("국경 없는 우정","Borderless Friendship"),p3:{met:1,luck:0.03},o3:{neck:"medal"},
      q3:[cnt("met",20,L("친구 20명 더 사귀기","Make 20 more friends")),go("dorm",L("관악사 국제관 송별 모임","Farewell gathering at Gwanaksa")),dd("admin",L("행정관 국제협력본부에 교류 제안서 전달","Submit exchange proposal at Admin Building"),40,L("내년 교환학생들을 위한 가이드북이 채택됐다.","Your guidebook for next year's exchange students was adopted."))]}
  ]);

  /* 4. 고시생 (gosi) */
  add("gosi",[
    {id:"focus",n1:L("단기 합격파","Sprint Examinee"),t1:L("초집중 수험생","Hyper-Focus Examinee"),d1:L("열람실 한 자리를 끝까지 지킨다","Hold one reading-room desk with total focus"),
      p1:{study:0.15},pd1:L("공부 인정 +15%","Study credit +15%"),cap:{INT:3},
      act:actBld(L("📖 기출 문제 실전 모의 (1시간)","📖 Timed past-exam drill (1 hr)"),L("중앙도서관","Central Library"),inLib,60,-8,"study","spec:focus",{xp:40,why:L("모의고사","Mock exam")},L("제한 시간 안에 모든 지문을 풀었다. 공부 90분 인정!","Solved every passage within time. +90 min study credit!")),
      q1:[cnt("study",90,L("도서관 공부 90분","Study 90 min at library")),dd("lib",L("중앙도서관에서 오답 노트 정리","Organize error notes at Central Library"),40,L("약점 단원 세 개가 한 눈에 정리됐다.","Three weak chapters condensed onto one sheet."))],
      n2:L("모의고사 수석권","Top-Rank Mock Scorer"),t2:L("흔들림 없는 집중","Unshaken Focus"),p2:{study:0.12},o1:{face:"roundglass"},o2:{hand:"book"},
      q2:[cnt("study",300,L("도서관 공부 300분 더","Study 300 min more")),go("jaha",L("자하연에서 10분 머리 식히기","10-min mental reset at Jahayeon")),dd("lib",L("중앙도서관에서 전 과목 모의고사","Full-subject mock exam at Central Library"),90,L("마킹까지 마치고 연필을 내려놓았다. 합격선 위다!","Finished bubbling and put the pencil down. Above the cutoff!"))],
      n3:L("관악 최단기 합격 신화","Gwanak Fast-Pass Legend"),t3:L("전설의 단기 합격","Legend of the Fast Pass"),p3:{study:0.12,xp:0.02},o3:{fx:"fxbook"},
      q3:[cnt("study",600,L("도서관 공부 600분 더","Study 600 min more")),go("kyu",L("규장각 앞에서 합격 다짐","Vow of success at Kyujanggak")),dd("lib",L("중앙도서관 최종 실전 리허설","Final exam rehearsal at Central Library"),90,L("어떤 문제가 나와도 흔들리지 않을 자신이 생겼다.","Ready for any question on exam day."))]},
    {id:"steady",n1:L("장기 완주파","Marathon Examinee"),t1:L("지치지 않는 수험생","Tireless Examinee"),d1:L("체력과 리듬을 지켜 끝까지 완주한다","Guard stamina and rhythm to finish strong"),
      p1:{sta:0.08,study:0.08},pd1:L("체력 소모 −8%, 공부 인정 +8%","Stamina use −8%, study credit +8%"),cap:{STA:3},
      act:actOut(L("🏃 아침 조깅과 암기 정리 (30분)","🏃 Morning jog & memory review (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,15,"study","spec:steady",{xp:30,why:L("체력 관리","Stamina care")},L("찬 공기를 마시며 걸으니 판례 다섯 개가 저절로 외워졌다. 체력 +15","Crisp air made five rulings stick effortlessly. +15 stamina")),
      q1:[cnt("walk",2500,L("리듬 산책 2.5km","Rhythm walk 2.5km")),cnt("study",60,L("도서관 공부 60분","Study 60 min at library"))],
      n2:L("관악 수험 마라토너","Gwanak Exam Marathoner"),t2:L("꾸준함의 화신","Embodiment of Grit"),p2:{sta:0.06},o1:{fit:"track"},o2:{hand:"coffee"},
      q2:[cnt("walk",8000,L("산책 8km 더","Walk 8km more")),go("budle",L("버들골 스트레칭","Stretch on Budeulgol lawn")),dd("food",L("식당에서 영양 균형 식사 챙기기","Eat a balanced meal at a cafeteria"),30,L("든든한 밥심이 공부 체력을 살려 주었다.","A hearty meal restored your study stamina."))],
      n3:L("관악 철인의 합격자","Iron-Will Examinee"),t3:L("끝까지 버틴 사람","The One Who Endured"),p3:{sta:0.06,study:0.08},o3:{neck:"medal"},
      q3:[cnt("study",400,L("도서관 공부 400분 더","Study 400 min more")),go("yaksu",L("약수정까지 체력 다지기","Stamina climb to Yaksujeong")),dd("lib",L("중앙도서관에 수험 후기 노트 기증","Donate study log at Central Library"),40,L("후배 수험생들을 위해 '하루 7시간 수면'을 첫 줄에 적었다.","Wrote 'Sleep 7 hours a day' on line one for future examinees."))]}
  ]);

  /* 5. 동문 (alum) */
  add("alum",[
    {id:"mentor",n1:L("멘토 선배","Alumni Mentor"),t1:L("든든한 선배","Reliable Senior"),d1:L("진로에 흔들리는 후배의 손을 잡아 준다","Guide juniors navigating their future"),
      p1:{met:1,luck:0.03},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +3%","+1 connection per new person, event luck +3%"),cap:{CHA:3},
      act:actBld(L("☕ 후배 진로 커피챗 (40분)","☕ Junior career coffee chat (40 min)"),L("학생회관","Student Center"),b=>b===G.SU,40,8,"social","spec:mentor",{xp:35,rep:3,why:L("멘토링","Mentoring")},L("라떼 대신 듣기에 집중했다. 후배가 환하게 웃었다. 인맥 +3","Listened more than you lectured. Your junior beamed. +3 connections")),
      q1:[cnt("met",5,L("후배 5명과 인사","Meet 5 juniors")),dd("su",L("학생회관에서 진로 상담","Career advice at Student Center"),40,L("\"선배님 덕분에 방향이 보였어요!\"","\"Thanks to you, I see my direction now!\""))],
      n2:L("관악 명예 멘토","Gwanak Honorary Mentor"),t2:L("관악의 나침반 선배","Compass Senior"),p2:{luck:0.04},o1:{fit:"blazer"},o2:{hand:"coffee"},
      q2:[cnt("met",12,L("후배 12명과 더 인사","Meet 12 more juniors")),go("budle",L("버들골 홈커밍 산책","Homecoming walk at Budeulgol")),dd("lect",L("강의동에서 동문 특강","Alumni guest talk in a lecture hall"),60,L("질문 시간이 강연 시간보다 길었다.","Q&A ran longer than the lecture itself."))],
      n3:L("세대의 다리 동문","Bridge of Generations"),t3:L("영원한 선배","Forever Senior"),p3:{met:1,xp:0.02},o3:{neck:"medal"},
      q3:[cnt("met",20,L("후배 20명 더","Meet 20 more juniors")),go("kyu",L("규장각에서 졸업 앨범 회상","Reminisce at Kyujanggak")),dd("su",L("학생회관에서 멘토링 네트워크 발족","Launch mentoring network at Student Center"),60,L("선후배 서른 쌍이 그 자리에서 연결됐다.","Thirty mentor-mentee pairs matched on the spot."))]},
    {id:"patron",n1:L("캠퍼스 후원자","Campus Patron"),t1:L("아낌없는 동문","Generous Alum"),d1:L("받은 만큼 후배들에게 돌려준다","Give back to juniors as much as you received"),
      p1:{gig:0.12,luck:0.02},pd1:L("알바 수입 +12%, 사건 운 +2%","Part-time pay +12%, event luck +2%"),cap:{LUK:3},
      act:actBld(L("🍽️ 천원의 아침 후원 서명 (30분)","🍽️ Sponsor 1,000-won breakfast (30 min)"),L("식당","Cafeteria"),isFood,30,10,"social","spec:patron",{xp:35,rep:3,why:L("후원","Sponsorship")},L("아침 식판 백 개 분량을 익명으로 결제했다. 인맥 +3","Anonymously sponsored 100 breakfast trays. +3 connections")),
      q1:[cnt("gig",30000,L("활동으로 30,000원 모으기","Earn 30,000 won")),dd("food",L("식당에서 후배 밥약 사 주기","Treat juniors at a cafeteria"),30,L("\"선배님 잘 먹었습니다!\" 식판이 반짝인다.","\"Thank you for the meal!\" Trays gleam."))],
      n2:L("관악 장학 기수","Gwanak Scholarship Patron"),t2:L("따뜻한 지갑","Warm Wallet"),p2:{gig:0.1},o1:{neck:"necktie"},o2:{hand:"shopbag"},
      q2:[cnt("gig",100000,L("100,000원 더 모으기","Earn 100,000 won more")),go("lib",L("중앙도서관 기증 서가 확인","Visit donated shelf at Central Library")),dd("admin",L("행정관에 장학 기금 약정","Pledge scholarship fund at Admin Building"),40,L("이름 없는 장학금 통장에 첫 줄이 찍혔다.","First line entered on the anonymous scholarship fund."))],
      n3:L("관악 명예의 후원인","Honored Patron of Gwanak"),t3:L("나눔의 전설","Legend of Giving"),p3:{gig:0.12,luck:0.03},o3:{fx:"fxstar"},
      q3:[cnt("gig",200000,L("200,000원 더 모으기","Earn 200,000 won more")),go("gate",L("정문 앞 모교 방문 기념","Alma mater photo at Main Gate")),dd("admin",L("행정관 명예의 전당 등재","Honor roll ceremony at Admin Building"),60,L("박수 소리보다 후배의 짧은 감사 편지가 더 오래 남았다.","A junior's short thank-you note lingered longer than the applause."))]}
  ]);

  /* 6. 견학생 (visitor) */
  add("visitor",[
    {id:"dream",n1:L("예비 관악인","Future Gwanakian"),t1:L("합격 기운 수험생","Hopeful Applicant"),d1:L("정문에서 도서관까지 꿈을 채워 넣는다","Fill up on dreams from Main Gate to Library"),
      p1:{luck:0.05,xp:0.01},pd1:L("사건 운 +5%, 경험치 +1%","Event luck +5%, XP +1%"),cap:{LUK:3},
      act:actOut(L("✨ 샤 정문 합격 기운 충전 (20분)","✨ Recharge good-luck aura at Main Gate (20 min)"),L("바깥 아무 곳","Anywhere outdoors"),20,12,"explore","spec:dream",{xp:35,why:L("합격 기운","Good-luck aura")},L("가슴이 두근거린다. 내년에 꼭 다시 오리라! 체력 +12","Heart racing—you'll definitely return next year! +12 stamina")),
      q1:[go("gate",L("정문 '샤' 아래에서 다짐","Make a vow beneath the Main Gate 'Sha'")),cnt("met",4,L("재학생 4명에게 비법 묻기","Ask 4 students for tips"))],
      n2:L("관악 합격 예약자","Future Admit of Gwanak"),t2:L("꿈꾸는 예비생","Dreaming Applicant"),p2:{luck:0.04},o1:{hand:"book"},o2:{hat:"cap"},
      q2:[go("lib",L("중앙도서관 앞 견학","Tour outside Central Library")),cnt("met",10,L("재학생 10명과 더 대화","Talk with 10 more students")),dd("su",L("학생회관 기념품점에서 과잠 구경","Check varsity jackets at Student Center shop"),30,L("내년에는 이 옷을 입고 캠퍼스를 걸을 것이다.","Next year you'll walk campus wearing this."))],
      n3:L("내일의 관악 수석","Tomorrow's Top Freshman"),t3:L("꿈을 이룬 예비생","Dream Realized"),p3:{luck:0.05,xp:0.02},o3:{fx:"fxstar"},
      q3:[cnt("walk",12000,L("캠퍼스 12km 답사","Walk 12km exploring campus")),go("kyu",L("규장각에서 학문의 꿈 다지기","Pledge your dream at Kyujanggak")),dd("admin",L("행정관 입학 안내처 방문","Visit Admissions desk at Admin Building"),30,L("안내 책자 마지막 장에 내 이름을 적어 두었다.","Wrote your name on the last page of the admissions brochure."))]},
    {id:"tourer",n1:L("캠퍼스 탐험가","Campus Sightseer"),t1:L("관악 포토 투어러","Gwanak Photo Tourer"),d1:L("캠퍼스의 모든 명소를 발로 누빈다","Cover every campus landmark on foot"),
      p1:{sta:0.08,luck:0.02},pd1:L("체력 소모 −8%, 사건 운 +2%","Stamina use −8%, event luck +2%"),cap:{STA:3},
      act:actOut(L("📸 명소 인증샷 남기기 (25분)","📸 Snap landmark selfie (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,10,"explore","spec:tourer",{xp:35,rep:1,why:L("명소 투어","Landmark tour")},L("인생 샷 한 장을 건졌다! 인맥 +1, 체력 +10","Captured a keeper shot! +1 connection, +10 stamina")),
      q1:[cnt("walk",2500,L("캠퍼스 2.5km 걷기","Walk 2.5km around campus")),go("jaha",L("자하연 인증샷","Photo at Jahayeon"))],
      n2:L("관악 완주 여행자","Full-Campus Traveler"),t2:L("발 빠른 탐험가","Swift Sightseer"),p2:{sta:0.06},o1:{neck:"camera"},o2:{back:"bag"},
      q2:[cnt("walk",8000,L("8km 더 탐방","Explore 8km more")),go("budle",L("버들골 잔디밭 기념 촬영","Photo on Budeulgol lawn")),go("yaksu",L("관악산 약수정 올라 보기","Climb to Yaksujeong spring"))],
      n3:L("관악 100경 수집가","Collector of 100 Gwanak Views"),t3:L("최고의 방문객","Ultimate Visitor"),p3:{sta:0.06,luck:0.03},o3:{fx:"fxheart"},
      q3:[cnt("walk",16000,L("16km 더 탐방","Explore 16km more")),go("top",L("능선 최고 지점 전망","View from highest ridge")),go("gate",L("정문에서 투어 앨범 완성","Complete tour album at Main Gate"))]}
  ]);

  /* 7. 동네 주민 (resident) */
  add("resident",[
    {id:"stroll",n1:L("산책 마니아","Walk Enthusiast"),t1:L("아침 산책가","Morning Stroller"),d1:L("캠퍼스 산책로와 산길을 내 집 정원처럼","Walk campus paths and trails like your backyard"),
      p1:{sta:0.08,climb:0.15},pd1:L("체력 소모 −8%, 오르막 기록 +15%","Stamina use −8%, ascent record +15%"),cap:{STA:3},
      act:actOut(L("🐕 상쾌한 아침 산책 (30분)","🐕 Fresh morning stroll (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,15,"explore","spec:stroll",{xp:30,why:L("산책","Walk")},L("강아지가 꼬리를 흔들며 앞장선다. 체력 +15","Your pup wags its tail and leads the way. +15 stamina")),
      q1:[cnt("walk",3000,L("산책 3km","Walk 3km")),go("budle",L("버들골 아침 산책","Morning walk at Budeulgol"))],
      n2:L("관악 산책 마스터","Gwanak Walk Master"),t2:L("동네 건강왕","Neighborhood Fitness Star"),p2:{climb:0.15},o1:{fit:"track"},o2:{hat:"cap"},
      q2:[cnt("walk",10000,L("산책 10km 더","Walk 10km more")),cnt("climb",250,L("오르막 250m","Climb 250m")),go("yaksu",L("약수정 아침 물 한 잔","Morning spring water at Yaksujeong"))],
      n3:L("관악산 산책의 전설","Legend of Gwanak Walks"),t3:L("사계절 산책인","Four-Season Stroller"),p3:{sta:0.06,climb:0.15},o3:{fx:"fxleaf"},
      q3:[cnt("walk",20000,L("산책 20km 더","Walk 20km more")),go("top",L("능선 산책 완주","Complete ridge walk")),go("jaha",L("자하연 그늘에서 마무리","Rest in Jahayeon shade"))]},
    {id:"neighbor",n1:L("이웃 반장","Neighborhood Captain"),t1:L("관악 좋은 이웃","Good Gwanak Neighbor"),d1:L("학교와 동네를 잇는 따뜻한 인사","Warm greetings linking campus and town"),
      p1:{met:1,luck:0.03},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +3%","+1 connection per new person, event luck +3%"),cap:{CHA:3},
      act:actOut(L("👋 동네 인사 나누기 (30분)","👋 Greet campus neighbors (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"social","spec:neighbor",{xp:30,rep:3,why:L("이웃 인사","Neighbor greeting")},L("학생도 교수님도 반갑게 인사를 건넨다. 인맥 +3","Students and professors alike greet you warmly. +3 connections")),
      q1:[cnt("met",5,L("이웃 5명과 인사","Greet 5 neighbors")),go("jaha",L("자하연 벤치 담소","Chat on a Jahayeon bench"))],
      n2:L("대학동 반장님","Daehak-dong Captain"),t2:L("정겨운 이웃","Warm Neighbor"),p2:{luck:0.04},o1:{hand:"coffee"},o2:{neck:"scarf"},
      q2:[cnt("met",12,L("이웃 12명 더","12 more neighbors")),go("gate",L("정문 앞 동네 장터 들르기","Visit market by Main Gate")),dd("su",L("학생회관에서 지역 상생 간담회","Town-gown chat at Student Center"),40,L("담장 없는 캠퍼스의 좋은 아이디어 셋이 모였다.","Three great ideas gathered for the wall-free campus."))],
      n3:L("관악 명예 동네 어른","Honorary Neighborhood Elder"),t3:L("관악의 품","Heart of the Neighborhood"),p3:{met:1,luck:0.04},o3:{neck:"medal"},
      q3:[cnt("met",20,L("이웃 20명 더","20 more neighbors")),go("budle",L("버들골 이웃 소풍","Neighborhood picnic at Budeulgol")),dd("admin",L("행정관 지역 협력상 수상","Receive community award at Admin Building"),40,L("학생들과 이웃들이 함께 박수를 보냈다.","Students and neighbors applauded together."))]}
  ]);

  /* 8. 풍수지리가 (pungsu) */
  add("pungsu",[
    {id:"vein",n1:L("지맥 연구파","Ley-Line Scholar"),t1:L("관악 지관","Gwanak Geomancer"),d1:L("산과 물의 흐름을 정밀하게 읽는다","Read the flow of mountain and water with precision"),
      p1:{luck:0.05,climb:0.1},pd1:L("사건 운 +5%, 오르막 기록 +10%","Event luck +5%, ascent record +10%"),cap:{INT:3},
      act:actOut(L("🧭 패철로 지맥 측정 (30분)","🧭 Measure ley lines with compass (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,5,"explore","spec:vein",{xp:35,rep:2,why:L("지맥 측정","Geomancy reading")},L("금수목토화 오행의 균형이 선명히 잡혔다. 인맥 +2","The five-element balance came into crisp focus. +2 connections")),
      q1:[go("gate",L("정문(金) 기운 측정","Measure Main Gate (Metal) energy")),go("jaha",L("자하연(水) 물길 확인","Check Jahayeon (Water) flow"))],
      n2:L("관악 대지관 후보","Grand Geomancer Candidate"),t2:L("지맥의 눈","Eye of the Ley Lines"),p2:{luck:0.04},o1:{hand:"book"},o2:{neck:"scarf"},
      q2:[cnt("climb",350,L("산맥 답사 오르막 350m","Survey 350m ascent")),go("jaun",L("자운암 화기(火氣) 살피기","Inspect Fire energy at Jaunam")),dd("kyu",L("규장각에서 옛 산수 지도 대조","Compare old geomancy maps at Kyujanggak"),45,L("수백 년 전 지도의 능선과 지금의 길목이 일치했다.","The centuries-old map aligns with today's paths."))],
      n3:L("관악 대지관","Grand Geomancer of Gwanak"),t3:L("산과 물을 잇는 이","Binder of Mountain and Water"),p3:{luck:0.05,climb:0.15},o3:{fx:"halo"},
      q3:[cnt("climb",700,L("능선 오르막 700m 더","700m more ridge ascent")),go("top",L("능선 정상에서 오행 봉인","Seal the five elements on the summit")),go("budle",L("버들골(土)에서 기운 마무리","Ground the energy at Budeulgol"))]},
    {id:"harmony",n1:L("온기 수호파","Warmth Keeper"),t1:L("사람 기운 지관","Warmth Geomancer"),d1:L("여섯 번째 기운인 사람의 온기를 살핀다","Tend the sixth energy: the warmth of people"),
      p1:{met:1,luck:0.04},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +4%","+1 connection per new person, event luck +4%"),cap:{LUK:3},
      act:actOut(L("🔥 명당 자리 복덕 나누기 (30분)","🔥 Share auspicious-spot blessings (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,10,"social","spec:harmony",{xp:30,rep:3,why:L("명당 나눔","Blessing")},L("지나가던 학생에게 '오늘 좋은 일 있을 상'이라 덕담을 건넸다. 인맥 +3","Shared a kind fortune with a passerby. +3 connections")),
      q1:[cnt("met",5,L("5명에게 명당 덕담","Share blessings with 5 people")),go("budle",L("버들골 온기 느끼기","Feel the warmth of Budeulgol"))],
      n2:L("관악 복덕 대사","Gwanak Harmony Master"),t2:L("온기의 수호자","Keeper of Warmth"),p2:{luck:0.04},o1:{hat:"cap"},o2:{hand:"coffee"},
      q2:[cnt("met",12,L("12명에게 더 덕담","Bless 12 more people")),go("jaha",L("자하연 물가 조화 기원","Wish harmony by Jahayeon")),dd("lib",L("중앙도서관 등불 기운 살피기","Read the lamp energy at Central Library"),40,L("밤낮으로 켜진 불빛에 따뜻한 기운이 머문다.","Warmth lingers in the lights burning day and night."))],
      n3:L("관악 육기(六氣) 도사","Master of Six Energies"),t3:L("온기를 채우는 이","Filler of Warmth"),p3:{luck:0.05,met:1},o3:{fx:"fxheart"},
      q3:[cnt("met",20,L("20명에게 더 덕담","Bless 20 more people")),go("yaksu",L("약수정 물과 사람 기운 잇기","Link spring and people at Yaksujeong")),go("gate",L("정문에서 캠퍼스 축원","Bless the campus at Main Gate"))]}
  ]);

  /* 9. 캠퍼스 고양이 (cat) — 100% 야외 */
  add("cat",[
    {id:"sunnap",n1:L("햇살 낮잠파","Sunbeam Napper"),t1:L("햇살 감별냥","Sunbeam Connoisseur"),d1:L("가장 따뜻한 돌담과 잔디를 안다","Know the warmest stone walls and lawns"),
      p1:{sta:0.1,luck:0.03},pd1:L("체력 소모 −10%, 사건 운 +3%","Stamina use −10%, event luck +3%"),cap:{LUK:3},
      act:actOut(L("☀️ 양지바른 곳 식빵 굽기 (30분)","☀️ Loaf in a sunny spot (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,25,"explore","spec:sunnap",{xp:30,why:L("낮잠","Sun nap")},L("따뜻한 햇살 아래 식빵 자세 완성! 체력 +25","Perfect sunny cat-loaf! +25 stamina")),
      q1:[go("jaha",L("자하연 돌담 햇살 체크","Check sunlight on Jahayeon wall")),cnt("walk",1500,L("산책 1.5km","Stroll 1.5km"))],
      n2:L("관악 명당 낮잠냥","Gwanak Prime-Spot Cat"),t2:L("황금 식빵냥","Golden Loaf Cat"),p2:{luck:0.04},o1:{},o2:{},
      q2:[cnt("walk",5000,L("산책 5km 더","Stroll 5km more")),go("budle",L("버들골 잔디 볕 쬐기","Sunbathe on Budeulgol lawn")),go("lib",L("중앙도서관 앞 계단 낮잠","Nap on Central Library steps"))],
      n3:L("태양을 품은 대장냥","Sun-Crowned Boss Cat"),t3:L("관악 햇살의 주인","Lord of Gwanak Sunbeams"),p3:{sta:0.06,luck:0.04},o3:{},
      q3:[cnt("walk",10000,L("산책 10km 더","Stroll 10km more")),go("yaksu",L("약수정 바위 위 오후 낮잠","Afternoon nap on Yaksujeong rock")),go("jaha",L("자하연 최고 명당 차지","Claim top sunny spot at Jahayeon"))]},
    {id:"bossmeow",n1:L("영역 대장파","Turf Boss Cat"),t1:L("골목 순찰냥","Patrol Cat"),d1:L("캠퍼스 구석구석 영역을 순찰한다","Patrol every corner of your campus turf"),
      p1:{luck:0.04,climb:0.12},pd1:L("사건 운 +4%, 오르막 기록 +12%","Event luck +4%, ascent record +12%"),cap:{STA:3},
      act:actOut(L("🐾 영역 발도장 순찰 (25분)","🐾 Patrol turf pawprints (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,10,"explore","spec:bossmeow",{xp:35,rep:2,why:L("영역 순찰","Turf patrol")},L("학생들이 귀엽다며 츄르를 흔들었다! 인맥 +2","Students waved treats in delight! +2 connections")),
      q1:[go("su",L("학생회관 앞 순찰","Patrol outside Student Center")),go("budle",L("버들골 영역 확인","Check Budeulgol turf"))],
      n2:L("관악 영역 대장냥","Gwanak Turf Boss"),t2:L("치즈의 라이벌","Rival of Cheese"),p2:{sta:0.06},o1:{},o2:{},
      q2:[cnt("walk",6000,L("영역 순찰 6km","Patrol 6km")),go("dorm",L("관악사 앞 급식소 확인","Check feeding station by Gwanaksa")),go("gate",L("정문 앞까지 영역 확장","Expand turf to Main Gate"))],
      n3:L("관악 구역 총대장냥","Supreme Boss Cat of Gwanak"),t3:L("관악의 고양이 왕","Cat King of Gwanak"),p3:{luck:0.05,sta:0.05},o3:{},
      q3:[cnt("walk",12000,L("영역 순찰 12km 더","Patrol 12km more")),go("eng",L("공대 언덕 정복","Conquer Engineering Hill")),go("jaha",L("자하연 고양이 회의 주재","Chair the Jahayeon cat council"))]}
  ]);

  /* 10. 자하연 오리 (duck) — 100% 야외 */
  add("duck",[
    {id:"pondleader",n1:L("연못 대장파","Pond Captain"),t1:L("자하연 물결 대장","Ripple Captain"),d1:L("자하연의 평화와 물결을 지킨다","Guard the peace and ripples of Jahayeon"),
      p1:{sta:0.08,luck:0.03},pd1:L("체력 소모 −8%, 사건 운 +3%","Stamina use −8%, event luck +3%"),cap:{STA:3},
      act:actOut(L("🦆 자하연 우아한 헤엄 (25분)","🦆 Graceful swim at Jahayeon (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,20,"explore","spec:pondleader",{xp:35,rep:1,why:L("연못 헤엄","Pond swim")},L("물결 위로 완벽한 V자 항적을 그렸다! 체력 +20, 인맥 +1","Drew a perfect V-shaped wake across the water! +20 stamina, +1 connection")),
      q1:[go("jaha",L("자하연 물가 점검","Inspect Jahayeon water's edge")),cnt("walk",1500,L("뒤뚱 산책 1.5km","Waddle 1.5km"))],
      n2:L("자하연 연못 지배자","Ruler of Jahayeon Pond"),t2:L("황금 물갈퀴","Golden Webbed Feet"),p2:{luck:0.04},o1:{},o2:{},
      q2:[cnt("walk",5000,L("산책 5km 더","Waddle 5km more")),go("budle",L("버들골 잔디 소풍","Lawn picnic at Budeulgol")),go("jaha",L("자하연 잉어와 인사","Greet the carp at Jahayeon"))],
      n3:L("자하연의 수호 오리","Guardian Duck of Jahayeon"),t3:L("연못의 전설 꽥","Legend of the Pond"),p3:{sta:0.06,luck:0.04},o3:{},
      q3:[cnt("walk",10000,L("산책 10km 더","Waddle 10km more")),go("eng",L("302동 로봇 오리 친구 방문","Visit robot duck friends at Bldg 302")),go("jaha",L("자하연 평화 대행진","Peace parade at Jahayeon"))]},
    {id:"parade",n1:L("행진 가이드파","Parade Leader"),t1:L("일렬 횡단 대장","Single-File Captain"),d1:L("아기 오리들을 이끌고 캠퍼스를 행진한다","Lead ducklings in a parade across campus"),
      p1:{luck:0.04,met:1},pd1:L("사건 운 +4%, 새 얼굴마다 인맥 +1","Event luck +4%, +1 connection per new person"),cap:{CHA:3},
      act:actOut(L("🐣 꽥꽥 일렬 행진 (25분)","🐣 Quack single-file parade (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,12,"social","spec:parade",{xp:35,rep:2,why:L("오리 행진","Duck parade")},L("셔틀도 멈춰 서서 박수를 쳤다! 인맥 +2","Even the shuttle stopped and cheered! +2 connections")),
      q1:[go("su",L("학생회관 앞 행진","Parade past Student Center")),go("jaha",L("자하연으로 귀환","Return to Jahayeon"))],
      n2:L("관악 행진 총대장","Gwanak Parade Marshal"),t2:L("도로의 신사 오리","Gentleman of the Crosswalk"),p2:{luck:0.04},o1:{},o2:{},
      q2:[cnt("walk",6000,L("행진 6km","Parade 6km")),go("lib",L("중앙도서관 앞 통과","March past Central Library")),go("gate",L("정문까지 원정 행진","Expedition march to Main Gate"))],
      n3:L("관악 명예 행진 대장","Honorary Parade Captain"),t3:L("모두가 길 비켜주는 꽥","The Quack Everyone Yields To"),p3:{luck:0.05,met:1},o3:{},
      q3:[cnt("walk",12000,L("행진 12km 더","Parade 12km more")),go("budle",L("버들골 대행진","Grand parade on Budeulgol")),go("jaha",L("자하연에서 깃털 세우기","Fluff feathers proudly at Jahayeon"))]}
  ]);

  /* 11. 학군 사관후보생 (rotc) */
  add("rotc",[
    {id:"tactics",n1:L("전술 지휘파","Tactical Command"),t1:L("야전 후보생","Field Cadet"),d1:L("강인한 체력과 지형 판단으로 이끈다","Lead with grit and terrain mastery"),
      p1:{sta:0.08,climb:0.15},pd1:L("체력 소모 −8%, 오르막 기록 +15%","Stamina use −8%, ascent record +15%"),cap:{STA:3},
      act:actOut(L("🏃 아침 구보와 지형 숙달 (30분)","🏃 Morning run & terrain drill (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,-6,"explore","spec:tactics",{xp:40,why:L("체력 단련","PT")},L("숨이 턱까지 찼지만 동기들과 끝까지 완주했다!","Breath ragged, finished strong with your classmates!")),
      q1:[go("rotc",L("66동 학군단 점호","Roll call at Bldg 66")),cnt("walk",2500,L("구보 2.5km","Run 2.5km"))],
      n2:L("대대장 후보생","Battalion Commander Cadet"),t2:L("능선의 선봉","Ridge Vanguard"),p2:{sta:0.06},o1:{hat:"cap"},o2:{neck:"whistle"},
      q2:[cnt("climb",400,L("산악 행군 400m","Mountain march 400m")),go("camp",L("제4야영장 야외 전술 점검","Field check at Campsite 4")),dd("rotc",L("66동에서 작전 지형도 작성","Draft terrain map at Bldg 66"),45,L("능선과 우회로가 한 장에 정확히 담겼다.","Every ridge and bypass mapped accurately."))],
      n3:L("관악 최정예 소위","Elite Commissioned Officer"),t3:L("관악의 선봉장","Vanguard of Gwanak"),p3:{sta:0.06,climb:0.15},o3:{neck:"medal"},
      q3:[cnt("climb",800,L("산악 행군 800m 더","800m more mountain march")),go("top",L("능선 정상 완주","Summit ridge completion")),dd("rotc",L("66동 임관 종합 사열","Final commissioning review at Bldg 66"),60,L("완벽한 제식으로 4년 훈련을 마무리했다.","Wrapped four years of training with crisp precision."))]},
    {id:"honor",n1:L("의장 리더파","Honor Leadership"),t1:L("모범 후보생","Model Cadet"),d1:L("학업과 리더십을 함께 세운다","Stand tall in both studies and leadership"),
      p1:{study:0.08,met:1},pd1:L("공부 인정 +8%, 새 얼굴마다 인맥 +1","Study credit +8%, +1 connection per new person"),cap:{CHA:3},
      act:actBld(L("🎖️ 후보생 리더십 세미나 (40분)","🎖️ Cadet leadership seminar (40 min)"),L("66동 학군단","ROTC (Bldg 66)"),b=>b===T(()=>PX.tgP.rotc(),null),40,5,"social","spec:honor",{xp:35,rep:3,why:L("리더십","Leadership")},L("후배 후보생들과 전공과 훈련 병행 비법을 나눴다. 인맥 +3","Shared study-training balance tips with juniors. +3 connections")),
      q1:[cnt("study",60,L("전공 공부 60분","60 min major study")),dd("rotc",L("66동 의장 예행연습","Honor guard drill at Bldg 66"),30,L("동기들과 발소리가 하나로 맞았다.","Your footsteps locked in as one."))],
      n2:L("명예 위원장 후보생","Honor Council Cadet"),t2:L("발을 맞추는 리더","Leader in Step"),p2:{study:0.08},o1:{neck:"lanyard"},o2:{fit:"blazer"},
      q2:[cnt("study",240,L("전공 공부 240분 더","240 min more study")),go("gate",L("정문 행사 의장 지원","Honor guard at Main Gate")),dd("admin",L("행정관 학교 기념식 의전 협의","Coordinate ceremony at Admin Building"),40,L("깔끔한 동선으로 행사가 빛났다.","Crisp choreography made the ceremony shine."))],
      n3:L("관악 명예 장교","Honored Officer of Gwanak"),t3:L("관악의 품격","Dignity of Gwanak"),p3:{study:0.08,met:1},o3:{fx:"fxstar"},
      q3:[cnt("met",15,L("새 얼굴 15명 격려","Encourage 15 new faces")),go("budle",L("버들골 동기 화합 모임","Classmate fellowship at Budeulgol")),dd("rotc",L("66동 후배 기수 인계식","Handover ceremony at Bldg 66"),50,L("후배들의 눈빛에서 4년 전의 내가 보였다.","Saw your younger self in the juniors' eyes."))]}
  ]);

  /* 12. 캠퍼스 고양이 집사 (butler) */
  add("butler",[
    {id:"feeder",n1:L("급식소 장인","Feeding Station Pro"),t1:L("든든한 급식 집사","Dependable Feeder"),d1:L("비 오는 날에도 그릇을 비우지 않는다","Never let a bowl go empty, rain or shine"),
      p1:{sta:0.08,luck:0.03},pd1:L("체력 소모 −8%, 사건 운 +3%","Stamina use −8%, event luck +3%"),cap:{STA:3},
      act:actOut(L("🥫 급식소 순회 보급 (30분)","🥫 Restock feeding stations (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"social","spec:feeder",{xp:35,rep:2,why:L("급식소 돌봄","Cat feeding")},L("물그릇과 사료통을 반짝이게 닦아 채웠다. 인맥 +2","Scrubbed and refilled water and kibble bowls. +2 connections")),
      q1:[go("jaha",L("자하연 급식소 점검","Check Jahayeon station")),cnt("walk",2000,L("급식소 순회 2km","Walk 2km on rounds"))],
      n2:L("관악 급식소 총괄","Gwanak Station Coordinator"),t2:L("그릇 채우는 손","Bowl-Filling Hands"),p2:{luck:0.04},o1:{back:"bag"},o2:{hand:"shopbag"},
      q2:[cnt("walk",7000,L("순회 7km 더","7km more rounds")),go("budle",L("버들골 겨울집 보수","Repair Budeulgol winter shelter")),dd("su",L("학생회관에서 사료 공동 구매 정리","Organize kibble group-buy at Student Center"),30,L("한 달치 사료가 넉넉히 모였다.","A full month's kibble secured."))],
      n3:L("아홉 꼬리의 수호 집사","Guardian Carer of Nine Tails"),t3:L("고양이들의 가족","Family to the Cats"),p3:{sta:0.06,luck:0.04},o3:{fx:"fxheart"},
      q3:[cnt("walk",14000,L("순회 14km 더","14km more rounds")),go("dorm",L("관악사 급식소 신설 점검","Inspect new Gwanaksa station")),go("jaha",L("자하연 고양이 전원 점호","Full cat roll call at Jahayeon"))]},
    {id:"catcare",n1:L("건강 돌봄파","Feline Health Carer"),t1:L("다정한 관찰 집사","Gentle Observer"),d1:L("멀리서도 고양이 컨디션을 알아본다","Read every cat's health from afar"),
      p1:{met:1,luck:0.04},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +4%","+1 connection per new person, event luck +4%"),cap:{CHA:3},
      act:actOut(L("😌 느린 눈 깜빡임 캠페인 (25분)","😌 Slow-blink awareness walk (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,10,"social","spec:catcare",{xp:35,rep:3,why:L("고양이 보호","Cat care")},L("지나가던 학생들에게 '사람 음식 금지'를 다정히 알렸다. 인맥 +3","Gently shared 'no human food' tips with passersby. +3 connections")),
      q1:[cnt("met",5,L("5명에게 올바른 돌봄 안내","Share care tips with 5 people")),go("jaha",L("자하연 고양이 건강 살피기","Check cats' health at Jahayeon"))],
      n2:L("캠퍼스 고양이 집사 대표","Campus Cat-Carer Rep"),t2:L("느린 깜빡임","Slow Blink"),p2:{luck:0.04},o1:{neck:"scarf"},o2:{hand:"coffee"},
      q2:[cnt("met",12,L("12명에게 더 안내","Inform 12 more people")),go("budle",L("버들골 쉼터 위생 점검","Check Budeulgol shelter hygiene")),dd("su",L("학생회관 게시판에 고양이 안내문 부착","Post cat-care guide at Student Center"),30,L("안내문 옆에 응원 포스트잇이 열 장 붙었다.","Ten cheering sticky notes appeared beside your guide."))],
      n3:L("관악 공존의 집사","Carer of Coexistence"),t3:L("고양이가 믿는 사람","Trusted by Cats"),p3:{met:1,luck:0.05},o3:{neck:"medal"},
      q3:[cnt("met",20,L("20명에게 더 안내","Inform 20 more people")),go("lib",L("중앙도서관 앞 고양이 쉼터 확인","Check shelter by Central Library")),dd("admin",L("행정관과 캠퍼스 동물 공존 협의","Coexistence meeting at Admin Building"),45,L("캠퍼스 공식 고양이 급식소 표지판이 승인됐다.","Official campus cat-station signs were approved."))]}
  ]);

  /* 13. 도서관 사서 (librarian) */
  add("librarian",[
    {id:"catalog",n1:L("서가 분류 장인","Stacks Master"),t1:L("청구기호 달인","Call-Number Ace"),d1:L("수십만 권 가운데 한 권을 눈 감고 찾는다","Find one volume in a hundred thousand by heart"),
      p1:{study:0.12,sta:0.05},pd1:L("공부 인정 +12%, 체력 소모 −5%","Study credit +12%, stamina use −5%"),cap:{INT:3},
      act:actBld(L("📚 북트럭 쾌속 배가 (40분)","📚 Express book-cart reshelving (40 min)"),L("중앙도서관","Central Library"),inLib,40,-5,"work","spec:catalog",{xp:40,money:6000,why:L("서가 정리","Reshelving")},L("반납함 세 대 분량을 청구기호 순으로 완벽히 꽂았다! +6,000원","Reshelved three full return carts in exact order! +6,000 won")),
      q1:[cnt("study",60,L("자료 분류 검토 60분","60 min catalog review")),dd("lib",L("중앙도서관 반납 서가 정리","Organize return stacks at Central Library"),40,L("빈틈없이 정렬된 책등이 반듯한 선을 이뤘다.","Every spine lined up in a crisp straight row."))],
      n2:L("중앙도서관 수석 사서","Head Stacks Librarian"),t2:L("서가 위의 나침반","Compass of the Stacks"),p2:{study:0.1},o1:{face:"roundglass"},o2:{hand:"book"},
      q2:[cnt("study",240,L("자료 연구 240분 더","240 min more study")),go("kyu",L("규장각 목록 체계 견학","Study Kyujanggak catalog system")),dd("lib",L("중앙도서관 열람실 자리 순환 정리","Clear reading-room seats at Central Library"),50,L("시험 기간 빈자리 스무 개가 학생들에게 돌아갔다.","Returned twenty occupied-by-bag seats to students."))],
      n3:L("관악 지식의 수호자","Guardian of Gwanak Knowledge"),t3:L("걸어 다니는 분류표","Walking Dewey Decimal"),p3:{study:0.12,xp:0.02},o3:{fx:"fxbook"},
      q3:[cnt("study",500,L("자료 연구 500분 더","500 min more study")),go("admin",L("행정관 도서관 예산 협의","Library budget review at Admin Building")),dd("lib",L("중앙도서관 신관 서가 배치 총괄","Oversee new-wing stack layout at Central Library"),60,L("누구나 3분 안에 원하는 책을 찾는 서가가 완성됐다.","A layout where anyone finds their book in 3 minutes."))]},
    {id:"archive",n1:L("고문헌 학예파","Rare-Book Archivist"),t1:L("옛 책의 지킴이","Keeper of Old Books"),d1:L("규장각의 오래된 종이 숨결을 보존한다","Preserve the breath of old paper at Kyujanggak"),
      p1:{luck:0.04,study:0.08},pd1:L("사건 운 +4%, 공부 인정 +8%","Event luck +4%, study credit +8%"),cap:{LUK:3},
      act:actBld(L("📜 고문헌 온습도 점검 (40분)","📜 Rare-book climate check (40 min)"),L("규장각 또는 도서관","Kyujanggak or Library"),b=>inLib(b)||isBld(103)(b),40,5,"work","spec:archive",{xp:35,rep:2,why:L("고문헌 보존","Archive care")},L("습기 먹은 장정 한 권을 제때 손질했다. 인맥 +2","Restored a damp binding just in time. +2 connections")),
      q1:[go("kyu",L("규장각 수장고 점검","Inspect Kyujanggak archive")),dd("lib",L("중앙도서관 희귀본 목록 대조","Verify rare-book list at Central Library"),40,L("오래된 필사본 한 권의 출처를 새로 밝혔다.","Traced the provenance of an old manuscript."))],
      n2:L("규장각 전임 학예사","Kyujanggak Curator"),t2:L("종이 위의 시간 여행자","Time-Traveler in Ink"),p2:{luck:0.04},o1:{neck:"lanyard"},o2:{hand:"folder"},
      q2:[cnt("met",10,L("방문자 10명 자료 안내","Guide 10 visitors")),go("kyu",L("규장각 전시실 습도 점검","Check Kyujanggak gallery humidity")),dd("kyu",L("규장각 특별전 해제 작성","Write exhibit notes at Kyujanggak"),50,L("관람객들이 해설판 앞에서 한참을 머물렀다.","Visitors lingered over your exhibit notes."))],
      n3:L("관악 기록 문화의 거장","Master of Gwanak Archives"),t3:L("천 년을 잇는 사서","Librarian Across Centuries"),p3:{luck:0.05,study:0.08},o3:{fx:"fxstar"},
      q3:[cnt("study",400,L("고문헌 판독 400분","400 min rare-book study")),go("lib",L("중앙도서관 지하 보존 서고 점검","Inspect underground stacks at Central Library")),dd("kyu",L("규장각 백년 기록전 개막","Open Century Archive Exhibit at Kyujanggak"),60,L("캠퍼스 백 년의 기록이 빛 속에 펼쳐졌다.","A century of campus records shone in the gallery."))]}
  ]);

  /* 14. 관악산 다람쥐 (squirrel) — 100% 야외 */
  add("squirrel",[
    {id:"hoarder",n1:L("도토리 저장파","Acorn Hoarder"),t1:L("볼주머니 장인","Cheek-Pouch Master"),d1:L("겨울을 버틸 비밀 굴을 누구보다 잘 숨긴다","Hide winter caches better than anyone"),
      p1:{luck:0.05,sta:0.06},pd1:L("사건 운 +5%, 체력 소모 −6%","Event luck +5%, stamina use −6%"),cap:{LUK:3},
      act:actOut(L("🌰 비상 도토리 굴 확인 (20분)","🌰 Check secret acorn cache (20 min)"),L("바깥 아무 곳","Anywhere outdoors"),20,20,"explore","spec:hoarder",{xp:35,why:L("도토리 확인","Acorn check")},L("숨겨 둔 황금 도토리 세 알을 다시 찾았다! 체력 +20","Rediscovered three hidden golden acorns! +20 stamina")),
      q1:[go("jaun",L("자운암 참나무 숲 탐색","Forage oak woods below Jaunam")),cnt("walk",1500,L("숲길 1.5km 뛰기","Scamper 1.5km"))],
      n2:L("관악산 도토리 은행장","Gwanaksan Acorn Banker"),t2:L("황금 볼주머니","Golden Cheek Pouch"),p2:{luck:0.04},o1:{},o2:{},
      q2:[cnt("climb",300,L("산길 오르막 300m","Climb 300m uphill")),go("yaksu",L("약수정 바위틈 굴 점검","Check rock-crevice cache at Yaksujeong")),go("budle",L("버들골 나무뿌리 저장소","Root cache at Budeulgol"))],
      n3:L("숲의 전설 저장왕","Legendary Forest Hoarder"),t3:L("참나무 숲을 심는 꼬리","Tail That Plants Oaks"),p3:{luck:0.05,sta:0.05},o3:{},
      q3:[cnt("climb",700,L("능선 오르막 700m 더","700m more ascent")),go("camp",L("제4야영장 비밀 굴","Secret cache at Campsite 4")),go("jaun",L("자운암 겨울 준비 완료","Finish winter prep at Jaunam"))]},
    {id:"acrobat",n1:L("능선 곡예파","Ridge Acrobat"),t1:L("바람 꼬리 다람쥐","Wind-Tail Squirrel"),d1:L("바위에서 바위로 날아오르듯 달린다","Leap rock to rock along the mountain ridge"),
      p1:{climb:0.2,sta:0.06},pd1:L("오르막 기록 +20%, 체력 소모 −6%","Ascent record +20%, stamina use −6%"),cap:{STA:3},
      act:actOut(L("🐿️ 나뭇가지 곡예 질주 (20분)","🐿️ Canopy branch dash (20 min)"),L("바깥 아무 곳","Anywhere outdoors"),20,15,"explore","spec:acrobat",{xp:35,why:L("능선 질주","Ridge dash")},L("바위 다섯 개를 한 번에 뛰어넘었다! 체력 +15","Cleared five boulders in a single bound! +15 stamina")),
      q1:[cnt("climb",150,L("오르막 150m","Climb 150m")),go("yaksu",L("약수정 소나무 오르기","Climb Yaksujeong pines"))],
      n2:L("관악산 능선 질주왕","Gwanaksan Ridge Sprinter"),t2:L("날다람쥐급 꼬리","Gliding-Tail Star"),p2:{climb:0.15},o1:{},o2:{},
      q2:[cnt("climb",500,L("오르막 500m 더","500m more ascent")),go("pagoda",L("파고다쉼터 바위 타기","Boulder run at Pagoda Shelter")),go("top",L("능선 최고 지점 도달","Reach highest ridge point"))],
      n3:L("구름 위 다람쥐 대왕","Cloud-Top Squirrel King"),t3:L("관악산의 번개 꼬리","Lightning Tail of Gwanaksan"),p3:{climb:0.2,sta:0.06},o3:{},
      q3:[cnt("climb",1000,L("오르막 1,000m 더","1,000m more ascent")),go("top",L("연주대 방향 능선 질주","Dash across Yeonjudae ridge")),go("jaun",L("자운암 돌담에서 인사","Wave from Jaunam stone wall"))]}
  ]);

  /* 15. 캠퍼스 크리에이터 (creator) */
  add("creator",[
    {id:"vlog",n1:L("일상 브이로그","Campus Vlogger"),t1:L("관악 브이로거","Gwanak Vlogger"),d1:L("캠퍼스의 소소한 하루를 감각적으로 담는다","Capture everyday campus magic with style"),
      p1:{met:1,gig:0.1},pd1:L("새 얼굴마다 인맥 +1, 알바 수입 +10%","+1 connection per new person, pay +10%"),cap:{CHA:3},
      act:actOut(L("🎬 원테이크 쇼츠 촬영 (30분)","🎬 Film a one-take Short (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,5,"social","spec:vlog",{xp:35,money:8000,rep:2,why:L("쇼츠 촬영","Shorts filming")},L("자하연 노을 컷이 알고리즘을 탔다! +8,000원, 인맥 +2","Your Jahayeon sunset clip hit the feed! +8,000 won, +2 connections")),
      q1:[go("gate",L("정문 오프닝 촬영","Film intro at Main Gate")),cnt("met",5,L("허락 구하며 5명 만나기","Ask consent from 5 passersby"))],
      n2:L("관악 인기 유튜버","Popular Gwanak Creator"),t2:L("알고리즘의 벗","Friend of the Algorithm"),p2:{gig:0.1},o1:{hat:"cap"},o2:{neck:"camera"},
      q2:[cnt("met",12,L("12명과 더 소통","Connect with 12 more people")),go("jaha",L("자하연 브이로그 촬영","Film vlog at Jahayeon")),dd("su",L("학생회관 카페에서 컷 편집","Edit footage at Student Center café"),40,L("조회수가 밤새 만 회를 넘겼다.","Views crossed 10K overnight."))],
      n3:L("관악 10만 크리에이터","100K Gwanak Creator"),t3:L("실버 버튼의 주인","Silver-Button Star"),p3:{gig:0.12,met:1},o3:{fx:"fxheart"},
      q3:[cnt("met",20,L("20명과 더 소통","Connect with 20 more people")),go("budle",L("버들골 구독자 번개","Subscriber meetup at Budeulgol")),dd("su",L("학생회관에서 10만 기념 라이브","100K celebration live at Student Center"),50,L("채팅창이 축하 메시지로 가득 찼다!","Live chat overflowed with congratulations!"))]},
    {id:"docu",n1:L("관악 다큐 감독","Gwanak Documentarian"),t1:L("캠퍼스 기록 감독","Campus Film Director"),d1:L("화려함보다 진심을 담아 오래 남을 영상을 만든다","Film honest stories built to last"),
      p1:{luck:0.04,xp:0.02},pd1:L("사건 운 +4%, 경험치 +2%","Event luck +4%, XP +2%"),cap:{INT:3},
      act:actBld(L("🎞️ 다큐멘터리 편집 작업 (45분)","🎞️ Documentary edit session (45 min)"),L("중앙도서관 또는 학생회관","Central Library or Student Center"),b=>inLib(b)||b===G.SU,45,-4,"work","spec:docu",{xp:40,rep:2,why:L("다큐 편집","Docu editing")},L("자막 한 줄까지 다듬어 시사회 본편을 완성했다. 인맥 +2","Polished every subtitle for the screening cut. +2 connections")),
      q1:[go("budle",L("버들골 계절 풍경 채집","Gather seasonal B-roll at Budeulgol")),dd("lib",L("중앙도서관에서 구성안 작성","Write treatment at Central Library"),40,L("세 장짜리 다큐 기획안이 또렷해졌다.","Your three-page treatment came into sharp focus."))],
      n2:L("독립 다큐 연출가","Indie Docu Director"),t2:L("진심의 프레임","Frame of Sincerity"),p2:{luck:0.04},o1:{face:"roundglass"},o2:{hand:"laptop"},
      q2:[cnt("walk",8000,L("현장 답사 8km","Scout 8km on foot")),go("jaun",L("자운암 새벽 풍경 촬영","Film dawn scenery at Jaunam")),dd("su",L("학생회관 소극장 시사회","Mini-theater premiere at Student Center"),60,L("엔딩 크레딧이 올라갈 때 박수가 길었다.","Applause lingered through the end credits."))],
      n3:L("관악 영화제 대상 감독","Gwanak Film Festival Laureate"),t3:L("캠퍼스를 담은 거장","Auteur of Gwanak"),p3:{luck:0.05,xp:0.02},o3:{fx:"fxstar"},
      q3:[cnt("walk",15000,L("답사 15km 더","Scout 15km more")),go("top",L("능선 타임랩스 촬영","Film ridge timelapse")),dd("admin",L("행정관 학교 아카이브 영상 기증","Donate film to Admin Building archive"),40,L("당신의 다큐가 캠퍼스 영구 보존 영상에 올랐다.","Your film entered the permanent campus archive."))]}
  ]);

  /* 16~29: 나머지 14개 신분 (clicker, clubpres, gardener, catphoto, stargazer, menuchef, tourguide, tutor, reporter, cheer, lostfound, busker, yaksuman, president) */
  add("clicker",[
    {id:"sniper",n1:L("정각 저격수","On-the-Hour Sniper"),t1:L("0.1초의 손가락","0.1-Second Fingers"),d1:L("매크로 없이 서버 시계와 하나가 된다","Sync with the server clock by hand alone"),
      p1:{luck:0.05,study:0.08},pd1:L("사건 운 +5%, 공부 인정 +8%","Event luck +5%, study credit +8%"),cap:{LUK:3},
      act:actBld(L("⌨️ 정각 클릭 영점 훈련 (30분)","⌨️ On-the-hour click drill (30 min)"),L("중앙도서관","Central Library"),inLib,30,-4,"study","spec:sniper",{xp:35,why:L("광클 훈련","Click drill")},L("0.08초 오차로 올클 시뮬레이션 성공!","Simulated clean sweep within 0.08 seconds!")),
      q1:[cnt("drill",3,L("모의 연습 3번","3 mock drills")),dd("lib",L("중앙도서관 PC실 서버 시각 확인","Check server clock at Library PC room"),25,L("핑 3ms! 손끝 감각이 살아났다.","Ping 3ms! Fingertip timing locked in."))],
      n2:L("올클의 전설","Clean-Sweep Legend"),t2:L("서버 시계 마스터","Server Clock Master"),p2:{luck:0.04},o1:{hand:"laptop"},o2:{face:"roundglass"},
      q2:[cnt("study",240,L("도서관 공부 240분","240 min library study")),go("lect",L("1교시 없는 황금 강의실 답사","Scout golden timetable lecture hall")),dd("lib",L("중앙도서관 정정 기간 모의전","Add/drop mock run at Central Library"),40,L("빈자리 하나를 0.2초 만에 낚아챘다.","Snagged the last open seat in 0.2 seconds."))],
      n3:L("수강신청 무패 신화","Undefeated Registration Myth"),t3:L("공정한 손가락의 신","God of Fair Fingers"),p3:{luck:0.05,study:0.08},o3:{fx:"fxstar"},
      q3:[cnt("study",500,L("도서관 공부 500분 더","500 min more study")),go("su",L("학생회관 수강신청 꿀팁 강연","Registration tips talk at Student Center")),dd("lib",L("중앙도서관 명예 올클 기록","Record hall-of-fame sweep at Central Library"),50,L("전 학기 올클이라는 전설이 완성됐다.","A full-degree clean-sweep legend is complete."))]},
    {id:"planner",n1:L("시간표 설계사","Timetable Architect"),t1:L("공강 마법사","Free-Day Wizard"),d1:L("누구에게나 완벽한 공강과 동선을 짜 준다","Craft perfect free days and walking routes for all"),
      p1:{met:1,study:0.08},pd1:L("새 얼굴마다 인맥 +1, 공부 인정 +8%","+1 connection per new person, study credit +8%"),cap:{INT:3},
      act:actBld(L("🗓️ 황금 시간표 상담소 (35분)","🗓️ Golden timetable desk (35 min)"),L("학생회관","Student Center"),b=>b===G.SU,35,6,"social","spec:planner",{xp:35,rep:3,why:L("시간표 상담","Timetable help")},L("금공강과 점심시간을 동시에 지켜냈다! 인맥 +3","Secured Friday off and a real lunch break! +3 connections")),
      q1:[cnt("met",5,L("새내기 5명 상담","Advise 5 freshmen")),dd("su",L("학생회관에서 시간표 조합표 작성","Build timetable guide at Student Center"),30,L("건물 간 이동 시간까지 표에 담았다.","Even walking minutes between buildings mapped out."))],
      n2:L("관악 시간표 장인","Gwanak Timetable Artisan"),t2:L("동선의 마술사","Route Magician"),p2:{study:0.08},o1:{hand:"book"},o2:{neck:"lanyard"},
      q2:[cnt("met",12,L("12명 더 상담","Advise 12 more students")),go("eng",L("공대-인문대 이동 동선 실측","Time the Eng-to-Humanities walk")),dd("su",L("학생회관 수강신청 워크숍","Registration workshop at Student Center"),45,L("참가자 전원 우주공강 탈출 성공!","Every attendee escaped awkward schedule gaps!"))],
      n3:L("관악 학사 설계 거장","Grand Academic Planner"),t3:L("모두의 시간표 멘토","Everyone's Schedule Mentor"),p3:{study:0.08,met:1},o3:{fx:"fxbook"},
      q3:[cnt("met",20,L("20명 더 상담","Advise 20 more students")),go("lib",L("중앙도서관 학습 동선 완성","Finalize library study routing")),dd("admin",L("행정관 수강 안내 개선 제안","Submit course-guide proposal at Admin Building"),40,L("강의실 이동 거리 표시 기능이 채택됐다.","Your walking-distance tag idea was adopted."))]}
  ]);

  add("clubpres",[
    {id:"eventor",n1:L("축제 총괄파","Festival Producer"),t1:L("버들골 연출가","Budeulgol Producer"),d1:L("수십 개 동아리의 무대와 부스를 하나로 엮는다","Unite dozens of clubs into one festival"),
      p1:{luck:0.04,met:1},pd1:L("사건 운 +4%, 새 얼굴마다 인맥 +1","Event luck +4%, +1 connection per new person"),cap:{CHA:3},
      act:actOut(L("🎪 동아리 부스 현장 순시 (30분)","🎪 Tour club fair booths (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"social","spec:eventor",{xp:35,rep:3,why:L("축제 총괄","Festival run")},L("부스마다 응원을 건네며 전기와 동선을 살폈다. 인맥 +3","Cheered every booth while checking power and flow. +3 connections")),
      q1:[go("budle",L("버들골 무대 동선 점검","Inspect Budeulgol stage flow")),dd("su",L("학생회관 축제 기획 회의","Festival planning at Student Center"),40,L("안건 다섯 개가 깔끔히 통과됐다.","Five festival agenda items passed cleanly."))],
      n2:L("관악 연합축제 총감독","Gwanak Union Festival Director"),t2:L("밤을 밝히는 기획자","Night-Lighting Producer"),p2:{luck:0.04},o1:{hand:"megaphone"},o2:{neck:"lanyard"},
      q2:[cnt("met",12,L("동아리원 12명 만나기","Meet 12 club members")),go("budle",L("버들골 리허설 지휘","Direct Budeulgol rehearsal")),dd("admin",L("행정관 안전 행사 승인","Safety approval at Admin Building"),40,L("안전 점검 만점으로 축제 허가가 떨어졌다.","Passed safety check with flying colors."))],
      n3:L("관악 축제의 전설 의장","Legendary Festival Chair"),t3:L("마흔 동아리의 심장","Heart of Forty Clubs"),p3:{luck:0.05,met:1},o3:{fx:"fxheart"},
      q3:[cnt("met",20,L("20명 더 만나기","Meet 20 more members")),go("gate",L("정문 축제 아치 점검","Inspect Main Gate festival arch")),dd("su",L("학생회관 폐막 감사 파티","Closing thank-you party at Student Center"),60,L("모든 동아리 대표들이 기립 박수를 보냈다.","Every club president gave a standing ovation."))]},
    {id:"bridge",n1:L("연합 조율파","Union Mediator"),t1:L("동방 해결사","Club-Room Mediator"),d1:L("예산과 동방 갈등을 공정하게 풀어낸다","Resolve budgets and room allocations fairly"),
      p1:{gig:0.1,sta:0.06},pd1:L("알바 수입 +10%, 체력 소모 −6%","Part-time pay +10%, stamina use −6%"),cap:{INT:3},
      act:actBld(L("📋 연합 예산과 동방 조율 (40분)","📋 Balance union budget & rooms (40 min)"),L("학생회관","Student Center"),b=>b===G.SU,40,4,"work","spec:bridge",{xp:35,money:6000,rep:2,why:L("연합 조율","Union mediation")},L("불만 없이 공정한 배정표를 완성했다! +6,000원, 인맥 +2","Finished a fair allocation with zero complaints! +6,000 won, +2 connections")),
      q1:[cnt("meet",2,L("연합 회의 2회","2 union meetings")),dd("su",L("학생회관 동아리방 현황 조사","Audit club rooms at Student Center"),35,L("공용 연습실 예약표가 한결 투명해졌다.","Shared practice room schedules became transparent."))],
      n2:L("관악 동아리 연합 의장","Gwanak Club Union Chair"),t2:L("공정한 의사봉","Fair Gavel"),p2:{gig:0.1},o1:{hand:"folder"},o2:{fit:"blazer"},
      q2:[cnt("walk",7000,L("캠퍼스 순회 7km","Walk 7km visiting clubs")),go("su",L("학생회관 정기 총회","General assembly at Student Center")),dd("admin",L("행정관 동아리 지원금 협의","Negotiate club grants at Admin Building"),45,L("동아리 활동 지원금이 15% 증액됐다!","Club activity grants increased by 15%!"))],
      n3:L("관악 학생자치의 거장","Master of Campus Autonomy"),t3:L("모두를 잇는 의장","Chair Who Unites All"),p3:{gig:0.1,luck:0.03},o3:{neck:"medal"},
      q3:[cnt("met",18,L("각 동아리 18명 면담","Meet 18 club members")),go("budle",L("버들골 연합 체육대회","Union sports day at Budeulgol")),dd("su",L("학생회관 백서 인계","Hand over union white paper at Student Center"),50,L("다음 의장이 고맙다며 두 손을 잡았다.","The next chair thanked you warmly."))]}
  ]);

  add("gardener",[
    {id:"florist",n1:L("사계절 화단파","Four-Season Florist"),t1:L("꽃길 정원사","Blossom Gardener"),d1:L("봄부터 겨울까지 캠퍼스 화단을 피워 낸다","Keep campus flowerbeds blooming all year"),
      p1:{sta:0.08,luck:0.03},pd1:L("체력 소모 −8%, 사건 운 +3%","Stamina use −8%, event luck +3%"),cap:{STA:3},
      act:actOut(L("🌷 화단 물주기와 가지치기 (30분)","🌷 Water & prune flowerbeds (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,12,"explore","spec:florist",{xp:35,rep:2,why:L("화단 손질","Flowerbed care")},L("꽃봉오리가 햇살을 받아 활짝 폈다. 체력 +12, 인맥 +2","Buds opened wide in the sun. +12 stamina, +2 connections")),
      q1:[go("jaha",L("자하연 화단 손질","Tend Jahayeon flowerbeds")),cnt("walk",2000,L("화단 순회 2km","Walk 2km tending beds"))],
      n2:L("관악 수석 조경사","Chief Campus Landscaper"),t2:L("사계절의 손길","Four-Season Touch"),p2:{sta:0.06},o1:{hat:"hikerhat"},o2:{fx:"fxleaf"},
      q2:[cnt("walk",8000,L("캠퍼스 조경 순회 8km","Walk 8km on rounds")),go("budle",L("버들골 들꽃 씨앗 뿌리기","Sow wildflowers at Budeulgol")),go("gate",L("정문 화단 계절 교체","Refresh Main Gate flowerbeds"))],
      n3:L("관악 꽃길의 장인","Master of Gwanak Blossoms"),t3:L("캠퍼스에 봄을 심는 이","Planter of Spring"),p3:{sta:0.06,luck:0.04},o3:{fx:"fxleaf"},
      q3:[cnt("walk",15000,L("순회 15km 더","15km more rounds")),go("yaksu",L("산자락 야생화 군락 살피기","Inspect foothill wildflower patch")),go("jaha",L("자하연 사계절 정원 완성","Complete four-season garden at Jahayeon"))]},
    {id:"botanist",n1:L("온실 연구파","Greenhouse Botanist"),t1:L("토종 식물 지킴이","Native Plant Keeper"),d1:L("관악산 토종 식물의 씨앗과 생태를 기록한다","Catalog native Gwanaksan flora and seeds"),
      p1:{study:0.1,luck:0.03},pd1:L("공부 인정 +10%, 사건 운 +3%","Study credit +10%, event luck +3%"),cap:{INT:3},
      act:actOut(L("🌱 토종 씨앗 채집과 기록 (35분)","🌱 Collect & log native seeds (35 min)"),L("바깥 아무 곳","Anywhere outdoors"),35,6,"explore","spec:botanist",{xp:35,why:L("식물 기록","Botany log")},L("관악산 자생 식물 세 종의 발아 기록을 남겼다.","Logged germination data for three native Gwanaksan plants.")),
      q1:[cnt("climb",150,L("산길 생태 답사 150m","Survey 150m uphill")),go("jaun",L("자운암 소나무 숲 관찰","Observe pines by Jaunam"))],
      n2:L("관악 수목원 연구원","Gwanak Arboretum Researcher"),t2:L("씨앗의 기록자","Seed Chronicler"),p2:{study:0.08},o1:{hand:"book"},o2:{face:"roundglass"},
      q2:[cnt("climb",450,L("산길 답사 450m 더","450m more trail survey")),go("pagoda",L("파고다쉼터 자생화 기록","Log wildflowers at Pagoda Shelter")),dd("lib",L("중앙도서관에 관악 식물 도감 기증","Donate Gwanak flora guide to Central Library"),40,L("학생들이 식물 이름표를 보며 걸음을 멈춘다.","Students pause to read the new plant labels."))],
      n3:L("관악 생태계의 거장","Master of Gwanak Ecology"),t3:L("숲을 살리는 손","Hands That Heal the Forest"),p3:{study:0.1,luck:0.04},o3:{fx:"fxstar"},
      q3:[cnt("climb",900,L("능선 생태 조사 900m 더","900m more ridge survey")),go("top",L("능선 고산 식물 관찰","Observe ridge-top flora")),dd("admin",L("행정관 캠퍼스 녹지 보전안 제출","Submit green-space conservation plan at Admin Building"),50,L("캠퍼스 보호수 열두 그루가 지정됐다.","Twelve heritage trees were designated on campus."))]}
  ]);

  add("catphoto",[
    {id:"telephoto",n1:L("망원 스냅파","Telephoto Sniper"),t1:L("무음 셔터 작가","Silent-Shutter Artist"),d1:L("고양이를 놀라게 하지 않고 완벽한 찰나를 잡는다","Catch perfect moments without startling a whisker"),
      p1:{luck:0.05,sta:0.05},pd1:L("사건 운 +5%, 체력 소모 −5%","Event luck +5%, stamina use −5%"),cap:{LUK:3},
      act:actOut(L("📷 무음 망원 셔터 출사 (30분)","📷 Silent telephoto shoot (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"explore","spec:telephoto",{xp:35,rep:2,why:L("고양이 출사","Cat photography")},L("하품하는 치즈의 수염 끝 햇살까지 담아냈다! 인맥 +2","Captured sunlight on Cheese's whiskers mid-yawn! +2 connections")),
      q1:[go("jaha",L("자하연 돌담 망원 촬영","Telephoto shoot at Jahayeon")),cnt("walk",2000,L("출사 산책 2km","Photo walk 2km"))],
      n2:L("관악 냥포토 거장","Gwanak Cat-Photo Master"),t2:L("빛을 기다리는 렌즈","Patient Lens"),p2:{luck:0.04},o1:{neck:"camera"},o2:{hat:"cap"},
      q2:[cnt("walk",8000,L("출사 8km 더","8km more photo walks")),go("budle",L("버들골 노을 냥스냅","Sunset cat snap at Budeulgol")),go("lib",L("중앙도서관 계단 햇살 촬영","Library steps sunlight shoot"))],
      n3:L("전설의 고양이 사진가","Legendary Cat Photographer"),t3:L("플래시 없는 거장","Flashless Master"),p3:{luck:0.05,sta:0.05},o3:{fx:"fxstar"},
      q3:[cnt("walk",15000,L("출사 15km 더","15km more photo walks")),go("dorm",L("관악사 새벽 냥스냅","Dawn cat snap at Gwanaksa")),go("jaha",L("자하연 사계절 사진집 완성","Complete four-season cat photobook at Jahayeon"))]},
    {id:"postcard",n1:L("엽서 전시파","Postcard Exhibitor"),t1:L("고양이 엽서 작가","Cat Postcard Artist"),d1:L("사진을 엽서와 전시로 나누어 공존을 알린다","Share photos as postcards to inspire coexistence"),
      p1:{met:1,gig:0.08},pd1:L("새 얼굴마다 인맥 +1, 알바 수입 +8%","+1 connection per new person, pay +8%"),cap:{CHA:3},
      act:actOut(L("📮 고양이 엽서 나눔 (25분)","📮 Share cat postcards (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,8,"social","spec:postcard",{xp:30,rep:3,why:L("엽서 나눔","Postcard sharing")},L("엽서 수익금이 고양이 사료 기금으로 모였다! 인맥 +3","Postcard tips went straight to the cat-food fund! +3 connections")),
      q1:[cnt("met",5,L("엽서 5명에게 나누기","Share postcards with 5 people")),go("su",L("학생회관 앞 엽서 부스","Postcard table outside Student Center"))],
      n2:L("관악 냥전시 큐레이터","Cat-Exhibit Curator"),t2:L("따뜻한 인화지","Warm Photo Print"),p2:{gig:0.08},o1:{back:"bag"},o2:{neck:"scarf"},
      q2:[cnt("met",12,L("12명에게 더 나누기","Share with 12 more people")),go("jaha",L("자하연 야외 엽서전","Outdoor postcard show at Jahayeon")),dd("su",L("학생회관 미니 사진전 열기","Host mini photo show at Student Center"),40,L("방명록 세 권이 따뜻한 글로 채워졌다.","Three guestbooks filled with warm notes."))],
      n3:L("관악 공존 사진전 대표","Coexistence Exhibit Director"),t3:L("눈으로 예뻐하는 작가","Eyes-Only Artist"),p3:{met:1,luck:0.04},o3:{fx:"fxheart"},
      q3:[cnt("met",20,L("20명에게 더 나누기","Share with 20 more people")),go("budle",L("버들골 잔디 사진전","Lawn photo exhibit at Budeulgol")),dd("admin",L("행정관 캠퍼스 사진 캘린더 기증","Donate photo calendar at Admin Building"),40,L("캠퍼스 공식 달력 12장이 모두 고양이로 채워졌다.","All twelve months of the official calendar featured campus cats."))]}
  ]);

  add("stargazer",[
    {id:"astro",n1:L("심우주 관측파","Deep-Sky Observer"),t1:L("밤하늘 관측가","Night-Sky Observer"),d1:L("맑은 밤 능선과 천문대에서 먼 별을 쫓는다","Chase distant stars from the observatory and ridge"),
      p1:{study:0.1,luck:0.04},pd1:L("공부 인정 +10%, 사건 운 +4%","Study credit +10%, event luck +4%"),cap:{INT:3},
      act:actOut(L("🔭 야간 성도 관측 기록 (35분)","🔭 Night star-chart session (35 min)"),L("바깥 아무 곳","Anywhere outdoors"),35,5,"explore","spec:astro",{xp:35,why:L("별 관측","Stargazing")},L("성단 두 개와 유성 하나를 관측 일지에 선명히 적었다.","Logged two star clusters and a meteor in your journal.")),
      q1:[cnt("climb",150,L("관측지 오르막 150m","Climb 150m to dark sky")),go("budle",L("버들골 시야 확인","Check horizon at Budeulgol"))],
      n2:L("관악 천문대 관측장","Gwanak Observatory Chief"),t2:L("은하수의 추적자","Chaser of the Milky Way"),p2:{study:0.1},o1:{face:"roundglass"},o2:{hand:"book"},
      q2:[cnt("climb",450,L("능선 관측 오르막 450m","450m ridge climb")),go("camp",L("제4야영장 야간 관측","Night observation at Campsite 4")),dd("lib",L("중앙도서관에 천문 성도 기증","Donate star atlas at Central Library"),40,L("관악산 능선 기준 성도가 서가에 꽂혔다.","Your Gwanak-ridge star atlas joined the shelves."))],
      n3:L("관악 밤하늘의 거장","Master of the Gwanak Sky"),t3:L("샤자리를 발견한 이","Discoverer of Constellation Sha"),p3:{study:0.1,luck:0.05},o3:{fx:"fxstar"},
      q3:[cnt("climb",900,L("능선 오르막 900m 더","900m more ascent")),go("top",L("능선 정상 유성우 완주","Complete meteor watch on the summit")),go("jaun",L("자운암 새벽 금성 관측","Observe Venus at dawn by Jaunam"))]},
    {id:"starstory",n1:L("별자리 해설파","Starlight Storyteller"),t1:L("별빛 이야기꾼","Starlight Narrator"),d1:L("망원경을 나누며 별자리 신화를 들려준다","Share the eyepiece and stories of the constellations"),
      p1:{met:1,luck:0.04},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +4%","+1 connection per new person, event luck +4%"),cap:{CHA:3},
      act:actOut(L("✨ 잔디밭 공개 별 관측회 (30분)","✨ Open lawn star party (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"social","spec:starstory",{xp:35,rep:3,why:L("별 해설","Star talk")},L("토성 고리를 처음 본 학생들이 탄성을 질렀다. 인맥 +3","Students gasped seeing Saturn's rings for the first time. +3 connections")),
      q1:[cnt("met",5,L("5명에게 별자리 소개","Show stars to 5 people")),go("budle",L("버들골 별 관측회","Star party at Budeulgol"))],
      n2:L("관악 별빛 해설가","Gwanak Starlight Guide"),t2:L("밤하늘의 안내자","Guide of the Night Sky"),p2:{luck:0.04},o1:{neck:"scarf"},o2:{hand:"coffee"},
      q2:[cnt("met",12,L("12명에게 더 해설","Guide 12 more people")),go("jaha",L("자하연 물 위 별빛 투어","Pond-reflection star tour at Jahayeon")),dd("su",L("학생회관 천문 동아리 공개 강연","Open astronomy talk at Student Center"),40,L("객석 끝까지 고개가 밤하늘을 향했다.","Every face in the room looked upward in wonder."))],
      n3:L("관악 은하수 대사","Gwanak Milky Way Ambassador"),t3:L("별을 나누는 사람","Sharer of the Stars"),p3:{met:1,luck:0.05},o3:{fx:"halo"},
      q3:[cnt("met",20,L("20명에게 더 해설","Guide 20 more people")),go("top",L("능선 야간 별빛 투어","Night ridge starlight tour")),go("budle",L("버들골 별빛 축제 피날레","Starlight festival finale at Budeulgol"))]}
  ]);

  add("menuchef",[
    {id:"recipe",n1:L("신메뉴 연구파","Menu Innovator"),t1:L("레시피 연금술사","Recipe Alchemist"),d1:L("기발한 조합으로 학식의 한계를 넘는다","Push cafeteria cuisine with inventive recipes"),
      p1:{luck:0.04,gig:0.1},pd1:L("사건 운 +4%, 알바 수입 +10%","Event luck +4%, pay +10%"),cap:{INT:3},
      act:actBld(L("🧪 특식 소스 배합 실험 (40분)","🧪 Special sauce R&D test (40 min)"),L("식당","Cafeteria"),isFood,40,6,"work","spec:recipe",{xp:40,rep:2,why:L("메뉴 개발","Menu R&D")},L("감칠맛이 폭발하는 새 비법 소스를 완성했다! 인맥 +2","Nailed an umami-packed signature sauce! +2 connections")),
      q1:[go("su",L("학생회관 식당 선호 조사","Taste survey at Student Center")),dd("food",L("식당 주방에서 시제품 조리","Cook prototype in cafeteria kitchen"),35,L("시식단 다섯 명 전원 엄지 척!","All five tasters gave thumbs up!"))],
      n2:L("관악 학식 수석 연구원","Head Cafeteria R&D Chef"),t2:L("황금 레시피","Golden Recipe"),p2:{luck:0.04},o1:{hat:"chefcap"},o2:{fit:"apron"},
      q2:[cnt("met",10,L("시식단 10명 의견 수렴","Collect feedback from 10 tasters")),go("dorm",L("기숙사 식당 시식회","Tasting at Dorm cafeteria")),dd("food",L("식당에서 시그니처 특식 론칭","Launch signature special at cafeteria"),50,L("줄이 계단 끝까지 늘어서 30분 만에 완판됐다!","Sold out in 30 minutes with a line down the stairs!"))],
      n3:L("관악 미식 혁신가","Gwanak Culinary Innovator"),t3:L("전설의 학식 크리에이터","Legendary Menu Creator"),p3:{luck:0.05,gig:0.1},o3:{fx:"fxstar"},
      q3:[cnt("met",18,L("18명 더 시식","18 more tasters")),go("eng",L("공대 식당 특별 팝업","Pop-up special at Engineering dining")),dd("food",L("식당 계절 코스 메뉴 완성","Complete seasonal menu at cafeteria"),60,L("학식 평가 게시판을 별 다섯 개가 도배했다!","Five-star reviews flooded the dining board!"))]},
    {id:"budget",n1:L("가성비 미식파","Value Gourmet"),t1:L("천원의 마술사","1,000-Won Wizard"),d1:L("착한 가격으로 가장 든든한 한 끼를 만든다","Deliver the heartiest meal at a student-friendly price"),
      p1:{sta:0.08,met:1},pd1:L("체력 소모 −8%, 새 얼굴마다 인맥 +1","Stamina use −8%, +1 connection per new person"),cap:{CHA:3},
      act:actBld(L("🍲 가성비 특식 식단표 짜기 (35분)","🍲 Plan value-special menu (35 min)"),L("식당","Cafeteria"),isFood,35,12,"work","spec:budget",{xp:35,rep:2,why:L("식단 기획","Menu planning")},L("영양과 가격을 모두 잡은 주간 식단을 완성했다. 체력 +12, 인맥 +2","Balanced nutrition and budget for the week. +12 stamina, +2 connections")),
      q1:[cnt("walk",2000,L("식당 순회 2km","Tour cafeterias 2km")),dd("food",L("식당 원가와 영양 표 점검","Check cost & nutrition table"),30,L("삼천 원으로 단백질과 채소를 모두 챙겼다.","Packed protein and veggies into a 3,000-won tray."))],
      n2:L("관악 학식 지킴이 셰프","Guardian Chef of Campus Dining"),t2:L("든든한 한 식판","Hearty Tray"),p2:{sta:0.06},o1:{fit:"apron"},o2:{neck:"medal"},
      q2:[cnt("walk",7000,L("캠퍼스 식당 순회 7km","Tour 7km across dining halls")),go("su",L("학생회관 천원의 아침 지원","Support 1,000-won breakfast at Student Center")),dd("admin",L("행정관에 학생 식비 지원안 제안","Submit dining support proposal at Admin Building"),40,L("천원의 아침 식수가 하루 백 그릇 더 늘었다!","Added 100 more 1,000-won breakfast servings daily!"))],
      n3:L("관악 국민 학식 마스터","People's Cafeteria Master"),t3:L("모두의 밥상을 지키는 손","Hands Guarding Every Table"),p3:{sta:0.06,met:1},o3:{fx:"fxheart"},
      q3:[cnt("met",20,L("손님 20명과 인사","Greet 20 diners")),go("dorm",L("관악사 야식 특식 지원","Late-night special at Gwanaksa")),dd("food",L("식당 감사 만찬 준비","Prepare gratitude feast at cafeteria"),55,L("빈 식판마다 '감사합니다' 쪽지가 놓였다.","Thank-you notes rested on every empty tray."))]}
  ]);

  add("tourguide",[
    {id:"storyguide",n1:L("역사 해설파","History Docent"),t1:L("관악 이야기 해설사","Gwanak Story Docent"),d1:L("건물 하나마다 담긴 역사를 생생히 풀어낸다","Bring the history of every hall vividly to life"),
      p1:{met:1,study:0.08},pd1:L("새 얼굴마다 인맥 +1, 공부 인정 +8%","+1 connection per new person, study credit +8%"),cap:{CHA:3},
      act:actOut(L("🚩 캠퍼스 역사 미니 투어 (30분)","🚩 Mini campus history tour (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,6,"social","spec:storyguide",{xp:35,rep:3,why:L("투어 해설","Tour guiding")},L("정문 '샤'의 뜻을 듣고 방문객들이 고개를 끄덕였다. 인맥 +3","Visitors nodded warmly hearing the story of the Main Gate. +3 connections")),
      q1:[go("gate",L("정문 투어 출발 브리핑","Start tour briefing at Main Gate")),go("kyu",L("규장각 역사 해설","History talk at Kyujanggak"))],
      n2:L("관악 수석 도슨트","Chief Gwanak Docent"),t2:L("살아 있는 안내판","Living Signpost"),p2:{study:0.08},o1:{neck:"lanyard"},o2:{hand:"megaphone"},
      q2:[cnt("met",12,L("방문객 12명 안내","Guide 12 visitors")),go("jaha",L("자하연 유래 해설","Tell Jahayeon's origin story")),dd("lib",L("중앙도서관 역사 코너 투어","History corner tour at Central Library"),40,L("학생들이 '우리 학교가 이런 곳이었군요'라며 감탄했다.","Students marveled at their own campus's stories."))],
      n3:L("관악 공식 수석 홍보대사","Official Chief Ambassador"),t3:L("관악의 얼굴 해설사","Face of Gwanak Tours"),p3:{met:1,luck:0.04},o3:{neck:"medal"},
      q3:[cnt("met",20,L("방문객 20명 더 안내","Guide 20 more visitors")),go("budle",L("버들골 캠퍼스 총정리 투어","Grand tour wrap-up at Budeulgol")),dd("admin",L("행정관 공식 투어 대본 집필","Author official tour script at Admin Building"),50,L("당신의 해설 대본이 신입 가이드 교과서가 됐다.","Your script became the handbook for new guides."))]},
    {id:"photoguide",n1:L("포토 투어파","Photo-Spot Guide"),t1:L("인생샷 투어 리더","Photo-Tour Leader"),d1:L("가장 빛이 좋은 각도와 숨은 명소를 안내한다","Guide guests to the best light and hidden vistas"),
      p1:{sta:0.08,luck:0.03},pd1:L("체력 소모 −8%, 사건 운 +3%","Stamina use −8%, event luck +3%"),cap:{STA:3},
      act:actOut(L("📸 황금 비율 단체 사진 촬영 (25분)","📸 Golden-ratio group photo (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,10,"social","spec:photoguide",{xp:35,rep:2,why:L("포토 투어","Photo tour")},L("역광 없이 완벽한 단체 샷을 찍어 박수를 받았다! 인맥 +2","Nailed a backlit-free group photo to applause! +2 connections")),
      q1:[cnt("walk",2500,L("투어 코스 2.5km 답사","Scout 2.5km tour route")),go("jaha",L("자하연 포토존 확인","Check Jahayeon photo spot"))],
      n2:L("관악 포토 투어 감독","Gwanak Photo-Tour Lead"),t2:L("각도의 마법사","Angle Wizard"),p2:{sta:0.06},o1:{neck:"camera"},o2:{hat:"cap"},
      q2:[cnt("walk",8000,L("코스 8km 더 답사","Scout 8km more")),go("budle",L("버들골 노을 포토 스폿","Sunset photo spot at Budeulgol")),go("gate",L("정문 구도 안내","Main Gate framing guide"))],
      n3:L("관악 베스트 투어 마스터","Best Gwanak Tour Master"),t3:L("추억을 찍는 길잡이","Guide Who Frames Memories"),p3:{sta:0.06,luck:0.04},o3:{fx:"fxheart"},
      q3:[cnt("walk",15000,L("코스 15km 더","15km more scouting")),go("yaksu",L("관악산 전망대 투어 코스","Mountain vista tour route")),go("gate",L("정문에서 투어 완주 기념","Tour finale photo at Main Gate"))]}
  ]);

  add("tutor",[
    {id:"concept",n1:L("개념 완성파","Concept Builder"),t1:L("쉽게 풀어주는 튜터","Clear-Concept Tutor"),d1:L("복잡한 수식도 그림 한 장으로 뚫어 준다","Break complex equations down into one clear picture"),
      p1:{study:0.12,xp:0.01},pd1:L("공부 인정 +12%, 경험치 +1%","Study credit +12%, XP +1%"),cap:{INT:3},
      act:actBld(L("✏️ 핵심 개념 요약집 만들기 (40분)","✏️ Draft core-concept sheet (40 min)"),L("중앙도서관","Central Library"),inLib,40,-4,"study","spec:concept",{xp:40,money:8000,why:L("튜터링","Tutoring")},L("한 장짜리 도식으로 학생의 '아하!'를 끌어냈다! +8,000원","One clean diagram sparked an 'Aha!' +8,000 won")),
      q1:[cnt("study",60,L("교재 연구 60분","60 min lesson prep")),dd("lib",L("중앙도서관 스터디룸 보충 수업","Extra lesson in Library study room"),35,L("막혔던 세 단원이 단번에 이어졌다.","Three stuck chapters clicked together at once."))],
      n2:L("관악 명품 튜터","Premier Gwanak Tutor"),t2:L("깨달음의 열쇠","Key to Understanding"),p2:{study:0.1},o1:{face:"roundglass"},o2:{hand:"book"},
      q2:[cnt("study",240,L("교재 연구 240분 더","240 min more prep")),go("lect",L("강의동 보강 칠판 풀이","Chalkboard review in lecture hall")),dd("lib",L("중앙도서관 기말 대비 특강","Finals prep clinic at Central Library"),50,L("참여 학생 전원 성적이 한 단계 이상 올랐다.","Every student jumped at least one grade."))],
      n3:L("관악 전설의 과외 선생","Legendary Gwanak Tutor"),t3:L("눈을 뜨게 하는 스승","Mentor Who Opens Eyes"),p3:{study:0.12,xp:0.02},o3:{fx:"fxbook"},
      q3:[cnt("study",500,L("연구 500분 더","500 min more study")),go("kyu",L("규장각에서 교육 철학 정리","Reflect on teaching at Kyujanggak")),dd("su",L("학생회관 멘토링 페어 강연","Mentoring fair talk at Student Center"),55,L("옛 제자들이 맨 앞줄에서 박수를 쳤다.","Former tutees cheered from the front row."))]},
    {id:"coach",n1:L("성적 도약 코치","Score-Boost Coach"),t1:L("동기부여 튜터","Motivating Tutor"),d1:L("포기하려던 학생의 자신감을 다시 세운다","Rebuild confidence in students ready to quit"),
      p1:{gig:0.12,met:1},pd1:L("알바 수입 +12%, 새 얼굴마다 인맥 +1","Part-time pay +12%, +1 connection per new person"),cap:{CHA:3},
      act:actBld(L("📣 1:1 학습 습관 코칭 (35분)","📣 1-on-1 study habit coaching (35 min)"),L("학생회관 또는 도서관","Student Center or Library"),b=>b===G.SU||inLib(b),35,6,"work","spec:coach",{xp:35,money:10000,rep:2,why:L("학습 코칭","Study coaching")},L("작은 목표부터 성공하게 도와 자신감을 되찾았다! +10,000원, 인맥 +2","Small wins restored confidence! +10,000 won, +2 connections")),
      q1:[cnt("met",5,L("학생 5명 학습 상담","Coach 5 students")),dd("su",L("학생회관 학습 플래너 점검","Review study planners at Student Center"),30,L("주간 계획표에 동그라미가 가득 찼다.","Checkmarks filled the weekly planner."))],
      n2:L("관악 수석 학습 코치","Head Study Coach"),t2:L("자신감 제조기","Confidence Builder"),p2:{gig:0.1},o1:{hand:"coffee"},o2:{fit:"blazer"},
      q2:[cnt("gig",100000,L("과외와 활동으로 100,000원","Earn 100,000 won")),go("budle",L("버들골 멘탈 케어 산책","Mental-reset walk at Budeulgol")),dd("lib",L("중앙도서관 실전 모의 코칭","Mock-exam coaching at Central Library"),45,L("시험 불안이 사라지고 미소가 돌아왔다.","Exam jitters faded and smiles returned."))],
      n3:L("관악 최고의 멘토 코치","Top Mentor Coach of Gwanak"),t3:L("포기 없는 길잡이","Never-Give-Up Guide"),p3:{gig:0.12,met:1},o3:{neck:"medal"},
      q3:[cnt("met",20,L("20명 더 코칭","Coach 20 more students")),go("gate",L("정문에서 제자 합격 맞이","Celebrate student's success at Main Gate")),dd("su",L("학생회관 학습 코칭 가이드 발간","Publish coaching guide at Student Center"),50,L("공부법 소책자가 하루 만에 동났다.","The study-guide booklet ran out in a day."))]}
  ]);

  add("reporter",[
    {id:"scoop",n1:L("현장 특종파","Field Scoop Reporter"),t1:L("발로 뛰는 기자","On-the-Beat Reporter"),d1:L("제보가 뜨면 가장 먼저 현장에 도착한다","Reach the scene first whenever a tip arrives"),
      p1:{sta:0.08,luck:0.03},pd1:L("체력 소모 −8%, 사건 운 +3%","Stamina use −8%, event luck +3%"),cap:{STA:3},
      act:actOut(L("📰 긴급 현장 취재 노트 (30분)","📰 Breaking field report (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,4,"work","spec:scoop",{xp:35,money:6000,rep:2,why:L("현장 취재","Field reporting")},L("현장 목소리와 사진까지 완벽히 확보했다! +6,000원, 인맥 +2","Secured quotes and photos on site! +6,000 won, +2 connections")),
      q1:[cnt("walk",2500,L("현장 발품 2.5km","Walk 2.5km on beat")),go("su",L("학생회관 제보 현장 확인","Verify tip at Student Center"))],
      n2:L("관악당 특종 부장","Gwanak Board Scoop Desk"),t2:L("1면의 사냥꾼","Front-Page Hunter"),p2:{luck:0.04},o1:{neck:"camera"},o2:{hand:"folder"},
      q2:[cnt("walk",8000,L("취재 8km 더","8km more reporting")),go("eng",L("공대 연구 성과 현장 취재","Cover Engineering breakthrough")),dd("admin",L("행정관 사실 확인 취재","Fact-check at Admin Building"),40,L("정확한 팩트 체크로 반박 없는 기사가 나갔다.","Airtight fact-checking earned universal respect."))],
      n3:L("관악당 전설의 편집장","Legendary Editor-in-Chief"),t3:L("진실을 뛰는 펜","Pen That Runs for Truth"),p3:{sta:0.06,luck:0.05},o3:{fx:"fxstar"},
      q3:[cnt("walk",15000,L("취재 15km 더","15km more reporting")),go("gate",L("정문 특집 르포","Main Gate feature report")),dd("su",L("학생회관 창간 기념 특집 발행","Publish anniversary special at Student Center"),60,L("호외가 캠퍼스 곳곳에서 화제가 됐다.","The extra edition became the talk of campus."))]},
    {id:"column",n1:L("심층 기획파","Feature Columnist"),t1:L("따뜻한 기록 기자","Warm Chronicler"),d1:L("사람들의 숨은 이야기를 깊이 있게 전한다","Tell the hidden human stories of campus in depth"),
      p1:{met:1,study:0.08},pd1:L("새 얼굴마다 인맥 +1, 공부 인정 +8%","+1 connection per new person, study credit +8%"),cap:{INT:3},
      act:actBld(L("✍️ 심층 기획 칼럼 집필 (40분)","✍️ Draft feature column (40 min)"),L("중앙도서관 또는 학생회관","Central Library or Student Center"),b=>inLib(b)||b===G.SU,40,4,"work","spec:column",{xp:40,rep:2,why:L("기획 기사","Feature article")},L("마음을 울리는 마지막 문장을 완성했다. 인맥 +2","Wrote a closing line that resonated across campus. +2 connections")),
      q1:[cnt("met",5,L("심층 인터뷰 5명","Interview 5 people")),dd("lib",L("중앙도서관 옛 학보 아카이브 조사","Research old papers at Central Library"),35,L("삼십 년 전 학보에서 오늘과 닮은 고민을 발견했다.","Found a 30-year-old article echoing today's campus life."))],
      n2:L("관악당 기획 위원","Gwanak Feature Editor"),t2:L("한 줄의 울림","Weight of One Line"),p2:{study:0.08},o1:{face:"roundglass"},o2:{hand:"book"},
      q2:[cnt("met",12,L("12명 더 인터뷰","Interview 12 more people")),go("kyu",L("규장각 기획 취재","Feature research at Kyujanggak")),dd("su",L("학생회관 연재 칼럼 마감","File serialized column at Student Center"),45,L("독자 댓글이 기사보다 길게 달렸다.","Reader comments ran longer than the column itself."))],
      n3:L("관악 시대의 기록자","Chronicler of the Gwanak Era"),t3:L("캠퍼스의 역사가","Campus Historian"),p3:{study:0.08,met:1},o3:{fx:"fxbook"},
      q3:[cnt("met",20,L("20명 더 인터뷰","Interview 20 more people")),go("jaha",L("자하연 사람들 인터뷰","Interview people by Jahayeon")),dd("lib",L("중앙도서관 기획 기사 단행본 기증","Donate feature anthology at Central Library"),50,L("캠퍼스의 웃음과 눈물이 한 권의 책으로 남았다.","Campus laughter and tears preserved in one volume."))]}
  ]);

  add("cheer",[
    {id:"roar",n1:L("함성 선도파","Roar Leader"),t1:L("목청 대장","Voice Captain"),d1:L("지친 캠퍼스에 가장 먼저 힘을 불어넣는다","Lift a tired campus with the first mighty cheer"),
      p1:{sta:0.08,met:1},pd1:L("체력 소모 −8%, 새 얼굴마다 인맥 +1","Stamina use −8%, +1 connection per new person"),cap:{STA:3},
      act:actOut(L("📣 캠퍼스 게릴라 응원 (25분)","📣 Guerrilla campus cheer (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,12,"social","spec:roar",{xp:35,rep:3,why:L("응원","Cheering")},L("지나가던 학생들이 주먹을 불끈 쥐며 웃었다! 체력 +12, 인맥 +3","Passersby pumped their fists and smiled! +12 stamina, +3 connections")),
      q1:[go("budle",L("버들골 발성 훈련","Vocal drill at Budeulgol")),cnt("met",5,L("5명에게 응원 전하기","Cheer 5 people"))],
      n2:L("관악 응원 부단장","Vice Cheer Captain"),t2:L("산울림 함성","Mountain-Echo Roar"),p2:{sta:0.06},o1:{hand:"megaphone"},o2:{fit:"track"},
      q2:[cnt("walk",7000,L("체력 훈련 7km","7km stamina training")),go("gate",L("정문 시험 기간 응원전","Exam-week cheer at Main Gate")),dd("su",L("학생회관 응원가 합창 연습","Cheer-song practice at Student Center"),40,L("복도 끝까지 화음이 울려 퍼졌다.","Harmony rang down the whole hallway."))],
      n3:L("관악 응원단장","Gwanak Cheer Captain"),t3:L("관악을 깨우는 함성","Roar That Wakes Gwanak"),p3:{sta:0.06,met:1},o3:{fx:"fxfire"},
      q3:[cnt("met",20,L("20명 더 응원","Cheer 20 more people")),go("budle",L("버들골 축제 본무대 리드","Lead festival main stage at Budeulgol")),go("gate",L("정문 피날레 구호","Finale chant at Main Gate"))]},
    {id:"choreo",n1:L("안무 연출파","Choreography Director"),t1:L("박자 장인","Rhythm Artisan"),d1:L("수백 명의 동작을 한 물결로 맞춘다","Synchronize hundreds of hands into one wave"),
      p1:{luck:0.04,sta:0.05},pd1:L("사건 운 +4%, 체력 소모 −5%","Event luck +4%, stamina use −5%"),cap:{CHA:3},
      act:actOut(L("💃 신곡 응원 안무 시연 (25분)","💃 Preview new cheer choreography (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,10,"social","spec:choreo",{xp:35,rep:2,why:L("안무 시연","Choreo showcase")},L("박자가 딱 맞아떨어지자 환호가 터졌다! 인맥 +2","Crisp timing drew a burst of cheers! +2 connections")),
      q1:[cnt("walk",2000,L("리듬 스텝 2km","2km rhythm drills")),go("budle",L("버들골 대형 맞추기","Formation practice at Budeulgol"))],
      n2:L("관악 안무 총연출","Head Cheer Choreographer"),t2:L("무대의 지휘자","Stage Conductor"),p2:{luck:0.04},o1:{neck:"whistle"},o2:{hat:"cap"},
      q2:[cnt("met",10,L("단원과 관객 10명 호흡","Sync with 10 people")),go("jaha",L("자하연 플래시몹 리허설","Flash-mob rehearsal at Jahayeon")),dd("su",L("학생회관 응원 무대 조명 점검","Stage lighting check at Student Center"),40,L("동작과 조명이 한 박자에 맞아떨어졌다.","Moves and lights hit the exact same beat."))],
      n3:L("관악 퍼포먼스 전설","Gwanak Performance Legend"),t3:L("하나 된 물결","Wave as One"),p3:{luck:0.05,sta:0.05},o3:{fx:"fxheart"},
      q3:[cnt("walk",12000,L("체력과 동선 훈련 12km","12km stamina & drill")),go("budle",L("버들골 야간 대형 피날레","Night formation finale at Budeulgol")),dd("su",L("학생회관 응원단 안무 아카이브 정리","Archive cheer routines at Student Center"),45,L("새 안무 다섯 곡이 후배들에게 전해졌다.","Five new routines passed down to juniors."))]}
  ]);

  add("lostfound",[
    {id:"detective",n1:L("분실물 탐정","Lost-Item Detective"),t1:L("단서 추적 지킴이","Clue-Tracking Keeper"),d1:L("작은 꼬리표 하나로도 주인을 찾아낸다","Track down an owner from a single tiny clue"),
      p1:{luck:0.05,met:1},pd1:L("사건 운 +5%, 새 얼굴마다 인맥 +1","Event luck +5%, +1 connection per new person"),cap:{LUK:3},
      act:actOut(L("🔍 캠퍼스 벤치 분실물 수색 (30분)","🔍 Sweep campus benches for lost items (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,6,"explore","spec:detective",{xp:35,rep:2,why:L("분실물 수색","Lost-item sweep")},L("벤치 아래 이어폰 한 쪽을 찾아 주인에게 돌려줬다! 인맥 +2","Found a stray earbud under a bench and returned it! +2 connections")),
      q1:[go("su",L("학생회관 분실물 단서 확인","Check lost-item clues at Student Center")),cnt("walk",2000,L("캠퍼스 수색 2km","Search 2km around campus"))],
      n2:L("관악 수석 분실물 탐정","Chief Lost-and-Found Sleuth"),t2:L("잃어버린 기억의 추적자","Memory Sleuth"),p2:{luck:0.04},o1:{hat:"cap"},o2:{hand:"folder"},
      q2:[cnt("met",10,L("목격자 10명 탐문","Check with 10 passersby")),go("lib",L("중앙도서관 분실물 함 대조","Cross-check Library lost box")),dd("su",L("학생회관 미수령 장기 물품 추리","Solve long-unclaimed item case at Student Center"),40,L("1년 묵은 지갑의 주인이 감동하며 찾아왔다.","The owner of a year-old wallet came back moved to tears."))],
      n3:L("관악 전설의 명탐정 지킴이","Legendary Campus Sleuth"),t3:L("못 찾는 게 없는 손","Hands That Find Everything"),p3:{luck:0.05,met:1},o3:{fx:"fxstar"},
      q3:[cnt("walk",12000,L("수색 12km 더","12km more searching")),go("budle",L("버들골 잔디 반지 수색","Search Budeulgol lawn")),dd("admin",L("행정관 통합 분실물망 구축","Unify campus lost-and-found at Admin Building"),50,L("캠퍼스 전 건물 분실물이 한눈에 연결됐다.","Every building's lost-and-found linked into one network."))]},
    {id:"keeperbox",n1:L("보관함 장인","Storage Organizer"),t1:L("꼬리표의 달인","Tagging Master"),d1:L("우산 백 개도 10초 만에 찾아내는 정리의 신","Find any item among a hundred umbrellas in 10 seconds"),
      p1:{sta:0.08,gig:0.08},pd1:L("체력 소모 −8%, 알바 수입 +8%","Stamina use −8%, pay +8%"),cap:{INT:3},
      act:actBld(L("🏷️ 보관함 완벽 분류 (35분)","🏷️ Sort storage shelves (35 min)"),L("학생회관","Student Center"),b=>b===G.SU,35,6,"work","spec:keeperbox",{xp:35,money:6000,rep:2,why:L("보관함 정리","Storage sorting")},L("색깔과 날짜별 꼬리표 정리 완료! +6,000원, 인맥 +2","Color- and date-coded every tag! +6,000 won, +2 connections")),
      q1:[dd("su",L("학생회관 우산 선반 정리","Sort umbrella rack at Student Center"),30,L("검정 우산 서른 개가 손잡이별로 가지런해졌다.","Thirty black umbrellas sorted neatly by handle.")),go("lib",L("중앙도서관 열람실 수거","Collect reading-room items at Library"))],
      n2:L("관악 분실물 센터장","Lost-and-Found Director"),t2:L("정리의 마술사","Sorting Wizard"),p2:{sta:0.06},o1:{neck:"lanyard"},o2:{back:"bag"},
      q2:[cnt("walk",7000,L("건물 순회 수거 7km","7km collection rounds")),go("dorm",L("관악사 분실물 수거","Collect lost items at Gwanaksa")),dd("su",L("학생회관 대여 우산함 운영","Run loaner umbrella rack at Student Center"),40,L("갑작스런 소나기 날 학생 스무 명이 웃으며 우산을 빌렸다.","Twenty students smiled borrowing umbrellas in a sudden shower."))],
      n3:L("관악 신뢰의 수호자","Guardian of Campus Trust"),t3:L("비워진 보관함의 기적","Miracle of the Empty Shelf"),p3:{sta:0.06,luck:0.04},o3:{neck:"medal"},
      q3:[cnt("met",18,L("주인 18명에게 인계","Return items to 18 owners")),go("gate",L("정문 분실물 안내판 설치","Install lost-and-found guide at Main Gate")),dd("su",L("학생회관 보관함 기록 갱신","Set return-rate record at Student Center"),45,L("반환율 95%! 캠퍼스의 작은 기적이다.","95% return rate—a small campus miracle."))]}
  ]);

  add("busker",[
    {id:"acoustic",n1:L("자작곡 싱어송","Original Singer-Songwriter"),t1:L("노을의 작곡가","Sunset Songwriter"),d1:L("관악의 풍경을 직접 코드와 가사로 빚는다","Turn Gwanak's scenery into your own chords and lyrics"),
      p1:{luck:0.04,gig:0.1},pd1:L("사건 운 +4%, 알바 수입 +10%","Event luck +4%, pay +10%"),cap:{CHA:3},
      act:actOut(L("🎸 자작곡 한 소절 버스킹 (30분)","🎸 Busk an original verse (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,8,"social","spec:acoustic",{xp:35,money:8000,rep:2,why:L("버스킹","Busking")},L("기타 케이스에 팁과 '노래 제목 알려 주세요!' 쪽지가 쌓였다. +8,000원, 인맥 +2","Tips and song-title notes filled your guitar case. +8,000 won, +2 connections")),
      q1:[go("jaha",L("자하연에서 자작곡 첫 연주","Premiere original at Jahayeon")),cnt("met",5,L("관객 5명과 인사","Greet 5 listeners"))],
      n2:L("관악 인디 싱어송라이터","Gwanak Indie Songwriter"),t2:L("자하연의 선율","Melody of Jahayeon"),p2:{gig:0.1},o1:{neck:"scarf"},o2:{hat:"cap"},
      q2:[cnt("met",12,L("관객 12명 더","12 more listeners")),go("budle",L("버들골 노을 미니 콘서트","Sunset mini-concert at Budeulgol")),dd("su",L("학생회관에서 자작곡 악보 나눔","Share sheet music at Student Center"),40,L("후배 동아리들이 네 노래를 합주하겠다고 나섰다.","Junior bands asked to cover your song."))],
      n3:L("관악의 전설 음유시인","Legendary Gwanak Troubadour"),t3:L("캠퍼스의 노래","Song of Campus"),p3:{gig:0.12,luck:0.04},o3:{fx:"fxheart"},
      q3:[cnt("met",20,L("관객 20명 더","20 more listeners")),go("top",L("관악산 능선 영감 채집","Gather ridge inspiration")),go("jaha",L("자하연 정규 앨범 쇼케이스","Album showcase at Jahayeon"))]},
    {id:"encore",n1:L("광장 떼창파","Plaza Sing-Along Star"),t1:L("앙코르의 제왕","King of Encores"),d1:L("지나가는 발걸음도 합창으로 바꿔 놓는다","Turn passing footsteps into a warm chorus"),
      p1:{met:1,sta:0.06},pd1:L("새 얼굴마다 인맥 +1, 체력 소모 −6%","+1 connection per new person, stamina use −6%"),cap:{STA:3},
      act:actOut(L("🎤 신청곡 즉석 앙코르 (30분)","🎤 Impromptu request encore (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,10,"social","spec:encore",{xp:35,rep:3,why:L("앙코르 공연","Encore show")},L("모두가 후렴을 따라 부르며 손뼉을 맞췄다! 인맥 +3","Everyone clapped and sang along to the chorus! +3 connections")),
      q1:[go("budle",L("버들골 광장 합창","Plaza sing-along at Budeulgol")),go("jaha",L("자하연 오리와 듀엣","Duet with ducks at Jahayeon"))],
      n2:L("관악 버스킹 페스타 주역","Busking Festa Headliner"),t2:L("끝나지 않는 앙코르","Endless Encore"),p2:{sta:0.06},o1:{hand:"megaphone"},o2:{neck:"medal"},
      q2:[cnt("walk",7000,L("캠퍼스 투어 버스킹 7km","7km campus busking tour")),go("gate",L("정문 앞 저녁 공연","Evening set by Main Gate")),dd("su",L("학생회관 버스킹 연합 모임","Buskers' meetup at Student Center"),40,L("일곱 팀이 합동 앙코르 무대를 약속했다.","Seven acts promised a joint encore show."))],
      n3:L("관악 노천강당 헤드라이너","Amphitheater Headliner"),t3:L("밤을 노래하는 전설","Legend Who Sings the Night"),p3:{met:1,sta:0.06},o3:{fx:"fxstar"},
      q3:[cnt("met",20,L("관객 20명 더","20 more listeners")),go("budle",L("버들골 천 명 떼창 무대","Thousand-voice sing-along at Budeulgol")),go("jaha",L("자하연 앙코르 피날레","Encore finale at Jahayeon"))]}
  ]);

  add("yaksuman",[
    {id:"spring",n1:L("약수 수호파","Spring Guardian"),t1:L("맑은 물 지킴이","Clear-Spring Keeper"),d1:L("사계절 내내 약수정의 시원한 물줄기를 지킨다","Guard Yaksujeong's cool flow through all seasons"),
      p1:{sta:0.1,climb:0.15},pd1:L("체력 소모 −10%, 오르막 기록 +15%","Stamina use −10%, ascent record +15%"),cap:{STA:3},
      act:actOut(L("🫗 시원한 약수 한 바가지 (25분)","🫗 Share a cool spring dipper (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,20,"explore","spec:spring",{xp:35,rep:2,why:L("약수 나눔","Spring water")},L("차갑고 달콤한 약수에 온몸의 피로가 씻겼다! 체력 +20, 인맥 +2","Cold sweet spring water washed fatigue away! +20 stamina, +2 connections")),
      q1:[go("yaksu",L("약수정 새벽 물길 정리","Tidy spring flow at Yaksujeong")),cnt("climb",150,L("산길 오르막 150m","Climb 150m uphill"))],
      n2:L("관악산 약수터 큰어른","Yaksujeong Elder"),t2:L("산의 물줄기","Spring of the Mountain"),p2:{climb:0.15},o1:{hat:"hikerhat"},o2:{back:"bigpack"},
      q2:[cnt("climb",500,L("오르막 500m 더","500m more ascent")),go("jaun",L("자운암 윗샘 점검","Inspect upper spring by Jaunam")),go("pagoda",L("파고다쉼터 의자 손질","Mend benches at Pagoda Shelter"))],
      n3:L("관악산 감로수 수호신","Guardian of Gwanak Nectar"),t3:L("마르지 않는 약수","Unfailing Spring"),p3:{sta:0.06,climb:0.15},o3:{fx:"halo"},
      q3:[cnt("climb",1000,L("오르막 1,000m 더","1,000m more ascent")),go("top",L("능선 정상 아침 인사","Morning bow at ridge summit")),go("yaksu",L("약수정 바가지 백일 개근","100-day streak at Yaksujeong"))]},
    {id:"trailwise",n1:L("산길 길잡이","Trail Mentor"),t1:L("관악산 지름길 박사","Shortcut Elder"),d1:L("지친 등산객에게 쉬어 갈 지혜와 길을 나눠 준다","Share pacing wisdom and safe trails with tired hikers"),
      p1:{met:1,luck:0.04},pd1:L("새 얼굴마다 인맥 +1, 사건 운 +4%","+1 connection per new person, event luck +4%"),cap:{CHA:3},
      act:actOut(L("🥾 등산객 덕담과 숨 고르기 (25분)","🥾 Share trail wisdom & rest (25 min)"),L("바깥 아무 곳","Anywhere outdoors"),25,15,"social","spec:trailwise",{xp:35,rep:3,why:L("산길 안내","Trail guidance")},L("\"천천히 가야 정상까지 가요.\" 등산객들이 환하게 웃었다. 체력 +15, 인맥 +3","\"Slow and steady reaches the top.\" Hikers smiled warmly. +15 stamina, +3 connections")),
      q1:[cnt("met",5,L("등산객 5명에게 덕담","Greet 5 hikers")),go("yaksu",L("약수정 쉼터 이야기 나누기","Swap stories at Yaksujeong"))],
      n2:L("관악산 살아 있는 지도","Living Map of Gwanaksan"),t2:L("산길의 어른","Elder of the Trail"),p2:{luck:0.04},o1:{neck:"scarf"},o2:{hand:"poles"},
      q2:[cnt("met",12,L("12명에게 더 안내","Guide 12 more hikers")),go("camp",L("제4야영장 안전 안내","Safety tips at Campsite 4")),go("pagoda",L("파고다쉼터 길잡이","Directions at Pagoda Shelter"))],
      n3:L("관악산 백년 산지기","Century Trail Keeper"),t3:L("산이 반기는 어른","Elder Welcomed by the Mountain"),p3:{met:1,luck:0.05},o3:{fx:"fxleaf"},
      q3:[cnt("met",20,L("20명에게 더 안내","Guide 20 more hikers")),go("top",L("능선에서 안전한 하산 안내","Guide safe descent from the ridge")),go("yaksu",L("약수정 단골들과 건배","Toast with dippers at Yaksujeong"))]}
  ]);

  add("president",[
    {id:"fieldpres",n1:L("현장 순시 총장","Field-Walking President"),t1:L("걸어 다니는 총장","Walking President"),d1:L("집무실보다 캠퍼스 현장에서 답을 찾는다","Find answers on campus walkways rather than at a desk"),
      p1:{met:1,sta:0.08},pd1:L("새 얼굴마다 인맥 +1, 체력 소모 −8%","+1 connection per new person, stamina use −8%"),cap:{CHA:3},
      act:actOut(L("👑 현장 격려 순시 (30분)","👑 On-site encouragement rounds (30 min)"),L("바깥 아무 곳","Anywhere outdoors"),30,15,"social","spec:fieldpres",{xp:40,rep:3,why:L("캠퍼스 순시","Campus rounds")},L("학생들과 나란히 앉아 학식 이야기를 나눴다. 체력 +15, 인맥 +3","Sat with students chatting about cafeteria meals. +15 stamina, +3 connections")),
      q1:[go("su",L("학생회관 현장 점검","Inspect Student Center")),cnt("met",5,L("구성원 5명과 인사","Greet 5 campus members"))],
      n2:L("소통의 명예 총장","President of Dialogue"),t2:L("현장의 큰 어른","Steward of the Grounds"),p2:{sta:0.06},o1:{fit:"blazer"},o2:{neck:"necktie"},
      q2:[cnt("met",12,L("구성원 12명과 더 인사","Greet 12 more members")),go("lib",L("중앙도서관 야간 열람실 격려","Encourage night studiers at Library")),dd("su",L("학생회관 열린 타운홀","Open town hall at Student Center"),45,L("건의 사항 다섯 건이 현장에서 바로 해결됐다.","Five campus suggestions resolved on the spot."))],
      n3:L("관악 백년의 큰 어른","Centennial Steward of Gwanak"),t3:L("모두가 존경하는 총장","Beloved President"),p3:{met:1,xp:0.03},o3:{fx:"halo"},
      q3:[cnt("met",20,L("20명과 더 인사","Greet 20 more members")),go("budle",L("버들골 캠퍼스 화합 축제","Campus unity gathering at Budeulgol")),dd("admin",L("행정관 열린 캠퍼스 헌장 서명","Sign Open Campus Charter at Admin Building"),50,L("학생, 직원, 교수, 이웃 모두가 함께 박수를 쳤다.","Students, staff, faculty, and neighbors applauded as one."))]},
    {id:"visionpres",n1:L("미래 비전 총장","Visionary President"),t1:L("관악의 설계자","Architect of Gwanak"),d1:L("연구와 교육, 다음 백 년의 지도를 그린다","Chart the next century of research and education"),
      p1:{study:0.12,luck:0.04},pd1:L("공부 인정 +12%, 사건 운 +4%","Study credit +12%, event luck +4%"),cap:{INT:3},
      act:actBld(L("🏛️ 미래 캠퍼스 결재 회의 (40분)","🏛️ Future-campus council (40 min)"),L("행정관","Administration Building"),b=>b===G.ADMIN,40,8,"work","spec:visionpres",{xp:40,rep:3,why:L("비전 회의","Vision council")},L("장학과 연구 인프라 확대안에 서명했다. 인맥 +3","Signed scholarship and research expansion plans. +3 connections")),
      q1:[dd("admin",L("행정관 발전 계획 검토","Review master plan at Admin Building"),35,L("다음 10년의 핵심 과제 셋이 정리됐다.","Three flagship goals set for the next decade.")),go("kyu",L("규장각에서 학교 역사 되짚기","Reflect on university history at Kyujanggak"))],
      n2:L("관악 혁신 총장","Innovator President"),t2:L("미래를 여는 문","Gate to the Future"),p2:{study:0.1},o1:{face:"roundglass"},o2:{neck:"bowtie"},
      q2:[cnt("walk",8000,L("단과대 순방 8km","Tour 8km across colleges")),go("eng",L("공대 연구단지 시찰","Inspect Engineering complex")),dd("admin",L("행정관 글로벌 학술 협약","Global academic pact at Admin Building"),50,L("세계 대학들과의 공동 연구 길이 열렸다.","Opened joint research avenues worldwide."))],
      n3:L("관악 명예의 총장","President Emeritus of Gwanak"),t3:L("진리의 등불","Beacon of Veritas"),p3:{study:0.12,luck:0.04},o3:{fx:"fxstar"},
      q3:[cnt("walk",15000,L("캠퍼스 순방 15km 더","15km more campus rounds")),go("top",L("관악산 능선에서 캠퍼스 조망","Survey campus from Gwanaksan ridge")),dd("admin",L("행정관 백년 비전 선포","Proclaim Centennial Vision at Admin Building"),60,L("관악의 다음 백 년이 오늘 힘차게 열렸다.","Gwanak's next century opened brightly today."))]}
  ]);

  return {S,J};
}

function install(){
  PK=window.Peak;PX=PK&&PK._ext;G=window.__g;A=window.RPG&&window.RPG._;R=window.__rpg;
  if(!PK||!PX||!G||!A||!R)return false;
  const {S,J}=buildDefs();
  for(const role in S){
    if(!PK.SPECS[role]){PK.SPECS[role]=S[role];ADDED.push(role);}
  }
  for(const id in J){
    if(!PK.JOBX[id])PK.JOBX[id]=J[id];
  }
  window.JobSpecs.ready=true;
  console.log("[JobSpecs] ready:",ADDED.length,"roles");
  return true;
}

window.JobSpecs={ready:false,ROLES:ADDED,install};
function boot(){if(!install())setTimeout(boot,350);}
boot();
})();
