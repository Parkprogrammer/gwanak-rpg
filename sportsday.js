/* 관악 체육대회 (sportsday.js) — window.SportsDay
   대운동장에서 단과대 대항 주간 체육대회. play-kit.js 다음에 붙는다(sports.js의 대운동장 위치를 쓰고, 없으면 체육관 앞).
   - 소속 단과대 하나를 고른다(14곳, 주에 한 번 바꿀 수 있음).
   - 종목 셋: 100m 달리기(두 버튼 번갈아 누르기, 같은 버튼 두 번이면 휘청), 줄다리기(움직이는 표시가 초록 칸에 올 때 당기기),
     계주(네 구간 바통 넘기기 타이밍). 가상 선수 셋과 겨룬다.
   - 주간 단과대 순위: 단과대마다 날마다 쌓이는 가상 점수 + 내 경기 점수(1등 30, 2등 18, 3등 10, 참가 4). 주가 바뀐 뒤 열면 내 단과대 순위대로 상금.
   - 성장: 운동 능력(경기마다 오름, 최대 20, 달리기 최고 속도와 줄다리기 힘), 메달 수첩(종목별 금은동), 개인 기록(100m 초, 계주 초, 줄다리기 승).
   - 하루 상한: Balance "sport"(XP 200, 돈 25,000, 인맥 6), 종목마다 하루 3번까지 단과대 점수, 경기마다 체력 6, 게임 시간 15분.
   - 점수: sprint_100(초, 낮을수록), relay_4x100(초, 낮을수록), tug_wins(승 수). 저장 gwanak-sportsday-v1 + RPGSave ext.sportsday.
   API: window.SportsDay = {open, COLLEGES, EVENTS, S, site(), here(), result(ev,place,opt), sprintSim(taps), table(w), payWeek()} */
(function(){
"use strict";
if(window.SportsDay)return;
const K=window.PlayKit;if(!K){console.warn("sportsday.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
K.cap("sport",{label:L("체육대회","Sports day"),xp:200,money:25000,rep:6,free:3});
const COLLEGES=[["eng",L("공과대학","Engineering")],["nat",L("자연과학대학","Natural Sciences")],["hum",L("인문대학","Humanities")],["soc",L("사회과학대학","Social Sciences")],
 ["biz",L("경영대학","Business")],["cals",L("농업생명과학대학","Agriculture and Life Sciences")],["edu",L("사범대학","Education")],["art",L("미술대학","Fine Arts")],["mus",L("음악대학","Music")],
 ["he",L("생활과학대학","Human Ecology")],["vet",L("수의과대학","Veterinary Medicine")],["phar",L("약학대학","Pharmacy")],["nur",L("간호대학","Nursing")],["lib",L("자유전공학부","Liberal Studies")]];
const CN={};for(const [k,n] of COLLEGES)CN[k]=n;
const EVENTS={sprint:{n:L("100m 달리기","100m dash"),ic:"🏃"},tug:{n:L("줄다리기","Tug of war"),ic:"🪢"},relay:{n:L("400m 계주","4x100m relay"),ic:"🏅"}};
const PTS=[0,30,18,10,4];
const RIVALS=[L("체육교육과 단거리 에이스","PE department sprint ace"),L("공대 축구부 주장","Engineering soccer captain"),L("새벽 러닝 동아리 회장","Dawn running club president"),L("수의대 산악부","Vet school hiking club"),L("음대 타악기 전공","Music percussion major"),L("자연대 체육부장","Natural sciences sports chief")];
const ST=K.store("sportsday",()=>({v:1,team:null,teamW:-1,fit:0,pb:{sprint:0,relay:0},tugW:0,medals:{sprint:[0,0,0],tug:[0,0,0],relay:[0,0,0]},day:-1,dn:{},wk:{w:-1,pts:0,paid:-1},games:0,log:[]}));
const S=()=>ST.S;const week=()=>Math.floor(K.day()/7);
function rollDay(){const s=S(),d=K.day();if(s.day!==d){s.day=d;s.dn={};ST.save();}if(s.wk.w!==week()){const paid=s.wk.paid;if(s.wk.w===week()-1&&s.wk.pts)s.last={w:s.wk.w,pts:s.wk.pts};s.wk={w:week(),pts:0,paid};ST.save();}}
const hr=(a,b)=>{const x=Math.sin(a*91.7+b*47.3)*15731.7;return x-Math.floor(x);};

/* ── 주간 순위표 ── */
function table(w,mine){w=w==null?week():w;const s=S();const dayIn=w===week()?(K.day()%7)+1:7;
  return COLLEGES.map(([k],i)=>{let p=0;for(let d=0;d<dayIn;d++)p+=Math.round(6+hr(w*7+d,i)*28);const me=k===s.team?(mine!=null?mine:(s.wk.w===w?s.wk.pts:(s.last&&s.last.w===w?s.last.pts:0))):0;return {k,n:CN[k],p:p+me,me:k===s.team};}).sort((a,b)=>b.p-a.p);}
function payWeek(){const s=S();rollDay();const lw=week()-1;if(!s.team||s.wk.paid===lw||!s.last||s.last.w!==lw)return null;
  const t=table(lw,s.last.pts);const rank=t.findIndex(r=>r.me)+1;s.wk.paid=lw;ST.save();
  const r=K.grant("sport","sport:week",{money:[0,20000,14000,9000][rank]||3000,xp:rank<=3?50:20,rep:rank===1?3:1,why:L("주간 체육대회","Weekly sports day")});
  K.toast(L("🏆 지난주 체육대회: {s} {#}위! {s}","🏆 Last week's sports day: {s} placed {#}! {s}",CN[s.team],rank,K.gotTxt(r)));return rank;}

/* ── 장소 ── */
function site(){const st=T(()=>Sports.list().find(s=>s.id==="stadium"),null);if(st)return {x:st.x,z:st.z,r:75,n:L("대운동장","Main Stadium")};
  const g=K.G();const b=g&&(g.NAMED||[]).find(b=>/^체육관/.test(b.name));if(b){const d=b.door!=null&&g.NODES[b.door]?g.NODES[b.door]:b.c;return {x:d[0],z:d[1],r:30,n:L("체육관 앞","Gym entrance")};}return null;}
const here=()=>{const s=site();return !!s&&K.near(s.x,s.z,s.r);};

/* ── 정산 ── */
function result(ev,place,opt){opt=opt||{};rollDay();const s=S(),e=EVENTS[ev];if(!e)return null;s.dn[ev]=(s.dn[ev]||0)+1;s.games++;
  if(place<=3)s.medals[ev][place-1]++;const pts=s.dn[ev]<=3?(PTS[place]||4):0;if(s.team)s.wk.pts+=pts;s.fit=Math.min(20,s.fit+(place===1?0.6:0.35));
  if(ev==="sprint"&&opt.time&&(!s.pb.sprint||opt.time<s.pb.sprint))s.pb.sprint=opt.time;if(ev==="relay"&&opt.time&&(!s.pb.relay||opt.time<s.pb.relay))s.pb.relay=opt.time;if(ev==="tug"&&place===1)s.tugW++;
  s.log.unshift({ev,place,t:opt.time||0,d:K.day()});if(s.log.length>8)s.log.pop();ST.save();
  if(ev==="sprint"&&opt.time)K.score("sprint_100",opt.time,{better:"low",unit:L("초","s")});if(ev==="relay"&&opt.time)K.score("relay_4x100",opt.time,{better:"low",unit:L("초","s")});if(ev==="tug")K.score("tug_wins",s.tugW,{better:"high",unit:L("승"," wins")});
  if(!opt.noTime){try{K.G().skipMinutes(15);}catch(_){}try{RPG._.st(-6);}catch(_){}}
  const r=K.grant("sport","sport:"+ev,{xp:[0,40,28,20,12][place]||12,money:[0,6000,3500,2000,0][place]||0,rep:place===1?1:0,why:e.n});
  return {place,r,pts};}
function rivals(n){const d=K.day();return Array.from({length:n},(_,i)=>RIVALS[(d+i*2)%RIVALS.length]);}
function showResult(ev,place,opt,extra){const res=result(ev,place,opt),e=EVENTS[ev];K.snd(place===1?"levelup":place<=3?"good":"click");
  K.card(e.ic+" "+e.n,L("{#}위","Place {#}",place),`<div style="text-align:center"><div style="font-size:44px">${["","🥇","🥈","🥉","🎽"][place]||"🎽"}</div>${extra||""}
    <p>${E(L("단과대 점수 +{#}","College points +{#}",res.pts))}${S().team?" ("+E(CN[S().team])+")":""}</p><p>${E(K.gotTxt(res.r))}</p><p class="note">${E(L("운동 능력 {s}/20","Fitness {s}/20",S().fit.toFixed(1)))}</p></div>`);
  K.act(L("다시","Again"),()=>start(ev),true);K.act(L("체육대회","Sports day"),()=>open());return res;}

/* ── 100m 달리기 ── */
let game=null;
function stop(){if(game){game.dead=true;if(game.raf)cancelAnimationFrame(game.raf);if(game.off)game.off();}game=null;}
/* 탭 리듬 → 기록(초). taps: [{t,side}] 시뮬레이션용(테스트) */
function sprintSim(taps,fit){let v=0,x=0,last=null,lt=0;const top=8.6+(fit||0)*0.04;for(const tp of taps){const dt=tp.t-lt;x+=v*dt;lt=tp.t;if(x>=100)return +(tp.t-(x-100)/Math.max(v,0.1)).toFixed(2);
    if(tp.side===last)v*=0.55;else v=Math.min(top,v+1.15);last=tp.side;v=Math.max(0,v-dt*1.4);}
  while(x<100&&lt<60){lt+=0.05;v=Math.max(0,v-0.07);x+=v*0.05;if(v<=0)break;}return x>=100?+lt.toFixed(2):99;}
function sprint(){const s=S(),top=8.6+s.fit*0.04,ai=rivals(3).map((n,i)=>({n,time:+(12.6+hr(K.day(),i+3)*2.2-s.fit*0.03).toFixed(2)}));
  K.card("🏃 "+EVENTS.sprint.n,L("번갈아 누르기","Alternate taps"),`<div id="spT" style="position:relative;height:150px;background:#b4533d;border-radius:8px;margin:6px 0">${[0,1,2,3].map(i=>`<div class="spL" data-i="${i}" style="position:absolute;left:2%;top:${8+i*35}px;font-size:24px">${i===0?"🏃":"🏃‍♂️"}</div>`).join("")}<div style="position:absolute;right:3%;top:0;bottom:0;width:3px;background:#fff"></div></div>
    <p class="spM" style="text-align:center">${E(L("준비...","Ready..."))}</p><div style="display:flex;gap:8px"><button type="button" class="spA pri" style="flex:1;padding:18px;font-size:18px;touch-action:none">◀</button><button type="button" class="spB pri" style="flex:1;padding:18px;font-size:18px;touch-action:none">▶</button></div>
    <p class="note" style="text-align:center">${E(L("← → 또는 두 버튼을 번갈아. 같은 쪽을 두 번 누르면 휘청해요.","Alternate ← → or the two buttons. Same side twice and you stumble."))}</p>`);
  K.act(L("그만두기","Quit"),()=>{stop();open();});
  const cb=$("cbody"),Ls=cb.querySelectorAll(".spL"),M=cb.querySelector(".spM");let v=0,x=0,last=null,t0=0,lastF=performance.now(),go=false,fin=null;
  const tap=side=>{if(!game||!go||fin)return;if(side===last){v*=0.55;M.textContent=L("휘청!","Stumble!");}else v=Math.min(top,v+1.15);last=side;K.snd("click");};
  cb.querySelector(".spA").addEventListener("pointerdown",e=>{e.preventDefault();tap(0);});cb.querySelector(".spB").addEventListener("pointerdown",e=>{e.preventDefault();tap(1);});
  stop();game={off:K.keys(e=>{if(e.repeat)return;if(e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){tap(0);return true;}if(e.key==="ArrowRight"||e.key==="d"||e.key==="D"){tap(1);return true;}})};
  let cd=3;const count=()=>{if(!game)return;if(cd>0){M.textContent=String(cd);cd--;game.t=setTimeout(count,600);}else{M.textContent=L("출발!","Go!");go=true;t0=performance.now();lastF=t0;}};count();
  const loop=now=>{if(!game||game.dead)return;if(Ls[0]&&!Ls[0].isConnected){stop();return;}const dt=Math.min(0.05,(now-lastF)/1000);lastF=now;
    if(go&&!fin){v=Math.max(0,v-dt*1.4);x+=v*dt;const el=(now-t0)/1000;if(Ls[0])Ls[0].style.left=(2+Math.min(100,x)*0.9)+"%";ai.forEach((a,i)=>{if(Ls[i+1])Ls[i+1].style.left=(2+Math.min(100,el/a.time*100)*0.9)+"%";});
      if(x>=100){fin=+el.toFixed(2);const place=1+ai.filter(a=>a.time<fin).length;stop();
        showResult("sprint",place,{time:fin},`<p><b>${fin}${E(L("초","s"))}</b>${S().pb.sprint&&fin<=S().pb.sprint?" 🏅 "+E(L("개인 최고!","PB!")):""}</p><p class="note">${ai.map(a=>E(a.n)+" "+a.time+E(L("초","s"))).join(", ")}</p>`);return;}
      if(el>30){stop();showResult("sprint",4,{},`<p>${E(L("완주하지 못했어요.","Did not finish."))}</p>`);return;}}
    game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);}

/* ── 줄다리기 ── */
function tug(){const s=S(),opp=COLLEGES[(K.day()*3+1)%COLLEGES.length];const pow=1+s.fit*0.03,foe=0.95+hr(K.day(),9)*0.35;
  K.card("🪢 "+EVENTS.tug.n,L("상대: {s}","Vs {s}",opp[1]),`<div style="position:relative;height:40px;background:#3a4a2a;border-radius:8px;margin:8px 0"><div style="position:absolute;left:50%;top:0;bottom:0;width:2px;background:#fff8"></div><div class="tgR" style="position:absolute;top:8px;left:50%;font-size:22px;margin-left:-11px">🎀</div></div>
    <div style="position:relative;height:24px;border:1px solid #555;border-radius:12px;overflow:hidden;background:#232830"><div class="tgZ" style="position:absolute;top:0;bottom:0;left:40%;width:20%;background:#7ed95755"></div><div class="tgD" style="position:absolute;top:1px;width:20px;height:20px;margin-left:-10px">💪</div></div>
    <p class="tgM" style="text-align:center">${E(L("초록 칸에 올 때 당겨요! 리본을 왼쪽 끝까지.","Pull when it's in the green! Drag the ribbon to the left end."))}</p><button type="button" class="pri tgGo" style="width:100%;padding:16px;font-size:18px">${E(L("영차!","Heave!"))}</button>`);
  K.act(L("그만두기","Quit"),()=>{stop();open();});
  const cb=$("cbody"),Rb=cb.querySelector(".tgR"),D=cb.querySelector(".tgD"),M=cb.querySelector(".tgM");let rope=0,pos=0,dir=1,last=performance.now(),streak=0;
  const pull=()=>{if(!game)return;const d=Math.abs(pos-50);if(d<=4){rope-=7*pow;streak++;M.textContent=L("완벽한 영차! 연속 {#}","Perfect heave! Streak {#}",streak);}else if(d<=10){rope-=4*pow;streak=0;M.textContent=L("영차!","Heave!");}else{rope+=3;streak=0;M.textContent=L("헛힘!","Wasted effort!");}if(streak>=3)rope-=2;K.snd("click");};
  stop();game={off:K.keys(e=>{if(e.repeat)return;if(e.key===" "||e.key==="e"||e.key==="E"){pull();return true;}})};cb.querySelector(".tgGo").onclick=pull;
  const loop=now=>{if(!game||game.dead)return;if(!Rb.isConnected){stop();return;}const dt=Math.min(0.05,(now-last)/1000);last=now;pos+=dir*dt*95;if(pos>100){pos=100;dir=-1;}if(pos<0){pos=0;dir=1;}
    rope+=dt*foe*5.2;D.style.left=pos+"%";Rb.style.left=(50+rope*0.45)+"%";
    if(rope<=-100||rope>=100){const win=rope<=-100;stop();showResult("tug",win?1:3,{},`<p>${E(win?L("{s}을(를) 끌어왔다!","Pulled {s} over the line!",opp[1]):L("{s}에게 끌려갔다.","{s} pulled us over.",opp[1]))}</p>`);return;}
    game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);}

/* ── 계주 ── */
function relay(){const s=S(),ai=rivals(3).map((n,i)=>({n,time:+(50.5+hr(K.day(),i+11)*4-s.fit*0.05).toFixed(2)}));let leg=0,total=0;const base=[12.4,12.1,12.2,11.9].map(v=>v-s.fit*0.02);
  K.card("🏅 "+EVENTS.relay.n,L("바통 넘기기","Baton handoffs"),`<p class="rlL" style="text-align:center">${E(L("1번 주자","Runner 1"))}</p><div style="position:relative;height:28px;border:1px solid #555;border-radius:14px;overflow:hidden;background:#b4533d"><div class="rlZ" style="position:absolute;top:0;bottom:0;left:72%;width:12%;background:#ffffff55"></div><div class="rlD" style="position:absolute;top:2px;font-size:20px;margin-left:-10px">🏃</div></div>
    <p class="rlM" style="text-align:center">${E(L("주자가 흰 칸에 들어올 때 바통!","Pass the baton when the runner enters the white zone!"))}</p><button type="button" class="pri rlGo" style="width:100%;padding:16px;font-size:18px">${E(L("바통!","Baton!"))}</button>`);
  K.act(L("그만두기","Quit"),()=>{stop();open();});
  const cb=$("cbody"),D=cb.querySelector(".rlD"),M=cb.querySelector(".rlM"),Lg=cb.querySelector(".rlL");let pos=0,last=performance.now(),spd=38;
  const pass=()=>{if(!game)return;const c=78,d=Math.abs(pos-c);let add;if(d<=2.5){add=-0.35;M.textContent=L("완벽한 바통!","Perfect handoff!");}else if(d<=6){add=0;M.textContent=L("무난한 바통","Clean handoff");}else{add=pos<c?0.9:0.6+(pos-c)*0.02;M.textContent=pos<c?L("너무 일찍!","Too early!"):L("늦었다!","Late!");}
    total+=base[leg]+add;leg++;pos=0;spd=38+leg*7;K.snd(d<=6?"good":"error");
    if(leg>=4){const tm=+total.toFixed(2),place=1+ai.filter(a=>a.time<tm).length;stop();showResult("relay",place,{time:tm},`<p><b>${tm}${E(L("초","s"))}</b></p><p class="note">${ai.map(a=>E(a.n)+" "+a.time+E(L("초","s"))).join(", ")}</p>`);return;}
    Lg.textContent=L("{#}번 주자","Runner {#}",leg+1);};
  stop();game={off:K.keys(e=>{if(e.repeat)return;if(e.key===" "||e.key==="e"||e.key==="E"){pass();return true;}})};cb.querySelector(".rlGo").onclick=pass;
  const loop=now=>{if(!game||game.dead)return;if(!D.isConnected){stop();return;}const dt=Math.min(0.05,(now-last)/1000);last=now;pos+=dt*spd;D.style.left=Math.min(100,pos)+"%";
    if(pos>=100){total+=base[leg]+1.6;M.textContent=L("바통을 놓쳤다! (+1.6초)","Dropped the baton! (+1.6s)");leg++;pos=0;if(leg>=4){const tm=+total.toFixed(2),place=1+ai.filter(a=>a.time<tm).length;stop();showResult("relay",place,{time:tm},`<p><b>${tm}${E(L("초","s"))}</b></p>`);return;}Lg.textContent=L("{#}번 주자","Runner {#}",leg+1);}
    game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);}

function start(ev){rollDay();const s=S();if(!here()){K.toast(L("🏟 대운동장에서 할 수 있어요","🏟 Head to the Main Stadium"));return false;}
  if(!s.team){open();return false;}if(T(()=>K.G().P.st,50)<6){K.toast(L("🏟 체력이 모자라요. 좀 쉬고 와요","🏟 Not enough stamina. Rest first"));return false;}
  ({sprint,tug,relay})[ev]();return true;}

function open(){const g=K.G();if(!g)return;rollDay();payWeek();const s=S(),sp=site(),h=here();
  if(!s.team){K.card("🏟 "+L("관악 체육대회","Gwanak Sports Day"),L("소속 단과대 고르기","Pick your college"),`<p>${E(L("어느 단과대 대표로 뛸까요? 주에 한 번 바꿀 수 있어요.","Which college will you represent? You can switch once a week."))}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${COLLEGES.map(([k,n])=>`<button type="button" data-team="${k}">${E(n)}</button>`).join("")}</div>`);
    $("cbody").querySelectorAll("[data-team]").forEach(b=>b.onclick=()=>{s.team=b.dataset.team;s.teamW=week();ST.save();K.snd("good");open();});K.act(L("닫기","Close"),()=>g.closeCard());return;}
  const t=table(),rank=t.findIndex(r=>r.me)+1,m=s.medals;
  K.card("🏟 "+L("관악 체육대회","Gwanak Sports Day"),L("{s}, 이번 주 {#}위","{s}, rank {#} this week",CN[s.team],rank),`<p>${E(L("운동 능력 {s}/20, 경기 {#}번","Fitness {s}/20, {#} events",s.fit.toFixed(1),s.games))}</p>
    ${Object.entries(EVENTS).map(([k,e])=>`<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${e.ic} ${E(e.n)}</b> <small class="note">🥇${m[k][0]} 🥈${m[k][1]} 🥉${m[k][2]}${k==="sprint"&&s.pb.sprint?", "+E(L("최고 {s}초","best {s}s",s.pb.sprint)):""}${k==="relay"&&s.pb.relay?", "+E(L("최고 {s}초","best {s}s",s.pb.relay)):""}${k==="tug"?", "+E(L("{#}승","{#} wins",s.tugW)):""}, ${E(L("오늘 {#}번","today {#}",s.dn[k]||0))}</small><br>
      <button type="button" data-ev="${k}" ${h?"":"disabled"}>${E(L("출전","Compete"))}</button></div>`).join("")}
    ${h?"":`<p class="note">${E(L("{s}에서 출전할 수 있어요.","Compete at the {s}.",sp?sp.n:L("대운동장","Main Stadium")))}</p>`}
    <p><b>${E(L("주간 단과대 순위","Weekly college standings"))}</b></p><ol style="margin:4px 0;padding-left:22px">${t.slice(0,6).map(r=>`<li ${r.me?'style="color:#f0b33a"':""}>${E(r.n)} ${r.p}</li>`).join("")}</ol>${rank>6?`<p class="note">${rank}. ${E(CN[s.team])} ${t[rank-1].p}</p>`:""}
    <p class="note">${E(L("내 경기 점수가 단과대 점수에 더해져요. 주가 바뀐 뒤 열면 순위대로 상금(1위 2만 원).","Your results add to your college's score. Open after the week ends for prize money by rank (1st: 20,000 won)."))}</p>
    ${s.teamW!==week()?`<button type="button" data-chg="1">${E(L("소속 바꾸기","Switch college"))}</button>`:""}`);
  const cb=$("cbody");cb.querySelectorAll("[data-ev]").forEach(b=>b.onclick=()=>start(b.dataset.ev));
  cb.querySelectorAll("[data-chg]").forEach(b=>b.onclick=()=>{s.team=null;ST.save();open();});K.act(L("닫기","Close"),()=>g.closeCard());}

let SA=null;function signAt(){if(SA)return SA;const sp=site();if(!sp)return null;let x=sp.x+(sp.r>40?58:4),z=sp.z+(sp.r>40?10:4);const f=T(()=>K.G().freeSpot(x,z,x+1,z),null);if(f){x=f[0];z=f[1];}SA=[x,z];return SA;}
K.ready(g=>{const put=()=>{const a=signAt();if(!a){setTimeout(put,3000);return;}K.sign(a[0],a[1],[L("🏟 관악 체육대회","🏟 Gwanak Sports Day"),L("단과대 대항, 매주 순위","Colleges compete weekly")],{bg:"#7a2f2f"});};put();
  K.spot(()=>{const a=SA;return !!a&&K.near(a[0],a[1],4)&&$("card").hidden;},()=>open(),()=>L("🏟 체육대회","🏟 Sports day"));
  K.entry("sportsday",{icon:"🏟",label:L("관악 체육대회","Sports Day"),sub:L("달리기, 줄다리기, 계주, 단과대 주간 순위","Sprint, tug of war, relay, weekly college standings"),fn:()=>open()});});
window.SportsDay={open,start,COLLEGES,EVENTS,get S(){return S();},site,here,result,sprintSim,table,payWeek,_game:()=>game};
})();
