/* 관악 패러디 극장 (parody.js) — window.Parody
   사용자 "패러디나 웃긴 것들도 많이 넣어."
   퀘스트, 사건, 출몰, 이스터에그, 잡담, 아이템은 전설 팩 legends/p27-parody-tropes.json(게임 클리셰), p28-campus-parody.json(캠퍼스 생활),
   p29-genre-parody.json(장르)에 있다. 꾸미기 4가지(머리 위 느낌표, 리포터 헤드셋, 분실물 아님 우산, 전설 등급 학식 쿠폰)는 cosmetics.js에 quest 조건으로 넣었다.
   이 파일은 팩 밖에서만 할 수 있는 것들을 공개 API로 더한다(다른 모듈 파일은 고치지 않는다):
   - 로딩 화면 문구: window.LoadingLines.GAGS/TIPS 에 패러디 문구.
   - 칭호: window.Titles.LIST 에 패러디 퀘스트 수로 얻는 칭호 3개(카운터 pd_parody는 여기서 채운다).
   - NPC 반응: 패러디 퀘스트를 푼 뒤 가까운 NPC가 가끔 그 일을 알아본다(G.say). 실제 60초에 많아야 한 번.
   - 다큐 내레이션 모드: 「관악 다큐멘터리」를 풀면, 가끔 자연 다큐 말투 내레이션이 화면 위에 뜬다(장소, 시간, 날씨, 움직임에 따라). 실제 3분에 많아야 한 번.
     끄기: ?docu=0 또는 Parody.docu(false) (localStorage에 남는다).
   규칙: 실존 인물 이름, 노래 가사, 영화와 게임 대사 그대로 옮기기, 상표, 정치, 집단 비하 금지. 사람이 아니라 상황을 놀린다. 문구는 모두 I18N.L로 영어를 함께 둔다.
   저장: localStorage "gwanak-parody-v1" {docu:1|0, said:{}} */
(function(){
"use strict";
if(window.Parody)return;
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const QUIET=!!navigator.webdriver&&!/[?&](rpg|legend|parody)=1/.test(location.search);
const rr=Math.random,pk=a=>a[Math.floor(rr()*a.length)];
const KEY="gwanak-parody-v1";
let S={v:1,docu:1,said:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
if(/[?&]docu=0/.test(location.search))S.docu=0;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};

/* ───────── 로딩 화면 문구 ───────── */
const GAGS=[
 L("튜토리얼 선배가 '로딩 화면 읽는 법'을 설명하려고 대기 중입니다...","The tutorial senior is waiting to explain 'how to read loading screens'..."),
 L("관악 행운 상자 확률 공개: 학식 쿠폰 100%. 나머지 0%.","Gwanak Lucky Box odds: Cafeteria Coupon 100%. Everything else 0%."),
 L("기말고사 체력바를 다시 채우는 중... 2페이즈 준비 완료.","Refilling the final exam's health bar... Phase two ready."),
 L("느긋한 교수님 수레가 출발했습니다. 도착 예정: 해 질 녘.","The leisurely professor's cart has departed. ETA: sunset."),
 L("프린터에게 조의를 표하는 중... 용지는 걸리지 않았습니다.","Paying respects to the printer... No paper is jammed."),
 L("조별과제 네 번째 조원을 수면 위로 끌어올리는 중...","Bringing the fourth group member up to the surface..."),
 L("교수님이 '마지막으로 하나만'을 일곱 번째 말씀하시는 중...","The professor is saying 'just one last thing' for the seventh time..."),
 L("관정관 가방 군단과 자리 협상 중...","Negotiating seats with the Gwanjeong bag legion..."),
 L("에어컨 26도 조약 문서를 출력하는 중...","Printing the 26-Degree Air Conditioner Treaty..."),
 L("이상치 정령에게 '왜 거기 있니?'라고 묻는 중...","Asking the outlier spirit 'why are you there?'..."),
 L("리뷰어 2번이 일곱 번째 장을 쓰는 중...","Reviewer #2 is writing page seven..."),
 L("와이파이 신께 신호 다섯 칸을 비는 중...","Praying to the Wi-Fi god for five bars..."),
 L("읽지 않은 메시지 999+. 결론은 맨 아래에 있습니다.","999+ unread messages. The conclusion is at the bottom."),
 L("내레이터: \"이 개체는 지금 로딩 화면을 보고 있습니다. 놀라운 인내심입니다.\"","Narrator: \"This individual is now watching a loading screen. Remarkable patience.\""),
 L("관악 무림 고수가 당신의 신발 끈을 살펴보는 중...","A Gwanak martial master is inspecting your shoelaces..."),
 L("[속보] 로딩 진행 중. 오리 측은 아직 입장을 밝히지 않았습니다.","[Breaking] Loading in progress. The ducks have yet to issue a statement."),
 L("누가 내 요구르트를 먹었는지 수사 중... 당번표를 확인하세요.","Investigating who ate my yogurt... Check the cleaning rota."),
 L("관정관 창가 자리 호감도 계산 중...","Calculating affection with the Gwanjeong window seat..."),
 L("셔틀 레이드 파티 모집 중 (39/40). 백팩은 앞으로.","Shuttle raid party forming (39/40). Backpacks in front."),
 L("301동 바람 속에서 대길 선배가 머플러를 휘날리는 중... 을마나 좋아~","Senior Dae-gil lets his red scarf flutter in the Bldg 301 breeze... how sweet would that be~"),
 L("도망친 발표 USB의 발자국을 추적하는 중... 관악 추노단 출동.","Tracking the footprints of a runaway presentation USB... Gwanak Trackers roll out."),
 L("교수님이 가죽 서류철과 따뜻한 보리차 두 캔을 챙기시는 중...","The professor is packing a worn leather folder and two warm cans of barley tea..."),
 L("실험 그래프가 한 번에 수렴하면 을마나 좋아~ (로딩 바도 수렴 중)","How sweet would it be if the plot converged on the first try~ (loading bar converging too)")
];
const TIPS=[
 L("꿀팁: 정문 쉼터 어르신이 우산을 주시면 받으세요. 맑아도요.","Tip: if the elder at the main gate shelter offers an umbrella, take it. Even if it's sunny."),
 L("꿀팁: 업로드 바의 마지막 1퍼센트에는 정령이 삽니다. 하루 일찍 내면 정령이 굶고, 정령은 그걸 좋아합니다.","Tip: a spirit lives in the last 1 percent of upload bars. Submit a day early and it goes hungry, which it likes."),
 L("꿀팁: 그래프에서 튀는 점은 지우기 전에 한 번 더 재 보세요.","Tip: before deleting an outlier, measure once more."),
 L("꿀팁: 셔틀 기사님이 '안쪽으로' 하시면 모두 한 걸음씩. 다섯 명이 더 탑니다.","Tip: when the shuttle driver says 'move in', everyone take a step. Five more people fit."),
 L("꿀팁: 관악산은 내려갈 때가 더 위험합니다. 무릎을 아끼세요.","Tip: on Gwanaksan, the way down is more dangerous. Cherish your knees."),
 L("꿀팁: 패러디 퀘스트는 도감(L)의 '게임 패러디', '캠퍼스 패러디', '장르 패러디' 분류에 모입니다.","Tip: parody quests are grouped under 'Game Parody', 'Campus Parody', and 'Genre Parody' in the Codex (L).")
];
try{const LL=window.LoadingLines;if(LL&&LL.GAGS){LL.GAGS.push(...GAGS);LL.TIPS.push(...TIPS);}}catch(_){}

/* ───────── 패러디 퀘스트 목록 (전설 팩 id) ───────── */
const PD=["pd_tutorial","pd_fetch","pd_idphoto","pd_phase2","pd_escort","pd_printer","pd_speedrun","pd_umbrella","pd_lootbox",
 "pd_freeloader","pd_lastq","pd_bags","pd_sommelier","pd_raid","pd_remote","pd_upload","pd_outlier","pd_reviewer2","pd_wifi","pd_groupchat",
 "pd_docu","pd_wuxia","pd_datesim","pd_yogurt","pd_horror","pd_news"];
const done=id=>{try{return !!(window.Legends&&Legends.S.done[id]);}catch(_){return false;}};
const nDone=()=>PD.filter(done).length;

/* ───────── 칭호 ───────── */
const TITLES=[
 {id:"pd5",n:L("클리셰 감별사","Trope Spotter"),g:"u",k:"pd_parody",need:5,how:L("패러디 퀘스트 5개 풀기","Complete 5 parody quests")},
 {id:"pd15",n:L("관악 패러디 박사","Doctor of Gwanak Parody"),g:"e",k:"pd_parody",need:15,how:L("패러디 퀘스트 15개 풀기","Complete 15 parody quests")},
 {id:"pdall",n:L("모든 클리셰를 본 자","One Who Has Seen Every Trope"),g:"l",k:"pd_parody",need:PD.length,how:L("패러디 퀘스트 모두 풀기","Complete every parody quest"),hid:true}
];
let titlesIn=false;
function addTitles(){const T=window.Titles;if(!T||!T.LIST||titlesIn)return titlesIn;titlesIn=true;
  for(const t of TITLES)if(!T.BYID[t.id]){T.LIST.push(t);T.BYID[t.id]=t;}return true;}
function syncTitles(){const T=window.Titles;if(!T||!T.S||!addTitles())return;const n=nDone();const c=T.S.c||(T.S.c={});
  if((+c.pd_parody||0)<n){c.pd_parody=n;try{T.check&&T.check();}catch(_){}}}

/* ───────── NPC 반응: 푼 패러디 퀘스트를 알아본다 ───────── */
const REACT={
 pd_tutorial:[L("혹시 정문 안내 선배 설명 끝까지 들은 사람이에요? 전설이네요.","Are you the one who heard the gate guide's whole explanation? Legendary."),L("안내 선배가 당신 얘기 하던데요. 별 다섯 개래요.","The gate guide was talking about you. Five stars.")],
 pd_fetch:[L("도토리 9개 사건 해결하신 분이죠? 다람쥐가 고마워하던데요.","You solved the nine-acorn case? The squirrel was grateful.")],
 pd_idphoto:[L("도서관 게이트에서 학생증 뽑은 분이다! 사진 보여 주실 수 있어요?","It's the one who drew the ID from the library gate! Can I see the photo?"),L("그 학생증 사진, 화들짝 놀란 표정이 매력이래요.","They say the startled face in that ID photo is its charm.")],
 pd_phase2:[L("추가시험까지 깬 분이라면서요. 3페이즈는 어땠어요?","I heard you beat even the makeup exam. How was phase three?")],
 pd_escort:[L("명예교수님 수레 호위하셨죠? 오리들한테 인사 다 하셨대요.","You escorted the emeritus professor's cart, right? I heard every duck got a hello.")],
 pd_printer:[L("프린터 추모식 때 계셨죠? 저도 F 눌렀어요.","You were at the printer memorial? I pressed F too.")],
 pd_speedrun:[L("수강신청 0.9초 기록 보유자시죠? 대기열은 어쩔 수 없죠.","You're the 0.9-second registration runner? Nobody beats the queue.")],
 pd_umbrella:[L("그 우산, 정문 쉼터 어르신 거죠? 손잡이 글씨 보면 알아요.","That umbrella's from the gate shelter elder, right? I can tell from the handle.")],
 pd_lootbox:[L("행운 상자에서 전설 등급 뽑으셨다면서요. 그래서 뭐 나왔어요? ...아, 학식 쿠폰.","I heard you pulled legendary tier from the lucky box. What'd you get? ...Oh, cafeteria coupon.")],
 pd_freeloader:[L("잠수함 구조대시죠? 우리 조에도 한 분 계신데...","You're the submarine rescue team? We have one in our group too...")],
 pd_lastq:[L("일곱 번째 '마지막으로 하나만'까지 버티셨다고요? 존경해요.","You lasted to the seventh 'just one last thing'? Respect.")],
 pd_bags:[L("관정관 가방 군단 해산시킨 분이다. 덕분에 자리 잡았어요.","It's the one who disbanded the Gwanjeong bag legion. I got a seat thanks to you.")],
 pd_sommelier:[L("학식 소믈리에 2급이시라면서요. 오늘 국은 무슨 요일 맛이에요?","I heard you're a Level 2 cafeteria sommelier. What weekday does today's soup taste like?")],
 pd_raid:[L("셔틀 레이드 공략가님! 오늘 8시 50분도 부탁드려요.","Shuttle raid strategist! Please lead the 8:50 today too.")],
 pd_remote:[L("26도 조약 중재하신 분이죠? 우리 강의실도 좀...","You mediated the 26-Degree Treaty? Could you do our classroom too...")],
 pd_upload:[L("99퍼센트 정령 만나 봤어요? 저는 어젯밤에 만났어요.","Have you met the 99 percent spirit? I met it last night.")],
 pd_outlier:[L("이상치의 친구시라고요. 제 데이터에도 하나 있는데 같이 봐 주실래요?","You're a friend of outliers? I have one in my data, want to take a look?")],
 pd_reviewer2:[L("리뷰어 2번에게 살아남은 분이다. 비결이 뭐예요?","It's a Reviewer #2 survivor. What's the secret?")],
 pd_wifi:[L("와이파이 신께 고맙다고 하신 분이죠? 그 뒤로 신호가 좋아졌대요.","You're the one who thanked the Wi-Fi god? The signal's been better since.")],
 pd_groupchat:[L("단톡방 1,000번째 질문에 답하신 영웅이시죠?","You're the hero who answered the 1,000th question in the group chat?")],
 pd_docu:[L("다큐에 나온 '어린 개체' 맞죠? 방송 잘 봤어요.","You're the 'young individual' from the documentary, right? Loved the episode.")],
 pd_wuxia:[L("관악 무림 입문생이시군요. 보폭 좁게, 발 평평하게!","A disciple of the Gwanak Martial World. Short strides, flat feet!")],
 pd_datesim:[L("관정관 창가 자리랑 엔딩 보셨다면서요. 축하해요...?","I heard you reached an ending with the Gwanjeong window seat. Congrats...?")],
 pd_yogurt:[L("냉장고 탐정님! 우리 연구실 우유도 사라졌는데요.","Fridge detective! Our lab's milk disappeared too.")],
 pd_horror:[L("밤의 인문관에서 시험 공지 보고 비명 지르셨다면서요. 저도 그랬어요.","I heard you screamed at an exam notice in the night Humanities Building. Same here.")],
 pd_news:[L("관악 속보 리포터님이다! 오늘 오리 지수는 어때요?","It's the Gwanak Breaking News reporter! How's the duck index today?")],
 chuno_grad:[L("301동에서 정문까지 관악 추노 함께하신 분이죠? 국밥 얘기 듣고 괜히 눈물 났어요.","You followed the Gwanak chase from Bldg 301 to the Main Gate? That soup ending made me tear up."),L("그 붉은 머플러, 대길 선배가 물려준 거죠? 오늘도 을마나 좋아~","That red scarf was passed down by Senior Dae-gil, right? How sweet is today~")],
 chuno_usb:[L("관악 추노단장님! 결국 그 USB 클라우드에도 있었다면서요?","Captain of the Gwanak Trackers! Heard the USB was backed up on the cloud all along?")]
};
let lastReact=0;
function react(G,now){if(now-lastReact<60000||rr()>0.35)return;const P=G.P;if(!P||P.inside||P.riding)return;
  const pool=[];for(const id of Object.keys(REACT))if(done(id)&&REACT[id])for(const l of REACT[id]){const k=id+"|"+l;if(S.said[k]!==dayOf(G))pool.push([k,l]);}
  if(!pool.length)return;
  const n=(G.npcs||[]).filter(x=>x&&x.vis&&!x.isCat&&x.obj&&Math.hypot(x.x-P.x,x.z-P.z)<18).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
  if(!n)return;const [k,l]=pk(pool);lastReact=now;S.said[k]=dayOf(G);save();try{G.say(n,tr(l));}catch(_){}}
const dayOf=G=>{try{return G.dayIdx();}catch(_){return 0;}};

/* ───────── 다큐 내레이션 모드 ───────── */
const NAR={
 any:[L("이 개체는 지금 목적지 없이 걷고 있습니다. 산책이라 불리는 행동입니다.","This individual is now walking without a destination. A behavior known as 'a stroll'."),
  L("보십시오. 개체가 휴대폰을 확인합니다. 하루 평균 140번 반복되는 의식입니다.","Observe. The individual checks its phone. A ritual repeated an average of 140 times a day."),
  L("관악의 생태계에서 계단은 가장 강력한 포식자입니다.","In the Gwanak ecosystem, stairs are the apex predator."),
  L("개체가 잠시 멈춰 섰습니다. 무엇을 생각하는지는 아무도 모릅니다. 아마 점심일 것입니다.","The individual has paused. No one knows what it is thinking. Probably lunch.")],
 run:[L("갑자기 개체가 달리기 시작합니다! 셔틀일까요, 지각일까요. 둘 다일 가능성이 높습니다.","Suddenly the individual breaks into a run! The shuttle? Lateness? Most likely both.")],
 idle:[L("개체가 움직이지 않습니다. 광합성 중인 것으로 보입니다.","The individual is not moving. It appears to be photosynthesizing."),
  L("이 개체는 지금 에너지를 아끼는 중입니다. 생존 전략으로는 탁월합니다.","This individual is conserving energy. An excellent survival strategy.")],
 night:[L("밤이 깊었습니다. 대부분의 개체는 둥지로 돌아갔지만, 이 개체는 아직 밖에 있습니다. 과제의 계절입니다.","Night has fallen. Most individuals have returned to their nests, but this one remains outside. It is assignment season.")],
 rain:[L("비가 내립니다. 우산이 없는 개체들이 처마 밑으로 모여듭니다. 오래된 본능입니다.","Rain falls. Individuals without umbrellas gather beneath the eaves. An ancient instinct.")],
 lunch:[L("정오입니다. 무리가 식당을 향해 대이동을 시작합니다.","Noon. The herd begins its great migration toward the cafeteria.")],
 inside:[L("개체가 건물 안으로 들어왔습니다. 이곳의 온도는 26도로 유지됩니다. 조약 덕분입니다.","The individual has entered a building. The temperature here is kept at 26 degrees. Thanks to the treaty.")],
 high:[L("높은 곳입니다. 공기가 희박해지자 개체가 초코바를 꺼냅니다. 고산 적응의 한 형태입니다.","High ground. As the air thins, the individual produces a chocolate bar. A form of altitude adaptation.")]
};
let lastNar=0,lastPos=null,idleT=0;
function narrate(G,now,dt){if(!S.docu||!done("pd_docu"))return;const P=G.P;if(!P)return;
  let sp=0;if(lastPos){sp=Math.hypot(P.x-lastPos[0],P.z-lastPos[1])/Math.max(dt,0.001);}lastPos=[P.x,P.z];
  idleT=sp<0.3?idleT+dt:0;
  if(now-lastNar<180000||rr()>0.12)return;
  let h=12;try{h=G.hourOf();}catch(_){}let rain=false;try{rain=!!(window.Mind&&Mind.W&&Mind.W.rain);}catch(_){}
  let alt=0;try{alt=G.hAt(P.x,P.z)+(G.BASE||0);}catch(_){}
  const keys=["any"];if(sp>5.5&&!P.riding)keys.push("run","run");if(idleT>20)keys.push("idle","idle");if(h>=21||h<4)keys.push("night");if(rain)keys.push("rain","rain");
  if(h>=11.5&&h<13.5)keys.push("lunch");if(P.inside)keys.push("inside");if(alt>300)keys.push("high","high");
  const line=pk(NAR[pk(keys)]);lastNar=now;try{G.toast("🎥 "+tr(L("내레이션","Narration"))+": "+tr(line));}catch(_){}}

/* ───────── 돌리기 ───────── */
let lastT=0,lastSync=0;
function tick(){const now=performance.now();const dt=lastT?(now-lastT)/1000:1;lastT=now;
  const G=window.__g;const R=window.__rpg;if(!G||!R||!R.started||QUIET)return;
  if(now-lastSync>5000){lastSync=now;syncTitles();}
  try{react(G,now);}catch(e){}
  try{narrate(G,now,dt);}catch(e){}}
setInterval(tick,2000);
setTimeout(addTitles,0);

window.Parody={PD,GAGS,TIPS,TITLES,REACT,NAR,get S(){return S;},count:nDone,
  docu(on){S.docu=on?1:0;save();return S.docu;},
  stats:()=>({quests:PD.length,gags:GAGS.length,tips:TIPS.length,titles:TITLES.length,reactions:Object.values(REACT).reduce((n,a)=>n+a.length,0),narration:Object.values(NAR).reduce((n,a)=>n+a.length,0)})};
})();
