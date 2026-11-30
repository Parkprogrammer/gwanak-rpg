/* 캠퍼스 동반자 (pets.js) — window.Pets
   캠퍼스 고양이, 자하연 오리, 버들골 까치, 식물원 다람쥐를 먹이와 쓰다듬기로 길들여 데리고 다닌다. play-kit.js 다음에 붙는다.
   (custom.js의 어깨 위 친구는 꾸미기 장식이고, 이것은 따라다니며 돕는 동반자다.)
   - 만나는 곳: 고양이는 캠퍼스 고양이(치즈, 까망, 삼색이) 곁 4m, 오리는 자하연 물가, 까치는 버들골, 다람쥐는 관악산공원 야외식물원.
   - 친밀도 0~100: 하루 한 번 먹이(좋아하는 먹이 +20, 다른 먹이 +8), 하루 한 번 쓰다듬기 +4. 100이 되면 동반자로 데려온다. 여럿 데려와도 한 번에 하나만 따라온다.
   - 동반자는 밖에서 플레이어 뒤를 따라다닌다(메시 몇 개). 함께 걸은 거리와 먹이로 펫 레벨(최대 10).
   - 돕기: 고양이 = 근처 야생 몬스터 경고(wild.js), 오리 = 낚시 입질 시간 늘림(fishing.js), 까치 = 걷다 보면 반짝이(동전, 재료) 물어 옴, 다람쥐 = 걷다 보면 도토리, 열매 채집.
   - 꾸미기: 펫 레벨 2, 4, 6, 8에 리본, 방울, 스카프, 꼬마 모자. 고른 것이 동반자 모형에 보인다.
   - 펫 자랑 대회: 일요일 10~17시 버들골, 주에 한 번. 레벨, 친밀도, 꾸미기, 묘기(순서 기억) 점수로 가상 참가자와 겨룬다.
   - 하루 상한: Balance "pet"(XP 150, 돈 15,000). 저장 gwanak-pets-v1 + RPGSave ext.pets. 점수 pet_show(대회 점수), pet_level(가장 높은 펫 레벨).
   API: window.Pets = {open, SPECIES, FOODS, S, near(), feed(sp,food), pet(sp), adopt(sp), follow(sp), perk(kind), walk(m), show(trick)} */
(function(){
"use strict";
if(window.Pets)return;
const K=window.PlayKit;if(!K){console.warn("pets.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
K.cap("pet",{label:L("동반자","Companion"),xp:150,money:15000,rep:6,free:3});
const SPECIES={cat:{n:L("캠퍼스 고양이","Campus cat"),ic:"🐱",fav:"treat",col:0xf3a64a,help:L("근처 야생 몬스터를 먼저 알아채고 알려 줘요.","Notices wild monsters nearby and warns you."),names:[L("치즈","Cheese"),L("까망","Kkamang"),L("삼색이","Calico"),L("학점이","Grade"),L("관악냥","Gwanak Cat")]},
 duck:{n:L("자하연 오리","Jahayeon duck"),ic:"🦆",fav:"duckfeed",col:0xf2f0e6,help:L("물가에서 입질을 오래 붙잡아 줘요(낚시 입질 시간 증가).","Holds bites longer at the water (longer fishing bite window)."),names:[L("꽥꽥이","Quacky"),L("연꽃","Lotus"),L("자하","Jaha"),L("뒤뚱이","Waddles")]},
 magpie:{n:L("버들골 까치","Beodeulgol magpie"),ic:"🐦",fav:"peanut",col:0x22262e,help:L("걷다 보면 반짝이는 것(동전, 재료)을 물어 와요.","Brings shiny things (coins, materials) as you walk."),names:[L("깍깍이","Kkakkak"),L("반짝","Sparkle"),L("까순","Kkasun"),L("소식통","Newsie")]},
 squirrel:{n:L("식물원 다람쥐","Garden squirrel"),ic:"🐿",fav:"seed",col:0x9a6436,help:L("걷다 보면 도토리와 열매를 주워 와요.","Gathers acorns and berries as you walk."),names:[L("도토리","Acorn"),L("볼빵빵","Puffcheeks"),L("줄무늬","Stripes"),L("밤톨","Chestnut")]}};
const FOODS={treat:{n:L("고양이 간식","Cat treat"),p:1500},duckfeed:{n:L("오리 사료","Duck feed"),p:1000},peanut:{n:L("땅콩 한 줌","Handful of peanuts"),p:1200},seed:{n:L("해바라기씨","Sunflower seeds"),p:1000}};
const ACC=[{lv:2,id:"ribbon",n:L("리본","Ribbon"),col:0xe05070},{lv:4,id:"bell",n:L("방울","Bell"),col:0xf0c040},{lv:6,id:"scarf",n:L("스카프","Scarf"),col:0x3a6fd8},{lv:8,id:"hat",n:L("꼬마 모자","Tiny hat"),col:0x7a1f2a}];
const RIVALP=[L("공대 조교의 고양이 '디버그'","Engineering TA's cat 'Debug'"),L("기숙사 사감님의 오리 '점호'","Dorm supervisor's duck 'Rollcall'"),L("미대생의 까치 '크로키'","Art student's magpie 'Croquis'"),L("식물원 지킴이의 다람쥐 '광합성'","Garden keeper's squirrel 'Photosynthesis'")];
const fresh=()=>({v:1,aff:{cat:0,duck:0,magpie:0,squirrel:0},fed:{},pat:{},own:{},cur:null,food:{treat:0,duckfeed:0,peanut:0,seed:0},walk:0,showW:-1,best:0,finds:0,warn:0});
const ST=K.store("pets",fresh);const S=()=>ST.S;
const plv=o=>{let x=o.xp||0,l=1,need=30;while(x>=need&&l<10){x-=need;l++;need=Math.round(need*1.35);}return l;};
const cur=()=>{const s=S();return s.cur&&s.own[s.cur]?s.own[s.cur]:null;};

/* ── 만나는 곳 ── */
function inPoly(x,z,p){let ins=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function near(){const g=K.G();if(!g||!g.P||g.P.inside)return null;const P=g.P;
  for(const c of g.CATS||[])if(Math.hypot(c.x-P.x,c.z-P.z)<4)return "cat";
  if(T(()=>Fishing.spotHere(),null)==="jaha")return "duck";const J=g.JAHA&&g.JAHA.p;if(J&&inPoly(P.x,P.z,J))return "duck";
  const B=g.BUDLE&&g.BUDLE.p;if(B&&inPoly(P.x,P.z,B))return "magpie";
  const gp=T(()=>Tour.POS.garden.c,null);if(gp&&Math.hypot(gp[0]-P.x,gp[1]-P.z)<60)return "squirrel";return null;}

/* ── 길들이기 ── */
function buy(f,n){n=n||3;const g=K.G(),F=FOODS[f];if(!F||!g)return false;const cost=F.p*n;if(g.P.pay<cost){K.toast(L("🐾 돈이 모자라요","🐾 Not enough money"));return false;}g.P.pay-=cost;S().food[f]+=n;ST.save();K.snd("click");return true;}
function feed(sp,f,o){o=o||{};const s=S(),d=K.day(),SP=SPECIES[sp];if(!SP||!FOODS[f])return null;if(!o.force&&near()!==sp&&s.cur!==sp){K.toast(L("🐾 {s}이(가) 근처에 없어요","🐾 No {s} nearby",SP.n));return null;}
  if(s.food[f]<=0){K.toast(L("🐾 {s}이(가) 없어요. 먼저 사 와요","🐾 Out of {s}. Buy some first",FOODS[f].n));return null;}
  if(s.fed[sp]===d){K.toast(L("🐾 오늘은 배불러 보여요","🐾 Looks full for today"));return null;}
  s.food[f]--;s.fed[sp]=d;const fav=f===SP.fav;const add=fav?20:8;s.aff[sp]=Math.min(100,s.aff[sp]+add);if(s.own[sp])s.own[sp].xp+=5;ST.save();K.snd("good");
  return {add,fav,aff:s.aff[sp]};}
function pet(sp,o){o=o||{};const s=S(),d=K.day();if(!SPECIES[sp])return null;if(!o.force&&near()!==sp&&s.cur!==sp)return null;if(s.pat[sp]===d)return null;s.pat[sp]=d;s.aff[sp]=Math.min(100,s.aff[sp]+4);if(s.own[sp])s.own[sp].xp+=2;ST.save();K.snd("click");return s.aff[sp];}
function adopt(sp,name){const s=S();if(!SPECIES[sp]||s.aff[sp]<100||s.own[sp])return false;s.own[sp]={name:name||SPECIES[sp].names[0],xp:0,acc:null,since:K.day()};s.cur=sp;ST.save();K.snd("levelup");
  K.grant("pet","pet:adopt:"+sp,{xp:40,rep:2,why:L("동반자 맞이","New companion")});K.score("pet_level",maxLv(),{better:"high",unit:"Lv"});return true;}
function follow(sp){const s=S();if(sp&&!s.own[sp])return false;s.cur=sp||null;ST.save();if(model){model.parent&&model.parent.remove(model);model=null;}return true;}
const maxLv=()=>Math.max(0,...Object.values(S().own).map(plv));
/* 다른 모듈이 읽는 돕기 수치 */
function perk(kind){const c=cur(),s=S();if(!c)return 0;const l=plv(c);if(kind==="fish"&&s.cur==="duck")return 0.1+l*0.03;if(kind==="warn"&&s.cur==="cat")return 25+l*3;return 0;}

/* ── 함께 걷기 ── */
let lastP=null,acc=0,warned=new Set();
function walk(m){const c=cur(),s=S();if(!c)return null;s.walk+=m;c.xp+=m/100;acc+=m;let got=null;const l=plv(c);
  if(acc>=(s.cur==="magpie"?400:s.cur==="squirrel"?500:1e9)){acc=0;if(Math.random()<0.45+l*0.04){s.finds++;
    if(s.cur==="magpie"){if(Math.random()<0.6){got=K.grant("pet","pet:find",{money:300+Math.round(Math.random()*12)*100,why:L("까치가 물어 온 동전","Coin from the magpie")});K.toast(L("🐦 {s}이(가) 반짝이는 동전을 물어 왔어요 {s}","🐦 {s} brought a shiny coin {s}",c.name,K.gotTxt(got)));}
      else{K.item("pet_shiny",{n:L("반짝이는 병뚜껑","Shiny bottle cap"),slot:"acc",fx:{LUK:1},d:L("까치의 보물. 운 +1","A magpie's treasure. Luck +1"),material:"shiny"});got={item:"pet_shiny"};K.toast(L("🐦 {s}이(가) 반짝이는 병뚜껑을 가져왔어요","🐦 {s} brought a shiny bottle cap",c.name));}}
    else{const it=Math.random()<0.6?["pet_acorn",L("도토리","Acorn"),8]:["pet_berry",L("산딸기","Wild raspberry"),12];K.item(it[0],{n:it[1],slot:"use",st:it[2],d:L("다람쥐가 주워 온 것. 체력 +{#}","Gathered by your squirrel. Stamina +{#}",it[2]),material:it[0]});got={item:it[0]};K.toast(L("🐿 {s}이(가) {s}을(를) 주워 왔어요","🐿 {s} gathered a {s}",c.name,it[1]));}}}
  ST.save();return got;}
function warnTick(){const r=perk("warn");if(!r)return;const g=K.G();const mons=T(()=>Wild.mons,[])||[];for(const m of mons){if(!m||warned.has(m))continue;if(Math.hypot(m.x-g.P.x,m.z-g.P.z)<r){warned.add(m);S().warn++;ST.save();
  K.toast(L("🐱 {s}이(가) 털을 세웠어요. 근처에 {s}!","🐱 {s}'s fur stands up. {s} nearby!",cur().name,T(()=>m.w.n,L("야생 몬스터","a wild monster"))));K.snd("click");}}if(warned.size>50)warned=new Set();}

/* ── 동반자 모형 ── */
let model=null,mp={x:0,z:0,y:0,ph:0};
function buildModel(){const TH=window.THREE,g=K.G(),s=S(),c=cur();if(!TH||!g||!c)return null;const sp=SPECIES[s.cur];const grp=new TH.Group();const m=new TH.MeshLambertMaterial({color:sp.col});
  const body=new TH.Mesh(new TH.SphereGeometry(0.22,10,8),m);body.scale.set(1,0.8,1.4);body.position.y=0.25;const head=new TH.Mesh(new TH.SphereGeometry(0.15,10,8),m);head.position.set(0,0.42,0.26);grp.add(body,head);
  if(s.cur==="cat"){const e=new TH.ConeGeometry(0.05,0.1,4);for(const sx of [-1,1]){const ear=new TH.Mesh(e,m);ear.position.set(sx*0.08,0.56,0.26);grp.add(ear);}const tail=new TH.Mesh(new TH.CylinderGeometry(0.025,0.02,0.35,5),m);tail.position.set(0,0.4,-0.32);tail.rotation.x=-0.6;grp.add(tail);}
  if(s.cur==="duck"){const bill=new TH.Mesh(new TH.BoxGeometry(0.1,0.04,0.12),new TH.MeshLambertMaterial({color:0xf0a020}));bill.position.set(0,0.4,0.42);grp.add(bill);}
  if(s.cur==="magpie"){const w=new TH.Mesh(new TH.BoxGeometry(0.46,0.03,0.2),new TH.MeshLambertMaterial({color:0xf2f2f2}));w.position.y=0.3;grp.add(w);grp.scale.setScalar(0.8);}
  if(s.cur==="squirrel"){const tail=new TH.Mesh(new TH.SphereGeometry(0.16,8,6),m);tail.scale.set(0.7,1.5,0.7);tail.position.set(0,0.45,-0.3);grp.add(tail);grp.scale.setScalar(0.75);}
  const a=ACC.find(x=>x.id===c.acc);if(a){const am=new TH.MeshLambertMaterial({color:a.col});let o;if(a.id==="hat"){o=new TH.Mesh(new TH.ConeGeometry(0.09,0.16,8),am);o.position.set(0,0.62,0.26);}
    else if(a.id==="bell"){o=new TH.Mesh(new TH.SphereGeometry(0.045,8,6),am);o.position.set(0,0.3,0.4);}else if(a.id==="scarf"){o=new TH.Mesh(new TH.TorusGeometry(0.12,0.03,6,12),am);o.rotation.x=Math.PI/2;o.position.set(0,0.34,0.24);}
    else{o=new TH.Mesh(new TH.BoxGeometry(0.16,0.06,0.04),am);o.position.set(0,0.55,0.18);}grp.add(o);}
  grp.name="petCompanion";g.scene.add(grp);mp.x=g.P.x-1;mp.z=g.P.z-1;return grp;}
function frame(){if(document.hidden)return;const g=K.G();if(!g||!g.P)return;const c=cur();if(!c){if(model){model.visible=false;}return;}if(!model)model=buildModel();if(!model)return;
  if(g.P.inside){model.visible=false;return;}model.visible=true;const P=g.P,dx=P.x-mp.x,dz=P.z-mp.z,d=Math.hypot(dx,dz);
  let moved=mp.gy==null;
  if(d>25){mp.x=P.x-1;mp.z=P.z-1;moved=true;}else if(d>1.6){const k=Math.min(1,(d-1.4)*0.12);mp.x+=dx*k;mp.z+=dz*k;mp.ph+=0.35;moved=true;}
  if(moved)mp.gy=T(()=>g.hAt(mp.x,mp.z),0);
  const sCur=S().cur;if(!moved&&sCur!=="magpie")return;
  const fly=sCur==="magpie"?0.9+Math.sin((mp.ph+=0.04)*0.5)*0.15:Math.abs(Math.sin(mp.ph))*0.08;model.position.set(mp.x,mp.gy+fly,mp.z);if(d>0.3)model.rotation.y=Math.atan2(dx,dz);}
function tick(){const g=K.G();if(!g||!g.P)return;const P=g.P;if(lastP&&!P.inside&&cur()){const m=Math.hypot(P.x-lastP[0],P.z-lastP[1]);if(m>0.2&&m<40)walk(m);}lastP=[P.x,P.z];warnTick();}

/* ── 펫 자랑 대회 ── */
const showOpen=()=>{const g=K.G();return !!g&&g.wday()===6&&K.hour()>=10&&K.hour()<17;};
const atBudle=()=>{const g=K.G();const B=g&&g.BUDLE&&g.BUDLE.p;return !!B&&!g.P.inside&&inPoly(g.P.x,g.P.z,B);};
function showScore(trick){const s=S(),c=cur();if(!c)return 0;const a=ACC.filter(x=>plv(c)>=x.lv).length;return Math.round(plv(c)*6+s.aff[s.cur]/5+(c.acc?8:0)+a*2+Math.max(0,Math.min(30,trick)));}
function show(trick,o){o=o||{};const s=S(),c=cur(),w=Math.floor(K.day()/7);if(!c)return null;if(s.showW===w&&!o.force)return null;const sc=showScore(trick);s.showW=w;if(sc>s.best)s.best=sc;
  const rv=[0,1,2].map(i=>{const x=Math.sin((w+1)*(i+7)*3.77)*9999;return {n:RIVALP[(w+i)%RIVALP.length],p:Math.round(40+(x-Math.floor(x))*45)};}).sort((a,b)=>b.p-a.p);const rank=1+rv.filter(r=>r.p>sc).length;
  c.xp+=20;ST.save();const r=K.grant("pet","pet:show",{money:[0,15000,9000,5000,2000][rank],xp:60-rank*10,rep:rank===1?3:1,why:L("펫 자랑 대회","Pet show")});K.score("pet_show",sc,{better:"high",unit:L("점"," pts")});K.score("pet_level",maxLv(),{better:"high",unit:"Lv"});
  return {sc,rank,rv,r};}
function trickGame(){const s=S(),c=cur();if(!c)return;const T3=["🙋","🔄","🦘","🙇"],seq=Array.from({length:4+Math.min(2,Math.floor(plv(c)/4))},()=>Math.floor(Math.random()*4));let inp=[],shown=false;
  K.card("🏆 "+L("펫 자랑 대회","Pet show"),L("{s}의 묘기","{s}'s tricks",c.name),`<p class="note">${E(L("심사위원이 보여 준 묘기 순서대로 신호를 주세요.","Signal the tricks in the order the judge shows."))}</p><div id="ptQ" style="font-size:34px;text-align:center;min-height:46px"></div><div id="ptB" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${T3.map((t,i)=>`<button type="button" data-t="${i}" style="font-size:26px;padding:8px">${t}</button>`).join("")}</div>`);
  const Q=$("cbody").querySelector("#ptQ");let k=0;const step=()=>{if(k<seq.length){Q.textContent=T3[seq[k]];k++;setTimeout(()=>{Q.textContent="";setTimeout(step,150);},600);}else{Q.textContent="❓".repeat(seq.length);shown=true;}};setTimeout(step,400);
  $("cbody").querySelector("#ptB").onclick=e=>{const b=e.target.closest&&e.target.closest("button");if(!b||!shown)return;inp.push(+b.dataset.t);K.snd("click");Q.textContent=inp.map(i=>T3[i]).join("")+"❓".repeat(Math.max(0,seq.length-inp.length));
    if(inp.length>=seq.length){let ok=0;for(let i=0;i<seq.length;i++)if(inp[i]===seq[i])ok++;const res=show(Math.round(ok/seq.length*30));if(!res)return open();
      K.card("🏆 "+L("펫 자랑 대회","Pet show"),L("{#}위","Place {#}",res.rank),`<div style="text-align:center"><div style="font-size:40px">${["","🥇","🥈","🥉","🎀"][res.rank]}</div><p>${E(L("{s} {#}점","{s}: {#} pts",c.name,res.sc))}</p><p class="note">${res.rv.map(r=>E(r.n)+" "+r.p).join(", ")}</p><p>${E(K.gotTxt(res.r))}</p></div>`);K.act(L("동반자","Companions"),()=>open(),true);}};}

/* ── 카드 ── */
function open(){const g=K.G();if(!g)return;const s=S(),d=K.day(),nb=near();
  const rows=Object.entries(SPECIES).map(([k,sp])=>{const own=s.own[k],aff=s.aff[k];const here=nb===k||s.cur===k;
    return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${sp.ic} ${E(own?own.name:sp.n)}</b> ${own?`<small class="note">Lv ${plv(own)}${s.cur===k?", "+E(L("함께 걷는 중","walking together")):""}</small>`:`<small class="note">${E(L("친밀도 {#}/100","Affinity {#}/100",aff))}</small>`}<br><small>${E(sp.help)}</small><br>
      <small class="note">${E(L("좋아하는 먹이: {s}","Favorite food: {s}",FOODS[sp.fav].n))}</small><br>
      ${Object.keys(FOODS).map(f=>`<button type="button" data-feed="${k}:${f}" ${here&&s.fed[k]!==d&&s.food[f]>0?"":"disabled"}>${E(FOODS[f].n)} ${s.food[f]}</button>`).join(" ")}
      <button type="button" data-pat="${k}" ${here&&s.pat[k]!==d?"":"disabled"}>✋ ${E(L("쓰다듬기","Pet"))}</button>
      ${!own&&aff>=100?`<br><select data-name="${k}">${sp.names.map((n,i)=>`<option value="${i}">${E(n)}</option>`).join("")}</select> <button type="button" class="pri" data-adopt="${k}">${E(L("데려오기","Adopt"))}</button>`:""}
      ${own?`<br><button type="button" data-follow="${k}" ${s.cur===k?"disabled":""}>${E(L("데리고 다니기","Take along"))}</button> ${ACC.map(a=>`<button type="button" data-acc="${k}:${a.id}" ${plv(own)<a.lv?"disabled":""} ${own.acc===a.id?'class="pri"':""}>${E(a.n)}${plv(own)<a.lv?" Lv"+a.lv:""}</button>`).join(" ")}`:""}</div>`;}).join("");
  K.card("🐾 "+L("캠퍼스 동반자","Campus Companions"),nb?L("근처에 {s}","Nearby: {s}",SPECIES[nb].n):L("함께 걸은 거리 {#}m","Walked together {#} m",Math.round(s.walk)),`${rows}
    <p><b>${E(L("먹이 사기","Buy food"))}</b> ${Object.entries(FOODS).map(([f,F])=>`<button type="button" data-buy="${f}">${E(F.n)} ×3 ${E(K.won(F.p*3))}</button>`).join(" ")}</p>
    <p class="note">${E(L("고양이는 캠퍼스 고양이 곁, 오리는 자하연, 까치는 버들골, 다람쥐는 야외식물원에서 만나요. 일요일 10~17시 버들골에서 펫 자랑 대회(주 1회), 최고 {#}점.","Cats by the campus cats, ducks at Jahayeon, magpies at Beodeulgol, squirrels at the outdoor garden. Pet show at Beodeulgol on Sundays 10 to 17 (weekly), best {#}.",s.best))}</p>`);
  const cb=$("cbody"),on=(q,f)=>cb.querySelectorAll(q).forEach(b=>b.onclick=()=>f(b));
  on("[data-buy]",b=>{buy(b.dataset.buy);open();});
  on("[data-feed]",b=>{const [k,f]=b.dataset.feed.split(":");const r=feed(k,f);if(r)K.toast(r.fav?L("🐾 정말 좋아해요! 친밀도 {#}","🐾 Loves it! Affinity {#}",r.aff):L("🐾 냠냠. 친밀도 {#}","🐾 Munch. Affinity {#}",r.aff));open();});
  on("[data-pat]",b=>{pet(b.dataset.pat);open();});
  on("[data-adopt]",b=>{const k=b.dataset.adopt;const sel=cb.querySelector(`[data-name="${k}"]`);const nm=SPECIES[k].names[sel?+sel.value:0];if(adopt(k,nm))K.toast(L("🐾 {s}이(가) 이제 함께 다녀요!","🐾 {s} will walk with you now!",nm));open();});
  on("[data-follow]",b=>{follow(b.dataset.follow);open();});
  on("[data-acc]",b=>{const [k,a]=b.dataset.acc.split(":");const o=s.own[k];if(o){o.acc=o.acc===a?null:a;ST.save();if(s.cur===k)follow(k);}open();});
  if(cur()&&showOpen()&&atBudle()&&s.showW!==Math.floor(d/7))K.act("🏆 "+L("펫 자랑 대회 나가기","Enter the pet show"),trickGame,true);
  if(s.cur)K.act(L("혼자 다니기","Go solo"),()=>{follow(null);open();});K.act(L("닫기","Close"),()=>g.closeCard());}

K.ready(g=>{setInterval(tick,1000);(function loop(){try{frame();}catch(_){}requestAnimationFrame(loop);})();
  K.spot(()=>{const n=near();return !!n&&!S().own[n]&&$("card").hidden;},()=>open(),()=>L("🐾 {s}에게 다가가기","🐾 Approach the {s}",SPECIES[near()].n));
  K.entry("pets",{icon:"🐾",label:L("캠퍼스 동반자","Companions"),sub:L("고양이, 오리, 까치, 다람쥐 길들이기와 펫 자랑 대회","Befriend cats, ducks, magpies, squirrels and enter the pet show"),fn:()=>open(),badge:()=>cur()?cur().name:""});});
window.Pets={open,SPECIES,FOODS,ACC,get S(){return S();},near,buy,feed,pet,adopt,follow,perk,walk,show,showScore,plv,cur};
})();
