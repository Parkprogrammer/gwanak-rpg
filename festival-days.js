/* 관악 축제 달력 (festival-days.js) — window.Festival
   빌린 패턴: 라이프심의 '날짜가 박힌 계절 축제'(미리 보이는 달력 → 기다림, 그날만의 미니게임, 그해에만 받는 기념품).
   이름, 문구, 미니게임 연출은 새로 만들었다. 실제 행사를 흉내 내지 않고, 학사 일정의 분위기(입학, 벚꽃, 축제, 개교기념, 기말, 종강)만 빌린다.
   개교기념은 기념 톤만(등불을 띄우며 지난 시간을 기린다).
- 실제 한국 날짜로 연 10회. 축제 기간에는 장소에 깃발과 등 표식(메시 3개, 그때만 만들고 끝나면 치운다)과 길찾기 목표.
- 장소 18m 안에서 E → 축제 카드: 미니게임(받기, 박자, 기억 세 종류 중 축제별 하나), 토큰, 한정 기념품(내 방 가구, DormRoom.give).
- 보상: 하루 첫 판만 Balance.grant("event","fest:<id>",{xp,money})와 토큰 1~3개. 그 뒤 판은 연습(최고 기록만). 연타는 게임 자체가 막는다.
     기념품은 그해 한 번(토큰 2~3개). 다 모으면 칭호.
- 하루 한 번 알림: 오늘 축제가 있으면 안내, 없으면 7일 안 다음 축제 D-n. 🎐 놀거리에 '축제 달력'.
- 테스트: ?fest=<id>로 오늘을 그 축제 날로 친다(예: ?fest=leaf).
   외부 API: window.Festival = {S, FEST, active(), next(), open(), calendar(), play(id), _game} */
(function(){
"use strict";
if(window.Festival)return;
const KEY="gwanak-fest-v1";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const kst=()=>new Date(Date.now()+9*3600e3);
const dayKey=()=>kst().toISOString().slice(0,10);
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const notify=(t,o)=>{try{if(window.FunHub)return FunHub.notify(t,Object.assign({src:"fest"},o||{}));}catch(_){}try{__g.toast(t);}catch(_){}};
const cen=p=>p&&p.length?[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]:null;
const FORCE=(location.search.match(/[?&]fest=([a-z]+)/)||[])[1]||null;

/* id, 이름, 아이콘, 시작(MM-DD), 끝, 장소, 게임, 게임 설정, 기념품, 설명 */
const FEST=[
 {id:"newyear",n:"새해 소원 매듭",ic:"🎀",from:"01-01",to:"01-04",at:"gate",game:"timing",cfg:{verb:"매듭 묶기",ic:"🎀"},keep:"k_knot",d:"새해 첫 며칠, 정문 옆 줄에 소원 쪽지를 매다는 자리가 생긴다. 바람이 멎는 순간에 맞춰 단단히 묶자."},
 {id:"welcome",n:"새내기 맞이 날",ic:"🎈",from:"03-02",to:"03-06",at:"su",game:"catch",cfg:{good:["🎈","🎒","📚"],bad:["💧"],basket:"🧺"},keep:"k_balloon",d:"입학 첫 주. 학관 앞에 환영 천막이 서고 풍선이 자꾸 날아간다. 풍선을 붙잡아 새내기에게 돌려주자."},
 {id:"petal",n:"벚꽃 소풍 날",ic:"🌸",from:"04-06",to:"04-14",at:"jaha",game:"catch",cfg:{good:["🌸","🌸","🍡"],bad:["🍃"],basket:"🫙"},keep:"k_petal",d:"자하연 둘레가 분홍빛이 되는 주. 바람에 날리는 꽃잎을 유리병에 담는다(가지는 꺾지 않는다)."},
 {id:"spring",n:"관악 봄 축제",ic:"🎪",from:"05-19",to:"05-23",at:"budle",game:"timing",cfg:{verb:"응원 박자",ic:"🪧"},keep:"k_cheer",d:"버들골 무대에 조명이 켜지는 날. 무대 박자에 맞춰 손팻말을 흔들자."},
 {id:"summer",n:"여름 수박 나눔",ic:"🍉",from:"07-20",to:"07-26",at:"jaha",game:"memory",cfg:{pool:["🍉","🧊","🥤","🍧","🍑","🌽"],verb:"주문 순서"},keep:"k_melon",d:"계절학기 사람들을 위한 연못가 나눔 천막. 줄 선 사람들의 주문 순서를 기억해 나눠 주자."},
 {id:"fall",n:"관악 가을 축제",ic:"🪭",from:"09-22",to:"09-26",at:"budle",game:"timing",cfg:{verb:"부채 응원",ic:"🪭"},keep:"k_fan",d:"선선한 바람과 함께 돌아온 축제 주간. 부채를 박자에 맞춰 펼친다."},
 {id:"found",n:"개교기념 등불의 날",ic:"🏮",from:"10-13",to:"10-15",at:"admin",game:"timing",cfg:{verb:"등불 띄우기",ic:"🏮"},keep:"k_light",d:"학교가 걸어온 시간을 기리는 날. 행정관 앞에서 작은 등을 하나씩 조용히 띄운다."},
 {id:"leaf",n:"단풍 줍기 날",ic:"🍁",from:"10-30",to:"11-08",at:"turf",game:"catch",cfg:{good:["🍁","🍂","🍁"],bad:["🌧️"],basket:"🧺"},keep:"k_leaf",d:"총장잔디가 붉고 노랗게 덮이는 때. 가장 예쁜 잎을 골라 책갈피 표본을 만든다."},
 {id:"exam",n:"기말 야식 나눔",ic:"🍙",from:"12-07",to:"12-12",at:"lib",game:"memory",cfg:{pool:["🍙","🥪","🍌","☕","🧃","🍪"],verb:"야식 주문"},keep:"k_snack",d:"기말고사 주간, 도서관 앞에 야식 나눔 줄이 선다. 늦게까지 공부하는 사람들의 주문을 기억해 건네자."},
 {id:"snow",n:"눈사람 콘테스트",ic:"⛄",from:"12-22",to:"12-27",at:"turf",game:"timing",cfg:{verb:"눈 굴리기",ic:"⛄"},keep:"k_snow",d:"종강 뒤 조용한 캠퍼스. 잔디밭에 저마다의 눈사람이 선다. 박자 맞춰 굴려 크게 만들자."}];
const BY=Object.fromEntries(FEST.map(f=>[f.id,f]));
const md=d=>(d.getUTCMonth()+1)*100+d.getUTCDate();
const mdOf=s=>+s.slice(0,2)*100+ +s.slice(3);
const days=f=>{const y=2026,a=Date.UTC(y,+f.from.slice(0,2)-1,+f.from.slice(3)),b=Date.UTC(y,+f.to.slice(0,2)-1,+f.to.slice(3));return Math.round((b-a)/864e5)+1;};
function active(){if(FORCE&&BY[FORCE])return BY[FORCE];const m=md(kst());return FEST.find(f=>m>=mdOf(f.from)&&m<=mdOf(f.to))||null;}
function next(){const now=kst(),y=now.getUTCFullYear();const t0=Date.UTC(y,now.getUTCMonth(),now.getUTCDate());let best=null;
  for(const f of FEST)for(const yy of [y,y+1]){const t=Date.UTC(yy,+f.from.slice(0,2)-1,+f.from.slice(3));const dd=Math.round((t-t0)/864e5);if(dd>0&&(!best||dd<best.dd)){best={f,dd};}}return best;}
const yr=()=>String(kst().getUTCFullYear());

let S={v:1,y:{},note:null,done:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const rec=f=>{const k=f.id+":"+yr();return S.y[k]||(S.y[k]={tok:0,day:null,best:0,kept:false,plays:0});};

/* ───────── 장소, 표식 ───────── */
let G=null,X=null,site=null,mark=null;
function spot(f){const c=T(()=>({gate:()=>G.GATE,su:()=>G.SU.c,jaha:()=>cen(G.JAHA.p),budle:()=>cen(G.BUDLE.p),turf:()=>[-45,160],admin:()=>G.ADMIN.c,lib:()=>G.LIB.c})[f.at](),null);
  if(!c)return null;const i=T(()=>G.nearestNode(c[0],c[1]),null);const n=i!=null&&G.NODES[i];return n?{x:n[0],z:n[1]}:{x:c[0],z:c[1]};}
function buildMark(f){dropMark();const TH=window.THREE;if(!TH||!site)return;const g=new TH.Group();
  const m1=new TH.Mesh(new TH.CylinderGeometry(0.06,0.06,6,6),new TH.MeshLambertMaterial({color:0xdddddd}));m1.position.y=3;
  const m2=new TH.Mesh(new TH.BoxGeometry(1.6,0.9,0.04),new TH.MeshLambertMaterial({color:0xe45b3a,emissive:0x401008}));m2.position.set(0.82,5.4,0);
  const m3=new TH.Mesh(new TH.SphereGeometry(0.32,10,8),new TH.MeshBasicMaterial({color:0xffc56b}));m3.position.y=6.2;
  g.add(m1,m2,m3);g.position.set(site.x,G.hAt(site.x,site.z),site.z);g.name="festMark";G.scene.add(g);mark=g;}
function dropMark(){if(!mark)return;G.scene.remove(mark);mark.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});mark=null;}
const nearSite=()=>site&&G&&!G.P.inside&&Math.hypot(site.x-G.P.x,site.z-G.P.z)<18;

/* ───────── 미니게임 (카드 안, 게임 중에만 rAF) ───────── */
let game=null;
function keyCap(e){if(!game)return;if(game.el&&(!game.el.isConnected||$("card").hidden)){endGame();return;}const k=e.key;if(k===" "||k==="Spacebar"||/^Arrow/.test(k)||/^[aAdDeE]$/.test(k)){e.preventDefault();e.stopPropagation();game.key&&game.key(k,e.type);}}
addEventListener("keydown",keyCap,true);addEventListener("keyup",keyCap,true);
function endGame(){if(game&&game.raf)cancelAnimationFrame(game.raf);if(game&&game.t)clearTimeout(game.t);game=null;}
function gCatch(el,cfg,done){el.innerHTML=`<canvas width="320" height="220" style="width:100%;max-width:420px;display:block;margin:6px auto;background:linear-gradient(#26324a,#1b2230);border-radius:10px;touch-action:none"></canvas><p class="note" id="fdS">← → 또는 끌어서 바구니를 움직이세요, 20초</p>`;
  const cv=el.querySelector("canvas"),c=cv.getContext("2d");let bx=160,score=0,t0=performance.now(),last=t0,sp=0,items=[],L=false,R=false;
  const mv=e=>{const r=cv.getBoundingClientRect();bx=Math.max(16,Math.min(304,(e.clientX-r.left)*320/r.width));};cv.addEventListener("pointermove",mv);cv.addEventListener("pointerdown",mv);
  game={el,key:(k,t)=>{const d=t==="keydown";if(/ArrowLeft|^[aA]$/.test(k))L=d;if(/ArrowRight|^[dD]$/.test(k))R=d;}};
  const loop=now=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}const dt=Math.min(0.05,(now-last)/1000);last=now;const el2=(now-t0)/1000;
    if(L)bx-=260*dt;if(R)bx+=260*dt;bx=Math.max(16,Math.min(304,bx));
    sp-=dt;if(sp<=0){sp=Math.max(0.28,0.55-el2*0.012);const bad=Math.random()<0.22;const a=bad?cfg.bad:cfg.good;items.push({x:14+Math.random()*292,y:-12,v:70+el2*5+Math.random()*40,e:a[(Math.random()*a.length)|0],bad});}
    c.clearRect(0,0,320,220);c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";
    for(const it of items){it.y+=it.v*dt;c.fillText(it.e,it.x,it.y);if(it.y>188&&it.y<212&&Math.abs(it.x-bx)<24&&!it.got){it.got=1;score=Math.max(0,score+(it.bad?-2:1));snd(it.bad?"error":"click");}}
    items=items.filter(it=>!it.got&&it.y<240);c.font="30px sans-serif";c.fillText(cfg.basket,bx,200);
    c.font="bold 14px sans-serif";c.fillStyle="#fff";c.textAlign="left";c.fillText(`점수 ${score}`,8,14);c.textAlign="right";c.fillText(`${Math.max(0,20-el2).toFixed(0)}초`,312,14);
    if(el2>=20){endGame();done(score,score>=15?3:score>=8?2:1);return;}game.raf=requestAnimationFrame(loop);};
  game.raf=requestAnimationFrame(loop);}
function gTiming(el,cfg,done){el.innerHTML=`<div style="position:relative;height:26px;border:1px solid #555;border-radius:13px;overflow:hidden;margin:10px 0;background:#232830"><div id="fdZ" style="position:absolute;top:0;bottom:0;background:#7ed95755"></div><div id="fdD" style="position:absolute;top:2px;width:20px;height:20px;margin-left:-10px;font-size:18px;line-height:20px;text-align:center">${cfg.ic}</div></div>
   <p class="note" id="fdS">가운데 초록 칸에 왔을 때 Space 또는 버튼, 6번</p><button type="button" class="pri" id="fdGo" style="width:100%;padding:10px">${E(cfg.verb)}!</button>`;
  let round=0,score=0,pos=0,dir=1,last=performance.now();const Z=el.querySelector("#fdZ"),Dd=el.querySelector("#fdD"),St=el.querySelector("#fdS");
  const zone=()=>Math.max(6,16-round*2);const place=()=>{const z=zone();Z.style.left=(50-z/2)+"%";Z.style.width=z+"%";};place();
  const hit=()=>{if(!game)return;const z=zone(),d=Math.abs(pos-50);const g=d<=z/4?2:d<=z/2?1:0;score+=g;round++;snd(g?"click":"error");St.textContent=(g===2?"완벽!":g?"좋아요":"아쉽다")+`, ${round}/6, 점수 ${score}`;
    if(round>=6){endGame();setTimeout(()=>done(score,score>=9?3:score>=5?2:1),300);return;}place();};
  el.querySelector("#fdGo").onclick=hit;
  game={el,key:(k,t)=>{if(t==="keydown"&&(k===" "||k==="Spacebar"||k==="e"||k==="E"))hit();}};
  const loop=now=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}const dt=Math.min(0.05,(now-last)/1000);last=now;pos+=dir*dt*(70+round*14);if(pos>100){pos=100;dir=-1;}if(pos<0){pos=0;dir=1;}Dd.style.left=pos+"%";game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);}
function gMemory(el,cfg,done){el.innerHTML=`<div id="fdSeq" style="font-size:34px;text-align:center;min-height:46px;margin:8px 0">…</div><div id="fdB" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px"></div><p class="note" id="fdS">${E(cfg.verb)}를 보고 같은 순서로 누르세요, 3라운드</p>`;
  const Sq=el.querySelector("#fdSeq"),Bx=el.querySelector("#fdB"),St=el.querySelector("#fdS");let round=0,score=0,seq=[],inp=[],lock=true;
  Bx.innerHTML=cfg.pool.map((e,i)=>`<button type="button" data-i="${i}" style="font-size:26px;padding:6px">${e}</button>`).join("");
  game={el};
  const show=()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}lock=true;inp=[];const n=3+round;seq=Array.from({length:n},()=>(Math.random()*cfg.pool.length)|0);let k=0;Sq.textContent="";
    const tick=()=>{if(!game)return;if(k<seq.length){Sq.textContent=cfg.pool[seq[k]];k++;game.t=setTimeout(()=>{Sq.textContent="";game&&(game.t=setTimeout(tick,160));},560);}else{Sq.textContent="❓".repeat(seq.length);lock=false;}};game.t=setTimeout(tick,400);};
  Bx.onclick=e=>{const b=e.target.closest("button");if(!b||lock||!game)return;inp.push(+b.dataset.i);snd("click");Sq.textContent=inp.map(i=>cfg.pool[i]).join("")+"❓".repeat(seq.length-inp.length);
    const i=inp.length-1;if(inp[i]!==seq[i]){St.textContent=`틀렸다! (${round+1}라운드)`;round++;lock=true;return next2();}
    if(inp.length===seq.length){score++;round++;St.textContent=`맞았다! ${score}/${round}`;lock=true;next2();}};
  const next2=()=>{if(round>=3){const s=score;endGame();setTimeout(()=>done(s,Math.max(1,s)),500);return;}game.t=setTimeout(show,700);};
  show();}
const GAMES={catch:gCatch,timing:gTiming,memory:gMemory};

/* ───────── 카드 ───────── */
function play(id){G=window.__g||G;const f=BY[id]||active();if(!f||!G)return;endGame();
  G.cardOpen(f.ic+" "+f.n,"미니게임",`<div id="fdGame"></div>`);G.act("그만두기",()=>{endGame();open();});
  GAMES[f.game]($("fdGame"),f.cfg,(score,tier)=>result(f,score,tier));}
function result(f,score,tier){const r=rec(f),d=dayKey();r.plays++;const newBest=score>r.best;r.best=Math.max(r.best,score);let msg="";
  if(r.day!==d){r.day=d;r.tok+=tier;let got={};try{got=Balance.grant("event","fest:"+f.id,{xp:15+tier*10,money:tier*500,why:f.n})||{};}catch(_){}
    msg=`토큰 +${tier}${got.xp?`, +${got.xp} XP`:""}${got.money?`, +${got.money.toLocaleString()}원`:""}`;}
  else msg="오늘 보상은 이미 받았어요 (연습 판)";
  save();snd("levelup");
  G.cardOpen(f.ic+" "+f.n,"결과",`<p style="font-size:20px;text-align:center">${"⭐".repeat(tier)}${"☆".repeat(3-tier)}</p><p style="text-align:center">점수 <b>${score}</b>${newBest?", 올해 최고 기록!":""} (최고 ${r.best})</p><p class="note">${E(msg)}</p>`);
  G.act("한 판 더",()=>play(f.id));G.act("축제로",()=>open(),true);}
function cost(f){return days(f)>=5?3:2;}
function open(){G=window.__g||G;if(!G)return;const f=active();if(!f){calendar();return;}const r=rec(f),K=window.DormRoom&&DormRoom.CAT&&DormRoom.CAT[f.keep];
  const here=nearSite();
  G.cardOpen(f.ic+" "+f.n,`${f.from.replace("-","/")}~${f.to.replace("-","/")}, 토큰 ${r.tok}`,`<p>${E(f.d)}</p>
   <p class="note">${here?"🎪 축제장이다!":"📍 축제장은 지도에 표시돼요 (가까이 가서 E)"}, 오늘 보상 ${r.day===dayKey()?"받음 (연습만)":"남음"}, 올해 최고 ${r.best}</p>
   <p>한정 기념품: ${K?`${K[1]} <b>${E(K[0])}</b> (내 방 가구)`:"기념 도장"} — 토큰 ${cost(f)}개 ${r.kept?", ✅ 받음":""}</p>`);
  if(here)G.act("미니게임: "+({catch:"받기",timing:"박자",memory:"기억"})[f.game],()=>play(f.id),true);
  if(!r.kept)G.act(`기념품 교환 (${r.tok}/${cost(f)})`,()=>{if(r.tok<cost(f)){notify("토큰이 모자라요. 하루 첫 판에서 토큰을 받아요");return;}r.tok-=cost(f);r.kept=true;S.done[f.id]=(S.done[f.id]||0)+1;save();
    if(window.DormRoom)DormRoom.give(f.keep,f.n+" 기념품");else notify(`🎁 ${f.n} 기념품을 받았다`);open();});
  G.act("축제 달력",calendar);G.act("닫기",()=>G.closeCard());}
function calendar(){G=window.__g||G;if(!G)return;const a=active(),nx=next();
  G.cardOpen("📅 관악 축제 달력",a?`오늘: ${a.n}`:nx?`다음: ${nx.f.n} D-${nx.dd}`:"",`<p class="note">실제 날짜로 열리는 연 10번의 축제. 축제마다 하루 첫 판 보상과 그해 한정 기념품이 있어요.</p>
   <ul style="list-style:none;padding:0;margin:0">${FEST.map(f=>{const k=f.id+":"+yr(),r=S.y[k];const on=a&&a.id===f.id;const dd=nx&&nx.f.id===f.id?`, D-${nx.dd}`:"";
     return `<li style="padding:4px 0;${on?"color:#f0b33a;font-weight:700":""}">${f.ic} ${f.from.replace("-","/")}~${f.to.replace("-","/")} <b>${E(f.n)}</b>${on?", 오늘!":dd}${r&&r.kept?", 🎁":""}${S.done[f.id]>1?` <small>(${S.done[f.id]}년)</small>`:""}</li>`;}).join("")}</ul>`);
  if(a)G.act("오늘 축제 보기",open,true);G.act("닫기",()=>G.closeCard());}

/* ───────── 매일 ───────── */
let lastA=undefined;
function tick(){if(!G||!G.P)return;const a=active();
  if((a&&a.id)!==(lastA&&lastA.id)){lastA=a;site=a?spot(a):null;if(a)buildMark(a);else dropMark();}
  if(mark)mark.visible=Math.hypot(site.x-G.P.x,site.z-G.P.z)<600;
  if(!T(()=>__rpg.started,true))return;const d=dayKey();if(S.note===d)return;S.note=d;save();
  if(a)notify(`${a.ic} 오늘은 '${a.n}'! 축제장에서 E로 참여해요 (🎐 놀거리 → 축제 달력)`);
  else{const nx=next();if(nx&&nx.dd<=7)notify(`📅 ${nx.dd}일 뒤 '${nx.f.n}' ${nx.f.ic}`);}}
function titles(){try{if(!X||!X._more||!X._more.TITLES)return false;if(X._fd)return true;X._fd=1;
  X._more.TITLES.push(["fd_3","축제 단골",()=>Object.keys(S.done).length>=3,"축제 기념품 3종"],["fd_all","관악 사계절 축제인",()=>Object.keys(S.done).length>=FEST.length,"축제 기념품 10종 전부"]);return true;}catch(_){return false;}}
function boot(){X=window.RPGX;G=window.__g;if(!X||!G||!G.P||!G.NODES||!G.scene){setTimeout(boot,500);return;}
  const bi=X.interact,bh=X.hint;
  X.interact=(...a)=>{const c=$("card");if((!c||c.hidden)&&nearSite()){open();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(nearSite()){const f=active();return `<kbd>E</kbd> ${f.ic} ${E(f.n)} 참여하기`;}return bh?bh(h,...a):undefined;};
  let m=0;const tt=()=>{if(!titles()&&m++<30)setTimeout(tt,1000);};tt();
  try{window.FunHub&&FunHub.add("fest",{label:"📅 축제 달력",sub:"실제 날짜로 열리는 연 10번의 축제",fn:()=>active()?open():calendar(),badge:()=>{const a=active();if(a)return "오늘 "+a.ic;const n=next();return n?"D-"+n.dd:"";}});}catch(_){}
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(()=>{const a=active();if(!a||!site)return [];const r=rec(a);if(r.day===dayKey())return [];return [{id:"fest:"+a.id,title:a.ic+" "+a.n,sub:"축제장에서 E",kind:"daily",x:site.x,z:site.z,priority:60,r:12}];},"관악 축제");}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("fest",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S,o);save();}}});}catch(_){}
  setInterval(tick,2000);tick();}
boot();
window.Festival={get S(){return S;},FEST,active,next,open,calendar,play,get site(){return site;},_game:()=>game};
})();
