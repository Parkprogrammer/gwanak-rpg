/* NPC 차림 다양화 (npc-looks.js) — 2026-11-29 에셋 스레드
   assets.js 가 NPC 몸을 역할별 기본 차림으로 바꾼 뒤, 사람마다 다른 차림을 입힌다.
   - 학생: 과잠(단과대 색), 후드, 가디건, 백팩/에코백/크로스백, 이어폰, 헤드폰, 커피, 아이스 아메리카노, 휴대폰, 책, 노트북, 자전거 끌기, 모자, 안경, 머리 모양
   - 대학원생: 부스스한 머리, 안경, 삼선 슬리퍼, 실험 가운, 텀블러 / 교수: 블레이저, 서류, 트렌치 / 교직원: 목걸이 명찰, 조끼
   - 계절: 겨울 롱패딩, 패딩, 목도리, 비니, 마스크, 여름 반팔, 반바지, 버킷햇, 봄, 가을 가디건, 트렌치
   - 비("gwanak:weather" 이벤트): 바깥 NPC 대부분이 우산을 펴고, 일부는 우비, 후드
   - 같은 NPC는 날마다 같은 차림(id, 계절, 비로 정하는 고정 난수). 모든 화면에서 같다.
   API: window.NPCLooks = {apply(), lookOf(n) → makePerson 옵션, season, rain, stats, off}
   ?looks=0 이면 끈다. 몸 바꾸기는 assets.js 의 NPC(userData.kind 가 있는 것)만: snupi.js 교수처럼 따로 입힌 NPC는 건드리지 않는다.
*/
(function(){
"use strict";
if(/[?&]looks=0/.test(location.search)){window.NPCLooks={off:true};return;}
const API=window.NPCLooks={season:null,rain:false,stats:{},off:false};
let G=null,A=null;
// 고정 난수 (mulberry32)
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const VARSITY=["#1f3a6b","#7a1f2a","#2e5e4e","#3b3b44","#5a2a6b","#b5322a","#14532d","#1e3a8a","#6b4a2e","#0f5c6b"]; // 단과대 과잠 색
const TEE=["#f2c94c","#9ad1ff","#ffffff","#ff9e9e","#b5e48c","#cdb4db","#f6f6f2","#2b2f3a","#e9776b","#a0e7e5","#ffd6a5","#7a8c9a"];
const COAT=["#1c1f26","#1c1f26","#2b3550","#f3f1ea","#c9b79c","#4a5240","#6b2b34","#3a3a40"]; // 롱패딩은 검정이 많다
const PANTS=["#3b5b8a","#2f3e55","#2c2c33","#5c5246","#d8cfc0","#4d6a9a","#1f2329"];
const PACK=["#222","#3b4a6b","#7a2e2e","#2e5e4e","#c9b79c","#5a2a6b","#e9776b"];
const ACC=["#e9776b","#5ec2b0","#f0b33a","#3b5b8a","#d62839","#8a6fd1","#f3efe6","#2b2f3a"];
const SHOE=["#f5f5f5","#e8e8e8","#222","#f5f5f5","#c9b79c"];
const UMB=["#2b2f3a","#e9776b","#3b5b8a","#f0b33a","#5ec2b0","#ffffff","#d62839","#8a6fd1"];

function seasonNow(){const s=document.body&&document.body.dataset.season;if(s)return s;
  try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "summer";}}

function lookOf(n,season,rain){
  const kind=n.obj&&n.obj.userData.kind;if(!kind)return null;
  const r=rng(n.id*2654435761+(season||"").length*97+(rain?13:0)); // 날짜가 바뀌어도 차림은 사람마다 고정 (계절, 비만 반영)
  const p=x=>r()<x,pk=a=>a[Math.floor(r()*a.length)];
  const ex=new Set(),o={};const W=season==="winter",S=season==="summer",F=season==="autumn"||season==="spring";
  const hairStyle=()=>{const k=r();if(k<0.18)ex.add("long");else if(k<0.28)ex.add("bob");else if(k<0.36)ex.add("pony");else if(k<0.41)ex.add("bun");};
  if(kind==="fresh"||kind==="senior"||kind==="club"){
    hairStyle();o.top=pk(TEE);o.bot=pk(PANTS);o.shoe=pk(SHOE);
    if(p(kind==="fresh"?0.34:0.22)){ex.add("varsity");o.top=pk(VARSITY);} else if(p(0.25))ex.add("hood"); else if(F&&p(0.25)){ex.add("cardigan");o.accc=pk(ACC);}
    const b=r();if(b<0.5){ex.add("backpack");o.packc=pk(PACK);}else if(b<0.68)ex.add("ecobag");else if(b<0.82)ex.add("bag");
    if(p(0.3))ex.add("earbud");else if(p(0.08)){ex.add("headphone");o.accc=o.accc||pk(ACC);}
    const h=r();if(h<0.16)ex.add(S?"iced":"coffee");else if(h<0.36)ex.add("phone");else if(h<0.44)ex.add("book");else if(h<0.48)ex.add("laptop");else if(h<0.53){ex.add("tumbler");o.accc=o.accc||pk(ACC);}
    if(p(0.22))ex.add("glasses");if(p(0.1)){ex.add("cap");o.hatc=pk(["#1f2a44","#7a1f2a","#222","#f2f2f2","#c9b79c"]);}
    if(kind==="club"&&p(0.5))ex.add("megaphone");
    if(p(0.08)&&!ex.has("backpack")){ex.add("bike");o.bikec=pk(["#3b5b8a","#e9776b","#2e5e4e","#f3efe6","#222"]);ex.delete("phone");}
    if((ex.has("long")||ex.has("bob"))&&!W&&p(0.22))ex.add(p(0.6)?"skirt":"longskirt");
  }else if(kind==="grad"){
    ex.add("messy");if(p(0.6))ex.add("glasses");o.top=pk(["#6f7f8f","#8c8170","#556070","#7a6a8a","#3d3d46","#9aa3ad"]);o.bot=pk(PANTS);
    if(p(0.18))ex.add("labcoat");if(p(0.45))ex.add(p(0.5)?"bag":"ecobag");else{ex.add("backpack");o.packc=pk(PACK);}
    const h=r();if(h<0.35)ex.add(S?"iced":"coffee");else if(h<0.5){ex.add("tumbler");o.accc=pk(ACC);}else if(h<0.62)ex.add("laptop");else if(h<0.72)ex.add("phone");
    if(p(0.16)){ex.add("slipper");o.shoe="#1f2a44";} // 연구실 삼선 슬리퍼
    if(p(0.2))ex.add("earbud");
  }else if(kind==="prof"){
    ex.add("blazer");if(p(0.55))ex.add("tie");if(p(0.7))ex.add("glasses");if(p(0.35))ex.add("gray");ex.add(p(0.5)?"book":"folder");if(p(0.12))ex.add("beard");
    o.top=pk(["#232c3d","#3a3630","#4a4f5a","#5c4a3a","#2f3a2f"]);o.bot=pk(["#2a2d36","#3a3630","#4a4640"]);o.shoe=pk(["#2a1d14","#151515"]);
  }else if(kind==="admin"){
    ex.add("lanyard");if(p(0.5))ex.add("vest");ex.add(p(0.6)?"folder":"phone");if(p(0.3))ex.add("glasses");hairStyle();
  }else if(kind==="tour"){
    ex.add(p(0.6)?"sunhat":"cap");if(p(0.7))ex.add("camera");if(p(0.4))ex.add("ecobag");if(p(0.2))ex.add("sunglass");if(p(0.12)){ex.add("flag");o.accc=pk(ACC);}hairStyle();
  }else return null; // 식당 직원, 등산객, 기사는 기본 차림이 곧 제복
  // 계절
  if(W){
    if(kind!=="prof"){const k=r();if(k<0.48){ex.add("longpad");o.top=pk(COAT);ex.delete("varsity");ex.delete("cardigan");ex.delete("hood");ex.delete("labcoat");}else if(k<0.66){ex.add("padding");o.top=pk(COAT);}}
    else if(p(0.6)){ex.add(p(0.5)?"trench":"longpad");if(ex.has("longpad"))o.top=pk(["#1c1f26","#2b3550","#3a3a40"]);}
    if(p(0.36)){ex.add("scarf");o.accc=pk(["#d62839","#c9b79c","#3b5b8a","#f3efe6","#5a8f4e","#8a6fd1"]);}
    if(p(0.24)&&!ex.has("cap")&&!ex.has("sunhat")){ex.add("beanie");o.hatc=pk(["#2b2f3a","#d62839","#f3efe6","#c9b79c","#3b5b8a"]);}
    if(p(0.12))ex.add("mask");ex.delete("skirt");ex.delete("iced");
  }else if(S){
    if(kind!=="prof"&&kind!=="admin"&&!ex.has("labcoat")){ex.add("shortsl");if(ex.has("varsity")&&p(0.8)){ex.delete("varsity");o.top=pk(TEE);}if(p(0.35)&&!ex.has("skirt")&&!ex.has("longskirt"))ex.add("shorts");}
    if(p(0.07)&&!ex.has("cap")&&!ex.has("sunhat")){ex.add("bucket");o.hatc=pk(["#f3efe6","#2b2f3a","#c9b79c"]);}
  }else if(season==="autumn"&&kind!=="tour"&&p(0.1)&&!ex.has("varsity")){ex.add("trench");}
  // 비: 우산(펼침) 또는 우비, 후드. 자전거와 우산은 같이 들지 않는다
  if(rain&&!ex.has("bike")){const k=r();if(k<0.74){ex.add("rainumb");o.accc=pk(UMB);ex.delete("phone");ex.delete("book");ex.delete("megaphone");ex.delete("flag");}else if(k<0.84){ex.add("raincoat");o.accc=pk(["#f2c94c","#9ad1ff","#e9776b","#f3efe6"]);}else ex.add("hood");}
  o.extra=[...ex];return o;}

function redress(n,o){const obj=n.obj,old=obj.userData.model,kind=obj.userData.kind;
  if(old){obj.remove(old);try{A.forget(old);}catch(e){}old.traverse(c=>{if(c.isMesh&&c.geometry)c.geometry.dispose();});}
  try{A._lib.setSeed(1000+n.id*7919);}catch(e){} // 피부, 머리색은 assets.js 기본과 같은 씨앗
  const m=A.makePerson(kind,o);m.scale.multiplyScalar(1/(obj.scale.x||1));obj.add(m);obj.userData.model=m;obj.userData.kind=kind;n._look=o;return m;}

API.lookOf=n=>lookOf(n,API.season,API.rain);
API.apply=function(){if(!G||!A)return 0;const t0=performance.now();let k=0;const cnt={};
  for(const n of G.npcs){if(!n.obj||!n.obj.userData.kind||n.fixed)continue;const o=lookOf(n,API.season,API.rain);if(!o)continue;redress(n,o);k++;for(const e of o.extra)cnt[e]=(cnt[e]||0)+1;}
  API.stats={season:API.season,rain:API.rain,npcs:k,ms:Math.round(performance.now()-t0),count:cnt};return k;};

function check(){const s=seasonNow();if(s!==API.season){API.season=s;API.apply();}}
let rainT=null;
addEventListener("gwanak:weather",e=>{const on=!!(e.detail&&e.detail.rain);if(on===API.rain)return;API.rain=on;clearTimeout(rainT);rainT=setTimeout(()=>{try{API.apply();}catch(err){console.warn("NPCLooks",err);}},400);});
(function wait(){A=window.ASSETS;G=window.__g;if(!A||!A.ready||!G||!G.npcs){setTimeout(wait,400);return;}
  setTimeout(()=>{try{API.season=seasonNow();API.apply();console.log("[NPCLooks]",JSON.stringify({npcs:API.stats.npcs,ms:API.stats.ms,season:API.season}));}catch(e){console.warn("NPCLooks",e);}
    setInterval(()=>{try{check();}catch(e){}},5000);},300);})();
})();
