/* 야생의 관악 (wild.js, window.Wild). explore.js 다음에 로드한다.
   캠퍼스를 걷다 보면 아주 가끔 "앗! 야생의 9시 수업이 튀어나왔다!" 하고 기싸움 화면으로 넘어간다.
   때려눕히는 게 아니라 '기세'를 꺾는 것이고, 기세가 꺾였을 때 📸를 누르면 도감에 실린다.
   - 귀찮지 않게: 야외에서 걸은 100m마다 3%(드물게), 7%(가끔), 실제 시간 4분, 110초 쿨다운, 도감(Y)에서 끌 수 있다.
     도망은 늘 성공(Esc), 대결 중 게임 시간 정지, 져도 체력 -5뿐, 한 판 3~5턴.
     건물 안, 셔틀, 카드/메뉴 열림, 정지, 부수기 모드, 자동 이동 중에는 나오지 않는다.
   - 상대는 사람이 아니다(제도, 상황, 사물, 작은 동물). 들개는 없다. 고양이와는 겨루지 않고, 먹이 선택지도 없다.
   - 조우, 턴제, 도감이라는 형식만 빌렸다. 다른 게임의 이름, 그림, 문구, 소리는 쓰지 않는다.
   - 상대 추가: WILD 배열에 한 줄 {id,n,e,tier,hp,atk,weak,res,hint,when(c),mv[],d,fact?}
   진행은 localStorage "gwanak-wild-v1"(서버 저장에 함께 실린다). 자동 테스트(webdriver)에서는 무작위 조우가 꺼져 있고 ?wild=on으로 켠다. */
(function(){
"use strict";
const KEY="gwanak-wild-v1";
const $=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let G=null,A=null,R=null,X=null;
const S=Object.assign({rate:"rare",met:false,dex:{},wins:0,runs:0,shiny:0},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
if(!S.dex||typeof S.dex!=="object")S.dex={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const Q=location.search;
const AUTO_OFF=/[?&]wild=off/.test(Q)||(navigator.webdriver&&!/[?&]wild=on/.test(Q));
let rnd=()=>Math.random();
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const pk=a=>a[Math.floor(rnd()*a.length)];
/* 받침에 따라 조사 고르기 */
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1);if(c<0xAC00||c>0xD7A3)return /[013678LMNR]$/i.test(w)?a:b;return (c-0xAC00)%28?a:b;};

/* ───────── 장소, 때 ───────── */
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const door=b=>b?(G.NODES[b.door]?[G.NODES[b.door][0],G.NODES[b.door][1]]:[b.c[0],b.c[1]]):null;
let PLACE={};
function buildPlaces(){const d=n=>{const b=G.BYDONG.get(n);return b?door(b):null;};
  PLACE={lib:door(G.LIB),su:door(G.SU),d301:d("301"),d302:d("302"),budle:G.BUDLE?cen(G.BUDLE.p):null,jaha:G.JAHA?cen(G.JAHA.p):null};}
function ctx(){const h=G.hourOf(),day=G.dayIdx();const gm=new Date(2026,2,2+day).getMonth()+1,rm=new Date().getMonth()+1;
  return {h,wd:day%7,mon:m=>m.includes(gm)||m.includes(rm),rain:!!(G.RAIN&&G.RAIN.visible),role:R.role,
    at:(k,r)=>{const c=PLACE[k];return !!c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<r;}};}

/* ───────── 명단 21종 ─────────
   tier 0 흔함, 1 드묾, 2 전설.  weak/res: logic(논리) charm(친화) grit(근성) */
const TIER=["흔함","드묾","전설"],TW=[10,2.2,0.45];
const KIND={logic:"논리",charm:"친화",grit:"근성"};
const WILD=[
 {id:"class9",n:"9시 수업",e:"⏰",tier:0,hp:38,atk:7,weak:"grit",res:"logic",hint:"아침에 나온다",when:c=>c.h>=7&&c.h<10.5,mv:["출석을 부른다","알람을 다섯 개 울린다","첫 장부터 판서를 시작한다"],d:"분명 수강신청 때는 할 수 있을 것 같았다."},
 {id:"team",n:"조별과제",e:"📎",tier:0,hp:40,atk:7,weak:"charm",res:"grit",hint:"낮이면 어디서나",when:c=>c.h>=9&&c.h<19,mv:["단체방이 조용해진다","'확인했습니다'만 남긴다","발표 전날 파일이 바뀐다"],d:"혼자 버틴다고 끝나지 않는다. 말을 걸어야 풀린다."},
 {id:"hill",n:"공대 오르막",e:"⛰️",tier:0,hp:44,atk:6,weak:"grit",res:"charm",hint:"301동, 302동 가는 길",when:c=>c.at("d301",330)||c.at("d302",330),mv:["경사가 조금 더 급해진다","계단이 한 층 더 나타난다","숨이 차오른다"],d:"웃어 줘도 낮아지지 않는다. 그냥 올라가야 한다.",fact:"301동은 '슈퍼 301'이라는 별명으로도 불린다."},
 {id:"monday",n:"월요일",e:"📅",tier:0,hp:36,atk:8,weak:"charm",res:"logic",hint:"월요일에만 나온다",when:c=>c.wd===0,mv:["주말의 기억을 지운다","일주일 치 일정을 펼친다","눈꺼풀을 무겁게 한다"],d:"왜 오는지 따져 봐야 소용없다. 같이 온 사람들과 버틴다."},
 {id:"retake",n:"재수강",e:"🔁",tier:0,hp:40,atk:7,weak:"logic",res:"grit",hint:"저녁부터 밤",when:c=>c.h>=17||c.h<1,mv:["지난 학기 성적표를 내민다","익숙한 강의계획서를 펼친다","'이번엔 다르다'를 속삭인다"],d:"버틴다고 사라지지 않는다. 왜 틀렸는지 알아야 끝난다."},
 {id:"kick",n:"방치된 킥보드",e:"🛴",tier:0,hp:34,atk:6,weak:"logic",res:"grit",hint:"어디서나",when:()=>true,mv:["길 한가운데에 눕는다","삐빅 소리를 낸다","인도를 반쯤 막는다"],d:"누가 두고 갔는지는 아무도 모른다. 세워 두는 자리는 따로 있다."},
 {id:"works",n:"오늘의 공사",e:"🚧",tier:0,hp:42,atk:7,weak:"logic",res:"grit",hint:"낮이면 어디서나",when:c=>c.h>=8&&c.h<18,mv:["우회로 안내판을 세운다","펜스를 한 칸 넓힌다","드릴 소리를 낸다"],d:"관악에는 늘 어딘가 공사 중인 곳이 있다. 안내판을 잘 읽으면 길이 보인다."},
 {id:"jacket",n:"주인 없는 과잠",e:"🧥",tier:0,hp:36,atk:6,weak:"charm",res:"logic",hint:"저녁, 중앙도서관, 학생회관 근처",when:c=>c.h>=17&&c.h<23.5&&(c.at("lib",260)||c.at("su",260)),mv:["의자에 걸린 채 버틴다","소매를 펄럭인다","학번을 숨긴다"],d:"열람실 의자에 며칠째 걸려 있다. 주인을 찾아 주고 싶어진다."},
 {id:"magpie",n:"까치",e:"🐦",tier:0,animal:true,hp:32,atk:6,weak:"charm",res:"grit",hint:"낮에 나온다",when:c=>c.h>=6&&c.h<18,mv:["고개를 갸웃한다","깍깍 운다","한 발짝 다가온다"],d:"눈을 먼저 피하는 쪽이 지는 눈싸움이다. 건드리지 않고 보기만 한다."},
 {id:"squirrel",n:"청설모",e:"🐿️",tier:0,animal:true,hp:34,atk:6,weak:"grit",res:"logic",hint:"버들골 근처, 등산객에게 자주",when:c=>c.at("budle",320)||c.role==="hiker",mv:["나무 뒤로 숨었다 나온다","꼬리를 세운다","빤히 쳐다본다"],d:"가만히 기다리면 먼저 다가온다. 먹을 것은 주지 않는다."},
 {id:"mosq",n:"버들골 모기",e:"🦟",tier:0,hp:30,atk:8,weak:"grit",res:"charm",hint:"6~9월 밤, 버들골, 자하연",when:c=>c.mon([6,7,8,9])&&(c.h>=19||c.h<5)&&(c.at("budle",300)||c.at("jaha",300)),mv:["귓가에서 앵 소리를 낸다","발목을 노린다","어둠 속으로 사라졌다 돌아온다"],d:"여름밤 버들골의 진짜 주인.",fact:"버들골 아래에는 큰비에 대비한 빗물 저류조가 있다."},
 {id:"reject",n:"리젝 메일",e:"📧",tier:1,hp:54,atk:10,weak:"grit",res:"charm",hint:"새벽에 나온다. 대학원생에게 자주",when:c=>c.h<6,w:c=>c.role==="grad"?3:1,mv:["'유감스럽게도'로 시작한다","리뷰어 2의 의견을 붙인다","새벽 알림을 울린다"],d:"좋게 말해도 결과는 같다. 다시 고쳐서 내는 수밖에 없다."},
 {id:"sduck",n:"선배 오리",e:"🦆",tier:1,animal:true,hp:48,atk:9,weak:"charm",res:"logic",hint:"자하연 물가",when:c=>c.at("jaha",120),mv:["학번을 묻는다","뒤뚱뒤뚱 앞을 막는다","꽥 하고 훈수를 둔다"],d:"자하연에서 가장 오래 지낸 분. 인사부터 드리면 길을 비켜 준다."},
 {id:"vend",n:"301동 자판기",e:"🥤",tier:1,hp:52,atk:9,weak:"grit",res:"charm",hint:"301동 근처",when:c=>c.at("d301",160),mv:["동전을 삼킨다","음료가 중간에 걸린다","'품절' 불을 켠다"],d:"사정해도 소용없다. 한 번 더 눌러 보는 끈기가 필요하다."},
 {id:"xbox",n:"엑박",e:"🎮",tier:1,hp:56,atk:9,weak:"logic",res:"grit",hint:"302동 근처",when:c=>c.at("d302",180),mv:["복도를 한 바퀴 더 돌린다","층수를 헷갈리게 한다","초록 불빛을 깜빡인다"],d:"302동의 별명. 안에서 길을 잃으면 구조를 생각해야 한다.",fact:"정문에서 302동까지 바로 가는 셔틀이 있다."},
 {id:"sugang",n:"수강신청 서버",e:"🖥️",tier:1,hp:58,atk:10,weak:"grit",res:"logic",hint:"오전 9시 전후",when:c=>c.h>=8.4&&c.h<9.6,mv:["대기 번호를 보여 준다","새로고침을 유도한다","'잠시 후 다시'를 띄운다"],d:"매크로는 통하지 않는다. 정직하게 기다리는 사람이 이긴다."},
 {id:"umb",n:"뒤집힌 우산",e:"☂️",tier:1,hp:46,atk:9,weak:"grit",res:"charm",hint:"비 오는 날",when:c=>c.rain,mv:["바람을 타고 뒤집힌다","살이 하나 빠진다","빗물을 튀긴다"],d:"관악의 바람 앞에서는 꽉 잡는 수밖에 없다."},
 {id:"cat",n:"캠퍼스 고양이",e:"🐈",tier:1,animal:true,cat:true,hp:1,atk:0,hint:"어디서나 아주 가끔",when:()=>true,w:()=>0.8,mv:[],d:"겨룰 수 없다. 이미 졌다. 눈을 천천히 깜빡이면 인사가 된다.",fact:"캠퍼스 고양이에게 사람 음식은 주지 않는다. 돌보는 분들이 정해진 사료를 챙긴다."},
 {id:"aplus",n:"A+",e:"💯",tier:2,hp:76,atk:11,weak:"grit",res:"logic",hint:"중앙도서관 근처",when:c=>c.at("lib",150),mv:["상대평가 곡선을 그린다","한 문제를 더 낸다","눈부시게 빛난다"],d:"머리로만은 잡히지 않는다. 끝까지 앉아 있던 사람에게 온다."},
 {id:"jong",n:"종강",e:"🎉",tier:2,flee:0.3,hp:70,atk:10,weak:"charm",res:"grit",hint:"어디서나. 금방 달아난다",when:()=>true,mv:["기말 과제를 하나 더 던진다","달력을 한 장 넘긴다","멀어지는 척한다"],d:"버틴다고 빨리 오지 않는다. 같이 기다리는 사람이 있으면 가까워진다."},
 {id:"snow",n:"첫눈",e:"❄️",tier:2,hp:72,atk:10,weak:"grit",res:"charm",hint:"11~12월",when:c=>c.mon([11,12]),mv:["소리 없이 쌓인다","오르막을 미끄럽게 한다","시야를 하얗게 덮는다"],d:"관악에 첫눈이 오면 다들 창밖을 본다. 언덕은 조심해서 내려간다."},
];
const byId=id=>WILD.find(w=>w.id===id);

/* ───────── 역할별 필살기(판당 1회) ───────── */
const SP={
 student:["벼락치기","big","큰 한 방. 대신 상대가 한 번 더 움직인다"],
 grad:["선행연구 검토","review","약점을 알아내 찌른다"],
 prof:["좋은 질문입니다","skip","상대의 다음 행동을 넘긴다"],
 staff:["담당자가 아닙니다","reflect","상대의 공격을 돌려보낸다"],
 hiker:["길 비켜 주기","yield","도감 등록 확률 +35%"],
 driver:["중간에 안 서요","pierce","내성을 무시하는 고정 피해"],
 cat:["냥냥펀치","multi","두세 번 연달아"],
 rider:["문 앞에 두고 갑니다","hitrun","치고 빠진다. 반격 없음"],
 guard:["아무것도 없습니다","wall","두 턴 동안 받는 기세 절반"],
 duck:["꽥","wildcard","세기가 그때그때 다르다"],
 cook:["한 국자 더","ladle","내 기세를 채운다"],
 exchange:["알아듣는 척","skip","상대의 다음 행동을 넘긴다"],
 gosi:["회독","reread","판이 길수록 세다"],
 alum:["그땐 그랬지","soften","상대의 힘을 빼놓는다"],
 visitor:["합격 기운 받기","yield","도감 등록 확률 +35%"],
 resident:["산책 루틴","wall","두 턴 동안 받는 기세 절반"],
 pungsu:["지맥 읽기","review","약점을 알아내 찌른다"],
 president:["총장 직인","pierce","내성을 무시하는 고정 피해"],
};
const ME={student:"🎒",grad:"🥼",prof:"👓",staff:"🗂️",hiker:"🥾",driver:"🚌",cat:"🐈‍⬛",rider:"🛵",guard:"🔦",duck:"🦆",cook:"🍚",exchange:"🌍",gosi:"📚",alum:"🎓",visitor:"🎫",resident:"🐕",pungsu:"🧭",president:"🏛️"};
const spOf=()=>SP[R.role]||SP.student;

/* ───────── 고르기 ───────── */
function candidates(c){const out=[];for(const w of WILD){let ok=false;try{ok=!!w.when(c);}catch(_){}if(!ok)continue;let wt=TW[w.tier];try{if(w.w)wt*=w.w(c);}catch(_){}out.push([w,wt]);}return out;}
function pick(c){const cs=candidates(c||ctx());if(!cs.length)return null;let t=cs.reduce((s,q)=>s+q[1],0),r=rnd()*t;for(const [w,wt] of cs){r-=wt;if(r<=0)return w;}return cs[cs.length-1][0];}

/* ───────── 조우 굴림 ───────── */
const RATE={some:[0.07,110e3],rare:[0.03,240e3],off:[0,0]};
let lastPos=null,walked=0,coolUntil=0,B=null;
const blocked=()=>!R||!R.started||AUTO_OFF&&!forceRoll||S.rate==="off"||!!B||G.P.inside||G.P.riding||!$("card").hidden||G.speed===0||(G.SM&&G.SM.on)
  ||(window.GameMenu&&GameMenu.isOpen)||(window.QuestNav&&QuestNav.auto)||(window.Custom&&Custom.isOpen&&Custom.isOpen())||(window.__ui&&__ui.mapOpen)||!!document.querySelector(".ui-ov:not([hidden]),.gm-ov:not([hidden]),#gm-title");
let forceRoll=false;
/* 굴릴 때만 보는 무거운 검사: 화면을 크게 가리는 다른 창(여행 수첩, 전설 도감, 로비 등)이 떠 있으면 미룬다 */
function bigPanel(){const W=innerWidth,H=innerHeight;for(const el of document.body.children){if(el.hidden||el.id==="c"||el.id==="loading"||el.id==="wildBox"||el.tagName==="SCRIPT"||el.tagName==="CANVAS"||el.tagName==="STYLE")continue;
    if(["hud","side","mini","joy","toasts","hint","smhud","weapons","runBtn","ui-minicap"].includes(el.id))continue;const cs=getComputedStyle(el);if(cs.position!=="fixed"||cs.display==="none"||cs.visibility==="hidden"||+cs.opacity===0)continue;
    const r=el.getBoundingClientRect();if(r.width*r.height>W*H*0.3)return true;}return false;}
function roll(){if(bigPanel())return false;const [p,cd]=RATE[S.rate]||RATE.rare;const chance=S.met?p:0.2;if(rnd()>=chance)return false;const w=pick();if(!w)return false;coolUntil=performance.now()+cd;start(w);return true;}
function frame(){if(!G||!R||B)return;const P=G.P;if(blocked()){lastPos=[P.x,P.z];return;}
  if(lastPos){const d=Math.hypot(P.x-lastPos[0],P.z-lastPos[1]);if(d<30)walked+=d;}lastPos=[P.x,P.z];
  if(walked<100)return;walked-=100;if(performance.now()<coolUntil)return;roll();}

/* ───────── 대결 ───────── */
const stat=k=>{try{return Math.min(15,X._.stat(k)||0);}catch(_){return 3;}};
const base=k=>k==="logic"?9+stat("INT")*1.3:k==="charm"?9+stat("CHA")*1.3:7+stat("STA")*0.9;
const say=(...l)=>{if(!B)return;B.log.push(...l.filter(Boolean));B.log=B.log.slice(-4);};
function start(w,opt){if(B||!G)return false;if(typeof w==="string")w=byId(w);if(!w)return false;opt=opt||{};
  const shiny=opt.shiny!=null?!!opt.shiny:rnd()<1/30;const myMax=Math.min(70,40+(R.lv||1)*2);
  B={w,hp:w.hp,max:w.hp,my:myMax,myMax,turn:0,wall:0,used:false,known:!!(S.dex[w.id]&&S.dex[w.id].caught),bonus:0,soft:1,trust:0,mode:"menu",shiny,log:[],prevSpeed:G.speed,over:false};
  try{if(G.speed>0)G.setSpeed(0);}catch(_){}
  try{for(const k in G.keys)G.keys[k]=false;}catch(_){}
  const first=!S.met;S.met=true;const d=S.dex[w.id]=S.dex[w.id]||{seen:0,caught:0,shiny:0};d.seen++;save();
  say(`앗! 야생의 ${shiny?"색이 다른 ":""}${w.n}${josa(w.n,"이","가")} 튀어나왔다!`,first?"기세를 꺾고 📸로 도감에 싣자. 도망은 언제나 성공한다(Esc).":"");
  build();render();addBtn();return true;}
function hit(kind,mul,pierce){const w=B.w;let d=(base(kind)+ri(0,4))*(mul||1);let tag="";
  if(!pierce){if(kind===w.weak){d*=1.6;tag=" 급소를 찔렀다!";B.known=true;}else if(kind===w.res){d*=0.6;tag=" 별로 통하지 않는다…";}}
  if(rnd()<0.05+stat("LUK")*0.015){d*=1.5;tag+=" 기세가 실렸다!";}
  d=Math.max(1,Math.round(d));B.hp=Math.max(0,B.hp-d);return [d,tag];}
function foeTurn(times){for(let i=0;i<(times||1);i++){if(!B||B.hp<=0||B.over)return;const w=B.w;
    if(w.flee&&rnd()<w.flee){say(`${w.n}${josa(w.n,"은","는")} 멀어져 버렸다…`);return finish("fled");}
    let d=Math.round((w.atk+ri(-1,3))*B.soft);if(B.wall>0){d=Math.ceil(d/2);}
    B.my=Math.max(0,B.my-d);say(`${w.n}${josa(w.n,"이","가")} ${pk(w.mv)}. 내 기세 -${d}`);
    if(B.my<=0){say("기세에서 밀렸다. 한 걸음 물러난다.");return finish("lost");}}
  if(B&&B.wall>0)B.wall--;}
function afterMe(noCounter,extra){if(!B||B.over)return;B.turn++;if(B.hp<=0){B.mode="down";say(`${B.w.n}의 기세가 꺾였다! 지금이 📸 찍을 때다.`);return render();}
  if(!noCounter)foeTurn(1+(extra||0));if(B&&!B.over){B.mode="menu";render();}}
const MOVES=[["논리로 반박","logic","지능"],["친한 척하기","charm","매력"],["근성으로 버티기","grit","체력, 다음 피해 절반"]];
function move(i){if(!B||B.over)return;if(i===3)return special();const [n,k]=MOVES[i];const [d,tag]=hit(k);if(k==="grit")B.wall=Math.max(B.wall,1);say(`${n}! 상대 기세 -${d}.${tag}`);afterMe();}
function special(){if(!B||B.over||B.used)return;B.used=true;const [n,t]=spOf();const w=B.w;const best=()=>["logic","charm","grit"].sort((a,b)=>base(b)-base(a))[0];
  if(t==="big"){const [d,tag]=hit(best(),2.2);say(`${n}! 상대 기세 -${d}.${tag}`,"몰아서 한 여파로 숨을 고른다.");return afterMe(false,1);}
  if(t==="review"){B.known=true;const [d,tag]=hit(w.weak,1);say(`${n}! 약점은 '${KIND[w.weak]}'. 상대 기세 -${d}.${tag}`);return afterMe();}
  if(t==="skip"){const [d,tag]=hit(R.role==="exchange"?"charm":"logic",1);say(`${n}! 상대 기세 -${d}.${tag}`,`${w.n}${josa(w.n,"은","는")} 잠깐 말문이 막혔다.`);return afterMe(true);}
  if(t==="reflect"){const d=Math.round(w.atk*1.6)+ri(0,3);B.hp=Math.max(0,B.hp-d);say(`${n}! 상대의 기세가 그대로 돌아갔다. 상대 기세 -${d}`);return afterMe(true);}
  if(t==="yield"){B.bonus+=0.35;say(`${n}! 마음이 누그러진 것 같다. (도감 등록 확률 +35%)`);return afterMe();}
  if(t==="pierce"){const d=22+ri(0,3);B.hp=Math.max(0,B.hp-d);say(`${n}! 상대 기세 -${d}. 내성도 소용없다.`);return afterMe();}
  if(t==="multi"){const k=ri(2,3);let tot=0;for(let j=0;j<k;j++){const d=7+ri(0,4);tot+=d;}B.hp=Math.max(0,B.hp-tot);say(`${n}! ${k}번 연달아. 상대 기세 -${tot}`);return afterMe();}
  if(t==="hitrun"){const [d,tag]=hit(best(),1.1);say(`${n}! 상대 기세 -${d}.${tag}`,"벌써 저만치 빠져 있다.");return afterMe(true);}
  if(t==="wall"){B.wall=2;const d=6+ri(0,3);B.hp=Math.max(0,B.hp-d);say(`${n}! 상대 기세 -${d}. 두 턴 동안 덜 흔들린다.`);return afterMe();}
  if(t==="wildcard"){const d=ri(4,34);B.hp=Math.max(0,B.hp-d);say(`${n}! ${d>24?"쩌렁쩌렁 울렸다":d<12?"목이 잠겼다":"제법 컸다"}. 상대 기세 -${d}`);return afterMe();}
  if(t==="ladle"){const h=18;B.my=Math.min(B.myMax,B.my+h);const d=8+ri(0,3);B.hp=Math.max(0,B.hp-d);say(`${n}! 든든해졌다. 내 기세 +${h}, 상대 기세 -${d}`);return afterMe();}
  if(t==="reread"){const d=10+B.turn*6+ri(0,3);B.hp=Math.max(0,B.hp-d);say(`${n}! ${B.turn+1}회독째. 상대 기세 -${d}`);return afterMe();}
  if(t==="soften"){B.soft=0.6;const d=8+ri(0,3);B.hp=Math.max(0,B.hp-d);say(`${n}! 상대가 맥이 풀렸다. 상대 기세 -${d}`);return afterMe();}
  afterMe();}
function chance(){if(!B)return 0;const w=B.w;let c;if(w.cat)c=0.3+B.trust*0.3;else c=0.18+0.68*(1-B.hp/B.max);c+=stat("LUK")*0.02+B.bonus;if(w.tier===2)c*=0.65;return Math.max(0.05,Math.min(0.97,c));}
function snap(){if(!B||B.over)return;const w=B.w;const ok=rnd()<chance();
  if(ok){const d=S.dex[w.id];const first=!d.caught;d.caught++;if(B.shiny){d.shiny=(d.shiny||0)+1;S.shiny++;}
    const xp=first?22+w.tier*14:6+w.tier*4;try{A.xp(xp,"야생의 관악");}catch(_){}
    say(`📸 찰칵! ${w.n}${josa(w.n,"이","가")} 도감에 실렸다.${first?" (첫 등록)":""} 경험치 +${xp}`,w.fact?"깨알 사실: "+w.fact:"");
    return finish("caught");}
  if(B.mode==="down"){say("📸 …흔들렸다. 그 사이에 가 버렸다.");return finish("won");}
  say("📸 …흔들렸다. 아직 기세가 살아 있다.");B.turn++;foeTurn(1);if(B&&!B.over){B.mode="menu";render();}}
function look(){if(!B||B.over)return;const w=B.w;const d=S.dex[w.id]||{};const know=B.known||d.seen>=3;
  say(w.d,w.cat?"겨루지 않는다. 먹을 것도 주지 않는다.":know?`약점은 '${KIND[w.weak]}', '${KIND[w.res]}'에는 잘 버틴다.`:"몇 번 더 마주치면 약점이 보일 것 같다.");if(know)B.known=true;render();}
function blink(){if(!B||B.over)return;B.trust=Math.min(2,B.trust+1);B.turn++;
  if(B.turn>=4&&rnd()<0.5){say("고양이는 하품을 하고 담장 너머로 가 버렸다.");return finish("fled");}
  say(pk(["눈을 천천히 깜빡였다. 고양이도 한 번 깜빡였다.","가만히 앉아 기다렸다. 꼬리 끝이 살짝 움직였다.","고양이가 이쪽을 한참 본다. 거리는 그대로 둔다."]));render();}
function flee(){if(!B||B.over)return;say("조용히 자리를 떴다.");finish("ran");}
function letgo(){if(!B||B.over)return;say(`${B.w.n}${josa(B.w.n,"을","를")} 보내 주었다.`);finish("won");}
function finish(how){if(!B||B.over)return;B.over=true;B.result=how;const w=B.w;
  if(how==="won"||how==="caught"){if(!w.cat&&B.hp<=0){S.wins++;const xp=10+w.tier*7;try{A.xp(xp,"야생의 관악");}catch(_){}say(`기싸움 승리! 경험치 +${xp}`);}}
  if(how==="lost"){try{G.P.st=Math.max(0,G.P.st-5);}catch(_){}say("체력 -5. 다친 데는 없다.");}
  if(how==="ran"){S.runs++;const [,cd]=RATE[S.rate]||RATE.rare;coolUntil=performance.now()+cd*1.5;}
  save();titles();B.mode="end";render();}
function close(){if(!B)return;const sp=B.prevSpeed;B=null;const el=$("wildBox");if(el)el.hidden=true;const lt=$("langToggle");if(lt)lt.style.visibility="";try{if(sp>0&&G.speed===0)G.setSpeed(sp);}catch(_){}lastPos=null;walked=0;try{G.markSide&&G.markSide();}catch(_){}}

/* ───────── 칭호 ───────── */
const caughtN=()=>WILD.filter(w=>S.dex[w.id]&&S.dex[w.id].caught).length;
const seenN=()=>WILD.filter(w=>S.dex[w.id]&&S.dex[w.id].seen).length;
function titles(){const n=caughtN();const give=(k,t)=>{S.tt=S.tt||[];if(S.tt.includes(k))return;S.tt.push(k);save();try{X._story.giveTitle(t);}catch(_){}};
  if(n>=5)give("c5","관악 채집가");if(n>=10)give("c10","야생의 관악인");if(n>=WILD.length)give("all","관악 도감 완성");if(S.shiny>0)give("shiny","색이 다른 관악");}

/* ───────── 화면 ───────── */
function css(){const c=document.createElement("style");c.textContent=`
#wildBox{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;font-family:inherit;color:#1c2a30;animation:wbIn .45s ease-out}
#wildBox[hidden]{display:none}
@keyframes wbIn{0%{opacity:0;filter:brightness(3)}40%{opacity:1;filter:brightness(2)}100%{filter:none}}
#wildBox .wb-stage{flex:1;position:relative;overflow:hidden;min-height:0}
#wildBox.day .wb-stage{background:linear-gradient(#bfe3f5 0%,#e8f5e4 55%,#a9d18e 56%,#8cc270 100%)}
#wildBox.dusk .wb-stage{background:linear-gradient(#f6b58a 0%,#f9dcc0 55%,#b9b07a 56%,#96955f 100%)}
#wildBox.night .wb-stage{background:linear-gradient(#14213a 0%,#2c3f63 55%,#31503f 56%,#263f33 100%)}
#wildBox .wb-info{position:absolute;min-width:190px;max-width:44%;padding:8px 12px;border-radius:12px;background:rgba(255,253,246,.94);box-shadow:0 2px 0 rgba(0,0,0,.18);font-size:14px}
#wildBox .wb-info b{font-size:16px}#wildBox .wb-info small{margin-left:6px;padding:1px 7px;border-radius:99px;background:#e6ecef;font-size:11px}
#wildBox .wb-info small.t1{background:#cfe4ff}#wildBox .wb-info small.t2{background:#ffe08a}
#wildBox .wb-bar{height:8px;margin-top:6px;border-radius:4px;background:#d5dde0;overflow:hidden}#wildBox .wb-bar i{display:block;height:100%;background:#49b36b;transition:width .25s}
#wildBox .wb-bar i.mid{background:#e2b23a}#wildBox .wb-bar i.low{background:#dd5a4a}
#wildBox .wb-fi{left:5%;top:8%}#wildBox .wb-mi{right:5%;bottom:8%}
#wildBox .wb-foe,#wildBox .wb-me{position:absolute;line-height:1;text-shadow:0 6px 0 rgba(0,0,0,.12)}
#wildBox .wb-foe{right:13%;top:10%;font-size:clamp(72px,17vh,150px);animation:wbBob 2.4s ease-in-out infinite}
#wildBox .wb-foe.shiny{filter:hue-rotate(150deg) saturate(1.6) drop-shadow(0 0 10px #fff6a0)}
#wildBox .wb-me{left:12%;bottom:4%;font-size:clamp(64px,15vh,130px)}
@keyframes wbBob{50%{transform:translateY(-8px)}}
#wildBox .wb-bottom{display:grid;grid-template-columns:1.25fr 1fr;gap:8px;padding:8px;background:#22313a}
#wildBox .wb-msg{min-height:104px;padding:10px 14px;border-radius:12px;background:#fffdf6;font-size:15px;line-height:1.5;overflow:auto}
#wildBox .wb-msg p{margin:0 0 2px}#wildBox .wb-msg p.old{color:#7c8a90}
#wildBox .wb-menu{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#wildBox .wb-menu button{padding:8px 6px;border:0;border-radius:10px;background:#fffdf6;color:#1c2a30;font:inherit;font-size:15px;cursor:pointer;text-align:left}
#wildBox .wb-menu button small{display:block;font-size:11px;color:#6b7b82}
#wildBox .wb-menu button kbd{margin-right:5px;padding:0 5px;border-radius:4px;background:#22313a;color:#fff;font-size:11px}
#wildBox .wb-menu button:hover:not(:disabled){background:#ffe9a8}#wildBox .wb-menu button:disabled{opacity:.45;cursor:default}
#wildBox .wb-menu button.wide{grid-column:1/-1;text-align:center}
.wdx{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:8px 0}
.wdx div{padding:6px 8px;border:1px solid var(--line,#ccc);border-radius:8px;font-size:13px}.wdx div.no{opacity:.55}.wdx div b{display:block}.wdx div i{font-style:normal;font-size:20px;margin-right:4px}
.wdx small{color:var(--muted,#777)}
#wdRate button.on{outline:2px solid var(--amber,#f0b33a)}
@media (max-width:760px){#wildBox .wb-bottom{grid-template-columns:1fr}#wildBox .wb-msg{min-height:74px;font-size:14px}#wildBox .wb-info{min-width:140px;font-size:12px}#wildBox .wb-foe{right:8%;top:22%}#wildBox .wb-me{left:6%;bottom:16%}}`;document.head.appendChild(c);}
function build(){let el=$("wildBox");if(!el){el=document.createElement("div");el.id="wildBox";el.className="ui-keep";el.setAttribute("role","dialog");el.setAttribute("aria-label","야생의 관악");
    el.innerHTML=`<div class="wb-stage"><div class="wb-info wb-fi"><b id="wbFn"></b><small id="wbFt"></small><div class="wb-bar"><i id="wbFh"></i></div></div><div class="wb-foe" id="wbFe"></div><div class="wb-me" id="wbMe"></div><div class="wb-info wb-mi"><b id="wbMn"></b><div class="wb-bar"><i id="wbMh"></i></div><span id="wbMt"></span></div></div><div class="wb-bottom"><div class="wb-msg" id="wbMsg" aria-live="polite"></div><div class="wb-menu" id="wbMenu"></div></div>`;document.body.appendChild(el);}
  const lt=$("langToggle");if(lt)lt.style.visibility="hidden"; // 오른쪽 아래 언어 버튼이 메뉴를 가리지 않게
  const h=G.hourOf();el.className="ui-keep "+(h>=6.5&&h<17?"day":h>=17&&h<19.5||h>=5&&h<6.5?"dusk":"night");el.hidden=false;
  el.style.animation="none";void el.offsetWidth;el.style.animation="";}
const barCls=r=>r>0.5?"":r>0.2?"mid":"low";
function buttons(){if(!B)return [];const w=B.w;
  if(B.mode==="end")return [["확인",close,"",true]];
  if(B.mode==="down")return [["📸 도감 등록",snap,Math.round(chance()*100)+"%"],["보내 준다",letgo,""]];
  if(B.mode==="moves"){const [sn,,sd]=spOf();return [...MOVES.map((m,i)=>[m[0],()=>move(i),m[2]]),["✦ "+sn,()=>move(3),B.used?"이미 썼다":sd,false,B.used]];}
  if(w.cat)return [["눈 천천히 깜빡이기",blink,"인사"],["📸 도감 등록",snap,Math.round(chance()*100)+"%"],["살펴본다",look,"턴을 쓰지 않는다"],["물러난다",flee,"Esc"]];
  return [["겨룬다",()=>{B.mode="moves";render();},"기세 싸움"],["📸 도감 등록",snap,Math.round(chance()*100)+"%"],["살펴본다",look,"턴을 쓰지 않는다"],["도망친다",flee,"항상 성공, Esc"]];}
let curBtns=[];
function render(){if(!B||!$("wildBox"))return;const w=B.w;$("wbFn").textContent=(B.shiny?"✨ ":"")+w.n;const ft=$("wbFt");ft.textContent=TIER[w.tier];ft.className="t"+w.tier;
  const fr=w.cat?1:B.hp/B.max;const fh=$("wbFh");fh.style.width=(fr*100)+"%";fh.className=barCls(fr);
  $("wbFe").textContent=w.e;$("wbFe").className="wb-foe"+(B.shiny?" shiny":"");$("wbMe").textContent=ME[R.role]||"🎒";
  let me="나";try{me=A.ROLES[R.role].name;}catch(_){}$("wbMn").textContent=me+" Lv "+(R.lv||1);const mr=B.my/B.myMax;const mh=$("wbMh");mh.style.width=(mr*100)+"%";mh.className=barCls(mr);
  $("wbMt").textContent=`기세 ${B.my}/${B.myMax}`+(B.wall>0?", 버티는 중":"");
  $("wbMsg").innerHTML=B.log.map((l,i)=>`<p${i<B.log.length-2?' class="old"':""}>${E(l)}</p>`).join("");$("wbMsg").scrollTop=1e6;
  const m=$("wbMenu");m.innerHTML="";curBtns=buttons();curBtns.forEach((b,i)=>{const el=document.createElement("button");el.type="button";if(b[3])el.className="wide";el.disabled=!!b[4];
    el.innerHTML=`<kbd>${i+1}</kbd>${E(b[0])}${b[2]?`<small>${E(b[2])}</small>`:""}`;el.onclick=()=>{if(!el.disabled)b[1]();};m.appendChild(el);});
  if(B.mode==="moves"){const bk=document.createElement("button");bk.type="button";bk.className="wide";bk.innerHTML="← 뒤로";bk.onclick=()=>{B.mode="menu";render();};m.appendChild(bk);}}
function choose(i){const b=curBtns[i];if(b&&!b[4])b[1]();}

/* ───────── 도감 ───────── */
function dex(){if(!G||B)return;const n=caughtN(),s=seenN();
  G.cardOpen("🌿 야생의 관악 도감",`등록 ${n}/${WILD.length}, 만남 ${s}, 승리 ${S.wins}`,
   `<p class="note">걷다 보면 아주 가끔 튀어나온다. 기세를 꺾고 📸를 누르면 여기에 실린다. 도망은 언제나 성공한다.</p>
    <div class="wdx">${WILD.map(w=>{const d=S.dex[w.id];if(!d||!d.seen)return `<div class="no"><b><i>❔</i>???</b><small>${TIER[w.tier]}, ${E(w.hint)}</small></div>`;
      return `<div${d.caught?"":' class="no"'}><b><i>${w.e}</i>${E(w.n)}${d.shiny?" ✨":""}</b><small>${TIER[w.tier]}, ${d.caught?"등록 "+d.caught+"회":"만남 "+d.seen+"회, 미등록"}</small>${d.caught?`<br><small>${E(w.d)}${w.cat?"":` 약점 ${KIND[w.weak]}.`}</small>`:""}</div>`;}).join("")}</div>
    <p id="wdRate">나오는 빈도: </p>`);
  const rp=$("wdRate");[["some","가끔"],["rare","드물게"],["off","끔"]].forEach(([k,t])=>{const b=document.createElement("button");b.type="button";b.textContent=t;b.dataset.k=k;if(S.rate===k)b.className="on";
    b.onclick=()=>{setRate(k);rp.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x.dataset.k===k));};rp.appendChild(b);rp.appendChild(document.createTextNode(" "));});
  G.act("닫기",G.closeCard,true);}
function setRate(k){if(!RATE[k])return;S.rate=k;save();try{G.toast(k==="off"?"야생의 관악: 이제 튀어나오지 않는다":"야생의 관악: "+(k==="some"?"가끔":"드물게")+" 나온다");}catch(_){}}
function addBtn(){if(!S.met)return;const btns=document.querySelector("#hud .btns");if(btns&&!$("wildBtn")){const b=document.createElement("button");b.type="button";b.id="wildBtn";b.textContent="🌿 도감";b.title="야생의 관악 도감 (Y)";b.onclick=()=>dex();btns.appendChild(b);}}
function addMenu(){const GM=window.GameMenu;if(GM&&GM.render&&GM.render.char&&!GM._wild){GM._wild=true;const c0=GM.render.char;GM.render.char=body=>{c0(body);try{if(!S.met)return;const d=document.createElement("div");d.className="gm-sec";
      d.innerHTML=`<h3>야생의 관악</h3><p>도감 ${caughtN()}/${WILD.length}, 승리 ${S.wins}</p>`;const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-wild";b.innerHTML="🌿 도감 열기 <small>만난 상대, 나오는 빈도</small>";b.onclick=()=>{try{GM.close();}catch(_){}dex();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("Wild menu",e);}};}
  else if(!(GM&&GM._wild))setTimeout(addMenu,700);}

/* ───────── 입력: 대결 중에는 다른 단축키가 먹지 않게 먼저 받는다 ───────── */
function onKey(e){const t=e.target;if(B){if(e.type==="keydown"&&!e.repeat){if(e.key==="Escape"){if(B.mode==="end")close();else if(B.mode==="moves"){B.mode="menu";render();}else if(B.mode==="down")letgo();else flee();}
      else if(/^[1-4]$/.test(e.key))choose(+e.key-1);else if((e.key==="Enter"||e.key===" ")&&B.mode==="end")close();}
    e.stopImmediatePropagation();if(e.key!=="F5"&&e.key!=="F12")e.preventDefault();return;}
  if(e.type!=="keydown"||e.repeat||!G||!R||!R.started)return;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.toLowerCase()==="y"&&$("card").hidden&&!(window.GameMenu&&GameMenu.isOpen))dex();}

function boot(){X=window.RPGX;G=window.__g;if(!X||!G||!window.RPG||!window.RPG._||!X._||!X._story||!G.NODES||!G.NODES.length){setTimeout(boot,150);return;}
  A=window.RPG._;R=window.__rpg;try{buildPlaces();}catch(e){console.warn("Wild places",e);}
  css();const bf=X.frame;X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("Wild frame",e);}return r;};
  addEventListener("keydown",onKey,true);addEventListener("keyup",e=>{if(B)e.stopImmediatePropagation();},true);
  addEventListener("beforeunload",save);addBtn();addMenu();
  window.Wild={S,WILD,SP,TIER,start,close,dex,setRate,pick,candidates,ctx,roll,frame,choose,move,special,snap,look,flee,blink,letgo,chance,caughtN,
    get battle(){return B},get blocked(){return blocked()},set rnd(f){rnd=f||(()=>Math.random())},set force(v){forceRoll=!!v},get cool(){return coolUntil},set cool(v){coolUntil=v},get walked(){return walked},set walked(v){walked=v}};}
boot();
})();
