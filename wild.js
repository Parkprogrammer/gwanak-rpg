/* 관악 몬스터 (wild.js) — 캠퍼스를 걷다 보면 아주 가끔 근처 길가에 3D 몬스터가 나타나고, 화면 전환 없이 그 자리에서 기세를 겨룬다.
   - 2D 대결 화면, 전환 연출, 턴제, 카메라 컷, 게임 시간 정지는 없앴다(사용자 2026-11-29: "그 포켓몬 2D 대결 화면은 없애. 몬스터들로 대체해").
   - 나타나기: 걸은 거리 100m마다 4.5%(드물게, 기본) 또는 9%(가끔), 실제 시간 쿨다운 3분/90초. 도감(Y)에서 '가끔/드물게/끔'.
     건물 안, 셔틀, 카드/메뉴/지도/옷장 열림, 정지, 부수기 모드, 자동 이동 중에는 안 나오고, 그렇게 되면 있던 몬스터도 물러난다.
     자리는 플레이어에서 13~24m 떨어진 보행 그래프 점(건물 밖, 카메라 앞쪽 우선). 동시에 최대 3마리(흔한 상대는 가끔 둘이 함께).
   - 모델: 상대마다 코드로 만든 로우폴리(눈알 달림, MODEL). 움직이지 않는 단색 부품은 정점색 메시 하나로 구워(bake) 그리기 호출을 줄인다.
     머리 위 이름표 하나(이름, 등급, 레벨, 기세 막대).
   - 겨루기(실시간): 10m 안에 들어가면 시작. 화면 아래 버튼 줄에 역할별 기술 4개(논리=INT, 친화=CHA, 근성=STA 쿨다운 1.5/1.5/2.4초, 필살기 한 번),
     📸, 살펴보기 또는 🔮 수수께끼(요정), 물러나기. 키 1~5, E(지금 쓸 수 있는 가장 좋은 기술), 몬스터 클릭, 폰은 버튼 터치.
     몬스터는 3초 남짓마다 자기 기술(mv[])을 쓴다: 내 발밑에 빨간 원이 1.1초 차오른 뒤 판정, 원 밖으로 걸어 나가면 피한다. 세 번째마다 회심의 일격(원이 크다).
     30%로 특수기(회복, 졸음=기술 느려짐, 의욕 저하, 방어). 22m 넘게 멀어지면 겨루기 끝(도망). 기세를 다 꺾으면 15초 동안 어지러워하고 그 사이 📸.
     내 기세가 바닥나면 체력 -5만 잃고 몬스터가 물러간다.
   - 레벨: 상대마다 레벨(흔함 2~5, 드묾 6~10, 전설 12~16). 내 레벨이 낮으면 덜 먹히고 더 아프고 등록도 어렵다.
   - 요정: 전설 도감(L)의 이야기와 짝. 🔮 수수께끼(3지선다)를 맞히면 기세가 45% 꺾이고 등록이 쉬워진다. 처음 실으면 이야기가 열린다.
   - 상대는 사람이 아니다. 들개는 나오지 않는다. 고양이(peace)는 겨룰 수 없고 먹이 선택지도 없다(깜빡이기, 사진, 물러나기만).
   - 다른 게임의 이름, 그림, 문구, 소리는 쓰지 않는다.
   진행은 localStorage "gwanak-wild-v1"(형식 그대로, 멀티플레이 서버 저장에 함께 실린다). 자동 테스트(webdriver)에서는 무작위 조우가 꺼져 있고 ?wild=on으로 켠다. 테스트용 window.__wild. */
(function(){
"use strict";
const KEY="gwanak-wild-v1";
let G=null,X=null;
const S0=()=>({v:1,seen:{},reg:{},shiny:{},win:0,lose:0,flee:0,n:0,freq:1,titles:{}});
let S=S0();
// main에 먼저 들어갔던 2D판 저장({rate,met,dex:{id:{seen,caught,shiny}},wins,runs})도 읽어서 옮긴다
function migrate(o){const N=S0();if(o&&o.v===1)return Object.assign(N,o);if(!o||!(o.dex||o.rate))return N;
  N.freq={some:2,rare:1,off:0}[o.rate]??1;N.win=o.wins||0;N.flee=o.runs||0;for(const k in o.dex||{}){const d=o.dex[k]||{};if(d.seen)N.seen[k]=d.seen;if(d.caught)N.reg[k]=Date.now();if(d.shiny)N.shiny[k]=1;}
  N.n=Object.values(N.seen).reduce((a,b)=>a+b,0)||(o.met?1:0);return N;}
try{S=migrate(JSON.parse(localStorage.getItem(KEY)||"null"));}catch(e){}
// 자동 테스트(webdriver)에서는 무작위 조우를 끈다(다른 테스트를 방해하지 않게). ?wild=on 으로 켜고 ?wild=off 로 끈다
const Q=location.search||"",AUTO_OFF=/[?&]wild=off/.test(Q)||(navigator.webdriver&&!/[?&]wild=on/.test(Q));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(e){}};
const $=id=>document.getElementById(id);
const RP=()=>window.RPG&&window.RPG._;
const role=()=>{try{return window.__rpg.role;}catch(e){return "student";}};
const stat=k=>{try{return X._.stat(k)||0;}catch(e){return 3;}};
const lv=()=>{try{return window.__rpg.lv||1;}catch(e){return 1;}};
function xp(n,why){try{RP().xp(n,why||"야생");}catch(e){}}
function title(t){try{const s=X._story;if(s&&s.S){if(!s.S.titles.includes(t))s.S.titles.push(t);s.S.title=t;}}catch(e){}G.toast("칭호 획득: "+t);snd("badge");}
// 받침에 따라 조사 고르기: josa("까치","이/가") → "까치가"
function josa(w,pair){const [a,b]=pair.split("/");const n=typeof w==="string"?w:w.n;let jong;
  if(typeof w!=="string"&&w.jong!=null)jong=w.jong;else{const c=n.charCodeAt(n.length-1);jong=c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28!==0:false;}
  return n+(jong?a:b);}

/* ── 장소, 시간 ── */
const cen=p=>{let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];};
const ptOf=k=>{try{if(k==="자하연"||k==="버들골"){const a=k==="자하연"?G.JAHA:G.BUDLE;return a?(a.c||cen(a.p)):null;}
  if(k==="중도")return G.LIB?G.LIB.c:null;if(k==="정문")return G.GATE||null;if(k==="행정관")return G.ADMIN?G.ADMIN.c:null;if(k==="자운암"){const h=((window.RPG&&RPG._.HIKE)||[]).find(x=>x.id==="jaun");if(h&&h.c)return h.c;const q=G.poiBy&&G.poiBy(/^자운암$/);return q?q.c:[278,1452];}if(k==="규장각"){const b=(G.NAMED||[]).find(x=>/규장각/.test(x.n||x.name||""));return b?b.c:null;}if(k==="학관")return G.SU?G.SU.c:null;const b=G.BYDONG.get(k);return b?b.c:null;}catch(e){return null;}};
const near=(k,r)=>{const c=ptOf(k);return !!c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<r;};
const month=()=>new Date(2026,2,2+G.dayIdx()).getMonth()+1;
const raining=()=>{try{return !!G.RAIN.visible;}catch(e){return false;}};

/* ── 야생 명단 ──
   tier 1 흔함, 2 드묾, 3 전설.  weak/res: INT(논리), CHA(친화), STA(근성).  when(c): 나오는 조건.  hint: 도감의 서식지 힌트. */
const WILD=[
 {id:"nine",n:"9시 수업",e:"🕘",tier:1,hp:40,atk:[6,10],weak:"STA",res:"INT",hint:"아침의 캠퍼스",when:c=>c.h>=6.5&&c.h<10,
  mv:["출석을 불렀다","'5분만 더'를 속삭였다","강의실을 꼭대기 층으로 옮겼다"],d:"눈을 떠 보면 이미 시작돼 있다. 논리로는 이길 수 없고, 일어나는 수밖에 없다."},
 {id:"team",n:"조별과제",e:"🗂️",tier:1,hp:44,atk:[6,10],weak:"CHA",res:"STA",hint:"낮의 캠퍼스 어디서나",when:c=>c.h>=9&&c.h<22,
  mv:["단톡방을 조용하게 만들었다","'발표만 할게요'를 꺼냈다","자료 조사를 통째로 넘겼다"],d:"혼자 버티면 혼자 하게 된다. 먼저 말을 거는 쪽이 이긴다."},
 {id:"hill",n:"공대 오르막",e:"⛰️",tier:1,hp:50,atk:[7,11],weak:"STA",res:"CHA",hint:"윗공대(301, 302동) 가는 길",when:c=>near("301",380)||near("302",380),w:2.5,
  mv:["경사를 한 단계 올렸다","눈앞에서 셔틀을 떠나보냈다","계단을 한 층 더 꺼냈다"],d:"애교는 통하지 않는다. 다리로 대답해야 한다.",
  fact:"서울대입구역에서 302동까지 가는 직통 셔틀은 중간에 서지 않는다."},
 {id:"monday",n:"월요일",e:"📅",tier:1,hp:46,atk:[7,11],weak:"CHA",res:"INT",jong:true,hint:"월요일에만",when:c=>c.wd===0,w:1.6,
  mv:["주말의 기억을 지웠다","알람을 세 개 울렸다","일주일을 통째로 내밀었다"],d:"일주일에 한 번, 반드시 온다. 같이 겪는 사람이 있으면 견딜 만하다."},
 {id:"retake",n:"재수강",e:"🔁",tier:1,hp:42,atk:[6,10],weak:"INT",res:"STA",hint:"저녁부터 밤",when:c=>c.h>=18,
  mv:["지난 학기 성적표를 펼쳤다","같은 강의실로 다시 불렀다","'이번엔 다르겠지'를 속삭였다"],d:"버틴다고 사라지지 않는다. 이번에는 이해하고 넘어가야 한다."},
 {id:"kick",n:"방치된 킥보드",e:"🛴",tier:1,hp:36,atk:[5,9],weak:"INT",res:"STA",hint:"길 한가운데 어디서나",when:()=>true,
  mv:["길 한가운데 드러누웠다","삐— 경고음을 냈다","배터리 0%인 척했다"],d:"밀어도 안 움직인다. 반납 구역이 어디인지 아는 사람만 치울 수 있다."},
 {id:"work",n:"오늘의 공사",e:"🚧",tier:1,hp:48,atk:[6,10],weak:"INT",res:"STA",hint:"낮의 캠퍼스 어디서나",when:c=>c.h>=8&&c.h<18,
  mv:["가던 길을 막았다","우회로를 더 멀리 냈다","드릴 소리를 냈다"],d:"어제 없던 가림막이 오늘은 있다. 우회로를 먼저 찾는 쪽이 이긴다."},
 {id:"jumper",n:"주인 없는 과잠",e:"🧥",tier:1,hp:38,atk:[5,9],weak:"CHA",res:"INT",jong:true,hint:"저녁, 중앙도서관, 학생회관 근처",when:c=>c.h>=16&&(near("중도",300)||near("학관",300)),w:1.8,
  mv:["등판의 학번을 내밀었다","의자에 자리를 맡았다","소매를 휘둘렀다"],d:"의자에 걸린 지 사흘째. 주인을 찾아 주면 얌전해진다."},
 {id:"magpie",n:"까치",e:"🐦",tier:1,hp:34,atk:[4,8],weak:"CHA",res:"STA",animal:1,hint:"낮, 나무가 있는 곳",when:c=>c.h>=6&&c.h<18,
  mv:["깍깍 울었다","반짝이는 것을 노려봤다","나뭇가지를 떨어뜨렸다"],d:"눈싸움 상대. 해치지 않는다. 이쪽이 먼저 웃으면 진다."},
 {id:"squirrel",n:"청설모",e:"🐿️",tier:1,hp:34,atk:[4,8],weak:"STA",res:"INT",animal:1,hint:"버들골과 산자락",when:c=>near("버들골",420)||c.role==="hiker",w:1.8,
  mv:["나무 위로 올라가 내려다봤다","꼬리를 부풀렸다","도토리를 숨겼다"],d:"따라잡을 수 없다. 숨이 찰 때까지 지켜보는 쪽이 이긴다."},
 {id:"mosq",n:"버들골 모기",e:"🦟",tier:1,hp:30,atk:[5,9],weak:"STA",res:"CHA",hint:"여름밤, 버들골, 자하연",when:c=>c.mo>=6&&c.mo<=9&&(c.h>=18||c.h<5)&&(near("버들골",420)||near("자하연",300)),w:2.5,
  mv:["귓가에서 앵 소리를 냈다","불을 끄자마자 나타났다","발목만 노렸다"],d:"여름 축제의 숨은 참가자.",
  fact:"버들골 지하에는 폭우 때 계곡물을 받아 두는 2만 톤짜리 빗물저류조가 있다."},
 {id:"reject",n:"리젝 메일",e:"📧",tier:2,hp:52,atk:[8,12],weak:"STA",res:"CHA",jong:true,hint:"새벽. 대학원생에게 더 자주",when:c=>c.h<6,w:c=>c.role==="grad"?3:1,
  mv:["심사평을 길게 읊었다","'유감스럽게도'로 말문을 열었다","마감을 하루 당겼다"],d:"새벽에 온다. 친한 척은 통하지 않는다. 한 번 더 내는 사람이 이긴다."},
 {id:"duck",n:"선배 오리",e:"🦆",tier:2,hp:48,atk:[6,10],weak:"CHA",res:"INT",animal:1,hint:"자하연 물가",when:()=>near("자하연",170),w:3,
  mv:["'너 몇 학번?' 하고 물었다","학번으로 눌렀다","꽥 했다"],d:"자하연의 터줏대감. 따져 봐야 선배다. 인사를 잘하면 봐준다."},
 {id:"vend",n:"301동 자판기",e:"🥤",tier:2,hp:54,atk:[7,11],weak:"STA",res:"CHA",hint:"301동 근처",when:()=>near("301",220),w:2.5,
  mv:["동전만 삼켰다","음료를 중간에 걸어 놓았다","'품절' 불을 전부 켰다"],d:"돈을 넣는다고 나온다는 보장은 없다.",
  fact:"301동은 워낙 커서 '슈퍼 301'이라는 별명이 있다."},
 {id:"xbox",n:"엑박",e:"❎",tier:2,hp:50,atk:[7,11],weak:"INT",res:"STA",jong:true,hint:"302동 근처",when:()=>near("302",260),w:2.5,
  mv:["이미지를 불러오지 못했다","새로고침을 무시했다","404를 띄웠다"],d:"아무리 기다려도 그림은 뜨지 않는다.",
  fact:"302동 외벽의 빨간 X자 부조를 학생들은 '엑박'이라고 부른다."},
 {id:"sugang",n:"수강신청 서버",e:"🖥️",tier:2,hp:56,atk:[8,12],weak:"STA",res:"INT",hint:"오전 9시 전후",when:c=>c.h>=8.5&&c.h<10,w:1.5,
  mv:["대기 인원 3,412명을 띄웠다","정원을 0으로 만들었다","처음 화면으로 돌려보냈다"],d:"9시 정각에만 깨어난다. 매크로는 통하지 않는다. 손으로 버텨야 한다."},
 {id:"umb",n:"뒤집힌 우산",e:"☂️",tier:2,hp:44,atk:[6,10],weak:"STA",res:"CHA",jong:true,hint:"비 오는 날",when:c=>c.rain,w:5,
  mv:["바람을 타고 뒤집혔다","살 하나를 부러뜨렸다","빗물을 털었다"],d:"비 오는 날 오르막에서 태어난다.",
  fact:"정문에 비가 오면 301동에는 눈이 온다는 농담이 있을 만큼 캠퍼스 위아래의 높이 차가 크다."},
 {id:"cat",n:"캠퍼스 고양이",e:"🐈",tier:2,hp:1,atk:[0,0],weak:"",res:"",animal:1,peace:1,hint:"어디서나, 아주 가끔",when:()=>true,w:.7,
  mv:["하품을 했다","앞발을 핥았다","이쪽을 한 번 보고 고개를 돌렸다"],d:"겨룰 수 없다. 이미 졌다. 눈을 천천히 깜빡이면 인사를 받아 준다.",
  fact:"사람 음식은 고양이에게 해롭다. 캠퍼스 고양이에게는 먹을 것을 주지 않는다."},
 {id:"aplus",n:"A+",e:"💯",tier:3,hp:78,atk:[9,13],weak:"STA",res:"INT",jong:false,hint:"중앙도서관 근처. 전설",when:()=>near("중도",260),w:1,
  mv:["상대평가 비율을 꺼냈다","커트라인을 0.5점 올렸다","눈부시게 빛났다"],d:"모두가 찾지만 본 사람은 드물다. 머리보다 엉덩이가 무거운 쪽에게 온다.",
  fact:"이 게임의 학점 만점은 4.3이다."},
 {id:"jong",n:"종강",e:"🎉",tier:3,hp:60,atk:[5,9],weak:"CHA",res:"STA",jong:true,runs:.3,hint:"어디서나. 금방 달아난다. 전설",when:()=>true,w:1,
  mv:["'아직 멀었다'고 했다","기말고사 뒤로 숨었다","달력을 한 장 넘겼다"],d:"보이면 달아난다. 다 같이 기다릴 때 가장 빨리 온다."},
 {id:"snow",n:"첫눈",e:"❄️",tier:3,hp:66,atk:[8,12],weak:"STA",res:"CHA",jong:true,hint:"11~12월. 전설",when:c=>c.mo>=11,w:6,
  mv:["펑펑 내렸다","오르막을 얼렸다","셔틀을 멈춰 세웠다"],d:"예쁘다는 말이 나오는 건 정문까지다. 윗공대에서는 생존의 문제다."},
 /* 2차 추가: 귀엽고 웃긴 것들 */
 {id:"bung",n:"붕어빵",e:"🐟",tier:1,hp:36,atk:[4,8],weak:"CHA",res:"STA",jong:true,hint:"11~2월, 어디서나",when:c=>c.mo>=11||c.mo<=2,w:2.2,sp:["한 봉지 더","heal"],
  mv:["김을 모락모락 피웠다","꼬리부터 먹을지 머리부터 먹을지 물었다","팥이냐 슈크림이냐 따졌다"],d:"따끈따끈하다. 머리부터냐 꼬리부터냐, 답이 없는 질문을 던진다."},
 {id:"blossom",n:"자하연 벚꽃",e:"🌸",tier:1,hp:32,atk:[4,8],weak:"STA",res:"CHA",jong:true,hint:"4월, 자하연 근처",when:c=>c.mo===4&&near("자하연",320),w:4,sp:["꽃멀미","sleep"],
  mv:["꽃잎을 흩날렸다","사진 찍자고 졸랐다","'벚꽃의 꽃말은 중간고사'라고 속삭였다"],d:"예쁘다고 넋을 놓으면 시험 범위가 쌓인다."},
 {id:"sleepy",n:"식곤증",e:"😴",tier:1,hp:38,atk:[3,7],weak:"STA",res:"INT",jong:true,hint:"점심 먹은 뒤 1~3시",when:c=>c.h>=13&&c.h<15.5,w:2,sp:["꾸벅","sleep"],
  mv:["눈꺼풀을 눌렀다","교수님 목소리를 자장가로 바꿨다","필기를 지렁이로 만들었다"],d:"점심을 든든히 먹을수록 강해진다. 논리로는 못 이긴다."},
 {id:"printer",n:"용지 걸린 프린터",e:"🖨️",tier:1,hp:46,atk:[5,9],weak:"INT",res:"CHA",hint:"중앙도서관 근처",when:()=>near("중도",300),w:2,sp:["다시 시작","heal"],
  mv:["종이를 반만 뱉었다","'토너 부족'을 띄웠다","과제 마감 5분 전에 멈췄다"],d:"급할수록 걸린다. 달래도 소용없고, 뚜껑을 열 줄 알아야 한다."},
 {id:"batt",n:"배터리 1%",e:"🪫",tier:1,hp:30,atk:[6,10],weak:"INT",res:"STA",jong:false,hint:"저녁부터 밤",when:c=>c.h>=17,sp:["절전 모드","shell"],
  mv:["화면을 어둡게 했다","충전기를 집에 두고 왔다","결제 직전에 꺼지려 했다"],d:"기세가 처음부터 간당간당하다. 그런데 이상하게 안 꺼진다."},
 {id:"cutlet",n:"마지막 돈까스",e:"🍛",tier:1,hp:40,atk:[5,9],weak:"STA",res:"INT",hint:"점심때, 학생회관 근처",when:c=>c.h>=11&&c.h<13.5&&near("학관",320),w:3,sp:["소스 추가","heal"],
  mv:["줄이 길다고 알렸다","'품절 임박'을 띄웠다","바삭한 소리를 냈다"],d:"내 앞에서 끊기는 줄 알았는데 하나 남아 있었다. 줄을 버틴 사람의 것."},
 {id:"bus",n:"만원 셔틀",e:"🚌",tier:1,hp:52,atk:[6,10],weak:"STA",res:"CHA",jong:true,hint:"아침, 정문 근처",when:c=>c.h>=7.5&&c.h<10.5&&near("정문",420),w:3,sp:["다음 차 타세요","weak"],
  mv:["문을 닫았다","'안쪽으로 들어가세요'를 외쳤다","눈앞에서 출발했다"],d:"창문마다 얼굴이 눌려 있다. 부탁해도 자리는 안 생긴다."},
 {id:"parcel",n:"택배 산",e:"📦",tier:1,hp:48,atk:[5,9],weak:"INT",res:"STA",jong:true,hint:"저녁, 어디서나",when:c=>c.h>=17&&c.h<23,w:.9,sp:["상자 뒤에 숨기","shell"],
  mv:["운송장 번호를 섞었다","비슷한 상자를 열 개 쌓았다","'문 앞에 두었습니다'라고 했다"],d:"내 것이 분명히 저 안에 있다. 힘으로는 못 찾는다. 운송장을 읽어야 한다."},
 {id:"pigeon",n:"학관 비둘기",e:"🕊️",tier:1,hp:36,atk:[4,8],weak:"STA",res:"CHA",animal:1,hint:"낮, 학생회관, 중앙도서관 앞",when:c=>c.h>=8&&c.h<18&&(near("학관",300)||near("중도",300)),w:2,sp:["안 비켜","shell"],
  mv:["비키지 않았다","고개를 까딱까딱했다","구구 했다"],d:"사람을 무서워하지 않는다. 길은 이쪽이 돌아가야 한다. 먹을 것은 주지 않는다."},
 {id:"snail",n:"비 온 뒤 달팽이",e:"🐌",tier:1,hp:28,atk:[2,5],weak:"CHA",res:"STA",animal:1,hint:"비 오는 날",when:c=>c.rain,w:4,sp:["껍데기에 숨기","shell"],
  mv:["아주 천천히 다가왔다","더듬이를 세웠다","길 한가운데서 멈췄다"],d:"느리다. 그런데 기다려 주게 된다. 밟지 않게 길가로 옮겨 주면 고마워한다."},
 {id:"leaves",n:"낙엽 더미",e:"🍂",tier:1,hp:40,atk:[4,8],weak:"CHA",res:"INT",hint:"10~11월",when:c=>c.mo===10||c.mo===11,w:2.2,sp:["바스락","sleep"],
  mv:["바람에 다시 흩어졌다","발밑에서 바스락거렸다","쓸어 놓은 자리로 돌아왔다"],d:"쓸어도 쓸어도 돌아온다. 한 번 뛰어들어 주면 만족한다."},
 {id:"balloon",n:"놓친 풍선",e:"🎈",tier:2,hp:34,atk:[3,7],weak:"CHA",res:"STA",jong:true,runs:.15,hint:"축제철(5월, 9~10월)",when:c=>c.mo===5||c.mo===9||c.mo===10,w:2.5,
  mv:["조금 더 높이 올라갔다","줄을 살랑거렸다","나무에 걸릴 뻔했다"],d:"축제 부스에서 누가 놓쳤다. 뛰면 달아나고 달래면 내려온다."},
 {id:"cancel",n:"휴강 공지",e:"📢",tier:3,hp:58,atk:[4,8],weak:"CHA",res:"INT",runs:.25,hint:"평일 아침. 금방 사라진다. 전설",when:c=>c.wd<5&&c.h>=7&&c.h<11,w:1.6,
  mv:["'착오였습니다'라고 정정하려 했다","보강 날짜를 꺼냈다","다른 분반 이야기였다"],d:"아침에 떴다가 사라진다. 본 사람은 하루가 길어진다."},
 /* 3차 추가: 관악의 요정들. 전설 도감(L)의 설화, 실화와 짝을 이룬다(lg = 전설 id). 겨루기보다 수수께끼(quiz)가 지름길이다.
    tale과 quiz의 사실은 legends/*.json 팩과 소스북에 근거가 있는 것만 쓴다. 지어낸 이야기는 tale에 그렇게 적는다. */
 {id:"f_sha",n:"샤 요정",e:"🗝️",fairy:1,tier:2,lr:[3,6],hp:40,atk:[3,6],weak:"INT",res:"STA",jong:true,lg:"gsdkey",hint:"정문 근처",when:()=>near("정문",260),w:1.6,sp:["열쇠 숨기기","shell"],
  mv:["열쇠를 짤랑거렸다","세 획으로 흩어졌다가 다시 모였다","'샤'라고 읽으면 삐졌다"],d:"정문 조형물에 사는 요정. 'ㄱㅅㄷ'이라고 불러 주면 좋아한다.",
  quiz:["정문 '샤'는 어떤 글자를 겹친 모양일까?",["ㄱ, ㅅ, ㄷ","ㅅ, ㅑ","ㅅ, ㄴ, ㅇ"],0,"국립, 서울, 대학교의 첫소리 ㄱ, ㅅ, ㄷ."],
  tale:"정문은 ㄱ, ㅅ, ㄷ을 겹친 열쇠 모양이고, 학교는 이를 '진리를 찾는 열쇠'로 풀이한다. 처음 섰을 때는 황토색이었고 2006년에 은회색으로 다시 칠했다고 전한다. 요정의 옷자락에도 누런 물감 자국이 남아 있다."},
 {id:"f_brush",n:"자하의 붓 요정",e:"🖌️",fairy:1,tier:2,lr:[3,7],hp:42,atk:[3,6],weak:"CHA",res:"INT",jong:true,lg:"jaha",hint:"해 질 녘 자하연",when:c=>c.h>=16.5&&c.h<20&&near("자하연",260),w:3,sp:["먹물 한 방울","weak"],
  mv:["허공에 시를 한 줄 썼다","노을에 붓을 적셨다","먹물을 톡 튀겼다"],d:"노을이 연못에 내려앉을 때만 나온다. 시 한 수 읊어 주면 얌전해진다.",
  quiz:["'자하(紫霞)'는 무슨 뜻일까?",["보랏빛 노을","푸른 연못","붉은 단풍"],0,"자하연은 옛 지명 자하동에서 왔고, 자하는 보랏빛 노을이라는 뜻."],
  tale:"자하연은 이 일대의 옛 이름 '자하동'에서 왔다. 자하동은 시, 서, 화에 두루 뛰어났던 조선 후기 문인 신위(호 자하)의 고향으로 알려져 있다. 붓 요정은 그가 두고 간 붓이라고 스스로 주장한다(주장일 뿐이다)."},
 {id:"f_haetae",n:"꼬마 해태",e:"🦁",fairy:1,tier:2,lr:[4,8],hp:50,atk:[4,7],weak:"CHA",res:"STA",lg:"fire",hint:"비 오는 날, 또는 버들골, 정문 근처",when:c=>c.rain||near("버들골",300)||near("정문",200),w:c=>c.rain?3:1,sp:["물 한 모금","heal"],
  mv:["관악산 쪽을 노려봤다","꼬리로 물을 튀겼다","으르렁(작게) 했다"],d:"불을 보면 노려보고 물을 보면 좋아한다. 쓰다듬으면 진다.",
  quiz:["풍수 설화에서 해태가 다스린다는 것은?",["물","바람","쇠"],0,"불기운을 누르는 물의 신수로 전해진다."],
  tale:"(전해지는 이야기) 관악산은 봉우리가 불꽃처럼 솟아 '불의 산'으로 여겨졌고, 그 기운을 누르려고 경복궁 앞에 물을 다스리는 해태상을 두었다는 설명이 널리 전해진다. 캠퍼스 땅속에는 큰비 때 계곡물을 받아 두는 빗물저류조가 실제로 있다. 꼬마 해태는 거기가 제 물그릇이라고 한다."},
 {id:"f_star",n:"별똥 요정",e:"🌠",fairy:1,tier:2,lr:[4,8],hp:38,atk:[3,6],weak:"INT",res:"CHA",jong:true,runs:.12,lg:"star",hint:"맑은 밤",when:c=>(c.h>=20||c.h<4)&&!c.rain,w:1.2,sp:["반짝","sleep"],
  mv:["꼬리로 선을 그었다","북쪽 하늘을 가리켰다","소원을 빌라고 재촉했다"],d:"낙성대 쪽으로 떨어지다가 길을 잘못 들었다. 소원은 한 개만 받는다.",
  quiz:["'낙성대(落星垈)'는 무슨 뜻일까?",["별이 떨어진 터","즐거운 성터","꽃잎이 진 언덕"],0,"강감찬이 태어날 때 큰 별이 떨어졌다는 이야기에서 왔다고 전해진다."],
  tale:"(전해지는 이야기) 캠퍼스 가까운 낙성대는 '별이 떨어진 터'라는 뜻이다. 고려의 장군 강감찬이 태어날 때 큰 별이 떨어졌다는 이야기에서 이름이 왔다고 한다. 별똥 요정은 자기가 그 별의 막내라고 한다."},
 {id:"f_wind",n:"연주대 바람 요정",e:"🍃",fairy:1,tier:2,lr:[4,8],hp:40,atk:[3,6],weak:"STA",res:"INT",jong:true,lg:"yeonju",hint:"이른 아침, 또는 등산객에게",when:c=>c.role==="hiker"||(c.h>=5&&c.h<8),w:c=>c.role==="hiker"?2.2:1.2,sp:["산바람","weak"],
  mv:["북쪽을 오래 바라봤다","모자를 날렸다","땀을 식혀 줬다(공격인지 모르겠다)"],d:"벼랑 위에서 내려온 바람. 누군가를 그리워하는데 누군지는 잊었다고 한다.",
  quiz:["연주대(戀主臺)는 누구를 그리워한다는 뜻일까?",["임금","어머니","고향 친구"],0,"'임금을 그리워하는 대'라는 뜻."],
  tale:"(전해지는 이야기) 관악산 정상 벼랑 위 연주대는 '임금을 그리워하는 대'라는 뜻이다. 고려가 망한 뒤 옛 신하들이 올라 개경 쪽을 바라보며 그리워했다는 이야기에서 이름이 왔다고 전한다. 정상 표지석에는 629m라고 적혀 있다."},
 {id:"f_lux",n:"빛 요정 룩스",e:"🕯️",fairy:1,tier:2,lr:[4,8],hp:44,atk:[3,6],weak:"INT",res:"CHA",lg:"veritas",hint:"밤, 중앙도서관 근처",when:c=>(c.h>=19||c.h<6)&&near("중도",300),w:2.4,sp:["형광등은 나의 빛","heal"],
  mv:["열람실 불을 하나 더 켰다","라틴어로 중얼거렸다","눈이 부시게 빛났다"],d:"늦게까지 불 켜진 열람실 창가에 산다. 불을 끄면 서운해한다.",
  quiz:["교훈 'VERITAS LUX MEA'의 뜻은?",["진리는 나의 빛","빛은 나의 길","진리를 향한 걸음"],0,"라틴어로 '진리는 나의 빛'."],
  tale:"서울대의 교훈은 라틴어 'VERITAS LUX MEA', 우리말로 '진리는 나의 빛'이다. 룩스는 새벽까지 불 켜진 열람실에서 태어났다고 한다. 시험기간에는 식구가 는다."},
 {id:"f_bell",n:"종지기 요정",e:"🔔",fairy:1,tier:2,lr:[4,8],hp:46,atk:[3,6],weak:"INT",res:"STA",lg:"justicebell",hint:"정오 무렵",when:c=>c.h>=11.5&&c.h<13,w:.9,sp:["뎅—","sleep"],
  mv:["종을 한 번 울렸다","'정숙'이라고 했다","저울을 꺼내 무게를 쟀다"],d:"산을 넘어 이사 온 종을 따라왔다. 시험 전에 고개를 숙이면 모른 척해 준다.",
  quiz:["'정의의 종'은 어디에서 옮겨 온 종일까?",["동숭동","수원","공릉동"],0,"법과대학이 있던 동숭동에서 관악으로 옮겨 왔다."],
  tale:"관악으로 오기 전 법과대학은 동숭동에 있었고, 그 상징이 '정의의 종'이었다. 종은 1975년 종합화 때 관악으로 옮겨 와 지금도 볼 수 있다. 종지기 요정은 이삿짐 사이에 끼어 왔다고 한다."},
 {id:"f_grass",n:"잔디 요정",e:"🌱",fairy:1,tier:2,lr:[3,6],hp:36,atk:[3,6],weak:"CHA",res:"INT",jong:true,lg:"presgrass",hint:"행정관 앞",when:()=>near("행정관",220),w:3,sp:["호루라기","weak"],
  mv:["'밟지 마시오' 팻말을 들었다","호루라기를 불었다","풀 냄새를 풍겼다"],d:"옛날엔 아무도 못 밟게 지켰다. 요즘은 돗자리 펴는 사람을 구경한다.",
  quiz:["행정관 앞 잔디밭의 옛 별명은?",["총장잔디","교수잔디","새내기잔디"],0,"1980년대에 학생들이 밟지 못하게 하면서 붙은 이름."],
  tale:"행정관 앞 잔디밭은 1980년대 한 총장이 밟지 못하게 하면서 '총장 잔디'로 불렸다. 2022년 말 누구나 쉬는 '잔디광장'으로 다시 문을 열었다. 잔디 요정은 호루라기를 아직 못 버렸다."},
 {id:"f_worm",n:"책벌레 요정",e:"🐛",fairy:1,tier:2,lr:[3,7],hp:40,atk:[3,6],weak:"INT",res:"CHA",jong:true,lg:"bookworm",hint:"낮, 중앙도서관, 규장각 근처",when:c=>c.h>=9&&c.h<19&&(near("중도",260)||near("규장각",220)),w:1.6,sp:["정숙","sleep"],
  mv:["책장을 사각사각 넘겼다","안경을 고쳐 썼다","'쉿' 했다"],d:"책을 먹지 않는다. 읽는다. 온도와 습도에 예민하다.",
  quiz:["규장각이 보존하는 것은?",["조선 왕실의 기록","공룡 화석","옛날 악기"],0,"조선 왕실 기록을 보존한다."],
  tale:"(지어낸 이야기) 규장각의 '책벌레'는 사실 오래된 책이 벌레 먹지 않게 온도와 습도를 지키는 사람들의 별명이었다고 한다. 규장각이 조선 왕실 기록을 보존한다는 것은 사실이다. 이 요정은 그 사람들을 존경해서 흰 장갑을 낀다."},
 {id:"f_drop",n:"폭포 물방울 요정",e:"💧",fairy:1,tier:2,lr:[4,8],hp:36,atk:[3,6],weak:"STA",res:"CHA",jong:true,lg:"falls",hint:"윗공대, 비 오는 날이나 여름",when:c=>(near("301",420)||near("302",420))&&(c.rain||(c.mo>=6&&c.mo<=8)),w:3,sp:["졸졸","heal"],
  mv:["퐁당 튀었다","무지개를 잠깐 걸었다","등줄기에 떨어졌다"],d:"공대 언덕을 다 올라온 사람에게만 보인다. 비가 오면 식구가 는다.",
  quiz:["공대 폭포의 높이는 대략?",["7m쯤","70m쯤","70cm쯤"],0,"관악산 물줄기가 순환도로를 건너며 7m쯤 떨어진다."],
  tale:"공과대학 뒤편에는 관악산 물줄기가 순환도로를 건너며 떨어지는 높이 7m쯤의 '공대 폭포'가 실제로 있다. 비 온 뒤에 물이 많다. 물방울 요정은 평소엔 졸졸, 장마철엔 콸콸이다."},
 {id:"f_carp",n:"잉어 요정 Mk.II",e:"🐟",fairy:1,tier:2,lr:[4,8],hp:46,atk:[3,7],weak:"INT",res:"STA",lg:"carp",hint:"밤, 자하연 물가",when:c=>(c.h>=20||c.h<5)&&near("자하연",200),w:3,sp:["충전 중","heal"],
  mv:["눈을 초록색으로 깜박였다","삐빅 소리를 냈다","줄 맞춰 섰다(혼자인데)"],d:"요정인지 로봇인지 본인도 헷갈린다. '못 본 걸로 해 주세요.'",
  quiz:["자하연 잉어를 두고 도는 농담은?",["기계공학부가 만든 로봇이다","연못의 원래 주인이다","학번이 없다"],0,"유난히 크고 사람을 안 무서워해서 생긴 농담."],
  tale:"(학생 농담을 부풀린 이야기) 자하연 잉어가 유난히 크고 사람을 안 무서워해서 '기계공학부가 만든 로봇'이라는 농담이 돈다. 밤에 줄 맞춰 충전한다는 대목은 지어낸 것이다."},
 {id:"f_tiger",n:"호암산 아기 호랑이",e:"🐯",fairy:1,tier:2,lr:[5,9],hp:52,atk:[4,8],weak:"CHA",res:"STA",lg:"tiger",hint:"새벽, 또는 등산객에게",when:c=>c.role==="hiker"||c.h<5.5,w:c=>c.role==="hiker"?1.8:.8,sp:["어흥(작게)","weak"],
  mv:["어흥 했는데 야옹처럼 들렸다","바위 위에 올라 폼을 잡았다","우물물을 찰박거렸다"],d:"무서운 척하지만 우물가에서 물장난하다 들켰다. 곶감 이야기는 싫어한다.",
  quiz:["호암산은 산세가 무엇을 닮아 붙은 이름일까?",["호랑이","호박","호수"],0,"호랑이 바위 산이라는 뜻."],
  tale:"(전해지는 이야기) 관악산 서쪽 줄기 호암산은 산세가 호랑이를 닮아 그런 이름이 붙었다고 한다. 호랑이 기운을 누르려고 산 위에 우물과 석상을 두었다는 이야기가 함께 내려온다."},
 {id:"f_plaster",n:"석고상 요정",e:"🗿",fairy:1,tier:2,lr:[3,7],hp:44,atk:[3,6],weak:"CHA",res:"INT",jong:true,lg:"plaster",hint:"밤, 미대(51동) 근처",when:c=>(c.h>=20||c.h<6)&&near("51",260),w:3,sp:["각도 바꾸기","shell"],
  mv:["슬쩍 고개를 돌렸다","어제와 다른 포즈를 잡았다","목탄 가루를 날렸다"],d:"밤마다 방향이 바뀐다. 본인은 가만히 있었다고 한다.",
  quiz:["(게임 속 이야기) 밤마다 석고상을 돌려놓은 범인은?",["늦게 남은 미대생","경비 아저씨","바람"],0,"같은 각도만 그리다 질려서."],
  tale:"(지어낸 이야기) 늦게까지 작업하던 미대생들이 같은 각도만 그리다 질려 매일 밤 석고상 방향을 슬쩍 바꿔 놓았고, 아침 수업 학생들은 석고상이 움직였다며 술렁였다는 이야기. 미술대학 건물 51동은 실제로 있다."},
 {id:"f_rice",n:"천원 밥알 요정",e:"🍚",fairy:1,tier:2,lr:[3,6],hp:36,atk:[2,5],weak:"CHA",res:"STA",jong:true,hint:"아침, 학생회관 근처",when:c=>c.h>=7.5&&c.h<9.8&&near("학관",300),w:3,sp:["든든하게","heal"],
  mv:["김을 모락모락 피웠다","'밥은 먹고 다니냐'고 물었다","숟가락을 내밀었다"],d:"아침을 거른 사람 앞에만 나타난다. 잔소리가 좀 있다.",
  quiz:["'천원의 식사'는 어느 끼니로 시작했을까?",["아침","점심","야식"],0,"학생회관 식당 아침밥에서 시작했다."],
  tale:"2015년 학생회관 식당이 아침밥을 1,000원에 내놓으면서 '천원의 식사'가 시작됐다. 기부금으로 이어 간다. 밥알 요정은 식판 마지막 한 톨에서 태어났다고 한다."},
 /* 4차 추가: 자운암. 전설 팩 p13(jaunam, jaunmother)과 짝. 지금도 기도하러 오는 절이라 절과 신앙은 웃음거리로 쓰지 않는다. 스님과 신도는 나오지 않는다. */
 {id:"f_cloud",n:"자줏빛 구름 요정",e:"☁️",fairy:1,tier:2,lr:[3,7],hp:40,atk:[3,6],weak:"CHA",res:"STA",jong:true,lg:"jaunam",hint:"자운암, 해 질 녘에는 신공학관 뒤에도",when:c=>near("자운암",320)||(c.h>=17&&c.h<19.5&&(near("301",300)||near("302",300))),w:3,sp:["뭉게뭉게","shell"],
  mv:["골짜기를 포근하게 덮었다","노을빛으로 물들었다","이마의 땀을 식혀 줬다(공격인지 모르겠다)"],d:"해 질 녘에 골짜기 위로 내려온다. 이름을 한자로 물어보면 두 가지로 대답한다.",
  quiz:["자운암의 '자운'은 처음에 무슨 뜻이었을까?",["자줏빛 구름","자비로운 구름","스스로 움직이는 구름"],0,"처음에는 자줏빛 구름(紫雲)이었고, 1734년에 고쳐 지으면서 자비로운 구름(慈雲)으로 바꿨다고 전한다."],
  tale:"(전해지는 이야기) 자운암은 서울대 신공학관 뒤 골짜기 중턱에 있는 전통사찰이다. 처음 이름은 자줏빛 구름이라는 뜻이었고, 1734년에 고쳐 지으면서 자비로운 구름이라는 뜻의 한자로 바꿨다고 한다. 구름 요정은 둘 다 자기 이름이라고 한다."},
 {id:"f_chime",n:"풍경 물고기 요정",e:"🎐",fairy:1,tier:2,lr:[3,7],hp:38,atk:[2,5],weak:"INT",res:"CHA",jong:true,lg:"jaunam",hint:"자운암",when:()=>near("자운암",300),w:3,sp:["댕그랑","sleep"],
  mv:["댕그랑 울렸다","바람을 타고 한 바퀴 돌았다","눈을 뜬 채로 졸지 않았다"],d:"처마 끝에 매달려 산다. 물고기는 눈을 감지 않아서 조는 걸 들킨 적이 없다. 1교시 학생들이 부러워한다.",
  quiz:["자운암을 처음 세웠다고 전해지는 사람은?",["무학대사","원효대사","자하 신위"],0,"1396년에 무학대사가 세웠다고 전해진다."],
  tale:"(전해지는 이야기) 자운암은 1396년에 무학대사가 세웠다고 전해진다. 절이 있는 골짜기는 예부터 자하동천이라 불렸는데, 자하연의 '자하'와 같은 글자다. 풍경 요정은 600년 동안 한 번도 안 졸았다고 주장한다."},
 {id:"f_cairn",n:"소원 돌탑 요정",e:"🪨",fairy:1,tier:2,lr:[3,6],hp:48,atk:[3,6],weak:"STA",res:"INT",jong:true,lg:"jaunam",hint:"자운암 가는 길",when:()=>near("자운암",420),w:2.2,sp:["돌 하나 더","shell"],
  mv:["돌을 하나 더 얹었다","흔들렸지만 안 무너졌다","소원이 뭐냐고 물었다"],d:"지나가는 사람이 돌을 하나씩 얹어 줘서 자랐다. 학점 소원이 제일 많아서 어깨가 무겁다.",
  quiz:["자운암은 캠퍼스의 어느 건물 뒤 골짜기에 있을까?",["신공학관","중앙도서관","학생회관"],0,"신공학관 뒤 골짜기 중턱."],
  tale:"자운암은 공대 신공학관 뒤 골짜기에 있어서, 공대생에게는 수업 듣다 고개를 들면 보이는 절이다. 시험 전날 돌탑에 돌이 유난히 많이 쌓인다는 건 이 게임이 지어낸 이야기다."},
 {id:"f_lantern",n:"연등 요정",e:"🏮",fairy:1,tier:2,lr:[3,7],hp:40,atk:[2,5],weak:"CHA",res:"INT",jong:true,lg:"jaunmother",hint:"저녁, 자운암",when:c=>(c.h>=16||c.h<6)&&near("자운암",320),w:3,sp:["따뜻한 불빛","heal"],
  mv:["불빛을 살랑 흔들었다","길을 밝혀 줬다","'밥은 먹었니' 하고 물었다"],d:"누군가의 안부를 비는 마음에서 켜졌다. 만나면 집에 전화하고 싶어진다.",
  quiz:["성종이 자운암에 위패를 모신 것은 누구의 안녕을 빌어서였다고 전할까?",["어머니","스승","친구"],0,"어머니의 안녕을 빌며 모셨다고 전한다."],
  tale:"(전해지는 이야기) 자운암에는 조선의 임금 성종이 어머니의 안녕을 빌며 모신 위패가 지금까지 전해 온다고 한다. 연등 요정은 그 마음이 식지 않게 불을 지킨다고 한다."},
 {id:"jstairs",n:"자운암 가는 돌계단",e:"🪜",tier:1,hp:50,atk:[6,10],weak:"STA",res:"CHA",jong:true,hint:"자운암 가는 길",when:()=>near("자운암",520),w:2.2,sp:["한 굽이 더","heal"],
  mv:["'거의 다 왔다'고 했다(세 번째)","한 굽이를 더 꺼냈다","숨을 턱까지 채웠다"],d:"공대 오르막을 다 올랐다고 생각한 사람 앞에 나타난다. 다 오르면 풍경 소리가 들린다.",
  fact:"자운암은 서울대 신공학관 뒤 골짜기 중턱에 있다."},
 {id:"jsun",n:"자운암 해돋이",e:"🌅",tier:3,hp:56,atk:[3,6],weak:"STA",res:"INT",runs:.2,hint:"새벽, 자운암. 금방 떠오른다. 전설",when:c=>c.h>=5&&c.h<7.5&&near("자운암",380),w:8,
  mv:["능선 위로 조금 더 올라왔다","캠퍼스를 금빛으로 칠했다","눈을 못 뜨게 했다"],d:"부지런한 사람만 본다. 붙잡을 수는 없고, 다 뜨기 전에 한 장 찍는 수밖에 없다."},
 {id:"eggrun",n:"탈출한 달걀",e:"🥚",tier:1,hp:26,atk:[2,5],weak:"CHA",res:"STA",jong:true,hint:"낮, 공대 38동과 301동, 302동 근처",when:c=>c.h>=9&&c.h<19&&(near("38",260)||near("301",300)||near("302",300)),w:1.6,sp:["뽁뽁이 두르기","shell"],
  mv:["데굴데굴 굴렀다","금이 갈 듯 말 듯 했다","작은 낙하산을 폈다"],d:"에그 드랍에서 살아남아 달아난 달걀. 세게 나가면 안 된다. 살살 달래야 한다."},
 /* 5차 추가: 학교 상징 요정 둘과, 어디서나 불쑥 나오는 재미있는 것들 */
 {id:"f_crane",n:"학 요정",e:"🕊️",fairy:1,tier:2,lr:[4,8],hp:44,atk:[3,6],weak:"CHA",res:"INT",jong:true,runs:.1,hint:"낮, 캠퍼스 어디서나. 가끔 날아가 버린다",when:c=>c.h>=7&&c.h<18.5,w:1.3,sp:["고고한 날갯짓","shell"],
  mv:["한 다리로 서서 내려다봤다","목을 길게 뺐다","우아하게 한 바퀴 돌았다"],d:"고고하다. 그런데 목이 길어서 강의실 문에 자주 걸린다. 한 다리로 서서 조는 것을 들키면 못 본 척해 줘야 한다.",
  quiz:["서울대의 교조(학교를 상징하는 새)는?",["백학","까치","비둘기"],0,"고고하게 비상하는 백학."],
  tale:"서울대의 교조는 백학이다. 학교 안내서는 '고고하게 비상하는 백학'이라고 소개하고, 개교 60주년 엠블럼도 학의 모양을 응용해 만들었다. 학 요정은 캠퍼스에서 실제 학을 본 사람이 없다는 말에 조금 서운해한다."},
 {id:"f_zelkova",n:"느티나무 요정",e:"🌳",fairy:1,tier:2,lr:[3,7],hp:54,atk:[2,5],weak:"CHA",res:"STA",hint:"정문 근처, 큰 나무 아래",when:()=>near("정문",420),w:1.6,sp:["그늘 드리우기","sleep"],
  mv:["그늘을 넓게 드리웠다","잎을 한 장 떨어뜨렸다","가만히 서 있었다(원래 그렇다)"],d:"누구에게나 그늘을 내준다. 싸울 마음이 없어서 이쪽이 먼저 졸리다.",
  quiz:["서울대의 교목(학교를 상징하는 나무)은?",["느티나무","은행나무","소나무"],0,"만물을 포용하는 너그러움을 뜻하는 느티나무."],
  tale:"서울대의 교목은 느티나무다. 학교 안내서는 '만물을 포용하는 너그러움'을 상징한다고 소개한다. 1975년 관악으로 옮겨 올 때 진입로에 느티나무가 서 있었다는 사진 기록도 있다."},
 {id:"wifi",n:"한 칸 남은 와이파이",e:"📶",tier:1,hp:36,atk:[5,9],weak:"INT",res:"CHA",hint:"어디서나 불쑥",when:()=>true,w:.8,sp:["다시 연결 중","heal"],
  mv:["한 칸으로 줄었다","로그인 창을 또 띄웠다","영상을 가장 궁금한 데서 멈췄다"],d:"분명히 잡히는데 아무것도 안 된다. 달래도 소용없고 자리를 옮겨야 한다."},
 {id:"pod",n:"이어폰 한 짝",e:"🎧",tier:1,hp:28,atk:[3,6],weak:"CHA",res:"STA",jong:true,hint:"어디서나 불쑥",when:()=>true,w:.8,sp:["배터리 부족","weak"],
  mv:["한쪽 귀로만 들리게 했다","띠링 하고 꺼지려 했다","다른 한 짝을 찾아 두리번거렸다"],d:"왼쪽만 있다. 오른쪽은 셔틀 좌석 틈에 있다는 소문이다. 짝을 찾아 주고 싶어진다."},
 {id:"gimbap",n:"삼각김밥",e:"🍙",tier:1,hp:32,atk:[3,6],weak:"INT",res:"STA",jong:true,hint:"어디서나 불쑥",when:()=>true,w:.8,sp:["비닐 2번 줄","shell"],
  mv:["비닐이 한 번에 안 벗겨졌다","김이 반쯤 따라 나왔다","참치마요인 척했다(전주비빔이다)"],d:"1, 2, 3 순서대로 뜯어야 한다. 힘으로 뜯으면 김이 없다."},
 {id:"due",n:"마감 하루 전",e:"⏳",tier:1,hp:44,atk:[6,10],weak:"STA",res:"CHA",jong:true,hint:"어디서나 불쑥, 밤에 더 자주",when:()=>true,w:c=>c.h>=20||c.h<4?1.6:.6,sp:["자정 마감","weak"],
  mv:["모래가 더 빨리 떨어졌다","'아직 하루 남았다'고 속삭였다","제출 버튼을 숨겼다"],d:"하루 남았다고 생각하면 진다. 지금 시작하는 사람만 이긴다."},
 {id:"idcard",n:"주인 찾는 학생증",e:"💳",tier:1,hp:30,atk:[2,5],weak:"CHA",res:"INT",jong:true,hint:"어디서나 불쑥",when:()=>true,w:.7,sp:["목걸이 줄에 숨기","shell"],
  mv:["목걸이 줄을 휘둘렀다","사진 쪽을 가렸다","'도서관 못 들어가는데' 하고 울먹였다"],d:"길에 떨어져 있었다. 주인은 지금쯤 도서관 문 앞에서 서성이고 있을 것이다."},
 {id:"noti",n:"쌓인 알림 300건",e:"🔔",jong:true,tier:1,hp:40,atk:[5,9],weak:"STA",res:"INT",hint:"어디서나 불쑥",when:()=>true,w:.8,sp:["단체방 초대","heal"],
  mv:["띠링띠링 울렸다","빨간 숫자를 하나 더 올렸다","'확인 부탁드립니다'를 보냈다"],d:"하나씩 읽으면 끝이 없다. 눈 딱 감고 한 번에 넘기는 근성이 필요하다."}
];
const BY=Object.fromEntries(WILD.map(w=>[w.id,w]));
const TIERN={1:"흔함",2:"드묾",3:"전설"},tierOf=w=>w.fairy?"요정":TIERN[w.tier],TIERW={1:10,2:4,3:.45};
const KN={INT:"논리",CHA:"친화",STA:"근성"};
const ctx=()=>({h:G.hourOf(),wd:G.wday(),mo:month(),rain:raining(),role:role()});
function pickWild(){const c=ctx();const pool=[];let sum=0;
  const c2=Object.assign({},c,{mo:new Date().getMonth()+1});// 달 조건은 게임 달력과 실제 달력 가운데 하나만 맞아도 된다
  for(const w of WILD){let ok=false;try{ok=!!w.when(c)||!!w.when(c2);}catch(e){}if(!ok)continue;
    const k=TIERW[w.tier]*(typeof w.w==="function"?w.w(c):(w.w||1));sum+=k;pool.push([w,k]);}
  if(!pool.length)return BY.kick;let r=rr()*sum;for(const [w,k] of pool){r-=k;if(r<=0)return w;}return pool[0][0];}

/* ── 기술 ──
   역할마다 4개: 논리(INT), 친화(CHA), 근성(STA, 다음 피해 절반), 필살기(판당 1회).
   e: 날아가는 이모지, fx: throw(던지기), rain(쏟아지기), stamp(쿵), aura(내 주위를 돈다), l: 쓰면 나오는 한 줄.
   필살기 sig: burst, scan, skip, reflect, calm, fixed, multi, hitrun, wall, wild, heal */
const mk=(n,e,fx,l)=>({n,e,fx,l});
const SK={
 student:[mk("질문 있습니다","🙋","throw","수업 끝나기 1분 전에 손을 들었다. 강의실이 얼어붙었다."),
  mk("밥약 신청","🍚","throw","\"밥 사 주세요!\" 상대가 저도 모르게 지갑을 찾는다."),
  mk("자체 휴강","🛌","aura","오늘 수업은 내가 정한다. 이불 속은 안전하다."),
  {n:"벼락치기",e:"⚡",fx:"rain",sig:"burst",t:"큰 한 방. 다음 턴은 존다",l:"한 학기를 하룻밤에 구겨 넣었다!"}],
 grad:[mk("각주 폭격","📎","rain","각주를 47개 달았다. 읽다가 지쳤다."),
  mk("커피 수혈","☕","throw","아이스 아메리카노를 건넸다. 눈빛이 풀렸다."),
  mk("랩미팅 방어","🛡️","aura","\"그 부분은 향후 연구로 남기겠습니다.\""),
  {n:"선행연구 검토",e:"📚",fx:"stamp",sig:"scan",t:"약점을 찾아 찌른다",l:"이미 누가 다 해 놨다. 약점까지."}],
 prof:[mk("자명합니다","🧑‍🏫","throw","증명은 생략했다. 반박할 틈이 없다."),
  mk("휴강 공지","📢","rain","사방에서 환호가 터졌다. 상대도 덩달아 신났다."),
  mk("읽씹","📵","aura","답장하지 않았다. 아무것도 닿지 않는다."),
  {n:"좋은 질문입니다",e:"❓",fx:"throw",sig:"skip",t:"상대의 다음 행동을 넘긴다",l:"질문을 질문으로 돌려보냈다."}],
 staff:[mk("규정 제3조","📕","stamp","\"규정상 안 됩니다.\" 반박할 수 없다."),
  mk("협조 공문","📨","throw","공문을 보냈다. 3주 뒤에 도착할 줄 알았는데 지금 왔다."),
  mk("점심시간","🍱","aura","12시부터 1시까지는 아무도 못 건드린다."),
  {n:"담당자가 아닙니다",e:"🔁",fx:"aura",sig:"reflect",t:"다음 공격을 옆 부서로 돌린다",l:"민원을 넘길 준비가 됐다."}],
 hiker:[mk("나 때는 말이야","🗻","rain","길도 없던 시절 이야기가 시작됐다. 끝날 기미가 없다."),
  mk("야호","📣","throw","\"야호!\" 메아리가 세 번 돌아와 상대를 때렸다."),
  mk("스틱 짚기","🥾","aura","스틱 두 개를 땅에 꽂았다. 꿈쩍도 안 한다."),
  {n:"길 비켜 주기",e:"🤝",fx:"aura",sig:"calm",t:"등록 확률이 크게 오른다",l:""}],
 driver:[mk("배차 간격","🕐","stamp","\"다음 차는 15분 뒤입니다.\""),
  mk("안쪽으로 들어가세요","🚌","throw","한 발씩, 한 발씩 안으로 밀려 들어갔다."),
  mk("만차","🚫","aura","문이 닫혔다. 더는 아무것도 탈 수 없다."),
  {n:"중간에 안 서요",e:"🚌",fx:"throw",sig:"fixed",t:"내성을 무시하는 고정 피해",l:"정류장을 그대로 지나쳤다!"}],
 cat:[mk("컵 떨어뜨리기","🥛","stamp","눈을 마주친 채로 컵을 천천히 밀었다."),
  mk("골골송","💤","throw","골골골… 상대가 싸울 마음을 잃었다."),
  mk("식빵 굽기","🍞","aura","식빵 자세로 굳었다. 아무도 옮길 수 없다."),
  {n:"냥냥펀치",e:"🐾",fx:"throw",sig:"multi",t:"두세 번 연달아",l:""}],
 rider:[mk("동 번호 퀴즈","🔢","throw","\"301동 옆이 왜 302동이 아니죠?\" 상대가 대답하지 못했다."),
  mk("맛있게 드세요","🍗","throw","문 앞에 치킨 냄새만 남겼다."),
  mk("묶음 배달","📦","aura","상자를 일곱 개 쌓았다. 그 뒤에 숨었다."),
  {n:"문 앞에 두고 갑니다",e:"📦",fx:"stamp",sig:"hitrun",t:"치고 빠진다. 반격 없음",l:"초인종 소리가 났을 땐 이미 없었다!"}],
 guard:[mk("출입 명부","📋","throw","\"소속과 용건을 적어 주세요.\""),
  mk("순찰 인사","🔦","throw","\"늦게까지 고생 많으십니다.\" 마음이 풀렸다."),
  mk("소등","🌙","aura","불을 껐다. 서로 아무것도 안 보인다."),
  {n:"아무것도 없습니다",e:"🔦",fx:"aura",sig:"wall",t:"두 턴 동안 받는 피해 절반",l:"손전등을 비췄다. \"아무것도 없습니다.\""}],
 duck:[mk("학번 묻기","🪪","throw","\"너 몇 학번?\" 상대가 움츠러들었다."),
  mk("뒤뚱뒤뚱","🦆","throw","뒤뚱거리며 한 바퀴 돌았다. 이길 수가 없다."),
  mk("물 위에 뜨기","🌊","aura","둥둥 떴다. 닿지 않는다."),
  {n:"꽥",e:"💥",fx:"stamp",sig:"wild",t:"세기가 그때그때 다르다",l:"꽥!"}],
 cook:[mk("식단표 공개","📋","throw","오늘 메뉴를 읽어 줬다. 상대가 군침을 삼켰다."),
  mk("한 국자 더","🥄","throw","국을 한 국자 더 떠 줬다. 싸울 이유가 사라졌다."),
  mk("새벽 출근","🌅","aura","해 뜨기 전부터 서 있었다. 이 정도는 아무것도 아니다."),
  {n:"천원의 아침",e:"🍚",fx:"aura",sig:"heal",t:"기세를 크게 회복한다",l:"천 원으로 든든해졌다."}],
 exchange:[mk("번역기 돌리기","📱","throw","번역기가 이상한 문장을 내놨다. 상대가 더 헷갈렸다."),
  mk("바디랭귀지","🙌","throw","손짓 발짓으로 다 통했다."),
  mk("시차 적응","🌍","aura","지금 여기는 새벽 3시다. 아무 느낌이 없다."),
  {n:"□□□□",e:"▯",fx:"rain",sig:"wild",t:"세기가 그때그때 다르다",l:"글자가 깨져서 쏟아졌다!"}],
 gosi:[mk("법전 낭독","📖","stamp","제1조부터 읽기 시작했다. 상대가 졸기 시작했다."),
  mk("합격 수기 예고","✍️","throw","언젠가 쓸 합격 수기를 미리 들려줬다."),
  mk("순공 14시간","⏱️","aura","스톱워치를 눌렀다. 의자에서 일어나지 않는다."),
  {n:"집념",e:"🔥",fx:"throw",sig:"multi",t:"두세 번 연달아",l:""}],
 alum:[mk("나 때는","🕰️","rain","\"여기가 다 잔디밭이었어.\" 이야기가 길어진다."),
  mk("후배 밥 사 주기","🍚","throw","\"밥은 먹고 다니냐.\" 상대가 울컥했다."),
  mk("애교심","🎓","aura","교가를 마음속으로 불렀다. 든든하다."),
  {n:"기부금 영수증",e:"🧾",fx:"stamp",sig:"fixed",t:"내성을 무시하는 고정 피해",l:"영수증을 내밀었다. 숫자가 길다!"}],
 visitor:[mk("수능 특강","✏️","throw","밑줄 친 데만 읊었다. 상대가 받아 적기 시작했다."),
  mk("인증샷","🤳","throw","정문 앞에서 한 장. 상대도 같이 브이를 했다."),
  mk("선생님 뒤에 숨기","🚩","aura","인솔 선생님 깃발 뒤로 숨었다."),
  {n:"합격 기운 받기",e:"🍀",fx:"aura",sig:"calm",t:"등록 확률이 크게 오른다",l:"정문의 기운을 한껏 들이마셨다."}],
 resident:[mk("동네 소식","🗞️","throw","\"거기 순댓국집 문 닫았대.\" 상대가 충격을 받았다."),
  mk("강아지 인사","🐕","throw","강아지가 꼬리를 흔들었다. 이길 수 없다."),
  mk("매일 같은 시간","🕖","aura","어제도 이 시간, 내일도 이 시간이다. 흔들리지 않는다."),
  {n:"산책 가자",e:"🦮",fx:"throw",sig:"skip",t:"상대의 다음 행동을 넘긴다",l:"상대가 저도 모르게 따라나설 뻔했다."}],
 president:[mk("담화문 발표","📜","rain","'존경하는 관악 구성원 여러분'으로 시작했다. 끝이 안 보인다."),
  mk("악수 순회","🤝","throw","손을 내밀었다. 상대가 얼떨결에 잡았다."),
  mk("임기 4년","🏛️","aura","임기가 남아 있다. 흔들리지 않는다."),
  {n:"총장 직인",e:"🔏",fx:"stamp",sig:"fixed",t:"내성을 무시하는 고정 피해",l:"직인이 쿵 찍혔다. 이의 신청은 받지 않는다!"}],
 pungsu:[mk("지맥 읽기","🧭","stamp","\"자네 서 있는 자리가 안 좋아.\""),
  mk("덕담","🙏","throw","\"올해는 풀리겠구먼.\" 상대가 기분이 좋아졌다."),
  mk("명당 잡기","⛰️","aura","배산임수 자리에 앉았다."),
  {n:"수맥 차단",e:"🧿",fx:"aura",sig:"wall",t:"두 턴 동안 받는 피해 절반",l:"동판을 깔았다. 믿는 만큼 막아 준다."}]};
const DEF=[mk("논리로 반박","💬","throw","조목조목 따졌다."),mk("친한 척하기","👋","throw","원래 알던 사이처럼 굴었다."),mk("근성으로 버티기","💪","aura","이를 악물었다."),
  {n:"심호흡",e:"🌬️",fx:"aura",sig:"heal",t:"기세를 회복한다",l:"크게 숨을 쉬었다."}];
const KS=["INT","CHA","STA"];
const skills=()=>SK[role()]||DEF;
// 상대가 던지는 것
// 특수기(30%): heal 기세 회복, sleep 내가 졸 수 있다, weak 내 다음 기술 반감, shell 다음에 받는 피해 반감
const SP={nine:["스누즈","sleep"],team:["의욕 저하","weak"],vend:["동전 삼키기","heal"],duck:["군기 잡기","weak"],monday:["월요병","sleep"],sugang:["서버 점검","heal"],umb:["홀딱 젖기","weak"],xbox:["새로고침","heal"],reject:["재투고 권유","weak"]};
// 혼잣말(메뉴에서 기다리는 동안 머리 위에 뜬다)
const QUIP={f_crane:["에헴","고고하게","목이 걸렸어"],f_zelkova:["쉬다 가렴","그늘 넓지?"],wifi:["연결 중…","한 칸이야"],pod:["내 짝 봤어?","띠링"],gimbap:["2번 줄부터야","김 조심"],due:["하루 남았어","똑딱똑딱"],idcard:["주인 찾아 줘","도서관 가야 해"],noti:["띠링","301개"],eggrun:["살았다!","조심조심","후라이는 싫어"],f_cloud:["뭉게뭉게","紫雲? 慈雲?","노을 좋다"],f_chime:["댕그랑","안 졸아","바람 온다"],f_cairn:["돌 하나만","소원이 뭐야?","학점은 어려워"],f_lantern:["밥은 먹었니","전화해 봐","길 조심"],jstairs:["거의 다 왔어","진짜야","한 굽이만"],jsun:["일찍 왔네","금방 뜬다"],
 f_sha:["샤 아니야","ㄱㅅㄷ이야","열쇠 봤어?"],f_brush:["노을 좋다","한 수 읊어 봐"],f_haetae:["불조심","물 좋아","으르렁"],f_star:["소원 빌어","길을 잃었어"],f_wind:["그립다…","누구였더라"],f_lux:["불 끄지 마","LUX!"],f_bell:["정숙","뎅—"],
 f_grass:["밟지 마…세요","삐익!"],f_worm:["쉿","사각사각"],f_drop:["퐁당","졸졸"],f_carp:["삐빅","못 본 걸로"],f_tiger:["어흥(야옹)","곶감 싫어"],f_plaster:["안 움직였어","이 각도 어때"],f_rice:["밥은 먹었어?","한 술 더"],
 nine:["일어나!","5분만?","출석 부른다"],team:["넵","확인했습니다","…(읽음)"],hill:["헉헉","아직 반도 안 왔어"],monday:["또 왔지롱","주말 끝"],retake:["또 보네?","이번엔 A?"],kick:["삐—","반납 좀…"],work:["우회하세요","쿵쿵쿵"],jumper:["주인 어디 갔어","3일째야"],
 magpie:["깍깍","반짝이네?"],squirrel:["찍","도토리 내 거"],mosq:["앵—","발목 좋아"],reject:["유감입니다","Reviewer 2"],duck:["너 몇 학번?","꽥","라떼는…"],vend:["품절","동전 맛있다"],xbox:["404","엑박이야"],sugang:["대기 중…","3,412명"],umb:["으악 바람","뒤집혔어"],cat:["…","냐","(하품)"],
 aplus:["난 귀하신 몸","상위 30%만"],jong:["아직 멀었어","잡아 봐"],snow:["펑펑","미끄럽지?"],bung:["따끈따끈","꼬리부터?","팥이지"],blossom:["사진 찍자","시험은?"],sleepy:["쿨…","5분만…"],printer:["지이잉…","토너 부족"],batt:["1%…","충전기…"],cutlet:["바삭","나 마지막이야"],
 bus:["만차예요","다음 차!"],parcel:["내 거 찾아봐","문 앞이야"],pigeon:["구구","안 비켜"],snail:["…느릿","비 좋아"],leaves:["바스락","뛰어들어 봐"],balloon:["둥실","놓쳤지?"],cancel:["오늘 휴강!","…일까?"]};
// 처음 도감에 실으면 주는 것: [관악페이, 한 줄]. 0원이면 체력 +6
const GIFT={idcard:[1000,"학생증을 주인에게 돌려줬다. 고맙다며 1,000원."],pod:[0,"다른 한 짝이 있을 만한 곳을 알 것 같다. 기분이 좋다."],f_zelkova:[0,"그늘에서 잠깐 쉬었다. 체력이 조금 찼다."],f_lantern:[0,"집에 전화하고 싶어졌다. 마음이 든든하다."],f_cairn:[0,"돌 하나를 얹고 소원을 빌었다. 뭘 빌었는지는 비밀."],jsun:[0,"해를 정면으로 받았다. 하루를 다 가진 기분이다."],f_rice:[0,"따뜻한 밥 냄새에 기운이 났다."],f_haetae:[0,"꼬리로 물을 뿌려 줬다. 시원하다."],f_star:[0,"소원 하나를 받아 갔다. 뭘 빌었는지는 비밀."],vend:[500,"삼켰던 동전 500원을 뱉어 냈다."],parcel:[2000,"섞여 있던 내 택배를 찾았다. 안에 든 상품권 2,000원."],jumper:[1000,"주머니의 학생증으로 주인을 찾아 줬다. 고맙다며 1,000원."],cutlet:[0,"든든하다. 체력이 조금 찼다."],bung:[0,"손이 따뜻해졌다. 체력이 조금 찼다."],cancel:[0,"오늘 하루가 길어진 기분이다."],balloon:[0,"풍선을 부스에 돌려줬다. 아이가 웃었다."],snail:[0,"길가 풀숲으로 옮겨 줬다."]};
const FE={f_crane:"🪶",f_zelkova:"🍃",wifi:"📶",pod:"🎵",gimbap:"🍙",due:"⏳",idcard:"💳",noti:"🔔",eggrun:"🫧",f_cloud:"☁️",f_chime:"🎐",f_cairn:"🪨",f_lantern:"✨",jstairs:"🥵",jsun:"☀️",f_sha:"🗝️",f_brush:"🖌️",f_haetae:"💦",f_star:"⭐",f_wind:"🍃",f_lux:"✨",f_bell:"🔔",f_grass:"🌱",f_worm:"📖",f_drop:"💧",f_carp:"🔩",f_tiger:"🐾",f_plaster:"🗿",f_rice:"🍚",bung:"♨️",blossom:"🌸",sleepy:"💤",printer:"📄",batt:"🪫",cutlet:"🍛",bus:"💨",parcel:"📦",pigeon:"🪶",snail:"🫧",leaves:"🍂",balloon:"🎈",cancel:"📢",nine:"⏰",team:"💬",hill:"🥵",monday:"📅",retake:"📉",kick:"🔊",work:"🚧",jumper:"🧥",magpie:"🪶",squirrel:"🌰",mosq:"💢",reject:"📧",duck:"🪪",vend:"🪙",xbox:"❌",sugang:"⏳",umb:"💦",cat:"💤",aplus:"✨",jong:"📆",snow:"❄️"};

/* ── 3D: 모델 ──  바닥 y=0, 정면 +z, 높이 1~1.3 단위로 만들고 4배로 키운다(사람 키 약 3.8m). 눈알은 전부 달아 준다. */
const T=window.THREE,FS=2.6;let GEO=null;
const geo=()=>GEO||(GEO={box:new T.BoxGeometry(1,1,1),sph:new T.SphereGeometry(.5,16,12),cyl:new T.CylinderGeometry(.5,.5,1,16),cone:new T.ConeGeometry(.5,1,16),pyr:new T.ConeGeometry(.5,1,4),tor:new T.TorusGeometry(.5,.08,8,24),pl:new T.PlaneGeometry(1,1)});
function pt(g,k,c,x,y,z,sx,sy,sz,rx,ry,rz){const m=new T.Mesh(geo()[k],new T.MeshLambertMaterial({color:c,flatShading:k==="pyr"||k==="box"}));
  m.position.set(x,y,z);m.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function canvasTex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t;}
const FONT="'Do Hyeon','IBM Plex Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
function label(g,txt,x,y,z,w,h,o){o=o||{};const t=canvasTex(256,Math.round(256*h/w),(c,W,H)=>{if(o.bg){c.fillStyle=o.bg;c.fillRect(0,0,W,H);}c.fillStyle=o.fg||"#1d2730";c.textAlign="center";c.textBaseline="middle";
    const lines=String(txt).split("\n");let fs=o.fs||Math.min(H/lines.length*.8,W/Math.max(...lines.map(l=>l.length))*1.5);c.font=`900 ${fs}px ${FONT}`;lines.forEach((l,i)=>c.fillText(l,W/2,H/2+(i-(lines.length-1)/2)*fs*1.1));});
  const m=new T.Mesh(geo().pl,new T.MeshBasicMaterial({map:t,transparent:!o.bg}));m.position.set(x,y,z);m.scale.set(w,h,1);if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;g.add(m);return m;}
function eyes(g,x,y,z,r,gap){g.userData.pupils=g.userData.pupils||[];for(const s of [-1,1]){pt(g,"sph","#ffffff",x+s*gap,y,z,r);const p=pt(g,"sph","#15191c",x+s*gap,y,z+r*.36,r*.52);p.userData.o=[p.position.x,p.position.y,r*.2];g.userData.pupils.push(p);}}
// 요정 몸통 그룹: 떠 있고(hover) 후광이 있다
let HALO=null;
function halo(c){HALO=HALO||canvasTex(128,128,(x)=>{const gr=x.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,"rgba(255,255,255,.95)");gr.addColorStop(.35,"rgba(255,255,255,.4)");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(0,0,128,128);});HALO.userData.keep=1;
  const s=new T.Sprite(new T.SpriteMaterial({map:HALO,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75}));s.scale.setScalar(2.1);return s;}
function fbody(g,y,c){const f=new T.Group();g.add(f);f.position.y=y;g.userData.hover=f;g.userData.hy=y;const h=halo(c);h.position.z=-.25;f.add(h);g.userData.halo=h;
  g.userData.bits=g.userData.bits||[];for(let i=0;i<5;i++){const b=pt(g,"pyr",c,(rr()-.5)*1.5,y-.4+rr()*1,(rr()-.5)*.6,.06,.1,.02,rr()*3,rr()*3);b.userData.p=rr()*6;g.userData.bits.push(b);}return f;}
function wings(f,y,z,c,k){k=k||1;const g=f.parent;g.userData.fw=g.userData.fw||[];for(const s of [-1,1]){const h=new T.Group();h.position.set(s*.2*k,y,z);f.add(h);const w=pt(h,"sph",c||"#e6f6ff",s*.34*k,.14*k,0,.66*k,.5*k,.03);w.material.transparent=true;w.material.opacity=.6;
    const w2=pt(h,"sph",c||"#e6f6ff",s*.26*k,-.16*k,0,.44*k,.34*k,.03);w2.material.transparent=true;w2.material.opacity=.5;h.userData.s=s;g.userData.fw.push(h);}}
const MODEL={
 f_cloud(g){const f=fbody(g,.9,"#e6c8ff");const C="#d7b8f5",D="#c39ae8";pt(f,"sph",C,0,0,0,.96,.62,.64);pt(f,"sph",D,-.44,-.06,0,.6,.46,.52);pt(f,"sph",C,.46,-.02,0,.64,.5,.52);pt(f,"sph","#f0dcff",.08,.28,0,.6,.48,.52);pt(f,"sph","#f0dcff",-.26,.2,.02,.4,.36,.44);
  pt(f,"sph","#ffd9a0",.3,.34,-.1,.3,.2,.3);for(const s of [-1,1])pt(f,"sph","#ff9db8",s*.28,-.12,.3,.1,.07,.04);pt(f,"sph","#7a4fd0",0,-.14,.32,.06,.05,.03);eyes(f,0,.02,.3,.1,.15);},
 f_chime(g){const f=fbody(g,1,"#bfe9f5");pt(f,"cone","#b8863a",0,.3,0,.4,.36,.4);pt(f,"cyl","#9a6f2c",0,.12,0,.44,.05,.44);pt(f,"tor","#9a6f2c",0,.52,0,.14,.14,.3);const sw=new T.Group();f.add(sw);sw.position.y=.1;g.userData.sway=sw;
  pt(sw,"cyl","#8fa3b0",0,-.2,0,.015,.4,.015);pt(sw,"sph","#6fc7b0",0,-.52,0,.5,.3,.08);pt(sw,"pyr","#6fc7b0",-.3,-.52,0,.2,.24,.06,0,0,Math.PI/2);pt(sw,"sph","#f0c040",.02,-.5,.03,.3,.16,.04);
  g.userData.pupils=[];pt(sw,"sph","#ffffff",.14,-.48,.06,.11);const p=pt(sw,"sph","#15191c",.15,-.48,.1,.055);p.userData.o=[.15,-.48,.02];g.userData.pupils.push(p);},
 f_cairn(g){const C=["#8d949a","#a3a9ad","#7f868c","#b0b5b8","#959ba0"];let y=0;[[.9,.3],[.74,.26],[.6,.24],[.46,.2],[.32,.18]].forEach(([w,h],i)=>{pt(g,"sph",C[i],(i%2?.04:-.03),y+h/2,(i%2?-.02:.03),w,h,w*.8,0,i);y+=h*.86;});
  pt(g,"cyl","#6abf5a",.02,y+.1,0,.02,.2,.02);pt(g,"sph","#ffd84a",.02,y+.22,0,.1);for(let i=0;i<5;i++){const a=i/5*6.28;pt(g,"sph","#ffffff",.02+Math.cos(a)*.08,y+.22+Math.sin(a)*.08,0,.08,.08,.03);}
  pt(g,"sph","#7fae6c",-.5,.06,.3,.3,.1,.24);for(const s of [-1,1])pt(g,"sph","#f4a6a0",s*.2,.44,.3,.08,.06,.03);eyes(g,0,.5,.3,.09,.12);},
 f_lantern(g){const f=fbody(g,.95,"#ffc9a8");pt(f,"sph","#ffb3c7",0,0,0,.66,.6,.66);pt(f,"sph","#ffe9a0",0,0,0,.44,.44,.44).material.emissive.set("#ffb040");for(let i=0;i<8;i++){const a=i/8*6.28;pt(f,"pyr","#ff8fb0",Math.cos(a)*.3,-.2,Math.sin(a)*.3,.22,.4,.08,Math.sin(a)*.5,-a,-Math.cos(a)*.5);pt(f,"pyr","#8fd46a",Math.cos(a+.4)*.3,-.34,Math.sin(a+.4)*.3,.16,.2,.06,Math.sin(a)*.9,-a,-Math.cos(a)*.9);}
  pt(f,"cyl","#8a5a2b",0,.36,0,.02,.2,.02);pt(f,"tor","#8a5a2b",0,.5,0,.1,.1,.3);pt(f,"cyl","#d9534f",0,-.5,0,.03,.3,.03);wings(f,.1,-.25,"#fff0e0",.7);eyes(f,0,.04,.3,.08,.11);},
 jstairs(g){for(let i=0;i<6;i++){pt(g,"box",i%2?"#9aa3a8":"#8d949a",(i%2?.03:-.02),.09+i*.17,.4-i*.17,1.2-i*.04,.18,.3);if(i%2)pt(g,"sph","#7fae6c",-.46+i*.1,.19+i*.17,.44-i*.17,.2,.05,.14);}
  pt(g,"cyl","#8a5a2b",.62,.9,-.2,.04,.8,.04);label(g,"자운암",.62,1.34,-.17,.44,.2,{bg:"#fbf9f1",fg:"#6b3a80"});eyes(g,0,.3,.56,.12,.16);},
 jsun(g){for(let i=0;i<5;i++)pt(g,"pyr",i%2?"#3f6b52":"#2f5a44",-.7+i*.35,.3+(i%2)*.1,.2,.6,.6+(i%3)*.16,.2);const sn=new T.Group();g.add(sn);sn.position.set(0,.8,0);g.userData.turn=null;g.userData.rise=sn;
  pt(sn,"cyl","#ff9a3c",0,0,0,.9,.1,.9,Math.PI/2);pt(sn,"cyl","#ffd84a",0,0,.02,.74,.1,.74,Math.PI/2);for(let i=0;i<10;i++){const a=i/10*6.28;pt(sn,"pyr","#ffb84a",Math.cos(a)*.6,Math.sin(a)*.6,-.02,.14,.3,.06,0,0,a-Math.PI/2);}
  const h=halo("#ffd9a0");h.scale.setScalar(1.9);h.position.z=-.2;sn.add(h);g.userData.halo=h;for(const s of [-1,1])pt(sn,"sph","#ff8a70",s*.22,-.1,.08,.1,.07,.03);eyes(sn,0,.08,.08,.09,.14);},
 eggrun(g){pt(g,"sph","#f6ead2",0,.5,0,.62,.8,.62);pt(g,"sph","#fff7e6",-.1,.64,.2,.2,.26,.1);pt(g,"box","#e8c9a0",.16,.4,.28,.22,.08,.04,0,0,.5);pt(g,"cone","#5bb8f0",0,1.36,0,.9,.3,.9).material.side=T.DoubleSide;
  for(const s of [-1,1]){pt(g,"cyl","#fbf9f1",s*.2,1.04,0,.012,.5,.012,0,0,-s*.5);pt(g,"cyl","#f0a23c",s*.14,.08,.06,.05,.16,.05);pt(g,"sph","#ffb0a0",s*.17,.42,.27,.08,.06,.03);}eyes(g,0,.56,.27,.1,.13);},
 f_crane(g){const Wt="#fbfbf7";const h=halo("#e6f2ff");h.position.set(0,1,-.3);g.add(h);g.userData.halo=h;pt(g,"sph",Wt,0,.86,-.06,.56,.5,.9);pt(g,"sph","#1d2730",0,.9,-.5,.4,.34,.44);pt(g,"cyl",Wt,0,1.1,.3,.1,.44,.1,.5);pt(g,"cyl",Wt,0,1.36,.42,.09,.3,.09,.1);
  const hd=new T.Group();g.add(hd);hd.position.set(0,1.56,.44);g.userData.sway=null;pt(hd,"sph",Wt,0,0,0,.22);pt(hd,"sph","#d9483b",0,.09,-.02,.14,.08,.14);pt(hd,"cone","#b9b06a",0,-.02,.22,.06,.34,.06,Math.PI/2);pt(hd,"box","#1d2730",0,-.04,.04,.2,.06,.14);
  g.userData.pupils=[];for(const s of [-1,1]){pt(hd,"sph","#ffffff",s*.09,.03,.1,.08);const p=pt(hd,"sph","#15191c",s*.1,.03,.14,.04);p.userData.o=[s*.1,.03,.012];g.userData.pupils.push(p);}
  pt(g,"cyl","#3a3f45",.08,.32,0,.03,.64,.03);pt(g,"cyl","#3a3f45",-.08,.5,.06,.03,.3,.03,.9);pt(g,"cyl","#3a3f45",-.08,.44,.2,.03,.26,.03,-.5);
  g.userData.fw=[];for(const s of [-1,1]){const w=new T.Group();w.position.set(s*.24,.9,-.06);g.add(w);pt(w,"sph",Wt,s*.22,0,-.04,.5,.06,.7);pt(w,"sph","#1d2730",s*.44,0,-.3,.24,.05,.36);w.userData.s=s*.35;g.userData.fw.push(w);}},
 f_zelkova(g){const h=halo("#cfeeb8");h.position.set(0,1,-.3);g.add(h);g.userData.halo=h;pt(g,"cyl","#7a5a3c",0,.4,0,.3,.8,.3);pt(g,"cyl","#6b4d32",.2,.7,0,.08,.4,.08,0,0,-.8);pt(g,"cyl","#6b4d32",-.2,.66,0,.08,.4,.08,0,0,.8);
  const C=["#5aa84a","#6abf5a","#4f9a42","#7fce6a"];[[0,1.1,0,.9],[-.4,.96,.06,.6],[.42,.98,-.04,.62],[0,1.36,0,.6],[-.2,1.24,.2,.5],[.22,1.2,.2,.5]].forEach((q,i)=>pt(g,"sph",C[i%4],q[0],q[1],q[2],q[3],q[3]*.8,q[3]*.9));
  g.userData.bits=[];for(let i=0;i<5;i++){const b=pt(g,"sph","#8fd46a",(rr()-.5)*1.2,.5+rr()*.5,.3+(rr()-.5)*.3,.1,.02,.06,rr()*3,rr()*3);b.userData.p=rr()*6;g.userData.bits.push(b);}
  for(const s of [-1,1])pt(g,"sph","#f4a6a0",s*.14,.36,.15,.07,.05,.03);pt(g,"sph","#4a3524",0,.3,.15,.07,.04,.03);eyes(g,0,.46,.14,.08,.1);},
 wifi(g){pt(g,"box","#f4f6f8",0,.2,0,.9,.22,.6);pt(g,"box","#dfe3e6",0,.08,0,.94,.06,.64);for(const s of [-1,1])pt(g,"cyl","#3a3f45",s*.34,.56,-.2,.04,.6,.04,0,0,-s*.2);for(let i=0;i<4;i++)pt(g,"box",i===0?"#3d7edb":"#c9d3d8",-.24+i*.16,.5+i*.08,.1,.1,.16+i*.16,.06);
  pt(g,"sph","#ff5a4f",.34,.22,.31,.05);label(g,"연결 중…",0,1.1,.1,.6,.16,{bg:"#15191c",fg:"#ffb14f"});eyes(g,-.1,.24,.31,.09,.12);},
 pod(g){const f=new T.Group();g.add(f);f.position.y=.75;g.userData.hover=f;g.userData.hy=.75;pt(f,"sph","#fbfbf7",0,.16,0,.5,.56,.46);pt(f,"cyl","#fbfbf7",.04,-.3,-.04,.16,.6,.16,0,0,.1);pt(f,"sph","#3a3f45",0,.2,.2,.2,.24,.08);pt(f,"cyl","#c9d3d8",.06,-.6,-.04,.17,.04,.17);
  label(g,"L",.4,1.3,0,.2,.2,{fg:"#3d7edb"});for(const s of [-1,1])pt(f,"sph","#ffb0a0",s*.16,.02,.22,.07,.05,.03);eyes(f,0,.36,.2,.07,.1);},
 gimbap(g){pt(g,"pyr","#fbfbf7",0,.6,0,1.3,1.1,.44,0,Math.PI/4);pt(g,"box","#1f3a2a",0,.24,.02,.7,.4,.5);pt(g,"box","#e9546b",.3,.9,.2,.2,.07,.02,0,0,-.6);label(g,"②",.3,.9,.22,.14,.14,{fg:"#fbf9f1"});
  for(const s of [-1,1])pt(g,"sph","#ffb0a0",s*.2,.52,.24,.08,.06,.03);eyes(g,0,.64,.2,.09,.13);},
 due(g){const gl=(y,rx)=>{const c=pt(g,"cone","#bfe6ff",0,y,0,.7,.6,.7,rx);c.material.transparent=true;c.material.opacity=.55;};gl(.92,Math.PI);gl(.4,0);pt(g,"cone","#ffd84a",0,.3,0,.5,.34,.5);pt(g,"cone","#ffd84a",0,1.02,0,.36,.24,.36,Math.PI);
  pt(g,"cyl","#8a5a2b",0,.08,0,.84,.08,.84);pt(g,"cyl","#8a5a2b",0,1.24,0,.84,.08,.84);for(const s of [-1,1])pt(g,"cyl","#8a5a2b",s*.36,.66,0,.04,1.1,.04);pt(g,"cyl","#ffd84a",0,.66,0,.02,.3,.02);label(g,"D-1",0,1.5,.1,.5,.24,{bg:"#d9483b",fg:"#fbf9f1"});eyes(g,0,.5,.3,.09,.12);},
 idcard(g){const f=new T.Group();g.add(f);f.position.y=.7;f.rotation.z=.12;g.userData.hover=f;g.userData.hy=.7;pt(f,"box","#fbfbf7",0,0,0,.76,1,.05);pt(f,"box","#3d5a80",0,.38,.01,.76,.24,.05);pt(f,"box","#c9d3d8",-.16,-.02,.03,.3,.36,.02);
  label(f,"학생증",0,.38,.04,.5,.16,{fg:"#fbf9f1"});for(let i=0;i<3;i++)pt(f,"box","#c9d3d8",.18,.1-i*.12,.03,.26,.04,.02);pt(f,"tor","#e9546b",0,.72,0,.5,.5,.3);pt(f,"box","#8fa3b0",0,.54,0,.12,.08,.06);eyes(f,0,-.3,.04,.09,.13);},
 noti(g){pt(g,"box","#1d2730",0,.7,0,.66,1.2,.1,-.08);pt(g,"box","#3a444a",0,.7,.03,.58,1.08,.08,-.08);for(let i=0;i<4;i++)pt(g,"box",i%2?"#5b9bd5":"#e6ecef",(i%2?.06:-.06),1.02-i*.2,.08,.4,.12,.02,-.08);
  pt(g,"cyl","#d9483b",.3,1.3,.1,.44,.08,.44,Math.PI/2);label(g,"300+",.3,1.3,.15,.34,.16,{fg:"#fbf9f1"});for(const s of [-1,1])pt(g,"cyl","#8a8371",s*.14,.08,0,.04,.18,.04);eyes(g,0,.3,.1,.09,.13);},
 /* 요정 공통: 날개(wings), 후광(halo). 날개는 tick3d에서 파닥인다 */
 f_sha(g){const f=fbody(g,.9,"#ffe9a8");pt(f,"sph","#cfd6dc",0,0,0,.7,.74,.6);pt(f,"sph","#c9a227",.2,-.2,.22,.2,.14,.1);label(f,"샤",0,-.04,.31,.42,.42,{fg:"#3d5a80"});wings(f,.1,-.1);
  const k=new T.Group();f.add(k);k.position.set(.5,-.1,.2);k.rotation.z=-.5;pt(k,"tor","#f0c040",0,.2,0,.24,.24,.3);pt(k,"box","#f0c040",0,-.08,0,.06,.4,.05);pt(k,"box","#f0c040",.08,-.2,0,.12,.06,.05);eyes(f,0,.2,.28,.1,.14);},
 f_brush(g){const f=fbody(g,.8,"#d9b8ff");pt(f,"cyl","#8a5a2b",0,.3,0,.12,.7,.12);pt(f,"cyl","#f0c040",0,-.08,0,.16,.12,.16);pt(f,"cone","#3a2a5a",0,-.38,0,.26,.5,.26,Math.PI);pt(f,"sph","#7a4fd0",0,-.6,0,.08);
  pt(f,"tor","#b48cff",0,.5,0,.2,.2,.4,Math.PI/2);wings(f,.3,-.08,"#ead8ff");eyes(f,0,.34,.08,.08,.09);},
 f_haetae(g){const C="#4aa3c7",D="#2f7fa3",M="#bfe9f5";pt(g,"sph",C,0,.46,-.1,.74,.62,.96);pt(g,"sph",C,0,.9,.34,.64);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;pt(g,"sph",M,Math.cos(a)*.34,.9+Math.sin(a)*.34,.2,.26);}
  pt(g,"sph",C,0,.9,.4,.56);pt(g,"cone","#fbf9f1",0,1.3,.4,.12,.26,.12);pt(g,"sph","#fbf9f1",0,.8,.66,.26,.2,.14);pt(g,"sph","#15191c",0,.86,.74,.07);for(const s of [-1,1]){for(const z of [-.4,.2])pt(g,"cyl",D,s*.24,.14,z,.18,.28,.18);pt(g,"sph","#f4a6a0",s*.24,.78,.6,.1,.07,.04);}
  pt(g,"sph",M,0,.7,-.62,.3);pt(g,"tor","#f0c040",0,.64,.3,.5,.5,.5,Math.PI/2.4);pt(g,"sph","#f0c040",0,.5,.56,.1);eyes(g,0,1,.62,.12,.15);},
 f_star(g){const f=fbody(g,1,"#fff2a8");const st=new T.Group();f.add(st);g.userData.turn=st;pt(st,"sph","#ffd84a",0,0,0,.5,.5,.3);for(let i=0;i<5;i++){const a=i/5*Math.PI*2+Math.PI/2;pt(st,"pyr","#ffd84a",Math.cos(a)*.42,Math.sin(a)*.42,0,.3,.5,.14,0,0,a-Math.PI/2);}
  const tl=pt(f,"cone","#fff2a8",-.5,.5,-.3,.3,1,.1,0,0,-.9);tl.material.transparent=true;tl.material.opacity=.45;for(const s of [-1,1])pt(st,"sph","#ffb0a0",s*.16,-.1,.15,.08,.06,.03);eyes(st,0,.04,.15,.08,.1);},
 f_wind(g){const f=fbody(g,.95,"#c8f2e4");for(let i=0;i<3;i++){const r=pt(f,"tor","#9fe0cf",0,-.3+i*.3,0,.8-i*.2,.8-i*.2,.5,Math.PI/2+.2,0,i);r.material.transparent=true;r.material.opacity=.7;(g.userData.rings=g.userData.rings||[]).push(r);}
  pt(f,"sph","#e8fbf5",0,.04,0,.44);pt(f,"sph","#6abf8a",.34,.5,0,.3,.05,.16,0,0,.6);eyes(f,0,.08,.19,.09,.1);},
 f_lux(g){const f=fbody(g,.85,"#ffd9a0");pt(g,"box","#3d5a80",0,.1,0,.9,.08,.6);for(const s of [-1,1])pt(g,"box","#fbf9f1",s*.22,.16,0,.42,.05,.54,0,0,s*.12);pt(f,"cyl","#fbf3dc",0,-.2,0,.3,.6,.3);pt(f,"cone","#ff9a3c",0,.34,0,.2,.36,.2);pt(f,"sph","#ffe27a",0,.26,0,.16);
  wings(f,-.1,-.1,"#fff0c8");for(const s of [-1,1])pt(f,"sph","#ffb0a0",s*.11,-.3,.14,.06,.04,.03);eyes(f,0,-.16,.15,.07,.08);},
 f_bell(g){const f=fbody(g,.95,"#ffe9a8");pt(f,"cone","#b8863a",0,0,0,.84,.8,.84);pt(f,"cyl","#9a6f2c",0,-.38,0,.9,.08,.9);pt(f,"sph","#b8863a",0,.3,0,.4,.36,.4);pt(f,"tor","#9a6f2c",0,.56,0,.2,.2,.3);pt(f,"sph","#6b4a1c",0,-.5,0,.16);wings(f,.15,-.2);eyes(f,0,.04,.34,.1,.13);},
 f_grass(g){pt(g,"sph","#7a5a3c",0,.1,0,1.1,.24,.9);for(let i=0;i<13;i++){const a=i/13*Math.PI*2,r=.1+(i%3)*.16;pt(g,"pyr",i%2?"#6abf5a":"#8fd46a",Math.cos(a)*r,.5+(i%4)*.06,Math.sin(a)*r*.8,.16,.8+(i%3)*.14,.06,Math.sin(a)*.3,a,-Math.cos(a)*.3);}
  pt(g,"cyl","#8a5a2b",.5,.4,.2,.04,.6,.04);label(g,"밟지\n마시오",.5,.72,.23,.44,.3,{bg:"#fbf9f1",fg:"#d9534f"});pt(g,"sph","#f0c040",-.34,.5,.34,.12,.1,.2);eyes(g,-.05,.52,.34,.11,.13);},
 f_worm(g){pt(g,"box","#3d5a80",0,.08,0,1.1,.06,.76);for(const s of [-1,1])pt(g,"box","#fbf9f1",s*.27,.16,0,.52,.06,.7,0,0,s*.1);for(let i=0;i<5;i++)pt(g,"sph",i%2?"#8fd46a":"#6abf5a",-.5+i*.2,.36+Math.sin(i*1.3)*.08+(i===4?.3:0),.02,.3);
  pt(g,"sph","#8fd46a",.36,.86,.06,.4);for(const s of [-1,1]){pt(g,"tor","#1d2730",.36+s*.11,.9,.26,.17,.17,.2);pt(g,"cyl","#3a7a3a",.36+s*.1,1.14,.02,.02,.2,.02,0,0,-s*.4);}pt(g,"box","#fbf9f1",.1,.5,.2,.14,.1,.1);eyes(g,.36,.9,.24,.06,.11);},
 f_drop(g){const f=fbody(g,.95,"#bfe6ff");const b=pt(f,"sph","#5bb8f0",0,-.08,0,.7);b.material.transparent=true;b.material.opacity=.85;const c=pt(f,"cone","#5bb8f0",0,.36,0,.44,.6,.44);c.material.transparent=true;c.material.opacity=.85;
  pt(f,"sph","#e8f7ff",-.16,.1,.24,.14,.2,.06);for(let i=0;i<3;i++)pt(g,"sph","#bfe6ff",(i-1)*.4,.08,.1,.14,.06,.14);for(const s of [-1,1])pt(f,"sph","#ffb0c0",s*.2,-.22,.26,.08,.06,.03);eyes(f,0,-.06,.3,.09,.12);},
 f_carp(g){const f=fbody(g,.8,"#b8ffd0");pt(f,"sph","#f08a24",0,0,0,.5,.56,1.1);pt(f,"sph","#fbf9f1",0,-.08,.1,.46,.44,.9);pt(f,"pyr","#f08a24",0,0,-.7,.1,.5,.4,Math.PI/2);for(let i=0;i<3;i++)pt(f,"tor","#8fa3b0",0,0,-.3+i*.26,.54,.54,.2);
  pt(f,"cyl","#8fa3b0",0,.44,.1,.02,.34,.02);pt(f,"sph","#ff5a4f",0,.62,.1,.07);pt(f,"sph","#5fe08a",.2,.12,.46,.06);pt(f,"pyr","#f08a24",0,.3,-.1,.06,.26,.4);g.userData.pupils=[];for(const s of [-1,1]){pt(f,"sph","#ffffff",s*.2,.06,.4,.16);const p=pt(f,"sph","#15191c",s*.24,.06,.46,.08);p.userData.o=[s*.24,.06,.03];g.userData.pupils.push(p);}},
 f_tiger(g){const O="#f0a23c";pt(g,"sph",O,0,.42,-.1,.7,.6,.9);pt(g,"sph",O,0,.9,.3,.66);pt(g,"sph","#fbf9f1",0,.8,.56,.36,.28,.2);pt(g,"sph","#f4a6a0",0,.86,.66,.08,.06,.05);for(const s of [-1,1]){pt(g,"sph",O,s*.26,1.2,.26,.2);pt(g,"sph","#fbf9f1",s*.26,1.2,.32,.1);
    for(const z of [-.4,.16])pt(g,"cyl",O,s*.22,.12,z,.18,.24,.18);for(let i=0;i<2;i++)pt(g,"box","#3a2a1a",s*.33,.5,-.3+i*.3,.04,.3,.1);pt(g,"box","#3a2a1a",s*.14,1.2,.5,.05,.14,.04,0,0,s*.3);}
  pt(g,"box","#3a2a1a",0,1.22,.5,.05,.16,.04);const t=pt(g,"cyl",O,0,.6,-.66,.08,.5,.08,-.7);pt(g,"sph","#3a2a1a",0,.84,-.82,.12);eyes(g,0,.98,.58,.11,.15);},
 f_plaster(g){pt(g,"box","#9aa3a8",0,.14,0,.6,.28,.5);pt(g,"box","#f4f2ec",0,.44,0,.8,.3,.4);pt(g,"cyl","#f4f2ec",0,.66,0,.24,.2,.24);pt(g,"sph","#f4f2ec",0,.98,.02,.56,.64,.56);pt(g,"box","#e2dfd6",0,.94,.3,.08,.2,.1);for(let i=0;i<6;i++){const a=i/6*Math.PI-Math.PI;pt(g,"sph","#e8e5dc",Math.cos(a)*.26,1.22,Math.sin(a)*.2-.04,.2);}
  pt(g,"sph","#c23b52",.06,1.36,0,.5,.1,.5,0,0,.2);pt(g,"sph","#c23b52",.06,1.43,0,.06);g.userData.turn=g.children[3];eyes(g,0,1.04,.26,.08,.12);},
 f_rice(g){const f=fbody(g,.6,"#fff3d0");pt(g,"sph","#fbf9f1",0,.3,0,.96,.5,.96);pt(g,"cyl","#3d7edb",0,.4,0,.98,.08,.98);pt(g,"cyl","#d9dccf",0,.08,0,.44,.1,.44);pt(f,"sph","#ffffff",0,0,0,.76,.5,.76);for(let i=0;i<6;i++)pt(f,"sph","#ffffff",Math.cos(i)*.24,.16+(i%2)*.06,Math.sin(i)*.24,.16,.1,.1,0,i);
  wings(f,.1,-.2,"#fff3d0",.6);label(g,"1,000",0,.26,.49,.4,.14,{fg:"#3d7edb"});for(const s of [-1,1])pt(f,"sph","#ffb0a0",s*.2,-.04,.32,.08,.06,.03);eyes(f,0,.06,.34,.09,.11);},
 bung(g){pt(g,"sph","#c98a3c",0,.62,0,1.1,.74,.42);pt(g,"sph","#e0a85a",.06,.6,.14,.8,.5,.2);pt(g,"pyr","#b3782f",-.68,.62,0,.5,.5,.14,0,0,Math.PI/2);
  for(let i=0;i<3;i++)pt(g,"tor","#a86f2a",-.1+i*.2,.56,.2,.26,.3,.1);pt(g,"pyr","#b3782f",0,1.02,0,.3,.26,.1);for(const s of [-1,1])pt(g,"box","#8a5a2b",s*.2+.05,.14,0,.08,.3,.08);
  pt(g,"sph","#f4a6a0",.24,.52,.21,.14,.1,.04);eyes(g,.34,.74,.19,.11,.11);},
 blossom(g){const f=new T.Group();g.add(f);f.position.y=.9;g.userData.hover=f;g.userData.hy=.9;for(let i=0;i<5;i++){const a=i/5*Math.PI*2+Math.PI/2;pt(f,"sph","#ffc2d4",Math.cos(a)*.34,Math.sin(a)*.34,0,.46,.46,.14);}
  pt(f,"sph","#ffe27a",0,0,.05,.3,.3,.16);pt(g,"cyl","#7a5a3c",0,.3,-.04,.04,.6,.04,0,0,.1);for(const s of [-1,1])pt(f,"sph","#ff9db8",s*.2,-.1,.1,.1,.07,.04);eyes(f,0,.03,.12,.08,.09);},
 sleepy(g){const c=new T.Group();g.add(c);c.position.y=.85;g.userData.hover=c;g.userData.hy=.85;const C="#e8e4f6";pt(c,"sph",C,0,0,0,.9,.6,.6);pt(c,"sph",C,-.4,-.06,0,.56,.44,.5);pt(c,"sph",C,.42,-.04,0,.6,.46,.5);pt(c,"sph",C,.1,.26,0,.56,.46,.5);
  for(const s of [-1,1]){pt(c,"box","#3a3f55",s*.18,.02,.3,.16,.03,.02,0,0,s*.25);pt(c,"sph","#f4a6a0",s*.3,-.1,.27,.1,.07,.04);}pt(c,"sph","#3a3f55",0,-.12,.3,.07,.09,.03);
  label(g,"Z",.5,1.36,0,.22,.22,{fg:"#5b6bb0"});label(g,"z",.72,1.56,0,.15,.15,{fg:"#5b6bb0"});},
 printer(g){pt(g,"box","#dfe3e6",0,.46,0,1.1,.5,.8);pt(g,"box","#b9c0c6",0,.76,-.1,1,.12,.5);pt(g,"box","#2c3b46",0,.3,.41,.8,.06,.02);pt(g,"box","#ffffff",.05,.36,.56,.6,.02,.36,.5,0,.1);pt(g,"box","#ffffff",-.1,.92,-.2,.7,.02,.4,-.4);
  pt(g,"sph","#ff5a4f",.4,.62,.41,.07);label(g,"용지 걸림",-.12,.6,.41,.5,.13,{bg:"#15191c",fg:"#ffb14f"});for(const s of [-1,1])pt(g,"box","#8a8371",s*.4,.1,0,.14,.2,.5);eyes(g,0,.9,.2,.13,.17);},
 batt(g){pt(g,"box","#dfe3e6",0,.72,-.01,.68,1.2,.1,-.06);pt(g,"box","#1d2730",0,.72,.02,.6,1.08,.1,-.06);label(g,"1%",0,.62,.07,.44,.3,{fg:"#ff5a4f",rx:-.06});pt(g,"box","#5b6b76",0,.34,.08,.36,.16,.02,-.06);pt(g,"box","#ff5a4f",-.14,.34,.09,.05,.11,.02,-.06);pt(g,"box","#5b6b76",.2,.34,.08,.03,.08,.02,-.06);
  for(const s of [-1,1]){pt(g,"cyl","#8a8371",s*.14,.1,0,.04,.2,.04);pt(g,"cyl","#8a8371",s*.38,.7,0,.03,.3,.03,0,0,s*.9);}eyes(g,0,1.02,.06,.11,.14);},
 cutlet(g){pt(g,"cyl","#fbf9f1",0,.1,0,1.3,.06,1.3);pt(g,"cyl","#e6e1d3",0,.14,0,1,.03,1);pt(g,"sph","#b8792e",0,.34,.05,.9,.34,.62);pt(g,"sph","#d59a4a",0,.38,.05,.8,.28,.54);
  for(let i=0;i<4;i++)pt(g,"box","#8a5a2b",-.27+i*.18,.5,.05,.02,.06,.5);pt(g,"sph","#5a2f1a",.1,.5,.1,.5,.06,.26);pt(g,"sph","#9bd28a",-.44,.3,-.36,.4,.3,.36);pt(g,"sph","#f6d55c",.46,.24,-.34,.2);eyes(g,0,.62,.26,.12,.14);},
 bus(g){pt(g,"box","#f4f6f8",0,.62,0,.8,.8,1.5);pt(g,"box","#3d7edb",0,.36,0,.82,.26,1.52);pt(g,"box","#1d2730",0,.8,.76,.66,.3,.02);for(const s of [-1,1]){pt(g,"box","#1d2730",s*.41,.8,0,.02,.28,1.2);for(const z of [-.48,.5])pt(g,"cyl","#151515",s*.4,.18,z,.34,.1,.34,0,0,Math.PI/2);
    for(let i=0;i<3;i++)pt(g,"sph","#f1c7a3",s*.42,.78,-.4+i*.4,.03,.2,.22);}
  label(g,"만차",0,1.1,.4,.44,.2,{bg:"#15191c",fg:"#ffb14f"});pt(g,"box","#f0c040",0,.3,.77,.5,.08,.02);eyes(g,0,.56,.76,.11,.2);},
 parcel(g){const bx=(x,y,z,w,h,d,ry)=>{pt(g,"box","#c79a5e",x,y,z,w,h,d,0,ry);pt(g,"box","#e8d9b5",x,y+h/2+.004,z,w*.16,.01,d,0,ry);};
  bx(-.3,.2,0,.62,.4,.56,.1);bx(.34,.17,.04,.58,.34,.5,-.15);bx(0,.56,0,.66,.36,.56,.2);bx(.3,.5,-.3,.4,.3,.36,.5);bx(-.02,.9,.02,.44,.3,.4,-.2);bx(.02,1.16,0,.26,.2,.24,.4);
  label(g,"취급주의",-.3,.2,.29,.4,.12,{fg:"#d9534f"});eyes(g,.02,.6,.3,.12,.15);},
 pigeon(g){pt(g,"sph","#8e98a6",0,.5,-.04,.66,.6,.86);pt(g,"sph","#6f7c8c",0,.86,.26,.34,.5,.34);pt(g,"sph","#5aa58a",0,.74,.25,.36,.2,.36);pt(g,"sph","#8e98a6",0,1.08,.3,.36);pt(g,"cone","#3a3f45",0,1.04,.52,.09,.2,.09,Math.PI/2);
  pt(g,"sph","#f4f6f8",0,1.1,.47,.1,.07,.06);pt(g,"box","#5b6470",0,.6,-.56,.34,.05,.4,.4);for(const s of [-1,1]){pt(g,"sph","#6f7c8c",s*.32,.52,-.1,.12,.4,.66);pt(g,"cyl","#e88a8a",s*.14,.12,.04,.05,.26,.05);}eyes(g,0,1.14,.4,.1,.13);},
 snail(g){pt(g,"sph","#e8d4b0",.05,.16,.1,.4,.26,1.1);pt(g,"sph","#b07a45",-.02,.54,-.18,.34,.74,.74);pt(g,"tor","#8a5a2b",-.2,.54,-.18,.42,.42,.3,0,Math.PI/2);pt(g,"tor","#8a5a2b",-.21,.54,-.18,.2,.2,.3,0,Math.PI/2);
  g.userData.pupils=[];for(const s of [-1,1]){pt(g,"cyl","#e8d4b0",s*.1+.05,.46,.56,.04,.44,.04,.3);pt(g,"sph","#ffffff",s*.1+.05,.7,.63,.13);const p=pt(g,"sph","#15191c",s*.1+.05,.7,.68,.07);p.userData.o=[s*.1+.05,.7,.03];g.userData.pupils.push(p);}},
 leaves(g){const C=["#d9742b","#c8452c","#e8b23a","#a85a24"];pt(g,"sph","#a85a24",0,.26,0,1,.5,.9);for(let i=0;i<22;i++){const a=rr()*6.28,r=rr()*.55,y=.2+(.55-r)*.7;pt(g,"sph",C[i%4],Math.cos(a)*r,y,Math.sin(a)*r*.9,.36,.07,.26,rr()-.5,rr()*3,rr()-.5);}
  g.userData.bits=[];for(let i=0;i<5;i++){const b=pt(g,"sph",C[i%4],(rr()-.5)*1.1,.9+rr()*.4,(rr()-.5)*.6,.2,.03,.14,rr()*3,rr()*3);b.userData.p=rr()*6;g.userData.bits.push(b);}eyes(g,0,.46,.42,.12,.15);},
 balloon(g){const b=new T.Group();g.add(b);b.position.y=1.05;g.userData.hover=b;g.userData.hy=1.05;pt(b,"sph","#e9546b",0,0,0,.74,.9,.74);pt(b,"sph","#ffd0d8",-.16,.2,.26,.14,.2,.06);pt(b,"cone","#c23b52",0,-.5,0,.14,.14,.14,Math.PI);
  pt(g,"cyl","#fbf9f1",.03,.3,0,.015,.6,.015,0,0,.08);for(const s of [-1,1])pt(b,"sph","#ff9db8",s*.22,-.14,.3,.1,.07,.04);eyes(b,0,.02,.33,.1,.13);},
 cancel(g){pt(g,"cyl","#8a8371",0,.45,0,.07,.9,.07);pt(g,"box","#c9a86a",0,1,-.01,1.18,.78,.06);pt(g,"box","#2f6b4a",0,1,0,1.1,.7,.08);label(g,"오늘\n휴강",0,.98,.05,.8,.54,{fg:"#fbf9f1"});
  g.userData.bits=[];for(let i=0;i<8;i++){const b=pt(g,"pyr","#f0c040",(rr()-.5)*1.5,.6+rr()*.9,.1+(rr()-.5)*.3,.08,.12,.03,rr()*3,rr()*3);b.userData.p=rr()*6;g.userData.bits.push(b);}eyes(g,0,1.42,.05,.1,.14);},
 nine(g){pt(g,"cyl","#d9534f",0,.62,0,1,.36,1,Math.PI/2);pt(g,"cyl","#fbf9f1",0,.62,.19,.84,.02,.84,Math.PI/2);
  pt(g,"box","#1d2730",-.14,.62,.21,.3,.05,.02);pt(g,"box","#1d2730",0,.76,.21,.05,.3,.02);
  for(const s of [-1,1]){pt(g,"sph","#f0c040",s*.34,1.12,0,.3);pt(g,"box","#8a8371",s*.3,.1,0,.1,.24,.1,0,0,s*.3);}pt(g,"box","#8a8371",0,1.22,0,.5,.05,.05);eyes(g,0,.86,.2,.17,.2);},
 team(g){const C=["#f0c040","#5b9bd5","#e9776b","#6abf8a"];C.forEach((c,i)=>pt(g,"box",c,(i%2?.05:-.04),.14+i*.2,0,1,.18,.72,0,(i-1.5)*.16));
  label(g,"넵",.42,1.25,.1,.44,.3,{bg:"#fbf9f1"});label(g,"…",-.4,1.12,.1,.4,.26,{bg:"#fbf9f1"});eyes(g,0,.76,.37,.16,.2);},
 hill(g){for(let i=0;i<5;i++)pt(g,"box",i%2?"#8fbf78":"#7fae6c",0,.11+i*.11,-.35+i*.17,1.25,.22+i*.22,.2);pt(g,"box","#9aa3a8",0,.12,.3,1.25,.24,.5,-.5);
  pt(g,"cyl","#8a8371",.4,1.3,.33,.04,.5,.04);pt(g,"box","#e9776b",.53,1.45,.33,.24,.16,.02);eyes(g,0,.62,.47,.17,.2);},
 monday(g){pt(g,"box","#fbf9f1",0,.65,0,1,1.1,.14,-.12);pt(g,"box","#d9534f",0,1.13,.07,1,.24,.15,-.12);
  for(const s of [-1,1])pt(g,"tor","#8a8371",s*.28,1.26,.05,.14,.14,.14,0,Math.PI/2);label(g,"月",0,.48,.1,.6,.6,{fg:"#d9534f",rx:-.12});eyes(g,0,.92,.09,.14,.19);},
 retake(g){pt(g,"box","#3d5a80",0,.6,0,.86,1.1,.26);pt(g,"box","#fbf9f1",.03,.6,0,.84,1.02,.2);pt(g,"box","#3d5a80",0,.6,.12,.86,1.1,.03);
  label(g,"F→?",0,.38,.14,.6,.26,{fg:"#fbf9f1"});const r=pt(g,"tor","#f0c040",0,.62,0,1.5,1.5,1.5,Math.PI/2);g.userData.spin=r;pt(g,"pyr","#f0c040",.75,.62,0,.28,.3,.28,Math.PI/2);eyes(g,0,.86,.14,.15,.19);},
 kick(g){const k=new T.Group();g.add(k);pt(k,"box","#2c3b46",0,.2,0,.24,.07,1.3);for(const z of [-.6,.6])pt(k,"cyl","#151515",0,.14,z,.28,.1,.28,0,0,Math.PI/2);
  pt(k,"cyl","#6abf8a",0,.72,.56,.08,1.1,.08,-.12);pt(k,"box","#151515",0,1.26,.5,.6,.07,.07);k.rotation.z=.5;k.position.set(-.2,.1,0);k.rotation.y=-.5;eyes(g,-.42,1.05,.55,.15,.17);label(g,"삐—",.5,.9,.2,.44,.28,{bg:"#fbf9f1",fg:"#d9534f"});},
 work(g){pt(g,"box","#2c3b46",0,.05,0,.9,.1,.9);pt(g,"cone","#f08a24",0,.66,0,.7,1.14,.7);pt(g,"cyl","#fbf9f1",0,.56,0,.5,.14,.5);pt(g,"cyl","#fbf9f1",0,.86,0,.3,.1,.3);
  for(const s of [-1,1])pt(g,"box","#f0c040",s*.86,.4,-.1,.08,.8,.08);pt(g,"box","#f0c040",0,.62,-.1,1.8,.2,.05);label(g,"우회",0,.62,-.07,.5,.18,{fg:"#1d2730"});eyes(g,0,.72,.2,.13,.15);},
 jumper(g){pt(g,"box","#1f2d4d",0,.72,0,.8,.86,.4);for(const s of [-1,1]){pt(g,"box","#fbf9f1",s*.56,.78,0,.26,.8,.3,0,0,s*.55);pt(g,"box","#1f2d4d",s*.82,.5,0,.24,.14,.28,0,0,s*.55);}
  pt(g,"box","#fbf9f1",0,1.17,0,.5,.1,.42);pt(g,"box","#fbf9f1",0,.32,0,.82,.08,.42);label(g,"관악",0,.72,.21,.5,.3,{fg:"#fbf9f1"});eyes(g,0,1.34,.1,.15,.18);},
 magpie(g){pt(g,"sph","#15191c",0,.62,0,.72,.66,.9);pt(g,"sph","#fbf9f1",0,.52,.14,.6,.5,.7);pt(g,"sph","#15191c",0,1.02,.3,.52);pt(g,"cone","#2c3b46",0,.98,.62,.14,.3,.14,Math.PI/2);
  pt(g,"box","#1f4a7a",0,.7,-.72,.2,.06,.9,.35);for(const s of [-1,1]){pt(g,"sph","#1f4a7a",s*.38,.66,-.06,.14,.44,.7);pt(g,"cyl","#8a8371",s*.16,.14,.05,.05,.3,.05);}eyes(g,0,1.1,.48,.15,.17);},
 squirrel(g){pt(g,"sph","#6b5b4e",0,.5,0,.6,.74,.6);pt(g,"sph","#d8c9b5",0,.44,.2,.38,.5,.3);pt(g,"sph","#6b5b4e",0,1,.12,.5);for(const s of [-1,1]){pt(g,"cone","#4e423a",s*.17,1.32,.08,.12,.3,.12);pt(g,"sph","#6b5b4e",s*.24,.56,.3,.14,.2,.14);}
  pt(g,"sph","#4e423a",0,.56,-.42,.4,.6,.4);pt(g,"sph","#4e423a",0,1.02,-.56,.5,.62,.44);pt(g,"sph","#8a5a2b",0,.62,.4,.2);pt(g,"sph","#15191c",0,.96,.37,.07);eyes(g,0,1.08,.3,.14,.15);},
 mosq(g){const m=new T.Group();g.add(m);m.position.y=.85;g.userData.hover=m;pt(m,"sph","#3a3f45",0,0,-.2,.26,.26,.7);pt(m,"sph","#3a3f45",0,.06,.2,.34);pt(m,"cone","#15191c",0,-.04,.62,.05,.6,.05,Math.PI/2+.25);
  for(const s of [-1,1]){const w=pt(m,"sph","#dff3ff",s*.34,.2,-.1,.6,.02,.3,0,0,s*.35);w.material.transparent=true;w.material.opacity=.6;(g.userData.wings=g.userData.wings||[]).push(w);
   for(let i=0;i<3;i++)pt(m,"box","#15191c",s*.22,-.24,-.3+i*.22,.02,.4,.02,0,0,s*.5);}
  g.userData.pupils=[];for(const s of [-1,1]){pt(m,"sph","#ffffff",s*.16,.14,.34,.2);const p=pt(m,"sph","#15191c",s*.16,.14,.42,.1);p.userData.o=[s*.16,.14,.04];g.userData.pupils.push(p);}},
 reject(g){pt(g,"box","#fbf9f1",0,.62,0,1.25,.84,.1,-.1);const f=pt(g,"pyr","#e6e1d3",0,.78,.07,1.25,.5,.06,Math.PI-.1,Math.PI/4);f.scale.set(.9,.5,.04);
  label(g,"REJECT",0,.44,.09,.8,.26,{fg:"#d9534f",rx:-.1,rz:-.14});pt(g,"sph","#d9534f",0,.74,.1,.16,.16,.05);eyes(g,0,.98,.08,.13,.2);},
 duck(g){pt(g,"sph","#fbf9f1",0,.45,-.05,.82,.66,1.05);pt(g,"sph","#fbf9f1",0,.98,.3,.5);pt(g,"box","#f08a24",0,.92,.6,.24,.08,.26);pt(g,"cone","#fbf9f1",0,.6,-.6,.3,.4,.2,-1.1);
  for(const s of [-1,1]){pt(g,"sph","#e6e1d3",s*.4,.48,-.08,.14,.4,.7);pt(g,"box","#f08a24",s*.18,.05,.08,.2,.05,.3);}
  pt(g,"box","#15191c",0,1.28,.3,.56,.04,.56,0,.5);pt(g,"box","#15191c",0,1.22,.3,.26,.1,.26);pt(g,"box","#f0c040",.24,1.2,.5,.03,.2,.03);eyes(g,0,1.04,.48,.14,.16);},
 vend(g){try{const A=window.ASSETS;const m=new T.Mesh(A.props.vendGeo(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));m.scale.setScalar(.64);g.add(m);}catch(e){pt(g,"box","#c0392b",0,.61,0,.58,1.22,.48);}
  label(g,"품절",0,.5,.26,.34,.16,{bg:"#15191c",fg:"#ff5a4f"});eyes(g,0,1.06,.26,.13,.15);},
 xbox(g){pt(g,"box","#8fa3b0",0,.66,0,1.2,1.2,.1);pt(g,"box","#fbf9f1",0,.66,.02,1.1,1.1,.1);for(const s of [-1,1])pt(g,"box","#d9534f",0,.58,.08,.16,.8,.04,0,0,s*Math.PI/4);
  label(g,"이미지를 불러올 수 없습니다",0,.2,.08,1,.12,{fg:"#5b6b76"});eyes(g,0,1.02,.08,.13,.2);},
 sugang(g){pt(g,"box","#232b33",0,.68,0,.8,1.36,.7);for(let i=0;i<5;i++){pt(g,"box","#39434d",0,.24+i*.2,.36,.7,.14,.02);pt(g,"box",i%2?"#ff5a4f":"#5fe08a",-.26,.24+i*.2,.375,.06,.05,.02);pt(g,"box","#f0c040",-.16,.24+i*.2,.375,.06,.05,.02);}
  label(g,"대기 3,412명",0,1.5,0,1.1,.26,{bg:"#15191c",fg:"#5fe08a"});eyes(g,.12,1.14,.38,.13,.16);},
 umb(g){const u=new T.Group();g.add(u);const c=pt(u,"cone","#4a7fd0",0,.95,0,1.3,.5,1.3,Math.PI);c.material.side=T.DoubleSide;c.material.flatShading=true;pt(u,"cyl","#8a8371",0,.6,0,.05,1.1,.05);pt(u,"tor","#8a8371",.1,.06,0,.2,.2,.2);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;pt(u,"box","#d7dde2",Math.cos(a)*.3,.98,Math.sin(a)*.3,.02,.5,.02,Math.sin(a)*.9,0,-Math.cos(a)*.9);}u.rotation.z=.25;u.position.y=.1;eyes(g,-.1,.86,.42,.14,.17);},
 cat(g){try{const c=window.ASSETS.buildCat("#f3a64a","치즈");c.scale.setScalar(.85);c.rotation.y=-Math.PI/2;g.add(c);}catch(e){pt(g,"sph","#f3a64a",0,.4,0,.7,.6,1);pt(g,"sph","#f3a64a",0,.8,.4,.5);eyes(g,0,.85,.6,.1,.12);}},
 aplus(g){const s=new T.Group();g.add(s);s.position.y=.75;g.userData.turn=s;pt(s,"cyl","#f0c040",0,0,0,1.1,.16,1.1,Math.PI/2);pt(s,"cyl","#fff3b0",0,0,.01,.92,.17,.92,Math.PI/2);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;pt(s,"pyr","#f0c040",Math.cos(a)*.66,Math.sin(a)*.66,0,.2,.32,.1,0,0,a-Math.PI/2);}
  label(s,"A+",0,-.1,.1,.7,.5,{fg:"#b3532e"});label(s,"A+",0,-.1,-.1,.7,.5,{fg:"#b3532e"}).rotation.y=Math.PI;eyes(s,0,.24,.1,.11,.16);},
 jong(g){const p=new T.Group();g.add(p);const C=["#e9776b","#f0c040","#5b9bd5","#6abf8a"];for(let i=0;i<4;i++)pt(p,"cyl",C[i],0,.16+i*.2,0,.2+i*.16,.2,.2+i*.16);p.rotation.z=-.35;p.position.set(.1,.1,0);
  g.userData.bits=[];for(let i=0;i<14;i++){const b=pt(g,"box",C[i%4],(rr()-.5)*1.3,1.1+rr()*.5,(rr()-.5)*.7,.07,.07,.02,rr()*3,rr()*3);b.userData.p=rr()*6;g.userData.bits.push(b);}
  label(g,"종강",-.36,1.34,.1,.56,.32,{bg:"#fbf9f1",fg:"#d9534f",rz:.12});eyes(g,.2,.6,.3,.14,.17);},
 snow(g){pt(g,"sph","#ffffff",0,.36,0,.84,.74,.84);pt(g,"sph","#ffffff",0,.86,0,.6,.54,.6);pt(g,"sph","#ffffff",0,1.24,0,.44);pt(g,"cone","#f08a24",0,1.22,.3,.09,.3,.09,Math.PI/2);
  pt(g,"tor","#d9534f",0,1.04,0,.44,.44,.9,Math.PI/2);pt(g,"box","#d9534f",.16,.88,.26,.1,.3,.04);for(const s of [-1,1])pt(g,"cyl","#6b5b4e",s*.46,.92,0,.03,.5,.03,0,0,s*1.1);
  for(let i=0;i<3;i++)pt(g,"sph","#15191c",0,.56+i*.16,.3-i*.02,.05);eyes(g,0,1.32,.18,.09,.11);}};
function buildFoe(w,shiny){const g=new T.Group(),inner=new T.Group();g.add(inner);(MODEL[w.id]||MODEL.kick)(inner);g.userData=Object.assign(g.userData,inner.userData);inner.scale.setScalar(FS);g.userData.inner=inner;
  // 바닥 그림자
  const sh=new T.Mesh(new T.CircleGeometry(1.7,20),new T.MeshBasicMaterial({color:"#000",transparent:true,opacity:.22,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.06;g.add(sh);g.userData.shadow=sh;
  if(shiny)inner.traverse(o=>{if(o.isMesh&&o.material.emissive){o.material.emissive.set("#b8860b");o.material.emissiveIntensity=.55;}});
  return g;}
function disposeObj(o){o.traverse(m=>{if(!m.isMesh&&!m.isSprite)return;const mt=m.material;if(mt){if(mt.map&&!mt.map.userData.keep)mt.map.dispose();mt.dispose();}if(m.geometry&&!Object.values(geo()).includes(m.geometry))m.geometry.dispose();});if(o.parent)o.parent.remove(o);}

// 코드 모델은 부품마다 메시라 그리기 호출이 많다. 움직이지 않는 단색 부품은 정점색 메시 하나로 굽는다(눈동자, 날개, 떠 있는 몸 같은 움직이는 부분과 글자판은 그대로)
function bake(g,shiny){const u=g.userData,inner=u.inner;const keep=new Set();const add=o=>{if(!o)return;if(Array.isArray(o))o.forEach(add);else if(o.isObject3D)keep.add(o);};
  for(const k of ["pupils","hover","spin","turn","sway","rise","fw","wings","rings","bits","halo","shadow"])add(u[k]);
  g.updateMatrixWorld(true);const inv=new T.Matrix4().copy(inner.matrixWorld).invert(),mt=new T.Matrix4();const parts=[],rm=[];
  inner.traverse(o=>{if(!o.isMesh)return;for(let q=o;q&&q!==inner;q=q.parent)if(keep.has(q))return;const m=o.material;if(!m||Array.isArray(m)||m.map||m.transparent||!m.color)return;
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(geo.attributes))if(k!=="position"&&k!=="normal")geo.deleteAttribute(k);
    geo.applyMatrix4(mt.multiplyMatrices(inv,o.matrixWorld));const n=geo.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=m.color.r;c[i*3+1]=m.color.g;c[i*3+2]=m.color.b;}
    geo.setAttribute("color",new T.BufferAttribute(c,3));parts.push(geo);rm.push(o);});
  if(parts.length<2)return;let n=0;for(const p of parts)n+=p.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let off=0;
  for(const p of parts){pos.set(p.attributes.position.array,off*3);nor.set(p.attributes.normal.array,off*3);col.set(p.attributes.color.array,off*3);off+=p.attributes.position.count;p.dispose();}
  const bg=new T.BufferGeometry();bg.setAttribute("position",new T.BufferAttribute(pos,3));bg.setAttribute("normal",new T.BufferAttribute(nor,3));bg.setAttribute("color",new T.BufferAttribute(col,3));bg.computeBoundingSphere();
  const shared=Object.values(geo());for(const o of rm){o.parent.remove(o);o.material.dispose();if(!shared.includes(o.geometry))o.geometry.dispose();}
  const bm=new T.MeshLambertMaterial({vertexColors:true});if(shiny){bm.emissive.set("#b8860b");bm.emissiveIntensity=.55;}const mesh=new T.Mesh(bg,bm);mesh.castShadow=true;inner.add(mesh);}

/* ── 3D: 이펙트(이모지, 글자 스프라이트) ── */
const ETEX=new Map();
function emojiTex(e){let t=ETEX.get(e);if(!t){t=canvasTex(128,128,(c)=>{c.font="96px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(e,64,70);});t.userData.keep=1;ETEX.set(e,t);}return t;}
function textSprite(txt,color,talk){const t=canvasTex(512,128,(c,W,H)=>{let fs=84;c.font=`900 ${fs}px ${FONT}`;const tw=c.measureText(txt).width;if(tw>W-70){fs=Math.floor(fs*(W-70)/tw);c.font=`900 ${fs}px ${FONT}`;}c.textAlign="center";c.textBaseline="middle";
    if(talk){const w=Math.min(W-8,c.measureText(txt).width+56),x=(W-w)/2;c.fillStyle="#fbf9f1";c.strokeStyle="#1d2730";c.lineWidth=7;c.beginPath();if(c.roundRect)c.roundRect(x,12,w,H-30,34);else c.rect(x,12,w,H-30);c.fill();c.stroke();c.fillStyle="#1d2730";c.fillText(txt,W/2,H/2-2);return;}c.lineWidth=14;c.strokeStyle="#1d2730";c.lineJoin="round";c.strokeText(txt,W/2,H/2);c.fillStyle=color||"#fff";c.fillText(txt,W/2,H/2);});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(4.4,1.1,1);s.renderOrder=20;return s;}
let FX=[];const FXMAX=40;
function fx(o,dur,step){if(FX.length>=FXMAX){disposeObj(o);return Promise.resolve();}G.scene.add(o);return new Promise(res=>{FX.push({o,t:0,dur,step,res});});}
function fxTick(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;const k=Math.min(1,f.t/f.dur);try{f.step(f.o,k);}catch(e){}if(k>=1){disposeObj(f.o);FX.splice(i,1);f.res();}}}
function fxClear(){for(const f of FX){disposeObj(f.o);f.res();}FX=[];}
function emo(e,size){const s=new T.Sprite(new T.SpriteMaterial({map:emojiTex(e),transparent:true,depthTest:false}));s.scale.setScalar(size||1.4);s.renderOrder=19;return s;}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const gy=(x,z)=>{let y=0;try{y=G.hAt(x,z);if(window.Roads&&Roads.lift)y+=Roads.lift(x,z)||0;}catch(e){}return y;};
const meHead=()=>V(G.P.x,gy(G.P.x,G.P.z)+1.6,G.P.z);
const foeHead=m=>V(m.x,m.g.position.y+m.H*.6,m.z);
function popAt(p,txt,color,talk){const s=textSprite(txt,color,talk);p=p.clone();p.y+=talk?.9:1.2;s.position.copy(p);if(talk)return fx(s,1.9,(o,k)=>{o.position.y=p.y+Math.sin(Math.min(1,k*5)*Math.PI/2)*.3;o.material.opacity=k>.8?1-(k-.8)/.2:1;const z=.62*Math.min(1,k*6);o.scale.set(4.4*z,1.1*z,1);});
  return fx(s,.95,(o,k)=>{o.position.y=p.y+k*1.4;o.material.opacity=k<.7?1:1-(k-.7)/.3;const z=k<.15?.6+k/.15*.5:1.1-Math.min(.1,(k-.15));o.scale.set(4.4*z,1.1*z,1);});}
function fling(e,a,b,dur,size,spin){const s=emo(e,size);s.position.copy(a);return fx(s,dur,(o,k)=>{o.position.lerpVectors(a,b,k);o.position.y+=Math.sin(k*Math.PI)*1.3;o.material.rotation=k*(spin==null?6:spin);});}
function castFx(sk,a,b){if(sk.fx==="rain"){for(let i=0;i<6;i++){const tgt=b.clone().add(V((rr()-.5)*2.4,-.9,(rr()-.5)*2.4)),src=tgt.clone().add(V((rr()-.5)*2,7+rr()*2.5,(rr()-.5)*2));const s=emo(sk.e,1.1);s.position.copy(src);const d=i*.05;
      fx(s,.55+d,(o,k)=>{const q=Math.max(0,(k*(.55+d)-d)/.55);o.position.lerpVectors(src,tgt,q*q);o.material.rotation=q*4;o.visible=q>0;});}return;}
  if(sk.fx==="stamp"){const s=emo(sk.e,4);const top=b.clone().add(V(0,4.5,0));s.position.copy(top);fx(s,.5,(o,k)=>{const q=k<.6?(k/.6)**2:1;o.position.lerpVectors(top,b,q);o.material.opacity=k>.85?1-(k-.85)/.15:1;});return;}
  if(sk.fx==="aura"){for(let i=0;i<4;i++){const s=emo(sk.e,1);const ph=i/4*Math.PI*2;fx(s,.9,(o,k)=>{const an=ph+k*5,r=1.4;o.position.set(a.x+Math.cos(an)*r,a.y-1.2+k*1.5,a.z+Math.sin(an)*r);o.material.opacity=k>.75?1-(k-.75)/.25:1;});}return;}
  fling(sk.e,a,b,.42,1.7);}
function burstAt(c,e,n){for(let i=0;i<(n||6);i++){const s=emo(e,.8);const d=V(rr()-.5,rr()*.9,rr()-.5).normalize().multiplyScalar(1.5+rr()*1.6);
    fx(s,.6,(o,k)=>{o.position.set(c.x+d.x*k,c.y+d.y*k-k*k*1.5,c.z+d.z*k);o.material.opacity=1-k;o.material.rotation=k*5;});}}
// 몬스터 공격 예고 원(공유 지오메트리와 재질)
let TELE=null;
function teleKit(){if(TELE)return TELE;const disc=new T.CircleGeometry(1,32).rotateX(-Math.PI/2),ring=new T.RingGeometry(.9,1,40).rotateX(-Math.PI/2);
  const tm=o=>new T.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false});
  return TELE={disc,ring,m:[tm(.2),tm(.38),tm(.9)]};}
function teleMesh(){const k=teleKit(),g=new T.Group();const a=new T.Mesh(k.disc,k.m[0]),b=new T.Mesh(k.disc,k.m[1]),c=new T.Mesh(k.ring,k.m[2]);a.renderOrder=b.renderOrder=c.renderOrder=3;g.add(a,b,c);g.visible=false;g.userData.fill=b;return g;}

const lgOf=id=>{try{return ((Legends.L&&Legends.L.legends)||[]).find(l=>l.id===id)||null;}catch(e){return null;}};
const lgName=id=>{const l=lgOf(id);return l?l.name:null;};

/* ── 몬스터: 월드에 나타나 그 자리에서 겨룬다 ──
   상태 idle(집 둘레 배회) → fight(10m 안) → down(기세 0, 📸 기회) → leave. 22m 넘게 멀어지면 겨루기 끝(도망). */
const ENG=10,RANGE=11,FLEE=22,MAXN=3,TELE_R=2.6;
const mons=[];let tgt=null,endT=0,nocd=false;
const ME={php:60,pmax:60};
const pmaxOf=()=>40+stat("STA")*4+lv()*3;
const now=()=>performance.now();
const dist=m=>Math.hypot(G.P.x-m.x,G.P.z-m.z);
let LOG=[],logDirty=true,barDirty=true;
const say=(...l)=>{for(const s of l)if(s)LOG.push(String(s));LOG=LOG.slice(-2);logDirty=true;};
function labelDraw(m){const g=m.lg,c=m.lc,w=m.w;g.clearRect(0,0,c.width,c.height);g.fillStyle="rgba(22,30,40,.82)";g.beginPath();if(g.roundRect)g.roundRect(4,4,312,84,14);else g.rect(4,4,312,84);g.fill();
  g.textBaseline="middle";g.textAlign="left";g.font=`bold 30px ${FONT}`;g.fillStyle=m.shiny?"#ffe680":"#f3ecd9";let nm=(m.shiny?"✨":"")+w.n;let fs=30;while(g.measureText(nm).width>200&&fs>18){fs-=2;g.font=`bold ${fs}px ${FONT}`;}g.fillText(nm,16,30);
  g.font=`20px ${FONT}`;g.textAlign="right";g.fillStyle=w.fairy?"#e3b5f0":w.tier===3?"#ffd23f":w.tier===2?"#9fd0ff":"#c9d3d8";g.fillText(tierOf(w)+(w.peace?"":" Lv "+m.flv),304,30);
  if(w.peace){g.textAlign="left";g.fillStyle="#cfe8c8";g.fillText("겨루지 않는다",16,66);}
  else{const r=Math.max(0,m.hp/m.max);g.fillStyle="#3a4652";g.fillRect(16,58,288,16);g.fillStyle=r>.5?"#49b36b":r>.22?"#e2b23a":"#dd5a4a";g.fillRect(16,58,288*r,16);
    g.font=`bold 15px ${FONT}`;g.textAlign="center";g.fillStyle="#fff";g.fillText(m.st==="down"?"기세 꺾임":"기세 "+Math.max(0,Math.ceil(m.hp)),160,67);}
  m.lt.needsUpdate=true;}
function spot(near){const P=G.P;let fx2=0,fz2=1;try{const c=G.camera;fx2=P.x-c.position.x;fz2=P.z-c.position.z;const L=Math.hypot(fx2,fz2)||1;fx2/=L;fz2/=L;}catch(e){}
  const lo=near?6:13,hi=near?10:24;let best=null,bs=-1e9;const y0=gy(P.x,P.z);
  for(const n of G.NODES){const dx=n[0]-P.x,dz=n[1]-P.z;if(Math.abs(dx)>hi||Math.abs(dz)>hi)continue;const d=Math.hypot(dx,dz);if(d<lo||d>hi)continue;if(G.buildingAt(n[0],n[1],3))continue;if(mons.some(o=>Math.hypot(o.x-n[0],o.z-n[1])<6))continue;
    if(Math.abs(gy(n[0],n[1])-y0)>4)continue;const s=(dx*fx2+dz*fz2)/d+rr()*.6;if(s>bs){bs=s;best=[n[0],n[1]];}}
  if(!best){const a=rr()*6.28,d=near?7:15;best=G.freeSpot(P.x+Math.sin(a)*d,P.z+Math.cos(a)*d,P.x,P.z);}return best;}
function spawn(w,opt){if(!G||!T)return null;if(typeof w==="string")w=BY[w];if(!w)return null;opt=opt||{};if(mons.length>=MAXN)return null;
  const shiny=opt.shiny!=null?!!opt.shiny:rr()<1/30;const LR=w.lr||{1:[2,5],2:[6,10],3:[12,16]}[w.tier];const flv=opt.lv!=null?opt.lv:w.peace?1:LR[0]+Math.floor(rr()*(LR[1]-LR[0]+1))+(shiny?2:0);
  const hp=w.peace?1:Math.round(w.hp*(1.1+flv*.05))+(shiny?10:0);let friend=null;try{if(w.lg&&window.Legends&&Legends.S.done[w.lg])friend=lgName(w.lg)||"그 이야기";}catch(e){}
  const p=opt.at||spot(!!opt.near);const g=buildFoe(w,shiny);try{bake(g,shiny);}catch(e){console.warn("[wild] bake",e);}
  const box=new T.Box3().setFromObject(g),H=Math.max(1.2,box.max.y-box.min.y);
  const m={w,g,x:p[0],z:p[1],hx:p[0],hz:p[1],yaw:Math.atan2(G.P.x-p[0],G.P.z-p[1]),t:rr()*9,st:"idle",hp,max:hp,flv,shiny,friend,bonus:friend?.2:0,born:now(),H,
    punch:0,shake:0,wig:0,lunge:0,drop:1,nextAtk:0,atkN:0,tele:null,guard:0,reflect:0,skip:0,shell:0,weakMe:0,sigUsed:false,quizzed:false,known:!!S.reg[w.id],hits:0,trust:0,qt:2+rr()*3,mats:[]};
  g.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive&&!m.mats.includes(o.material))m.mats.push(o.material);});
  const c=document.createElement("canvas");c.width=320;c.height=92;m.lc=c;m.lg=c.getContext("2d");m.lt=new T.CanvasTexture(c);if(T.SRGBColorSpace)m.lt.colorSpace=T.SRGBColorSpace;
  m.label=new T.Sprite(new T.SpriteMaterial({map:m.lt,transparent:true,depthTest:false,depthWrite:false}));m.label.renderOrder=18;m.label.scale.set(3.2,.92,1);m.label.position.y=H+.7;g.add(m.label);labelDraw(m);
  m.teleG=teleMesh();G.scene.add(m.teleG);G.scene.add(g);place(m);mons.push(m);
  const first=!S.seen[w.id];S.seen[w.id]=(S.seen[w.id]||0)+1;S.n++;save();
  try{G.toast(`${w.e} ${josa(w,"이/가")} 근처 길가에 나타났다${shiny?" (반짝이)":""}`);}catch(e){}snd("bell");
  if(S.n===1)setTimeout(()=>{try{G.toast("다가가서 1~4나 E로 기세를 꺾고 📸로 도감에 싣자. 멀어지면 끝난다.");}catch(e){}},1800);
  burstAt(foeHead(m),"✨",5);addBtn();barDirty=true;return m;}
function place(m){const y=gy(m.x,m.z);m.g.position.set(m.x+Math.sin(m.t*42)*m.shake*.3,y+.05+m.drop*m.drop*6,m.z);m.g.rotation.y=m.yaw;}
function animFoe(m,dt){const g=m.g,u=g.userData,inner=u.inner;m.t+=dt;
  m.punch=Math.max(0,m.punch-dt*3.2);m.shake=Math.max(0,m.shake-dt*2.6);m.wig=Math.max(0,m.wig-dt*1.2);m.drop=Math.max(0,m.drop-dt*2.4);m.lunge=Math.max(0,m.lunge-dt*2.6);
  const bob=Math.sin(m.t*2.4)*.1,sq=1+Math.sin(m.t*2.4+1)*.035,lu=Math.sin(m.lunge*Math.PI)*1.2;
  let sc=1+m.punch*.28;if(m.st==="leave"){m.gone=Math.min(1,(m.gone||0)+dt*1.5);sc*=1-m.gone;}
  inner.scale.set(FS*sc*(2-sq),FS*sc*sq*(1-m.punch*.2),FS*sc*(2-sq));inner.position.z=lu;inner.position.y=bob+.1+(m.st==="leave"?m.gone*2:0);
  inner.rotation.z=m.st==="down"?.35+Math.sin(m.t*2.5)*.08:Math.sin(m.t*30)*m.wig*.22;
  if(u.shadow){u.shadow.scale.setScalar(Math.max(.01,sc));}
  if(u.pupils)for(const p of u.pupils){const o=p.userData.o;if(!o.s)o.s=p.scale.x;p.scale.setScalar(o.s*(1+m.punch*.9));p.position.x=o[0]+Math.sin(m.t*1.3)*o[2]*.5;p.position.y=o[1]+Math.cos(m.t*1.7)*o[2]*.4;}
  if(u.spin)u.spin.rotation.z+=dt*2.2;if(u.turn)u.turn.rotation.y=Math.sin(m.t*.9)*.5;if(u.hover)u.hover.position.y=(u.hy||.85)+Math.sin(m.t*(u.wings?5:2.2))*(u.wings?.12:.07);
  if(u.sway)u.sway.rotation.z=Math.sin(m.t*2.6)*.35;if(u.rise)u.rise.position.y=.62+Math.sin(m.t*.8)*.2;
  if(u.fw)for(const h of u.fw)h.rotation.y=h.userData.s*(.25+Math.sin(m.t*16)*.45);if(u.halo)u.halo.material.opacity=.6+Math.sin(m.t*3)*.2;if(u.rings)u.rings.forEach((r,i)=>r.rotation.z+=dt*(1.5+i));
  if(u.wings)u.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.35+Math.sin(m.t*60)*.5));if(u.bits)for(const b of u.bits){b.rotation.x+=dt*3;b.position.y+=Math.sin(m.t*3+b.userData.p)*dt*.25;}
  const fl=m.punch*.8;for(const mt of m.mats){if(mt.userData.e0==null)mt.userData.e0=mt.emissiveIntensity;mt.emissiveIntensity=fl>0.01?Math.max(mt.userData.e0,fl):mt.userData.e0;if(fl>0.01&&!m.shiny)mt.emissive.setRGB(fl,fl,fl*.9);else if(!m.shiny)mt.emissive.setRGB(0,0,0);}}
function disposeMon(m){const i=mons.indexOf(m);if(i>=0)mons.splice(i,1);try{disposeObj(m.g);}catch(e){}try{m.teleG.parent&&m.teleG.parent.remove(m.teleG);}catch(e){}try{m.lt.dispose();m.label.material.dispose();}catch(e){}if(tgt===m)tgt=null;barDirty=true;}

/* ── 겨루기 ── */
const gap=m=>m.flv-lv();
function dmgOf(m,k,mul){const w=m.w;let d=(9+stat(k)*1.7+lv()*.35)*(mul||1)*(.88+rr()*.24)*clamp(1-gap(m)*.07,.4,1.5);let eff=1;if(k&&k===w.weak)eff=1.6;else if(k&&k===w.res)eff=.6;
  const crit=rr()<.06+stat("LUK")*.02;if(crit)d*=1.5;return {d:Math.max(1,Math.round(d*eff)),eff,crit};}
const GOOD=["제대로 꽂혔다!","제대로 먹혔다!","정곡을 찔렸다!"],MEH=["잘 통하지 않는 것 같다…","콧방귀를 뀌었다…","들은 척도 안 한다…"];
function strike(m,r,what){if(m.weakMe){m.weakMe=0;r.d=Math.max(1,Math.ceil(r.d/2));what+=" (의욕이 없다)";}if(m.shell){m.shell=0;r.d=Math.max(1,Math.ceil(r.d/2));what+=" (막혔다)";}
  m.hp=Math.max(0,m.hp-r.d);m.hits++;m.punch=1;m.shake=1;const h=foeHead(m);popAt(h,"-"+r.d,r.eff>1?"#ffd23f":r.crit?"#ff8a5c":"#fff");burstAt(h,r.eff>1?"💥":"💢",r.eff>1?6:3);
  if(r.eff>1)m.known=true;snd(r.eff>1?"good":"click");say(`${what}${r.crit?" 급소!":""}${r.eff>1?" "+pk(GOOD):r.eff<1?" "+pk(MEH):""}`);labelDraw(m);if(m.hp<=0)knock(m);}
const CDS=[1.5,1.5,2.4];const CD={0:0,1:0,2:0,5:0,6:0};const ready=i=>nocd||now()>=(CD[i]||0);
function setCd(i,s){CD[i]=now()+s*1000;for(const j of [0,1,2])if(j!==i)CD[j]=Math.max(CD[j],now()+500);}
function engage(m){if(m.st!=="idle")return;m.st="fight";m.nextAtk=now()+2400;if(!mons.some(o=>o!==m&&o.st==="fight"))ME.php=Math.max(ME.php,Math.round(ME.pmax*.6));
  const w=m.w;say(w.peace?`${josa(w,"은/는")} 이쪽을 보고 있다.`:`${josa(w,"과/와")} 기세 겨루기!`);
  if(!w.peace&&m.flv-lv()>=4)say(`Lv ${m.flv}. 지금 레벨(${lv()})로는 버거운 상대다. 약점을 찌르거나, 📸만 노리거나, 걸어서 멀어져도 된다.`);
  if(w.fairy)say(m.friend?`전설 「${m.friend}」을(를) 아는 사람이다. 요정이 반가워한다.`:"요정이다! 🔮 수수께끼를 맞히면 금방 친해진다.");barDirty=true;}
function attack(m,i){const L=skills(),sk=L[i],k=KS[i];if(!ready(i))return false;setCd(i,CDS[i]);if(k==="STA")m.guard=Math.max(m.guard,1);m.lunge=0;
  castFx(sk,meHead(),sk.fx==="aura"?meHead():foeHead(m));strike(m,dmgOf(m,k,k==="STA"?.75:1),`「${sk.n}」 ${sk.l}`);return true;}
function signature(m){if(m.sigUsed)return false;m.sigUsed=true;const sk=skills()[3],w=m.w,s=sk.sig;const self=s==="reflect"||s==="calm"||s==="wall"||s==="heal";castFx(sk,meHead(),self?meHead():foeHead(m));snd("badge");
  popAt(meHead(),"「"+sk.n+"」","#ffe36a");const late=sec=>{m.nextAtk=Math.max(m.nextAtk,now()+sec*1000);if(m.tele&&sec>1.5){m.tele=null;m.teleG.visible=false;}};
  if(s==="burst"){strike(m,dmgOf(m,"INT",2.2),sk.l);m.nextAtk=Math.min(m.nextAtk,now()+500);say("몰아서 한 여파로 숨을 고른다.");}
  else if(s==="scan"){m.known=true;const k=w.weak||"INT";strike(m,dmgOf(m,k,1.3),`${sk.l} 약점은 ${KN[k]||"없음"}!`);}
  else if(s==="skip"){late(4);strike(m,dmgOf(m,"INT",1),sk.l);}
  else if(s==="reflect"){m.reflect=1;say(sk.l+" 다음 공격은 그대로 돌아간다.");}
  else if(s==="calm"){m.bonus+=.35;say(sk.l||(w.animal?"간식은 배낭에 넣어 둔 채 길을 비켜 줬다. 경계가 풀렸다.":"좁은 길에서 먼저 비켜 줬다. 분위기가 풀렸다."));}
  else if(s==="fixed")strike(m,{d:22+lv()*2,eff:1,crit:false},sk.l);
  else if(s==="multi"){const n=2+(rr()<.5?1:0);for(let i=0;i<n&&m.hp>0;i++)strike(m,dmgOf(m,role()==="gosi"?"STA":"CHA",.55+(role()==="gosi"?i*.15:0)),role()==="cat"?`냥! (${i+1})`:`${i+1}회독!`);}
  else if(s==="hitrun"){late(3.5);strike(m,dmgOf(m,"STA",1.2),sk.l);}
  else if(s==="wall"){m.guard=3;say(sk.l+" 한동안 덜 흔들린다.");}
  else if(s==="wild")strike(m,dmgOf(m,"CHA",.5+rr()*2),sk.l);
  else{ME.php=Math.min(ME.pmax,ME.php+24);popAt(meHead(),"+24","#7dffa0");say(sk.l+" 기세가 돌아왔다.");}
  barDirty=true;return true;}
function knock(m){if(m.st==="down"||m.st==="leave")return;m.st="down";m.tele=null;m.teleG.visible=false;m.downAt=now();S.win++;save();snd("good");burstAt(foeHead(m),"⭐",8);m.wig=1;
  xp(10+m.w.tier*7+m.flv*2,"관악 몬스터");say(`${josa(m.w,"은/는")} 기세가 다 꺾였다. 이겼다! 지금 📸`);labelDraw(m);barDirty=true;}
// 몬스터 차례: 내 발밑에 원이 차오르고(1.1초) 판정. 원 밖으로 걸어 나가면 피한다
function foeStart(m){const w=m.w;if(w.runs&&m.atkN>0&&rr()<w.runs){m.wig=1;say(`${josa(w,"은/는")} 달아나 버렸다!`);return finish(m,"ran2");}
  m.atkN++;if(m.skip){m.skip=0;m.wig=1;popAt(foeHead(m),"???","#cfe8ff");say(`${josa(w,"은/는")} 어리둥절해서 아무것도 하지 못했다.`);m.nextAtk=now()+2600;return;}
  const big=m.atkN%3===0&&!w.fairy;const sp=w.sp||SP[w.id];if(sp&&!big&&!m.reflect&&rr()<.3)return special(m,sp);
  const P=G.P;m.tele={x:P.x,z:P.z,t0:now(),dur:big?1400:1100,big,mv:pk(w.mv)};const tg=m.teleG;tg.visible=true;tg.position.set(P.x,gy(P.x,P.z)+.12,P.z);tg.scale.setScalar(big?TELE_R*1.3:TELE_R);tg.userData.fill.scale.setScalar(.01);
  if(big){m.wig=1;popAt(foeHead(m),"회심의 일격!","#ff8a5c");}else popAt(foeHead(m),m.tele.mv,"#fff",1);}
function foeHit(m){const tl=m.tele,w=m.w,P=G.P;m.tele=null;m.teleG.visible=false;m.lunge=1;const e=FE[w.id]||"💢";
  let d=(w.atk[0]+rr()*(w.atk[1]-w.atk[0])+(m.shiny?2:0))*clamp(1+gap(m)*.1,.6,2.2)*(tl.big?1.7:1)-stat("STA")*.5;d=Math.max(2,Math.round(d));
  const inside=Math.hypot(P.x-tl.x,P.z-tl.z)<=TELE_R*(tl.big?1.3:1)&&!P.inside;
  if(m.reflect&&inside){m.reflect=0;fling(e,foeHead(m),meHead(),.3,1.6);m.hp=Math.max(0,m.hp-d);m.punch=1;m.shake=1;popAt(foeHead(m),"-"+d,"#ffd23f");say(`${josa(w,"은/는")} ${tl.mv}. 그대로 돌아갔다!`);labelDraw(m);if(m.hp<=0)knock(m);return;}
  fling(e,foeHead(m),V(tl.x,gy(tl.x,tl.z)+1.2,tl.z),.35,1.6);
  if(!inside){say(`${josa(w,"은/는")} ${tl.mv}. 살짝 피했다!`);popAt(meHead(),"피함!","#9fe8ff");return;}
  const g=m.guard>0;if(g){d=Math.max(1,Math.round(d/2));m.guard--;}ME.php=Math.max(0,ME.php-d);snd("bad");popAt(meHead(),(g?"🛡 ":"")+"-"+d,g?"#cfe8ff":"#ff8a8a");
  say(`${josa(w,"은/는")} ${tl.mv}.${tl.big?" 회심의 일격!":""} 기세가 ${d} 꺾였다.${g?" (절반만 받았다)":""}`);barDirty=true;
  if(ME.php<=0){S.lose++;save();try{RP().st(-5);}catch(e){}say("기세가 완전히 꺾였다… 한 걸음 물러난다. (체력 -5)");finish(m,"lose");}}
function special(m,sp){const w=m.w,[n,t]=sp;m.wig=1;popAt(foeHead(m),n,"#ffe36a");snd("rumor");m.nextAtk=now()+2800;
  if(t==="heal"){const h=Math.round(m.max*.18);m.hp=Math.min(m.max,m.hp+h);burstAt(foeHead(m),"💚",5);say(`${josa(w,"은/는")} 「${n}」! 기세를 ${h} 되찾았다.`);labelDraw(m);}
  else if(t==="sleep"){fling("💤",foeHead(m),meHead(),.5,1.5,1);for(const j of [0,1,2])CD[j]=Math.max(CD[j]||0,now())+2000;say(`${josa(w,"은/는")} 「${n}」! 눈꺼풀이 무거워진다… (기술이 잠깐 느려진다)`);}
  else if(t==="weak"){m.weakMe=1;popAt(meHead(),"의욕↓","#cfe8ff");say(`${josa(w,"은/는")} 「${n}」! 다음 기술에 힘이 안 실릴 것 같다.`);}
  else{m.shell=1;burstAt(foeHead(m),"🛡️",4);say(`${josa(w,"은/는")} 「${n}」! 다음 기술은 절반만 먹힌다.`);}barDirty=true;}
function chance(m){m=m||tgt;if(!m)return 0;const w=m.w;let p=w.peace?.55+m.trust*.12:.18+.68*(1-m.hp/m.max)+stat("LUK")*.02+(m.bonus||0);if(m.st==="down")p=Math.max(p,w.tier===3?.5:.75);
  if(w.tier===3)p*=.65;if(!w.peace)p*=clamp(1-gap(m)*.05,.45,1.1);if(S.reg[w.id])p+=.1;return clamp(p,.05,.97);}
function snap(m){m=m||tgt;if(!m||m.st==="leave"||!ready(6))return false;CD[6]=now()+1500;const w=m.w;snd("shutter");flash();m.wig=1;
  if(m.forceReg!=null?m.forceReg:rr()<chance(m)){const first=!S.reg[w.id];S.reg[w.id]=S.reg[w.id]||Date.now();if(m.shiny)S.shiny[w.id]=1;save();snd("stamp");burstAt(foeHead(m),"✨",8);
    say(`📸 ${w.n}${m.shiny?" ✨":""}, 도감에 ${first?"새로 ":"다시 "}실었다!`);try{G.toast(`📸 ${w.n} 도감 ${first?"첫 등록":"등록"}`);}catch(e){}
    xp(first?22+w.tier*14+m.flv*2:8+w.tier*4,"관악 몬스터 도감");const gf=first&&GIFT[w.id];if(gf){try{if(gf[0])RP().pay(gf[0]);else RP().st(6);}catch(e){}burstAt(meHead(),"🎁",5);say("선물: "+gf[1]);}
    if(first&&w.fact)say("깨알 사실: "+w.fact);if(first&&w.tale){const l=w.lg&&lgOf(w.lg);say(`${w.n}의 이야기: ${w.tale}${l?` (전설 도감 L의 「${l.name}」)`:""}`);}
    milestones();finish(m,"reg");return true;}
  if(m.st==="down"){say("📸 사진이 흔들렸다… 그 사이에 가 버렸다.");finish(m,"win");return true;}
  say(w.peace?"고개를 돌려 버렸다. 한 번 더 해 볼까.":"📸 사진이 흔들렸다! 조금만 더 기세를 꺾어 보자.");if(!w.peace)m.nextAtk=Math.min(m.nextAtk,now()+300);return true;}
function look(m){m=m||tgt;if(!m)return false;const w=m.w;m.known=true;say(w.d,w.peace?"겨루지 않는다. 먹을 것도 주지 않는다.":`약점 ${KN[w.weak]||"없음"}, 내성 ${KN[w.res]||"없음"}`);barDirty=true;return true;}
function blink(m){if(!ready(0))return false;CD[0]=now()+1200;m.trust=Math.min(3,m.trust+1);m.hits++;m.wig=.6;
  if(m.hits>=5&&rr()<.4){say(`${josa(m.w,"은/는")} 하품을 하고 담장 너머로 가 버렸다.`);finish(m,"ran2");return true;}
  say(`눈을 천천히 감았다 떴다… ${josa(m.w,"은/는")} ${pk(m.w.mv)}.`);barDirty=true;return true;}
let QZ=null;
function quiz(m){if(!m.w.quiz||m.quizzed)return false;m.quizzed=true;const q=m.w.quiz;QZ={m,ord:[0,1,2].sort(()=>rr()-.5)};say("🔮 "+q[0]);barDirty=true;return true;}
function answer(i){if(!QZ)return false;const {m,ord}=QZ;QZ=null;const q=m.w.quiz,ok=ord[i]===q[2];
  if(ok){const d=Math.round(m.max*.45);m.hp=Math.max(1,m.hp-d);m.bonus+=.3;m.known=true;m.wig=1;popAt(foeHead(m),"딩동댕!","#ffe36a");burstAt(foeHead(m),"✨",8);snd("good");say(`정답! ${q[3]} ${josa(m.w,"이/가")} 손뼉을 쳤다.`);labelDraw(m);}
  else{popAt(foeHead(m),"땡!","#ff8a8a");m.wig=1;snd("bad");say(`땡! 정답은 ${q[1][q[2]]}. ${q[3]}`);m.nextAtk=Math.min(m.nextAtk,now()+300);}barDirty=true;return true;}
function flee(m){m=m||tgt;if(!m)return false;S.flee++;save();say("조용히 자리를 떴다.");finish(m,"flee");return true;}
function letgo(m){m=m||tgt;if(!m)return false;say(`${josa(m.w,"을/를")} 보내 주었다.`);finish(m,"win");return true;}
function finish(m,how){if(!m||m.st==="leave")return;m.result=how;m.st="leave";m.tele=null;m.teleG.visible=false;if(QZ&&QZ.m===m)QZ=null;
  if(how==="flee")cd=now()+COOL[S.freq]*1000*1.5;if(how==="reg"||how==="win"){burstAt(meHead(),"🎉",5);}
  if(how==="reg"||how==="ran2"||how==="win")m.gone=.01;barDirty=true;if(tgt===m)endT=now()+2600;}
function milestones(){const n=Object.keys(S.reg).length;const give=(k,t)=>{if(!S.titles[k]){S.titles[k]=1;save();title(t);}};
  if(n>=5)give("t5","관악 채집가");if(n>=10)give("t10","관악 몬스터 박사");if(n>=WILD.length){give("all","관악 도감 완성");try{G.badge("wild_all","관악 몬스터 도감 완성");}catch(e){}}
  if(Object.keys(S.shiny).length)give("shiny","반짝이는 관악");
  const fy=WILD.filter(w=>w.fairy),fn=fy.filter(w=>S.reg[w.id]).length;if(fn>=3)give("f3","요정의 친구");if(fn>=fy.length){give("fall","관악 요정 박사");try{G.badge("wild_fairy","관악의 요정을 모두 만났다");}catch(e){}}}
function flash(){const f=$("wl-flash");if(!f)return;f.style.animation="none";void f.offsetWidth;f.style.animation="";}

/* ── 버튼 줄: 화면 아래 가운데, 전체 화면을 가리지 않는다 ── */
let curBtns=[],lastShow=null,barT=0;
function buttons(m){if(!m||m.st==="leave")return [];const w=m.w;
  if(QZ&&QZ.m===m)return QZ.ord.map((j,i)=>["q"+i,w.quiz[1][j],"",String(i+1)]).concat([["back","나중에","","Esc","sm"]]);
  if(w.peace)return [[0,"눈 천천히 깜빡이기","인사","1"],[6,"📸 촬영",Math.round(chance(m)*100)+"%","5","cam"],[5,"살펴보기","","","sm"],[7,"물러나기","Esc","","sm"]];
  if(m.st==="down")return [[6,"📸 도감 등록",Math.round(chance(m)*100)+"%","5","cam"],[8,"보내 주기","","","sm"]];
  const L=skills(),tag=k=>KN[k]+(m.known?(k===w.weak?", 약점!":k===w.res?", 잘 안 통함":""):"");
  const out=[[0,L[0].n,tag("INT"),"1"],[1,L[1].n,tag("CHA"),"2"],[2,L[2].n,tag("STA"),"3"],[3,"✦ "+L[3].n,m.sigUsed?"이미 썼다":L[3].t.split(".")[0],"4"],[6,"📸",Math.round(chance(m)*100)+"%","5","cam"]];
  out.push(w.quiz&&!m.quizzed?[9,"🔮 수수께끼","","","sm"]:[5,"살펴보기","","","sm"]);out.push([7,"물러나기","Esc","","sm"]);return out;}
function bar(){let b=$("wl-bar");if(!b){b=document.createElement("div");b.id="wl-bar";b.hidden=true;b.setAttribute("aria-label","관악 몬스터");
    b.innerHTML=`<div class="wr-top"><b id="wl-bn"></b><small id="wl-bt"></small><span class="wr-my">내 기세 <span class="wr-hp"><i id="wl-bmy"></i></span><span id="wl-bmyn"></span></span></div><div class="wr-log" id="wl-blog" aria-live="polite"></div><div class="wr-btns" id="wl-bbtn"></div>`;
    b.addEventListener("pointerdown",e=>e.stopPropagation());b.addEventListener("touchstart",e=>e.stopPropagation(),{passive:true});document.body.appendChild(b);}return b;}
function barStep(){const m=tgt&&mons.includes(tgt)?tgt:null;const show=!!m&&m.st!=="leave"||now()<endT;
  if(show!==lastShow){lastShow=show;bar().hidden=!show;const lt=$("langToggle");if(lt)lt.style.visibility=show?"hidden":"";if(show)barDirty=true;}if(!show)return;
  if(barDirty){barDirty=false;logDirty=true;const box=$("wl-bbtn");box.innerHTML="";curBtns=buttons(m);
    if(m){$("wl-bn").textContent=(m.shiny?"✨ ":"")+m.w.e+" "+m.w.n;$("wl-bt").textContent=tierOf(m.w)+(m.w.peace?"":" Lv "+m.flv)+(m.st==="down"?", 기세 꺾임":"");}
    for(const b of curBtns){const bt=document.createElement("button");bt.type="button";if(b[4])bt.className=b[4];bt.dataset.i=b[0];
      bt.innerHTML=`${b[3]?`<kbd>${E(b[3])}</kbd>`:""}${E(b[1])}${b[2]?`<small>${E(b[2])}</small>`:""}<i></i>`;bt.onclick=ev=>{ev.preventDefault();act(b[0]);};box.appendChild(bt);}}
  if(logDirty){logDirty=false;$("wl-blog").innerHTML=LOG.map((l,i)=>`<p${i<LOG.length-1?' class="old"':""}>${E(l)}</p>`).join("");}
  if(--barT>0)return;barT=4;const r=ME.php/ME.pmax,my=$("wl-bmy");my.style.width=(clamp(r,0,1)*100)+"%";my.style.background=r>.5?"#5fb8ff":r>.22?"#e2b23a":"#dd5a4a";$("wl-bmyn").textContent=Math.max(0,Math.ceil(ME.php))+"/"+ME.pmax;
  for(const bt of $("wl-bbtn").children){const i=bt.dataset.i;const tot={0:1.5,1:1.5,2:2.4,6:1.5}[i];const left=tot&&!nocd?Math.max(0,(CD[i]||0)-now())/1000:0;bt.querySelector("i").style.height=tot?Math.min(100,left/tot*100)+"%":"0";
    if(i==="3")bt.disabled=!!(m&&m.sigUsed);}}
function act(i,m){m=m||tgt;if(!m||m.st==="leave")return false;if(typeof i==="string"&&i[0]==="q")return answer(+i.slice(1));if(i==="back"){QZ=null;barDirty=true;return true;}
  i=+i;if(i===7)return flee(m);if(i===8)return letgo(m);if(dist(m)>RANGE){say("조금 더 가까이 가야 한다");return false;}if(m.st==="idle")engage(m);
  if(i===5)return look(m);if(i===6)return snap(m);if(i===9)return quiz(m);
  if(m.w.peace)return i===0?blink(m):false;if(m.st==="down")return false;
  const ok=i===3?signature(m):attack(m,i);barDirty=true;return ok;}
function auto(){const m=tgt;if(!m||m.st==="leave")return false;if(QZ)return false;if(m.w.peace)return act(0);if(m.st==="down")return act(6);
  const w=m.w,sc=i=>(m.known&&KS[i]===w.weak?100:0)-(m.known&&KS[i]===w.res?50:0)+stat(KS[i]);const order=[0,1,2].sort((a,b)=>sc(b)-sc(a));for(const i of order)if(ready(i))return act(i);return false;}

/* ── 조우 판정과 매 프레임 ── */
const STEP=100,PROB=[0,.045,.09],COOL=[1e9,180,90];// 2026-11-29 사용자 요청으로 살짝 올림(전에는 3%, 7%와 240초, 110초)
let walk=0,lx=null,lz=null,cd=performance.now()+90000,forceRoll=false;
const busy=()=>{const P=G.P;try{if(!window.__rpg.started)return true;}catch(e){return true;}return !!(P.inside||P.riding||(G.SM&&G.SM.on)||(window.QuestNav&&QuestNav.auto));};
const vis=el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=="hidden";
function uiWhy(){const c=$("card");if(c&&!c.hidden)return "card";if(window.GameMenu&&GameMenu.isOpen)return "menu";try{if(window.Custom&&(typeof Custom.isOpen==="function"?Custom.isOpen():Custom.isOpen))return "custom";}catch(e){}
  if(document.body.classList.contains("ui-map")||document.querySelector("#ui-map:not([hidden])"))return "map";if(dexOpen())return "dex";try{if(X._.W.inFight)return "fight";}catch(e){}return "";}
let uiT=0,uiV=false;const uiOpen=()=>{const t=now();if(t-uiT>200){uiT=t;uiV=!!uiWhy();}return uiV;};
function calm(){if(busy()||uiOpen()||G.speed<=0)return false;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return false;return true;}
function roll(){const p=S.n===0?.2:PROB[S.freq];if(rr()>=p)return false;const w=pickWild();cd=now()+COOL[S.freq]*1000;const m=spawn(w);if(!m)return false;
  if(w.tier===1&&!w.peace&&!w.fairy&&rr()<.2){const w2=pickWild();if(w2&&w2.tier===1&&!w2.peace&&w2.id!==w.id)spawn(w2);}return true;}
function rollStep(){const P=G.P;if(lx===null||P.inside||P.riding){lx=P.x;lz=P.z;return;}
  const d=Math.hypot(P.x-lx,P.z-lz);lx=P.x;lz=P.z;if(d<=0||d>40)return;walk+=d;
  if(walk<STEP)return;walk-=STEP;if(AUTO_OFF&&!forceRoll||!S.freq||now()<cd||mons.length>=MAXN||mons.some(m=>m.st==="fight")||!calm())return;roll();}
function target(){let best=null,bd=1e9;for(const m of mons){if(m.st==="leave")continue;const d=dist(m);if(d<bd&&(d<=RANGE||m===tgt&&d<=FLEE)){bd=d;best=m;}}return best;}
function frame(rdt){if(!G||!T)return;const dt=Math.min(.1,Math.max(0,rdt||.016));rollStep();if(!mons.length&&!FX.length&&now()>endT){if(lastShow)barStep();return;}
  const P=G.P,paused=G.speed<=0||uiOpen(),gone=busy(),t=now();ME.pmax=pmaxOf();if(!mons.some(m=>m.st==="fight"))ME.php=Math.min(ME.pmax,ME.php+dt*4);
  for(const m of mons.slice()){if(gone&&m.st!=="leave")finish(m,"ran2");const d=dist(m);let moving=false;
    if(m.st==="leave"){animFoe(m,dt);place(m);if((m.gone||0)>=1||t-(m.leftAt||(m.leftAt=t))>1600)disposeMon(m);continue;}
    if(!paused){
      if(m.st==="idle"){if(d<=ENG)engage(m);else{m.wt=(m.wt||0)-dt;if(m.wt<=0){m.wt=2+rr()*3;const a=rr()*6.28,r=rr()*4;m.tx=m.hx+Math.sin(a)*r;m.tz=m.hz+Math.cos(a)*r;}
          const dx=(m.tx??m.x)-m.x,dz=(m.tz??m.z)-m.z,L=Math.hypot(dx,dz);if(L>.3){const s=Math.min(L,1.1*dt),nx=m.x+dx/L*s,nz=m.z+dz/L*s;if(!G.buildingAt(nx,nz,.8)){m.x=nx;m.z=nz;}m.yaw=Math.atan2(dx,dz);moving=true;}
          if(t-m.born>(m.w.peace?110e3:80e3)||d>70)finish(m,"ran2");}}
      else if(m.st==="fight"){m.yaw=Math.atan2(P.x-m.x,P.z-m.z);if(d>FLEE){S.flee++;save();say("멀어졌다. 겨루기는 여기까지.");finish(m,"flee");continue;}
        if(!m.w.peace){let mv=0;if(d>7)mv=2.4;else if(d<4)mv=-1.5;if(mv&&!m.tele){const s=mv*dt,nx=m.x+(P.x-m.x)/d*s,nz=m.z+(P.z-m.z)/d*s;if(!G.buildingAt(nx,nz,.8)){m.x=nx;m.z=nz;moving=true;}}
          if(m.tele){const k=Math.min(1,(t-m.tele.t0)/m.tele.dur);m.teleG.userData.fill.scale.setScalar(Math.max(.01,k));if(k>=1){foeHit(m);m.nextAtk=t+(m.hp/m.max<.35?2300:3000)+rr()*900;}}
          else if(t>=m.nextAtk)foeStart(m);
          m.qt-=dt;if(m.qt<=0){m.qt=5+rr()*4;const q=QUIP[m.w.id];if(m.hp/m.max<.3&&rr()<.5)burstAt(foeHead(m),"💦",3);else if(q&&!m.tele)popAt(foeHead(m),pk(q),"#fff",1);}}
        else if(t-m.born>120e3)finish(m,"ran2");}
      else if(m.st==="down"){m.yaw+=dt*.5;if(d>FLEE||t-m.downAt>15000){say(`${josa(m.w,"은/는")} 꾸벅 인사하고 물러갔다.`);finish(m,"win");continue;}}}
    if(m.st==="idle"&&!paused){m.qt-=dt;if(m.qt<=0&&d<30){m.qt=6+rr()*5;const q=QUIP[m.w.id];if(q)popAt(foeHead(m),pk(q),"#fff",1);}}
    if(moving&&m.drop<=0)m.drop=0;animFoe(m,dt);place(m);if(m.shiny&&rr()<dt*1.5)burstAt(foeHead(m),"✨",1);}
  fxTick(dt);const nt=target();if(nt!==tgt&&(nt||now()>endT)){tgt=nt;barDirty=true;if(QZ&&QZ.m!==nt)QZ=null;}barStep();}

/* ── 화면: 버튼 줄, 📸 번쩍, 도감 ── */
function css(){if($("wl-css"))return;const s=document.createElement("style");s.id="wl-css";s.textContent=`
#wl-bar{position:fixed;left:50%;bottom:calc(72px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:30;width:min(640px,66vw);padding:8px 10px 10px;border-radius:14px;background:rgba(20,29,37,.88);color:#f3ecd9;font-size:13px;box-shadow:0 4px 16px rgba(0,0,0,.3);font-family:var(--body,system-ui,sans-serif)}
#wl-bar[hidden]{display:none}
#wl-bar .wr-top{display:flex;align-items:center;gap:8px;margin-bottom:6px}#wl-bar .wr-top b{font-size:15px}#wl-bar .wr-top small{color:#ffd23f}
#wl-bar .wr-my{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:12px;white-space:nowrap}
#wl-bar .wr-hp{width:110px;height:8px;border-radius:4px;background:#3a4652;overflow:hidden}#wl-bar .wr-hp i{display:block;height:100%;background:#5fb8ff;transition:width .2s}
#wl-bar .wr-log{min-height:34px;line-height:1.35;margin-bottom:6px;color:#dfe7ea}#wl-bar .wr-log p{margin:0}#wl-bar .wr-log p.old{color:#8fa0a8;font-size:12px}
#wl-bar .wr-btns{display:flex;gap:6px;flex-wrap:wrap}
#wl-bar .wr-btns button{position:relative;flex:1 1 0;min-width:64px;min-height:46px;padding:5px 4px;border:0;border-radius:10px;background:#fffdf6;color:#1c2a30;font:inherit;font-size:13px;line-height:1.2;cursor:pointer;overflow:hidden;touch-action:manipulation}
#wl-bar .wr-btns button small{display:block;font-size:10.5px;color:#6b7b82}
#wl-bar .wr-btns button kbd{position:absolute;left:4px;top:3px;font-size:9.5px;color:#9aa6ab;font-family:inherit}
#wl-bar .wr-btns button i{position:absolute;left:0;right:0;bottom:0;height:0;background:rgba(30,40,50,.45);pointer-events:none}
#wl-bar .wr-btns button:disabled{opacity:.5;cursor:default}#wl-bar .wr-btns button.cam{background:#ffe9a8}#wl-bar .wr-btns button.sm{flex:0 0 auto;min-width:56px;background:#dfe6e9}
#wl-flash{position:fixed;inset:0;z-index:31;pointer-events:none;background:#fff;opacity:0;animation:wlfl .35s ease-out}
@keyframes wlfl{0%{opacity:.75}100%{opacity:0}}
body.touch #wl-bar{width:min(560px,94vw);bottom:calc(158px + env(safe-area-inset-bottom,0px));padding:6px 8px 8px}
body.touch #wl-bar .wr-btns button{min-height:52px}
@media (max-width:760px){#wl-bar{width:94vw}#wl-bar .wr-log{min-height:30px;font-size:12px}#wl-bar .wr-hp{width:70px}}
.wl-ent.fy.reg{box-shadow:inset 0 0 0 2px #b05fc0;background:#fbf2ff}.wl-ent .tale{margin-top:4px;padding-top:4px;border-top:1px dashed #d9c3e6;color:#6b3a80}
#wl-dex{position:fixed;inset:0;z-index:8990;display:grid;place-items:center;background:#0b1217b0;font-family:var(--body,system-ui,sans-serif)}
#wl-dex[hidden]{display:none}
.wl-book{width:min(760px,94vw);max-height:88vh;overflow:auto;padding:16px 18px;border-radius:14px;background:#fbf9f1;color:#1d2730;box-shadow:0 0 0 3px #2c3b46,0 18px 40px #0008}
.wl-book h3{margin:0 0 2px;font-size:20px}.wl-book .sub{font-size:13px;color:#5b6b76;margin-bottom:10px}
.wl-book .x{float:right;border:0;background:#2c3b46;color:#fff;border-radius:8px;padding:5px 10px;font:inherit;cursor:pointer}
.wl-freq{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:8px 0 12px;font-size:13px}
.wl-freq button{font:inherit;font-size:13px;padding:4px 12px;border-radius:14px;border:0;box-shadow:inset 0 0 0 2px #8fa3b0;background:#fff;color:#1d2730;cursor:pointer}
.wl-freq button.on{background:#2c3b46;color:#fff;box-shadow:none}
.wl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.wl-ent{padding:9px 10px;border-radius:10px;background:#fff;box-shadow:inset 0 0 0 2px #d9dccf;font-size:12.5px;line-height:1.5}
.wl-ent.reg{box-shadow:inset 0 0 0 2px #4caf6a}.wl-ent.t3.reg{box-shadow:inset 0 0 0 2px #b8860b;background:#fffbe9}
.wl-ent .hd{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700}.wl-ent .hd span{font-size:26px}
.wl-ent.no .hd span{filter:grayscale(1) brightness(0);opacity:.35}
.wl-ent .tg{font-size:10.5px;color:#5b6b76;font-weight:500}.wl-ent .fact{margin-top:4px;padding-top:4px;border-top:1px dashed #cfd3c6;color:#3d5a80}`;document.head.appendChild(s);
  if(!$("wl-flash")){const f=document.createElement("div");f.id="wl-flash";f.style.animation="none";document.body.appendChild(f);}}

/* ── 도감 ── */
function openDex(){css();let d=$("wl-dex");if(!d){d=document.createElement("div");d.id="wl-dex";document.body.appendChild(d);d.addEventListener("click",e=>{if(e.target===d)closeDex();});}
  const reg=Object.keys(S.reg).length,seen=Object.keys(S.seen).length;
  const ent=w=>{const r=S.reg[w.id],s=S.seen[w.id];
    if(!s)return `<div class="wl-ent no t${w.tier}"><div class="hd"><span>${w.e}</span>???</div><div class="tg">${tierOf(w)}, 서식지: ${E(w.hint)}</div></div>`;
    return `<div class="wl-ent t${w.tier}${w.fairy?" fy":""}${r?" reg":""}"><div class="hd"><span>${w.e}</span>${E(w.n)}${S.shiny[w.id]?" ✨":""}</div>
     <div class="tg">${tierOf(w)}, 만남 ${s}회, ${r?"등록 완료":"미등록"}, ${E(w.hint)}</div>
     ${r?`<div>${E(w.d)}</div>${w.peace?"":`<div class="tg">약점 ${KN[w.weak]}, 내성 ${KN[w.res]}</div>`}${w.fact?`<div class="fact">${E(w.fact)}</div>`:""}${w.tale?`<div class="tale">${E(w.tale)}</div>`:""}`:`<div class="tg">📸 도감에 등록하면 설명이 열린다.</div>`}</div>`;};
  d.innerHTML=`<div class="wl-book" role="dialog" aria-label="관악 몬스터 도감"><button type="button" class="x" id="wl-x">닫기 (Y)</button>
   <h3>🌿 관악 몬스터 도감</h3><div class="sub">등록 ${reg} / ${WILD.length}, 요정 ${WILD.filter(w=>w.fairy&&S.reg[w.id]).length} / ${WILD.filter(w=>w.fairy).length}, 만난 종류 ${seen}, ${S.win}승 ${S.lose}패, 도망 ${S.flee}회</div>
   <div class="wl-freq">나오는 빈도 ${[[2,"가끔"],[1,"드물게"],[0,"끔"]].map(([v,l])=>`<button type="button" data-f="${v}" class="${S.freq===v?"on":""}">${l}</button>`).join("")}
    <span class="tg" style="color:#5b6b76">걷다 보면 아주 가끔 길가에 나타난다. 다가가 겨루고, 멀어지면 끝. 져도 잃는 건 체력 5뿐.</span></div>
   <div class="wl-grid">${WILD.map(ent).join("")}</div></div>`;
  d.hidden=false;$("wl-x").onclick=closeDex;d.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{S.freq=+b.dataset.f;save();cd=performance.now()+COOL[S.freq]*500;openDex();});}
function closeDex(){const d=$("wl-dex");if(d)d.hidden=true;}
const dexOpen=()=>{const d=$("wl-dex");return !!d&&!d.hidden;};
// HUD 버튼은 첫 만남 뒤에만 생긴다(그 전에는 깜짝 요소)
function addBtn(){if($("wl-btn")||!S.n)return;const btns=document.querySelector("#hud .btns");if(!btns)return;
  const b=document.createElement("button");b.type="button";b.id="wl-btn";b.title="관악 몬스터 도감 (Y)";b.textContent="🌿";b.onclick=()=>dexOpen()?closeDex():openDex();btns.appendChild(b);}

// 게임 메뉴(Tab) 캐릭터 탭에도 도감 버튼(휴대폰용)
function addMenu(){const GM=window.GameMenu;if(GM&&GM.render&&GM.render.char&&!GM._wild){GM._wild=true;const c0=GM.render.char;GM.render.char=body=>{c0(body);try{if(!S.n)return;const d=document.createElement("div");d.className="gm-sec";
      d.innerHTML=`<h3>관악 몬스터</h3><p>도감 ${Object.keys(S.reg).length}/${WILD.length}, ${S.win}승</p>`;const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-wild";b.innerHTML="🌿 도감 열기 <small>만난 몬스터, 나오는 빈도</small>";b.onclick=()=>{try{GM.close();}catch(e){}openDex();};d.appendChild(b);body.appendChild(d);}catch(e){}};}
  else if(!(GM&&GM._wild))setTimeout(addMenu,700);}

/* ── 키: 겨루는 몬스터가 있을 때만 1~5, E, Esc를 먼저 받는다(아니면 E는 본체의 말 걸기). 몬스터를 클릭해도 기술 ── */
addEventListener("keydown",e=>{
  if(!G||(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))||e.ctrlKey||e.metaKey||e.altKey)return;
  if(dexOpen()){if(e.key==="Escape"||e.key.toLowerCase()==="y"||e.key==="ㅛ"){closeDex();e.stopImmediatePropagation();e.preventDefault();}return;}
  const k=e.key.toLowerCase();
  if(tgt&&mons.includes(tgt)&&tgt.st!=="leave"&&!uiOpen()&&dist(tgt)<=FLEE){let used=true;
    if(/^[1-5]$/.test(e.key)){const b=curBtns.find(b=>b[3]===e.key);if(b){if(!e.repeat)act(b[0]);}else used=false;}
    else if(k==="e"||k==="ㄷ"){if(dist(tgt)<=RANGE){if(!e.repeat)auto();}else used=false;}
    else if(e.key==="Escape"){if(QZ){QZ=null;barDirty=true;}else flee(tgt);}else used=false;
    if(used){e.stopImmediatePropagation();e.preventDefault();return;}}
  if(e.repeat)return;
  if((k==="y"||e.key==="ㅛ")&&!(G.SM&&G.SM.on)&&S.n&&!uiOpen())openDex();
},true);
function onClick(e){const m=tgt;if(!m||m.st==="leave"||!G.camera)return;try{const v=foeHead(m).project(G.camera);const r=G.renderer.domElement.getBoundingClientRect();
    const sx=(v.x+1)/2*r.width+r.left,sy=(1-v.y)/2*r.height+r.top;if(v.z<1&&Math.hypot(e.clientX-sx,e.clientY-sy)<Math.max(60,140/Math.max(1,dist(m)/8)))auto();}catch(err){}}

/* ── 고리 ── */
function wire(){X=window.RPGX;G=window.__g;
  if(!X||!G||!G.P||!G.BYDONG||!G.NODES||!G.NODES.length||!G.scene||!window.RPG||!window.RPG._){setTimeout(wire,150);return;}
  css();const bf=X.frame;X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame(a[0]);}catch(e){console.warn("[wild]",e);}return r;};
  try{G.renderer.domElement.addEventListener("click",onClick);}catch(e){}
  addBtn();addMenu();
  window.Wild=window.__wild={migrate,SK,skills,SP,QUIP,GIFT,MODEL,buildFoe,WILD,BY,pickWild,openDex,closeDex,spawn,act,auto,snap,look,flee,letgo,quiz,answer,chance,finish,roll,frame,
    get mons(){return mons;},get target(){return tgt;},get me(){return ME;},get S(){return S;},get fxCount(){return FX.length;},get why(){uiT=0;return [uiWhy(),G.speed,busy()];},
    force(id,opt){return spawn(BY[id]||pickWild(),Object.assign({near:true},opt));},
    set nocd(v){nocd=!!v;},set forceRoll(v){forceRoll=!!v;},set cooldown(ms){cd=performance.now()+ms;},get walk(){return walk;},set walk(v){walk=v;},
    clear(){for(const m of mons.slice())disposeMon(m);tgt=null;endT=0;QZ=null;fxClear();},
    reset(){S=S0();save();const b=$("wl-btn");b&&b.remove();}};}
wire();
})();
