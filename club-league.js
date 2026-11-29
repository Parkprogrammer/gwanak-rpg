/* 동아리 리그 (club-league.js) — window.ClubLeague
   클랜전 리그, 길드 레벨처럼 '각자 시간에 보태지만 동아리끼리 겨루는' 고리를 clubs.js(가입, 활동, 부스) 위에 얹는다(그 파일은 안 고침).
   - 대표 동아리: 가입한 동아리 중 하나(처음엔 첫 번째). 리그 점수는 대표 동아리에 쌓인다.
   - 점수: 동아리 활동(Clubs.C.actN 증가 ×15), 소개제 부스(boothN ×10), 그리고 주간 대결 두 가지(게임 하루에 하나씩 한 번):
       🎤 풍산마당 공연전: 버들골 풍산마당 무대 근처(36m)에서 박자 8마디. 점수 = 정확도.
       🍢 축제 부스 매출전: 학생회관 근처에서 손님 주문 맞추기 25초. 점수 = 매출.
   - 동아리 레벨: 대표 동아리 누적 점수 500점마다 1레벨(최대 10). 레벨이 오를 때 보상(Balance "league"), 5레벨 칭호.
   - 주간 순위(한국 시간 월요일): 함께하기 서버가 있으면 동아리원들이 이번 주 대항전에 보탠 합계(server/cup.js의 club 표),
     없으면 가상 상대 리그. 내 점수는 단과대 대항전에도 같이 들어간다(Cup.add "league").
   - 랭킹: window.Scores.report("clubp", 누계).
   저장: localStorage gwanak-cleague-v1 + RPGSave.register("cleague"). 테스트: node tests/compnode.js */
(function(){
"use strict";
if(window.ClubLeague)return;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const KEY="gwanak-cleague-v1",LV=500,LVMAX=10;
L("동아리 리그","Club league");L("대표 동아리","Main club");L("동아리 레벨","Club level");L("이번 주 리그 점수","League points this week");
L("🎤 풍산마당 공연전","🎤 Pungsan Stage Battle");L("🍢 축제 부스 매출전","🍢 Festival Booth Sales Battle");
L("버들골 풍산마당 무대 근처에서 박자 8마디.","8 beats near the Pungsan stage in Beodeulgol.");L("학생회관 근처에서 손님 주문을 맞춰요(25초).","Match customer orders near the Student Center (25 s).");
L("오늘은 이미 했어요","Already done today");L("무대 근처로 가요 (풍산마당)","Go near the stage (Pungsan)");L("학생회관 근처로 가요","Go near the Student Center");
L("먼저 동아리에 가입해요 (학생회관 동아리 부스)","Join a club first (club booths at the Student Center)");L("동아리 목록","Club list");
L("{s}점 획득","{s} pts earned");L("동아리 레벨 {s}!","Club level {s}!");L("명문 동아리 부원","Member of a Prestigious Club");L("칭호 획득","Title earned");
L("가상 상대 기준(혼자 하기)","vs virtual rivals (solo)");L("함께하기 서버 합계","server totals");L("이 동아리를 대표로","Make this my main club");
L("매출","Sales");L("손님 주문","Order");L("박자","Beat");L("완벽!","Perfect!");L("좋아요","Nice");L("아쉽다","Miss");L("닫기","Close");L("길 안내","Directions");L("시작","Start");L("랭킹 보기","View rankings");
L("{s}위","#{s}");L("레벨 {s}","Lv {s}");L("이번 주 대결","This week's battles");
let S={v:1,main:null,wk:-1,wkPts:0,tot:0,cp:{},last:{},day:{},lvl:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null;
const day=()=>T(()=>G.dayIdx(),0);
const wkNo=()=>T(()=>Cup.weekNo(),Math.floor((Math.floor((Date.now()+9*3600e3)/864e5)-4)/7));
const joined=()=>T(()=>Clubs.C.joined.slice(),[]);
const clubOf=id=>T(()=>window.CLUB_DATA.CLUBS.find(c=>c.id===id),null);
const nm=id=>T(()=>Clubs.nm(id),T(()=>clubOf(id).n,id));
function toast(t){try{G.toast(t);}catch(_){}}
function main(){const j=joined();if(S.main&&j.includes(S.main))return S.main;S.main=j[0]||null;save();return S.main;}
function lvOf(id){return Math.min(LVMAX,1+Math.floor((S.cp[id]||0)/LV));}
function roll(){const w=wkNo();if(S.wk!==w){S.wk=w;S.wkPts=0;save();}}
function caps(){try{if(window.Balance&&Balance.caps&&!Balance.caps.league)Balance.caps.league={label:"동아리 리그",xp:300,money:30000,rep:6,free:3};}catch(_){}}
function giveTitle(t){try{const St=RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);toast("🏅 "+L("칭호 획득","Title earned")+": "+t);}return;}}catch(_){}toast("🏅 "+t);}
function add(pts,src){roll();const id=main();if(!id||!pts)return 0;pts=Math.round(pts);const l0=lvOf(id);S.cp[id]=(S.cp[id]||0)+pts;S.wkPts+=pts;S.tot+=pts;save();
  const l1=lvOf(id);if(l1>l0&&!(S.lvl[id]>=l1)){S.lvl[id]=l1;caps();try{Balance.grant("league","league:lv:"+id+":"+l1,{xp:60+l1*20,money:3000*l1,why:"동아리 레벨"});}catch(_){}snd("levelup");toast("🎸 "+L("동아리 레벨 {s}!","Club level {s}!").replace("{s}",l1)+" "+nm(id));if(l1>=5)giveTitle(L("명문 동아리 부원","Member of a Prestigious Club"));}
  try{window.Cup&&Cup.add(Math.round(pts/2),"league",{quiet:true});}catch(_){}try{window.Cup&&Cup.report("clubp",S.tot,{unit:"점"});}catch(_){}
  try{window.CompHub&&CompHub.refresh();}catch(_){}return pts;}
const RATE={act:15,booth:10};
function watch(){const v={act:T(()=>Clubs.C.actN,null),booth:T(()=>Clubs.C.boothN,null)};for(const k in v){if(v[k]==null)continue;const o=S.last[k];S.last[k]=v[k];if(o==null||v[k]<o)continue;const d=v[k]-o;if(d>0&&d<=3)add(d*RATE[k],k);}}

/* ── 대결 ── */
const BATTLES={stage:{n:"🎤 풍산마당 공연전",d:"버들골 풍산마당 무대 근처에서 박자 8마디.",far:"무대 근처로 가요 (풍산마당)"},booth:{n:"🍢 축제 부스 매출전",d:"학생회관 근처에서 손님 주문을 맞춰요(25초).",far:"학생회관 근처로 가요"}};
function spot(k){if(!G)return null;if(k==="stage"){const z=T(()=>Pungsan.zone,null)||{x:395.5,z:393,r:36};return {x:z.x,z:z.z,r:z.r};}
  const b=G.SU;if(!b)return null;const n=b.door!=null&&G.NODES&&G.NODES[b.door];return n?{x:n[0],z:n[1],r:30,b}:{x:b.c[0],z:b.c[1],r:40,b};}
function near(k){const s=spot(k);if(!s||!G)return false;const P=G.P;if(s.b&&P.inside===s.b)return true;return !P.inside&&Math.hypot(P.x-s.x,P.z-s.z)<s.r;}
let game=null;const endGame=()=>{if(game){cancelAnimationFrame(game.raf);clearTimeout(game.t);clearInterval(game.iv);}game=null;};
function gStage(el,done){const N=8;el.innerHTML=`<div style="position:relative;height:26px;border:1px solid #555;border-radius:13px;overflow:hidden;margin:10px 0;background:#232830"><div class="clZ" style="position:absolute;top:0;bottom:0;background:#9f8cff55"></div><div class="clD" style="position:absolute;top:2px;width:20px;height:20px;margin-left:-10px;font-size:18px;line-height:20px;text-align:center">🎵</div></div><p class="note clS">${L("박자","Beat")} 0/${N}</p><button type="button" class="pri clGo" style="width:100%;padding:10px">🎤</button>`;
  let round=0,score=0,pos=0,dir=1,last=performance.now();const Z=el.querySelector(".clZ"),D=el.querySelector(".clD"),St=el.querySelector(".clS");const zone=()=>Math.max(7,18-round*1.3);const place=()=>{const z=zone();Z.style.left=(50-z/2)+"%";Z.style.width=z+"%";};place();
  const hit=()=>{if(!game)return;const z=zone(),d=Math.abs(pos-50);const g=d<=z/4?2:d<=z/2?1:0;score+=g;round++;snd(g?"click":"error");St.textContent=`${g===2?L("완벽!","Perfect!"):g?L("좋아요","Nice"):L("아쉽다","Miss")} ${round}/${N}`;if(round>=N){endGame();setTimeout(()=>done(Math.round(score/(N*2)*100)),300);return;}place();};
  el.querySelector(".clGo").onclick=hit;game={el,key:hit};const loop=t=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}const dt=Math.min(.05,(t-last)/1000);last=t;pos+=dir*dt*(75+round*10);if(pos>100){pos=100;dir=-1;}if(pos<0){pos=0;dir=1;}D.style.left=pos+"%";game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);}
function gBooth(el,done){const M=["🍢","🧃","🍟","🌭","🍡","🥤"];let sales=0,order=[],got=[],end=performance.now()+25000;
  el.innerHTML=`<p class="clO" style="font-size:28px;text-align:center;min-height:40px"></p><div class="clB" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${M.map((e,i)=>`<button type="button" data-i="${i}" style="font-size:26px;padding:6px">${e}</button>`).join("")}</div><p class="note clS"></p>`;
  const O=el.querySelector(".clO"),St=el.querySelector(".clS");const next=()=>{order=Array.from({length:2+Math.floor(Math.random()*2)},()=>Math.floor(Math.random()*M.length));got=[];O.textContent=order.map(i=>M[i]).join(" ");};next();
  const tick=()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}const left=Math.max(0,Math.ceil((end-performance.now())/1000));St.textContent=`${L("매출","Sales")} ${sales.toLocaleString()}원, ${left}s`;if(left<=0){const s=sales;endGame();done(Math.min(100,Math.round(s/600)));}};
  el.querySelector(".clB").onclick=e=>{const b=e.target.closest("button");if(!b||!game)return;const i=+b.dataset.i;if(i===order[got.length]){got.push(i);snd("click");O.textContent=order.map((q,j)=>j<got.length?"✅":M[q]).join(" ");if(got.length===order.length){sales+=1500*order.length+(order.length>=3?1000:0);next();}}else{snd("error");sales=Math.max(0,sales-500);}};
  game={el,iv:setInterval(tick,250)};tick();}
function battle(k){G=window.__g||G;const b=BATTLES[k];if(!b)return;roll();if(!main()){toast(L("먼저 동아리에 가입해요 (학생회관 동아리 부스)","Join a club first (club booths at the Student Center)"));return;}
  const d=day();if(S.day[k]===d){toast(L("오늘은 이미 했어요","Already done today"));return;}
  if(!near(k)){const s=spot(k);toast(b.far);try{if(s&&window.QuestNav){S.nav=k;save();QuestNav.refresh();QuestNav.track("cl:"+k);}}catch(_){}return;}
  endGame();G.cardOpen(b.n,nm(main()),`<p class="note">${E(b.d)}</p><div id="clGame"></div>`);G.act(L("닫기","Close"),()=>{endGame();G.closeCard();});
  (k==="stage"?gStage:gBooth)($("clGame"),score=>{S.day[k]=d;if(S.nav===k)S.nav=null;save();const pts=add(20+score*2,k);snd(score>=70?"levelup":"good");
    G.cardOpen(b.n,nm(main()),`<p style="text-align:center;font-size:20px">${L("{s}점 획득","{s} pts earned").replace("{s}",pts)}</p><p class="note">${L("이번 주 리그 점수","League points this week")} ${S.wkPts}, ${L("동아리 레벨","Club level")} ${lvOf(main())}</p>`);G.act(L("동아리 리그","Club league"),open,true);G.act(L("닫기","Close"),()=>G.closeCard());});}
addEventListener("keydown",e=>{if(!game||!game.key)return;if(!game.el.isConnected){endGame();return;}if(e.key===" "||e.key==="e"||e.key==="E"){e.preventDefault();e.stopPropagation();game.key();}},true);
/* ── 순위 ── */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;}
function standings(){roll();const srv=T(()=>Cup.S.srv,null);const all=T(()=>CLUB_DATA.CLUBS,[]);const me=main();
  if(srv&&srv.wk===S.wk&&srv.club&&srv.club.length){const rows=srv.club.map(([id,p,n])=>({id,p,n,s:T(()=>Cup.teamScore(p,n),p)}));return {live:true,rows:rows.sort((a,b)=>b.s-a.s)};}
  const t0=(S.wk*7+4)*864e5-9*3600e3;const frac=Math.max(.03,Math.min(1,(Date.now()-t0)/(7*864e5)));
  const rows=all.map(c=>{const n=2+Math.floor(hash("n"+c.id)*6);let p=Math.round(n*(80+hash(S.wk+":"+c.id)*160)*7*frac*0.5);if(c.id===me)p+=S.wkPts;return {id:c.id,p,n:c.id===me?n+1:n,s:Math.round(p/Math.sqrt(c.id===me?n+1:n))};});
  return {live:false,rows:rows.sort((a,b)=>b.s-a.s)};}
function open(){G=window.__g||G;if(!G)return;roll();const j=joined();const me=main();
  if(!me){G.cardOpen("🎸 "+L("동아리 리그","Club league"),"",`<p>${L("먼저 동아리에 가입해요 (학생회관 동아리 부스)","Join a club first (club booths at the Student Center)")}</p>`);if(window.Clubs&&Clubs.open)G.act(L("동아리 목록","Club list"),()=>Clubs.open("list"),true);G.act(L("닫기","Close"),()=>G.closeCard());return;}
  const st=standings();const mine=st.rows.findIndex(r=>r.id===me);const top=st.rows.slice(0,8);const max=Math.max(1,...st.rows.map(r=>r.s));const d=day();const c=clubOf(me)||{e:"🎸"};
  G.cardOpen("🎸 "+L("동아리 리그","Club league"),`${c.e} ${nm(me)}, ${L("레벨 {s}","Lv {s}").replace("{s}",lvOf(me))}, ${L("{s}위","#{s}").replace("{s}",mine+1)}`,
   `<p>${L("이번 주 리그 점수","League points this week")}: <b>${S.wkPts}</b>, ${L("동아리 레벨","Club level")} ${lvOf(me)} (${(S.cp[me]||0)%LV}/${LV})</p>
    <h4 style="margin:6px 0 2px">${L("이번 주 대결","This week's battles")}</h4>
    ${["stage","booth"].map(k=>`<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><span style="flex:1">${E(BATTLES[k].n)}<br><small class="note">${E(BATTLES[k].d)}</small></span><button type="button" data-b="${k}" ${S.day[k]===d?"disabled":""}>${S.day[k]===d?"✅":near(k)?L("시작","Start"):L("길 안내","Directions")}</button></div>`).join("")}
    <p class="note">${st.live?L("함께하기 서버 합계","server totals"):L("가상 상대 기준(혼자 하기)","vs virtual rivals (solo)")}</p>
    ${top.map((r,i)=>`<div style="display:flex;gap:6px;align-items:center;${r.id===me?"font-weight:700":""}"><span style="width:20px;text-align:right">${i+1}</span><span style="width:90px;white-space:nowrap;overflow:hidden">${E((clubOf(r.id)||{}).e||"")} ${E(nm(r.id))}</span><span style="flex:1;height:8px;background:#ffffff14;border-radius:4px"><i style="display:block;height:100%;width:${Math.round(r.s/max*100)}%;background:#9f8cff;border-radius:4px"></i></span><small>${r.s}</small></div>`).join("")}
    ${mine>=8?`<div style="font-weight:700">${mine+1}. ${E(nm(me))} <small>${st.rows[mine].s}</small></div>`:""}
    ${j.length>1?`<p class="note">${L("대표 동아리","Main club")}: ${j.map(id=>`<button type="button" data-m="${E(id)}" ${id===me?"disabled":""}>${E(nm(id))}</button>`).join(" ")}</p>`:""}`);
  const cb=$("cbody");cb.querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>battle(b.dataset.b));cb.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{S.main=b.dataset.m;save();open();});
  if(window.Scores&&Scores.open)G.act("📊 "+L("랭킹 보기","View rankings"),()=>Scores.open("clubp"));G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function navItems(){if(!S.nav||!BATTLES[S.nav]||S.day[S.nav]===day())return [];const s=spot(S.nav);if(!s)return [];return [{id:"cl:"+S.nav,title:BATTLES[S.nav].n,sub:L("동아리 리그","Club league"),kind:"side",x:s.x,z:s.z,priority:70,r:Math.min(20,s.r),reward:40}];}
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!R||!G.dayIdx){setTimeout(boot,800);return;}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("cleague",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,main:null,wk:-1,wkPts:0,tot:0,cp:{},last:{},day:{},lvl:{}},o);S.last={};save();}}});}catch(_){}
  try{QuestNav&&QuestNav.register&&QuestNav.register(navItems,"동아리 리그");}catch(_){}
  const reg=()=>{if(!window.CompHub){setTimeout(reg,800);return;}CompHub.add("league",{icon:"🎸",name:L("동아리 리그","Club league"),open,sub:()=>{const m=main();return m?`${nm(m)}, ${L("레벨 {s}","Lv {s}").replace("{s}",lvOf(m))}, ${L("이번 주 리그 점수","League points this week")} ${S.wkPts}`:L("먼저 동아리에 가입해요 (학생회관 동아리 부스)","Join a club first (club booths at the Student Center)");},badge:()=>{const m=main();if(!m)return "";const d=day();const n=["stage","booth"].filter(k=>S.day[k]!==d).length;return n?n+"":"";}});};reg();
  setInterval(()=>{if(!T(()=>R.started,false))return;roll();watch();},2000);}
boot();
window.ClubLeague={get S(){return S;},open,add,battle,standings,lvOf,main,near,_endGame:endGame};
})();
