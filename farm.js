/* 농생대 텃밭 (farm.js) — window.Farm
   농업생명과학대학(200동) 앞 학생 텃밭 한 구역을 빌려 가꾼다. play-kit.js 다음에 붙는다.
   - 밭 2칸에서 시작(텃밭 레벨 3에 4칸, 6에 6칸). 씨앗 12가지, 계절마다 심을 수 있는 것이 다르다. 게임 하루마다 자란다.
   - 하루 한 번 물주기(비 오는 날은 저절로), 퇴비(하루 1포대, 더 빨리 자람), 벌레(아침에 생기면 잡기 미니게임, 안 잡으면 그날 안 자람).
   - 수확 품질 ★1~3: 물 준 날 비율과 벌레 관리. 수확물은 광주리에 모인다.
   - 쓰는 곳: 학생회관 식당 주간 납품 주문 3건(다 채우면 보너스), 텃밭 나눔 장터에 팔기, 가방에 넣어 먹기(체력).
   - 성장: 텃밭 레벨(수확, 납품), 칸 늘리기, 씨앗 해금(딸기, 호박 등은 레벨 필요), 수확 기록.
   - 하루 상한: Balance "farm"(XP 180, 돈 35,000, 인맥 8). 저장 gwanak-farm-v1 + RPGSave ext.farm. 점수 farm_harvest(누적 수확), farm_orders(납품 완료 주문 수).
   API: window.Farm = {open, CROPS, S, here(), plant(i,id), water(i), harvest(i), advance(), deliver(k), orders(w), site} */
(function(){
"use strict";
if(window.Farm)return;
const K=window.PlayKit;if(!K){console.warn("farm.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
K.cap("farm",{label:L("텃밭","Garden plot"),xp:180,money:35000,rep:8,free:4});
/* d: 자라는 날 수, se: 심을 수 있는 계절, y: 수확 개수, p: 씨앗값, v: 장터 값(★1), st: 먹으면 체력, lv: 필요 레벨 */
const CROPS={
 lettuce:{n:L("상추","Lettuce"),ic:"🥬",d:2,se:["spring","summer","autumn"],y:4,p:800,v:600,st:6,lv:1},
 radishg:{n:L("열무","Young radish"),ic:"🌿",d:2,se:["spring","summer"],y:3,p:900,v:800,st:6,lv:1},
 spinach:{n:L("시금치","Spinach"),ic:"🍃",d:3,se:["autumn","winter","spring"],y:3,p:1000,v:900,st:8,lv:1},
 potato:{n:L("감자","Potato"),ic:"🥔",d:4,se:["spring"],y:4,p:1500,v:1100,st:12,lv:2},
 tomato:{n:L("방울토마토","Cherry tomato"),ic:"🍅",d:4,se:["summer"],y:5,p:1800,v:1000,st:8,lv:2},
 pepper:{n:L("고추","Chili pepper"),ic:"🌶",d:4,se:["summer","autumn"],y:5,p:1600,v:900,st:4,lv:2},
 radish:{n:L("무","Radish"),ic:"🥕",d:4,se:["autumn"],y:3,p:1400,v:1400,st:10,lv:3},
 corn:{n:L("옥수수","Corn"),ic:"🌽",d:5,se:["summer"],y:3,p:2200,v:2000,st:15,lv:3},
 cabbage:{n:L("배추","Napa cabbage"),ic:"🥬",d:5,se:["autumn"],y:2,p:2400,v:3000,st:12,lv:4},
 barley:{n:L("보리","Barley"),ic:"🌾",d:6,se:["winter","autumn"],y:4,p:1800,v:1300,st:8,lv:4},
 strawberry:{n:L("딸기","Strawberry"),ic:"🍓",d:5,se:["spring"],y:6,p:3000,v:1500,st:10,lv:5},
 pumpkin:{n:L("호박","Pumpkin"),ic:"🎃",d:6,se:["summer","autumn"],y:1,p:3500,v:9000,st:25,lv:6}};
const IDS=Object.keys(CROPS);
const CHEFS=[L("학생회관 식당 조리장님","Student Center cafeteria head cook"),L("기숙사 식당 영양사님","Dorm cafeteria dietitian"),L("교직원 식당 주방장님","Faculty cafeteria chef")];
const ST=K.store("farm",()=>({v:1,xp:0,plots:[null,null],last:-1,compost:-1,bin:{},got:0,best:{},orders:{w:-1,done:[],bonus:false},ordN:0,log:[]}));
const S=()=>ST.S;
const lv=()=>{let x=S().xp,l=1,need=50;while(x>=need&&l<15){x-=need;l++;need=Math.round(need*1.4);}return {lv:l,cur:x,need};};
const maxPlots=()=>{const l=lv().lv;return l>=6?6:l>=3?4:2;};
const week=()=>Math.floor(K.day()/7);
/* 결정적 난수(같은 날 같은 칸이면 같은 결과) */
const hrand=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);};

/* ── 텃밭 자리 ── */
let site=null;
function findSite(){const g=K.G();if(!g)return null;const b=(g.NAMED||[]).find(b=>/^농업생명과학대학$/.test(b.name))||(g.NAMED||[]).find(b=>/^농업생명과학대학/.test(b.name));
  if(!b)return null;const d=b.door!=null&&g.NODES[b.door]?g.NODES[b.door]:b.c;let vx=d[0]-b.c[0],vz=d[1]-b.c[1];const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;
  let x=d[0]+vx*12+vz*8,z=d[1]+vz*12-vx*8;const f=T(()=>g.freeSpot(x,z,x+1,z),null);if(f){x=f[0];z=f[1];}return {x,z,ry:Math.atan2(vx,vz),b};}
const here=()=>!!site&&K.near(site.x,site.z,9);
const atSU=()=>{const g=K.G();if(!g||!g.SU)return false;if(g.P.inside===g.SU)return true;const d=g.SU.door!=null&&g.NODES[g.SU.door]?g.NODES[g.SU.door]:g.SU.c;return K.near(d[0],d[1],25);};

/* ── 하루 넘기기 ── */
function advance(){const s=S(),d=K.day();if(s.last<0){s.last=d;ST.save();return 0;}let n=0;
  while(s.last<d){const day=s.last;for(let i=0;i<s.plots.length;i++){const p=s.plots[i];if(!p||p.ripe)continue;
      const wet=p.w===day;let g=wet?1:0.35;if(p.pest)g=0;if(p.cp===day)g*=1.35;p.g+=g;p.days++;if(wet&&!p.pest)p.good++;
      if(p.g>=CROPS[p.id].d)p.ripe=true;else if(!p.pest&&hrand(day,i+p.id.length)<0.18)p.pest=true;}
    s.last++;n++;}
  if(n)ST.save();return n;}
function rainWater(){const s=S();if(!K.rain())return;const d=K.day();let any=false;for(const p of s.plots)if(p&&!p.ripe&&p.w!==d){p.w=d;any=true;}if(any)ST.save();}

/* ── 행동 ── */
function need(){if(!here()){K.toast(L("🌱 농생대 텃밭에 가야 해요","🌱 Head to the CALS garden plots"));return false;}return true;}
function plant(i,id,o){o=o||{};const s=S(),c=CROPS[id],g=K.G();if(!o.force&&!need())return false;if(!c||i>=maxPlots())return false;
  if(s.plots[i])return false;if(!o.force&&!c.se.includes(K.season())){K.toast(L("🌱 {s}은(는) 지금 계절에 심을 수 없어요","🌱 {s} can't be planted this season",c.n));return false;}
  if(lv().lv<c.lv){K.toast(L("🌱 텃밭 레벨 {#}부터 심을 수 있어요","🌱 Unlocks at garden level {#}",c.lv));return false;}
  if(g.P.pay<c.p){K.toast(L("🌱 씨앗값이 모자라요","🌱 Not enough money for seeds"));return false;}
  g.P.pay-=c.p;while(s.plots.length<=i)s.plots.push(null);s.plots[i]={id,g:0,days:0,good:0,w:-1,cp:-1,pest:false,ripe:false,at:K.day()};ST.save();K.snd("click");
  try{g.skipMinutes(10);}catch(_){}return true;}
function water(i,o){o=o||{};const p=S().plots[i];if(!p||p.ripe)return false;if(!o.force&&!need())return false;if(p.w===K.day())return false;p.w=K.day();ST.save();K.snd("click");try{K.G().skipMinutes(5);}catch(_){}return true;}
function compost(i,o){o=o||{};const s=S(),p=s.plots[i];if(!p||p.ripe)return false;if(!o.force&&!need())return false;if(s.compost===K.day()){K.toast(L("🌱 퇴비는 하루 한 포대예요","🌱 One bag of compost a day"));return false;}
  s.compost=K.day();p.cp=K.day();ST.save();K.snd("click");return true;}
const quality=p=>{const r=p.days?p.good/p.days:0;return r>=0.85?3:r>=0.55?2:1;};
function harvest(i,o){o=o||{};const s=S(),p=s.plots[i];if(!p||!p.ripe)return null;if(!o.force&&!need())return null;const c=CROPS[p.id],q=quality(p);
  const n=c.y+(q===3?1:0);const key=p.id+"_"+q;s.bin[key]=(s.bin[key]||0)+n;s.got+=n;s.best[p.id]=Math.max(s.best[p.id]||0,q);s.plots[i]=null;
  const before=lv().lv;s.xp+=8+c.d*4+q*3;s.log.unshift({id:p.id,q,n,d:K.day()});if(s.log.length>8)s.log.pop();ST.save();
  const r=K.grant("farm","farm:h:"+p.id,{xp:6+c.d*3*q,why:L("텃밭 수확","Garden harvest")});
  K.score("farm_harvest",s.got,{better:"high",unit:L("개"," pcs")});K.snd(q===3?"levelup":"good");
  if(lv().lv>before)K.toast(L("🌱 텃밭 레벨 {#}! 밭 {#}칸","🌱 Garden level {#}! {#} plots",lv().lv,maxPlots()));
  return {id:p.id,q,n,r};}
const binCount=id=>{const b=S().bin;return (b[id+"_1"]||0)+(b[id+"_2"]||0)+(b[id+"_3"]||0);};
/* 높은 품질부터 n개 꺼내기, 꺼낸 품질 합 돌려줌 */
function takeBin(id,n){const b=S().bin;if(binCount(id)<n)return 0;let qs=0;for(const q of [3,2,1]){const k=id+"_"+q;while(n>0&&(b[k]||0)>0){b[k]--;n--;qs+=q;}if(!b[k])delete b[k];}ST.save();return qs;}

/* ── 벌레 잡기 ── */
let game=null;
function bugGame(i){const p=S().plots[i];if(!p||!p.pest||!need())return;game&&game.t&&clearInterval(game.t);
  K.card("🐛 "+L("벌레 잡기","Bug patrol"),CROPS[p.id].n,`<p class="note">${E(L("잎에 나타나는 벌레를 눌러요. 8초 안에 7마리!","Tap the bugs as they appear on the leaves. 7 in 8 seconds!"))}</p><div id="fmB" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${Array.from({length:9},(_,k)=>`<button type="button" data-k="${k}" style="font-size:28px;height:58px">🍃</button>`).join("")}</div><p id="fmS" style="text-align:center">0/7</p>`);
  const box=$("cbody").querySelector("#fmB"),St=$("cbody").querySelector("#fmS");let got=0,cur=-1,left=8,started=Date.now();
  const show=()=>{const bs=box.querySelectorAll?box.querySelectorAll("button"):[];if(cur>=0&&bs[cur])bs[cur].textContent="🍃";cur=Math.floor(Math.random()*9);if(bs[cur])bs[cur].textContent="🐛";};
  const done=ok=>{clearInterval(game.t);game=null;if(ok){p.pest=false;ST.save();K.snd("good");K.toast(L("🐛 벌레를 다 잡았어요. 오늘은 잘 자랄 거예요","🐛 Bugs cleared. It'll grow well today"));}else{K.snd("error");K.toast(L("🐛 몇 마리 놓쳤어요. 다시 해 봐요","🐛 A few got away. Try again"));}open();};
  box.onclick=e=>{const b=e.target.closest&&e.target.closest("button");if(!b||!game)return;if(+b.dataset.k===cur){got++;K.snd("click");St.textContent=got+"/7";if(got>=7)return done(true);show();}};
  game={t:setInterval(()=>{if(!game)return;if((Date.now()-started)/1000>left)return done(false);show();},700)};show();}

/* ── 납품 주문 ── */
function orders(w){w=w==null?week():w;const se=K.season();
  let ok=IDS.filter(id=>CROPS[id].lv<=4&&CROPS[id].se.includes(se));if(ok.length<2)ok=IDS.filter(id=>CROPS[id].lv<=4);const out=[],used=new Set();for(let k=0;k<3;k++){let j=Math.floor(hrand(w,k+1)*ok.length);for(let t=0;t<ok.length&&used.has(ok[j])&&used.size<ok.length;t++)j=(j+1)%ok.length;const id=ok[j];used.add(id);const c=CROPS[id];
    const n=Math.max(2,Math.round(c.y*(1+hrand(w,k+7))));out.push({k,id,n,who:CHEFS[k],pay:Math.round(n*c.v*1.8/100)*100});}return out;}
function rollOrders(){const s=S();if(s.orders.w!==week()){s.orders={w:week(),done:[],bonus:false};ST.save();}}
function deliver(k,o){o=o||{};rollOrders();const s=S(),od=orders()[k];if(!od||s.orders.done.includes(k))return null;if(!o.force&&!atSU()){K.toast(L("🍱 납품은 학생회관 식당에서 받아요","🍱 Deliveries go to the Student Center cafeteria"));return null;}
  if(binCount(od.id)<od.n){K.toast(L("🍱 {s}이(가) 모자라요","🍱 Not enough {s}",CROPS[od.id].n));return null;}
  const qs=takeBin(od.id,od.n);const avg=qs/od.n;const money=Math.round(od.pay*(0.8+avg*0.15)/100)*100;
  s.orders.done.push(k);s.ordN++;s.xp+=15;ST.save();const r=K.grant("farm","farm:o:"+k,{money,xp:20,rep:2,why:L("학식 납품","Cafeteria delivery")});
  let bonus=null;if(s.orders.done.length>=3&&!s.orders.bonus){s.orders.bonus=true;ST.save();bonus=K.grant("farm","farm:ob",{money:8000,xp:30,rep:3,why:L("주간 납품 완료","Weekly deliveries done")});}
  K.score("farm_orders",s.ordN,{better:"high",unit:L("건"," orders")});K.snd("good");
  K.toast(L("🍱 납품 완료! {s}","🍱 Delivered! {s}",K.gotTxt(r))+(bonus?" "+L("이번 주 주문을 다 채웠어요 {s}","All of this week's orders filled {s}",K.gotTxt(bonus)):""));return {r,bonus};}
function sell(id){const b=S().bin;for(const q of [1,2,3]){const k=id+"_"+q;if(b[k]){b[k]--;if(!b[k])delete b[k];ST.save();const v=Math.round(CROPS[id].v*(0.7+q*0.3)/100)*100;return K.grant("farm","farm:s:"+id,{money:v,why:L("나눔 장터","Garden market")});}}return null;}
function eat(id){if(!takeBin(id,1))return false;const c=CROPS[id];K.item("farm_"+id,{n:c.n,slot:"use",st:c.st,d:L("농생대 텃밭에서 직접 기른 {s}. 체력 +{#}","{s} grown in the CALS garden. Stamina +{#}",c.n,c.st),material:"veg_"+id});K.toast(L("🎒 {s}을(를) 가방에 넣었어요","🎒 Put the {s} in your bag",c.n));return true;}

/* ── 카드 ── */
function stage(p){if(!p)return "🟫";if(p.ripe)return CROPS[p.id].ic;const r=p.g/CROPS[p.id].d;return r<0.34?"🌱":r<0.7?"🌿":"🪴";}
function open(tab){const g=K.G();if(!g)return;advance();rainWater();rollOrders();tab=tab||"plot";const s=S(),l=lv(),d=K.day(),hereNow=here();
  const tabs=[["plot",L("밭","Plots")],["bin",L("광주리","Basket")],["ord",L("학식 납품","Orders")]];
  const nav=`<div style="display:flex;gap:4px;margin-bottom:6px">${tabs.map(([k,n])=>`<button type="button" data-fm="${k}" ${k===tab?'class="pri"':""} style="flex:1">${E(n)}</button>`).join("")}</div>`;
  let body="";
  if(tab==="plot"){const se=K.season();
    body=`<p>${E(L("텃밭 레벨 {#}","Garden level {#}",l.lv))} <small class="note">(${l.cur}/${l.need})</small>, ${E(K.SEASON_KO[se])}${K.rain()?", "+E(L("비가 물을 주는 중","rain is watering")):""}</p>
     ${hereNow?"":`<p class="note">${E(L("농업생명과학대학 앞 텃밭에서 돌볼 수 있어요. 멀리서는 보기만.","Tend the plots in front of the College of Agriculture and Life Sciences. From afar you can only look."))}</p>`}
     <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${Array.from({length:maxPlots()},(_,i)=>{const p=s.plots[i];
      if(!p)return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px"><div style="font-size:26px">🟫</div><small class="note">${E(L("빈 밭","Empty plot"))}</small><br>
        <select data-seed="${i}" style="max-width:100%" ${hereNow?"":"disabled"}><option value="">${E(L("씨앗 고르기","Pick a seed"))}</option>${IDS.filter(id=>CROPS[id].se.includes(se)).map(id=>{const c=CROPS[id];return `<option value="${id}" ${l.lv<c.lv?"disabled":""}>${c.ic} ${E(c.n)} ${E(K.won(c.p))}, ${E(L("{#}일","{#}d",c.d))}${l.lv<c.lv?" (Lv"+c.lv+")":""}</option>`;}).join("")}</select></div>`;
      const c=CROPS[p.id],left=Math.max(0,Math.ceil(c.d-p.g));
      return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px"><div style="font-size:26px">${stage(p)}${p.pest?"🐛":""}</div><b>${E(c.n)}</b><br><small class="note">${p.ripe?E(L("수확할 때!","Ready to harvest!")):E(L("{#}일 남음","{#} days left",left))}${!p.ripe?", "+(p.w===d?"💧 "+E(L("물 줌","watered")):"🥀 "+E(L("목마름","thirsty"))):""}</small><br>
        ${p.ripe?`<button type="button" class="pri" data-h="${i}" ${hereNow?"":"disabled"}>${E(L("수확","Harvest"))}</button>`:
        `${p.w!==d?`<button type="button" data-w="${i}" ${hereNow?"":"disabled"}>💧</button>`:""}${p.pest?`<button type="button" data-b="${i}" ${hereNow?"":"disabled"}>🐛 ${E(L("잡기","Catch"))}</button>`:""}${s.compost!==d?`<button type="button" data-c="${i}" ${hereNow?"":"disabled"}>${E(L("퇴비","Compost"))}</button>`:""}`}</div>`;}).join("")}</div>
     ${maxPlots()<6?`<p class="note">${E(L("텃밭 레벨 {#}이 되면 밭이 늘어나요.","More plots at garden level {#}.",maxPlots()<4?3:6))}</p>`:""}`;}
  else if(tab==="bin"){const have=IDS.filter(id=>binCount(id)>0);
    body=`<p>${E(L("모두 {#}개 수확했어요.","{#} harvested in total.",s.got))}</p>${have.length?have.map(id=>{const c=CROPS[id],b=s.bin;return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0">${c.ic} <b>${E(c.n)}</b> ×${binCount(id)} <small class="note">★3 ${b[id+"_3"]||0}, ★2 ${b[id+"_2"]||0}, ★1 ${b[id+"_1"]||0}</small><br>
      <button type="button" data-sell="${id}" ${hereNow?"":"disabled"}>${E(L("장터에 팔기","Sell at market"))}</button> <button type="button" data-eat="${id}">${E(L("가방에 넣기","Put in bag"))}</button></div>`;}).join(""):`<p class="note">${E(L("아직 광주리가 비었어요.","The basket is empty."))}</p>`}
     <p class="note">${E(L("장터는 텃밭 옆 나눔 장터 매대예요. 품질이 높을수록 비싸요.","The market stall is next to the plots. Higher quality sells for more."))}</p>
     ${Object.keys(s.best).length?`<p class="note">${E(L("최고 품질","Best quality"))}: ${Object.entries(s.best).map(([id,q])=>CROPS[id].ic+"★"+q).join(" ")}</p>`:""}`;}
  else{const od=orders();
    body=`<p>${E(L("이번 주 식당 주문","This week's cafeteria orders"))}${s.orders.bonus?" ✅":""}</p>${od.map(o=>{const c=CROPS[o.id],done=s.orders.done.includes(o.k);return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${c.ic} ${E(c.n)} ×${o.n}</b> <small class="note">${E(o.who)}</small><br><small>${E(L("약 {s}, 품질이 높으면 더","About {s}, more for higher quality",K.won(o.pay)))}, ${E(L("가진 것 {#}","have {#}",binCount(o.id)))}</small><br>
      ${done?`<small>✅ ${E(L("납품함","Delivered"))}</small>`:`<button type="button" data-o="${o.k}" ${atSU()&&binCount(o.id)>=o.n?"":"disabled"}>${E(L("납품","Deliver"))}</button>`}</div>`;}).join("")}
     <p class="note">${E(L("학생회관 식당에서 납품해요. 세 건을 다 채우면 보너스 8,000원.","Deliver at the Student Center cafeteria. Fill all three for an 8,000 won bonus."))}</p>`;}
  K.card("🌱 "+L("농생대 텃밭","CALS Garden Plot"),L("레벨 {#}, 밭 {#}칸","Level {#}, {#} plots",l.lv,maxPlots()),nav+body);
  const cb=$("cbody");const on=(sel,f)=>cb.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  on("[data-fm]",b=>open(b.dataset.fm));on("[data-w]",b=>{water(+b.dataset.w);open();});on("[data-c]",b=>{compost(+b.dataset.c);open();});on("[data-b]",b=>bugGame(+b.dataset.b));
  on("[data-h]",b=>{const r=harvest(+b.dataset.h);if(r)K.toast(L("🧺 {s} {#}개 수확 (★{#}) {s}","🧺 Harvested {s} x{#} (★{#}) {s}",CROPS[r.id].n,r.n,r.q,K.gotTxt(r.r)));open();});
  on("[data-sell]",b=>{const r=sell(b.dataset.sell);if(r)K.toast("🧺 "+K.gotTxt(r));open("bin");});on("[data-eat]",b=>{eat(b.dataset.eat);open("bin");});
  on("[data-o]",b=>{deliver(+b.dataset.o);open("ord");});
  cb.querySelectorAll("[data-seed]").forEach(sel=>sel.onchange=()=>{if(sel.value&&plant(+sel.dataset.seed,sel.value))K.toast(L("🌱 {s}을(를) 심었어요","🌱 Planted {s}",CROPS[sel.value].n));open();});
  K.act(L("닫기","Close"),()=>g.closeCard());}

/* ── 밭 모양(흙 6칸 + 작물 표시, 300m 밖 숨김) ── */
let mesh=null,cropM=[];
function build(){const TH=window.THREE,g=K.G();if(!TH||!site||mesh)return;const grp=new TH.Group();const soil=new TH.MeshLambertMaterial({color:0x5b3e26}),edge=new TH.MeshLambertMaterial({color:0x8a6b45});
  const leaf=new TH.MeshLambertMaterial({color:0x4f9a3a}),ripe=new TH.MeshLambertMaterial({color:0xd8572a});const bg=new TH.BoxGeometry(2.2,0.22,1.4),eg=new TH.BoxGeometry(2.4,0.12,1.6),cg=new TH.ConeGeometry(0.45,0.9,6);
  for(let i=0;i<6;i++){const x=(i%3-1)*2.8,z=(Math.floor(i/3)-0.5)*2.2;const e=new TH.Mesh(eg,edge);e.position.set(x,0.06,z);const s=new TH.Mesh(bg,soil);s.position.set(x,0.13,z);grp.add(e,s);
    const c=new TH.Mesh(cg,leaf);c.position.set(x,0.6,z);c.visible=false;c.userData={leaf,ripe};grp.add(c);cropM.push(c);}
  grp.position.set(site.x,T(()=>g.hAt(site.x,site.z),0),site.z);grp.rotation.y=site.ry;grp.name="farmPlots";g.scene.add(grp);mesh=grp;
  K.sign(site.x+Math.cos(site.ry)*5.2,site.z-Math.sin(site.ry)*5.2,[L("🌱 학생 텃밭","🌱 Student Garden"),L("나눔 장터, 밟지 마세요","Market stall, keep off the beds")],{ry:site.ry});}
function sync(){if(!mesh)return;const s=S();for(let i=0;i<6;i++){const p=s.plots[i],c=cropM[i];c.visible=!!p;if(p){const r=Math.min(1,p.g/CROPS[p.id].d);c.scale.setScalar(0.35+0.75*r);c.material=p.ripe?c.userData.ripe:c.userData.leaf;}}}
function tick(){const g=K.G();if(!g||!g.P)return;if(!site){site=findSite();if(site)build();}if(mesh)mesh.visible=Math.hypot(site.x-g.P.x,site.z-g.P.z)<300;advance();rainWater();sync();}

K.ready(g=>{site=findSite();build();setInterval(tick,1500);
  K.spot(()=>here()&&$("card").hidden,()=>open(),()=>L("🌱 텃밭 돌보기","🌱 Tend the garden"));
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(()=>{const s=S();if(!site||!T(()=>K.R().started,false))return [];const d=K.day();const ripe=s.plots.some(p=>p&&p.ripe),dry=s.plots.some(p=>p&&!p.ripe&&p.w!==d);
    return ripe||dry?[{id:"farm:care",title:"🌱 "+(ripe?L("텃밭 수확","Harvest the garden"):L("텃밭 물주기","Water the garden")),sub:L("농생대 텃밭","CALS garden"),kind:"daily",x:site.x,z:site.z,priority:30,r:8,reward:15}]:[];},L("텃밭","Garden"));}catch(_){}
  K.entry("farm",{icon:"🌱",label:L("농생대 텃밭","CALS Garden"),sub:L("심고 물주고 수확, 학식 납품","Plant, water, harvest, supply the cafeteria"),fn:()=>open()});});
window.Farm={open,CROPS,get S(){return S();},here,plant,water,compost,harvest,advance,deliver,orders,sell,eat,binCount,lv,maxPlots,get site(){return site;},_setSite:s=>{site=s;}};
})();
