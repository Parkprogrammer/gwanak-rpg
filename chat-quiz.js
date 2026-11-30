/* 관악 RPG 단톡 퀴즈 (chat-quiz.js) — window.ChatQuiz
   사용자 2026-11-30 "대화 창이나 사람들에게 서로 재미를 줄 수 있으면 좋겠는데, 유저가 10명 이하고 암튼 도중에 나가지 않도록 재미를 어떻게 주지".
   사람이 적어도 굴러가는 대화창 놀이. 서버를 고치지 않는다.
   - 매시 :05 :15 :25 :35 :45 :55(한국 시간, 서버 시계 __net.now)에 세 문제. 문제마다 30초, 사이 10초. 공동 보스(:20 :50), 번개 모임(:00 :30), 월드 이벤트(:10 :40)와 시작 분이 안 겹친다.
   - 문제는 회차 번호로 정해진다(모든 화면에서 같은 문제). 관악 낱말 초성 퀴즈(한국어) / 뜻풀이 + 첫 글자(영어판). 15초에 힌트 한 글자 더.
   - 함께하기 접속 중: 대화창에 친 말이 곧 답. 채팅이 서버 순서대로 모두에게 가니, 문제 시간 안(m.at)에 맞힌 첫 사람이 모든 화면에서 같다.
     퀴즈 칸의 입력칸에 쳐도 전체 채팅으로 나간다. 혼자 하기: 퀴즈 칸 입력칸으로 혼자 푼다(가짜 경쟁자는 만들지 않는다).
   - 퀴즈 칸: 대화창 위(#net-box 맨 위, 휴대폰은 채팅 시트 .lg 위). 쉬는 동안에는 "다음 단톡 퀴즈 :15 (3분 뒤)" 한 줄만. 30초 전에 알림 한 번.
   - 보상: 맞히면 사회 경험치 15(Balance가 하루 한도를 건다). 회차 셋 다 맞히면 +10. 누적 정답 기록, 칭호 둘(10, 50). 이번 회차 정답자 목록을 끝에 보여 준다.
   가볍게: 1초 타이머 하나(화면이 숨으면 쉼), DOM은 바뀔 때만. 저장 localStorage "gwanak-cquiz-v1" {v,win,sweep,day,dn,muted}. ?cquiz=0 끄기.
   API: window.ChatQuiz = {BANK, slotAt(t), state(t), judge(text,q), answer(text), render(), S} */
(function(){
"use strict";
if(window.ChatQuiz)return;
const API=window.ChatQuiz={off:false};
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const EN=()=>T(()=>I18N.lang==="en",false);
const tr=s=>{try{return EN()&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);

/* ───────── 문제: [한국어 답, 뜻풀이, 영어 답(받는 말 여럿은 |), 영어 뜻풀이] ─────────
   답은 관악 RPG에 나오는 장소와 캠퍼스 말. 한국어판은 초성 + 뜻풀이, 영어판은 뜻풀이 + 영어 답 첫 글자. 두 말 다 정답으로 받는다. */
const Q=(a,h,ae,he)=>({a,h,ae,he});
const BANK=[
 Q(L("자하연","Jahayeon"),L("잉어가 사는 인문대 옆 연못","Pond with carp next to the Humanities buildings"),"jahayeon","Pond with carp next to the Humanities buildings"),
 Q(L("버들골","Beodeulgol"),L("잔디밭에서 축제가 열리는 캠퍼스 안 골짜기","Campus valley with a lawn where festivals happen"),"beodeulgol","Campus valley with a lawn where festivals happen"),
 Q(L("중앙도서관","Central Library"),L("줄여서 '중도'","Shortened to 'Jungdo'"),"central library|library","Shortened to 'Jungdo'"),
 Q(L("학생회관","Student Union"),L("줄여서 '학관'","Shortened to 'Hakgwan'"),"student union|student center","Shortened to 'Hakgwan'"),
 Q(L("관악산","Gwanaksan"),L("캠퍼스 뒤에 있는 산","The mountain behind campus"),"gwanaksan|gwanak mountain","The mountain behind campus"),
 Q(L("연주대","Yeonjudae"),L("관악산 꼭대기 바위 위의 암자","Hermitage on a cliff near the top of Gwanaksan"),"yeonjudae","Hermitage on a cliff near the top of Gwanaksan"),
 Q(L("깔딱고개","Breakneck Pass"),L("숨이 깔딱 넘어갈 듯한 가파른 산길","A slope so steep you run out of breath"),"breakneck pass|kkalttak","A slope so steep you run out of breath"),
 Q(L("약수터","Spring"),L("산에서 물 한 바가지 뜨는 곳","Where hikers scoop spring water on the mountain"),"spring|yaksuteo","Where hikers scoop spring water on the mountain"),
 Q(L("느티나무","Zelkova"),L("서울대의 교목","The university's official tree"),"zelkova","The university's official tree"),
 Q(L("셔틀","Shuttle"),L("캠퍼스 안을 도는 버스","The bus that loops around campus"),"shuttle","The bus that loops around campus"),
 Q(L("정문","Main Gate"),L("캠퍼스로 들어오는 큰 문","The big gate where you enter campus"),"main gate|gate","The big gate where you enter campus"),
 Q(L("기숙사","Dorm"),L("학교 안에서 먹고 자는 곳","Where students live on campus"),"dorm|dormitory","Where students live on campus"),
 Q(L("밥약","Meal Date"),L("밥 먹자는 약속의 줄임말","Short for a promise to grab a meal together"),"meal date|bapyak","Short for a promise to grab a meal together"),
 Q(L("학식","Cafeteria"),L("학생 식당 밥","Cafeteria food"),"cafeteria|haksik","Cafeteria food"),
 Q(L("과잠","Varsity Jacket"),L("학과 이름이 새겨진 단체 점퍼","Department jacket with the major on it"),"varsity jacket|jacket","Department jacket with the major on it"),
 Q(L("공강","Free Period"),L("수업과 수업 사이 빈 시간","Free time between classes"),"free period|gap","Free time between classes"),
 Q(L("수강신청","Course Registration"),L("광클의 9시","The 9 AM clicking frenzy"),"course registration|registration","The 9 AM clicking frenzy"),
 Q(L("새내기","Freshman"),L("이제 막 들어온 1학년","A brand new first year"),"freshman|fresher","A brand new first year"),
 Q(L("동아리","Club"),L("같은 취미로 모인 학생 모임","Students who gather for a shared hobby"),"club","Students who gather for a shared hobby"),
 Q(L("팀플","Team Project"),L("여럿이 함께하는 과제","An assignment done as a group"),"team project|group project","An assignment done as a group"),
 Q(L("중간고사","Midterm"),L("학기 한가운데 치는 시험","The exam in the middle of the semester"),"midterm|midterms","The exam in the middle of the semester"),
 Q(L("기말고사","Final"),L("학기 끝에 치는 시험","The exam at the end of the semester"),"final|finals","The exam at the end of the semester"),
 Q(L("열람실","Reading Room"),L("조용히 공부만 하는 방","A silent room just for studying"),"reading room","A silent room just for studying"),
 Q(L("강의실","Classroom"),L("수업을 듣는 방","The room where classes happen"),"classroom|lecture room","The room where classes happen"),
 Q(L("레포트","Report"),L("써서 내는 과제 글","A written assignment you hand in"),"report|paper","A written assignment you hand in"),
 Q(L("장학금","Scholarship"),L("공부 잘하면 받는 학비 도움","Tuition help for good grades"),"scholarship","Tuition help for good grades"),
 Q(L("졸업","Graduation"),L("학교를 마치는 일","Finishing school for good"),"graduation","Finishing school for good"),
 Q(L("복수전공","Double Major"),L("전공을 하나 더","Taking a second major"),"double major","Taking a second major"),
 Q(L("벼락치기","Cramming"),L("시험 전날 몰아서 공부하기","Cramming the day before the exam"),"cramming|cram","Cramming the day before the exam"),
 Q(L("엠티","MT"),L("과나 동아리가 다 같이 떠나는 짧은 여행","A short trip with your department or club"),"mt|retreat","A short trip with your department or club"),
 Q(L("축제","Festival"),L("봄과 가을 캠퍼스가 들썩이는 날","When campus comes alive in spring and fall"),"festival","When campus comes alive in spring and fall"),
 Q(L("파전","Pajeon"),L("축제 부스 대표 메뉴, 지글지글","The sizzling festival booth classic"),"pajeon","The sizzling festival booth classic"),
 Q(L("잔디밭","Lawn"),L("앉아서 쉬기 좋은 초록 마당","A green lawn made for sitting"),"lawn|grass","A green lawn made for sitting"),
 Q(L("고양이","Cat"),L("캠퍼스 곳곳의 털 난 터줏대감","Furry old-timers all over campus"),"cat|cats","Furry old-timers all over campus"),
 Q(L("도시락","Lunchbox"),L("싸 온 점심","A packed lunch"),"lunchbox|dosirak","A packed lunch"),
 Q(L("출석","Attendance"),L("수업 시작할 때 이름 부르기","Name check at the start of class"),"attendance|roll call","Name check at the start of class"),
 Q(L("선배","Senior"),L("나보다 먼저 들어온 사람","Someone who started school before you"),"senior|sunbae","Someone who started school before you"),
 Q(L("학점","Grade"),L("성적표 위 알파벳","The letters on your transcript"),"grade|gpa|credit","The letters on your transcript"),
 Q(L("오리","Duck"),L("자하연에서 꽥꽥","Quacks at Jahayeon"),"duck","Quacks at Jahayeon"),
 Q(L("백학","White Crane"),L("서울대의 교조","The university's official bird"),"white crane|crane","The university's official bird")];

/* ───────── 초성, 정답 고르기 ───────── */
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const cho=s=>[...s].map(c=>{const k=c.charCodeAt(0)-0xac00;return k>=0&&k<11172?CHO[Math.floor(k/588)]:c;}).join("");
const norm=s=>String(s||"").toLowerCase().replace(/[\s.,!?~'"()\-_/]+/g,"");
function judge(text,q){const t=norm(text);if(!t)return false;if(t===norm(q.a))return true;return q.ae.split("|").some(a=>t===norm(a));}
function prompt(q,hint){if(EN()){const a=q.ae.split("|")[0];const shown=a.split("").map((c,i)=>i===0||(hint&&i===a.length-1)||c===" "?c.toUpperCase():"_").join("");return `${q.he} (${shown})`;}
  let c=cho(q.a);if(hint)c=q.a[0]+c.slice(1);return `${c}: ${q.h}`;}

/* ───────── 시간표 ───────── */
const PER=10*60*1000,OFF=5*60*1000,QLEN=30000,GAP=10000,NQ=3,ROUND=NQ*(QLEN+GAP);
const KST=9*3600*1000;
const now=()=>T(()=>__net.now(),Date.now());
const slotAt=t=>Math.floor((t+KST-OFF)/PER);
const slotStart=s=>s*PER+OFF-KST;
function rng(seed){let h=(seed*2654435761)>>>0;return ()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296;};}
function qsOf(slot){const r=rng(slot+7);const idx=[];while(idx.length<NQ){const i=Math.floor(r()*BANK.length);if(!idx.includes(i))idx.push(i);}return idx.map(i=>BANK[i]);}
// {phase:"idle"|"q"|"gap", slot, qi, q, t0(문제 시작), left(초), next(다음 회차 시작 시각)}
function state(t){t=t==null?now():t;const s=slotAt(t),st=slotStart(s),el=t-st;
  if(el>=0&&el<ROUND){const qi=Math.floor(el/(QLEN+GAP)),inq=el-qi*(QLEN+GAP);const qs=qsOf(s);const t0=st+qi*(QLEN+GAP);
    if(inq<QLEN)return {phase:"q",slot:s,qi,q:qs[qi],t0,left:Math.ceil((QLEN-inq)/1000),hint:inq>=15000};
    return {phase:"gap",slot:s,qi,q:qs[qi],t0,left:Math.ceil((QLEN+GAP-inq)/1000)};}
  return {phase:"idle",slot:s,next:slotStart(s+1),left:Math.ceil((slotStart(s+1)-t)/1000)};}

/* ───────── 상태 ───────── */
const KEY="gwanak-cquiz-v1";
let S={v:1,win:0,sweep:0,day:"",dn:0,muted:false};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
// 회차 기록(저장 안 함): res[qi] = {who, name, me, at}
let R={slot:-1,res:[],mine:0,warned:-1};
const online=()=>T(()=>__net.status()==="online"&&!!__net.me(),false);
const meId=()=>T(()=>__net.me().id,null);
function roundOf(slot){if(R.slot!==slot)R={slot,res:[],mine:0,warned:R.warned};return R;}

/* ───────── 맞히기 ───────── */
L("🎉 정답! {s}","🎉 Correct! {s}");L("{s}님이 먼저 맞혔어요: {s}","{s} got it first: {s}");L("단톡 퀴즈 정답","Chat quiz answer");L("단톡 퀴즈 세 문제 모두","All three chat quiz questions");
L("🏆 세 문제 모두 맞혔어요! +10 XP","🏆 You got all three! +10 XP");
function win(who,name,isMe,at){const st=state(at);if(st.phase!=="q")return false;const r=roundOf(st.slot);if(r.res[st.qi])return false;
  r.res[st.qi]={who,name,me:isMe,at};
  if(isMe){r.mine++;S.win++;const d=new Date().toDateString();if(S.day!==d){S.day=d;S.dn=0;}S.dn++;
    T(()=>Balance.grant("social","cquiz:"+st.slot+":"+st.qi,{xp:15,why:L("단톡 퀴즈 정답","Chat quiz answer")}));
    T(()=>__audio.play("coin"));T(()=>G().toast(`🎉 정답! ${st.q.a}`));
    if(r.mine===NQ){S.sweep++;T(()=>Balance.grant("social","cquiz:"+st.slot+":all",{xp:10,why:L("단톡 퀴즈 세 문제 모두","All three chat quiz questions")}));T(()=>G().toast("🏆 세 문제 모두 맞혔어요! +10 XP"));}
    save();titles();}
  else T(()=>G().toast(`${name}님이 먼저 맞혔어요: ${st.q.a}`));
  render(true);return true;}
// 채팅으로 들어온 말(함께하기): 문제 시간 안에 서버가 찍은 시각(m.at)이 있는 말만
function onChat(m){if(!m||m.sys||!m.m)return;const at=m.at||now();const st=state(at);if(st.phase!=="q")return;if(!judge(m.m,st.q))return;
  const isMe=m.id!=null&&m.id===meId();win(m.id,m.name||"?",isMe,at);}
// 퀴즈 칸 입력: 접속 중이면 전체 채팅으로(답이 돌아오면 onChat이 판정), 아니면 혼자 판정
L("지금은 문제 시간이 아니에요","No question right now");L("아쉬워요, 다시!","Not quite, try again!");
function answer(text){text=String(text||"").trim();if(!text)return false;const st=state();
  if(st.phase!=="q"){T(()=>G().toast(L("지금은 문제 시간이 아니에요","No question right now")));return false;}
  if(online()){T(()=>__net.say(text,"all"));return true;}
  if(judge(text,st.q))return win("me",L("나","Me"),true,now());
  T(()=>G().toast(L("아쉬워요, 다시!","Not quite, try again!")));return false;}

/* ───────── 화면 ───────── */
const G=()=>window.__g;
function css(){if($("cq-css"))return;const s=document.createElement("style");s.id="cq-css";s.textContent=`
.cq-box{margin:0 0 4px;pointer-events:auto;border-radius:10px;background:rgba(23,34,44,.88);border:1px solid #ffffff22;color:#f3ecd9;font:13px/1.45 'IBM Plex Sans KR',system-ui,sans-serif;padding:5px 8px}
.cq-box.idle{background:rgba(23,34,44,.6);padding:2px 8px;font-size:11px;color:#c8bfa8;display:flex;gap:6px;align-items:center}
.cq-box.q{border-color:#f0b33a99}.cq-box .hd{display:flex;gap:6px;align-items:center;font-size:11px;color:#f0b33a}.cq-box .hd .sp{flex:1}
.cq-box .pr{font-size:15px;font-weight:600;margin:2px 0}.cq-box .bar{height:3px;background:#ffffff1a;border-radius:2px;overflow:hidden}.cq-box .bar i{display:block;height:100%;background:#f0b33a}
.cq-box form{display:flex;gap:4px;margin-top:4px}.cq-box input{flex:1;min-width:0;border-radius:8px;border:1px solid #ffffff33;background:#0e161dcc;color:#f3ecd9;padding:4px 7px;font:inherit}
.cq-box button{border-radius:8px;border:1px solid #ffffff2a;background:#2a3a4a;color:#f3ecd9;padding:3px 8px;font:inherit;cursor:pointer}
.cq-box .res{font-size:12px}.cq-box .res b{color:#9fd3ff}.cq-box .res .me{color:#a7e8b4}.cq-box .mute{background:none;border:0;padding:0 2px;font-size:12px;opacity:.7}
body.ui-clean .cq-box.nb{display:none}html body.phone .cq-box.nb{display:none!important}#ph-chat .cq-box{margin:4px 10px}`;document.head.appendChild(s);}
L("💬 단톡 퀴즈","💬 Chat quiz");L("다음 단톡 퀴즈 {s} ({#}분 뒤)","Next chat quiz at {s} (in {#} min)");L("다음 단톡 퀴즈 {s} ({#}초 뒤)","Next chat quiz at {s} (in {#}s)");
L("대화창에 답을 치면 돼요","Type the answer in chat");L("혼자 풀기: 여기에 답을 쳐요","Solo: type your answer here");L("답","Answer");L("내기","Send");
L("정답: {s}","Answer: {s}");L("아무도 못 맞혔어요","Nobody got it");L("나","Me");L("알림 끄기","Mute notices");L("알림 켜기","Unmute notices");L("이번 회차","This round");L("누적 정답 {#}","Total correct {#}");
const hhmm=t=>{const d=new Date(t+KST);return String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0");};
function html(st){const r=roundOf(st.slot);
  if(st.phase==="idle"){const m=Math.ceil(st.left/60);const msg=st.left>90?`다음 단톡 퀴즈 ${hhmm(st.next)} (${m}분 뒤)`:`다음 단톡 퀴즈 ${hhmm(st.next)} (${st.left}초 뒤)`;
    return {cls:"idle",h:`<span>💬 ${E(tr(msg))}</span><span class="sp" style="flex:1"></span><span>${E(tr(`누적 정답 ${S.win}`))}</span><button type="button" class="mute" data-a="mute" title="${E(tr(S.muted?L("알림 켜기","Unmute notices"):L("알림 끄기","Mute notices")))}">${S.muted?"🔕":"🔔"}</button>`};}
  const done=r.res[st.qi];const pr=E(prompt(st.q,st.hint||st.phase==="gap"));
  let body;if(st.phase==="q"&&!done){const pct=Math.max(0,Math.min(100,st.left/30*100));
    body=`<div class="pr">${pr}</div><div class="bar"><i style="width:${pct}%"></i></div>`+
      (online()?`<div class="res">${E(tr(L("대화창에 답을 치면 돼요","Type the answer in chat")))}</div>`:"")+
      `<form data-a="ans"><input maxlength="30" autocomplete="off" placeholder="${E(tr(online()?L("답","Answer"):L("혼자 풀기: 여기에 답을 쳐요","Solo: type your answer here")))}" aria-label="${E(tr(L("답","Answer")))}"><button type="submit">${E(tr(L("내기","Send")))}</button></form>`;}
  else{const ans=EN()?st.q.ae.split("|")[0]+" ("+st.q.a+")":st.q.a;
    body=`<div class="pr">${E(tr(`정답: ${ans}`))}</div><div class="res">${done?`${done.me?"<span class=me>🎉</span> ":"🏆 "}<b>${E(done.name)}</b>`:E(tr(L("아무도 못 맞혔어요","Nobody got it")))}</div>`;
    if(st.qi===NQ-1&&st.phase==="gap"){const ws=r.res.filter(Boolean).map(x=>x.name);if(ws.length)body+=`<div class="res">${E(tr(L("이번 회차","This round")))}: ${ws.map(E).join(", ")}</div>`;}}
  return {cls:"q",h:`<div class="hd"><b>${E(tr(L("💬 단톡 퀴즈","💬 Chat quiz")))}</b><span>${st.qi+1}/${NQ}</span><span class="sp"></span><span>${st.phase==="q"&&!done?st.left+"s":""}</span></div>${body}`};}
function mount(host,before,cls){if(!host)return null;let el=host.querySelector(".cq-box");if(el)return el;css();el=document.createElement("div");el.className="cq-box "+cls;el.setAttribute("aria-live","polite");
  const ref=before?host.querySelector(before):host.firstChild;if(ref)host.insertBefore(el,ref);else host.appendChild(el);
  el.addEventListener("submit",e=>{e.preventDefault();const inp=e.target.querySelector("input");if(!inp)return;answer(inp.value);inp.value="";});
  el.addEventListener("click",e=>{const b=e.target.closest("[data-a=mute]");if(b){S.muted=!S.muted;save();render(true);}});
  for(const t of ["keydown","keyup","keypress"])el.addEventListener(t,e=>{if(e.target.tagName==="INPUT")e.stopPropagation();});
  return el;}
let lastKey="";
function render(force){if(API.off)return;const st=state();const o=html(st);
  // 입력 중이면 입력칸을 지우지 않게: 같은 문제 동안은 머리말과 막대만 바꾼다
  const key=o.cls+st.slot+":"+(st.qi||0)+":"+st.phase+":"+!!(roundOf(st.slot).res[st.qi])+":"+online()+":"+!!st.hint+(st.phase==="idle"?":"+(st.left>90?Math.ceil(st.left/60):st.left)+S.muted+S.win:"");
  const nb=$("net-box"),ph=$("ph-chat");const els=[mount(nb,null,"nb"),mount(ph,".lg","ph")].filter(Boolean);
  for(const el of els){el.className="cq-box "+(el.classList.contains("ph")?"ph":"nb")+" "+o.cls;
    if(force||key!==lastKey){const act=document.activeElement,typing=act&&el.contains(act)&&act.tagName==="INPUT",val=typing?act.value:"";el.innerHTML=o.h;
      if(typing){const ni=el.querySelector("input");if(ni){ni.value=val;ni.focus();}}}
    else if(st.phase==="q"){const sp=el.querySelector(".hd span:last-child");if(sp)sp.textContent=st.left+"s";const i=el.querySelector(".bar i");if(i)i.style.width=Math.max(0,st.left/30*100)+"%";}}
  lastKey=key;}
L("💬 30초 뒤 단톡 퀴즈! 대화창 위를 보세요","💬 Chat quiz in 30 seconds! Look above the chat");
function tick(){if(document.hidden)return;const st=state();
  if(st.phase==="idle"&&st.left<=30&&st.left>25&&R.warned!==st.slot+1&&!S.muted&&!navigator.webdriver){R.warned=st.slot+1;T(()=>G().toast(L("💬 30초 뒤 단톡 퀴즈! 대화창 위를 보세요","💬 Chat quiz in 30 seconds! Look above the chat")));}
  render(false);}

/* ───────── 칭호 ───────── */
let titled=false;
function titles(){if(titled)return true;try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;titled=true;
  X._more.TITLES.push(["cq_10",L("단톡방 눈치왕","Group Chat Quick Wit"),()=>S.win>=10,L("단톡 퀴즈 10문제 정답","Answer 10 chat quiz questions")],
    ["cq_50",L("관악 낱말 박사","Doctor of Gwanak Words"),()=>S.win>=50,L("단톡 퀴즈 50문제 정답","Answer 50 chat quiz questions")]);return true;}catch(_){return false;}}

/* ───────── 붙이기 ───────── */
let hooked=false;
function hook(){if(hooked)return true;if(!window.__net||!__net.on)return false;hooked=true;T(()=>__net.on("chat",onChat));return true;}
function boot(){if(typeof document==="undefined")return;if(/[?&]cquiz=0/.test(location.search)){API.off=true;return;}
  if(!window.__g||!document.body){setTimeout(boot,800);return;}
  let n=0;const hk=()=>{if(!hook()&&n++<60)setTimeout(hk,1000);};hk();
  let m=0;const tt=()=>{if(!titles()&&m++<30)setTimeout(tt,1000);};tt();
  setInterval(()=>{try{tick();}catch(e){if(!API._err){API._err=1;console.warn("[ChatQuiz]",e);}}},1000);
  render(true);console.log("[ChatQuiz] ready");}
Object.assign(API,{BANK,slotAt,slotStart,state,qsOf,judge,prompt,cho,answer,onChat,render,_R:()=>roundOf(state().slot),get S(){return S;}});
if(typeof document!=="undefined"){if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();}
})();
