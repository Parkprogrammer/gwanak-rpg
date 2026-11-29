/* 캐릭터 꾸미기 (custom.js) — 옷장을 열어 내 캐릭터의 피부, 머리, 옷, 신발, 모자, 얼굴, 목, 가방, 손에 든 것, 어깨 위 친구, 머리 위 효과, 키, 체형을 고른다. 옷장 칸 세 개에 차림을 넣어 둘 수 있다.
, 여는 법: V 키, 또는 게임 메뉴(Tab) 캐릭터 탭의 "👕 꾸미기" 버튼, 또는 Custom.open()
, 처음에: 역할 고르기 카드의 "먼저 캐릭터 꾸미기" 버튼, 그리고 새로 시작해 역할을 고른 직후 옷장이 한 번 저절로 열린다
, 본체는 건드리지 않는다. assets.js의 makePerson(kind,opt)에 값을 넘겨 플레이어 몸만 바꾼다(ASSETS.playerOpt 고리).
, 저장: localStorage "gwanak-custom-v1" (gwanak* 이므로 멀티플레이 서버 저장에 함께 실린다)
, 멀티: Custom.pub()이 짧은 look 객체를 돌려주고 net.js가 서버에 올린다. 다른 사람은 Custom.avatar(look)으로 같은 모습을 본다.
     서버(server/world.js sanitizeLook)는 #rrggbb 색과 짧은 영문 id만 받는다. 항목을 늘릴 때 id는 영문 소문자, 숫자 12자 이내로.
, 해금: 일부 항목은 레벨, 도감, 전설 진행으로 열린다(UNLOCK). 시험할 때는 주소에 ?custom=all
   외부 API: window.Custom = {S, open, close, toggle, apply, set(k,v), preset(id), random(), reset(), pub(), avatar(look), unlocked(id), OPTS, PRESETS} */
(function(){
"use strict";
const KEY="gwanak-custom-v1";
const ALL=/[?&]custom=all/.test(location.search);
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ── 고를 수 있는 것들 ── */
const SKIN=["#f5dcc4","#f1d2b3","#e8c09c","#d9a982","#c68e63","#a0704a","#7a5236"];
const HAIRC=["#1d1a18","#3a2a1e","#6b4a2e","#a8763e","#d8b56a","#b9b9b9","#f2f2f2","#8b1e2d","#e9776b","#4a6fd6","#5ec2b0","#7b2cbf"];
const CLOTH=["#ffffff","#e8ecf2","#1c2230","#3d3d46","#24324a","#3b5b8a","#9ad1ff","#2ec4b6","#5a8f4e","#b5e48c","#f2c94c","#ff9f1c","#ff6b6b","#e71d36","#6d1f2a","#ff8fc4","#cdb4db","#6c5ce7","#8c8170","#5c4a3a"];
const BOTC=["#2c2c33","#2f3e55","#3b5b8a","#4d6a9a","#5c5246","#c8b6a6","#3d3a33","#6d1f2a","#e8ecf2","#4a4e3c"];
const SHOEC=["#f5f5f5","#222222","#5b4636","#e71d36","#3b5b8a","#f2c94c"];
const ACCC=["#7a1f2a","#1f2a44","#222222","#f2f2f2","#2e5e4e","#3b4a6b","#e9776b","#f0b33a","#5ec2b0","#7b2cbf","#d9c7a0","#ff8fc4"];
const OPTS={
  hs:[["short","짧은 머리"],["messy","부스스"],["bob","단발"],["long","긴 머리"],["pony","묶은 머리"],["bun","똥머리"],["bald","민머리"]],
  fit:[["tee","티셔츠"],["hood","후드티"],["varsity","과잠"],["check","체크 셔츠"],["padding","롱패딩"],["track","트레이닝복"],["blazer","재킷과 넥타이"],["labcoat","실험복"],["vest","조끼"],["apron","앞치마"],["hikervest","등산 조끼"],["raincoat","우비"],["jersey","야구 유니폼"],["hanbok","개량 한복"]],
  bt:[["pants","긴 바지"],["shorts","반바지"],["jogger","줄무늬 바지"],["skirt","치마"],["longskirt","긴 치마"]],
  foot:[["shoes","운동화"],["boots","부츠"],["slipper","삼선 슬리퍼"]],
  hat:[["none","없음"],["cap","야구 모자"],["beanie","비니"],["bucket","벙거지"],["beret","베레모"],["sunhat","챙 모자"],["straw","밀짚모자"],["hikerhat","등산 모자"],["headphone","헤드폰"],["ribbon","리본"],["flower","꽃 한 송이"],["leaf","머리 위 나뭇잎"],["helmet","헬멧"],["hardhat","안전모"],["chefcap","조리모"],["bunny","토끼 귀"],["catears","고양이 귀"],["santa","산타 모자"],["gradcap","학사모"],["crown","왕관"]],
  face:[["none","없음"],["glasses","안경"],["roundglass","동그란 안경"],["sunglass","선글라스"],["mask","마스크"],["blush","볼 터치"],["smile","웃는 입"],["beard","수염"],["eyepatch","안대"]],
  neck:[["none","없음"],["scarf","목도리"],["necktie","넥타이"],["bowtie","나비넥타이"],["lanyard","출입증"],["camera","카메라"],["whistle","호루라기"],["medal","메달"]],
  back:[["none","없음"],["backpack","책가방"],["bag","크로스백"],["ecobag","에코백"],["bigpack","등산 배낭"],["tube","화구통"],["basket","대파 장바구니"],["guitar","기타"],["cello","첼로 가방"],["cape","망토"],["rocketpack","모형 로켓"],["wings","날개"]],
  hand:[["none","빈손"],["coffee","커피"],["tumbler","텀블러"],["book","전공책"],["folder","서류철"],["laptop","노트북"],["shopbag","쇼핑백"],["umbrella","우산"],["balloon","풍선"],["icecream","아이스크림"],["fishbread","붕어빵"],["ramen","컵라면"],["flowerpot","연구실 화분"],["handcam","캠코더"],["lightstick","응원봉"],["flag","깃발"],["poles","등산 스틱"],["bat","야구 방망이"],["megaphone","확성기"],["bouquet","꽃다발"]],
  pet:[["none","없음"],["petpigeon","비둘기"],["petsquirrel","청설모"],["petduck","자하연 오리"],["petcat","고양이"],["petrobot","배달 로봇"],["petcarp","잉어 Mk.II"],["pethaetae","꼬마 해태"]],
  fx:[["none","없음"],["fxnote","음표"],["fxheart","하트"],["fxstar","별"],["fxzzz","쿨쿨"],["fxq","물음표"],["fxbook","책 탑"],["fxfire","불기운"],["halo","천사 고리"]]
};
const CATS=Object.keys(OPTS);
/* 값 → makePerson의 extra 이름 (다른 것만 적는다) */
const EXTRA={short:[],tee:[],none:[],pants:[],shoes:[],blazer:["blazer","tie"],hikervest:["vest2"]};
const exOf=v=>v in EXTRA?EXTRA[v]:[v];

/* ── 해금 조건 ── */
const lv=()=>{try{return (window.__rpg&&__rpg.lv)||1;}catch(e){return 1;}};
const roleNow=()=>{try{return window.__rpg&&__rpg.role;}catch(e){return null;}};
const legend=id=>{try{return !!(window.Legends&&Legends.S.done[id]);}catch(e){return false;}};
const cats=()=>{try{return window.__g.P.dexC.size;}catch(e){return 0;}};
const done=()=>{try{return Object.keys(Legends.S.done).length;}catch(e){return 0;}};
const stamps=()=>{try{const t=window.Tour.S;return (t.stamps&&(t.stamps.size||Object.keys(t.stamps).length))||0;}catch(e){return 0;}};
const dexF=()=>{try{return window.__g.P.dexF.size;}catch(e){return 0;}};
const snupi=()=>{try{return Object.keys(JSON.parse(localStorage.getItem("gwanak-snupi-v1")||"{}").found||{}).length;}catch(e){return 0;}};
const month=()=>new Date().getMonth()+1;
const UNLOCK={
  gradcap:["레벨 10이 되면 열려요",()=>lv()>=10],
  bouquet:["레벨 15가 되면 열려요",()=>lv()>=15],
  wings:["레벨 20이 되면 열려요",()=>lv()>=20],
  halo:["레벨 20이 되면 열려요",()=>lv()>=20],
  crown:["전설을 10개 풀면 열려요",()=>done()>=10],
  cape:["전설을 5개 풀면 열려요",()=>done()>=5],
  fxfire:["전설 '불의 산, 관악'을 풀면 열려요",()=>legend("fire")],
  pethaetae:["전설 '불의 산, 관악'을 풀면 열려요",()=>legend("fire")],
  petcarp:["전설 '자하연 잉어 Mk.II'를 풀면 열려요",()=>legend("carp")],
  petduck:["자하연에서 선배 오리를 만나거나 레벨 3이 되면 열려요",()=>lv()>=3||(()=>{try{return Object.keys(Legends.S.seen).some(k=>k.indexOf("ap_duck")===0);}catch(e){return false;}})()],
  petcat:["고양이 도감을 3마리 채우면 열려요",()=>cats()>=3||roleNow()==="cat"],
  catears:["고양이 도감을 1마리 채우면 열려요",()=>cats()>=1||roleNow()==="cat"],
  petrobot:["138동에서 숨은 것을 하나 찾으면 열려요",()=>snupi()>=1],
  guitar:["전설 '물려받은 악기'를 풀면 열려요",()=>legend("sandpebble")],
  bat:["전설 '두 번째 승리'를 풀면 열려요",()=>legend("baseball2")],
  jersey:["전설 '두 번째 승리'를 풀면 열려요",()=>legend("baseball2")],
  rocketpack:["전설 '로켓 오배송 사건'을 풀면 열려요",()=>legend("rocketmix")],
  megaphone:["전설 '잃어버린 동아리 연감'을 풀면 열려요",()=>legend("clubyearbook")],
  medal:["여행 스탬프를 10개 모으면 열려요",()=>stamps()>=10],
  labcoat:["대학원생, 교수이거나 레벨 5가 되면 열려요",()=>lv()>=5||/grad|prof/.test(roleNow()||"")],
  flowerpot:["대학원생이거나 전설 '7대째 내려오는 연구실 화분'을 풀면 열려요",()=>roleNow()==="grad"||legend("labplant")],
  poles:["등산객이거나 레벨 3이 되면 열려요",()=>lv()>=3||roleNow()==="hiker"],
  hardhat:["교직원이거나 레벨 6이 되면 열려요",()=>lv()>=6||roleNow()==="staff"],
  helmet:["셔틀 기사이거나 레벨 4가 되면 열려요",()=>lv()>=4||roleNow()==="driver"],
  whistle:["교직원, 셔틀 기사이거나 레벨 5가 되면 열려요",()=>lv()>=5||/staff|driver/.test(roleNow()||"")],
  chefcap:["학식을 한 번 먹거나 레벨 4가 되면 열려요",()=>lv()>=4||dexF()>=1],
  ramen:["학식을 3가지 먹어 보면 열려요",()=>dexF()>=3],
  santa:["12월에만 열려요",()=>month()===12],
  fishbread:["11월부터 2월까지만 열려요",()=>month()>=11||month()<=2],
  icecream:["6월부터 8월까지만 열려요",()=>month()>=6&&month()<=8]
};
const unlocked=id=>ALL||Custom.unlockAll||!UNLOCK[id]||!!UNLOCK[id][1]();

/* ── 프리셋 ── */
const PRESETS=[
  {id:"fresh",n:"과잠 새내기",d:"입학 첫 주",v:{hs:"short",fit:"varsity",top:"#24324a",bot:"#3b5b8a",shoe:"#f5f5f5",hat:"none",face:"none",back:"backpack",hand:"none",packc:"#222222"}},
  {id:"exam",n:"시험기간",d:"후드, 마스크, 텀블러",v:{hs:"messy",fit:"hood",top:"#3d3d46",bot:"#2c2c33",shoe:"#222222",hat:"headphone",face:"mask",back:"backpack",hand:"tumbler",accc:"#5ec2b0",packc:"#3b4a6b"}},
  {id:"lab",n:"연구실 지박령",d:"실험복과 커피",v:{hs:"messy",fit:"labcoat",top:"#6c5ce7",bot:"#2c2c33",shoe:"#5b4636",hat:"none",face:"glasses",back:"none",hand:"coffee"}},
  {id:"prof",n:"정년 보장",d:"재킷, 넥타이, 전공책",v:{hs:"short",hair:"#b9b9b9",fit:"blazer",top:"#1c2230",bot:"#2c2c33",shoe:"#222222",hat:"none",face:"glasses",back:"none",hand:"book"}},
  {id:"hiker",n:"주말 등산객",d:"원색일수록 고수",v:{hs:"short",fit:"hikervest",top:"#e71d36",bot:"#3d3a33",shoe:"#5b4636",hat:"hikerhat",hatc:"#d9c7a0",face:"sunglass",back:"bigpack",packc:"#2e5e4e",hand:"poles"}},
  {id:"busk",n:"버들골 버스킹",d:"비니와 기타",v:{hs:"long",fit:"tee",top:"#f2c94c",bot:"#2f3e55",shoe:"#f5f5f5",hat:"beanie",hatc:"#7a1f2a",face:"none",back:"guitar",hand:"none"}},
  {id:"grad",n:"학위수여식",d:"학사모와 꽃다발",v:{hs:"bob",fit:"blazer",top:"#1c2230",bot:"#2c2c33",shoe:"#222222",hat:"gradcap",face:"none",back:"none",hand:"bouquet"}},
  {id:"eng",n:"공대 오르막",d:"체크 셔츠와 슬리퍼",v:{hs:"messy",fit:"check",top:"#e71d36",bt:"shorts",bot:"#2c2c33",foot:"slipper",shoe:"#222222",face:"glasses",neck:"lanyard",back:"backpack",packc:"#222222",hand:"laptop"}},
  {id:"winter",n:"관악의 겨울",d:"롱패딩, 목도리, 붕어빵",v:{hs:"bob",fit:"padding",top:"#1c2230",bot:"#2c2c33",foot:"boots",shoe:"#222222",hat:"beanie",hatc:"#f2f2f2",neck:"scarf",accc:"#e9776b",hand:"fishbread"}},
  {id:"art",n:"미대 야작",d:"베레모와 화구통",v:{hs:"long",fit:"apron",top:"#ffffff",bt:"longskirt",bot:"#5c5246",hat:"beret",hatc:"#7a1f2a",face:"roundglass",back:"tube",hand:"coffee"}},
  {id:"fest",n:"축제 응원단",d:"응원봉과 음표",v:{hs:"pony",fit:"tee",top:"#f2c94c",bt:"skirt",bot:"#2f3e55",hat:"ribbon",accc:"#5ec2b0",face:"blush",hand:"lightstick",fx:"fxnote"}},
  {id:"rain",n:"장마철",d:"우비, 부츠, 우산",v:{hs:"short",fit:"raincoat",top:"#f2c94c",accc:"#f0b33a",bot:"#2f3e55",foot:"boots",shoe:"#e71d36",hand:"umbrella"}},
  {id:"ball",n:"두 번째 승리",d:"유니폼과 방망이",v:{hs:"short",fit:"jersey",top:"#24324a",bt:"jogger",bot:"#e8ecf2",hat:"cap",hatc:"#1f2a44",hand:"bat"}},
  {id:"cat",n:"자하연 집사",d:"고양이 귀와 에코백",v:{hs:"pony",fit:"hood",top:"#ff8fc4",bot:"#c8b6a6",shoe:"#f5f5f5",hat:"catears",hatc:"#222222",face:"none",back:"ecobag",hand:"none",pet:"petcat"}}
];

/* ── 상태 ── */
const S0=()=>({v:1,on:false,skin:SKIN[1],hair:HAIRC[0],hs:"short",fit:"tee",top:"#9ad1ff",bot:"#3b5b8a",shoe:"#f5f5f5",bt:"pants",foot:"shoes",hat:"none",hatc:"#7a1f2a",face:"none",neck:"none",back:"none",packc:"#3b4a6b",hand:"none",pet:"none",fx:"none",accc:"#e9776b",h:1,w:1,slots:[null,null,null],first:true,asked:false});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const valid=(k,v)=>OPTS[k]?OPTS[k].some(o=>o[0]===v):true;
const COLS=["skin","hair","top","bot","shoe","hatc","packc","accc"];
const hex=v=>typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v);

/* 상태 → makePerson 옵션. 잠긴 항목은 입지 않은 것으로 친다(남의 look에는 적용하지 않음) */
function toOpt(s,mine){
  const g=k=>{const v=valid(k,s[k])?s[k]:OPTS[k][0][0];return mine&&!unlocked(v)?OPTS[k][0][0]:v;};
  const extra=[].concat(...CATS.map(k=>exOf(g(k))));
  const o={extra};for(const k of ["skin","hair","top","bot","shoe","hatc","packc","accc"])if(hex(s[k]))o[k]=s[k];
  o.h=Math.max(0.85,Math.min(1.15,+s.h||1));o.w=Math.max(0.85,Math.min(1.2,+s.w||1));return o;}

/* ── 게임에 입히기 ── */
const A=()=>window.ASSETS;
function apply(){const a=A();if(!a||!a.setPlayerLook||!window.__g)return false;try{a.setPlayerLook(a.stats.player||"fresh");return true;}catch(e){return false;}}
function hook(){const a=A();if(!a)return false;a.playerOpt=()=>S.on?toOpt(S,true):null;return true;}
function pub(){if(!S.on)return null;const o={kind:"c"};for(const k of COLS.concat(CATS))o[k]=S[k];
  for(const k of CATS)if(!unlocked(o[k]))o[k]=OPTS[k][0][0];
  o.h=Math.round(S.h*100)/100;o.w=Math.round(S.w*100)/100;o.body=S.top;return o;}
function avatar(look){const a=A();if(!a||!a.makePerson||!look||look.kind!=="c")return null;
  const s=Object.assign(S0(),look);s.hat=typeof look.hat==="string"&&valid("hat",look.hat)?look.hat:"none";return a.makePerson("fresh",toOpt(s,false));}

/* ── 바꾸기 ── */
let dirty=false;
function changed(){S.on=true;dirty=true;save();apply();drawPreview();render();}
function set(k,v){if(!(k in S0()))return;if(OPTS[k]&&(!valid(k,v)||!unlocked(v)))return;if(k==="h")v=Math.max(0.85,Math.min(1.15,+v||1));if(k==="w")v=Math.max(0.85,Math.min(1.2,+v||1));if(k==="slots"||k==="v"||k==="on"||k==="first"||k==="asked")return;S[k]=v;changed();}
function preset(id){const p=PRESETS.find(x=>x.id===id);if(!p)return;for(const k of CATS)S[k]=OPTS[k][0][0];S.shoe="#f5f5f5";Object.assign(S,p.v);changed();}
/* 옷장 칸: 지금 차림을 세 벌까지 넣어 두고 꺼내 입는다 */
const snap=()=>{const o={};for(const k of COLS.concat(CATS,["h","w"]))o[k]=S[k];return o;};
function keep(i){if(i<0||i>2)return;S.slots[i]=snap();save();note=`옷장 ${i+1}번 칸에 넣었어요.`;render();}
function wear(i){const o=S.slots[i];if(!o){note=`옷장 ${i+1}번 칸은 비어 있어요.`;render();return;}for(const k of Object.keys(o))if(k in S0()&&k!=="slots")S[k]=o[k];note=`옷장 ${i+1}번 칸의 옷을 입었어요.`;changed();}
const count=open=>CATS.reduce((n,k)=>n+OPTS[k].filter(o=>o[0]!=="none"&&(!open||unlocked(o[0]))).length,0);
const pk=a=>a[Math.floor(Math.random()*a.length)];
function random(){S.skin=pk(SKIN);S.hair=pk(HAIRC);S.top=pk(CLOTH);S.bot=pk(BOTC);S.shoe=pk(SHOEC);S.hatc=pk(ACCC);S.packc=pk(ACCC);S.accc=pk(ACCC);
  for(const k of Object.keys(OPTS))S[k]=pk(OPTS[k].filter(o=>unlocked(o[0])))[0];S.h=Math.round((0.9+Math.random()*0.2)*100)/100;S.w=Math.round((0.92+Math.random()*0.2)*100)/100;changed();}
function reset(){const f=S.first,sl=S.slots,ak=S.asked;S=S0();S.first=f;S.slots=sl;S.asked=ak;S.on=false;dirty=true;save();apply();drawPreview();render();}

/* ── 화면 ── */
const css=`#cz{position:fixed;right:12px;top:12px;bottom:12px;width:min(360px,calc(100vw - 24px));z-index:60;display:flex;flex-direction:column;background:#1b2733f7;border:1px solid var(--line,#3a4b5c);border-radius:12px;color:var(--ink,#f3ecd9);box-shadow:0 10px 40px #0008;overflow:hidden}
#cz[hidden]{display:none}
#cz header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line,#3a4b5c)}
#cz header b{font-size:16px;flex:1}
#cz-prev{height:210px;flex:none;background:linear-gradient(#2a3b4a,#1b2733);position:relative;cursor:grab;touch-action:none}
#cz-prev canvas{width:100%;height:100%;display:block}
#cz-prev small{position:absolute;left:10px;bottom:6px;color:var(--muted,#a7b3bd);font-size:11px;pointer-events:none}
#cz-tabs{display:flex;gap:4px;padding:8px 10px 0;flex-wrap:wrap}
#cz-tabs button{flex:1;white-space:nowrap}
#cz-body{flex:1;overflow:auto;padding:10px 12px}
#cz-body h4{margin:10px 0 6px;font-size:12px;color:var(--muted,#a7b3bd);font-weight:500}
#cz-body h4:first-child{margin-top:0}
.cz-sw{display:flex;flex-wrap:wrap;gap:6px}
.cz-sw button{width:26px;height:26px;padding:0;border-radius:50%;border:2px solid #0005}
.cz-sw button.on{border-color:var(--amber,#f0b33a);box-shadow:0 0 0 2px var(--amber,#f0b33a)}
.cz-ch{display:flex;flex-wrap:wrap;gap:6px}
.cz-ch button.lock{opacity:.55}
.cz-pre{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cz-pre button{text-align:left;padding:8px}.cz-pre small{display:block;color:var(--muted,#a7b3bd);font-size:11px}
#cz footer{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line,#3a4b5c)}
#cz footer button{flex:1}
#cz-note{min-height:1.3em;font-size:11.5px;color:var(--amber,#f0b33a);padding:0 12px 6px}
.cz-open{margin-left:auto}
@media (max-width:640px){#cz{left:8px;right:8px;top:auto;bottom:8px;width:auto;height:72vh}#cz-prev{height:150px}}`;
let el=null,tab="look",note="";
const TABS=[["look","몸, 머리"],["wear","옷"],["acc","모자, 얼굴"],["item","가방, 손"],["pal","친구, 효과"],["pre","추천, 옷장"]];
function build(){if(el)return;const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
  el=document.createElement("div");el.id="cz";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-label","캐릭터 꾸미기");
  el.innerHTML=`<header><b>👕 캐릭터 꾸미기</b><button type="button" data-a="close" aria-label="닫기">닫기 ✕</button></header>
<div id="cz-prev"><small>끌어서 돌려 보기</small></div><div id="cz-tabs" role="tablist"></div><div id="cz-body"></div><div id="cz-note" aria-live="polite"></div>
<footer><button type="button" data-a="random">🎲 무작위</button><button type="button" data-a="reset">역할 기본 차림</button><button type="button" class="pri" data-a="close">완료</button></footer>`;
  document.body.appendChild(el);
  el.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;const d=b.dataset;
    if(d.a==="close")close();else if(d.a==="random")random();else if(d.a==="reset")reset();
    else if(d.tab){tab=d.tab;note="";render();}
    else if(d.pre)preset(d.pre);else if(d.keep)keep(+d.keep);else if(d.wear)wear(+d.wear);
    else if(d.k){if(d.lock){note="🔒 "+d.lock;render();return;}note="";set(d.k,d.v);}});
  el.addEventListener("input",ev=>{if(ev.target.id==="cz-h"||ev.target.id==="cz-w"){const k=ev.target.id==="cz-h"?"h":"w";S[k]=+ev.target.value/100;S.on=true;dirty=true;save();apply();drawPreview();const v=$(k==="h"?"cz-hv":"cz-wv");if(v)v.textContent=ev.target.value+"%";}});
  for(const t of ["keydown","keyup"])el.addEventListener(t,ev=>{if(ev.key!=="Escape")ev.stopPropagation();});
  initPreview();}
const sw=(k,list)=>`<div class="cz-sw">${list.map(c=>`<button type="button" data-k="${k}" data-v="${c}" style="background:${c}" class="${String(S[k]).toLowerCase()===c?"on":""}" aria-label="${k} ${c}" aria-pressed="${S[k]===c}"></button>`).join("")}</div>`;
const ch=k=>`<div class="cz-ch">${OPTS[k].map(([v,n])=>{const ok=unlocked(v);return `<button type="button" data-k="${k}" data-v="${v}" class="${S[k]===v?"on":""}${ok?"":" lock"}"${ok?"":` data-lock="${E(UNLOCK[v][0])}"`} aria-pressed="${S[k]===v}">${ok?"":"🔒 "}${E(n)}</button>`;}).join("")}</div>`;
function render(){if(!el||el.hidden)return;
  $("cz-tabs").innerHTML=TABS.map(([id,n])=>`<button type="button" role="tab" data-tab="${id}" class="${tab===id?"on":""}" aria-selected="${tab===id}">${n}</button>`).join("");
  let h="";
  if(tab==="look")h=`<h4>피부</h4>${sw("skin",SKIN)}<h4>머리 모양</h4>${ch("hs")}<h4>머리 색</h4>${sw("hair",HAIRC)}<h4>키 <span id="cz-hv">${Math.round(S.h*100)}%</span></h4><input id="cz-h" type="range" min="85" max="115" value="${Math.round(S.h*100)}" style="width:100%" aria-label="키"><h4>체형 <span id="cz-wv">${Math.round(S.w*100)}%</span></h4><input id="cz-w" type="range" min="85" max="120" value="${Math.round(S.w*100)}" style="width:100%" aria-label="체형">`;
  else if(tab==="wear")h=`<h4>윗옷</h4>${ch("fit")}<h4>윗옷 색</h4>${sw("top",CLOTH)}<h4>아래옷</h4>${ch("bt")}<h4>아래옷 색</h4>${sw("bot",BOTC)}<h4>신발</h4>${ch("foot")}<h4>신발 색</h4>${sw("shoe",SHOEC)}`;
  else if(tab==="acc")h=`<h4>머리에</h4>${ch("hat")}<h4>모자 색</h4>${sw("hatc",ACCC)}<h4>얼굴에</h4>${ch("face")}<h4>목에</h4>${ch("neck")}<h4>포인트 색 (목도리, 리본, 헤드폰, 우비)</h4>${sw("accc",ACCC)}`;
  else if(tab==="item")h=`<h4>등에</h4>${ch("back")}<h4>가방 색</h4>${sw("packc",ACCC)}<h4>손에</h4>${ch("hand")}<h4>포인트 색 (우산, 풍선, 깃발, 텀블러, 망토)</h4>${sw("accc",ACCC)}`;
  else if(tab==="pal")h=`<h4>어깨 위 친구</h4>${ch("pet")}<h4>머리 위 효과</h4>${ch("fx")}<h4>친구와 효과는 레벨, 도감, 전설을 진행하면 더 열려요. 🔒를 눌러 보면 조건이 보입니다.</h4>`;
  else h=`<h4>추천 차림</h4><div class="cz-pre">${PRESETS.map(p=>{const lock=Object.values(p.v).find(v=>UNLOCK[v]&&!unlocked(v));return `<button type="button" data-pre="${p.id}"><b>${E(p.n)}</b><small>${E(p.d)}${lock?", 일부 🔒":""}</small></button>`;}).join("")}</div>
<h4>내 옷장 (세 벌까지)</h4><div class="cz-pre">${[0,1,2].map(i=>`<button type="button" data-wear="${i}"><b>${i+1}번 칸 입기</b><small>${S.slots[i]?"저장된 차림 있음":"비어 있음"}</small></button><button type="button" data-keep="${i}"><b>${i+1}번 칸에 넣기</b><small>지금 차림을 저장</small></button>`).join("")}</div>
<h4>항목 ${count()}가지 가운데 ${count(true)}가지가 열려 있어요.</h4>`;
  const sc=$("cz-body").scrollTop;$("cz-body").innerHTML=h;$("cz-body").scrollTop=sc;$("cz-note").textContent=note;}

/* ── 미리 보기 (작은 별도 렌더러) ── */
let PV=null;
function initPreview(){try{const T=window.THREE,box=$("cz-prev");const r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x556070,1.5));const d=new T.DirectionalLight(0xffffff,1.6);d.position.set(2,4,3);sc.add(d);
    const cam=new T.PerspectiveCamera(28,1,0.1,50);cam.position.set(0,1.3,5.6);cam.lookAt(0,1.0,0);
    const pivot=new T.Group();sc.add(pivot);const floor=new T.Mesh(new T.CircleGeometry(0.9,32),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.22}));floor.rotation.x=-Math.PI/2;floor.position.y=0.01;sc.add(floor);
    box.insertBefore(r.domElement,box.firstChild);PV={r,sc,cam,pivot,model:null,yaw:0.5,drag:false,lx:0,raf:0};
    box.addEventListener("pointerdown",e=>{PV.drag=true;PV.lx=e.clientX;try{box.setPointerCapture(e.pointerId);}catch(_){}});
    box.addEventListener("pointermove",e=>{if(!PV.drag)return;PV.yaw+=(e.clientX-PV.lx)*0.012;PV.lx=e.clientX;});
    for(const t of ["pointerup","pointercancel"])box.addEventListener(t,()=>{PV.drag=false;});
  }catch(e){PV=null;}}
function drawPreview(){if(!PV||!el||el.hidden)return;const a=A();if(!a||!a.makePerson)return;
  if(PV.model){PV.pivot.remove(PV.model);try{a.forget&&a.forget(PV.model);}catch(e){}PV.model.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}
  const kind=(a.stats&&a.stats.player)||"fresh";const m=a.makePerson(kind,S.on?toOpt(S,true):{});try{a.forget&&a.forget(m);}catch(e){}const r=m.userData.rig;if(r)for(const l of [r.lL,r.lR,r.aL,r.aR])l.visible=true;PV.pivot.add(m);PV.model=m;}
function loop(){if(!PV||!el||el.hidden){if(PV)PV.raf=0;return;}const box=$("cz-prev"),w=box.clientWidth,h=box.clientHeight;
  if(w&&h){const c=PV.r.domElement;if(c.width!==Math.round(w*PV.r.getPixelRatio())||c.height!==Math.round(h*PV.r.getPixelRatio())){PV.r.setSize(w,h,false);PV.cam.aspect=w/h;PV.cam.updateProjectionMatrix();}
    if(!PV.drag)PV.yaw+=0.006;PV.pivot.rotation.y=PV.yaw;
    if(PV.model&&PV.model.userData.rig){const r=PV.model.userData.rig,s=Math.sin(performance.now()/260)*0.35;r.lL.rotation.x=s;r.lR.rotation.x=-s;r.aL.rotation.x=-s*0.8;r.aR.rotation.x=s*0.8;}
    PV.r.render(PV.sc,PV.cam);}
  PV.raf=requestAnimationFrame(loop);}

/* ── 열고 닫기 ── */
let welcome=false;
function open(){build();if(!el.hidden)return;el.hidden=false;note="";dirty=false;render();drawPreview();if(PV&&!PV.raf)loop();
  if(S.first||welcome){S.first=false;S.asked=true;save();note=welcome?"관악에 오신 걸 환영해요. 먼저 차림을 골라 보세요. 나중에 V 키로 언제든 바꿀 수 있어요.":"처음이라면 '추천, 옷장'의 추천 차림부터 눌러 보세요.";if(welcome)tab="pre";welcome=false;render();}}
function close(){if(!el||el.hidden)return;el.hidden=true;
  if(dirty){dirty=false;const G=window.__g;try{G&&G.toast(S.on?"새 차림으로 갈아입었어요.":"역할 기본 차림으로 돌아왔어요.");if(S.on&&G&&G.badge)G.badge("custom_first","오늘의 착장");}catch(e){}
    try{window.__net&&__net.saveNow&&__net.saveNow();}catch(e){}}}
const toggle=()=>{if(el&&!el.hidden)close();else open();};
addEventListener("keydown",e=>{const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName)&&t.id!=="cz-h")return;
  if(e.key==="Escape"&&el&&!el.hidden){e.stopImmediatePropagation();e.preventDefault();close();return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.toLowerCase()==="v"&&!(window.Vehicles&&Vehicles.wantsV&&Vehicles.wantsV(e))&&window.__g&&$("loading")&&$("loading").hidden){const typing=document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName);if(!typing)toggle();}},true);

const Custom=window.Custom={get S(){return S;},open,close,toggle,apply,set,preset,random,reset,keep,wear,count,pub,avatar,unlocked,OPTS,PRESETS,UNLOCK,unlockAll:false,get isOpen(){return !!el&&!el.hidden;}};

/* ── 처음에 꾸미기 ──
   ① 역할 고르기 카드에 "먼저 캐릭터 꾸미기" 버튼을 붙인다(역할을 고르기 전에도 옷장을 열 수 있다).
   ② 새로 시작해 역할을 고른 뒤 안내 카드가 닫히면 옷장을 한 번 저절로 연다(S.asked로 한 번만).
   자동 테스트(webdriver)에서는 다른 테스트를 가리지 않게 ②를 끈다. 켜려면 주소에 ?custom=first */
const AUTO=!navigator.webdriver||/[?&]custom=first/.test(location.search);
const human=()=>{try{const r=window.__rpg&&__rpg.role,a=A();return !!r&&!(a&&a.NONHUMAN&&a.NONHUMAN[r]);}catch(e){return false;}};
const busy=()=>{const c=$("card");return (c&&!c.hidden)||!!document.getElementById("gm-title")||!!document.getElementById("gm-menu")||!!document.getElementById("gm-pause")||(window.GameMenu&&GameMenu.isOpen);};
setInterval(()=>{const G=window.__g;if(!G||!$("loading")||!$("loading").hidden)return;
  // ① 역할 고르기 카드
  const grid=$("roleGrid"),acts=$("cacts");
  if(grid&&acts&&!$("card").hidden&&!$("cz-first")){const b=G.act("👕 먼저 캐릭터 꾸미기",()=>{welcome=true;open();});b.id="cz-first";}
  // ② 시작 직후 한 번
  if(AUTO&&!S.asked&&!(el&&!el.hidden)){let st=false;try{st=!!(window.__rpg&&__rpg.started);}catch(e){}
    if(st&&!busy()){if(S.on||!human()){if(human()){S.asked=true;save();}return;}welcome=true;open();}}
},600);

/* ASSETS가 준비되면 고리를 걸고, 저장된 차림이 있으면 바로 입힌다 */
(function wait(n){if(hook()&&window.__g&&A().ready){if(S.on)apply();return;}if(n<600)setTimeout(()=>wait(n+1),200);})(0);
hook();
})();
