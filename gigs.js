/* 돈 벌기, 캠퍼스 알바 (gigs.js) — window.Gigs
   "돈 벌 수 있는 방법도 추가하자" (탈것이 비싸서). 신분과 상관없이 누구나 하는 반복 알바 여섯 가지 + 축제 스태프 + 장학금.
   모든 돈은 Balance.grant("gig", …) 한 종류로 지나간다(하루 소프트 상한 130,000원, 같은 일 3번까지 100%, 그 뒤 반씩).
   그 위에 알바마다 게임 하루 횟수 제한, 근무 시간대, 체력 소모, 게임 시간 소모가 있다. 고양이, 오리 신분은 알바를 못 한다.

   ── 알바 (장소, 미니게임, 한 번 받는 돈 등급 1/2/3, 하루 횟수) ──
     🍱 학식 배식      학생회관   주문 순서 기억   8,000/11,000/14,000  ×2  (점심 저녁 시간 ×1.3)
     📚 서가 정리      중앙도서관 청구기호 순서   7,000/10,000/13,000  ×2
     ✏️ 과외          기숙사     문제 풀기       15,000/21,000/27,000 ×2  (학점 3.5 이상 ×1.15)
     🧪 연구실 조교    연구동     피펫 박자       12,000/16,000/20,000 ×2
     🎸 버스킹        음악대학 앞 박자 8마디      3,000/5,000/8,000 + 구경꾼 1명당 700(최대 6명) ×3
     📦 캠퍼스 퀵 배달 학생회관에서 받아 건물로  3,000+거리×7, 탈것으로 배달하면 ×1.5, 시간 절반 안에 +1,500, 늦으면 반값 ×8
     🎪 축제 스태프    축제 기간에만 축제장  20,000/26,000/32,000 ×1
     🎓 장학금        행정관, 게임 7일마다 한 번: 학점 3.3 이상이면 성적 장학금(3~8만), 아니면 이번 주 알바 6번 이상일 때 근로 장려금 4만
   ── 수입 곡선 ── 원래 정상 플레이 순저축 ≈ 45,000원/일(vehicles.js 주석). 알바를 성실히(하루 6~8번) 하면 +100,000~130,000원.
     → 하루 약 155,000원: 스쿠터 32만 ≈ 2일, 클래식 85만 ≈ 6일, 경차 200만 ≈ 13일(2주), 세단 650만 ≈ 42일(6주).
   ── 입구 ── 학생회관 앞 '💰 알바 게시판'(메시 3개, E), HUD '💰 돈 벌기'(#moneyBtn, 더보기에 저절로), 건물 카드(학관, 도서관, 기숙사, 연구동, 음대, 행정관),
     퀘스트 추적기(배달 목적지, 고른 알바 장소, 돈이 적을 때 게시판), 탈것 상회 카드의 안내 줄.
   저장: localStorage gwanak-gigs-v1 + RPGSave.register("gigs").
   API: window.Gigs = {open(), GIGS, S, start(id), pay(id,tier,opt) (테스트: 미니게임 없이 정산), takeDelivery(), delivery(), spot(id), today(), est(price)} */
(function(){
"use strict";
if(window.Gigs)return;
const KEY="gwanak-gigs-v1";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const won=n=>Math.round(n).toLocaleString()+"원";
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const r100=n=>Math.round(n/100)*100;
const BASE_SAVE=45000,GIG_DAY=110000;   // 하루 순저축 추정(원래 플레이, 알바 성실히)

/* Balance에 '알바, 부업'과 '장학금' 종류를 더한다(상한 표는 같은 객체라 바로 반영) */
function caps(){try{const C=window.Balance&&Balance.caps;if(!C)return false;
  if(!C.gig)C.gig={label:"알바, 부업",xp:220,money:130000,rep:8,free:3};
  if(!C.schol)C.schol={label:"장학금",xp:120,money:80000,rep:5,free:2};/* 7일 한 번은 이 파일이 막는다(free 1이면 같은 정산의 돈이 반으로 잘림) */return true;}catch(_){return false;}}
caps();

const GIGS={
 serve:{n:"학식 배식",ic:"🍱",at:"su",game:"memory",min:50,st:8,max:2,pay:[8000,11000,14000],hours:[[10.5,14],[17,19.5]],
   d:"학생회관 식당 배식대. 줄 선 손님들의 주문 순서를 기억해 식판에 담아요. 점심, 저녁 시간엔 시급이 더 세요.",cfg:{pool:["🍚","🍲","🥗","🍗","🥟","🍜"],verb:"주문"}},
 shelf:{n:"도서관 서가 정리",ic:"📚",at:"lib",game:"order",min:60,st:6,max:2,pay:[7000,10000,13000],hours:[[9,22]],
   d:"반납 카트에 쌓인 책을 청구기호가 작은 것부터 순서대로 꽂아요."},
 tutor:{n:"과외",ic:"✏️",at:"dorm",game:"quiz",min:90,st:10,max:2,pay:[15000,21000,27000],hours:[[14,22.5]],
   d:"기숙사 스터디룸에서 고등학생 과외. 같이 문제를 풀어요. 학점이 3.5 이상이면 학부모님이 과외비를 조금 더 주세요."},
 lab:{n:"연구실 조교",ic:"🧪",at:"lab",game:"timing",min:80,st:10,max:2,pay:[12000,16000,20000],hours:[[9,21]],
   d:"오늘 일손이 모자란 연구실의 실험 보조. 피펫 눈금이 초록 칸에 올 때 정확히 눌러요.",cfg:{verb:"피펫 누르기",ic:"💧",rounds:6}},
 busk:{n:"음대 앞 버스킹",ic:"🎸",at:"music",game:"timing",min:30,st:5,max:3,pay:[3000,5000,8000],hours:[[11,22]],
   d:"음악대학 앞에서 기타 한 곡. 박자를 잘 맞출수록, 주변에 구경꾼이 많을수록 기타 케이스에 팁이 쌓여요.",cfg:{verb:"한 마디",ic:"🎵",rounds:8}},
 deliv:{n:"캠퍼스 퀵 배달",ic:"📦",at:"su",game:"deliv",max:8,hours:[[8,23]],
   d:"학생회관 택배 데스크에서 상자를 받아 캠퍼스 건물로 날라요. 멀수록 많이 받고, 탈것으로 나르면 1.5배예요."},
 staff:{n:"축제 스태프",ic:"🎪",at:"fest",game:"memory",min:120,st:12,max:1,pay:[20000,26000,32000],hours:[[10,21]],fest:true,
   d:"축제 기간에만 뽑는 단기 스태프. 부스 안내 순서를 기억해 사람들을 보내요.",cfg:{pool:["🎪","🍢","🎈","🎤","🧃","🎯"],verb:"안내"}}};
const ORDER=["serve","shelf","tutor","lab","busk","deliv","staff"];

let S={v:1,day:-1,n:{},earn:0,total:0,cnt:0,week:[],schol:-99,deliv:null,pick:null,best:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,X=null,R=null,board=null,boardMesh=null;
const day=()=>T(()=>G.dayIdx(),0);
function roll(){const d=day();if(S.day!==d){S.day=d;S.n={};S.earn=0;S.week=(S.week||[]).filter(x=>d-x<7);save();}}
const used=id=>(roll(),S.n[id]||0);
const role=()=>T(()=>R.role,"student");
const animal=()=>/^(cat|duck)$/.test(role());
const isPres=()=>role()==="president";

/* ───────── 장소 ───────── */
const door=b=>{if(!b)return null;const n=b.door!=null&&G.NODES[b.door];return n?[n[0],n[1]]:[b.c[0],b.c[1]];};
const cen=p=>p&&p.length?[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]:null;
function music(){return G.NAMED.find(b=>/^음악대학/.test(b.name))||null;}
function labToday(){const L=(G.LABS||[]).filter(b=>b.door!=null);return L.length?L[day()%L.length]:null;}
function spot(id){const g=GIGS[id];if(!g||!G)return null;
  if(g.at==="fest"){const s=T(()=>Festival.site,null),a=T(()=>Festival.active(),null);return s&&a?{x:s.x,z:s.z,name:a.n+" 축제장",b:null}:null;}
  const b={su:()=>G.SU,lib:()=>G.LIB,dorm:()=>(G.DORMS||[])[0],lab:labToday,music}[g.at]();
  if(!b){if(g.at==="music"){const c=cen(G.JAHA&&G.JAHA.p);return c?{x:c[0],z:c[1],name:"자하연",b:null}:null;}return null;}
  const d=door(b);return {x:d[0],z:d[1],name:b.name,b};}
function atSpot(id){const s=spot(id);if(!s||!G)return false;const P=G.P;if(s.b&&P.inside===s.b)return true;
  if(GIGS[id].at==="dorm"&&P.inside&&P.inside.k==="dorm")return true;
  if(GIGS[id].at==="lab"&&P.inside&&P.inside.k==="lab")return true;   // 연구동이면 어디든 일손은 모자라다
  return !P.inside&&Math.hypot(P.x-s.x,P.z-s.z)<(GIGS[id].at==="fest"?40:16);}
const hourOk=g=>{const H=T(()=>G.hourOf(),12);return g.hours.some(([a,b])=>H>=a&&H<b);};
const hoursTxt=g=>g.hours.map(([a,b])=>`${Math.floor(a)}:${a%1?"30":"00"}~${Math.floor(b)}:${b%1?"30":"00"}`).join(", ");

/* ───────── 미니게임 (카드 안) ───────── */
let game=null;
function endGame(){if(game&&game.raf)cancelAnimationFrame(game.raf);if(game&&game.t)clearTimeout(game.t);game=null;}
addEventListener("keydown",e=>{if(!game||!game.key)return;if(!game.el.isConnected||$("card").hidden){endGame();return;}
  if(e.key===" "||e.key==="e"||e.key==="E"){e.preventDefault();e.stopPropagation();game.key();}},true);
function gTiming(el,cfg,done){const N=cfg.rounds||6;
  el.innerHTML=`<div style="position:relative;height:26px;border:1px solid #555;border-radius:13px;overflow:hidden;margin:10px 0;background:#232830"><div class="gzZ" style="position:absolute;top:0;bottom:0;background:#7ed95755"></div><div class="gzD" style="position:absolute;top:2px;width:20px;height:20px;margin-left:-10px;font-size:18px;line-height:20px;text-align:center">${cfg.ic}</div></div>
   <p class="note gzS">가운데 초록 칸에 왔을 때 Space 또는 버튼 (${N}번)</p><button type="button" class="pri gzGo" style="width:100%;padding:10px">${E(cfg.verb)}!</button>`;
  let round=0,score=0,pos=0,dir=1,last=performance.now();const Z=el.querySelector(".gzZ"),D=el.querySelector(".gzD"),St=el.querySelector(".gzS");
  const zone=()=>Math.max(6,18-round*1.6);const place=()=>{const z=zone();Z.style.left=(50-z/2)+"%";Z.style.width=z+"%";};place();
  const hit=()=>{if(!game)return;const z=zone(),d=Math.abs(pos-50);const g=d<=z/4?2:d<=z/2?1:0;score+=g;round++;snd(g?"click":"error");
    St.textContent=(g===2?"완벽!":g?"좋아요":"아쉽다")+` ${round}/${N}, 점수 ${score}`;
    if(round>=N){endGame();setTimeout(()=>done(score>=N*1.5?3:score>=N*0.8?2:1,score),300);return;}place();};
  el.querySelector(".gzGo").onclick=hit;game={el,key:hit};
  const loop=now=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}const dt=Math.min(0.05,(now-last)/1000);last=now;pos+=dir*dt*(70+round*12);
    if(pos>100){pos=100;dir=-1;}if(pos<0){pos=0;dir=1;}D.style.left=pos+"%";game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);}
function gMemory(el,cfg,done){el.innerHTML=`<div class="gzQ" style="font-size:34px;text-align:center;min-height:46px;margin:8px 0">…</div><div class="gzB" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px"></div><p class="note gzS">${E(cfg.verb)} 순서를 보고 같은 순서로 누르세요 (3라운드)</p>`;
  const Q=el.querySelector(".gzQ"),Bx=el.querySelector(".gzB"),St=el.querySelector(".gzS");let round=0,score=0,seq=[],inp=[],lock=true;
  Bx.innerHTML=cfg.pool.map((e,i)=>`<button type="button" data-i="${i}" style="font-size:26px;padding:6px">${e}</button>`).join("");game={el};
  const show=()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}lock=true;inp=[];seq=Array.from({length:3+round},()=>(Math.random()*cfg.pool.length)|0);let k=0;Q.textContent="";
    const tick=()=>{if(!game)return;if(k<seq.length){Q.textContent=cfg.pool[seq[k]];k++;game.t=setTimeout(()=>{Q.textContent="";game&&(game.t=setTimeout(tick,160));},560);}else{Q.textContent="❓".repeat(seq.length);lock=false;}};game.t=setTimeout(tick,400);};
  const next=()=>{if(round>=3){const s=score;endGame();setTimeout(()=>done(Math.max(1,s),s),500);return;}game.t=setTimeout(show,700);};
  Bx.onclick=e=>{const b=e.target.closest("button");if(!b||lock||!game)return;inp.push(+b.dataset.i);snd("click");Q.textContent=inp.map(i=>cfg.pool[i]).join("")+"❓".repeat(seq.length-inp.length);
    const i=inp.length-1;if(inp[i]!==seq[i]){St.textContent=`틀렸다! (${round+1}라운드)`;round++;lock=true;return next();}
    if(inp.length===seq.length){score++;round++;St.textContent=`맞았다! ${score}/${round}`;lock=true;next();}};
  show();}
const SUBJ=["총","철","문","사","경","자","기","예"];
function gOrder(el,cfg,done){let round=0,score=0,want=[],k=0;game={el};
  const draw=()=>{if(!game)return;const set=new Set();while(set.size<5)set.add(100+Math.floor(Math.random()*890)+(Math.random()<0.5?0:Math.floor(Math.random()*9)/10));
    const nums=[...set];want=nums.slice().sort((a,b)=>a-b);k=0;
    el.innerHTML=`<p class="note">${round+1}/3 카트: 작은 청구기호부터 차례로 누르세요</p><div class="gzB" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:8px 0">${nums.map(n=>`<button type="button" data-n="${n}" style="writing-mode:vertical-rl;min-height:96px;min-width:38px;padding:6px 4px;font-size:14px;background:#3b4a63">${String(n).replace(/\.0$/,"")} ${SUBJ[Math.floor(n)%SUBJ.length]}</button>`).join("")}</div><p class="note gzS">📚 꽂은 책 0/5</p>`;
    el.querySelector(".gzB").onclick=e=>{const b=e.target.closest("button");if(!b||!game||b.disabled)return;const n=+b.dataset.n;const St=el.querySelector(".gzS");
      if(n===want[k]){k++;b.disabled=true;b.style.opacity=.35;snd("click");St.textContent=`📚 꽂은 책 ${k}/5`;if(k>=5){score++;round++;St.textContent="✅ 이 칸 정리 끝!";game.t=setTimeout(nx,500);}}
      else{snd("error");round++;St.textContent=`❌ ${String(n).replace(/\.0$/,"")}보다 작은 번호가 남았어요`;game.t=setTimeout(nx,800);}};};
  const nx=()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}if(round>=3){const s=score;endGame();done(Math.max(1,s),s);return;}draw();};
  draw();}
function quizQ(){const r=n=>Math.floor(Math.random()*n);const t=r(4);let q,a;
  if(t===0){const x=2+r(8),y=2+r(8),z=1+r(20);q=`${x} × ${y} + ${z} = ?`;a=x*y+z;}
  else if(t===1){const p=[10,20,25,30][r(4)],m=(2+r(9))*1000;q=`${m.toLocaleString()}원짜리 문제집을 ${p}% 할인하면?`;a=m*(100-p)/100;}
  else if(t===2){const s=1+r(5),d=2+r(4);q=`수열 ${s}, ${s+d}, ${s+2*d}, ${s+3*d}, 다음 수는?`;a=s+4*d;}
  else{const x=2+r(7),y=x*(2+r(7));q=`어떤 수에 ${x}를 곱했더니 ${y}. 어떤 수는?`;a=y/x;}
  const opts=new Set([a]);while(opts.size<3){const w=a+(r(2)?1:-1)*(1+r(Math.max(3,Math.round(Math.abs(a)*0.2))));if(w!==a&&w>=0)opts.add(t===1?r100(w):w);}
  return {q,a,o:[...opts].sort(()=>Math.random()-0.5)};}
function gQuiz(el,cfg,done){let i=0,ok=0;game={el};const N=4;
  const ask=()=>{if(!game)return;if(!el.isConnected||$("card").hidden){endGame();return;}if(i>=N){endGame();done(ok>=4?3:ok>=3?2:1,ok);return;}const Q=quizQ();
    el.innerHTML=`<p class="note">${i+1}/${N}번, 학생: "선생님 이거 모르겠어요"</p><p style="font-size:17px;text-align:center;margin:10px 0"><b>${E(Q.q)}</b></p><div class="gzB" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${Q.o.map(v=>`<button type="button" data-v="${v}" style="font-size:16px;padding:8px">${v.toLocaleString()}</button>`).join("")}</div><div style="height:4px;background:#333;margin-top:8px;border-radius:2px"><i class="gzT" style="display:block;height:100%;width:100%;background:#f0b33a;transition:width 15s linear"></i></div>`;
    requestAnimationFrame(()=>{const t=el.querySelector(".gzT");if(t)t.style.width="0%";});
    const fin=v=>{if(!game)return;clearTimeout(game.t);const right=v===Q.a;if(right)ok++;snd(right?"click":"error");i++;el.querySelector(".gzB").innerHTML=`<p style="grid-column:1/-1;text-align:center">${right?"⭕ 맞았어요!":`❌ 답은 ${Q.a.toLocaleString()}`}</p>`;game.t=setTimeout(ask,700);};
    el.querySelector(".gzB").onclick=e=>{const b=e.target.closest("button");if(b)fin(+b.dataset.v);};game.t=setTimeout(()=>fin(NaN),15000);};
  ask();}
const GAMES={timing:gTiming,memory:gMemory,order:gOrder,quiz:gQuiz};

/* ───────── 근무 시작, 정산 ───────── */
function why(id){const g=GIGS[id];if(!g)return "없는 알바예요";if(!T(()=>R.started,false))return "먼저 신분을 골라 주세요";if(animal())return "이 신분은 알바를 할 수 없어요 (사람 손이 필요해요)";
  if(g.fest&&!T(()=>Festival.active(),null))return "축제 기간에만 뽑아요";
  if(used(id)>=g.max)return `오늘 몫은 다 했어요 (${g.max}/${g.max})`;
  if(!hourOk(g))return `근무 시간이 아니에요 (${hoursTxt(g)})`;
  if(g.st&&G.P.st<g.st+4)return "너무 지쳤어요. 밥이나 잠으로 체력부터";
  return "";}
function start(id){G=window.__g||G;const g=GIGS[id];const w=why(id);if(w){G.toast(g?g.ic+" "+w:w);return false;}
  if(id==="deliv")return takeDelivery();
  if(!atSpot(id)){guide(id);return false;}
  endGame();G.cardOpen(g.ic+" "+g.n,"알바 중",`<p class="note">${E(g.d)}</p><div id="gzGame"></div>`);G.act("그만두기 (보수 없음)",()=>{endGame();open();});
  GAMES[g.game]($("gzGame"),g.cfg||{},(tier,score)=>result(id,tier,score));return true;}
function crowd(){try{const P=G.P;return G.npcs.filter(n=>n.vis&&Math.hypot(n.x-P.x,n.z-P.z)<25).length;}catch(_){return 0;}}
function grant(kind,target,money,whyTxt){money=r100(money);const xp=Math.round(money/700)+5;let got;
  try{if(window.Balance&&Balance.grant){caps();got=Balance.grant(kind,target,{money,xp,why:whyTxt});}}catch(_){}
  if(!got){G.P.pay+=money;try{RPG._.xp(xp,whyTxt);}catch(_){}got={money,xp};}
  return {ask:money,money:got.money||0,xp:got.xp||0};}
/* pay(id,tier,opt): 정산. 미니게임 없이 테스트에서도 부른다(시간대 검사는 opt.anyHour) */
function pay(id,tier,opt){opt=opt||{};G=window.__g||G;const g=GIGS[id];if(!g)return null;roll();
  if(!isPres()&&used(id)>=g.max)return {money:0,xp:0,full:true};
  tier=Math.max(1,Math.min(3,tier|0));let m=g.pay[tier-1];const notes=[];
  if(id==="serve"){const H=T(()=>G.hourOf(),12);if((H>=11.5&&H<13.5)||(H>=17.5&&H<19)){m*=1.3;notes.push("식사 시간 ×1.3");}}
  if(id==="tutor"&&G.P.gpa>=3.5){m*=1.15;notes.push("학점 우대 ×1.15");}
  if(id==="busk"){const eb=T(()=>Ensemble.buskBonus(),0)||0;const c=Math.min(6+eb,(opt.crowd!=null?opt.crowd:crowd())+eb);if(c){m+=c*700;notes.push(`구경꾼 ${c}명`);}if(eb)notes.push(I18N.L("합주실 연습 효과 +{#}명","Practice room bonus +{#}").replace("{#}",eb));}
  S.n[id]=(S.n[id]||0)+1;
  const r=grant("gig","gig:"+id,m,g.n);
  if(!opt.noTime){try{G.skipMinutes(g.min);}catch(_){}try{RPG._.st(-g.st);}catch(_){G.P.st=Math.max(0,G.P.st-g.st);}}
  book(r.money,id);S.best[id]=Math.max(S.best[id]||0,tier);save();r.notes=notes;r.tier=tier;return r;}
function book(money,id){S.earn+=money;S.total+=money;S.cnt++;S.week=(S.week||[]);S.week.push(day());if(S.pick===id)S.pick=null;save();try{G.markSide&&G.markSide();}catch(_){}}
function result(id,tier,score){const g=GIGS[id];const r=pay(id,tier);if(!r)return;snd(tier>=3?"levelup":"good");
  try{if(window.Scores&&Number.isFinite(+score))Scores.report("gig_"+id,+score,{better:"high"});}catch(_){}
  if(id==="busk")try{window.Emote&&Emote.play("bow");}catch(_){}
  const cut=r.full?"오늘 몫은 이미 다 했어요":r.money<r.ask?`오늘 알바 보상 한도를 넘어 ${won(r.ask)} 중 ${won(r.money)}만 받았어요 (내일 회복)`:"";
  G.cardOpen(g.ic+" "+g.n,"근무 끝",`<p style="font-size:20px;text-align:center">${"⭐".repeat(tier)}${"☆".repeat(3-tier)}</p>
    <p style="text-align:center">수고했어요! <b>+${won(r.money)}</b>${r.xp?`, +${r.xp} XP`:""}</p>${r.notes&&r.notes.length?`<p class="note">${E(r.notes.join(", "))}</p>`:""}
    ${cut?`<p class="note">${E(cut)}</p>`:""}<p class="note">오늘 ${g.n} ${used(id)}/${g.max}, 오늘 번 돈 ${won(S.earn)}, 시간 ${g.min}분, 체력 −${g.st}</p>${T(()=>Scores.lineHTML("gig_"+id),"")}`);
  G.act("돈 벌기 목록",open,true);G.act("닫기",()=>G.closeCard());}

/* ───────── 캠퍼스 퀵 배달 ───────── */
function delivery(){return S.deliv;}
function takeDelivery(){G=window.__g||G;const g=GIGS.deliv;const w=why("deliv");if(w){G.toast("📦 "+w);return false;}
  if(S.deliv){G.toast("📦 들고 있는 상자부터 배달해요: "+S.deliv.name);return false;}
  if(!atSpot("deliv")&&!nearBoard()){G.toast("📦 상자는 학생회관 택배 데스크(알바 게시판)에서 받아요");guide("deliv");return false;}
  const su=G.SU&&door(G.SU)||[G.P.x,G.P.z];
  const pool=G.NAMED.filter(b=>b.door!=null&&b!==G.SU&&G.NODES[b.door]&&(()=>{const d=door(b);const L=Math.hypot(d[0]-su[0],d[1]-su[1]);return L>150&&L<950;})());
  if(!pool.length){G.toast("📦 오늘은 배달할 상자가 없어요");return false;}
  const b=pool[Math.floor(Math.random()*pool.length)],d=door(b),dist=Math.hypot(d[0]-su[0],d[1]-su[1]);
  const limit=Math.round(4+dist/60);
  const ITEMS=["교재 한 상자","실험 장갑 박스","동아리 현수막","조교실 프린터 토너","과 잠바 단체 주문","연구실 간식 상자","학회 포스터 통","택배 (깨지기 쉬움)"];
  S.deliv={bi:G.B.indexOf(b),name:b.name,x:d[0],z:d[1],dist:Math.round(dist),fee:r100(3000+dist*7),t0:G.t,due:G.t+limit,limit,item:ITEMS[Math.floor(Math.random()*ITEMS.length)],veh:false};save();
  snd("click");G.toast(`📦 ${S.deliv.item}: ${b.name}까지 ${limit}분 안에 (탈것이면 1.5배)`);
  try{QuestNav.refresh();QuestNav.track("gig:deliv");}catch(_){}
  try{if(!$("card").hidden)G.closeCard();}catch(_){}
  return true;}
function deliverTick(){const o=S.deliv;if(!o||!G)return;const P=G.P;
  if(T(()=>Vehicles.driving(),false))o.veh=true;
  const b=G.B[o.bi];const here=(b&&P.inside===b)||(!P.inside&&Math.hypot(P.x-o.x,P.z-o.z)<11);if(!here)return;
  S.deliv=null;const late=G.t>o.due,fast=!late&&G.t-o.t0<=o.limit/2;let m=o.fee;const notes=[];
  if(o.veh&&!isPres()){m*=1.5;notes.push("탈것 배달 ×1.5");}
  if(fast){m+=1500;notes.push("빠른 배달 팁 +1,500원");}
  if(late){m*=0.5;notes.push("늦어서 반값");}
  roll();S.n.deliv=(S.n.deliv||0)+1;
  const r=grant("gig","gig:deliv:"+o.bi,m,"배달");book(r.money,"deliv");
  try{if(window.Scores&&o.limit>0)Scores.report("gig_deliv",Math.max(0,Math.min(100,Math.round(100*(1-(G.t-o.t0)/o.limit)))),{better:"high",unit:"%"});}catch(_){}
  try{RPG._.st(-3);}catch(_){}
  snd(late?"error":"good");
  G.toast(`📦 배달 완료! +${won(r.money)}${notes.length?" ("+notes.join(", ")+")":""}${r.money<r.ask?", 오늘 한도 넘음":""} 오늘 ${used("deliv")}/${GIGS.deliv.max}`);
  try{QuestNav.refresh();}catch(_){}
  return r;}

/* ───────── 장학금 ───────── */
function scholInfo(){roll();const d=day(),left=Math.max(0,7-(d-S.schol));const gpa=+(T(()=>G.P.gpa,0)||0);const wk=(S.week||[]).length;
  const grade=gpa>=3.3,work=wk>=6;const amt=grade?Math.min(80000,30000+Math.floor((gpa-3.3)*5+1e-9)*10000):work?40000:0;
  return {left,gpa,wk,grade,work,amt,ok:left===0&&amt>0,name:grade?"성적 장학금":"성실 근로 장려금"};}
function applySchol(){G=window.__g||G;const s=scholInfo();
  if(s.left>0){G.toast(`🎓 장학금은 게임 7일마다 한 번이에요 (${s.left}일 뒤)`);return null;}
  if(!s.amt){G.toast(`🎓 학점 3.3 이상이거나 이번 주 알바 6번 이상이면 받을 수 있어요 (지금 학점 ${s.gpa.toFixed(2)}, 알바 ${s.wk}번)`);return null;}
  S.schol=day();save();const r=grant("schol","schol",s.amt,s.name);S.total+=r.money;save();snd("levelup");
  G.toast(`🎓 ${s.name} +${won(r.money)}!`);return r;}

/* ───────── 카드 ───────── */
function est(price){const a=Math.max(1,Math.round(price/BASE_SAVE)),b=Math.max(1,Math.round(price/(BASE_SAVE+GIG_DAY)));return {plain:a,gig:b};}
function today(){roll();const B=T(()=>Balance.today().kinds.gig,null);return {earn:S.earn,n:{...S.n},cap:B&&B.capMoney||T(()=>Balance.caps.gig.money,130000),used:B?B.money:S.earn};}
function guide(id){const s=spot(id),g=GIGS[id];if(!s){G.toast(g.ic+" 지금은 갈 곳이 없어요");return;}S.pick=id;save();
  try{QuestNav.refresh();QuestNav.track("gig:pick");}catch(_){}G.toast(`${g.ic} ${g.n}: ${s.name}(으)로 가세요. 추적기에 올렸어요 (G 자동 이동)`);try{if(!$("card").hidden)G.closeCard();}catch(_){}}
function row(id){const g=GIGS[id];if(g.fest&&!T(()=>Festival.active(),null))return "";const s=spot(id),w=why(id),here=id==="deliv"?(atSpot(id)||nearBoard()):atSpot(id);
  const payTxt=id==="deliv"?"건당 약 4,000~10,000원 (탈것 ×1.5)":id==="busk"?`${won(g.pay[0])}~${won(g.pay[2])} + 구경꾼 팁`:`${won(g.pay[0])}~${won(g.pay[2])}`;
  const btn=w?`<button type="button" disabled>${E(w.length>16?w.slice(0,16)+"…":w)}</button>`:here?`<button type="button" class="pri" data-g="go:${id}">${id==="deliv"?"상자 받기":"일 시작"}</button>`:`<button type="button" data-g="nav:${id}">길 안내</button>`;
  return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${g.ic} ${E(g.n)}</b> <small class="note">${E(s?s.name:"")}, 오늘 ${used(id)}/${g.max}</small><br>
    <small class="note">${E(payTxt)}, ${g.min?g.min+"분, ":""}${hoursTxt(g)}</small><br><small>${E(g.d)}</small><div style="margin-top:4px">${btn}</div></div>`;}
function open(){G=window.__g||G;if(!G)return;roll();const t=today(),sc=scholInfo();
  const veh=T(()=>Vehicles.CAT,null);const next=veh?["scooter","classic","kei","sedan"].map(k=>veh[k]).filter(Boolean).find(v=>v.price>G.P.pay):null;
  const dv=S.deliv?`<p>📦 배달 중: <b>${E(S.deliv.item)}</b> → ${E(S.deliv.name)}, 남은 시간 ${Math.max(0,Math.round(S.deliv.due-G.t))}분${S.deliv.veh?", 탈것 ×1.5":""}</p>`:"";
  G.cardOpen("💰 돈 벌기, 캠퍼스 알바",`오늘 번 돈 ${won(t.earn)}, 관악페이 ${won(G.P.pay)}`,`${animal()?'<p class="note">이 신분은 알바를 할 수 없어요. 사람 신분으로 해 보세요.</p>':""}${dv}
    ${ORDER.map(row).join("")}
    <div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>🎓 ${E(sc.name)}</b> <small class="note">행정관, 게임 7일마다</small><br><small>학점 3.3 이상이면 성적 장학금(학점에 따라 3~8만 원), 아니면 이번 주 알바 6번 이상일 때 근로 장려금 4만 원. 지금 학점 ${sc.gpa.toFixed(2)}, 이번 주 알바 ${sc.wk}번.</small>
      <div style="margin-top:4px">${sc.left?`<button type="button" disabled>${sc.left}일 뒤 신청</button>`:`<button type="button" data-g="schol" ${sc.amt?"":"disabled"}>${sc.amt?"신청 ("+won(sc.amt)+")":"조건 미달"}</button>`}</div></div>
    <p class="note">알바 보상은 하루 ${won(t.cap)}까지 온전히 받고, 넘으면 크게 줄어요. 같은 알바는 하루 몇 번으로 정해져 있어요.${next?` 다음 탈것 '${E(next.name)}'까지 ${won(next.price-G.P.pay)}, 알바를 성실히 하면 약 ${est(next.price-G.P.pay).gig}일.`:""}</p>`);
  const cb=$("cbody");cb.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{const [a,id]=b.dataset.g.split(":");if(a==="go")start(id);else if(a==="nav")guide(id);else if(a==="schol"){applySchol();open();}});
  if(window.Vehicles)G.act("🚗 탈것 상회",()=>Vehicles.open());G.act("닫기",()=>G.closeCard(),true);}

/* ───────── 알바 게시판 (학생회관 앞, 메시 3개) ───────── */
function nearBoard(){return board&&G&&!G.P.inside&&Math.hypot(G.P.x-board.x,G.P.z-board.z)<3.2;}
function boardTex(TH){const c=document.createElement("canvas");c.width=256;c.height=160;const x=c.getContext("2d");x.fillStyle="#6b4a2b";x.fillRect(0,0,256,160);x.fillStyle="#efe3c8";x.fillRect(10,10,236,140);
  const notes=[["#ffe27a",18,54],["#a8e0ff",96,60],["#ffb3c1",176,52],["#c8f7a8",40,104],["#ffd1a1",130,106]];for(const [col,nx,ny] of notes){x.fillStyle=col;x.fillRect(nx,ny,56,38);}
  x.fillStyle="#3a2a1a";x.font="bold 30px sans-serif";x.textAlign="center";x.fillText("알바 게시판",128,44);x.font="13px sans-serif";x.fillText("배식  서가  과외  조교  배달",128,150);
  const t=new TH.CanvasTexture(c);t.colorSpace=TH.SRGBColorSpace||t.colorSpace;return t;}
function buildBoard(){const TH=window.THREE;if(!TH||!G.SU||boardMesh)return;const d=door(G.SU),c=G.SU.c;let vx=d[0]-c[0],vz=d[1]-c[1];const L=Math.hypot(vx,vz)||1;vx/=L;vz/=L;
  // 문에서 바깥쪽 4m, 옆으로 4m (문 앞을 막지 않게)
  let x=d[0]+vx*4+vz*4,z=d[1]+vz*4-vx*4;const f=T(()=>G.freeSpot(x,z,x+1,z),null);if(f){x=f[0];z=f[1];}board={x,z};
  const g=new TH.Group();const wood=new TH.MeshLambertMaterial({color:0x5a3d22});
  const post=new TH.Mesh(new TH.BoxGeometry(2.3,2.2,0.12),wood);post.position.y=1.1;
  const face=new TH.Mesh(new TH.PlaneGeometry(2.0,1.25),new TH.MeshBasicMaterial({map:boardTex(TH)}));face.position.set(0,1.45,0.07);
  const roof=new TH.Mesh(new TH.BoxGeometry(2.6,0.12,0.5),new TH.MeshLambertMaterial({color:0x2f5d8a}));roof.position.set(0,2.28,0.1);
  g.add(post,face,roof);g.position.set(x,G.hAt(x,z),z);g.rotation.y=Math.atan2(vx,vz);g.name="gigBoard";G.scene.add(g);boardMesh=g;}

/* ───────── 매 초 ───────── */
function tick(){if(!G||!G.P)return;if(!boardMesh&&G.scene&&G.SU)buildBoard();if(boardMesh)boardMesh.visible=Math.hypot(board.x-G.P.x,board.z-G.P.z)<350;
  if(S.deliv)deliverTick();caps();}
function navItems(){const out=[];if(!G||!T(()=>R.started,false)||animal())return out;
  if(S.deliv)out.push({id:"gig:deliv",title:"📦 배달: "+S.deliv.name,sub:`${S.deliv.item}, ${Math.max(0,Math.round(S.deliv.due-G.t))}분 남음`,kind:"event",x:S.deliv.x,z:S.deliv.z,priority:900,r:11,reward:40});
  if(S.pick&&GIGS[S.pick]){const s=spot(S.pick),g=GIGS[S.pick];if(s)out.push({id:"gig:pick",title:g.ic+" 알바: "+g.n,sub:s.name+"에서 '💰 돈 벌기'",kind:"side",x:s.x,z:s.z,priority:75,r:14,reward:30});}
  else if(board&&G.P.pay<15000&&!S.earn)out.push({id:"gig:board",title:"💰 알바 게시판",sub:"학생회관 앞, 돈이 모자랄 때",kind:"daily",x:board.x,z:board.z,priority:25,r:3,reward:25});
  return out;}
function boot(){X=window.RPGX;G=window.__g;R=window.__rpg;if(!X||!G||!G.P||!G.NODES||!G.scene||!R){setTimeout(boot,500);return;}
  const bi=X.interact,bh=X.hint,bb=X.bcard;
  X.interact=(...a)=>{const c=$("card");if((!c||c.hidden)&&nearBoard()&&R.started){open();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(nearBoard()&&R.started)return `<kbd>E</kbd> 💰 알바 게시판`;return bh?bh(h,...a):undefined;};
  X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started&&!animal()){
      const here=ORDER.filter(id=>{const g=GIGS[id];if(g.fest)return false;const s=spot(id);return s&&(s.b===b||(g.at==="dorm"&&b.k==="dorm")||(g.at==="lab"&&b.k==="lab"));});
      for(const id of here){const g=GIGS[id];G.act(`${g.ic} 알바: ${g.n} (${used(id)}/${g.max})`,()=>start(id));}
      if(b===G.SU)G.act("💰 돈 벌기 (알바 목록)",open);
      if(b===G.ADMIN){const s=scholInfo();G.act(`🎓 ${s.name} 신청${s.left?` (${s.left}일 뒤)`:""}`,()=>{applySchol();});}}}catch(e){console.warn("Gigs bcard",e);}return r;};
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,400);return;}if($("moneyBtn"))return;const x=document.createElement("button");x.type="button";x.id="moneyBtn";x.textContent="💰 돈 벌기";x.title="캠퍼스 알바, 배달, 장학금";x.onclick=()=>{if(R.started)open();};btns.appendChild(x);};add();
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(navItems,"돈 벌기");}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("gigs",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,day:-1,n:{},earn:0,total:0,cnt:0,week:[],schol:-99,deliv:null,pick:null,best:{}},o);save();}}});}catch(_){}
  setInterval(tick,500);tick();}
boot();
window.Gigs={GIGS,get S(){return S;},open,start,pay,takeDelivery,delivery,deliverTick,spot,atSpot,today,est,scholInfo,applySchol,why,_game:()=>game,get board(){return board;}};
})();
