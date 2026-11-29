/* 관악 아이템 드랍, 채집, 제작 (items.js) — window.Items
   사용자 "아이템 드랍이나 아이템 제조 등 컨셉도 넣자", "장비도 학과나 다양한 곳의 재료를 모아야 할 수 있고, 그 내용이 각 학과의 특성에 있으면".
   자료는 items-data.js(window.ItemsData). 상점은 shops.js.
   - 재료는 rpg-deep.js의 재료 주머니(X._deep.D.mat, X._deep.MATS)에 같이 넣는다. 저장 파일 inventory.materials에 그대로 실리고 기존 레시피, 꾸러미, 선물도 계속 쓴다.
   - 드랍 원천(다른 모듈을 고치지 않고 상태 값을 지켜본다):
       몬스터 기세 꺾기(Wild.mons의 st "down", 그 자리에 떨어짐), 보스 승리(rpg-world 보스, CampusLife S.boss),
       고난도 지역, 던전 층(X._deep.D.wins), 고난도 지역, 연쇄 보스 완주(Peak.Z.deep.boss, Z.raid.clears), 사건 참여(CampusLife S.inc, Legends S.events, R.evDone),
       알바 완료(Gigs.S.n). 월드 드랍은 반짝이는 조각으로 떨어지고 걸어가면 줍는다(자동 줍기 끄면 E). 카드 안 전투 드랍은 바로 가방에.
   - 등급 확률: 표의 가중치에 등급 운(능력치 운, 스킬트리 '사건 운', 장비 특성 luck)을 곱한다. 하루 상한: Balance 종류 "loot"(item 45개, 넘으면 20%).
   - 채집 지점(나무, 꽃, 물가, 학과 상자)은 월드에 떠 있는 표시, E로 채집, 실제 시간 몇 분 뒤 다시 생긴다.
   - 제작대: 건물 카드에 '제작' 버튼(공대 공방 301, 302동, 미대 작업실 50, 51동, 학생회관 동아리방 63동, 기숙사 부엌 919, 900동과 관악사, 생협 공방 920동).
     제작은 타이밍 미니게임으로 품질(보통, 좋음, 걸작). 손재주 솜씨(Grow hand), 스킬트리 손재주 갈래, 장비 특성 craft가 구간을 넓힌다.
   - 레시피 해금: 재료를 모두 한 번씩 얻으면 저절로, 상점 레시피 쪽지와 보스 전리품, 스킬트리 손재주 갈래 단계.
   - 치트(혼자 하기)일 때 제작 카드에서 '재료 없이 만들기'를 켤 수 있다. 멀티: 드랍과 채집은 각자 화면에만 생기고 서버로 보내지 않는다.
   저장: RPGSave.register("items") + localStorage "gwanak-items-v1". 자동 테스트(webdriver)에서는 미니게임을 건너뛰고 '좋음'.
   API: window.Items = {S, D, add(id,n), take(id,n), count(id), name(id), rar(id), color(id), val(id), roll(src,ctx), dropAt(x,z,id), gather(id),
        canMake(rid), craft(rid,q), stationsAt(b), craftCard(st), notebook(), perk(k), today(), equipInfo(), bagExtra(), inspect(id), GP(지점 목록)} */
(function(){
"use strict";
if(window.Items)return;
const ID=window.ItemsData;if(!ID){console.warn("[Items] items-data.js 없음");return;}
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);
const rr=()=>Math.random();
const AUTO=!!navigator.webdriver;
const KEY="gwanak-items-v1";
let G=null,A=null,R=null,X=null,XD=null;
const S0=()=>({v:1,day:-1,drop:0,known:{},seen:{},made:{},gat:{},auto:true,cheatMats:false,tot:{drop:0,craft:0,gather:0},best:0});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(_){}
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}},300);};
const toast=t=>{try{G.toast(t);}catch(_){}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};

/* ───────── 아이템 정의 ───────── */
const QN=["","보통","좋음","걸작"];
const ITEMS=()=>T_(()=>window.RPGX._.ITEMS,null);
const recipeById=Object.fromEntries(ID.RECIPES.map(r=>[r.id,r]));
const matVal=need=>Object.entries(need).reduce((a,[k,n])=>a+((ID.MAT[k]||{v:500}).v*n),0);
const matRar=need=>Math.max(0,...Object.keys(need).map(k=>(ID.MAT[k]||{rar:0}).rar));
function gearQ(o,q){const fx={...(o.fx||{})};const pk={...(o.pk||{})};const ks=Object.keys(fx).sort((a,b)=>fx[b]-fx[a]);const k1=ks[0]||"LUK";const k2=ks[1]||(k1==="LUK"?"CHA":"LUK");
  if(q>=2)fx[k1]=(fx[k1]||0)+1;if(q>=3){fx[k2]=(fx[k2]||0)+1;for(const k in pk)pk[k]=Math.round(pk[k]*150)/100;}
  const SN={STA:"체력",INT:"지능",CHA:"매력",LUK:"운"};const st=Object.keys(fx).map(k=>`${SN[k]} +${fx[k]}`).join(", ");
  const PKN={craft:"제작 품질",luck:"드랍 운",gather:"채집",sell:"판매가",buy:"구매 할인",gig:"알바 수입",busk:"버스킹 수입",talk:"말솜씨 솜씨",study:"공부 솜씨"};
  const pt=Object.keys(pk).map(k=>`${PKN[k]||k} +${Math.round(pk[k]*100)}%`).join(", ");
  return {fx,pk,txt:st+(pt?", "+pt:"")};}
const itemId=(rid,q)=>"cr_"+rid+(q>=2?"_q"+q:"");
function defItems(){const I=ITEMS();if(!I)return false;
  for(const r of ID.RECIPES){const o=r.out,v=Math.round(matVal(r.need)*1.1),rar=Math.min(4,Math.max(matRar(r.need),r.tier-1));
    if(r.cat==="gear"){for(const q of [1,2,3]){const g=gearQ(o,q);const base=o.d.split(". ")[0].replace(/\.$/,"");
        I[itemId(r.id,q)]={n:r.n+(q>1?` (${QN[q]})`:""),slot:o.slot,fx:g.fx,pk:g.pk,d:base+". "+g.txt+(q>1?`, ${QN[q]} 품질`:""),rar:Math.min(4,rar+(q===3?1:0)),v:Math.round(v*[0,1,1.3,1.8][q]),cr:r.id,q,dept:1};}}
    else I[itemId(r.id,1)]={...o,n:r.n,rar,v,cr:r.id,q:1};}
  // 기존 아이템에 등급과 값
  const PR={americano:2500,kimbap:1500,choco:800,energy:2200,seat:1000,hoodie:39000,sneakers:49000,boots:79000,glasses:25000};
  for(const id in I){const it=I[id];if(!it||it.rar!=null)continue;const s=Object.values(it.fx||{}).reduce((a,b)=>a+b,0);
    it.rar=it.slot==="use"?0:s>=6?3:s>=4?2:s>=2?1:0;if(/reviewer_pen|boar_tusk|exam_crown|audit_badge|eval_plaque|seat_army|ai_chip/.test(id))it.rar=3;
    if(it.v==null)it.v=PR[id]||(it.slot==="use"?Math.max(800,(it.st||10)*60):3000+s*4000);}
  return true;}
defItems();

/* ───────── 재료 주머니 ───────── */
const xd=()=>XD||(XD=T_(()=>window.RPGX._deep,null));
const MATS=()=>xd()?XD.MATS:null;
function syncMats(){const M=MATS();if(!M)return;for(const m of ID.MATS)if(!M[m.id])M[m.id]=m.n;}
const count=id=>T_(()=>xd().D.mat[id]||0,0);
const nameOf=id=>ID.MAT[id]?ID.MAT[id].n:T_(()=>ITEMS()[id].n,id);
const rarOf=id=>ID.MAT[id]?ID.MAT[id].rar:T_(()=>ITEMS()[id].rar||0,0);
const colorOf=id=>ID.RAR[rarOf(id)||0].c;
const valOf=id=>ID.MAT[id]?ID.MAT[id].v:T_(()=>ITEMS()[id].v||1000,1000);
function add(id,n,opt){n=n||1;if(!xd()||!ID.MAT[id])return 0;syncMats();XD.D.mat[id]=(XD.D.mat[id]||0)+n;const first=!S.seen[id];S.seen[id]=(S.seen[id]||0)+n;
  if(!(opt&&opt.quiet))pop(id,n,first);if(first)unlockCheck();save();return n;}
function take(id,n){n=n||1;if(!xd()||count(id)<n)return false;XD.D.mat[id]-=n;if(XD.D.mat[id]<=0)delete XD.D.mat[id];return true;}

/* 획득 팝업 */
let popBox=null;
function pop(id,n,first){try{if(!popBox){popBox=document.createElement("div");popBox.id="it-pop";document.body.appendChild(popBox);}
  const m=ID.MAT[id]||{e:"🎁",n:nameOf(id),rar:rarOf(id)};const r=ID.RAR[m.rar||0];const d=document.createElement("div");d.className="it-pl";
  d.innerHTML=`<span>${m.e||"🎁"}</span> <b style="color:${r.c}">${E(m.n)}</b>${n>1?" ×"+n:""} <small>${E(r.n)}${first?", 처음":""}</small>`;popBox.appendChild(d);
  while(popBox.children.length>5)popBox.firstChild.remove();setTimeout(()=>{d.classList.add("out");setTimeout(()=>d.remove(),500);},2600);
  snd(m.rar>=3?"badge":"good");}catch(_){}}

/* ───────── 운, 특성, 하루 상한 ───────── */
function perk(k){let v=T_(()=>+window.Skills.bon("i_"+k)||0,0);const W=T_(()=>window.RPGX._.W,null),I=ITEMS();if(!W||!I)return v;for(const s in W.eq){const it=I[W.eq[s]];if(it&&it.pk&&it.pk[k])v+=it.pk[k];}return v;} /* 스킬트리, 직업 기술, 버프의 i_ 키(skills-ext.js)도 더한다 */
const stat=k=>T_(()=>window.RPGX._.stat(k),3);
function luck(){return 1+Math.max(0,stat("LUK")-3)*0.03+T_(()=>window.Tree.bon("luck"),0)*3+perk("luck");}
function caps(){const C=T_(()=>window.Balance.caps,null);if(!C)return;if(!C.loot)C.loot={label:"아이템 드랍",xp:0,money:0,rep:0,item:45,free:999};if(!C.trade)C.trade={label:"사고팔기",xp:0,money:40000,rep:0,free:999};}
const dayNow=()=>T_(()=>G.dayIdx(),0);
let seq=0;
function gate(src,n){if(T_(()=>R.role==="president",false))return n;
  if(dayNow()!==S.day){S.day=dayNow();S.drop=0;}
  let out=n;if(window.Balance&&Balance.gate){caps();out=T_(()=>Balance.gate("loot",src+":"+(++seq),n,"item"),n);}else if(S.drop>=45)out=0;
  S.drop+=out;S.tot.drop+=out;if(out<n&&!gate.warned){gate.warned=1;toast("📉 오늘은 주울 만큼 주웠다. 드랍이 크게 줄어요 (내일 회복)");}save();return Math.max(0,Math.floor(out));}
/* 가중치 표에서 하나: 높은 등급일수록 운을 더 곱한다 */
function pickPool(pool){const L=luck();let tot=0;const w=pool.map(([id,wt])=>{const r=(ID.MAT[id]||{rar:0}).rar;const x=wt*(r>=2?Math.pow(L,r-1):1);tot+=x;return x;});
  let t=rr()*tot;for(let i=0;i<pool.length;i++){t-=w[i];if(t<=0)return pool[i][0];}return pool[pool.length-1][0];}
const night=()=>{const h=T_(()=>G.hourOf(),12);return h>=20||h<4;};
function nearDept(r){if(!G||!G.P||!G.BYDONG)return null;const P=G.P;let best=null,bd=r||160;for(const d of ID.DEPTS)for(const dg of d.dong){const b=G.BYDONG.get(dg);if(!b||!b.c)continue;const dd=Math.hypot(P.x-b.c[0],P.z-b.c[1]);if(dd<bd){bd=dd;best=d;}}return best;}
function poolFor(src,ctx){ctx=ctx||{};const SRC=ID.SOURCES[src]||ID.SOURCES.event;let pool=(SRC.pool||[]).slice();
  if(src==="wild"){const w=ctx.w||{};const cat=w.fairy?"fairy":w.mon?"mon":w.animal?"animal":w.tier===3?"legend":"daily";
    pool=(ID.WILD_DROP[w.id]||ID.WILD_CAT[cat]).map(id=>[id,(ID.MAT[id]||{rar:0}).rar>=3?1.2:4]);if(w.fairy)pool.push(["fairy_dust",1.5]);}
  if(src==="gig")pool=(ID.GIG_DROP[ctx.id]||["paper","bean"]).map(id=>[id,3]);
  if(src==="event"||src==="wild"){const d=nearDept(150);if(d)for(const m of d.mats)pool.push([m,m.startsWith("m_")?.4:src==="event"?3:.8]);}
  if(night())pool.push(["meteor",src==="wild"?.03:.05]);
  T_(()=>{const j=G.JAHA;const c=j&&(j.c||j.p&&j.p[0]);if(c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<160)pool.push(["white_duck",.04]);});
  return pool;}
/* roll(src, ctx) → 재료 id 배열(하루 상한 적용 뒤) */
function roll(src,ctx){ctx=ctx||{};const SRC=ID.SOURCES[src]||ID.SOURCES.event;let p=SRC.p;if(src==="wild"&&ctx.w)p=Math.min(1,p+(ctx.w.tier||1)*.08);
  p*=Math.min(1.3,luck());if(rr()>p&&!ctx.force)return [];
  let n=SRC.cnt[0]+Math.floor(rr()*(SRC.cnt[1]-SRC.cnt[0]+1));if(src==="wild"&&ctx.w&&ctx.w.tier>=3)n++;if(ctx.shiny)n++;
  n=gate(src,n);const pool=poolFor(src,ctx);const out=[];for(let i=0;i<n;i++)out.push(pickPool(pool));return out;}
function grantList(list){for(const id of list)add(id,1);}

/* ───────── 월드 드랍, 채집 지점 ───────── */
const gy=(x,z)=>{let y=0;try{y=G.hAt(x,z);if(window.Roads&&Roads.lift)y+=Roads.lift(x,z)||0;}catch(_){}return y;};
let geoD=null,geoR=null,mats3={};const drops=[];const GP=[];
function mat3(c,op){const k=c+(op||1);if(!mats3[k]){mats3[k]=new THREE.MeshBasicMaterial({color:c,transparent:op<1,opacity:op||1,depthWrite:op<1?false:true});}return mats3[k];}
function geos(){if(geoD)return;geoD=new THREE.OctahedronGeometry(.26,0);geoR=new THREE.RingGeometry(.55,.75,18);geoR.rotateX(-Math.PI/2);}
function dropAt(x,z,id){if(!G||!G.scene||!window.THREE)return add(id,1);geos();if(drops.length>=14){const o=drops.shift();pickup(o,true);}
  const c=colorOf(id);const g=new THREE.Group();const m=new THREE.Mesh(geoD,mat3(c));m.position.y=.7;g.add(m);const ring=new THREE.Mesh(geoR,mat3(c,.55));ring.position.y=.06;g.add(ring);
  const a=rr()*6.28,r=.6+rr()*1.4;x+=Math.cos(a)*r;z+=Math.sin(a)*r;g.position.set(x,gy(x,z),z);G.scene.add(g);
  const o={id,x,z,g,m,t0:performance.now(),ph:rr()*6};drops.push(o);return o;}
function pickup(o,silent){const i=drops.indexOf(o);if(i>=0)drops.splice(i,1);try{G.scene.remove(o.g);}catch(_){}add(o.id,1,{quiet:!!silent&&false});}
const KIND_C={flower:"#ff9ad5",tree:"#9be27a",water:"#6cc8ff",crate:"#e8c06a"};
function anchorOf(at){try{if(at.dong){const b=G.BYDONG.get(at.dong);if(!b||!b.c)return null;const ni=G.nearestNode(b.c[0],b.c[1]);const n=G.NODES[ni];return n?[n[0],n[1]]:null;}
  if(at.area){const a=at.area==="자하연"?G.JAHA:G.BUDLE;if(!a)return null;if(a.c)return a.c;let x=0,z=0;for(const p of a.p){x+=p[0];z+=p[1];}return [x/a.p.length,z/a.p.length];}
  if(at.hike){const h=(window.RPG._.HIKE||[]).find(q=>q.id===at.hike);return h?h.c:null;}
  if(at.anchor==="gate")return G.GATE;if(at.anchor==="admin")return G.ADMIN&&G.ADMIN.c;if(at.anchor==="lib")return G.LIB&&G.LIB.c;if(at.anchor==="su")return G.SU&&G.SU.c;}catch(_){}return null;}
function buildGP(){if(GP.length||!G||!G.scene||!window.THREE)return;geos();
  for(const d of ID.GATHER){const c=anchorOf(d.at);if(!c)continue;let x=c[0]+((d.at.off||[0,0])[0]),z=c[1]+((d.at.off||[0,0])[1]);
    if(G.buildingAt&&T_(()=>G.buildingAt(x,z,2),false)){const n=G.NODES[G.nearestNode(x,z)];if(n){x=n[0]+2;z=n[1]+2;}}
    const col=KIND_C[d.kind]||"#fff";const g=new THREE.Group();const m=new THREE.Mesh(geoD,mat3(col));m.position.y=1.2;m.scale.setScalar(1.3);g.add(m);
    const ring=new THREE.Mesh(geoR,mat3(col,.5));ring.position.y=.06;ring.scale.setScalar(1.4);g.add(ring);g.position.set(x,gy(x,z),z);g.visible=false;G.scene.add(g);
    GP.push({d,x,z,g,m,ph:rr()*6});}}
const ready_=p=>!(S.gat[p.d.id]>Date.now());
function gather(id){const p=GP.find(q=>q.d.id===id);if(!p)return false;if(!ready_(p)){toast(`${p.d.n}: 아직 다시 자라는 중 (${Math.ceil((S.gat[p.d.id]-Date.now())/60000)}분)`);return false;}
  S.gat[p.d.id]=Date.now()+p.d.re*60000*(AUTO?0.01:1);let n=1+(rr()<perk("gather")+0.15?1:0);n=gate("gather",n);
  if(!n){toast("오늘은 채집을 충분히 했다. 내일 다시");save();return true;}
  const got=[];for(let i=0;i<n;i++)got.push(pickPool(p.d.mats));grantList(got);S.tot.gather+=n;
  T_(()=>window.Grow.add(p.d.kind==="crate"?"hand":"nav",2));save();return got;}
function nearGP(r){if(!G)return null;const P=G.P;let b=null,bd=r;for(const p of GP){const d=Math.hypot(P.x-p.x,P.z-p.z);if(d<bd){bd=d;b=p;}}return b;}
function nearDrop(r){if(!G)return null;const P=G.P;let b=null,bd=r;for(const o of drops){const d=Math.hypot(P.x-o.x,P.z-o.z);if(d<bd){bd=d;b=o;}}return b;}
let cullT=0;
function anim(){const t=performance.now()/1000,P=G.P;
  for(const o of drops){o.m.rotation.y=t*2+o.ph;o.m.position.y=.7+Math.sin(t*3+o.ph)*.12;}
  if(t-cullT>.5){cullT=t;for(const p of GP){const d=Math.hypot(P.x-p.x,P.z-p.z);p.g.visible=d<110&&ready_(p);}
    for(const o of drops.slice())if(performance.now()-o.t0>600000)pickup(o,true);}   // 10분 지나면 저절로 가방에
  for(const p of GP)if(p.g.visible){p.m.rotation.y=t*1.4+p.ph;p.m.position.y=1.2+Math.sin(t*2+p.ph)*.15;}
  if(S.auto&&!P.inside&&!P.riding){const o=nearDrop(1.8);if(o)pickup(o);}}

/* ───────── 원천 지켜보기 ───────── */
let base=null;
function snapshot(){const W=window.Wild,CL=T_(()=>window.CampusLife.S,{}),LG=T_(()=>window.Legends.S,{}),PK=T_(()=>window.Peak.Z,null),GI=T_(()=>window.Gigs.S,null);
  const sum=o=>Object.values(o||{}).reduce((a,b)=>a+(+b||0),0);
  return {wboss:T_(()=>window.RPGX._.W.boss.size,0),clb:sum(CL.boss),wins:T_(()=>XD.D.wins,0),deep:PK?(PK.deep.boss||0)+(PK.raid.clears||0):0,
    ev:sum(CL.inc)+sum(LG.events)+T_(()=>R.evDone.size,0),gig:GI?{...GI.n}:{},gtot:GI?GI.total||0:0};}
function rebase(){base=null;}
function poll(){if(!R||!R.started)return;const s=snapshot();if(!base){base=s;return;}const b=base;base=s;
  const card=(src,ctx,label)=>{const got=roll(src,ctx);if(got.length){grantList(got);if(label)T_(()=>window.Notify&&Notify.push({type:"reward",title:label,text:got.map(nameOf).join(", "),icon:"🎁",key:"items:"+src}));}return got;};
  if(s.wboss>b.wboss||s.clb>b.clb){const got=roll("boss",{});if(got.length){const P=G.P;if(s.clb>b.clb&&!P.inside)for(const id of got)dropAt(P.x+1,P.z+1,id);else grantList(got);}
    if(rr()<.35)learnRandom();}
  if(s.deep>b.deep){card("deepboss",{},"완주 전리품");if(rr()<.4)learnRandom();}
  else if(s.wins>b.wins)card("floor",{});
  if(s.ev>b.ev)card("event",{});
  for(const id in s.gig){const d=(s.gig[id]||0)-(b.gig[id]||0);if(d>0){card("gig",{id});gigPerk(id,s.gtot-b.gtot);}}
  // 몬스터: 기세가 꺾인 순간 그 자리에
  T_(()=>{for(const m of window.Wild.mons){if(m.st==="down"&&!m.__it){m.__it=1;const got=roll("wild",{w:m.w,shiny:m.shiny});for(const id of got)dropAt(m.x,m.z,id);}}});}
function gigPerk(id,earned){const k=perk("gig")+(id==="busk"?perk("busk"):0);if(!(k>0)||!(earned>0))return;const m=Math.round(earned*k/100)*100;if(m<100)return;
  const got=T_(()=>Balance.grant("gig","gig:gear",{money:m,why:"장비 특성"}),null);if(!got)G.P.pay+=m;toast(`🎒 장비 특성 덕분에 +${((got&&got.money)||m).toLocaleString()}원`);}

/* ───────── 레시피 ───────── */
function handRank(){return T_(()=>Object.values(window.Tree.NODES).filter(n=>n.br==="hand").reduce((a,n)=>a+window.Tree.rank(n.id),0),0);}
function unlockCheck(){const hr=handRank();const news=[];
  for(const r of ID.RECIPES){if(S.known[r.id])continue;const seen=Object.keys(r.need).every(k=>S.seen[k]);if(!seen)continue;
    if(r.un==="auto"||(r.un&&r.un.tree!=null&&hr>=r.un.tree)){S.known[r.id]=1;news.push(r.n);}}
  if(news.length){save();toast("📒 새 레시피: "+news.slice(0,3).join(", ")+(news.length>3?` 외 ${news.length-3}개`:""));}}
function learn(rid,silent){const r=recipeById[rid];if(!r||S.known[rid])return false;S.known[rid]=1;save();if(!silent)toast("📒 레시피를 배웠다: "+r.n);return true;}
function learnRandom(){const c=ID.RECIPES.filter(r=>r.un==="learn"&&!S.known[r.id]);if(!c.length)return false;return learn(c[Math.floor(rr()*c.length)].id);}
const cheatOn=()=>T_(()=>window.Cheat.free,false)&&S.cheatMats;
const canMake=rid=>{const r=recipeById[rid];return !!r&&(cheatOn()||Object.entries(r.need).every(([k,n])=>count(k)>=n));};
function unText(r){if(r.un==="auto")return "재료를 모두 한 번씩 손에 넣으면";if(r.un==="learn")return "상점 레시피 쪽지, 보스 전리품";if(r.un&&r.un.tree!=null)return `스킬트리 손재주 갈래 ${r.un.tree}단계 이상, 재료를 모두 본 뒤`;return "";}
function stationsAt(b){if(!b)return [];const ds=[b.dong,...(b.al||[])].filter(Boolean).map(String);const out=[];
  for(const [k,s] of Object.entries(ID.STATIONS))if(s.dong.some(d=>ds.includes(d))||(s.dorms&&T_(()=>G.DORMS.includes(b),false)))out.push(k);return out;}
const needTxt=r=>Object.entries(r.need).map(([k,n])=>{const ok=count(k)>=n;return `<span style="color:${ok?colorOf(k):"#ff9b9b"}">${E(nameOf(k))} ${count(k)}/${n}</span>`;}).join(", ");
const CATN={use:"소모품",gear:"장비",ride:"탈것 부품",quest:"퀘스트 물건",deco:"꾸미기"};
function craftCard(st,back){const s=ID.STATIONS[st];if(!s)return;back=back||(()=>G.P.inside?G.renderBuildingCard(G.P.inside):G.closeCard());
  const list=ID.RECIPES.filter(r=>r.st===st);const kn=list.filter(r=>S.known[r.id]);
  const ch=T_(()=>window.Cheat.free,false);
  G.cardOpen(`${s.e} ${s.n}`,`레시피 ${kn.length}/${list.length}, 손재주 ${T_(()=>window.Grow.lv("hand"),0)}`,`<p class="note">${E(s.d)}. 만들 때 타이밍을 맞추면 품질이 오른다(보통, 좋음, 걸작).</p>
    ${ch?`<label class="ui-chk"><input type="checkbox" id="it-cheat" ${S.cheatMats?"checked":""}> 치트: 재료 없이 만들기</label>`:""}<div class="perks" id="it-craft"></div>`);
  const cb=$("it-cheat");if(cb)cb.onchange=()=>{S.cheatMats=cb.checked;save();craftCard(st,back);};
  const box=$("it-craft");
  for(const r of list){const b=document.createElement("button");b.type="button";const it=ITEMS()[itemId(r.id,1)]||{};
    if(!S.known[r.id]){b.disabled=true;b.innerHTML=`<b>??? ${E(CATN[r.cat])}</b><br><small>해금: ${E(unText(r))}</small>`;box.appendChild(b);continue;}
    const ok=canMake(r.id);b.disabled=!ok;b.style.boxShadow=`inset 3px 0 0 ${ID.RAR[it.rar||0].c}`;
    b.innerHTML=`<b>${E(r.n)}</b> <small>${E(CATN[r.cat])}${S.made[r.id]?`, ${S.made[r.id]}번 만듦`:""}</small><br><small>${needTxt(r)}</small><br><small>${E(r.out.d)}</small>`;
    b.onclick=()=>mini(r,q=>{craft(r.id,q);resultCard(r,q,st,back);});box.appendChild(b);}
  G.act("📒 제작 수첩",()=>notebook(()=>craftCard(st,back)));G.act("돌아가기",back,true);}
/* 타이밍 미니게임 */
let mg=null;
function mini(r,done){if(!canMake(r.id)){toast("재료가 모자라요");return;}if(AUTO){done(2);return;}
  const hl=T_(()=>window.Grow.lv("hand"),0);const g3=Math.min(.2,.05+hl*.008+Math.min(10,handRank())*.006+perk("craft")),g2=Math.min(.5,g3+.16);const c=.25+rr()*.5;
  const spd=.75+r.tier*.25;
  G.cardOpen("🔨 "+r.n,"막대가 금색 칸에 올 때 멈추기",`<div class="it-mg"><i class="z2" style="left:${(c-g2/2)*100}%;width:${g2*100}%"></i><i class="z3" style="left:${(c-g3/2)*100}%;width:${g3*100}%"></i><b id="it-mk"></b></div>
    <p class="note">초록 칸은 좋음, 금색 칸은 걸작. 손재주 솜씨와 스킬트리 손재주, 공대 장비가 칸을 넓힌다.</p>`);
  const t0=performance.now();let pos=0,run=true;const step=()=>{if(!run)return;const t=(performance.now()-t0)/1000;const ph=(t*spd)%2;pos=ph<1?ph:2-ph;const mk=$("it-mk");if(!mk){run=false;return;}mk.style.left=(pos*100)+"%";requestAnimationFrame(step);};
  mg={stop:()=>{if(!run)return;run=false;const d=Math.abs(pos-c);done(d<=g3/2?3:d<=g2/2?2:1);}};requestAnimationFrame(step);
  G.act("⏹ 멈추기!",()=>mg.stop(),true);}
function craft(rid,q){const r=recipeById[rid];if(!r||!canMake(rid))return null;q=Math.max(1,Math.min(3,q|0||1));if(r.cat!=="gear")q=1;
  if(!cheatOn())for(const [k,n] of Object.entries(r.need))take(k,n);
  const id=itemId(rid,q);T_(()=>window.RPGX._.give(id,true));S.made[rid]=(S.made[rid]||0)+1;S.tot.craft++;if(q===3)S.best++;
  T_(()=>window.Grow.add("hand",3+r.tier*2+q));T_(()=>A.xp(6+r.tier*5+(q-1)*3,"제작"));if(q===3)T_(()=>G.badge("craft_master","첫 걸작"));
  if(S.tot.craft===10)T_(()=>G.badge("craft10","관악 공방 단골"));save();snd(q===3?"badge":"good");return id;}
function resultCard(r,q,st,back){const it=ITEMS()[itemId(r.id,q)]||{};G.cardOpen(q===3?"✨ 걸작!":"제작 완료",r.n,`<p><b style="color:${ID.RAR[it.rar||0].c}">${E(it.n)}</b></p><p class="note">${E(it.d||"")}</p>`);
  if(canMake(r.id))G.act("한 번 더",()=>mini(r,qq=>{craft(r.id,qq);resultCard(r,qq,st,back);}));G.act("🎒 가방",()=>T_(()=>window.RPGX._.bagCard()));G.act("제작대로",()=>craftCard(st,back),true);}
/* 제작 수첩: 모든 레시피와 장소, 재료 출처 */
function notebook(back){back=back||(()=>T_(()=>window.RPGX._.bagCard(),G.closeCard()));const by={};for(const r of ID.RECIPES)(by[r.st]=by[r.st]||[]).push(r);
  let h=`<p class="note">레시피 ${Object.keys(S.known).length}/${ID.RECIPES.length}, 만든 수 ${S.tot.craft}, 걸작 ${S.best}. 제작대 건물 카드에서 만든다.</p>`;
  for(const st in by){const s=ID.STATIONS[st];h+=`<h4 style="margin:6px 0 2px">${s.e} ${E(s.n)} <small>(${s.dong.join(", ")}동${s.dorms?", 관악사":""})</small></h4><ul class="note" style="margin:0;padding-left:18px">`;
    h+=by[st].map(r=>S.known[r.id]?`<li><b>${E(r.n)}</b>: ${needTxt(r)}</li>`:`<li>??? ${E(CATN[r.cat])} <small>(${E(unText(r))})</small></li>`).join("")+"</ul>";}
  h+=`<h4 style="margin:6px 0 2px">학과 재료</h4><ul class="note" style="margin:0;padding-left:18px">${ID.DEPTS.map(d=>`<li>${E(d.n)} (${d.dong.join(", ")}동): ${d.mats.map(m=>E(nameOf(m))).join(", ")}, 장비 특성 ${E(d.trait)}</li>`).join("")}</ul>`;
  G.cardOpen("📒 제작 수첩","레시피와 재료",h);G.act("돌아가기",back,true);}

/* ───────── 가방 카드 확장 (rpg-world bagCard 끝에서 부른다) ───────── */
function bagExtra(){const grid=$("bagGrid");if(!grid)return;const I=ITEMS();
  for(const b of grid.querySelectorAll("button[data-id]")){const it=I[b.dataset.id];if(it&&it.rar!=null)b.style.boxShadow=`inset 3px 0 0 ${ID.RAR[it.rar].c}`;}
  const have=ID.MATS.filter(m=>count(m.id)>0).sort((a,b)=>b.rar-a.rar||a.n.localeCompare(b.n));
  const box=document.createElement("div");box.className="it-bag";
  box.innerHTML=`<h4 style="margin:8px 0 3px">재료 주머니 <small class="note">${have.length}종, 오늘 주운 것 ${S.day===dayNow()?S.drop:0}</small></h4>`+
    (have.length?`<div class="it-chips">${have.map(m=>`<span class="it-chip" title="${E(m.d)}" style="border-color:${ID.RAR[m.rar].c}">${m.e} <b style="color:${ID.RAR[m.rar].c}">${E(m.n)}</b> ${count(m.id)}</span>`).join("")}</div>`:`<p class="note">몬스터 기세를 꺾거나 반짝이는 채집 지점에서 E를 누르면 재료가 모여요.</p>`)+
    `<p class="note">${ID.RAR.map(r=>`<span style="color:${r.c}">■</span> ${r.n}`).join(" ")}</p>`;
  grid.after(box);
  G.act("📒 제작 수첩",()=>notebook());G.act(S.auto?"자동 줍기 켬":"자동 줍기 끔",()=>{S.auto=!S.auto;save();T_(()=>window.RPGX._.bagCard());});}
function inspect(id){const it=ITEMS()[id];if(!it)return;toast(`${it.n}: ${it.slot==="deco"?"꾸미기 소품, 방이나 탈것 꾸미기에 쓴다":it.slot==="quest"?"부탁과 사건에 쓰는 물건":""}`);}
function equipInfo(){const W=T_(()=>window.RPGX._.W,null),I=ITEMS();if(!W)return {};const o={};for(const s in W.eq){const it=I[W.eq[s]];if(it)o[s]={id:W.eq[s],n:it.n,rar:it.rar||0,color:ID.RAR[it.rar||0].c,fx:it.fx||{},pk:it.pk||{},q:it.q||0};}return o;}

/* ───────── 저장, 붙이기 ───────── */
function collect(){return JSON.parse(JSON.stringify(S));}
function apply(o){S=S0();if(o&&o.v===1)Object.assign(S,o);save();rebase();}
function css(){if($("it-css"))return;const st=document.createElement("style");st.id="it-css";st.textContent=`
#it-pop{position:fixed;right:12px;top:38%;z-index:45;display:flex;flex-direction:column;gap:4px;pointer-events:none;font:13px/1.3 system-ui,sans-serif}
#it-pop .it-pl{background:rgba(18,24,32,.84);color:#e8edf2;padding:4px 9px;border-radius:9px;transition:opacity .5s,transform .5s}#it-pop .it-pl.out{opacity:0;transform:translateX(20px)}#it-pop small{opacity:.7}
.it-mg{position:relative;height:26px;background:#2a323e;border-radius:8px;margin:10px 0;overflow:hidden}.it-mg i{position:absolute;top:0;bottom:0}.it-mg .z2{background:#3f8f52}.it-mg .z3{background:#e2b23a}
.it-mg b{position:absolute;top:-2px;bottom:-2px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 6px #fff}
.it-chips{display:flex;flex-wrap:wrap;gap:4px}.it-chip{border:1px solid;border-radius:8px;padding:2px 6px;font-size:12px;background:rgba(255,255,255,.04)}
body.ui-clean #it-pop{display:none}`;document.head.appendChild(st);}
function boot(){X=window.RPGX;G=window.__g;A=window.RPG&&window.RPG._;R=window.__rpg;
  if(!X||!X._||!X._deep||!G||!G.P||!G.BYDONG||!G.NODES||!G.NODES.length||!A||!R||!window.RPGSave){setTimeout(boot,150);return;}
  XD=X._deep;defItems();syncMats();css();caps();
  try{RPGSave.register("items",{collect,apply});}catch(_){}
  const RS=window.RPGSave;for(const k of ["apply","load","importFile"])if(typeof RS[k]==="function"&&!RS[k].__it){const f=RS[k];RS[k]=function(){rebase();const r=f.apply(this,arguments);rebase();return r;};RS[k].__it=1;}
  const ch=(k,fn)=>{const f=X[k];X[k]=(...a)=>{const r=fn(...a);if(r!==undefined)return r;return f?f(...a):undefined;};};
  ch("interact",()=>{const P=G.P;if(P.inside||P.riding)return;const o=nearDrop(2.4);if(o){pickup(o);return true;}const p=nearGP(3.2);if(p){gather(p.d.id);return true;}});
  ch("hint",h=>{const P=G.P;if(h||P.inside||P.riding)return;const o=!S.auto&&nearDrop(2.4);if(o)return `<kbd>E</kbd> 줍기: ${E(nameOf(o.id))}`;
    const p=nearGP(3.2);if(p)return ready_(p)?`<kbd>E</kbd> 채집: ${E(p.d.n)}`:`${E(p.d.n)}: 다시 자라는 중 (${Math.ceil((S.gat[p.d.id]-Date.now())/60000)}분)`;});
  const bc=X.bcard;X.bcard=b=>{const r=bc?bc(b):undefined;try{if(R.started)for(const k of stationsAt(b)){const s=ID.STATIONS[k];G.act(`${s.e} 제작: ${s.n}`,()=>craftCard(k,()=>G.renderBuildingCard(b)));}}catch(e){console.warn("[Items]",e);}return r;};
  const fr=X.frame;let pt=0;X.frame=(...a)=>{const r=fr?fr(...a):undefined;try{if(R.started){buildGP();anim();const t=performance.now();if(t-pt>500){pt=t;poll();}}}catch(e){console.warn("[Items]",e);}return r;};
  const st=X.start;X.start=(...a)=>{const r=st?st(...a):undefined;rebase();return r;};
  setInterval(()=>{if(R.started)unlockCheck();},15000);
  console.log("[Items] ready");}
window.Items={get S(){return S;},D:ID,add,give:(id,n)=>add(id,n||1),take,count,name:nameOf,rar:rarOf,color:colorOf,val:valOf,roll,poolFor,pickPool,dropAt,gather,canMake,craft,learn,learnRandom,stationsAt,craftCard,notebook,
  perk,luck,today:()=>({day:S.day,drop:S.drop,cap:T_(()=>Balance.caps.loot.item,45)}),equipInfo,bagExtra,inspect,itemId,handRank,unlockCheck,collect,apply,GP,drops,get mg(){return mg;},_rebase:rebase};
boot();
})();
