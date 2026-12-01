/* 관악 미니게임 모음 (minigames.js, window.MiniGames). pack.js 다음에 로드한다.
   서울대를 몰라도 웃을 수 있는 작은 놀이 셋. 각각 캠퍼스의 사람이나 장소가 권한다.
   1) 🪑 중도 자리 사수 (중앙도서관 건물 카드): 30초 동안 빈자리가 잠깐씩 난다. 눌러서 앉는다.
      가방만 놓인 자리는 남의 자리라 누르면 주인이 노려본다. 15초부터 '시험기간'이라 빨라진다.
   2) ⛰️ 공대 언덕 등교 (언덕 아래 '공대 등산부원'): 왼발, 오른발을 번갈아 눌러 08:51부터 09:00 종 전에 301동에 닿는다.
      같은 발을 두 번 누르면 비틀, 너무 빨리 누르면 숨이 차서 쉰다. 아래는 비, 위는 눈(정문에 비가 오면 301동엔 눈이 온다는 학생 농담).
      '직통 302동' 셔틀이 옆을 지나가며 "중간엔 안 서요~".
   3) ✍️ ㄱㅅㄷ 삼행시 (정문 옆 '풍수 할아버지'): 정문이 ㄱ, ㅅ, ㄷ이라는 데서 나온 오랜 말놀이. 낱말을 골라 짓거나 직접 쓴다.
      직접 쓰면 첫소리가 ㄱ, ㅅ, ㄷ인지 한글을 풀어서 확인한다. 할아버지가 점수를 매기고 명예의 전당에 올린다.
   공통 틀: 작은 화면(캔버스) + 캠퍼스 시간 정지 + 키 입력을 본 게임으로 새지 않게 막기 + 실제 시간 기준 고정 간격 계산(느린 기기에서도 같은 속도).
   pack.js(팩차기)와 같은 방식이다. 등장인물은 모두 이름 없는 지어낸 사람이다. 진행은 localStorage "gwanak-minigames-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-minigames-v1";
let G=null,A=null,R=null,X=null,T=null;
const D=Object.assign({seat:{best:0,plays:0,day:-9},hill:{best:0,plays:0,day:-9,ontime:0},poem:{best:0,plays:0,day:-9,list:[]},fb:{}},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
window.__minigames=D;
const xp=(n,why)=>{try{A.xp(n,why);}catch(_){}};const pay=n=>{try{A.pay(n);}catch(_){G.P.pay+=n;}};
const title=t=>{try{X._story.giveTitle(t);}catch(_){}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const firstToday=k=>{const f=D[k].day!==G.dayIdx();D[k].day=G.dayIdx();D[k].plays++;return f;};

/* ═════════ 공통 작은 화면 ═════════ */
let M=null;
function injectCSS(){const c=document.createElement("style");c.textContent=`#mgOv{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(6,12,18,.55)}
#mgOv .box{width:min(380px,94vw);background:#12222c;border:1px solid #34505c;border-radius:16px;padding:10px 10px 12px;color:#f6efe1;box-shadow:0 18px 50px rgba(0,0,0,.5)}
#mgOv h3{margin:2px 4px 6px;font-size:17px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}#mgOv h3 small{font-weight:400;color:#a9b8b4;font-size:12px;white-space:nowrap}
#mgOv canvas{display:block;width:100%;border-radius:10px;touch-action:none;user-select:none;-webkit-user-select:none}
#mgOv .row{display:flex;gap:6px;margin-top:8px}#mgOv button{flex:1;min-height:44px;border:0;border-radius:10px;font-size:15px;background:#26404b;color:#f6efe1;cursor:pointer;touch-action:manipulation}
#mgOv button.pri{background:#f0b33a;color:#1b1305;font-weight:700}#mgOv .tip{font-size:12px;color:#a9b8b4;margin:6px 4px 0;min-height:1.3em}
.mgRate{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;font-size:13px}.mgRate span{flex:1 1 100%;color:#a9b8b4}.mgRate button{flex:1;min-height:38px;border-radius:10px;border:1px solid #34505c;background:#1a2f3a;color:#f6efe1;font-size:14px;cursor:pointer}
.mgRate button[aria-pressed=true]{background:#f0b33a;color:#1b1305;border-color:#f0b33a;font-weight:700}.mgRate .cnt{flex:1 1 100%;font-size:12px;color:#a9b8b4}
.mgHub{display:grid;gap:6px}.mgHub .it{border:1px solid var(--line);border-radius:10px;padding:7px 10px}.mgHub .it b{font-size:15px}.mgHub .it small{display:block;color:var(--muted)}.mgHub .it .v{float:right;font-size:12px;color:var(--amber)}
.mgPoem input{width:100%;box-sizing:border-box;font-size:16px;padding:7px 9px;margin:3px 0 6px;border-radius:8px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:inherit}
.mgPoem .ini{display:inline-block;width:1.6em;font-weight:700;color:var(--amber)}.mgPoem .poem{font-size:18px;line-height:1.7;border-left:3px solid var(--amber);padding-left:12px;margin:8px 0}`;document.head.appendChild(c);}
const tip=t=>{const el=$("mgTip");if(el)el.textContent=t;};const sub=t=>{const el=$("mgSub");if(el)el.textContent=t;};
function mgKey(e){if(!M)return;e.stopPropagation();if(e.type==="keydown"&&e.key==="Escape"){mgClose();return;}if(M.g.key&&M.g.key(e.key,e.type==="keydown",e.repeat))e.preventDefault();}
function mgOpen(g){mgClose();let sp=1;try{sp=G.speed||1;G.setSpeed(0);}catch(_){}
  const ov=document.createElement("div");ov.id="mgOv";ov.innerHTML=`<div class="box" role="dialog" aria-label="${E(g.title)}"><h3><span>${E(g.title)}</span><small id="mgSub"></small></h3><canvas id="mgCv" width="${g.w}" height="${g.h}"></canvas><div class="tip" id="mgTip"></div><div class="row" id="mgRow"></div></div>`;
  document.body.appendChild(ov);M={ov,g,cv:$("mgCv"),cx:null,raf:0,sp,t:performance.now(),manual:false};M.cx=M.cv.getContext("2d");
  for(const t of ["keydown","keyup","keypress"])window.addEventListener(t,mgKey,true);
  M.cv.addEventListener("pointerdown",e=>{e.preventDefault();try{M.cv.setPointerCapture(e.pointerId);}catch(_){}if(!g.tap)return;const r=M.cv.getBoundingClientRect();g.tap((e.clientX-r.left)/r.width*g.w,(e.clientY-r.top)/r.height*g.h);});
  M.cv.addEventListener("pointermove",e=>{if(!g.drag||!(e.buttons||e.pointerType==="mouse"))return;const r=M.cv.getBoundingClientRect();g.drag((e.clientX-r.left)/r.width*g.w,(e.clientY-r.top)/r.height*g.h,!!e.buttons);});
  for(const t of ["pointerup","pointercancel"])M.cv.addEventListener(t,()=>{g.release&&g.release();});
  const row=$("mgRow");for(const [lbl,fn,pri,fast,hold] of g.buttons||[]){const b=document.createElement("button");b.type="button";b.textContent=lbl;if(pri)b.className="pri";
    if(hold){b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(_){}fn(true);};b.onpointerup=b.onpointercancel=()=>fn(false);b.oncontextmenu=e=>e.preventDefault();}
    else if(fast)b.onpointerdown=e=>{e.preventDefault();fn();};else b.onclick=fn;row.appendChild(b);}
  const x=document.createElement("button");x.type="button";x.textContent="그만";x.onclick=mgClose;row.appendChild(x);
  const s0=g.start;g.start=(...a)=>{if(M){M.rated=false;const old=M.ov.querySelector(".mgRate");if(old)old.remove();}return s0.apply(g,a);};
  g.start();M.t=performance.now();loop();}
function mgClose(){if(!M)return;cancelAnimationFrame(M.raf);for(const t of ["keydown","keyup","keypress"])window.removeEventListener(t,mgKey,true);M.ov.remove();try{G.setSpeed(M.sp||1);}catch(_){}M=null;}
function sim(dt){if(!M)return;let left=Math.min(0.25,dt);while(left>1e-6){const h=Math.min(1/120,left);M.g.step(h);left-=h;}checkOver();}
function checkOver(){if(M&&M.g.id&&!M.rated&&M.g.state&&M.g.state.over){M.rated=true;rateRow(M.g.id,M.g.title,M.ov.querySelector(".box"));try{window.Scores&&Scores.mgDone(M.g.id,M.ov.querySelector(".box"));}catch(_){}}}
function loop(){if(!M)return;const now=performance.now();const dt=(now-M.t)/1000;M.t=now;if(!M.manual)sim(dt);try{M.g.draw(M.cx);}catch(e){console.warn("MiniGames draw",e);}
  checkOver();M.raf=requestAnimationFrame(loop);}
function banner(c,w,big,small){c.fillStyle="rgba(10,20,28,.72)";c.fillRect(0,150,w,78);c.fillStyle="#fff";c.textAlign="center";c.font="700 22px sans-serif";c.fillText(big,w/2,184);c.font="13px sans-serif";c.fillText(small,w/2,210);}

/* ═════════ 좋아요, 싫어요와 미니게임 모음 ═════════
   판이 끝나면 "이 놀이 어땠어요?" 👍/👎. 내 표는 이 기기에 남고, 서버가 있으면 POST /rate로 보낸다(놀이마다 합계만, 하루 한 표).
   '💬 한마디'는 건의함(suggest.js)으로 이어진다. 모아 둔 표는 GET /rates와 이 기기의 D.fb에서 읽어 다음 개선에 쓴다. */
const REG=[];let RATES=null,ratesAt=0;
function register(o){if(!REG.some(x=>x.id===o.id))REG.push(o);}
const base=()=>{try{return window.Suggest&&window.Suggest.base?window.Suggest.base():"";}catch(_){return "";}};
async function fetchRates(){const b=base();if(!b)return null;if(RATES&&Date.now()-ratesAt<60000)return RATES;try{const r=await fetch(b+"/rates");const j=await r.json();if(j&&j.ok){RATES=j.rates||{};ratesAt=Date.now();}}catch(_){}return RATES;}
async function vote(id,v){D.fb[id]={v,at:Date.now(),day:G?G.dayIdx():0};save();const b=base();if(!b)return null;
  try{const r=await fetch(b+"/rate",{method:"POST",headers:{"content-type":"text/plain;charset=UTF-8"},body:JSON.stringify({id,v})});const j=await r.json();if(j&&j.ok){RATES=RATES||{};RATES[id]={up:j.up,down:j.down};return j;}}catch(_){}return null;}
function rateRow(id,name,box){if(!box)return null;const old=box.querySelector(".mgRate");if(old)old.remove();const my=(D.fb[id]||{}).v||0;
  const d=document.createElement("div");d.className="mgRate";d.innerHTML=`<span>이 놀이 어땠어요? 다음 개선에 반영할게요.</span><button type="button" data-v="1" aria-pressed="${my===1}">👍 재밌어요</button><button type="button" data-v="-1" aria-pressed="${my===-1}">👎 별로예요</button><button type="button" data-v="0">💬 한마디</button><div class="cnt"></div>`;box.appendChild(d);
  const cnt=d.querySelector(".cnt");const show=r=>{if(r&&r.up!=null)cnt.textContent=`지금까지 👍 ${r.up}, 👎 ${r.down}`;};if(RATES&&RATES[id])show(RATES[id]);
  d.querySelectorAll("button").forEach(bt=>bt.onclick=async()=>{const v=+bt.dataset.v;if(!v){mgClose();try{window.Suggest&&window.Suggest.open("etc",`미니게임 '${String(name).replace(/^\S+\s/,"")}' 의견: `);}catch(_){}return;}
    d.querySelectorAll("button[data-v]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v==String(v)?"true":"false"));cnt.textContent=v>0?"고마워요! 이런 놀이를 더 만들게요.":"고마워요. 어디가 별로였는지 💬로 알려 주면 더 좋아요.";
    const r=await vote(id,v);if(r)cnt.textContent+=` (👍 ${r.up}, 👎 ${r.down})`;});return d;}
async function hub(){const rows=()=>REG.map(o=>{const my=(D.fb[o.id]||{}).v;const r=RATES&&RATES[o.id];let best="";try{best=o.best()||"";}catch(_){}
    return `<div class="it"><span class="v">${my===1?"내 표 👍":my===-1?"내 표 👎":""}${r?`, 👍${r.up} 👎${r.down}`:""}</span><b>${E(o.icon+" "+o.name)}</b><small>📍 ${E(o.where)}${best?", "+E(best):""}</small></div>`;}).join("");
  G.cardOpen("🎮 미니게임 모음",`${REG.length}가지, 판이 끝나면 👍/👎로 알려 주세요`,`<div class="mgHub" id="mgHub">${rows()}</div><p class="note">표는 놀이별 합계로만 모여 다음 개선에 쓰여요. 하고 싶은 놀이가 있으면 💬로 제안해 주세요.</p>`);
  G.act("💬 놀이 제안하기",()=>{try{window.Suggest&&window.Suggest.open("etc","이런 미니게임이 있으면 좋겠어요: ");}catch(_){}},true);G.act("닫기",G.closeCard);
  const r=await fetchRates();if(r&&$("mgHub"))$("mgHub").innerHTML=rows();}

/* ═════════ 1) 중도 자리 사수 ═════════ */
function seatGame(){const W=360,H=400,C=6,RW=5,DUR=30;let st=null;
  const pos=i=>({x:16+(i%C)*55,y:84+Math.floor(i/C)*60});
  const say=(t,s)=>{st.msg=t;st.msgT=s||1.8;};
  const BAG=["\"거기 제 자리인데요.\" 가방 주인이 노려본다","포스트잇: '잠깐 밥 먹으러 감' (세 시간 전)","가방만 여덟 시간째 공부 중인 자리다","책 세 권이 탑처럼 쌓여 있다. 건드리면 안 될 것 같다"];
  function end(){st.over=true;const n=st.score;const f=firstToday("seat");const rec=n>D.seat.best;if(rec)D.seat.best=n;
    st.result=n>=15?"열람실의 지배자. 창가에 콘센트까지!":n>=9?"창가 자리! 오늘은 될 것 같다":n>=4?"구석 자리 확보. 콘센트는 없다":"결국 계단에 앉아 공부했다";
    if(f)xp(Math.min(50,8+n*2),"자리 사수");if(n>=12)title("자리 사냥꾼");if(n>=20)title("중도 자리의 신");if(st.bad===0&&n>=8)title("남의 가방은 건드리지 않는다");save();
    tip(`${n}자리${rec?", 새 기록!":""}, ${st.result}${st.bad?` (남의 자리 ${st.bad}번)`:""}`);sub(`최고 ${D.seat.best}자리`);snd(n>=9?"badge":"click");}
  const g={id:"seat",title:"🪑 중도 자리 사수",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,score:0,miss:0,bad:0,freeze:0,next:0.5,seats:Array.from({length:C*RW},()=>({s:"p",t:0,c:pk(["#5b7aa6","#a65b5b","#5ba67a","#8a6aa6","#a68a5b","#4d8f99"])})),over:false,msg:"",msgT:0,hard:false};
     tip("초록으로 빛나는 빈자리를 눌러 앉는다. 가방만 놓인 자리는 남의 자리!");sub(`최고 ${D.seat.best}자리`);say("제1열람실, 빈자리를 노려라",2);},
   step(dt){st.clock+=dt;st.msgT-=dt;if(st.over)return;st.freeze-=dt;
     if(st.clock>=DUR){end();return;}
     if(!st.hard&&st.clock>=15){st.hard=true;say("⚠️ 시험기간 감지! 빈자리가 빨리 찬다",2.2);}
     st.next-=dt;if(st.next<=0){st.next=(st.hard?0.4:0.7)*(0.7+rr()*0.6);const ps=[];st.seats.forEach((s,i)=>{if(s.s==="p")ps.push(i);});
       if(ps.length){const s=st.seats[pk(ps)];if(rr()<0.32){s.s="b";s.t=st.hard?1.5:1.9;}else{s.s="e";s.t=st.hard?0.8:1.25;}}}
     for(const s of st.seats)if(s.s!=="p"){s.t-=dt;if(s.t<=0){if(s.s==="e")st.miss++;s.s="p";s.c=pk(["#5b7aa6","#a65b5b","#5ba67a","#8a6aa6","#a68a5b","#4d8f99"]);}}},
   tap(x,y){if(!st||st.over||st.freeze>0)return;for(let i=0;i<st.seats.length;i++){const p=pos(i);if(x<p.x||x>p.x+50||y<p.y||y>p.y+52)continue;const s=st.seats[i];
       if(s.s==="e"){s.s="me";s.t=0.7;st.score++;snd("good");if(st.score===5)say("좋아, 감 잡았다");if(st.score===10)say("옆자리 사람이 놀란 눈으로 본다");if(st.score===15)say("자리 맡기의 정석");}
       else if(s.s==="b"){st.bad++;st.freeze=0.8;say(pk(BAG),1.6);snd("click");}return;}},
   draw(c){c.fillStyle="#efe6d4";c.fillRect(0,0,W,H);c.fillStyle="#d9cdb4";for(let r=0;r<RW;r++)c.fillRect(8,84+r*60+40,W-16,10);
     c.fillStyle="#12222c";c.font="700 15px sans-serif";c.textAlign="left";c.fillText(`제1열람실, ${Math.max(0,Math.ceil(DUR-st.clock))}초`,12,26);c.textAlign="right";c.fillText(`앉은 자리 ${st.score}`,W-12,26);
     c.fillStyle=st.hard?"#c0392b":"#5a6b73";c.font="12px sans-serif";c.textAlign="left";c.fillText(st.hard?"시험기간: 빈자리 금방 참":"평소: 빈자리가 가끔 난다",12,46);
     const tt=st.clock;st.seats.forEach((s,i)=>{const p=pos(i);c.fillStyle="#b9a27f";c.fillRect(p.x+8,p.y+22,34,26);c.fillRect(p.x+12,p.y+8,26,16);
       if(s.s==="p"){c.fillStyle=s.c;c.fillRect(p.x+12,p.y+20,26,22);c.fillStyle="#f1d2b3";c.beginPath();c.arc(p.x+25,p.y+14,9,0,7);c.fill();c.fillStyle="#2b2b2b";c.beginPath();c.arc(p.x+25,p.y+10,9,Math.PI,0);c.fill();}
       else if(s.s==="e"){const a=0.45+0.35*Math.sin(tt*14);c.fillStyle=`rgba(80,200,120,${a})`;c.fillRect(p.x+2,p.y+2,46,48);c.fillStyle="#1d6b3a";c.font="700 11px sans-serif";c.textAlign="center";c.fillText("빈자리!",p.x+25,p.y+48);}
       else if(s.s==="b"){c.fillStyle="rgba(80,200,120,.18)";c.fillRect(p.x+2,p.y+2,46,48);c.fillStyle="#7a4f2a";c.fillRect(p.x+13,p.y+24,24,17);c.strokeStyle="#5a3a1e";c.lineWidth=2;c.beginPath();c.arc(p.x+25,p.y+24,7,Math.PI,0);c.stroke();}
       else if(s.s==="me"){c.fillStyle="#f0b33a";c.fillRect(p.x+2,p.y+2,46,48);c.fillStyle="#1b1305";c.font="700 13px sans-serif";c.textAlign="center";c.fillText("내 자리",p.x+25,p.y+30);}});
     if(st.msgT>0&&st.msg){c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(st.msg).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,H-34,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(st.msg,W/2,H-16);}
     if(st.over)banner(c,W,`${st.score}자리!`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 2) 공대 언덕 등교 ═════════ */
function hillGame(){const W=360,H=420,P0=[34,382],P1=[300,112],ON=30,LIMIT=45;let st=null;
  const say=(t,s)=>{st.say=t;st.sayT=s||1.8;};
  const clockStr=k=>{const s=8*3600+51*60+Math.floor(k*18);const h=Math.floor(s/3600),m=Math.floor(s/60)%60,ss=s%60;return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;};
  const lerp=t=>[P0[0]+(P1[0]-P0[0])*t,P0[1]+(P1[1]-P0[1])*t];
  function finish(late){st.over=true;const f=firstToday("hill");const k=st.clock;let res;
    if(late==="absent"){res="09:05. 출석부엔 이미 '결석'. 다음엔 셔틀을 타자";if(f)xp(8,"등교");}
    else{const on=k<=ON;if(on){D.hill.ontime++;if(!D.hill.best||k<D.hill.best)D.hill.best=k;}res=on?(k<=20?`${clockStr(k)} 도착! 교수님보다 먼저 왔다`:`${clockStr(k)} 도착. 종이 울리기 직전 착석`):`${clockStr(k)} 도착… 지각. 뒷문으로 조용히 들어갔다`;
      if(f)xp(on?30:15,"등교");if(on)title("9시 출석 성공");if(on&&k<=20)title("08:57의 전설");if(D.hill.ontime>=5)title("공대 언덕이 평지로 보인다");pay(on?2000:0);}
    st.result=res;save();tip(res);sub(D.hill.best?`최고 ${clockStr(D.hill.best)} 도착`:"아직 제시간 도착 없음");snd(late?"click":"badge");}
  function foot(f){if(!st||st.over||st.rest>0||st.stum>0)return;
    if(f===st.last){st.stum=0.35;st.dist=Math.max(0,st.dist-0.004);say(pk(["비틀!","같은 발이잖아!","발이 꼬였다"]),0.9);return;}
    st.dist+=0.0122*(0.55+0.45*st.sta/100);st.sta-=7;st.last=f;st.steps++;st.legT=0.18;
    if(st.sta<=0){st.sta=0;st.rest=1.2;say(pk(["헉헉… 잠깐만","공대생은 이걸 매일 한다고?","다리가 내 말을 안 듣는다"]),1.3);}
    if(st.dist>=1){st.dist=1;finish(st.clock>ON);}}
  const g={id:"hill",title:"⛰️ 공대 언덕 등교",w:W,h:H,
   buttons:[["👟 왼발",()=>foot("L"),true,true],["오른발 👟",()=>foot("R"),true,true],["다시",()=>g.start()]],
   start(){st={clock:0,dist:0,sta:100,last:null,stum:0,rest:0,legT:0,over:false,steps:0,bus:-1,say:"",sayT:0,result:"",
       parts:Array.from({length:50},()=>({x:rr()*W,y:rr()*H,v:110+rr()*130}))};
     tip("←→(또는 A, D, 화면 왼쪽, 오른쪽)으로 왼발, 오른발을 번갈아! 같은 발은 비틀, 너무 빨리 누르면 숨이 찬다.");sub(D.hill.best?`최고 ${clockStr(D.hill.best)} 도착`:"9시 수업, 301동");say("정문엔 비가 오는데… 위에는 눈이 온다?",2.6);},
   key(k,down,rep){if(!down||rep)return false;if(k==="ArrowLeft"||k==="a"||k==="A"){foot("L");return true;}if(k==="ArrowRight"||k==="d"||k==="D"){foot("R");return true;}return false;},
   tap(x){foot(x<W/2?"L":"R");},
   step(dt){st.clock+=dt;st.sayT-=dt;st.legT-=dt;for(const p of st.parts){p.y+=p.v*dt*(p.y<230?0.35:1);p.x+=(p.y<230?Math.sin(st.clock*2+p.v)*12:-40)*dt;if(p.y>H){p.y=-5;p.x=rr()*W;}if(p.x<0)p.x+=W;}
     if(st.over)return;st.stum-=dt;st.rest-=dt;st.sta=Math.min(100,st.sta+(st.rest>0?45:22)*dt);
     if(st.bus<0&&st.clock>=7){st.bus=0;say("🚌 직통 302동: \"중간엔 안 서요~\"",2.4);}if(st.bus>=0&&st.bus<1.2)st.bus+=dt*0.11;
     if(st.clock>ON&&!st.bell){st.bell=true;say("🔔 09:00… 종이 울렸다! 그래도 가자",2);}
     if(st.clock>=LIMIT)finish("absent");},
   draw(c){const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#dfe8ee");sky.addColorStop(.55,"#9fb3bf");sky.addColorStop(1,"#7f95a3");c.fillStyle=sky;c.fillRect(0,0,W,H);
     c.fillStyle="#5f8f55";c.beginPath();c.moveTo(0,H);c.lineTo(0,P0[1]+8);c.lineTo(P1[0],P1[1]+8);c.lineTo(W,P1[1]+8);c.lineTo(W,H);c.fill();
     c.strokeStyle="#6b6b6b";c.lineWidth=14;c.beginPath();c.moveTo(P0[0]-30,P0[1]+4);c.lineTo(P1[0]+60,P1[1]+4);c.stroke();c.strokeStyle="#f2f2f2";c.lineWidth=1.5;c.setLineDash([8,8]);c.beginPath();c.moveTo(P0[0]-30,P0[1]+4);c.lineTo(P1[0]+60,P1[1]+4);c.stroke();c.setLineDash([]);
     c.fillStyle="#cfd6da";c.fillRect(282,34,72,82);c.fillStyle="#8b98a0";for(let i=0;i<3;i++)for(let j=0;j<3;j++)c.fillRect(290+i*21,44+j*22,12,12);c.fillStyle="#12222c";c.font="700 14px sans-serif";c.textAlign="center";c.fillText("301동",318,30);
     c.fillStyle="#e9e4d6";c.fillRect(8,326,34,22);c.fillStyle="#12222c";c.font="10px sans-serif";c.fillText("정문",25,341);
     for(const p of st.parts){if(p.y<230){c.fillStyle="rgba(255,255,255,.95)";c.beginPath();c.arc(p.x,p.y,2.2,0,7);c.fill();}else{c.strokeStyle="rgba(70,110,170,.55)";c.lineWidth=1.3;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-4,p.y+11);c.stroke();}}
     if(st.bus>=0&&st.bus<1.2){const b=lerp(Math.min(1.1,st.bus));c.save();c.translate(b[0]+10,b[1]-6);c.rotate(Math.atan2(P1[1]-P0[1],P1[0]-P0[0]));c.fillStyle="#2e8b57";c.fillRect(-34,-22,68,22);c.fillStyle="#cfe";for(let i=0;i<4;i++)c.fillRect(-29+i*15,-18,10,8);c.fillStyle="#fff";c.font="700 9px sans-serif";c.textAlign="center";c.fillText("직통 302",0,-3);c.restore();}
     const p=lerp(st.dist);c.save();c.translate(p[0],p[1]);const lean=-0.25;c.rotate(lean);const swing=st.legT>0?(st.last==="L"?1:-1):0;c.strokeStyle="#2b3a44";c.lineWidth=4;c.lineCap="round";
     c.beginPath();c.moveTo(0,-22);c.lineTo(-6+swing*7,0);c.stroke();c.beginPath();c.moveTo(0,-22);c.lineTo(6-swing*7,0);c.stroke();c.fillStyle="#e9776b";c.fillRect(-8,-46,16,26);c.fillStyle="#3d4f9a";c.fillRect(-12,-44,6,18);c.fillStyle="#f1d2b3";c.beginPath();c.arc(0,-55,8,0,7);c.fill();c.restore();
     c.textAlign="left";c.fillStyle=st.clock>ON?"#c0392b":"#12222c";c.font="700 26px sans-serif";c.fillText(clockStr(st.clock),12,34);c.font="12px sans-serif";c.fillStyle="#12222c";c.fillText(`남은 언덕 ${Math.round((1-st.dist)*100)}%, 9시 수업`,12,52);
     c.fillStyle="rgba(0,0,0,.25)";c.fillRect(12,H-22,150,10);c.fillStyle=st.sta<25?"#e9776b":"#5fd0b8";c.fillRect(12,H-22,150*st.sta/100,10);c.fillStyle="#12222c";c.font="11px sans-serif";c.fillText(st.rest>0?"숨 고르는 중…":"숨",168,H-13);
     if(st.sayT>0&&st.say){c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(st.say).width+18);c.fillStyle="rgba(18,34,44,.88)";c.fillRect((W-w)/2,64,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(st.say,W/2,82);}
     if(st.over)banner(c,W,st.result.startsWith("09:05")?"결석…":st.clock<=ON?"출석!":"지각…",st.result.length>34?st.result.slice(0,34)+"…":st.result);},
   foot,get state(){return st;}};
  return g;}

/* ═════════ 3) ㄱㅅㄷ 삼행시 (카드) ═════════ */
// [낱말, 갈래] 갈래: s 공부, f 먹을 것, r 쉼, l 캠퍼스 생활, m 산, v 설렘, c 고양이, x 그 밖
const POOL={ㄱ:[["공부","s"],["국밥","f"],["기숙사","l"],["기말고사","s"],["고양이","c"],["계절학기","s"],["과잠","l"],["공강","r"],["귀가","r"],["교양","s"],["김밥","f"],["간식","f"],["갓생","l"],["관악산","m"],["깜지","s"],["개강","l"]],
 ㅅ:[["수면","r"],["셔틀","l"],["순대","f"],["시험","s"],["수강신청","s"],["선배","l"],["산책","m"],["새내기","l"],["샤로수길","f"],["설렘","v"],["삼겹살","f"],["숙제","s"],["스터디","s"],["쌀국수","f"],["새벽","r"],["소풍","v"]],
 ㄷ:[["도서관","s"],["동아리","l"],["대학원","s"],["등산","m"],["돈까스","f"],["단톡방","l"],["대기번호","s"],["동방","l"],["닭강정","f"],["독서","s"],["떡볶이","f"],["뒹굴뒹굴","r"],["데이트","v"],["등록금","x"],["단풍","m"],["동기","l"]]};
const THEME={s:"공부의 길",f:"배고픈 시인",r:"쉬고 싶은 마음",l:"캠퍼스 라이프",m:"관악산의 부름",v:"봄바람",c:"고양이의 마음"};
const SPECIAL={"기말고사, 시험, 도서관":"이건 삼행시가 아니라 내 일상이네","공강, 산책, 등산":"건강한 공강의 정석일세","국밥, 순대, 떡볶이":"점심 메뉴를 시로 쓴 사람은 처음이구먼",
 "고양이, 산책, 뒹굴뒹굴":"고양이가 쓴 삼행시 같구먼","공부, 수면, 독서":"모범생 삼행시. 수면이 가운데라 좋구먼","갓생, 새벽, 독서":"갓생의 교과서일세","개강, 설렘, 동기":"3월 2일의 공기가 느껴지네",
 "관악산, 산책, 단풍":"가을 관악을 걸어 본 사람의 시일세","과잠, 셔틀, 동아리":"새내기 1학기를 석 줄로 요약했구먼","귀가, 새벽, 대기번호":"…수강신청 날 밤이었구먼"};
const HALL=[["국립, 서울, 대학교","정답. 정문은 이 세 첫소리를 겹친 열쇠다"],["고스톱, 소주, 담배","학생들 사이에 오래 전해 오는 전설의 해석"],["공부, 수면, 독서","할아버지가 좋아하는 모범 답안"]];
const CHO=["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const ini=s=>{const ch=String(s||"").trim().charCodeAt(0);if(!(ch>=0xAC00&&ch<=0xD7A3))return null;return CHO[Math.floor((ch-0xAC00)/588)];};
const OKINI={ㄱ:["ㄱ","ㄲ"],ㅅ:["ㅅ","ㅆ"],ㄷ:["ㄷ","ㄸ"]};
const hsh=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
function judge(words){const key=words.join(", ");if(SPECIAL[key])return {score:99,line:SPECIAL[key],theme:"특별상"};
  const tags=words.map((w,i)=>{const p=POOL["ㄱㅅㄷ"[i]].find(x=>x[0]===w);return p?p[1]:null;});
  let score=60+hsh(key)%24;const cnt={};for(const t of tags)if(t)cnt[t]=(cnt[t]||0)+1;const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];let theme="";
  if(top&&top[1]===3){score+=12;theme=THEME[top[0]]||"";}else if(top&&top[1]===2)score+=5;
  const len=words.join("").length;if(!tags.some(Boolean)&&len>=4&&len<=12)score+=6;score=Math.min(98,score);
  const line=score>=95?"허허, 정문에 새겨도 되겠구먼!":score>=85?"명예의 전당에 올리겠네.":score>=75?"제법일세. 한 글자만 더 다듬어 보게.":"ㄱㅅㄷ는 넓은 글자일세. 또 지어 보게.";return {score,line,theme};}
function poemResult(words,how){const j=judge(words);const f=firstToday("poem");const rec=j.score>D.poem.best;if(rec)D.poem.best=j.score;
  D.poem.list.push({w:words,s:j.score});D.poem.list.sort((a,b)=>b.s-a.s);D.poem.list=D.poem.list.slice(0,5);if(f)xp(Math.round(j.score/4),"삼행시");if(j.score>=90){title("ㄱㅅㄷ 시인");try{G.post("ㄱㅅㄷ 삼행시",`${words.join(" / ")} (할아버지 점수 ${j.score})`);}catch(_){}}if(j.score>=99)title("정문에 새길 시");save();snd(j.score>=85?"badge":"good");
  G.cardOpen("✍️ ㄱㅅㄷ 삼행시","풍수 할아버지의 평",`<div class="mgPoem"><div class="poem">${words.map((w,i)=>`<span class="ini">${"ㄱㅅㄷ"[i]}</span>${E(w)}`).join("<br>")}</div>
    <p>"${E(j.line)}"</p><p class="note">점수 <b>${j.score}</b>${j.theme?`, ${E(j.theme)}`:""}${rec?", 내 최고 기록!":""}${how==="free"?", 직접 지은 시":""}</p></div>`);
  try{rateRow("poem","✍️ ㄱㅅㄷ 삼행시",$("cbody"));}catch(_){}
  G.act("한 편 더",poemStart,true);G.act("명예의 전당",poemHall);G.act("닫기",G.closeCard);}
function poemPick(i,words){const k="ㄱㅅㄷ"[i];const opts=POOL[k].slice().sort(()=>rr()-.5).slice(0,4);
  G.cardOpen("✍️ ㄱㅅㄷ 삼행시",`${i+1}/3, '${k}'`,`<div class="mgPoem"><div class="poem">${[0,1,2].map(j=>`<span class="ini">${"ㄱㅅㄷ"[j]}</span>${j<i?E(words[j]):j===i?"<b>?</b>":""}`).join("<br>")}</div><p>"${k}! 뭐로 하겠나?"</p></div>`);
  for(const [w] of opts)G.act(w,()=>{const nw=words.concat([w]);if(i<2)poemPick(i+1,nw);else poemResult(nw,"pick");});G.act("다른 낱말",()=>poemPick(i,words));}
function poemFree(){G.cardOpen("✍️ 직접 짓기","첫소리가 ㄱ, ㅅ, ㄷ인 낱말 셋",`<div class="mgPoem">${["ㄱ","ㅅ","ㄷ"].map((k,i)=>`<label><span class="ini">${k}</span><input id="mgP${i}" maxlength="12" autocomplete="off" placeholder="${E(pk(POOL[k])[0])}"></label>`).join("")}<p class="note" id="mgPErr"></p></div>`);
  for(let i=0;i<3;i++){const el=$("mgP"+i);for(const t of ["keydown","keyup","keypress"])el.addEventListener(t,e=>e.stopPropagation());}setTimeout(()=>{const el=$("mgP0");el&&el.focus();},30);
  G.act("할아버지께 보여 드리기",()=>{const ws=[0,1,2].map(i=>($("mgP"+i).value||"").trim().replace(/\s+/g," "));const bad=ws.map((w,i)=>!w?`${"ㄱㅅㄷ"[i]} 줄이 비었어요`:!OKINI["ㄱㅅㄷ"[i]].includes(ini(w))?`'${w}'는 ${"ㄱㅅㄷ"[i]}로 시작하지 않아요`:"").filter(Boolean);
    if(bad.length){$("mgPErr").textContent=bad[0];return;}poemResult(ws,"free");},true);G.act("뒤로",poemStart);}
function poemHall(){const mine=D.poem.list;G.cardOpen("🏛️ ㄱㅅㄷ 명예의 전당","정문 아래 게시판",`<div class="mgPoem"><h4 style="margin:4px 0">역대 해석</h4><ul style="padding-left:18px">${HALL.map(([w,d])=>`<li><b>${E(w)}</b> <small class="note">${E(d)}</small></li>`).join("")}</ul>
    <h4 style="margin:8px 0 4px">내 작품</h4>${mine.length?`<ol style="padding-left:20px">${mine.map(p=>`<li>${E(p.w.join(", "))} <small class="note">${p.s}점</small></li>`).join("")}</ol>`:`<p class="note">아직 없어요.</p>`}</div>`);G.act("한 편 짓기",poemStart,true);G.act("닫기",G.closeCard);}
function poemStart(){G.cardOpen("풍수 할아버지","정문 옆",`<div class="mgPoem"><p>"저 정문이 무슨 글자로 보이나? '샤'? 허허. '국립서울대'의 첫소리 <b>ㄱ, ㅅ, ㄷ</b>일세. 진리를 찾는 열쇠지."</p><p>"학생들은 수십 년째 저 세 글자로 말놀이를 하지. 자네도 삼행시 한번 지어 보게."</p>
    <p class="note">내 최고 점수 ${D.poem.best||"-"}${D.poem.plays?`, 지은 시 ${D.poem.plays}편`:""}</p></div>`);
  G.act("낱말 골라서 짓기",()=>poemPick(0,[]),true);G.act("직접 짓기",poemFree);G.act("명예의 전당",poemHall);G.act("다음에",G.closeCard);}

/* ═════════ 사람들: 풍수 할아버지, 공대 등산부원 ═════════ */
const NPCS=[];
function nodeNear(pt,lo,hi,id){let best=null,bd=1e9;for(const n of G.NODES){const d=Math.hypot(n[0]-pt[0],n[1]-pt[1]);if(d<lo||d>hi)continue;const s=Math.abs(d-(lo+hi)/2)+(hsh(id+n[0])%7);if(s<bd){bd=s;best=n;}}
  const n=best||[pt[0]+lo,pt[1]];const f=G.freeSpot(n[0]+2,n[1]+2,n[0],n[1]);return [f[0],f[1]];}
// Fixed quest NPCs can be created before asynchronous assets finish loading.
// Upgrade once, when visible and the shared humanoid builder is ready.
const NPC_STYLE={
 grandpa:{hair:"#d7d5ce",skin:"#ddba98",top:"#65725a",bot:"#403d35",shoe:"#725b3e",h:.94,extra:["glasses","cardigan","beard","book"],accc:"#a69b79"},
 hiker:{hair:"#282420",top:"#ed7941",bot:"#334d40",shoe:"#73513b",h:1.06,extra:["hikerhat","bigpack"],hatc:"#d9c7a0",packc:"#47664a"},
 phd:{hair:"#252127",top:"#8989c5",bot:"#303647",shoe:"#eee8df",h:1.02,extra:["messy","glasses","backpack","book"],packc:"#354767"},
 photog:{hair:"#4b3930",top:"#4f6970",bot:"#373d43",shoe:"#444444",h:1.04,extra:["cap","camera","bag"],hatc:"#8e6543"},
 recruiter:{hair:"#382b29",top:"#f29848",bot:"#354566",shoe:"#ffffff",h:1.01,extra:["varsity","lanyard","ecobag","smile"]}
};
function upgradeNpc(n){if(n.model)return true;const AS=window.ASSETS;if(!AS?.ready||!AS.makePerson)return false;
  const p=n.obj;try{let seed=2166136261;for(const c of n.id)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
    const m=AS.makePerson(n.look||"senior",{top:n.col,...NPC_STYLE[n.id],...n.appearance},seed);
    if(!m)return false;m.scale.multiplyScalar(1/p.scale.x);p.add(m);
    for(const c of n.simple){p.remove(c);if(c.material&&!Array.isArray(c.material))c.material.dispose();}
    n.simple=[];n.model=m;return true;
  }catch(e){return false;}}
function mkNpc(o){const p=G.person(o.col),simple=p.children.slice();
  if(G.makeLabel){const t=G.makeLabel(o.label);t.scale.multiplyScalar(0.32/p.scale.x);t.position.y=2.9/p.scale.y;p.add(t);window.Labels&&Labels.register("npc",t);}
  p.position.set(o.c[0],G.hAt(o.c[0],o.c[1]),o.c[1]);p.visible=false;G.scene.add(p);const n={...o,obj:p,simple,next:0,bubEnd:0,nn:{obj:p}};NPCS.push(n);return n;}
function buildNpcs(){const door=b=>b?(G.NODES[b.door]?[G.NODES[b.door][0],G.NODES[b.door][1]]:[b.c[0],b.c[1]]):null;
  mkNpc({id:"grandpa",label:"풍수 할아버지 (E)",look:"prof",col:"#8d8d86",c:nodeNear([G.GATE[0],G.GATE[1]],18,34,"gp"),h:[6,22],calls:["삼행시 한 수 어떤가?","저 정문이 '샤'로 보이나?","ㄱ, ㅅ, ㄷ… 허허"],run:poemStart,hint:"풍수 할아버지: ㄱㅅㄷ 삼행시"});
  const a=door(G.LIB),b=G.BYDONG.get("301");const t=b?door(b):[a[0],a[1]+600];const mid=[a[0]+(t[0]-a[0])*0.42,a[1]+(t[1]-a[1])*0.42];
  mkNpc({id:"hiker",label:"공대 등산부원 (E)",look:"hiker",col:"#e76f51",c:nodeNear(mid,0,60,"hk"),h:[7,20],calls:["9시 수업이면 지금 뛰어야 해!","셔틀 놓쳤어? 걸어 올라가자!","공대 언덕은 등산이야"],
   run:()=>{G.cardOpen("공대 등산부원","공대 언덕 아래, 자칭 등산부",`<p>"9시 수업 있지? 셔틀 놓쳤으면 걸어 올라가는 수밖에. 왼발, 오른발, 왼발, 오른발. 리듬이 생명이야. 너무 서두르면 중간에 숨이 차서 멈춘다?"</p><p class="note">${D.hill.best?`최고 기록: 제시간 도착 ${D.hill.ontime}번`:"아직 제시간 도착 기록 없음"}</p>`);
     G.act("같이 올라가요!",()=>{G.closeCard();mgOpen(hillGame());},true);G.act("다음에요",G.closeCard);},hint:"공대 등산부원: 언덕 등교"});}
const nearNpc=r=>NPCS.find(n=>n.obj.visible&&Math.hypot(G.P.x-n.c[0],G.P.z-n.c[1])<r);
let tickT=0,ready=false;
function frame(){if(!ready||!R.started)return;const now=performance.now();if(now-tickT<600)return;tickT=now;const P=G.P,h=G.hourOf();
  for(const n of NPCS){const d=Math.hypot(P.x-n.c[0],P.z-n.c[1]);let vis=h>=n.h[0]&&h<n.h[1]&&d<320;if(vis&&n.when){try{vis=!!n.when();}catch(_){vis=false;}}n.obj.visible=vis;if(!vis)continue;if(!n.model&&now>(n.nextModelTry||0)){n.nextModelTry=now+3000;upgradeNpc(n);}n.obj.rotation.y=Math.atan2(P.x-n.c[0],P.z-n.c[1]);
    if(!M&&!P.inside&&d<38&&now>n.next&&$("card").hidden){n.next=now+50000;try{G.say(n.nn,pk(n.calls));n.bubEnd=now+4500;}catch(_){}}
    if(n.nn.bubble&&now>n.bubEnd){n.obj.remove(n.nn.bubble);try{n.nn.bubble.material.map.dispose();n.nn.bubble.material.dispose();}catch(_){}n.nn.bubble=null;}}}
/* ═════════ 건물 놀이 모음: 건물 카드 단추가 넘치지 않게, 놀이가 둘 이상이면 단추 하나로 묶는다 ═════════
   spot({id, label, test(b), make() → game} 또는 {…, run()}). 놀이 모듈은 G.act 대신 이걸로 건물에 붙인다. */
const SPOTS=[];
function spot(o){const i=SPOTS.findIndex(x=>x.id===o.id);if(i>=0)SPOTS[i]=o;else SPOTS.push(o);}
function spotsFor(b){return SPOTS.filter(s=>{try{return !!s.test(b);}catch(_){return false;}});}
function runSpot(s,b){if(s.run){s.run(b);return;}if(G.P&&G.P.inside&&G.exitBuilding)G.exitBuilding();else G.closeCard();mgOpen(s.make());}
/* 테스트 도우미: 지금 카드의 단추 + 이 건물 놀이 단추(묶음 카드 안에 있는 것까지)를 한 목록으로. 테스트가 놀이 단추를 이름으로 찾을 때 쓴다. */
window.__acts=()=>{const real=[...document.querySelectorAll("#cacts button")];const b=G&&G.P&&G.P.inside;if(!b)return real;
  const have=new Set(real.map(x=>x.textContent));return real.concat(spotsFor(b).filter(s=>!have.has(s.label)).map(s=>({textContent:s.label,click:()=>runSpot(s,b)})));};
function spotCard(b,L){const reg=id=>REG.find(o=>o.id===id);const line=s=>{const o=reg(s.id);let best="";try{best=o&&o.best?o.best()||"":"";}catch(_){}return `${E(s.label)}${best?` <small>(${E(best)})</small>`:""}`;};
  G.cardOpen("🎮 여기서 하는 놀이",`${b.label||b.name||""}`,`<p class="note">${L.map(line).join("<br>")}</p>${L.some(s=>s.note)?`<p class="note">${[...new Set(L.map(s=>s.note&&s.note()).filter(Boolean))].map(E).join("<br>")}</p>`:""}`);
  for(const s of L)G.act(s.label,()=>runSpot(s,b));G.act("← 돌아가기",()=>{try{G.renderBuildingCard(b);}catch(_){G.closeCard();}});}
function boot(){X=window.RPGX;G=window.__g;T=window.THREE;if(!X||!G||!T||!window.RPG||!window.RPG._||!X._story||!G.LIB||!G.NODES||!G.NODES.length){setTimeout(boot,200);return;}
  A=window.RPG._;R=window.__rpg;injectCSS();try{buildNpcs();}catch(e){console.warn("MiniGames build",e);}
  const bi=X.interact,bh=X.hint,bf=X.frame,bb=X.bcard;
  X.interact=(...a)=>{if(!M&&R.started&&!G.P.inside&&!G.P.riding&&$("card").hidden){const n=nearNpc(6);if(n){n.run();return true;}}return bi?bi(...a):undefined;};
  X.hint=(hh,...a)=>{if(R.started&&!G.P.inside&&!G.P.riding){const n=nearNpc(6);if(n)return `<kbd>E</kbd> ${E(n.hint)}`;}return bh?bh(hh,...a):undefined;};
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("MiniGames frame",e);}return r;};
  spot({id:"seat",label:"🪑 중도 자리 사수",test:b=>b===G.LIB,make:seatGame});
  X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started&&b){const L=spotsFor(b);if(L.length===1)G.act(L[0].label,()=>runSpot(L[0],b));else if(L.length>1)G.act(`🎮 여기서 하는 놀이 (${L.length})`,()=>spotCard(b,L));}}catch(e){console.warn("MiniGames bcard",e);}return r;};
  try{X._more.TITLES.push(["mg_seat","자리 사냥꾼",()=>D.seat.best>=12,"중도 자리 사수 12자리"],["mg_hill","9시 출석 성공",()=>D.hill.ontime>=1,"공대 언덕 제시간 도착"],["mg_poem","ㄱㅅㄷ 시인",()=>D.poem.best>=90,"삼행시 90점"]);}catch(_){}
  try{const L=window.Lexicon;if(L){if(!L.W.some(w=>w[0]==="samhaeng"))L.W.push(["samhaeng","ㄱㅅㄷ 삼행시","정문의 세 첫소리로 짓는 말놀이. 학생들이 수십 년째 하는 놀이다.","정답은 '국립, 서울, 대학교'. 하지만 아무도 정답으로 짓지 않는다.",()=>D.poem.plays>=1]);
    if(!L.W.some(w=>w[0]==="snowrain"))L.W.push(["snowrain","정문엔 비, 301동엔 눈","캠퍼스 아래와 꼭대기의 높이 차가 커서 날씨가 다르다는 학생 농담.","공대 언덕을 걸어 올라가 보면 농담이 아닌 것 같다.",()=>D.hill.plays>=1]);}}catch(_){}
  register({id:"pack",icon:"🥛",name:"팩차기",where:"학생회관 앞 05학번 선배 (10~19시)",best:()=>{const p=window.__pack;return p&&p.best?`최고 ${p.best}개`:"";}});
  register({id:"seat",icon:"🪑",name:"중도 자리 사수",where:"중앙도서관 건물 안",best:()=>D.seat.best?`최고 ${D.seat.best}자리`:""});
  register({id:"hill",icon:"⛰️",name:"공대 언덕 등교",where:"언덕 아래 공대 등산부원 (7~20시)",best:()=>D.hill.ontime?`제시간 ${D.hill.ontime}번`:""});
  register({id:"poem",icon:"✍️",name:"ㄱㅅㄷ 삼행시",where:"정문 옆 풍수 할아버지 (6~22시)",best:()=>D.poem.best?`최고 ${D.poem.best}점`:""});
  const addMenu=()=>{const GM=window.GameMenu;if(!GM||!GM.render||!GM.render.char){setTimeout(addMenu,500);return;}if(GM._mg)return;GM._mg=true;const c0=GM.render.char;
    GM.render.char=body=>{c0(body);try{const d=document.createElement("div");d.className="gm-sec";d.innerHTML=`<h3>미니게임</h3><p>${REG.length}가지 놀이, 판이 끝나면 👍/👎</p>`;const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-minigames";b.innerHTML="🎮 미니게임 모음 <small>어디서 하는지, 내 기록, 다른 사람들의 평가</small>";b.onclick=()=>{try{GM.close();}catch(_){}hub();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("MiniGames menu",e);}};};addMenu();
  ready=true;window.MiniGames={D,open:mgOpen,close:mgClose,sim,seatGame,hillGame,poemStart,poemResult,judge,ini,register,rateRow,vote,hub,fetchRates,get REG(){return REG;},get cur(){return M;},get npcs(){return NPCS;},frame,mkNpc:o=>mkNpc(o),nodeNear:(p,lo,hi,id)=>nodeNear(p,lo,hi,id),firstToday,title,xp,pay,snd,tip,sub,banner,spot,spotsFor,runSpot,spotCard,get SPOTS(){return SPOTS;}};}
boot();
})();
