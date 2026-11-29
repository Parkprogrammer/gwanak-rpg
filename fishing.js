/* 관악 낚시 (fishing.js) — window.Fishing
   자하연, 호수공원 연못(관악산공원), 관악산 계곡 소 세 곳에서 낚싯대를 드리운다. play-kit.js 다음에 붙는다.
   - 한 번 던지기: 찌 기다리기(입질 전에 당기면 놓침) → 입질 반응 → 줄 감기(누르고 있으면 감기고 장력이 오른다. 물고기가 버티는 '!!' 동안 세게 감으면 줄이 끊기고, 너무 느슨하면 빠져나간다).
   - 잡히는 것 31가지: 물고기 19(장소, 계절, 시간대, 비 조건), 잡동사니 10(분실물 센터 반환), 특별 2(유리병 편지, 축제 팸플릿). 크기 기록이 남는다.
   - 잡은 뒤: 놓아주기(방생 수첩), 생명과학부 생태 조사에 기증(돈), 외래종은 퇴치 보상(놓아주기 불가), 잡동사니는 분실물 센터에 맡기기(인맥) 또는 가방.
   - 성장: 낚시 레벨(잡을 때마다 경험), 낚싯대 4단계(장력 여유, 감기 속도, 입질 시간, 희귀 해금), 떡밥(희귀 확률, 빠른 입질).
   - 주간 월척 대회: 주마다 대상 어종 하나, 가장 큰 기록을 가상 낚시 동호회 기록과 비교해 주말 정산.
   - 하루 상한: Balance "fish"(XP 200, 돈 40,000, 인맥 6), 하루 던지기 24번(그 뒤 물고기가 경계해 입질이 거의 없다), 한 번에 게임 10분, 체력 2.
   - 기록: PlayKit.score("fish_biggest", cm), ("fish_dex", 종 수), ("fish_week_rank", 순위, low). 저장 gwanak-fishing-v1 + RPGSave ext.fishing.
   API: window.Fishing = {open, cast, CATCH, RODS, S, spotHere(), roll(spot,opt), land(id,size), week()} */
(function(){
"use strict";
if(window.Fishing)return;
const K=window.PlayKit;if(!K){console.warn("fishing.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;
const $=id=>document.getElementById(id);
K.cap("fish",{label:L("낚시","Fishing"),xp:200,money:40000,rep:6,free:4});
const DAY_CASTS=24,BAIT_PRICE=1500,BAIT_N=5;

/* ── 장소 ── */
const SPOTS={jaha:{n:L("자하연","Jahayeon Pond"),ic:"🪷"},lake:{n:L("호수공원 연못","Lake Park Pond"),ic:"🌿"},valley:{n:L("관악산 계곡 소","Gwanaksan Stream Pool"),ic:"⛰"}};
/* ── 잡히는 것: k fish/inv(외래종)/junk/spec, at 장소, r 희귀(1~5), sz 크기 cm, se 계절, h 시간대 [시작,끝), rain 비 올 때 더, rod 필요 낚싯대 ── */
const CATCH=[
 {id:"carp",n:L("잉어","Carp"),k:"fish",at:["jaha","lake"],r:1,sz:[28,78],d:L("자하연의 터줏대감들. 학생들이 과자를 던져 주는 바람에 살이 올랐다.","Old residents of Jahayeon, plump from all the snacks students toss in.")},
 {id:"crucian",n:L("붕어","Crucian carp"),k:"fish",at:["jaha","lake"],r:1,sz:[10,30],d:L("어디에나 있는 붕어. 그래도 손맛은 확실하다.","Found everywhere, but still a satisfying tug.")},
 {id:"goldfish",n:L("금붕어","Goldfish"),k:"fish",at:["jaha"],r:2,sz:[6,18],d:L("누가 기숙사에서 키우다 풀어 준 걸까. 자하연에서 씩씩하게 산다.","Someone's dorm pet, set free. Living boldly in Jahayeon.")},
 {id:"loach",n:L("미꾸라지","Loach"),k:"fish",at:["jaha","lake"],r:2,sz:[8,18],rain:1,d:L("비 오는 날 흙탕물에서 신나게 꿈틀거린다.","Wriggles happily in muddy water on rainy days.")},
 {id:"minnow",n:L("송사리","Ricefish"),k:"fish",at:["lake"],r:1,sz:[2,4],d:L("손톱만 한 물고기. 이걸 낚은 것도 실력이다.","Fingernail sized. Hooking one takes real skill.")},
 {id:"pondsmelt",n:L("빙어","Pond smelt"),k:"fish",at:["lake"],r:2,sz:[6,14],se:["winter"],d:L("추울 때만 얼굴을 비춘다. 입김 불며 낚는 맛.","Shows up only in the cold. Best caught while breathing fog.")},
 {id:"catfish",n:L("메기","Catfish"),k:"fish",at:["jaha","lake"],r:3,sz:[25,60],h:[20,5],rain:1,d:L("밤에 움직이는 수염쟁이. 시험 전날 밤 자하연을 지키는 유일한 생물.","A whiskered night owl. The only one guarding Jahayeon the night before exams.")},
 {id:"eel",n:L("뱀장어","Eel"),k:"fish",at:["lake"],r:4,sz:[40,90],h:[21,4],se:["summer","autumn"],d:L("여름밤 연못에서 미끄러지듯 나타난다. 놓치기 쉽다.","Glides out of the pond on summer nights. Very easy to lose.")},
 {id:"snakehead",n:L("가물치","Snakehead"),k:"fish",at:["lake"],r:4,sz:[45,85],se:["summer"],h:[17,20],d:L("여름 해 질 녘 연못의 폭군. 줄이 버틸지 걱정된다.","Summer dusk tyrant of the pond. Pray the line holds.")},
 {id:"koi_gold",n:L("황금 잉어","Golden koi"),k:"fish",at:["jaha"],r:4,sz:[40,70],h:[5,8],d:L("새벽 물안개 사이로 번쩍. 보면 그날 시험을 잘 본다는 소문이 있다.","A flash of gold in the dawn mist. Rumor says seeing one means acing the day's exam.")},
 {id:"jaha_king",n:L("자하연 대왕 잉어","Jahayeon King Carp"),k:"fish",at:["jaha"],r:5,sz:[90,130],h:[0,4],se:["autumn","winter"],rod:3,d:L("졸업생들이 '그때도 있었다'고 말하는 전설의 잉어. 낚은 사람은 정중히 놓아준다.","The legendary carp alumni swear was 'already here in my day'. Whoever lands it lets it go with a bow.")},
 {id:"dace",n:L("버들치","Chinese minnow"),k:"fish",at:["valley"],r:1,sz:[6,14],d:L("맑은 계곡물에만 사는 작은 물고기. 관악산 물이 맑다는 증거.","Lives only in clear streams. Proof that Gwanaksan's water is clean.")},
 {id:"zacco",n:L("갈겨니","Dark chub"),k:"fish",at:["valley"],r:2,sz:[10,18],se:["spring","summer"],d:L("봄 여름 계곡에서 빛나는 비늘을 자랑한다.","Shows off shimmering scales in spring and summer streams.")},
 {id:"crayfish",n:L("가재","Crayfish"),k:"fish",at:["valley"],r:2,sz:[5,11],se:["summer"],d:L("돌을 들추면 뒷걸음질 치는 그 친구. 낚싯줄에 매달려 올라왔다.","The one that backs away when you lift a rock. Came up clinging to the line.")},
 {id:"snail",n:L("다슬기","Marsh snail"),k:"fish",at:["valley"],r:1,sz:[1,3],d:L("바위에 붙어 사는 작은 고둥. 낚였다기보다 따라왔다.","A tiny snail that lives on rocks. It didn't bite so much as tag along.")},
 {id:"gudgeon",n:L("돌고기","Gudgeon"),k:"fish",at:["valley"],r:3,sz:[8,14],h:[5,9],d:L("이른 아침 소 바닥을 훑는 물고기. 등산객보다 먼저 일어난다.","Combs the pool floor at dawn. Up before the hikers.")},
 {id:"bluegill",n:L("블루길","Bluegill"),k:"inv",at:["lake","jaha"],r:1,sz:[8,22],d:L("외래종. 토종 물고기 알을 먹어 치워 생태 조사팀이 퇴치 보상을 준다.","Invasive. Eats native fish eggs, so the ecology team pays a bounty.")},
 {id:"bass",n:L("배스","Largemouth bass"),k:"inv",at:["lake"],r:3,sz:[25,55],h:[5,9],d:L("외래종 포식자. 새벽 연못에서 힘차게 문다.","An invasive predator. Bites hard at dawn.")},
 {id:"slider",n:L("붉은귀거북","Red-eared slider"),k:"inv",at:["lake","jaha"],r:3,sz:[12,26],se:["summer","autumn"],d:L("누군가 키우다 버린 거북. 연못 생태를 흔든다. 보호 시설로 보낸다.","An abandoned pet turtle upsetting the pond. Sent to a shelter.")},
 {id:"card",n:L("젖은 학생증","Soggy student ID"),k:"junk",at:["jaha","lake"],r:1,d:L("사진 속 새내기가 해맑게 웃고 있다. 주인은 지금쯤 재발급 줄에 서 있을 것이다.","The freshman in the photo smiles brightly. The owner is probably in the reissue line right now.")},
 {id:"umbrella",n:L("비닐우산","Plastic umbrella"),k:"junk",at:["jaha","lake","valley"],r:1,rain:1,d:L("관악의 비닐우산은 주인을 자주 바꾼다.","Plastic umbrellas on this campus change owners a lot.")},
 {id:"cup",n:L("빈 커피컵","Empty coffee cup"),k:"junk",at:["jaha","lake"],r:1,d:L("뚜껑에 '샷 추가'가 적혀 있다. 시험 기간의 흔적.","'Extra shot' scribbled on the lid. A relic of exam season.")},
 {id:"feather",n:L("오리 깃털","Duck feather"),k:"junk",at:["jaha"],r:2,d:L("자하연 오리의 깃털. 행운을 부른다는 말이 있다.","A feather from a Jahayeon duck. Said to bring luck.")},
 {id:"earbud",n:L("무선 이어폰 한 쪽","One wireless earbud"),k:"junk",at:["jaha"],r:3,d:L("게시판에 '자하연에서 잃어버렸어요, 오리가 가져갔을 수도'라는 쪽지가 붙어 있었다.","There was a notice: 'Lost near Jahayeon, maybe a duck took it.'")},
 {id:"key",n:L("자전거 열쇠","Bike key"),k:"junk",at:["jaha","lake","valley"],r:2,d:L("열쇠고리에 학과 마스코트가 달려 있다.","The keyring has a department mascot on it.")},
 {id:"coin",n:L("500원 동전","500 won coin"),k:"junk",at:["jaha","lake","valley"],r:1,d:L("누가 소원을 빌며 던졌을까. 소원은 이루어졌을까.","Someone tossed it with a wish. Did it come true?")},
 {id:"report",n:L("젖은 리포트 한 장","Soggy report page"),k:"junk",at:["jaha"],r:2,d:L("'결론적으로'까지만 읽힌다. 제출은 했을까.","Only legible up to 'In conclusion'. Was it ever handed in?")},
 {id:"button",n:L("과잠 단추","Department jacket button"),k:"junk",at:["jaha","lake"],r:2,d:L("단과대 이름이 새겨진 단추. 어느 과잠에서 떨어졌을까.","A button stamped with a college name. Fell off someone's jacket.")},
 {id:"leaf",n:L("단풍잎 한 움큼","Handful of maple leaves"),k:"junk",at:["jaha","lake","valley"],r:1,se:["autumn"],d:L("가을의 자하연은 단풍으로 덮인다. 낚싯바늘도 예외는 아니다.","In autumn Jahayeon is covered in leaves. The hook is no exception.")},
 {id:"bottle",n:L("유리병 편지","Message in a bottle"),k:"spec",at:["jaha","lake","valley"],r:4,d:L("병 안에 접힌 쪽지가 들어 있다. 누군가 미래의 관악인에게 남긴 말.","A folded note inside, left for a future Gwanak student.")},
 {id:"pamphlet",n:L("오래된 축제 팸플릿","Old festival pamphlet"),k:"spec",at:["jaha"],r:4,d:L("빛바랜 대동제 팸플릿. 그때도 주점 이름은 말장난이었다.","A faded festival pamphlet. Even back then the pub names were puns.")}];
const BY={};for(const c of CATCH)BY[c.id]=c;
const LETTERS=[L("이 병을 주운 너, 오늘 하루 수고했어. 301동 언덕은 다리가 아니라 마음으로 오르는 거야.","Whoever finds this, good work today. You climb the Bldg 301 hill with your heart, not your legs."),
 L("2학년 봄에 썼어. 지금 고민하는 거, 졸업할 땐 기억도 안 날 거래. 선배가 그랬어.","Written in my sophomore spring. A senior told me whatever's worrying you, you won't even remember it at graduation."),
 L("자하연 오리야, 내 샌드위치 돌려줘.","Dear Jahayeon duck, give me back my sandwich."),
 L("중도 3층 창가 자리, 오후 네 시 햇빛이 제일 좋아. 비밀이야.","Third floor window seat at the Central Library, 4 pm sunlight is the best. It's a secret."),
 L("오늘 처음으로 교수님이 내 이름을 불러 주셨다. 별것 아닌데 기분이 좋다.","Today the professor called me by name for the first time. Small thing, but it made my day."),
 L("이걸 읽는 사람이 있다면, 학식 돈가스는 수요일이 제일 바삭하다.","If anyone reads this: cafeteria pork cutlet is crispiest on Wednesdays.")];
const RODS=[
 {n:L("대나무 낚싯대","Bamboo rod"),price:0,lv:1,tens:1.0,reel:1.0,win:0.9,d:L("동아리방 구석에서 빌린 낚싯대.","Borrowed from a corner of a club room.")},
 {n:L("유리섬유 낚싯대","Fiberglass rod"),price:25000,lv:3,tens:1.2,reel:1.15,win:1.05,d:L("휘청거리지만 잘 안 부러진다.","Bends a lot, rarely breaks.")},
 {n:L("카본 낚싯대","Carbon rod"),price:80000,lv:6,tens:1.4,reel:1.3,win:1.2,d:L("가볍고 예민하다. 밤 물고기 입질도 느껴진다.","Light and sensitive. You can feel night bites.")},
 {n:L("관악 명인 낚싯대","Gwanak Master rod"),price:200000,lv:9,dex:15,tens:1.65,reel:1.45,win:1.35,d:L("도감 15종을 채운 사람에게만 파는 낚싯대. 손잡이에 자하연 연꽃이 새겨져 있다.","Sold only to those with 15 dex entries. A Jahayeon lotus is carved on the grip.")}];
const NPCREC=[L("관악 낚시 동호회 회장","Gwanak Angling Club president"),L("생명과학부 대학원생","Life sciences grad student"),L("새벽 산책하는 명예교수","Emeritus professor on a dawn walk"),L("자하연 오리 관찰 동아리","Jahayeon Duck Watchers")];

const ST=K.store("fishing",()=>({v:1,xp:0,rod:0,bait:0,useBait:true,dex:{},rel:0,don:0,lost:0,casts:0,day:-1,dc:0,letters:[],wk:{w:-1,best:0,paid:-1},log:[],snap:0,esc:0}));
const S=()=>ST.S;
const lv=()=>{let x=S().xp,l=1,need=60;while(x>=need&&l<20){x-=need;l++;need=Math.round(need*1.35);}return {lv:l,cur:x,need};};
const rod=()=>RODS[Math.min(S().rod,RODS.length-1)];
const week=()=>Math.floor(K.day()/7);
function rollDay(){const s=S(),d=K.day();if(s.day!==d){s.day=d;s.dc=0;ST.save();}}
/* 이번 주 대상 어종과 가상 동호회 기록 */
function weekly(w){w=w==null?week():w;const pool=CATCH.filter(c=>c.k==="fish"&&c.r<=3&&c.sz&&!c.se);const t=pool[(w*7+3)%pool.length];
  const rec=[0,1,2].map(i=>{const h=Math.abs(Math.sin((w+1)*(i+3)*12.9898))%1;return {who:NPCREC[(w+i)%NPCREC.length],cm:Math.round(t.sz[0]+(t.sz[1]-t.sz[0])*(0.55+0.4*h))};}).sort((a,b)=>b.cm-a.cm);
  return {t,rec};}

/* ── 장소 판정 ── */
function segD(px,pz,a,b){const vx=b[0]-a[0],vz=b[1]-a[1],L2=vx*vx+vz*vz||1;let t=((px-a[0])*vx+(pz-a[1])*vz)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-t*vx,pz-a[1]-t*vz);}
function inPoly(x,z,p){let ins=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function spotPts(){const g=K.G(),out=[];
  const lk=T(()=>Garden.stats.lake,null);if(lk){if(lk.deck)out.push({id:"lake",x:lk.deck[0],z:lk.deck[1],r:7});if(lk.pav)out.push({id:"lake",x:lk.pav[0],z:lk.pav[1],r:9});}
  const pd=T(()=>Garden.stats.pond,null);if(pd&&pd.c)out.push({id:"lake",x:pd.c[0],z:pd.c[1],r:8});
  const pools=T(()=>Trails.stats.pools,[])||[];for(const p of pools.slice(0,8))out.push({id:"valley",x:p[0],z:p[1],r:6});
  return out;}
function spotHere(){const g=K.G();if(!g||!g.P||g.P.inside)return null;const P=g.P;
  const J=g.JAHA&&g.JAHA.p;if(J&&J.length>2){if(inPoly(P.x,P.z,J))return "jaha";let m=1e9;for(let i=0;i<J.length;i++)m=Math.min(m,segD(P.x,P.z,J[i],J[(i+1)%J.length]));if(m<6)return "jaha";}
  for(const s of spotPts())if(Math.hypot(P.x-s.x,P.z-s.z)<s.r)return s.id;return null;}
function jahaSignAt(){const g=K.G(),J=g&&g.JAHA&&g.JAHA.p;if(!J)return null;let cx=0,cz=0;for(const p of J){cx+=p[0];cz+=p[1];}cx/=J.length;cz/=J.length;
  const a=J[0];const vx=a[0]-cx,vz=a[1]-cz,l=Math.hypot(vx,vz)||1;return [a[0]+vx/l*2.5,a[1]+vz/l*2.5];}

/* ── 무엇이 걸리나 ── */
function hourIn(h,r){return r[0]<r[1]?h>=r[0]&&h<r[1]:(h>=r[0]||h<r[1]);}
function pool(spot,opt){opt=opt||{};const se=opt.season||K.season(),h=opt.hour!=null?opt.hour:K.hour(),rn=opt.rain!=null?opt.rain:K.rain(),rl=opt.rod!=null?opt.rod:S().rod;
  return CATCH.filter(c=>c.at.includes(spot)&&(!c.se||c.se.includes(se))&&(!c.h||hourIn(h,c.h))&&(!c.rod||rl+1>=c.rod));}
function roll(spot,opt){opt=opt||{};const P=pool(spot,opt);if(!P.length)return null;const bait=opt.bait!=null?opt.bait:(S().useBait&&S().bait>0);const rn=opt.rain!=null?opt.rain:K.rain();
  const rl=opt.rod!=null?opt.rod:S().rod;const w=P.map(c=>{let v=[0,40,18,7,2.2,0.6][c.r];if(bait&&c.r>=3)v*=1.7;if(rn&&c.rain)v*=2.2;if(c.k==="junk")v*=0.7;if(c.k==="spec")v*=0.45;v*=1+rl*0.08*(c.r>=3?1:0);return v;});
  let t=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<P.length;i++){t-=w[i];if(t<=0)return P[i];}return P[P.length-1];}
const sizeOf=c=>c.sz?Math.round((c.sz[0]+(c.sz[1]-c.sz[0])*Math.pow(Math.random(),1.6))*10)/10:0;

/* ── 미니게임 ── */
let game=null;
function stopGame(){if(game){if(game.raf)cancelAnimationFrame(game.raf);if(game.t)clearTimeout(game.t);if(game.off)game.off();}game=null;}
function cast(){const g=K.G();if(!g)return;rollDay();const sp=spotHere();if(!sp){K.toast(L("🎣 물가(자하연, 호수공원 연못, 계곡 소)에서 던질 수 있어요","🎣 Cast from a waterside: Jahayeon, Lake Park Pond, or a stream pool"));return;}
  if(/^(cat|duck)$/.test(T(()=>K.R().role,""))){K.toast(L("🐾 이 신분은 낚싯대를 쥘 수 없어요. 대신 물가를 노려보는 건 가능.","🐾 Paws can't hold a rod. Staring at the water still works."));return;}
  if(T(()=>g.P.st,50)<3){K.toast(L("🎣 너무 지쳤어요. 좀 쉬고 와요","🎣 Too tired. Rest a bit first"));return;}
  stopGame();const s=S(),R0=rod(),wary=s.dc>=DAY_CASTS;s.dc++;s.casts++;const bait=s.useBait&&s.bait>0;if(bait)s.bait--;ST.save();
  try{g.skipMinutes(10);}catch(_){}try{RPG._.st(-2);}catch(_){}
  K.card("🎣 "+SPOTS[sp].n,L("{s}, 찌를 보세요","{s}, watch the float",R0.n),`<div id="fsG" style="text-align:center"><div class="fsB" style="font-size:44px;height:64px;line-height:64px;transition:transform .2s">🪝</div><p class="fsM note">${E(L("찌가 가라앉을 때까지 기다려요. 입질이 오면 바로 당기기!","Wait for the float to dip. Pull the moment it bites!"))}</p><button type="button" class="pri fsBtn" style="width:100%;padding:12px;font-size:16px">${E(L("당기기","Pull"))}</button></div>`);
  K.act(L("그만두기","Stop"),()=>{stopGame();open();});
  const B=$("cbody").querySelector(".fsB"),M=$("cbody").querySelector(".fsM"),btn=$("cbody").querySelector(".fsBtn");
  const fish=wary&&Math.random()<0.85?null:roll(sp,{bait});
  game={phase:"wait",sp,fish,bait};
  const wait=(1.6+Math.random()*3.6)*(bait?0.7:1)*1000;
  const press=()=>{if(!game)return;if(game.phase==="wait"){stopGame();K.snd("error");M.textContent=L("너무 일찍 당겼어요. 물고기가 도망갔다.","Pulled too early. The fish fled.");btn.textContent=L("다시 던지기","Cast again");btn.onclick=cast;return;}
    if(game.phase==="bite"){clearTimeout(game.t);reel();}};
  btn.onclick=press;game.off=K.keys(e=>{if(e.key===" "||e.key==="e"||e.key==="E"){if(game&&game.phase!=="reel")press();return true;}});
  let bob=0;const wob=()=>{if(!game||game.phase!=="wait")return;if(!B.isConnected){stopGame();return;}bob++;B.style.transform=`translateY(${Math.sin(bob/3)*3}px)`;game.raf=requestAnimationFrame(wob);};wob();
  game.t=setTimeout(()=>{if(!game)return;if(!fish){stopGame();M.textContent=wary?L("오늘은 물고기들이 낚싯줄을 너무 많이 봤어요. 내일 다시.","The fish have seen too many lines today. Try tomorrow."):L("아무것도 물지 않았다. 바람만 지나갔다.","Nothing bit. Only the wind passed by.");btn.textContent=L("다시 던지기","Cast again");btn.onclick=cast;return;}
    game.phase="bite";cancelAnimationFrame(game.raf);B.textContent="💦";B.style.transform="translateY(10px)";M.textContent=L("입질! 지금!","Bite! Now!");K.snd("click");
    game.t=setTimeout(()=>{if(!game)return;stopGame();B.textContent="🪝";M.textContent=L("놓쳤다. 입질은 짧다.","Missed it. Bites are quick.");btn.textContent=L("다시 던지기","Cast again");btn.onclick=cast;},(0.75+0.12*(5-fish.r))*R0.win*(1+(T(()=>Pets.perk("fish"),0)||0))*1000);},wait);}
function reel(){const c=game.fish,R0=rod();game.phase="reel";const box=$("cbody").querySelector("#fsG");if(!box){stopGame();return;}
  box.innerHTML=`<p style="margin:4px 0">${E(L("걸렸다! 누르고 있으면 감겨요. '!!'일 땐 살살.","Hooked! Hold to reel. Ease off on '!!'."))}</p>
   <div style="font-size:12px;text-align:left">${E(L("장력","Tension"))}</div><div style="position:relative;height:16px;border-radius:8px;background:#232830;border:1px solid #555;overflow:hidden"><div style="position:absolute;left:12%;width:66%;top:0;bottom:0;background:#7ed95733"></div><div class="fsT" style="height:100%;width:30%;background:#f0b33a"></div></div>
   <div style="font-size:12px;text-align:left;margin-top:6px">${E(L("거리","Distance"))}</div><div style="height:16px;border-radius:8px;background:#232830;border:1px solid #555;overflow:hidden"><div class="fsP" style="height:100%;width:0;background:#5aa9e6"></div></div>
   <div class="fsW" style="font-size:30px;height:40px;margin-top:6px">🐟</div>
   <button type="button" class="pri fsHold" style="width:100%;padding:16px;font-size:17px;touch-action:none;user-select:none">${E(L("꾹 눌러 감기","Hold to reel"))}</button>`;
  const Tb=box.querySelector(".fsT"),Pb=box.querySelector(".fsP"),W=box.querySelector(".fsW"),H=box.querySelector(".fsHold");
  let hold=false,ten=30,prog=0,run=false,runT=1.5+Math.random()*1.5,slack=0,last=performance.now();
  const pw=0.6+c.r*0.32,sp=(c.k==="junk"||c.k==="spec")?0.6:1;
  const dn=e=>{hold=true;e&&e.preventDefault&&e.preventDefault();},up=()=>{hold=false;};
  H.addEventListener("pointerdown",dn);H.addEventListener("pointerup",up);H.addEventListener("pointerleave",up);H.addEventListener("pointercancel",up);
  if(game.off)game.off();game.off=K.keys(e=>{if(e.key===" "||e.key==="e"||e.key==="E"){if(e.type==="keydown")hold=true;return true;}});
  const ku=e=>{if(e.key===" "||e.key==="e"||e.key==="E")hold=false;};addEventListener("keyup",ku,true);const off0=game.off;game.off=()=>{off0();removeEventListener("keyup",ku,true);};
  const end=ok=>{const sz=sizeOf(c);stopGame();if(ok)land(c.id,sz);else{S().esc++;ST.save();K.snd("error");
    $("cbody").innerHTML=`<p style="text-align:center;font-size:30px">💨</p><p style="text-align:center">${E(ten>=100?L("줄이 끊어졌다! 너무 세게 감았어요.","The line snapped! Reeled too hard."):L("빠져나갔다. 줄이 너무 느슨했어요.","It slipped away. The line went slack."))}</p>`;
    $("cacts").innerHTML="";K.act(L("다시 던지기","Cast again"),cast,true);K.act(L("낚시 수첩","Fishing log"),open);}};
  const loop=now=>{if(!game)return;if(!box.isConnected){stopGame();return;}const dt=Math.min(0.05,(now-last)/1000);last=now;
    runT-=dt;if(runT<=0){run=!run;runT=run?(0.7+Math.random()*0.9)*(0.8+c.r*0.15):(1.2+Math.random()*1.8)/(0.7+c.r*0.12);}
    if(hold){ten+=dt*(run?95*pw:26)/R0.tens;prog+=dt*(run?3:15)*R0.reel*sp/(0.75+c.r*0.18);}
    else{ten-=dt*(run?14:34);if(run)prog-=dt*6*pw;}
    ten=Math.max(0,ten);prog=Math.max(0,prog);
    if(ten<12){slack+=dt;}else slack=Math.max(0,slack-dt*2);
    Tb.style.width=Math.min(100,ten)+"%";Tb.style.background=ten>78?"#e05050":ten<12?"#8a8f99":"#f0b33a";Pb.style.width=Math.min(100,prog)+"%";
    W.textContent=run?"🐟‼":"🐟";W.style.transform=`translateX(${(run?Math.sin(now/60)*14:Math.sin(now/300)*5)}px)`;
    if(ten>=100)return end(false);if(slack>2.6)return end(false);if(prog>=100)return end(true);
    game.raf=requestAnimationFrame(loop);};
  game.raf=requestAnimationFrame(loop);}

/* ── 낚은 뒤 ── */
function rec(c,size){const s=S();const d=s.dex[c.id]||(s.dex[c.id]={n:0,max:0,first:K.day()});d.n++;if(size>d.max)d.max=size;
  const gain=[0,8,14,24,40,70][c.r];s.xp+=gain;s.log.unshift({id:c.id,sz:size,d:K.day()});if(s.log.length>10)s.log.pop();
  const w=weekly();if(c.id===w.t.id){if(s.wk.w!==week())s.wk={w:week(),best:0,paid:s.wk.paid};if(size>s.wk.best)s.wk.best=size;}
  ST.save();if(size)K.score("fish_biggest",size,{better:"high",unit:"cm"});K.score("fish_dex",Object.keys(s.dex).length,{better:"high",unit:L("종"," species")});return d;}
function land(id,size){const c=BY[id];if(!c)return null;const before=lv().lv,isNew=!S().dex[c.id];const d=rec(c,size||0);const after=lv().lv;K.snd(c.r>=4?"levelup":"good");
  const big=size&&size>=d.max&&d.n>1;const star="⭐".repeat(c.r);
  const head=`<div style="text-align:center"><div style="font-size:40px">${c.k==="junk"?"🎒":c.k==="spec"?"📜":c.k==="inv"?"🐢":"🐟"}</div><h3 style="margin:4px 0">${E(c.n)} ${star}</h3>
    ${size?`<p>${E(L("{#}cm","{#}cm",size))}${big?" "+E(L("개인 최고 기록!","Personal best!")):""}${isNew?" "+E(L("도감 새 항목!","New dex entry!")):""}</p>`:isNew?`<p>${E(L("도감 새 항목!","New dex entry!"))}</p>`:""}
    <p class="note">${E(c.d)}</p>${after>before?`<p>🎉 ${E(L("낚시 레벨 {#}!","Fishing level {#}!",after))}</p>`:""}</div>`;
  let extra="";if(c.id==="bottle"){const s=S();const i=s.letters.length<LETTERS.length?s.letters.length:Math.floor(Math.random()*LETTERS.length);if(!s.letters.includes(i))s.letters.push(i);ST.save();extra=`<blockquote style="border-left:3px solid #f0b33a;padding:4px 8px;margin:8px 0">${E(LETTERS[i])}</blockquote>`;}
  K.card("🎣 "+L("낚았다!","Caught!"),SPOTS[(game&&game.sp)||spotHere()||"jaha"].n,head+extra);
  const rw=(k,o)=>{const r=K.grant("fish","fish:"+c.id+":"+k,o);return r;};
  const fin=(msg,r)=>{K.toast("🎣 "+msg+(r&&K.gotTxt(r)?" "+K.gotTxt(r):""));open();};
  if(c.k==="fish"){K.act(L("놓아주기","Release"),()=>{S().rel++;ST.save();fin(L("{s}을(를) 놓아줬어요.","Released the {s}.",c.n),rw("rel",{xp:6+c.r*6,rep:c.r>=4?2:1,why:L("방생","Release")}));},true);
    if(!/^(carp|jaha_king|koi_gold)$/.test(c.id))K.act(L("생태 조사에 기증","Donate to ecology survey"),()=>{S().don++;ST.save();fin(L("생명과학부 생태 조사팀에 {s}을(를) 기증했어요.","Donated the {s} to the life sciences ecology survey.",c.n),rw("don",{xp:4+c.r*3,money:Math.round((800+c.r*c.r*700+(size||0)*25)/100)*100,why:L("생태 조사 기증","Ecology donation")}));});}
  else if(c.k==="inv"){K.act(L("퇴치 보상 받기","Claim invasive bounty"),()=>{S().don++;ST.save();fin(L("외래종 {s} 퇴치에 협조했어요.","Helped remove an invasive {s}.",c.n),rw("inv",{xp:10+c.r*4,money:2500+c.r*1500,why:L("외래종 퇴치","Invasive removal")}));},true);}
  else{K.act(L("분실물 센터에 맡기기","Hand in to Lost and Found"),()=>{S().lost++;ST.save();fin(L("{s}을(를) 분실물 센터에 맡겼어요.","Handed the {s} to Lost and Found.",c.n),rw("lost",{xp:6+c.r*4,rep:c.id==="card"||c.id==="earbud"?2:1,money:c.id==="coin"?500:0,why:L("분실물 반환","Lost item returned")}));},true);
    if(c.id==="feather"||c.id==="bottle"||c.id==="pamphlet")K.act(L("가방에 넣기","Keep in bag"),()=>{K.item("fish_"+c.id,{n:c.n,slot:"acc",fx:c.id==="feather"?{CHA:1,LUK:1}:{INT:1,LUK:1},d:c.d,material:c.id==="feather"?"feather":"paper"});fin(L("{s}을(를) 가방에 넣었어요.","Put the {s} in your bag.",c.n),null);});}
  K.act(L("다시 던지기","Cast again"),cast);
  return {c,size,d};}

/* ── 낚시 수첩 ── */
function payWeek(){const s=S();const pw=week()-1;if(s.wk.w!==pw||s.wk.paid===pw||!s.wk.best)return null;const w=weekly(pw);const rank=1+w.rec.filter(r=>r.cm>s.wk.best).length;
  s.wk.paid=pw;ST.save();const prize=[0,30000,18000,10000,4000][rank];const r=K.grant("fish","fish:week",{money:prize,xp:40-rank*6,rep:rank===1?3:1,why:L("주간 월척 대회","Weekly big catch contest")});
  K.score("fish_week_rank",rank,{better:"low",unit:L("위","th")});K.toast(L("🏆 지난주 월척 대회 {#}위! {s}","🏆 Last week's big catch contest: rank {#}! {s}",rank,K.gotTxt(r)));return rank;}
function open(tab){const g=K.G();if(!g)return;rollDay();payWeek();tab=tab||"main";const s=S(),l=lv(),R0=rod(),sp=spotHere(),w=weekly();
  const tabs=[["main",L("낚시","Fishing")],["dex",L("도감","Dex")],["shop",L("낚싯대","Rods")],["week",L("월척 대회","Contest")]];
  const nav=`<div style="display:flex;gap:4px;margin-bottom:6px">${tabs.map(([k,n])=>`<button type="button" data-ft="${k}" ${k===tab?'class="pri"':""} style="flex:1">${E(n)}</button>`).join("")}</div>`;
  let body="";
  if(tab==="main"){const P=sp?pool(sp):[];
    body=`<p>${E(L("낚시 레벨 {#}","Fishing level {#}",l.lv))} <small class="note">(${l.cur}/${l.need})</small>, ${E(R0.n)}, ${E(L("떡밥 {#}개","Bait x{#}",s.bait))}</p>
     <p class="note">${E(K.SEASON_KO[K.season()])}, ${Math.floor(K.hour())}${E(L("시","h"))}${K.rain()?", "+E(L("비","rain")):""}. ${E(L("오늘 던진 횟수 {#}/{#}","Casts today {#}/{#}",s.dc,DAY_CASTS))}</p>
     ${sp?`<p>📍 ${E(SPOTS[sp].n)}: ${E(L("지금 여기서 낚일 수 있는 것 {#}가지","{#} things can bite here right now",P.length))}</p><p class="note">${P.map(c=>s.dex[c.id]?E(c.n):"❔").join(", ")}</p>`
       :`<p class="note">${E(L("자하연 물가, 관악산공원 호수공원 연못(데크, 정자), 관악산 계곡의 소에서 던질 수 있어요. 시간대, 계절, 비에 따라 다른 것이 물어요.","Cast at the Jahayeon shore, the Lake Park Pond deck or pavilion, or Gwanaksan stream pools. Time, season, and rain change what bites."))}</p>`}
     <label style="display:block;margin:4px 0"><input type="checkbox" id="fsBait" ${s.useBait?"checked":""}> ${E(L("떡밥 쓰기 (희귀한 것이 더 잘 물고 입질이 빨라요)","Use bait (rarer bites, faster)"))}</label>
     <p class="note">${E(L("놓아준 물고기 {#}, 기증 {#}, 분실물 반환 {#}, 놓친 것 {#}","Released {#}, donated {#}, returned items {#}, got away {#}",s.rel,s.don,s.lost,s.esc))}</p>
     ${s.log.length?`<p class="note">${E(L("최근","Recent"))}: ${s.log.slice(0,5).map(x=>E(BY[x.id]?BY[x.id].n:"?")+(x.sz?` ${x.sz}cm`:"")).join(", ")}</p>`:""}`;}
  else if(tab==="dex"){const n=Object.keys(s.dex).length;
    body=`<p>${E(L("도감 {#}/{#}","Dex {#}/{#}",n,CATCH.length))}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${CATCH.map(c=>{const d=s.dex[c.id];
      return `<div style="border:1px solid #ffffff22;border-radius:8px;padding:4px 6px;font-size:12px">${d?`<b>${E(c.n)}</b> ${"⭐".repeat(c.r)}<br>${E(SPOTS[c.at[0]].n)}${c.at.length>1?" +":""}${d.max?`, ${E(L("최고 {#}cm","best {#}cm",d.max))}`:""}, ×${d.n}`:`<b>❔</b> ${"⭐".repeat(c.r)}<br><span class="note">${E(c.at.map(a=>SPOTS[a].n).join(", "))}${c.se?", "+E(c.se.map(x=>K.SEASON_KO[x]).join(", ")):""}${c.h?`, ${c.h[0]}~${c.h[1]}${E(L("시","h"))}`:""}${c.rain?", "+E(L("비","rain")):""}</span>`}</div>`;}).join("")}</div>
     ${s.letters.length?`<p>${E(L("모은 유리병 편지 {#}/{#}","Bottle letters {#}/{#}",s.letters.length,LETTERS.length))}</p>${s.letters.map(i=>`<p class="note">"${E(LETTERS[i])}"</p>`).join("")}`:""}`;}
  else if(tab==="shop"){const dexN=Object.keys(s.dex).length;
    body=RODS.map((r,i)=>{const own=s.rod>=i,can=!own&&i===s.rod+1&&l.lv>=r.lv&&(!r.dex||dexN>=r.dex)&&g.P.pay>=r.price;
      return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${E(r.n)}</b> ${r.price?E(K.won(r.price)):""}<br><small class="note">${E(r.d)} ${E(L("필요 레벨 {#}","Needs level {#}",r.lv))}${r.dex?", "+E(L("도감 {#}종","{#} dex entries",r.dex)):""}</small><br>
        ${own?`<small>✅ ${E(s.rod===i?L("쓰는 중","In use"):L("가지고 있음","Owned"))}</small>`:`<button type="button" data-rod="${i}" ${can?"":"disabled"}>${E(L("사기","Buy"))}</button>`}</div>`;}).join("")+
      `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${E(L("떡밥 {#}개","Bait x{#}",BAIT_N))}</b> ${E(K.won(BAIT_PRICE))}<br><button type="button" data-bait="1" ${g.P.pay>=BAIT_PRICE?"":"disabled"}>${E(L("사기","Buy"))}</button></div>`;}
  else{const rank=1+w.rec.filter(r=>r.cm>(s.wk.w===week()?s.wk.best:0)).length;
    body=`<p>${E(L("이번 주 대상: {s}","This week's target: {s}",w.t.n))} <small class="note">(${E(w.t.at.map(a=>SPOTS[a].n).join(", "))})</small></p>
     <ol>${w.rec.map(r=>`<li>${E(r.who)} ${r.cm}cm</li>`).join("")}</ol>
     <p>${E(L("내 기록: {s}","My best: {s}",s.wk.w===week()&&s.wk.best?s.wk.best+"cm":"-"))}${s.wk.w===week()&&s.wk.best?", "+E(L("지금 {#}위","rank {#} now",rank)):""}</p>
     <p class="note">${E(L("주가 바뀐 뒤 수첩을 열면 순위대로 상금이 나와요 (1위 3만 원).","Open the log after the week ends to collect prize money by rank (1st: 30,000 won)."))}</p>`;}
  K.card("🎣 "+L("관악 낚시 수첩","Gwanak Fishing Log"),L("레벨 {#}, 도감 {#}/{#}","Level {#}, dex {#}/{#}",l.lv,Object.keys(s.dex).length,CATCH.length),nav+body);
  const cb=$("cbody");cb.querySelectorAll("[data-ft]").forEach(b=>b.onclick=()=>open(b.dataset.ft));
  const bx=cb.querySelector("#fsBait");if(bx)bx.onchange=()=>{s.useBait=bx.checked;ST.save();};
  cb.querySelectorAll("[data-rod]").forEach(b=>b.onclick=()=>{const i=+b.dataset.rod,r=RODS[i];if(g.P.pay<r.price)return;g.P.pay-=r.price;s.rod=i;ST.save();K.snd("good");K.toast(L("🎣 {s} 장만!","🎣 Got the {s}!",r.n));open("shop");});
  cb.querySelectorAll("[data-bait]").forEach(b=>b.onclick=()=>{if(g.P.pay<BAIT_PRICE)return;g.P.pay-=BAIT_PRICE;s.bait+=BAIT_N;ST.save();K.snd("click");open("shop");});
  if(sp)K.act(L("던지기","Cast"),cast,true);K.act(L("닫기","Close"),()=>g.closeCard());}

K.ready(g=>{K.spot(()=>!!spotHere()&&$("card").hidden,()=>open(),()=>L("🎣 낚시 ({s})","🎣 Fish ({s})",SPOTS[spotHere()].n));
  const at=jahaSignAt();if(at)K.sign(at[0],at[1],[L("🎣 자하연 낚시","🎣 Jahayeon Fishing"),L("놓아주기 환영, 잉어는 꼭 방생","Catch and release, koi always go back")],{bg:"#1f4e6b"});
  K.entry("fishing",{icon:"🎣",label:L("관악 낚시","Gwanak Fishing"),sub:L("자하연, 연못, 계곡. 도감, 낚싯대, 월척 대회","Ponds and streams. Dex, rods, weekly contest"),fn:()=>open()});});
window.Fishing={open,cast,CATCH,RODS,SPOTS,get S(){return S();},spotHere,roll,pool,land,week,weekly,lv,payWeek,_game:()=>game};
})();
