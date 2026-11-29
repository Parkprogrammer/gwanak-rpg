/* 5층 (snupi.js) — 컴퓨터연구소(138동) 5층과 301동에 숨긴 연구실 이스터에그.
   일부러 HUD 버튼·이름표 없이 숨겨 둔다. 찾는 길:
   · 138동 건물 카드의 "계단을 끝까지 올라가 본다" (지도에는 4층 건물인데 계단은 5층까지 이어진다)
     → 5층 복도: 509호(교수연구실), 512호(연구실), 복도 게시판
   · 301동 건물 카드의 "복도 끝에서 모터 소리가 난다" → 로봇 실험실
   · 138동 앞을 돌아다니는 작은 배달 로봇 '파이(π)' (E로 말 걸기)
   · 밤에 138동 꼭대기 층 창문 하나만 불이 켜진다
   · 전설 도감(L)에 섞여 들어가는 전설 1개·이스터에그 7개·밤 목격담 1개·NPC 잡담 (Legends.add)
   다 찾으면 칭호 'SNUPI 명예 연구원'과 '5층 방문증'.
   연구 내용은 연구실 홈페이지 https://pi.snu.ac.kr/ 공개 소개를 바탕으로 새로 썼다. 대사·사건은 게임용 각색.
   실명은 509호 문패 한 곳에만 쓴다(연구실 책임자 본인 요청, 2026-11-29).
   본체는 건드리지 않고 window.RPGX 고리(frame·bcard·interact·hint)에 합성으로 끼어든다(fun.js와 같은 방식).
   진행은 localStorage "gwanak-snupi-v1" (gwanak* 이므로 멀티플레이 서버 저장에 함께 실린다). */
(function(){
"use strict";
// 위치: 홈페이지에는 302동 319호도 적혀 있다. 옮기려면 annex 값만 바꾸면 된다.
const SITE={dong:"138",office:"509",lab:"512",annex:"301"};
const KEY="gwanak-snupi-v1";
let G=null,X=null,B138=null,BANX=null;
const S0=()=>({v:1,found:{},day:{},n:{},done:0});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const hashS=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(e){}};
const H=()=>G.hourOf(),WD=()=>G.wday(),DAY=()=>G.dayIdx();
const roll=(k,p)=>(hashS(k+":"+DAY())%1000)/1000<p;
const once=k=>{if(S.day[k]===DAY())return false;S.day[k]=DAY();save();return true;};
const cnt=k=>{S.n[k]=(S.n[k]||0)+1;save();return S.n[k];};
const RP=()=>window.RPG&&window.RPG._;
const role=()=>{try{return window.__rpg.role;}catch(e){return null;}};
const hh=()=>String(Math.floor(H())).padStart(2,"0")+":"+String(Math.floor((H()%1)*60)).padStart(2,"0");
function xp(n,why){try{RP().xp(n,why||"5층");}catch(e){}}
function st(n){try{RP().st(n);}catch(e){G.P.st=Math.max(0,Math.min(100,G.P.st+n));}}
function give(id){try{X._.give(id);}catch(e){}}
function stat(k){try{return X._.stat(k)||0;}catch(e){return 0;}}
function title(t){try{const s=X._story;if(s&&s.S){if(!s.S.titles.includes(t))s.S.titles.push(t);s.S.title=t;}}catch(e){}G.toast("칭호 획득: "+t);snd("badge");}
function egg(id){try{window.Legends&&Legends.egg(id);}catch(e){}}

/* ── 아이템 ── */
const ITEMS={
 snupi_cookie:{n:"연구실 쿠키",slot:"use",st:15,d:"512호 간식 서랍에서 나온 사람 모양 쿠키. 자세히 보면 관절이 있다. 체력 +15"},
 snupi_glove:{n:"텔레오퍼레이션 장갑",slot:"acc",fx:{INT:1,LUK:2},d:"리더 팔 손잡이에 손때가 묻은 장갑. 데모 다섯 개의 증표. 지능 +1, 운 +2"},
 snupi_photo:{n:"새벽 5층 창문 사진",slot:"acc",fx:{INT:1,CHA:1},d:"138동 꼭대기 층 창문 하나만 환한 사진. 지능·매력 +1"},
 snupi_pass:{n:"5층 방문증",slot:"acc",fx:{INT:2,CHA:1,LUK:1},d:"'From Agentic to Physical Intelligence'라고 적힌 방문증. 지능 +2, 매력 +1, 운 +1"}
};

/* ── 발견 목록: 다 모으면 명예 연구원 ── */
const FOUND=["office","lab","board","teleop","white","robot","annex","mirror"];
function found(k){if(S.found[k])return;S.found[k]=Date.now();save();
  const n=FOUND.filter(f=>S.found[f]).length;
  if(n===FOUND.length&&!S.done){S.done=1;save();give("snupi_pass");title("SNUPI 명예 연구원");G.badge("snupi","5층의 모든 것");
    G.post("관악당봇","누군가 138동 5층에서 방문증을 받아 갔다는 소문이 돈다");}}

/* ── 카드 ── */
function css(){if(document.getElementById("sp-css"))return;const s=document.createElement("style");s.id="sp-css";s.textContent=`
.sp-card p{line-height:1.6}
.sp-plate{display:inline-grid;gap:1px;padding:8px 14px;margin:2px 0 8px;border-radius:6px;background:linear-gradient(#e9e4d6,#cfc8b6);color:#1b2733;box-shadow:inset 0 0 0 2px #8a8371,0 2px 0 #0004;text-align:center;min-width:120px}
.sp-plate small{font-size:11px;letter-spacing:.2em;opacity:.7}.sp-plate b{font-size:13px}.sp-plate span{font-size:16px;letter-spacing:.15em}
.sp-plate i{font-style:normal;font-size:10px;margin-top:3px;padding:1px 6px;border-radius:9px;background:#1b273322}
.sp-led{font-family:ui-monospace,Menlo,monospace;background:#0d1720;border:1px solid #2a4152;border-radius:8px;padding:8px 10px;color:#8fe3ff;font-size:12px;line-height:1.55}
.sp-led b{color:#c8f4ff}.sp-face{font-size:22px;letter-spacing:.1em;color:#8fe3ff;text-align:center;margin:2px 0 6px}
.sp-wb{background:#f6f7f2;color:#24313c;border-radius:6px;padding:10px 12px;font-family:"Nanum Pen Script","Comic Sans MS",cursive,var(--body);line-height:1.6;box-shadow:inset 0 0 0 3px #b9bfc4}
.sp-wb .r{color:#c0392b}.sp-wb .b{color:#2457a6}
.sp-post{display:inline-block;background:#ffe98a;color:#3b3200;padding:4px 8px;transform:rotate(-2deg);font-size:12px;box-shadow:0 2px 3px #0005}`;document.head.appendChild(s);}
function card(t,sub,html,btns){css();G.cardOpen(t,sub,`<div class="sp-card">${html}</div>`);for(const [l,f,p] of btns)G.act(l,f,p);snd("open");}
const toBuilding=b=>()=>{if(G.P.inside===b)G.renderBuildingCard(b);else G.closeCard();};

/* ───────── 138동: 5층 ───────── */
function people512(){const h=H(),w=WD(),k=hashS("ppl"+DAY());
  if(h>=2&&h<6)return roll("empty512",0.3)?0:1+k%2;
  if(h>=6&&h<10)return 1+k%2;if(h>=10&&h<19)return (w>=5?1:4)+k%4;return 2+k%3;}
function floor5(b){const h=H();found("floor");
  const n=people512();
  const amb=h>=22||h<6?`복도 불은 반쯤 꺼져 있다. 그런데 복도 끝 <b>512호</b>만 환하다. 문틈으로 낮게 윙— 하는 모터 소리.`
    :h<9?`아직 조용한 아침 복도. 512호 앞에 커피 컵 두 개가 놓여 있다. 밤을 새운 흔적일까, 일찍 온 흔적일까.`
    :`형광등 하나가 깜빡인다. 512호 쪽에서 키보드 소리와 가끔 "오, 됐다!" 하는 목소리. 로봇 팔 관절이 돌아가는 소리도 섞여 있다.`;
  card("컴퓨터연구소 5층","복도",`<p class="note">안내판에는 분명 4층까지라고 적혀 있었는데, 계단은 한 층 더 이어졌다.</p><p>${amb}</p>`,[
    ["🚪 509호 앞에 선다",()=>office(b),true],
    [n?"🚪 512호 문을 열어 본다":"🚪 512호 문고리를 돌려 본다",()=>n?lab(b):(G.toast("잠겨 있다. 안에서 충전 중인 로봇의 팬 소리만 들린다"),floor5(b))],
    ["📌 복도 게시판",()=>board(b)],
    ["1층으로 내려간다",toBuilding(b)]]);}

/* 509호 */
function officeState(){const h=H(),w=WD(),r=hashS("of"+DAY())%10;
  if(h>=21||h<2)return r%2?"lit":"dark";if(h<8.5)return "dark";
  if(w>=5)return r<3?"in":"dark";
  return r<2?"trip":r<5?"meeting":"in";}
function office(b,force){const s=force||officeState();
  const slide={in:"재실",meeting:"회의 중",trip:"출장 중",lit:"재실",dark:"퇴근"}[s];
  const txt={in:"문틈으로 영어 화상회의 소리와 빠른 키보드 소리가 들린다.",
    meeting:"안에서 웃음소리와 함께 \"그럼 그건 로봇으로 직접 해 보죠\"라는 말이 들린다. 회의가 한창이다.",
    trip:"문 앞에 학회 포스터 통과 택배 상자 두 개가 기대어 있다. 또 어디론가 발표하러 가신 모양이다.",
    lit:`밤 ${hh()}. 문 아래로 불빛이 새어 나온다. 마감 시즌인가 보다.`,
    dark:"불이 꺼져 있다. 문 옆 메모: '급한 일은 메일로 :)'"}[s];
  const btns=[];
  if(s==="in")btns.push(["✊ 똑똑, 노크한다",()=>meet(b),true]);
  if(s==="meeting")btns.push(["회의가 끝날 때까지 기다린다 (20분)",()=>{G.skipMinutes(20);if(rr()<0.55){G.toast("문이 열리고 사람들이 우르르 나온다");office(b,"in");}else{G.toast("회의가 길어진다. 안에서 '하나만 더'라는 말이 세 번째 들린다");office(b);}},true]);
  if(s==="lit")btns.push(["노크하지 않고 문 앞에 캔커피를 두고 간다 (1,200원)",()=>{if(G.P.pay<1200){G.toast("관악페이가 모자라요");return;}if(once("canCoffee")){G.P.pay-=1200;G.P.rep+=1;xp(5,"응원");}G.toast("조용히 캔커피를 두고 왔다. 인맥 +1");floor5(b);},true]);
  btns.push(["🔎 문패를 자세히 본다",()=>{found("office");card("509호","문패",plate(slide)+`<p>문패 아래 손바닥만 한 스티커: <b>From Agentic to Physical Intelligence</b>. 그 옆에 누군가 볼펜으로 작게 <b>π</b>를 그려 놓았다.</p><p class="note">화면 속에서 일하는 AI 에이전트에서, 현실에서 몸을 움직이는 AI까지. 이 층 사람들의 좌우명인 듯하다.</p>`,[["뒤로",()=>office(b),true]]);xp(3);}]);
  btns.push(["복도로",()=>floor5(b)]);
  card("509호","교수연구실",plate(slide)+`<p>${txt}</p>`,btns);}
const plate=slide=>`<div class="sp-plate"><small>${SITE.office}</small><b>교수연구실</b><span>유영재</span><i>${E(slide)}</i></div>`;
function meet(b){found("office");
  if(!once("meet")){card("509호","교수연구실",`<p>"아까 그 얘기, 생각해 봤어요? 다음에 또 와요."</p>`,[["복도로",()=>floor5(b),true]]);return;}
  const g=role()==="grad";
  card("509호","교수연구실",`<p>"네, 들어오세요. ${g?"어, 우리 층 사람이었나? ":"아, 처음 보는 얼굴이네요. "}요즘 뭐 하고 있어요?"</p>`,[
    ["\"AI 에이전트를 만들고 있어요\"",()=>reply(b,"\"좋네요. 화면 안에서 일 잘하는 에이전트가 되면, 그다음은 몸이에요. 그 에이전트가 로봇 팔을 쥐면 뭘 할지, 다음 주까지 생각해 와요.\"",{xp:20}),true],
    ["\"로봇을 가르치고 있어요\"",()=>reply(b,"\"실시간으로 돌아가요? 로봇은 생각이 끝날 때까지 기다려 주지 않아요. 생각하면서 움직이게 해 봐요.\"",{xp:20})],
    ["\"솔직히… 게임하고 있었어요\"",()=>{reply(b,"\"오, 그것도 데이터예요. 사람이 키보드랑 마우스로 하는 행동을 잔뜩 모아서 로봇한테 가르치기도 하거든요. 대신 재밌게 해요. 지루한 데이터는 모델도 지루해해요.\"",{xp:20});egg("sp_d2e");}]]);}
function reply(b,line,f){G.skipMinutes(15);xp(f.xp,"면담");G.P.rep+=1;
  const tail=role()==="grad"?`<p class="note">나가려는데 등 뒤에서: "아, 그리고 마감 일요일 자정인 거 알죠?"</p>`:"";
  card("509호","교수연구실",`<p>${E(line)}</p>${tail}<p class="note">경험치 +${f.xp} · 인맥 +1</p>`,[["복도로",()=>floor5(b),true]]);}

/* 512호 */
function lab(b){found("lab");const n=people512(),h=H();
  const mood=h>=0&&h<6?`새벽 ${hh()}인데 ${n}명이 남아 있다. 한 명은 GPU 대기열을, 한 명은 로봇을 보고 있다.`
    :h>=19?`저녁 ${hh()}. ${n}명이 배달 음식을 사이에 두고 그래프 얘기를 하고 있다.`
    :`${n}명이 각자 모니터 앞에 있다. 누군가 "그거 월드 모델로 예측해 보면?" 하고 묻는다.`;
  card("512호","연구실",`<p>문을 열자 모니터 불빛과 서버 팬 소리. 화이트보드 맨 위에 큰 글씨로 <b>From Agentic to Physical Intelligence</b>.</p>
    <p>창가에는 로봇 팔 두 대가 마주 보고 있다. 사람이 손잡이를 잡고 움직이는 <b>리더 팔</b>, 그 움직임을 그대로 따라 하는 <b>팔로워 팔</b>. 구석 거치대에는 사람만 한 휴머노이드가 충전 케이블을 꽂은 채 눈을 감고(?) 서 있다.</p>
    <p class="note">${E(mood)}</p>`,[
    ["🤖 텔레오퍼레이션 해 보기 (15분)",()=>teleop(b),true],
    ["📝 화이트보드 보기",()=>white(b,hashS("wb"+DAY())%4)],
    ["🖥 옆자리 모니터 들여다보기",()=>peek(b)],
    ["🍪 간식 서랍 열기",()=>snack(b)],
    ["💺 빈 자리에 앉아 본다",()=>seat(b)],
    ["복도로",()=>floor5(b)]]);}
const TASKS=[["☕ 컵 세 개 쌓기",0.62,"컵 세 개가 탑이 됐다. 뒤에서 누가 \"방금 거 저장!\" 하고 외친다.","세 번째 컵에서 팔이 멈칫, 탑이 무너졌다. \"괜찮아요, 실패 데이터도 데이터예요.\""],
  ["🧺 수건 개기",0.42,"네 귀를 맞춰 반듯하게 접었다. 사람보다 느리지만 사람보다 반듯하다.","수건이 팔에 감겨 로봇이 망토를 두른 꼴이 됐다. 누군가 사진을 찍어 단톡방에 올렸다."],
  ["🍪 쿠키 부수지 않고 집기",0.52,"쿠키를 살짝 집어 접시에 옮겼다. 힘 조절 합격.","쿠키가 두 조각 났다. 깨진 쿠키는 시연자가 먹는 게 이 방 규칙이다. 체력 +3"]];
function teleop(b){card("텔레오퍼레이션","512호 창가",`<p>리더 팔 손잡이를 잡는다. 손목을 돌리면 맞은편 팔로워 팔도 똑같이 손목을 돌린다. 이렇게 녹화한 시연이 로봇의 교과서가 된다.</p><p class="note">오늘까지 내가 녹화한 데모: ${S.n.demo||0}개</p>`,
  [...TASKS.map((t,i)=>[t[0],()=>{G.skipMinutes(15);st(-3);found("teleop");const ok=rr()<t[1]+stat("LUK")*0.02;
    let html=`<p>${E(ok?t[2]:t[3])}</p>`;if(!ok&&i===2)st(3);
    if(rr()<0.25)html+=`<p class="note">그런데 팔로워 팔이 내 손보다 아주 살짝 먼저 움직인 것 같다. "다음 동작을 미리 예측하면서 움직이게 해 둔 거예요. 생각 끝날 때까지 멈춰 있으면 로봇이 뚝뚝 끊기거든요."</p>`;
    if(ok){const d=cnt("demo");xp(12,"데모");html+=`<p class="note">데모 저장 · 누적 ${d}개 · 경험치 +12</p>`;if(d===5){give("snupi_glove");html+=`<p><b>"다섯 개나요? 이거 가져가요."</b> 손때 묻은 장갑을 받았다.</p>`;}}
    else{xp(4);html+=`<p class="note">경험치 +4</p>`;}
    card("텔레오퍼레이션","512호 창가",html,[["한 번 더",()=>teleop(b),true],["연구실 둘러보기",()=>lab(b)]]);},i===0]),["그만둔다",()=>lab(b)]]);}
const BOARDS=[
 {h:`왼쪽엔 뾰족뾰족한 별, 오른쪽엔 몽글몽글한 구름. 그 아래: <b>"어느 쪽이 '키키'일까?"</b>`,
  ch:[["뾰족한 쪽",`대부분의 사람이 그렇게 고른다. 말소리와 모양을 잇는 직감이다. 보드 구석에 작게: <span class="b">"언어 모델도 소리와 의미를 이어 붙일까?"</span>`,8],["둥근 쪽",`드문 선택이다. 누군가 빨간 펜으로 적어 놓았다: <span class="r">"소수 의견도 데이터에 넣을 것!"</span>`,5]]},
 {h:`식이 반은 한국어, 반은 영어다.<br>"조건 정리: x &gt; 0. <span class="b">Then f'(x)=0 gives x=3.</span> 그러니까 최솟값은…"<br><span class="r">← 섞어서 생각하면 더 잘 푼다?</span>`,
  ch:[["이어서 풀어 본다",`답: 최솟값은 3. 한국어로 시작해서 영어로 계산하고 한국어로 끝냈다. 나도 모르게.`,8]]},
 {h:`'아직 아무도 못 푼 문제' 한 줄. 그 아래 큰 글씨: <b>"정답을 모르는 문제의 답은 어떻게 채점하지?"</b>`,
  ch:[["내 답을 적어 본다",`잠시 뒤 누군가 빨간 펜으로 채점했다: <span class="r">답 0점, 논리 전개 3점.</span> 이 방은 풀이 과정을 본다.`,6]]},
 {h:`마감 달력. 동그라미 친 날짜 옆에 학회 약자가 줄줄이. 맨 아래 누군가 크게: <b>"이번 가을 NeurIPS 3 · CoRL 2 · EMNLP 5 🎉"</b>`,
  ch:[["박수를 친다 👏",`모니터 너머에서 누군가 고개를 들고 같이 박수를 친다. 인맥 +1`,4,1]]}];
function white(b,i){found("white");const w=BOARDS[i%BOARDS.length];
  card("화이트보드","512호",`<div class="sp-wb">${w.h}</div>`,[...w.ch.map((c,j)=>[c[0],()=>{const k="wb"+(i%BOARDS.length);if(i%BOARDS.length===0)egg("sp_kiki");if(once(k)){xp(c[2],"화이트보드");if(c[3])G.P.rep+=c[3];}
      card("화이트보드","512호",`<div class="sp-wb">${w.h}</div><p>${c[1]}</p>`,[["다른 칸도 본다",()=>white(b,i+1),true],["연구실 둘러보기",()=>lab(b)]]);},j===0]),
    ["다른 칸도 본다",()=>white(b,i+1)],["연구실 둘러보기",()=>lab(b)]]);}
const PEEKS=["로봇 팔 영상 옆에 그래프. 제목은 '생각하면서 움직이기'. 끊김 없이 이어지는 동작이 핵심인가 보다.",
 "표 하나: 배달 로봇 한 대의 하루 손익. 전기료, 바퀴 수리비, 보도블록 충격 횟수… 맨 아래 숫자는 빨간색이다. 밖에서 본 그 작은 로봇이 생각난다.",
 "데스크톱 화면 녹화 수천 시간. 사람이 마우스로 한 일을 로봇이 배우는 중이라고 적혀 있다.",
 "논문 초안. 커서가 '제출' 버튼 위에서 3분째 멈춰 있다. 모니터 주인은 숨을 참고 있다.",
 "터미널 화면: GPU 대기열 17번째. 모니터 주인은 엎드려 자고 있다.",
 "로봇 시점 영상. 손이 물건을 집기 직전, 화면에 작은 점이 '여기'를 가리킨다."];
function peek(b){G.skipMinutes(2);const n=cnt("peek");
  if(n>=3&&!S.found.mirror){found("mirror");egg("sp_mirror");xp(15,"???");
    card("옆자리 모니터","512호",`<p>모니터에 3D 캠퍼스가 떠 있다. 컴퓨터연구소, 5층, 512호… 화면 속 512호 안에 누군가 서서 옆자리 모니터를 들여다보고 있다.</p><p>뒤를 돌아본다. 아무도 없다.</p><p class="note">모니터 구석 창 제목: <b>gwanak-rpg</b></p>`,[["…모르는 척한다",()=>lab(b),true]]);return;}
  card("옆자리 모니터","512호",`<p>${E(pk(PEEKS))}</p>`,[["한 번 더 슬쩍",()=>peek(b),true],["예의 바르게 그만둔다",()=>lab(b)]]);}
function snack(b){if(!once("snack")){G.toast("서랍이 비었다. 내일 누군가 채워 놓겠지");lab(b);return;}
  give("snupi_cookie");let html=`<p>서랍 안에 사람 모양 쿠키가 가득. 하나 집었다. 자세히 보니 팔다리에 관절 선이 그려져 있다.</p>`;
  if(rr()<0.25||!S.n.snackSeen){html+=`<p>…그 순간 쿠키 하나가 서랍 밖으로 뛰쳐나가 책상 사이로 사라졌다. 눈을 비볐다. 피곤한 게 틀림없다.</p>`;egg("sp_cookie");}
  S.n.snackSeen=1;save();card("간식 서랍","512호",html,[["연구실 둘러보기",()=>lab(b),true]]);}
function seat(b){const R=window.__rpg;
  if(role()==="grad"&&R&&R.lab===b){card("내 자리","512호",`<p>내 자리다. 모니터에 붙은 포스트잇이 늘었다: <span class="sp-post">화분 물 주기 · 미팅 슬라이드 · 데모 5개</span></p>`,[["연구실 둘러보기",()=>lab(b),true]]);return;}
  if(role()==="grad"){card("빈 자리","512호",`<p>모니터에 포스트잇: <span class="sp-post">새로 온 분 자리 :)</span></p><p>여기 앉으면 이곳이 내 연구실이 된다. 실험도 논문도 미팅도 여기서.</p>`,[
    ["여기를 내 연구실로 한다",()=>{R.lab=b;xp(20,"합류");G.toast("내 연구실: 컴퓨터연구소 512호");G.post("익명","컴연 5층에 새 얼굴 들어왔다는데");lab(b);},true],["그냥 앉아만 본다",()=>lab(b)]]);return;}
  card("빈 자리","512호",`<p>빈 책상 위 쪽지: <span class="sp-post">함께 연구할 사람 찾습니다 — 에이전트, 로봇, 그리고 둘 다</span></p><p class="note">아래에 QR 코드가 붙어 있다.</p>`,[
    ["QR을 찍어 둔다",()=>{if(once("qr"))xp(3);G.toast("찰칵. 나중에 볼 것 같지는… 아니, 볼 수도?");lab(b);},true],["연구실 둘러보기",()=>lab(b)]]);}

/* 복도 게시판 */
const POSTERS=[["🎉 2026 가을 학회 소식","NeurIPS 3편 · CoRL 2편 · EMNLP 5편 채택. 축하합니다!"],["🧠 주간 랩 세미나","이번 주 주제: 월드 모델. 간식 있음(선착순, 보통 3분 컷)"],
 ["🤖 로봇 근처 음료 금지","특히 아메리카노. 지난번 일을 기억합시다."],["📸 AI Festa 2026 시연 후기","피지컬 AI 부스 앞에 줄이 섰다. 로봇이 사진을 제일 많이 찍혔다."],
 ["👋 2026 가을 새 식구","학생 일곱 명, 박사후연구원 두 명. 복도에서 마주치면 인사해 주세요."],["🏝 랩 MT 사진","제주 바다, 녹차밭, 그리고 고기 굽다 탄 소시지."],
 ["🦾 첫 로봇 들어온 날","상자 뜯는 데만 한 시간. 사진 속 모두가 웃고 있다."]];
function board(b){found("board");const pick=POSTERS.slice().sort((a,c)=>hashS(a[0]+DAY())-hashS(c[0]+DAY())).slice(0,4);
  card("📌 5층 복도 게시판","",pick.map(([t,s])=>`<p><b>${E(t)}</b><br><span class="note">${E(s)}</span></p>`).join("")+`<p><span class="sp-post">Derpy 출장 중 🐯</span></p>`,[
    ["구석 포스트잇을 자세히 본다",()=>{egg("sp_derpy");G.toast("'Derpy 행사 출장 중 🐯 — 찾지 마세요.' Derpy가 누군지는 아무도 설명해 주지 않는다");},true],
    ["포스터 사진 찍어 두기",()=>{if(once("b5"))xp(4);G.toast("찰칵. 5층 게시판 기록 완료");floor5(b);}],["복도로",()=>floor5(b)]]);}

/* ───────── 301동: 로봇 실험실 ───────── */
function annex(b){found("annex");
  card("복도 끝 실험실",b.label,`<p>문에 종이 한 장: <span class="sp-post">로봇 실험 중 — 문 닫아 주세요</span></p>
    <p>바닥에 테이프로 그린 길, 그 끝에 나무로 만든 경사판. 138동 앞에서 본 작은 배달 로봇과 꼭 닮은 로봇이 경사판 앞에서 바퀴를 앞뒤로 굴리며 고민 중이다. 칠판에는 <b>"301동까지: 원가 비교"</b>.</p>`,[
    ["📊 칠판 원가표 보기",()=>{if(once("cost"))xp(5);card("301동까지: 원가 비교","칠판",`<div class="sp-wb">🚌 셔틀: 0원 · 대기 평균 8분 · <span class="r">줄 서면 체감 20분</span><br>🚶 도보(정문부터): 25분 · 체력 −15 · 다리 통증 이틀<br>🤖 로봇: 전기료 23원 · <span class="r">언덕에서 세 번 멈춤 · 사람이 들어 준 횟수 2회</span><br><br><b>결론:</b> 사람이 들어 주는 비용까지 넣으면 로봇이 제일 비싸다. <span class="b">→ 다음 논문 주제?</span></div>`,[["돌아가기",()=>annex(b),true]]);},true],
    ["🛞 경사판 시험 도와주기 (15분)",()=>{if(!once("ramp")){G.toast("오늘 실험은 끝났다. 로봇이 충전 중이다");return;}G.skipMinutes(15);st(-4);xp(12,"실험");
      const ok=rr()<0.5;card("경사판 시험",b.label,`<p>${ok?"세 번째 시도에 경사판 꼭대기에 올랐다! 다 같이 박수. 로봇 화면에 ^ ^":"반쯤 오르다 뒤로 스르륵. \"공대 언덕은 아직 벤치마크예요.\""}</p><p class="note">경험치 +12 · 체력 −4</p>`,[["돌아가기",()=>annex(b),true]]);}],
    ["나간다",toBuilding(b)]]);}

/* ───────── 밤의 창문 (138동 꼭대기 층) ───────── */
let win=null;
function mkWindow(b){const d=G.NODES&&b.door!=null?G.NODES[b.door]:b.c;let best=null;
  for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz;if(L2<16)continue;
    const t=Math.max(0.2,Math.min(0.8,((d[0]-a[0])*dx+(d[1]-a[1])*dz)/L2)),px=a[0]+dx*t,pz=a[1]+dz*t,dd=Math.hypot(d[0]-px,d[1]-pz);if(!best||dd<best.dd)best={px,pz,dx,dz,dd,L:Math.sqrt(L2)};}
  if(!best)return null;let nx=-best.dz/best.L,nz=best.dx/best.L;if((best.px-b.c[0])*nx+(best.pz-b.c[1])*nz<0){nx=-nx;nz=-nz;}
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.15),new THREE.MeshBasicMaterial({color:"#ffe7a3"}));
  m.position.set(best.px+nx*0.12,(b.top||b.ground+b.h)-2.6,best.pz+nz*0.12);m.rotation.y=Math.atan2(nx,nz);m.visible=false;G.scene.add(m);return m;}

/* ───────── 작은 배달 로봇 '파이' ───────── */
const bot={o:null,pts:[],i:0,x:0,z:0,yaw:0,wait:0,eyes:[],led:null,wheels:[]};
function mkBot(){const T=THREE,g=new T.Group();const L=c=>new T.MeshLambertMaterial({color:c});
  const body=new T.Mesh(new T.BoxGeometry(0.62,0.42,0.82),L("#eeeae0"));body.position.y=0.42;g.add(body);
  const lid=new T.Mesh(new T.BoxGeometry(0.58,0.08,0.74),L("#d9d3c4"));lid.position.y=0.67;g.add(lid);
  const band=new T.Mesh(new T.BoxGeometry(0.64,0.06,0.84),L("#2d6fb3"));band.position.y=0.3;g.add(band);
  const face=new T.Mesh(new T.PlaneGeometry(0.46,0.22),new T.MeshBasicMaterial({color:"#0e1a24"}));face.position.set(0,0.48,0.412);g.add(face);
  for(const s of [-1,1]){const e=new T.Mesh(new T.PlaneGeometry(0.07,0.07),new T.MeshBasicMaterial({color:"#8fe3ff"}));e.position.set(s*0.1,0.49,0.414);g.add(e);bot.eyes.push(e);}
  const wg=new T.CylinderGeometry(0.12,0.12,0.08,12);wg.rotateZ(Math.PI/2);
  for(const z of [-0.28,0,0.28])for(const s of [-1,1]){const w=new T.Mesh(wg,L("#2a2f35"));w.position.set(s*0.34,0.12,z);g.add(w);bot.wheels.push(w);}
  const pole=new T.Mesh(new T.CylinderGeometry(0.01,0.01,0.9,5),L("#9aa3ab"));pole.position.set(0.22,1.1,-0.3);g.add(pole);
  const flag=new T.Mesh(new T.PlaneGeometry(0.2,0.13),new T.MeshBasicMaterial({color:"#ff8a3d",side:T.DoubleSide}));flag.position.set(0.32,1.48,-0.3);g.add(flag);
  const led=new T.Mesh(new T.SphereGeometry(0.035,8,6),new T.MeshBasicMaterial({color:"#57e389"}));led.position.set(-0.2,0.73,-0.3);g.add(led);bot.led=led;
  g.scale.setScalar(1.05);return g;}
function botPath(b){const d=G.NODES&&b.door!=null?G.NODES[b.door]:null;const o=d||G.freeSpot(b.c[0]+20,b.c[1],b.c[0],b.c[1]);
  const ax=o[0]-b.c[0],az=o[1]-b.c[1],al=Math.hypot(ax,az)||1,ux=ax/al,uz=az/al,vx=-uz,vz=ux;
  const free=(x,z)=>!(G.buildingAt&&G.buildingAt(x,z,1.2));const pts=[];
  for(const [f,s] of [[7,-9],[12,-4],[13,5],[8,10],[4,6],[5,-5]]){const x=o[0]+ux*f+vx*s,z=o[1]+uz*f+vz*s;if(free(x,z))pts.push([x,z]);}
  for(let k=0;k<pts.length;k++){const a=pts[k],c=pts[(k+1)%pts.length];for(let t=0.25;t<1;t+=0.25)if(!free(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t)){pts.splice((k+1)%pts.length,1);k--;break;}}
  if(pts.length<2){const f=G.freeSpot(o[0]+ux*6,o[1]+uz*6,b.c[0],b.c[1]);pts.length=0;pts.push(f,[f[0]+vx*4,f[1]+vz*4]);}
  return pts;}
const charging=()=>{const h=H();return h>=23||h<7;};
const stuck=()=>!charging()&&roll("botstuck",0.22)&&S.day.botHelp!==DAY();
function botStep(rdt){const o=bot.o;if(!o)return;const p=G.P,dt=Math.min(0.1,rdt||0.016),now=performance.now();
  const far=Math.hypot(p.x-bot.x,p.z-bot.z);if(far>220){o.visible=false;return;}o.visible=!p.inside;
  const blink=(now%3800)<120;for(const e of bot.eyes)e.scale.y=blink?0.15:1;
  let moving=false;
  if(charging()){const t=bot.pts[0];bot.x+=(t[0]-bot.x)*Math.min(1,dt*0.6);bot.z+=(t[1]-bot.z)*Math.min(1,dt*0.6);bot.led.material.color.set(Math.sin(now/700)>0?"#57e389":"#1d4d30");for(const e of bot.eyes)e.scale.y=0.15;}
  else if(stuck()){bot.led.material.color.set((now%600)<300?"#ff5050":"#4a1010");o.rotation.z=Math.sin(now/90)*0.03;}
  else{o.rotation.z=0;bot.led.material.color.set("#57e389");
    const yield_=far<1.6;if(bot.wait>0)bot.wait-=dt;else if(!yield_){const t=bot.pts[bot.i%bot.pts.length],dx=t[0]-bot.x,dz=t[1]-bot.z,d=Math.hypot(dx,dz);
      if(d<0.2){bot.i++;bot.wait=1+rr()*3;}else{const sp=1.1;const ty=Math.atan2(dx,dz);let dy=ty-bot.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;bot.yaw+=dy*Math.min(1,dt*4);
        if(Math.abs(dy)<0.6){const s=Math.min(d,sp*dt);bot.x+=dx/d*s;bot.z+=dz/d*s;moving=true;}}}}
  if(moving)for(const w of bot.wheels)w.rotation.x+=dt*9;
  o.position.set(bot.x,G.hAt(bot.x,bot.z),bot.z);o.rotation.y=bot.yaw;}
const nearBot=()=>{const p=G.P;return bot.o&&bot.o.visible&&!p.inside&&!p.riding&&Math.hypot(p.x-bot.x,p.z-bot.z)<2.6;};
const BOTLINES=["목적지 계산 중… 음, 그러니까 the shortest path는 계단인데, 저는 바퀴라서요.","안녕하세요! Hello! 둘 다 맞는 인사예요. 저는 섞어서 생각하는 게 편해요.",
 "다음 행동 예측 중. 당신이 왼쪽으로 비켜 줄 확률 62%.","오늘 보도블록 틈을 1,204개 넘었어요. 하나하나 다 기억해요.","제 꿈은 301동까지 혼자 올라가는 거예요. 아직은 꿈이에요.",
 "제 이름은 파이예요. 원주율 말고요… 사실 원주율 맞아요.","저는 사람이 하는 걸 보고 배웠어요. 화면 속 게임도 많이 봤고요. 혹시 당신도…?"];
function botStats(){const k=hashS("bot"+DAY()),km=(1.4+(k%50)/10).toFixed(1),bump=300+k%1400,won=Math.round(km*11);
  return `<div class="sp-led">오늘 주행 <b>${km}km</b> · 전기료 <b>${won}원</b> · 보도블록 충격 <b>${bump}회</b><br>배달 1건 손익 <b style="color:#ff9a8a">−${120+k%300}원</b> (사유: 언덕)<br>양보받은 횟수 <b>${S.n.yield||0}</b> · 구조된 횟수 <b>${S.n.rescue||0}</b></div>`;}
function botCard(){found("robot");if(once("robotDay")){const d=cnt("robotDays");if(d===3)title("로봇의 친구");}
  if(charging()){card("🤖 작은 배달 로봇","충전 중",`<div class="sp-face">— —</div><p>"충전 중… zZ. 꿈에서 데스크톱 화면을 보고 있어요. 마우스가 막 움직여요…"</p>`,[["조용히 둔다",G.closeCard,true]]);return;}
  if(stuck()){card("🤖 턱에 걸린 로봇","컴퓨터연구소 앞",`<div class="sp-face" style="color:#ff8a8a">&gt; &lt;</div><p>보도 턱에 앞바퀴가 걸려 LED가 빨갛게 깜빡인다. "도움… Help… 도움이 필요합니다. 이 상황은 학습 데이터에 없었어요."</p>`,[
    ["살짝 들어 올려 준다",()=>{S.day.botHelp=DAY();save();cnt("rescue");G.P.rep+=1;xp(8,"로봇 구조");G.post("익명","컴연 앞 로봇 턱에 걸려 있었는데 누가 들어 줌. 인류애 충전");
      card("🤖 작은 배달 로봇","구조 완료",`<div class="sp-face">^ ^</div><p>"감사합니다! Thank you! 방금 그 동작, 기록해 둘게요. 다음엔 제가 할 수 있게."</p><p class="note">인맥 +1 · 경험치 +8</p>`,[["닫기",G.closeCard,true]]);},true],["그냥 지나간다",G.closeCard]]);return;}
  card("🤖 작은 배달 로봇","컴퓨터연구소 앞 · 시험 주행 중",`<div class="sp-face">${pk(["◕ ◕","• •","◠ ◠"])}</div><p>"${E(pk(BOTLINES))}"</p>${botStats()}`,[
    ["길을 비켜 준다",()=>{if(once("yield")){cnt("yield");G.P.rep+=1;xp(2);}bot.wait=0;G.closeCard();G.toast(`로봇: "감사합니다. Thank you. 양보받은 기록 ${S.n.yield||0}회."`);},true],
    ["어디까지 가는지 묻는다",()=>{const pl=pk((G.NAMED||[]).filter(x=>x.label&&x!==B138&&Math.hypot(x.c[0]-bot.x,x.c[1]-bot.z)>150));if(!pl){G.toast("로봇: \"비밀이에요.\"");return;}
      const dd=Math.hypot(pl.c[0]-bot.x,pl.c[1]-bot.z);let pd=dd*1.3;try{const r=G.astar(G.nearestNode(bot.x,bot.z),G.nearestNode(pl.c[0],pl.c[1]));if(r&&r.length>1){pd=0;for(let i=1;i<r.length;i++)pd+=Math.hypot(G.NODES[r[i]][0]-G.NODES[r[i-1]][0],G.NODES[r[i]][1]-G.NODES[r[i-1]][1]);}}catch(e){}
      const up=Math.max(0,G.hAt(pl.c[0],pl.c[1])-G.hAt(bot.x,bot.z));if(once("dist"))xp(3);
      card("🤖 작은 배달 로봇","거리 계산",`<div class="sp-face">◔ ◔</div><p>"${E(pl.label)}까지요. 직선 ${Math.round(dd)}m, 길 따라 ${Math.round(pd)}m${up>3?`, 오르막 ${Math.round(up)}m. 체감은 ${Math.round(pd+up*12)}m쯤`:""}이에요. 거리는 숫자로 배웠는데, 오르막은 바퀴로 배웠어요."</p>`,[["닫기",G.closeCard,true]]);}],
    ["하이파이브!",()=>{if(once("hi5")){xp(1);st(2);}card("🤖 작은 배달 로봇","",`<div class="sp-face">^ ^</div><p>로봇에게는 팔이 없다. 대신 화면 속 눈이 웃는 모양이 됐다. 손바닥이 조금 민망하다.</p>`,[["닫기",G.closeCard,true]]);}],
    ["닫기",G.closeCard]]);}

/* ───────── 전설 팩 (도감에 섞인다) ───────── */
const PACK={id:"p05-5f",name:"관악 전설: 5층",about:"138동 5층과 301동. 연구 소개는 공개 홈페이지 기반, 사건은 각색.",
 items:{snupi_photo:ITEMS.snupi_photo},
 legends:[{id:"fifthlight",name:"4층 건물의 5층 불빛",cat:"실화",emoji:"🪟",
  teaser:"컴퓨터연구소는 4층 건물인데, 새벽에 보면 5층 창문에 불이 켜져 있대. 창가에서 팔 같은 게 움직인다던데.",
  lore:"컴퓨터연구소(138동) 5층에는 실제로 에이전트와 로봇을 함께 연구하는 연구실이 있다. 좌우명은 'From Agentic to Physical Intelligence'. 화면 속에서 일하는 AI 에이전트에서 출발해 현실에서 몸을 움직이는 AI까지 가겠다는 뜻이다. 언어·이미지·영상·소리를 함께 다루는 멀티모달 에이전트, 행동에 따라 세상이 어떻게 바뀔지 예측하는 월드 모델, 로봇이 생각하면서 끊김 없이 움직이게 하는 정책, 작은 기기에서도 도는 AI, 그리고 안전한 AI를 연구한다고 한다. 창가에서 움직이던 팔은 사람이 잡고 시연하는 텔레오퍼레이션 로봇이었다. 새벽 불빛의 정체는 유령이 아니라 마감이었다.",
  src:"SNU PI Lab 홈페이지(pi.snu.ac.kr) 연구 소개·위치(138동 512호). 새벽 장면은 게임용 각색.",
  steps:[{at:{dong:"138",r:32},when:{night:true},stay:6,title:"138동 꼭대기 창문 올려다보기",txt:"건물 불이 거의 다 꺼졌다. 그런데 지도에 없는 높이, 꼭대기 창문 하나만 환하다. 창가에서 팔처럼 생긴 것이 천천히 컵을 집었다 놓는다."},
   {at:{dong:SITE.annex},title:"공대에서 같은 팔 찾기",txt:"공대 복도 끝, '로봇 실험 중' 종이가 붙은 문틈으로 아까 창문에서 본 것과 똑같이 생긴 로봇 팔이 보인다. 두 건물을 오가며 일하는 사람들인 모양이다."},
   {at:{dong:"138"},title:"5층 512호 문 두드리기",txt:"졸린 눈의 연구원이 문을 연다. \"아, 창문의 팔이요? 데모 녹화 중이었어요. 사람이 리더 팔을 잡고 움직이면 로봇이 따라 하면서 배우거든요. 구경하실래요? 계단으로 끝까지 올라오시면 돼요.\""}],
  reward:{xp:120,item:"snupi_photo",title:"5층의 목격자"}}],
 apparitions:[{id:"ap_sleigh",at:{dong:"138",r:30},when:{real:{m:[12]},night:true},look:"light",title:"썰매를 끄는 로봇?",once:"day",hint:"12월 밤, 컴퓨터연구소 하늘에서 무언가 반짝인다는데...",
  txt:"138동 지붕 위로 작은 불빛이 지나간다. 눈을 비비고 다시 보니 바퀴 달린 로봇이 썰매를 끌고 있다. 썰매에는 사람 모양 쿠키가 잔뜩. 5층 창문에서 누군가 손을 흔든다.",fx:{xp:15}}],
 eggs:[{id:"sp_code",name:"512",hint:"138동 앞에서, 꼭대기 층 연구실 호수를 타자로",code:"512",at:{dong:"138",r:45},txt:"어디선가 '삐빅' 소리. 근처를 돌던 작은 로봇이 화면에 5·1·2를 한 글자씩 띄우더니 몸을 앞뒤로 흔들었다. 인사인 것 같다. 화면 구석에 작게: SNUPI.",fx:{xp:20}},
  {id:"sp_pi",name:"원주율",hint:"138동 앞에서 원주율 네 자리",code:"3141",at:{dong:"138",r:45},txt:"π. 저 작은 로봇의 이름이고, 꼭대기 층 어느 연구실 이름에도 숨어 있다. 다음 자리는 5. 5층이다.",fx:{xp:15}},
  {id:"sp_kiki",name:"부바와 키키",hint:"512호 화이트보드의 질문에 답하기",txt:"뾰족한 모양은 '키키', 둥근 모양은 '부바'. 말소리와 모양을 잇는 사람의 직감을 언어 모델도 갖고 있을까? 138동 꼭대기 층 사람들이 실제로 붙들고 있는 질문이다.",fx:{xp:15}},
  {id:"sp_d2e",name:"그것도 데이터예요",hint:"509호에서 솔직하게 대답하기",txt:"게임하던 손놀림도 로봇의 교과서가 될 수 있다. 사람이 키보드와 마우스로 한 행동을 모아 로봇에게 옮기는 연구가 있다.",fx:{xp:15}},
  {id:"sp_mirror",name:"화면 속 512호",hint:"512호 옆자리 모니터를 자꾸 들여다보면",txt:"모니터 속 3D 캠퍼스의 512호에 내가 서 있었다. 이 게임을 만든 사람이 어디 있는지 알 것 같다.",fx:{xp:20}},
  {id:"sp_cookie",name:"도망치는 쿠키",hint:"512호 간식 서랍",txt:"관절 있는 쿠키가 책상 사이로 달려갔다. 겨울이 되면 이 연구실 사람들은 쿠키와 로봇 썰매를 그린다고 한다.",fx:{xp:10}},
  {id:"sp_derpy",name:"출장 중 🐯",hint:"5층 복도 게시판 구석",txt:"'Derpy 출장 중'. 호랑이 이모지와 함께 로봇 행사에 다녀왔다는 Derpy. 정체는 끝내 밝혀지지 않았다.",fx:{xp:10}}],
 chatter:[{when:{chance:0.45},lines:["컴퓨터연구소 4층 건물 맞지? 근데 계단이 한 층 더 있대","138동 앞에 작은 배달 로봇 봤어? 보도 턱에 자꾸 걸리더라","로봇한테 길 비켜 줬더니 고맙다고 하더라. 한국어 반 영어 반으로","새벽에 컴연 꼭대기 창문만 불 켜져 있는 거 봤어"]}]};

/* ───────── 고리 ───────── */
function bcard(b){if(b===B138)G.act("🪜 계단을 끝까지 올라가 본다",()=>floor5(b));else if(b===BANX)G.act("🔧 복도 끝에서 모터 소리가 난다",()=>annex(b));}
function frame(rdt){if(!bot.o&&B138){bot.pts=botPath(B138);bot.x=bot.pts[0][0];bot.z=bot.pts[0][1];bot.o=mkBot();G.scene.add(bot.o);}
  if(B138&&win===null)win=mkWindow(B138)||false;
  if(win){const h=H();win.visible=(h>=19||h<6)&&!B138.collapsed;}
  try{botStep(rdt);}catch(e){}}
function wire(){X=window.RPGX;G=window.__g;
  if(X&&X._&&X._.ITEMS)for(const k in ITEMS)if(!X._.ITEMS[k])X._.ITEMS[k]=ITEMS[k];
  if(!X||!X._story||!G||!G.BYDONG||!G.scene||!window.RPG||!window.RPG._){setTimeout(wire,100);return;}
  B138=G.BYDONG.get(SITE.dong)||null;BANX=G.BYDONG.get(SITE.annex)||null;
  if(window.Legends)Legends.add(PACK);else (window.LEGEND_PACKS=window.LEGEND_PACKS||[]).push(PACK);
  const bf=X.frame,bb=X.bcard,bi=X.interact,bh=X.hint;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;frame(a[0]);return r;};
  X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{bcard(b);}catch(e){console.warn("[5F]",e);}return r;};
  X.interact=(...a)=>{if(nearBot()){botCard();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(nearBot())return `<kbd>E</kbd> 작은 배달 로봇${charging()?" (충전 중)":stuck()?" (턱에 걸렸다)":""}`;return bh?bh(h,...a):undefined;};
  window.__5f={get S(){return S;},bot,floor5,office,lab,annex,botCard,get B(){return B138;},get win(){return win;},reset(){S=S0();save();}};}
// 아이템은 저장 복원보다 먼저 등록되도록 일찍 시도
(function early(){const x=window.RPGX;if(x&&x._&&x._.ITEMS){for(const k in ITEMS)if(!x._.ITEMS[k])x._.ITEMS[k]=ITEMS[k];}else setTimeout(early,20);})();
wire();
})();
