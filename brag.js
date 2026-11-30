/* 자랑거리와 업적 도감 (brag.js) — window.Brag
   사용자 요청(2026-11-29): "자랑할 수 있는 요소를 넣어. 수집도 극악으로 어려운 것도 추가하고, 여러가지 재미있는 읽을거리도 제공해."
   - 업적: 다섯 등급(일반 5점, 고급 10점, 희귀 25점, 영웅 50점, 전설 100점), 숨은 업적은 처음엔 ???로 보이고 진행하면 힌트가 한 단계씩 열린다.
     조건은 다른 모듈의 공개 상태를 읽기만 한다(없으면 0). 2초마다 한 번 검사, 매 프레임 일은 걷기 거리 셈뿐.
   - 이 파일이 업적 엔진과 창(🏆 자랑거리)을 맡고, 다른 파일이 탭과 기록을 붙인다:
       brag-show.js 프로필 카드(PNG 자랑하기), 진열장(기숙사 방 트로피, 진열장 코드), 희귀 칭호, 오라와 발자국
       brag-rare.js 극악 수집(변종 몬스터, 때와 곳 조합, 옥상 탐방, 24절기와 열두 달)
       brag-read.js 읽을거리(관악 커뮤니티 명예의 전당, 관악당 주간호, 건물 안내문, 도서관 책)
   - 여는 곳: 🎐 놀거리의 '🏆 자랑거리', 게임 메뉴(Tab) '업적, 칭호' 탭 위 버튼.
   - 저장: localStorage gwanak-brag-v1(멀티 서버 저장에 함께 실린다) + RPGSave.register("brag").
   외부 API: window.Brag = {S, ACH, def(a), tab(id,label,render), open(tab), close(), check(), points(), got(id), on(ev,fn), emit, mark(k,n), save(),
     TIERS, near(k,r), month(), mday(), cond helpers} */
(function(){
"use strict";
if(window.Brag)return;
const KEY="gwanak-brag-v1";
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const F=(s,...v)=>{let i=0;return String(s).replace(/\{#\}|\{s\}/g,()=>{const x=v[i++];return x==null?"":typeof x==="number"?x.toLocaleString():x;});};
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v==null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const realDay=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const TEST=!!(typeof navigator!=="undefined"&&navigator.webdriver);
let G=null;

/* ───────── 상태 ───────── */
const S0=()=>({v:1,got:{},seen:{},hint:{},walk:0,rainWalk:0,nightMin:0,jahaMin:0,days:{},rdays:{},stillMax:0,
  read:{},readN:{},liked:{},clues:{},issues:{},arts:{},books:{},plaques:{},roof:{},roofTry:{},combo:{},vars:{},terms:{},months:{},
  cards:0,shares:0,cardOdd:0,lowLvAch:0,showcase:[],flags:{},wkBase:null});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(_){}
let dirty=false;const save=()=>{dirty=false;try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const touch=()=>{dirty=true;};

/* ───────── 등급 ───────── */
const TIERS={1:{n:L("일반","Common"),p:5,c:"#b9c2cc"},2:{n:L("고급","Uncommon"),p:10,c:"#6fd69a"},3:{n:L("희귀","Rare"),p:25,c:"#6fa8ff"},
  4:{n:L("영웅","Epic"),p:50,c:"#c58bff"},5:{n:L("전설","Legendary"),p:100,c:"#ffcc4d"}};
const CATN={grow:L("성장","Growth"),walk:L("탐험","Exploration"),coll:L("수집","Collection"),life:L("생활","Campus life"),read:L("읽을거리","Reading"),
  time:L("시간","Time"),rare:L("극악","Extreme"),brag:L("자랑","Bragging"),hide:L("숨은 업적","Hidden")};

/* ───────── 다른 모듈 값 읽기 ───────── */
const R=()=>window.__rpg||{};
const lv=()=>T(()=>Math.max(R().lv||1,window.Peak&&Peak.hiLv?Peak.hiLv():0),1);
const P=()=>T(()=>G.P,{});
const size=x=>x?(x.size!=null?x.size:x.length!=null?x.length:Object.keys(x).length):0;
const keysN=o=>o?Object.keys(o).length:0;
const peak=()=>T(()=>Peak.Z,null);
const wild=()=>T(()=>Wild.S,null);
const V={
  lv,fame:()=>T(()=>peak().rn.rank,0),raid:()=>T(()=>peak().raid.clears,0),wk:()=>T(()=>peak().wkTotal,0),
  titles:()=>T(()=>RPGX._more.M.titles.size,0),badges:()=>T(()=>P().badges.size,0),
  km:()=>S.walk/1000,rainKm:()=>S.rainWalk/1000,dexB:()=>T(()=>P().dexB.size,0),dexC:()=>T(()=>P().dexC.size,0),dexF:()=>T(()=>P().dexF.size,0),
  cells:()=>T(()=>Explore.S.cells.length,0),vista:()=>T(()=>Explore.S.vista.length,0),frag:()=>T(()=>Explore.S.frag.length,0),
  stamps:()=>T(()=>keysN(Tour.S.stamps),0),stampsAll:()=>T(()=>Tour.LM.length,99),
  light:()=>T(()=>Collect.S.got.length,0),golf:()=>T(()=>Collect.S.golf.length,0),
  wild:()=>T(()=>keysN(wild().reg),0),wildAll:()=>T(()=>Wild.WILD.length,75),shiny:()=>T(()=>keysN(wild().shiny),0),wins:()=>T(()=>wild().win,0),
  lex:()=>T(()=>Lexicon.S.w.length,0),lexAll:()=>T(()=>Lexicon.W.length,42),quirk:()=>T(()=>Quirks.count(),0),quirkAll:()=>T(()=>Quirks.LIST.length,17),
  tales:()=>T(()=>keysN(Memes.S.tales),0),leg:()=>T(()=>keysN(Legends.S.done),0),eggs:()=>T(()=>keysN(Legends.S.eggs),0),
  friends:()=>T(()=>G.npcs.filter(m=>m.met).length,0),rep:()=>T(()=>P().rep,0),pay:()=>T(()=>P().pay,0),dorm:()=>T(()=>DormRoom.score().s,0),
  days:()=>keysN(S.days),rdays:()=>keysN(S.rdays),nightH:()=>S.nightMin/60,jahaH:()=>S.jahaMin/60,
  read:()=>keysN(S.read),liked:()=>keysN(S.liked),clues:()=>keysN(S.clues),issues:()=>keysN(S.issues),arts:()=>keysN(S.arts),
  chapters:()=>keysN(S.books),plaques:()=>keysN(S.plaques),roof:()=>keysN(S.roof),combo:()=>keysN(S.combo),vars:()=>keysN(S.vars),
  terms:()=>keysN(S.terms),months:()=>keysN(S.months),cards:()=>S.cards,shares:()=>S.shares,show:()=>S.showcase.length,
  ach:()=>keysN(S.got),pts:()=>points()};
/* 다른 파일이 총량을 알려 준다(읽을거리 수, 옥상 수 등). 없으면 기본값 */
const TOT={posts:64,postsAll:64,arts:24,books:4,chapters:18,plaques:16,roofs:150,combos:12,vars:6};

/* ───────── 업적 정의 ───────── */
const ACH=[],BY={};
/* def({id,cat,t(등급),ic,n,d,v:()=>값,goal,hide:[힌트1,힌트2]|true}) */
function def(a){if(!a||!a.id||BY[a.id])return null;a.t=Math.max(1,Math.min(5,a.t|0||1));a.goal=a.goal==null?1:a.goal;ACH.push(a);BY[a.id]=a;return a;}
const A=(id,cat,t,ic,n,d,v,goal,hide)=>def({id,cat,t,ic,n,d,v,goal,hide});
const tot=k=>()=>TOT[k];

/* 성장 */
A("lv5","grow",1,"🌱",L("관악 적응 완료","Settled in"),L("레벨 5가 되기","Reach Lv 5"),V.lv,5);
A("lv10","grow",1,"🎒",L("두 자리 레벨","Double digits"),L("레벨 10이 되기","Reach Lv 10"),V.lv,10);
A("lv20","grow",2,"📈",L("고학번의 여유","Upperclass ease"),L("레벨 20이 되기","Reach Lv 20"),V.lv,20);
A("lv30","grow",3,"🏔️",L("관악 중턱","Halfway up Gwanaksan"),L("레벨 30이 되기","Reach Lv 30"),V.lv,30);
A("lv40","grow",3,"⛰️",L("3차 전직의 문턱","Third class threshold"),L("레벨 40이 되기","Reach Lv 40"),V.lv,40);
A("lv50","grow",4,"🗻",L("지하 서고의 열쇠","Key to the deep stacks"),L("레벨 50이 되기","Reach Lv 50"),V.lv,50);
A("lv75","grow",4,"🌋",L("지역 전설","Local legend"),L("레벨 75가 되기","Reach Lv 75"),V.lv,75);
A("lv100","grow",5,"💯",L("백 번째 계단","The hundredth step"),L("레벨 100이 되기","Reach Lv 100"),V.lv,100);
A("fame1","grow",2,"🌟",L("이름이 알려지다","Known around campus"),L("명성 1등급","Fame rank 1"),V.fame,1);
A("fame10","grow",3,"✨",L("소문난 사람","Talk of the campus"),L("명성 10등급","Fame rank 10"),V.fame,10);
A("fame50","grow",5,"🌠",L("관악의 별","Star of Gwanak"),L("명성 50등급","Fame rank 50"),V.fame,50);
A("raid1","grow",2,"⚔️",L("연쇄 보스 완주","Boss gauntlet cleared"),L("중앙도서관 연쇄 보스 1번 완주","Clear the library boss gauntlet once"),V.raid,1);
A("raid10","grow",3,"🗡️",L("연쇄 보스 단골","Gauntlet regular"),L("연쇄 보스 10번 완주","Clear the gauntlet 10 times"),V.raid,10);
A("raid50","grow",4,"🛡️",L("끝없는 결재 서류 탑","Endless paperwork tower"),L("연쇄 보스 50번 완주","Clear the gauntlet 50 times"),V.raid,50);
A("wk10","grow",2,"📆",L("주간 도전 열 개","Ten weekly challenges"),L("주간 도전 10개 해내기","Finish 10 weekly challenges"),V.wk,10);
A("wk60","grow",4,"🗓️",L("주간 도전 장인","Weekly challenge master"),L("주간 도전 60개 해내기","Finish 60 weekly challenges"),V.wk,60);
A("ttl10","grow",2,"🏷️",L("칭호 수집가","Title collector"),L("칭호 10개","Earn 10 titles"),V.titles,10);
A("ttl30","grow",3,"🎖️",L("이름표가 모자라","Not enough name tags"),L("칭호 30개","Earn 30 titles"),V.titles,30);
A("ttl60","grow",4,"🏵️",L("칭호 백과사전","Walking title encyclopedia"),L("칭호 60개","Earn 60 titles"),V.titles,60);
A("bdg20","grow",2,"📛",L("배지 스무 개","Twenty badges"),L("업적 배지 20개","Collect 20 badges"),V.badges,20);
A("bdg50","grow",3,"🧷",L("가방이 배지로 무거워","Backpack heavy with badges"),L("업적 배지 50개","Collect 50 badges"),V.badges,50);
/* 탐험 */
A("km5","walk",1,"👟",L("첫 5킬로","First 5 km"),L("캠퍼스를 5km 걷기","Walk 5 km on campus"),V.km,5);
A("km42","walk",2,"🏃",L("관악 마라톤","Gwanak marathon"),L("모두 합쳐 42.195km 걷기","Walk 42.195 km in total"),V.km,42.195);
A("km100","walk",3,"🥾",L("신발 밑창 교체 시기","Time for new soles"),L("모두 합쳐 100km 걷기","Walk 100 km in total"),V.km,100);
A("km500","walk",4,"🧭",L("관악 순례자","Gwanak pilgrim"),L("모두 합쳐 500km 걷기","Walk 500 km in total"),V.km,500);
A("km2000","walk",5,"🌏",L("서울에서 부산까지 다섯 번","Seoul to Busan five times"),L("모두 합쳐 2,000km 걷기","Walk 2,000 km in total"),V.km,2000);
A("dexB20","walk",1,"🏢",L("동 번호 초보","Building number beginner"),L("건물 20곳 도감","Log 20 buildings"),V.dexB,20);
A("dexB60","walk",2,"🏬",L("동 번호로 대화 가능","Fluent in building numbers"),L("건물 60곳 도감","Log 60 buildings"),V.dexB,60);
A("dexB120","walk",3,"🏙️",L("걸어 다니는 지도","Walking map"),L("건물 120곳 도감","Log 120 buildings"),V.dexB,120);
A("dexB170","walk",4,"🗺️",L("관악 측량사","Gwanak surveyor"),L("건물 170곳 도감","Log 170 buildings"),V.dexB,170);
A("cell150","walk",2,"🌫️",L("안개 걷어 내기","Clearing the fog"),L("탐험 지도 150칸 밝히기","Reveal 150 map cells"),V.cells,150);
A("cell500","walk",3,"🔦",L("안개 없는 관악","Fogless Gwanak"),L("탐험 지도 500칸 밝히기","Reveal 500 map cells"),V.cells,500);
A("vista6","walk",2,"🔭",L("전망 포인트 완주","Every viewpoint"),L("전망 포인트 6곳","All 6 viewpoints"),V.vista,6);
A("frag14","walk",3,"⏳",L("시간의 조각 맞추기","Pieces of time"),L("시간의 조각 14개","All 14 time fragments"),V.frag,14);
A("stamp10","walk",1,"📮",L("스탬프 열 개","Ten stamps"),L("여행 스탬프 10개","Collect 10 tour stamps"),V.stamps,10);
A("stamp30","walk",2,"📒",L("스탬프 수첩 두툼","Thick stamp book"),L("여행 스탬프 30개","Collect 30 tour stamps"),V.stamps,30);
A("stampAll","walk",4,"🏁",L("관악 여행 완주","Tour complete"),L("여행 스탬프 전부","Every tour stamp"),V.stamps,V.stampsAll);
A("roof10","walk",3,"🪜",L("옥상 탐방가","Rooftop visitor"),L("건물 옥상 10곳 올라가기","Visit 10 rooftops"),V.roof,10);
A("roof50","walk",4,"🌇",L("옥상 수집가","Rooftop collector"),L("건물 옥상 50곳 올라가기","Visit 50 rooftops"),V.roof,50);
A("roofAll","walk",5,"🏙️",L("관악 옥상 정복","Every rooftop in Gwanak"),L("문 열리는 시각을 맞춰 모든 건물 옥상 올라가기","Time every rooftop door and visit them all"),V.roof,tot("roofs"));
/* 수집 */
A("lit50","coll",1,"💡",L("빛알 쉰 개","Fifty light orbs"),L("빛알 50개","Collect 50 light orbs"),V.light,50);
A("lit150","coll",2,"🔆",L("빛알 백오십","150 light orbs"),L("빛알 150개","Collect 150 light orbs"),V.light,150);
A("lit250","coll",4,"🌕",L("빛알 완전 수집","Every light orb"),L("빛알 250개 전부","All 250 light orbs"),V.light,250);
A("golf18","coll",3,"⛳",L("녹슨 골프공 18홀","Rusty golf balls, 18 holes"),L("녹슨 골프공 18개","All 18 rusty golf balls"),V.golf,18);
A("wild10","coll",1,"📸",L("관악 몬스터 열 종","Ten campus monsters"),L("몬스터 도감 10종","Log 10 monsters"),V.wild,10);
A("wild30","coll",2,"📷",L("몬스터 박사 과정","Monster PhD student"),L("몬스터 도감 30종","Log 30 monsters"),V.wild,30);
A("wild60","coll",3,"🎞️",L("몬스터 박사 학위","Monster doctorate"),L("몬스터 도감 60종","Log 60 monsters"),V.wild,60);
A("wildAll","coll",4,"📚",L("관악 몬스터 도감 완성","Monster guide complete"),L("몬스터 도감 전부","Every monster"),V.wild,V.wildAll);
A("shiny1","coll",2,"✨",L("반짝이를 만나다","First shiny"),L("반짝이 몬스터 1종 도감","Log 1 shiny monster"),V.shiny,1);
A("shiny10","coll",4,"💫",L("반짝이 수집가","Shiny collector"),L("반짝이 몬스터 10종 도감","Log 10 shiny monsters"),V.shiny,10);
A("win50","coll",2,"💪",L("기세 겨루기 50승","Fifty standoff wins"),L("겨루기 50번 이기기","Win 50 standoffs"),V.wins,50);
A("win300","coll",3,"🥊",L("관악의 기세","Unstoppable"),L("겨루기 300번 이기기","Win 300 standoffs"),V.wins,300);
A("cat5","coll",1,"🐈",L("고양이 다섯 친구","Five cat friends"),L("고양이 도감 5마리","Log 5 cats"),V.dexC,5);
A("food10","coll",1,"🍱",L("학식 탐험가","Cafeteria explorer"),L("학식 도감 10가지","Log 10 cafeteria dishes"),V.dexF,10);
A("food30","coll",2,"🍛",L("학식 평론가","Cafeteria critic"),L("학식 도감 30가지","Log 30 cafeteria dishes"),V.dexF,30);
A("lexAll","coll",3,"📖",L("관악어 능통","Fluent in campus slang"),L("관악어 사전 전부","Fill the campus dictionary"),V.lex,V.lexAll);
A("quirk10","coll",2,"🤪",L("딴짓 전문가","Professional dawdler"),L("딴짓 도감 10칸","10 quirks noticed"),V.quirk,10);
A("quirkAll","coll",3,"🌀",L("딴짓의 끝","The end of dawdling"),L("딴짓 도감 전부","Every quirk"),V.quirk,V.quirkAll);
A("tale25","coll",2,"🗣️",L("썰 수첩","Story notebook"),L("일화 25개 듣기","Hear 25 campus stories"),V.tales,25);
A("leg10","coll",1,"📜",L("전설 입문","Legend novice"),L("전설 10개 풀기","Solve 10 legends"),V.leg,10);
A("leg40","coll",2,"🗝️",L("전설 탐정","Legend detective"),L("전설 40개 풀기","Solve 40 legends"),V.leg,40);
A("leg100","coll",3,"🐉",L("전설 사냥꾼","Legend hunter"),L("전설 100개 풀기","Solve 100 legends"),V.leg,100);
A("leg200","coll",4,"🔮",L("관악 신화학자","Gwanak mythologist"),L("전설 200개 풀기","Solve 200 legends"),V.leg,200);
A("egg15","coll",2,"🥚",L("이스터에그 열다섯","Fifteen easter eggs"),L("이스터에그 15개","Find 15 easter eggs"),V.eggs,15);
A("egg40","coll",3,"🐣",L("이스터에그 장인","Easter egg artisan"),L("이스터에그 40개","Find 40 easter eggs"),V.eggs,40);
/* 생활 */
A("fr10","life",1,"🤝",L("아는 얼굴 열 명","Ten familiar faces"),L("사람 10명 만나기","Meet 10 people"),V.friends,10);
A("fr40","life",2,"👥",L("인사하느라 바쁨","Busy saying hi"),L("사람 40명 만나기","Meet 40 people"),V.friends,40);
A("rep100","life",2,"💬",L("인맥 부자","Well connected"),L("인맥 100","Reach 100 connections"),V.rep,100);
A("pay1m","life",2,"💰",L("관악페이 백만","A million Gwanak Pay"),L("관악페이 100만 원 모으기","Hold 1,000,000 won"),V.pay,1e6);
A("pay10m","life",4,"🏦",L("관악페이 천만","Ten million Gwanak Pay"),L("관악페이 1,000만 원 모으기","Hold 10,000,000 won"),V.pay,1e7);
A("dormS","life",2,"🏠",L("사감 표창","Dorm inspector's praise"),L("기숙사 방 점검 85점","Score 85 in room inspection"),V.dorm,85);
A("dorm100","life",4,"🏡",L("만점 방","Perfect room"),L("기숙사 방 점검 100점","Score 100 in room inspection"),V.dorm,100);
A("night10","life",2,"🌙",L("밤 산책자","Night walker"),L("밤 10시부터 새벽 4시 사이 바깥에서 10시간 보내기","Spend 10 hours outdoors between 22:00 and 04:00"),V.nightH,10);
A("rain3","life",2,"☔",L("빗속을 걷는 사람","Walking in the rain"),L("비 오는 날 3km 걷기","Walk 3 km in the rain"),V.rainKm,3);
A("rain20","life",3,"🌧️",L("우산은 장식","Umbrellas are decor"),L("비 오는 날 20km 걷기","Walk 20 km in the rain"),V.rainKm,20);
/* 읽을거리 */
A("rd10","read",1,"📰",L("명예의 전당 구경꾼","Hall of Fame lurker"),L("명예의 전당 글 10개 읽기","Read 10 Hall of Fame posts"),V.read,10);
A("rd40","read",2,"🗞️",L("명예의 전당 고인물","Hall of Fame regular"),L("명예의 전당 글 40개 읽기","Read 40 Hall of Fame posts"),V.read,40);
A("rdAll","read",3,"🏛️",L("명예의 전당 정독","Read the whole Hall of Fame"),L("명예의 전당 글 전부 읽기","Read every Hall of Fame post"),V.read,tot("postsAll"));
A("lk50","read",2,"👍",L("추천 요정","Upvote fairy"),L("글 50개 추천하기","Upvote 50 posts"),V.liked,50);
A("clue3","read",2,"🔍",L("행간을 읽는 사람","Reading between the lines"),L("게시판에서 단서 글 3개 찾기","Find 3 clue posts on the board"),V.clues,3);
A("clueAll","read",3,"🕵️",L("게시판 탐정","Board detective"),L("단서 글 전부 찾기","Find every clue post"),V.clues,12);
A("news5","read",1,"📃",L("관악당 구독자","Gwanakdang subscriber"),L("관악당 주간호 5부 모으기","Collect 5 weekly issues"),V.issues,5);
A("news20","read",2,"📚",L("관악당 수집가","Gwanakdang collector"),L("주간호 20부 모으기","Collect 20 weekly issues"),V.issues,20);
A("news52","read",5,"🗃️",L("관악당 일 년 치","A full year of Gwanakdang"),L("주간호 52부, 게임 속 일 년 치 모으기","Collect 52 issues, one in-game year"),V.issues,52);
A("artAll","read",3,"✒️",L("기사 전부 읽음","Read every article"),L("관악당 기사 전부 읽기","Read every Gwanakdang article"),V.arts,tot("arts"));
A("book1","read",1,"📕",L("한 권 다 읽음","Finished a book"),L("도서관 책 한 권 끝까지 읽기","Finish one library book"),()=>T(()=>Brag.booksDone(),0),1);
A("bookAll","read",3,"📚",L("관악 독서왕","Gwanak bookworm"),L("도서관 책 전부 읽기","Finish every library book"),()=>T(()=>Brag.booksDone(),0),tot("books"));
A("plq5","read",1,"🪧",L("안내문 읽는 사람","Plaque reader"),L("건물 안내문 5개 읽기","Read 5 building plaques"),V.plaques,5);
A("plqAll","read",3,"🏛️",L("걸어 다니는 연혁","Walking campus history"),L("건물 안내문 전부 읽기","Read every building plaque"),V.plaques,tot("plaques"));
/* 시간 */
A("day7","time",1,"📅",L("관악에서 일주일","A week in Gwanak"),L("게임 속 7일 보내기","Spend 7 in-game days"),V.days,7);
A("day28","time",2,"🗓️",L("한 달 살기","A month here"),L("게임 속 28일 보내기","Spend 28 in-game days"),V.days,28);
A("day112","time",3,"🍂",L("한 학기를 다 산 사람","A whole semester"),L("게임 속 112일 보내기","Spend 112 in-game days"),V.days,112);
A("day365","time",5,"🎂",L("관악에서 일 년","A year in Gwanak"),L("게임 속 365일 보내기","Spend 365 in-game days"),V.days,365);
A("rd7","time",2,"☀️",L("일주일 개근","Seven real days"),L("실제 날짜로 7일 접속","Play on 7 real days"),V.rdays,7);
A("rd30","time",3,"🌤️",L("한 달 개근","Thirty real days"),L("실제 날짜로 30일 접속","Play on 30 real days"),V.rdays,30);
A("rd100","time",5,"🌈",L("백 일 동안 관악","A hundred days of Gwanak"),L("실제 날짜로 100일 접속","Play on 100 real days"),V.rdays,100);
A("month12","time",5,"🦆",L("열두 달 자하연","Twelve months at Jahayeon"),L("게임 속 열두 달 모두 자하연에 들르기","Visit Jahayeon in every in-game month"),V.months,12);
A("term6","time",3,"🌾",L("절기 수첩","Solar term notebook"),L("24절기 가운데 6개를 그날 캠퍼스에서 맞기","Be on campus on 6 of the 24 solar terms"),V.terms,6);
A("term24","time",5,"🎋",L("24절기를 다 맞은 사람","All 24 solar terms"),L("24절기를 모두 그날 캠퍼스에서 맞기","Be on campus on all 24 solar terms"),V.terms,24);
/* 극악 */
A("var1","rare",4,"🌈",L("천에 하나","One in a thousand"),L("극악 변종 몬스터 처음 도감에 싣기","Log your first ultra rare variant"),V.vars,1);
A("var3","rare",5,"🦄",L("변종 사냥꾼","Variant hunter"),L("극악 변종 3종","Log 3 ultra rare variants"),V.vars,3);
A("varAll","rare",5,"👑",L("변종 도감 완성","Variant guide complete"),L("극악 변종 전부","Log every ultra rare variant"),V.vars,tot("vars"));
A("cmb1","rare",3,"🌕",L("때와 곳을 아는 자","Right place, right time"),L("때와 곳 조합 1개 맞추기","Hit 1 time and place combo"),V.combo,1);
A("cmb5","rare",4,"🌗",L("관악 천문대","Gwanak observatory"),L("때와 곳 조합 5개","Hit 5 combos"),V.combo,5);
A("cmbAll","rare",5,"🌌",L("관악의 모든 순간","Every moment of Gwanak"),L("때와 곳 조합 전부","Hit every combo"),V.combo,tot("combos"));
/* 자랑 */
A("card1","brag",1,"🪪",L("나를 소개합니다","Introducing me"),L("프로필 카드 만들기","Make a profile card"),V.cards,1);
A("share5","brag",2,"📣",L("자랑은 다섯 번까지","Bragging, five times"),L("자랑하기 5번","Brag 5 times"),V.shares,5);
A("show6","brag",3,"🏆",L("진열장이 꽉 찼다","A full trophy case"),L("진열장에 기념품 6개","6 items in your trophy case"),V.show,6);
A("pts500","brag",3,"🥉",L("업적 점수 500","500 achievement points"),L("업적 점수 500점","Reach 500 points"),V.pts,500);
A("pts2000","brag",4,"🥈",L("업적 점수 2,000","2,000 achievement points"),L("업적 점수 2,000점","Reach 2,000 points"),V.pts,2000);
A("pts5000","brag",5,"🥇",L("업적 점수 5,000","5,000 achievement points"),L("업적 점수 5,000점","Reach 5,000 points"),V.pts,5000);
A("ach50","brag",3,"🎯",L("업적 쉰 개","Fifty achievements"),L("업적 50개","Earn 50 achievements"),V.ach,50);
A("ach100","brag",5,"🏅",L("업적 백 개","A hundred achievements"),L("업적 100개","Earn 100 achievements"),V.ach,100);
/* 숨은 업적: hide = [첫 힌트, 둘째 힌트] */
const flag=k=>()=>S.flags[k]?1:0;
A("h_midnight","hide",2,"🕛",L("자정의 정문","Midnight at the gate"),L("자정 정각에 정문 아래 서 있기","Stand under the main gate at midnight"),flag("midnight"),1,[L("하루가 바뀌는 순간","The moment the day turns"),L("'샤' 아래에서","Under the big gate")]);
A("h_still","hide",1,"🗿",L("관악의 돌부처","Stone Buddha of Gwanak"),L("바깥에서 실제 시간 10분 동안 꼼짝 않기","Stand still outdoors for 10 real minutes"),()=>S.stillMax/60,10,[L("아무것도 하지 않는 것도 업적","Doing nothing counts"),L("10분이면 된다","Ten minutes will do")]);
A("h_broke","hide",1,"🪙",L("텅장","Empty wallet"),L("관악페이가 0원이 되기","Hit 0 won of Gwanak Pay"),flag("broke"),1,[L("지갑을 열어 보면","Check your wallet"),L("다 쓰면 알게 된다","Spend it all")]);
A("h_reread","hide",1,"🔁",L("정독러","Close reader"),L("같은 명예의 전당 글 10번 읽기","Read the same Hall of Fame post 10 times"),()=>Math.max(0,...Object.values(S.readN)),10,[L("좋은 글은 또 읽는다","Good posts deserve rereads"),L("한 글만 열 번","One post, ten times")]);
A("h_444","hide",2,"🌑",L("새벽 4시 44분의 자랑","Bragging at 4:44"),L("게임 속 4시 44분에 프로필 카드 만들기","Make a profile card at 4:44 in game"),flag("c444"),1,[L("시계를 보고 자랑하기","Mind the clock when you brag"),L("숫자 셋이 같은 새벽","Three matching digits before dawn")]);
A("h_early","hide",2,"⚡",L("벼락 성실","Overachiever"),L("레벨 5 이하일 때 업적 15개","Earn 15 achievements at Lv 5 or below"),()=>S.lowLvAch,15,[L("레벨이 낮을 때만","Only while your level is low"),L("업적부터 모으는 새내기","A freshman who hoards achievements")]);
A("h_sunrise","hide",3,"🌄",L("해 뜨는 연주대 쪽","Sunrise up the ridge"),L("게임 속 6시에 관악산 높은 곳(해발 400m 위) 서 있기","Stand high on Gwanaksan (400 m+) at 6:00"),flag("sunrise"),1,[L("높은 곳, 이른 시각","High up, early"),L("해발 400m, 6시","400 m up at 6:00")]);
A("h_jaha","hide",1,"🦆",L("자하연 붙박이","Jahayeon fixture"),L("자하연 곁에서 게임 속 3시간 보내기","Spend 3 in-game hours by Jahayeon"),V.jahaH,3,[L("오리와 친해지려면","To befriend the ducks"),L("연못 곁에 오래","Linger by the pond")]);
A("h_likeAll","hide",3,"💗",L("모두에게 추천을","Upvotes for everyone"),L("명예의 전당 글 전부 추천하기","Upvote every Hall of Fame post"),V.liked,tot("postsAll"),[L("손가락이 아플 만큼","Until your finger hurts"),L("한 글도 빼지 않고","Leave no post behind")]);
A("h_aura","hide",2,"🔥",L("기운이 다르다","Different vibes"),L("희귀 오라를 두르고 다니기","Wear a rare aura"),flag("aura"),1,[L("옷장의 머리 위 효과","The head effect in your wardrobe"),L("잠긴 오라를 열어 입기","Unlock and wear an aura")]);
A("h_roofTry","hide",1,"🔒",L("잠긴 옥상 문","Locked roof door"),L("잠긴 옥상 문 20번 두드리기","Knock on locked roof doors 20 times"),()=>Object.values(S.roofTry).reduce((a,b)=>a+(+b||0),0),20,[L("문이 늘 열려 있진 않다","Doors are not always open"),L("옥상 문 앞에서","At the roof door")]);
A("h_selfnews","hide",3,"📸",L("1면의 주인공","Front page"),L("관악당 주간호 1면에 내 이름이 실리기","Get your name on the Gwanakdang front page"),flag("front"),1,[L("신문이 나를 본다","The paper is watching"),L("한 주에 크게 해내면","Do something big in a week")]);
A("h_moonless","hide",2,"🌚",L("그믐밤 버들골","Moonless Beodeulgol"),L("그믐 무렵 자정에 버들골에 서 있기","Stand in Beodeulgol at midnight near the new moon"),flag("newmoon"),1,[L("달이 없는 밤","A night without a moon"),L("버들골, 자정","Beodeulgol, midnight")]);

/* ───────── 점수, 진행 ───────── */
const gv=a=>{let g=typeof a.goal==="function"?T(a.goal,1):a.goal;return Math.max(1,+g||1);};
const pv=a=>Math.max(0,+T(a.v,0)||0);
function points(){let p=0;for(const id in S.got){const a=BY[id];if(a)p+=TIERS[a.t].p;}return p;}
const got=id=>!!S.got[id];
const stage=a=>{if(!a.hide||got(a.id))return 3;const h=S.hint[a.id]||0;const f=pv(a)/gv(a);return Math.max(h,f>=2/3?2:f>=1/3||pv(a)>0&&gv(a)<=1?1:0);};
const LS={};const on=(ev,fn)=>{(LS[ev]=LS[ev]||[]).push(fn);};
const emit=(ev,...a)=>{for(const f of LS[ev]||[])try{f(...a);}catch(e){console.warn("Brag",ev,e);}};
function notify(t,o){try{if(window.FunHub)return FunHub.notify(t,Object.assign({src:"brag"},o||{}));}catch(_){}try{G.toast(t);}catch(_){}}
let checking=false;
function check(quiet){if(checking)return 0;checking=true;let n=0;
  try{for(let pass=0;pass<2;pass++){for(const a of ACH){if(S.got[a.id])continue;if(pv(a)>=gv(a)){S.got[a.id]={t:Date.now(),d:T(()=>G.dayIdx(),0)};n++;
      if(lv()<=5)S.lowLvAch++;touch();if(!quiet)earned(a);emit("earn",a);}}}}
  finally{checking=false;}
  if(n&&dirty)save();return n;}
function earned(a){const t=TIERS[a.t];notify(F(L("🏆 업적 달성: {s} ({s}, +{#}점)","🏆 Achievement: {s} ({s}, +{#} pts)"),a.ic+" "+a.n,t.n,t.p));snd(a.t>=4?"badge":"good");
  if(a.t>=3)try{G.post(L("관악당봇","Gwanakdang bot"),F(L("누군가 {s} 업적 '{s}'을 달성했습니다","Someone earned the {s} achievement '{s}'"),t.n,a.n));}catch(_){}}

/* ───────── 걷기, 시간, 장소 셈 (0.5초마다) ───────── */
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const ptOf=k=>T(()=>{if(k==="jaha"){const a=G.JAHA;return a.c||cen(a.p);}if(k==="budle"){const a=G.BUDLE;return a.c||cen(a.p);}if(k==="gate")return G.GATE;
  if(k==="lib")return G.LIB.c;if(k==="admin")return G.ADMIN.c;if(k==="su")return G.SU.c;if(k==="eng"){const b=G.BYDONG&&G.BYDONG.get("301");return b?b.c:null;}
  if(k&&k.c)return k.c;if(Array.isArray(k))return k;const b=G.BYDONG&&G.BYDONG.get(String(k));return b?b.c:null;},null);
const near=(k,r)=>{const c=ptOf(k);return !!c&&Math.hypot(P().x-c[0],P().z-c[1])<r;};
const gdate=()=>new Date(2026,2,2+T(()=>G.dayIdx(),0));
const month=()=>gdate().getMonth()+1,mday=()=>gdate().getDate();
const hour=()=>T(()=>G.hourOf(),12);
const outdoor=()=>T(()=>!P().inside&&!P().riding,true);
let WX={rain:false,heavy:false};
addEventListener("gwanak:weather",e=>{const d=e.detail||{};WX.rain=!!d.rain;WX.heavy=!!d.heavy;});
const raining=()=>WX.rain||T(()=>!!G.RAIN.visible,false);
const snowing=()=>raining()&&[12,1,2].includes(month());
/* 달의 위상(0 새 달, 0.5 보름): 게임 날짜 기준. 2000-01-06 18:14 UTC 새 달에서 잰다 */
const moon=()=>{const jd=2461101.5+T(()=>G.dayIdx(),0)+(hour()-9)/24;let p=((jd-2451550.26)/29.530588853)%1;if(p<0)p+=1;return p;};
const fullMoon=()=>Math.abs(moon()-0.5)<0.045;const newMoon=()=>{const p=moon();return p<0.045||p>0.955;};
const alt=()=>T(()=>G.hAt(P().x,P().z),0);
let last=null,stillT=0,lastMin=null,lt=0;
function tick(){if(!G||!G.P)return;const p=P(),now=performance.now();const dt=lt?Math.min(2,(now-lt)/1000):0.5;lt=now;
  if(last){const d=Math.hypot(p.x-last[0],p.z-last[1]);if(d>0.05&&d<dt*16&&!p.riding){S.walk+=d;if(raining()&&outdoor())S.rainWalk+=d;stillT=0;touch();}
    else if(d<=0.05&&outdoor()&&document.visibilityState!=="hidden"&&!($("card")&&!$("card").hidden)){stillT+=dt;if(stillT>S.stillMax){S.stillMax=stillT;if(Math.floor(stillT)%30===0)touch();}}else stillT=0;}
  last=[p.x,p.z];
  const gm=Math.floor(T(()=>G.t,0));if(lastMin==null)lastMin=gm;const dm=Math.max(0,Math.min(30,gm-lastMin));lastMin=gm;
  const d=T(()=>G.dayIdx(),0);if(!S.days[d]){S.days[d]=1;touch();}const rd=realDay();if(!S.rdays[rd]){S.rdays[rd]=1;touch();}
  const h=hour();if(dm&&outdoor()&&(h>=22||h<4)){S.nightMin+=dm;touch();}if(dm&&near("jaha",70)){S.jahaMin+=dm;touch();}
  if(T(()=>p.pay,1)<=0&&!S.flags.broke){S.flags.broke=1;touch();}
  if(near("gate",40)&&gm%1440<=1&&!S.flags.midnight){S.flags.midnight=1;touch();}
  if(Math.floor(h)===6&&alt()>400&&!S.flags.sunrise){S.flags.sunrise=1;touch();}
  if(newMoon()&&(h>=23.5||h<0.5)&&near("budle",90)&&!S.flags.newmoon){S.flags.newmoon=1;touch();}
  emit("tick",dt,dm);}

/* ───────── 창 ───────── */
const TABS=[];let ov=null,cur="ach",filt="all";
function tab(id,label,render,order){const i=TABS.findIndex(t=>t.id===id);const t={id,label,render,order:order==null?50:order};if(i>=0)TABS[i]=t;else TABS.push(t);TABS.sort((a,b)=>a.order-b.order);if(ov&&cur===id)draw();}
function css(){if($("br-css"))return;const s=document.createElement("style");s.id="br-css";s.textContent=`
#br-ov{position:fixed;inset:0;z-index:92;display:flex;align-items:center;justify-content:center;background:rgba(6,8,12,.55)}
#br-ov .box{width:min(860px,96vw);height:min(640px,92vh);display:flex;flex-direction:column;background:#151a22;color:#f1ece2;border:1px solid #ffffff22;border-radius:16px;box-shadow:0 18px 60px rgba(0,0,0,.6);overflow:hidden;font-size:14px}
#br-ov header{display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(90deg,#2a2236,#1b2533);border-bottom:1px solid #ffffff14}
#br-ov header h2{margin:0;font-size:17px;flex:1}#br-ov header .pt{color:#ffcc4d;font-weight:700}#br-ov header button{background:none;border:0;color:#bbb;font-size:18px;cursor:pointer}
#br-ov nav{display:flex;gap:4px;padding:6px 10px;overflow-x:auto;border-bottom:1px solid #ffffff10}
#br-ov nav button{flex:none;padding:6px 11px;border-radius:999px;border:1px solid #3a4250;background:#202733;color:#d8d2c6;font:inherit;cursor:pointer}
#br-ov nav button[aria-selected=true]{background:#ffcc4d;color:#241c05;border-color:#ffcc4d;font-weight:700}
#br-ov .bd{flex:1;overflow:auto;padding:12px 14px}
#br-ov .flt{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px}#br-ov .flt button{padding:3px 9px;border-radius:8px;border:1px solid #3a4250;background:#1c222c;color:#cfc8bb;font:inherit;font-size:12px;cursor:pointer}
#br-ov .flt button.on{border-color:#ffcc4d;color:#ffcc4d}
#br-ov .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
#br-ov .ach{display:flex;gap:9px;padding:8px 10px;border-radius:11px;background:#1d232d;border:1px solid #2c3441;border-left:4px solid var(--tc);opacity:.78}
#br-ov .ach.got{opacity:1;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 18%,#1d232d),#1d232d)}
#br-ov .ach .ic{font-size:24px;line-height:1;width:30px;text-align:center;filter:grayscale(.85)}#br-ov .ach.got .ic{filter:none}
#br-ov .ach b{display:block;font-size:13.5px}#br-ov .ach small{display:block;color:#aaa395;font-size:12px;margin-top:2px}
#br-ov .ach .tg{font-size:11px;color:var(--tc)}#br-ov .bar{height:5px;border-radius:3px;background:#2a313c;margin-top:5px;overflow:hidden}#br-ov .bar i{display:block;height:100%;background:var(--tc)}
#br-ov .sum{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}#br-ov .sum div{padding:6px 10px;border-radius:10px;background:#1d232d;border:1px solid #2c3441;font-size:12.5px}
#br-ov .sum b{color:#ffcc4d;font-size:15px;margin-right:4px}
#br-ov .btn{display:inline-block;padding:7px 12px;margin:2px 4px 2px 0;border-radius:10px;border:1px solid #4a5363;background:#2a313c;color:#fff;font:inherit;cursor:pointer}
#br-ov .btn.pri{background:#ffcc4d;color:#241c05;border-color:#ffcc4d;font-weight:700}
#br-ov .note{color:#a9a395;font-size:12px}
#br-ov h3{margin:12px 0 6px;font-size:15px}
#br-ov .post{padding:10px 12px;border-radius:12px;background:#1d232d;border:1px solid #2c3441;margin-bottom:8px}
@media (max-width:720px){#br-ov{align-items:flex-end}#br-ov .box{width:100vw;height:94vh;border-radius:16px 16px 0 0}#br-ov .grid{grid-template-columns:1fr}}`;document.head.appendChild(s);}
function open(t){css();if(t)cur=t;if(!ov){ov=document.createElement("div");ov.id="br-ov";ov.innerHTML=`<div class="box" role="dialog" aria-label="${E(L("자랑거리","Bragging rights"))}"><header><h2>🏆 ${E(L("자랑거리","Bragging rights"))}</h2><span class="pt" id="br-pt"></span><button type="button" data-x="1" aria-label="${E(L("닫기","Close"))}">✕</button></header><nav id="br-nav"></nav><div class="bd" id="br-bd"></div></div>`;
    ov.addEventListener("click",e=>{if(e.target===ov||e.target.closest("[data-x]"))close();const b=e.target.closest("#br-nav button");if(b){cur=b.dataset.t;snd("click");draw();}});
    ov.addEventListener("keydown",e=>e.stopPropagation());document.body.appendChild(ov);snd("open");}
  check(true);draw();}
function close(){if(!ov)return;ov.remove();ov=null;snd("close");if(dirty)save();emit("close");}
function draw(){if(!ov)return;if(!TABS.find(t=>t.id===cur))cur=TABS[0].id;
  $("br-pt").textContent=F(L("{#}점, 업적 {#}/{#}","{#} pts, {#}/{#} achievements"),points(),keysN(S.got),ACH.length);
  $("br-nav").innerHTML=TABS.map(t=>`<button type="button" data-t="${t.id}" aria-selected="${t.id===cur}">${E(t.label)}</button>`).join("");
  const bd=$("br-bd");bd.onclick=null;bd.innerHTML="";try{TABS.find(t=>t.id===cur).render(bd);}catch(e){console.warn("Brag tab",e);bd.innerHTML=`<p class="note">${E(L("이 화면을 그리지 못했어요.","Could not draw this page."))}</p>`;}}
const redraw=()=>{if(ov)draw();};
function achHTML(a){const t=TIERS[a.t],g=got(a.id),st=stage(a),v=pv(a),gl=gv(a);const hid=a.hide&&!g;
  const nm=hid&&st<2?"???":a.n,ds=hid?(st===0?"???":a.hide===true?"???":a.hide[st-1]||a.hide[0]):a.d;
  const pc=Math.min(100,Math.round(100*v/gl));const pr=gl>1?`${Math.min(v,gl)>=100?Math.floor(Math.min(v,gl)).toLocaleString():(Math.round(Math.min(v,gl)*10)/10).toLocaleString()}/${gl.toLocaleString()}`:"";
  return `<div class="ach${g?" got":""}" style="--tc:${t.c}"><div class="ic">${hid&&st<2?"❔":a.ic}</div><div style="flex:1;min-width:0"><b>${E(nm)}</b><small>${E(ds)}</small><span class="tg">${E(t.n)} ${t.p}${E(L("점","pts"))}${g?" ✓":""}${hid?" "+E(L("숨은 업적","hidden")):""}</span>${!g&&gl>1&&(!hid||st>=1)?`<div class="bar"><i style="width:${pc}%"></i></div><small>${pr}</small>`:""}</div></div>`;}
function achTab(bd){const n=keysN(S.got);const byT=[1,2,3,4,5].map(k=>ACH.filter(a=>a.t===k&&got(a.id)).length);
  bd.innerHTML=`<div class="sum"><div><b>${points().toLocaleString()}</b>${E(L("업적 점수","achievement points"))}</div><div><b>${n}/${ACH.length}</b>${E(L("업적","achievements"))}</div>${[1,2,3,4,5].map(k=>`<div style="border-color:${TIERS[k].c}55"><b style="color:${TIERS[k].c}">${byT[k-1]}</b>${E(TIERS[k].n)}</div>`).join("")}</div>
   <div class="flt">${[["all",L("전체","All")],["got",L("달성","Earned")],["todo",L("진행 중","In progress")],...Object.entries(CATN)].map(([k,l])=>`<button type="button" data-f="${k}" class="${filt===k?"on":""}">${E(l)}</button>`).join("")}</div><div class="grid" id="br-grid"></div>`;
  const list=ACH.filter(a=>filt==="all"||filt==="got"&&got(a.id)||filt==="todo"&&!got(a.id)||a.cat===filt);
  list.sort((p,q)=>(got(q.id)-got(p.id))||(pv(q)/gv(q)-pv(p)/gv(p))||(p.t-q.t));
  $("br-grid").innerHTML=list.map(achHTML).join("");
  bd.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{filt=b.dataset.f;draw();});}
tab("ach",L("🏆 업적","🏆 Achievements"),achTab,0);

/* 대표 업적: 등급 높은 순, 같으면 늦게 딴 것 */
const top=n=>Object.keys(S.got).map(id=>BY[id]).filter(Boolean).sort((p,q)=>(q.t-p.t)||((S.got[q.id].t||0)-(S.got[p.id].t||0))).slice(0,n||3);

/* ───────── 바깥 고리 ───────── */
function hookMenu(){const GM=window.GameMenu;if(!GM||!GM.render||!GM.render.ach||GM.render.ach.__br)return false;const a0=GM.render.ach;
  const f=function(body){const b=document.createElement("button");b.type="button";b.className="pri";b.style.marginBottom="10px";b.textContent=F(L("🏆 자랑거리 열기 (업적 {#}점)","🏆 Open Bragging rights ({#} pts)"),points());
    b.onclick=e=>{e.stopPropagation();try{GM.close();}catch(_){}open("ach");};body.appendChild(b);const r=a0.apply(this,arguments);if(b.parentNode!==body)body.insertBefore(b,body.firstChild);return r;};
  f.__br=1;GM.render.ach=f;return true;}
function boot(){G=window.__g;if(!G||!G.P){setTimeout(boot,500);return;}
  setInterval(()=>{if(document.hidden)return;try{tick();}catch(e){console.warn("Brag tick",e);}},500);
  setInterval(()=>{if(document.hidden)return;try{check();if(dirty)save();}catch(e){console.warn("Brag check",e);}},2000);
  addEventListener("beforeunload",()=>{if(dirty)save();});
  let n=0;(function wait(){const a=hookMenu();let b=false;try{if(window.FunHub&&!FunHub.items.brag){FunHub.add("brag",{label:L("🏆 자랑거리","🏆 Bragging rights"),sub:L("업적, 프로필 카드, 진열장, 극악 수집, 읽을거리","Achievements, profile card, trophy case, extreme collecting, reading"),fn:()=>open(),badge:()=>F(L("{#}점","{#} pts"),points())});}b=!!(window.FunHub&&FunHub.items.brag);}catch(_){}
    if((!a||!b)&&n++<40)setTimeout(wait,1500);})();
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("brag",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S0(),o);save();redraw();}}});}catch(_){}
  setTimeout(()=>check(true),4000);}

window.Brag={get S(){return S;},set S(v){S=v;},ACH,BY,TIERS,CATN,TOT,def,tab,open,close,draw:redraw,check,points,got,top,on,emit,save,touch,notify,L,F,E,T,
  near,ptOf,month,mday,hour,moon,fullMoon,newMoon,raining,snowing,outdoor,alt,gdate,stage,pv,gv,V,realDay,booksDone:()=>0,get G(){return G;},get open_(){return !!ov;}};
boot();
})();
