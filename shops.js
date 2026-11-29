/* 관악 상점 (shops.js) — window.Shops
   사용자 "상점 개념도 넣고". 학교 곳곳 상점을 한 가지 화면(사기, 팔기 탭)으로.
   - 상점 목록은 items-data.js SHOPS: 생협 매점, 학관 문구점, 서점, 기념품 샵, 단과대 매점과 자판기, 관악사 매점, 정문 밖 노점(날마다 품목이 바뀜).
     건물 상점은 그 건물 카드에 버튼, 정문 밖 노점은 그 자리에서 E.
   - 기존 가게 흡수: rpg-world의 생협 매점과 교보문고(shopCard가 Shops.legacy로 넘긴다), 전설 팩 가게(Legends.L.shops, 20집 데자와 자판기 등)는
     같은 건물 상점에 품목과 값을 합치고 Legends 목록에서는 뺀다(건물 카드 버튼이 둘 생기지 않게). 조건(when)이 있는 가게는 따로 둔다.
   - 시세: 기준 값 × 상점 배율 × 요일(금요일 10% 할인, 주말 5% 할인) × 축제(Festival.active() 15% 할인) × 인맥 할인(인맥 20당 1%, 최대 10%) × 장비 특성 buy.
     할인을 다 합쳐도 기준 값의 60% 아래로는 안 내려간다.
   - 팔기: 판매가는 기준 값의 35%(장비 특성 sell로 조금 더), 하루 30번, 돈은 Balance.grant("trade")(하루 4만 원 넘으면 크게 줄어듦). 사는 값보다 늘 낮아 사고팔기로 돈이 불지 않는다.
   - 치트: Cheat.need/cost. 레시피 쪽지("r:")는 사면 바로 레시피를 배운다.
   저장: RPGSave.register("shops"). API: window.Shops = {S, list(), open(id), legacy(where,back,list), price(shop,key), sellPrice(key), buy(shop,key), sell(shop,key), absorb()} */
(function(){
"use strict";
if(window.Shops)return;
const ID=window.ItemsData;if(!ID)return;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);
let G=null,X=null,R=null;
const SHOPS=ID.SHOPS.map(s=>({...s,sell:s.sell.slice(),px:{}}));
const BY=Object.fromEntries(SHOPS.map(s=>[s.id,s]));
let S={v:1,day:-1,n:0,money:0,tot:0};
const I=()=>window.Items;const ITEMS=()=>T_(()=>window.RPGX._.ITEMS,{});
const cheatNeed=n=>T_(()=>window.Cheat.need(n),n),cheatCost=n=>T_(()=>window.Cheat.cost(n),n);
const isMat=k=>k.startsWith("m:"),isRec=k=>k.startsWith("r:");
const keyId=k=>k.replace(/^[mr]:/,"");
function nameOf(k){if(isMat(k))return T_(()=>I().name(keyId(k)),keyId(k));if(isRec(k)){const r=ID.RECIPES.find(x=>x.id===keyId(k));return "레시피 쪽지: "+(r?r.n:keyId(k));}return (ITEMS()[k]||{n:k}).n;}
function descOf(k){if(isMat(k))return (ID.MAT[keyId(k)]||{d:""}).d;if(isRec(k)){const r=ID.RECIPES.find(x=>x.id===keyId(k));return r?`${ID.STATIONS[r.st].n}에서 만드는 법. ${r.out.d}`:"";}return (ITEMS()[k]||{d:""}).d||"";}
function rarOf(k){if(isRec(k))return 2;if(isMat(k))return (ID.MAT[keyId(k)]||{rar:0}).rar;return ITEMS()[k]&&ITEMS()[k].rar||0;}
function baseVal(sh,k){if(sh&&sh.px[k]!=null)return sh.px[k];if(isMat(k))return (ID.MAT[keyId(k)]||{v:500}).v*2.2;   // 재료는 사는 값이 비싸다(드랍, 채집이 주 공급)
  if(isRec(k)){const r=ID.RECIPES.find(x=>x.id===keyId(k));return r?3000+r.tier*4000:5000;}return T_(()=>ITEMS()[k].v,3000)||3000;}
function mods(){const out=[];let m=1;const wd=T_(()=>G.wday(),0);if(wd===4){m*=.9;out.push("금요일 10%");}else if(wd>=5){m*=.95;out.push("주말 5%");}
  const f=T_(()=>window.Festival.active(),null);if(f){m*=.85;out.push((f.n||f.name||"축제")+" 15%");}
  const rep=T_(()=>G.P.rep,0)||0;const rd=Math.min(.1,Math.max(0,rep)/2000);if(rd>=.01){m*=1-rd;out.push(`인맥 ${Math.round(rd*100)}%`);}
  const pb=T_(()=>I().perk("buy"),0);if(pb>0){m*=1-Math.min(.15,pb);out.push(`장비 ${Math.round(Math.min(.15,pb)*100)}%`);}
  return {m:Math.max(.6,m),txt:out};}
const price=(sh,k)=>Math.max(100,Math.round(baseVal(sh,k)*mods().m/100)*100);
function sellBase(k){if(isMat(k))return T_(()=>I().val(keyId(k)),300);return T_(()=>ITEMS()[k].v,1000)||1000;}
const sellPrice=k=>Math.max(50,Math.round(sellBase(k)*.35*(1+Math.min(.25,T_(()=>I().perk("sell"),0)))/10)*10);
const roll=()=>{const d=T_(()=>G.dayIdx(),0);if(S.day!==d){S.day=d;S.n=0;S.money=0;}};
const SELL_N=30;
function stock(sh){let l=sh.sell.filter(k=>!(isRec(k)&&T_(()=>I().S.known[keyId(k)],false))&&(isMat(k)||isRec(k)||ITEMS()[k]));
  if(sh.rotate){const d=T_(()=>G.dayIdx(),0);let h=d*2654435761>>>0;const a=l.slice();l=[];while(a.length&&l.length<6){h=(h*1103515245+12345)>>>0;l.push(a.splice(h%a.length,1)[0]);}}
  return l;}
function buy(sh,k){sh=typeof sh==="string"?BY[sh]:sh;const p=price(sh,k);const P=G.P;if(P.pay<cheatNeed(p)){G.toast("관악페이가 모자라요");return false;}
  P.pay-=cheatCost(p);if(isMat(k))I().add(keyId(k),1);else if(isRec(k))I().learn(keyId(k));else{T_(()=>window.RPGX._.give(k,true));G.toast("아이템 획득: "+nameOf(k));}
  T_(()=>window.__audio.play("good"));return true;}
function sellable(sh){const out=[];const W=T_(()=>window.RPGX._.W,null);const it=ITEMS();
  if(sh.buy!=="craft")for(const m of ID.MATS){const n=T_(()=>I().count(m.id),0);if(n>0)out.push(["m:"+m.id,n]);}
  if(sh.buy!=="mat"&&W){const c={};for(const id of W.bag)c[id]=(c[id]||0)+1;for(const id in c){const d=it[id];if(!d)continue;if(sh.buy==="craft"&&!/^cr_/.test(id))continue;out.push([id,c[id]]);}}
  return out;}
function sell(sh,k){roll();sh=typeof sh==="string"?BY[sh]:sh;if(S.n>=SELL_N&&!T_(()=>R.role==="president",false)){G.toast(`오늘은 더 팔 수 없어요 (하루 ${SELL_N}번)`);return false;}
  const p=sellPrice(k);if(isMat(k)){if(!I().take(keyId(k),1))return false;}else{const W=window.RPGX._.W;const i=W.bag.indexOf(k);if(i<0)return false;W.bag.splice(i,1);}
  let got=p;const B=window.Balance;if(B&&B.grant){if(B.caps&&!B.caps.trade)B.caps.trade={label:"사고팔기",xp:0,money:40000,rep:0,free:999};got=(B.grant("trade","shop:"+sh.id,{money:p})||{}).money||0;}else G.P.pay+=p;
  S.n++;S.money+=got;S.tot+=got;if(got<p)G.toast(got>0?`오늘 판 돈이 많아 ${got.toLocaleString()}원만 받았다`:"오늘은 장터 시세가 바닥이다. 내일 다시");
  T_(()=>window.__audio.play("coin"));return got;}
let tab="buy";
function open(id,back){const sh=typeof id==="string"?BY[id]:id;if(!sh)return false;roll();back=back||(()=>G.P.inside?G.renderBuildingCard(G.P.inside):G.closeCard());
  const md=mods();const P=G.P;let body=`<div class="sh-tabs"><button type="button" data-sht="buy" class="${tab==="buy"?"on":""}">사기</button><button type="button" data-sht="sell" class="${tab==="sell"?"on":""}">팔기</button></div>`;
  body+=md.txt.length?`<p class="note">오늘 할인: ${md.txt.map(E).join(", ")}</p>`:"";
  if(tab==="buy"){const l=stock(sh);body+=`<div class="perks">${l.map(k=>`<button type="button" data-shb="${E(k)}" style="box-shadow:inset 3px 0 0 ${ID.RAR[rarOf(k)].c}"><b>${E(nameOf(k))}</b>, ${price(sh,k).toLocaleString()}원${isMat(k)?` <small>(가진 것 ${T_(()=>I().count(keyId(k)),0)})</small>`:""}<br><small>${E(descOf(k))}</small></button>`).join("")||'<p class="note">오늘은 살 것이 없어요.</p>'}</div>${sh.rotate?'<p class="note">노점 품목은 날마다 바뀐다.</p>':""}`;}
  else{const l=sellable(sh);body+=`<p class="note">오늘 판 횟수 ${S.n}/${SELL_N}, 받은 돈 ${S.money.toLocaleString()}원. ${sh.buy==="mat"?"이 가게는 재료만 사들인다.":sh.buy==="craft"?"이 가게는 만든 물건과 기념품만 사들인다.":""} 장착 중인 장비는 팔 수 없다.</p>
    <div class="perks">${l.map(([k,n])=>`<button type="button" data-shs="${E(k)}" style="box-shadow:inset 3px 0 0 ${ID.RAR[rarOf(k)].c}"><b>${E(nameOf(k))}</b> ×${n}, ${sellPrice(k).toLocaleString()}원에 팔기</button>`).join("")||'<p class="note">팔 것이 없어요.</p>'}</div>`;}
  G.cardOpen(`${sh.e||"🛒"} ${sh.n}`,"관악페이 "+P.pay.toLocaleString()+"원",body);
  const cb=$("cbody");cb.onclick=e=>{const t=e.target.closest("button");if(!t)return;if(t.dataset.sht){tab=t.dataset.sht;open(sh,back);}else if(t.dataset.shb){buy(sh,t.dataset.shb);open(sh,back);}else if(t.dataset.shs){sell(sh,t.dataset.shs);open(sh,back);}};
  G.act("🎒 가방",()=>T_(()=>window.RPGX._.bagCard()));G.act("돌아가기",()=>{cb.onclick=null;back();},true);return true;}
/* rpg-world 상점: 생협은 coop, 교보문고는 그 목록 그대로 */
function legacy(where,back,list){if(/생협/.test(where||""))return open("coop",back);
  let sh=BY.bookpoint;if(!sh){sh=BY.bookpoint={id:"bookpoint",n:where||"서점",e:"📖",buy:"mat",sell:list.map(x=>x[0]),px:Object.fromEntries(list.map(x=>[x[0],x[1]]))};SHOPS.push(sh);}return open(sh,back);}
/* 전설 팩 가게 흡수 */
function absorb(){const L=T_(()=>window.Legends.L,null);if(!L||!L.shops||!L.shops.length)return 0;let n=0;
  for(const id in L.items||{})if(!ITEMS()[id])ITEMS()[id]=L.items[id];
  for(let i=L.shops.length-1;i>=0;i--){const sh=L.shops[i];const dg=sh.at&&sh.at.dong;let tgt=!sh.when&&dg?SHOPS.find(s=>s.at.dong===String(dg)&&s.id!=="stationery"):null;
    if(!tgt){tgt={id:"lg_"+sh.id,n:sh.name,e:sh.emoji||"🛒",at:{lg:sh.at},when:sh.when,buy:"all",sell:[],px:{}};SHOPS.push(tgt);BY[tgt.id]=tgt;}
    for(const [k,p] of sh.sell||[]){if(!tgt.sell.includes(k))tgt.sell.push(k);tgt.px[k]=p;}
    L.shops.splice(i,1);n++;}
  return n;}
function shopsAt(b){const ds=[b.dong,...(b.al||[])].filter(Boolean).map(String);return SHOPS.filter(s=>{if(s.at.dong)return ds.includes(s.at.dong);
  if(s.at.lg){const pl=T_(()=>window.Legends.place(s.at.lg),null);return !!pl&&pl.b===b&&(!s.when||T_(()=>window.Legends.cond(s.when,s.id),true));}return false;});}
function ptOf(sh){if(sh.at.point!=="gate"||!G.GATE)return null;const o=sh.at.off||[0,0];return [G.GATE[0]+o[0],G.GATE[1]+o[1]];}
function nearPt(){const P=G.P;for(const s of SHOPS){const c=s.at.point&&ptOf(s);if(c&&Math.hypot(P.x-c[0],P.z-c[1])<9)return s;}return null;}
let stall=null;
function stallMesh(){if(stall||!window.THREE||!G.scene)return;const sh=BY.gate_stall;const c=sh&&ptOf(sh);if(!c)return;const g=new THREE.Group();
  const y=T_(()=>G.hAt(c[0],c[1]),0);const wood=new THREE.MeshLambertMaterial({color:"#8a5a33"}),cloth=new THREE.MeshLambertMaterial({color:"#c8463c"});
  const t=new THREE.Mesh(new THREE.BoxGeometry(2.4,.9,1.1),wood);t.position.y=.45;g.add(t);const roof=new THREE.Mesh(new THREE.BoxGeometry(2.8,.12,1.6),cloth);roof.position.y=2.2;g.add(roof);
  for(const sx of [-1.25,1.25]){const p=new THREE.Mesh(new THREE.BoxGeometry(.08,2.2,.08),wood);p.position.set(sx,1.1,.6);g.add(p);}
  g.position.set(c[0],y,c[1]);G.scene.add(g);stall=g;}
function css(){if($("sh-css"))return;const st=document.createElement("style");st.id="sh-css";st.textContent=`.sh-tabs{display:flex;gap:6px;margin:2px 0 6px}.sh-tabs button{flex:1;padding:5px;border-radius:8px;border:1px solid #556;background:transparent;color:inherit}.sh-tabs button.on{background:#2ec4b6;color:#10161e;border-color:#2ec4b6;font-weight:700}`;document.head.appendChild(st);}
function boot(){X=window.RPGX;G=window.__g;R=window.__rpg;if(!X||!X._||!G||!G.P||!R||!window.Items||!window.RPGSave){setTimeout(boot,200);return;}
  css();try{RPGSave.register("shops",{collect:()=>({...S}),apply:o=>{if(o&&o.v===1)S={...S,...o};}});}catch(_){}
  const bc=X.bcard;X.bcard=b=>{const r=bc?bc(b):undefined;try{if(R.started)for(const s of shopsAt(b)){if(s.id==="coop"&&b===G.SU)continue;G.act(`${s.e} ${s.n}`,()=>open(s,()=>G.renderBuildingCard(b)));}}catch(e){console.warn("[Shops]",e);}return r;};
  const ia=X.interact;X.interact=(...a)=>{const P=G.P;if(!P.inside&&!P.riding){const s=nearPt();if(s){open(s,G.closeCard);return true;}}return ia?ia(...a):undefined;};
  const hi=X.hint;X.hint=h=>{const P=G.P;if(!h&&!P.inside&&!P.riding){const s=nearPt();if(s)return `<kbd>E</kbd> ${s.e} ${E(s.n)}`;}return hi?hi(h):undefined;};
  absorb();setInterval(()=>{absorb();if(R.started)stallMesh();},2000);console.log("[Shops] ready");}
window.Shops={get S(){return S;},list:()=>SHOPS,BY,open,legacy,price,sellPrice,buy,sell,stock,sellable,absorb,shopsAt,mods};
boot();
})();
