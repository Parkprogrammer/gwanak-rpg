/* 수업 듣는 재미 (lecture-fun.js) — window.LectureFun
   2026-11-30 사용자: "수업 수강하는 재미를 좀 주면 좋겠어. 실제 과목들에서 배울만한 것들을 뜨게 하자."
   - 자료 lectures.json: 학부 과목 45개(단과대, 강의동 동 번호, 실제 수강편람 과목 이름과 맞추는 정규식 m),
     과목마다 '오늘의 수업' 카드 8장(t 제목, b 설명 2~3문장, h 실생활 고리, q 확인 문제, o 보기 셋, a 정답, k 필기 낱말, en 영어).
     설명은 교재를 옮기지 않고 새로 쓴 것이다. 교수, 학생은 모두 가상 인물(교수 이름은 게임 NPC 이름을 쓴다).
   - 흐름: 시간표 수업에 출석하면(본편 attendCheck) 그 건물 안에서 강의 카드가 열린다. 건물 카드에도 "🎓 강의 듣기" 단추.
     1) 교수님 첫마디 + 교실의 웃긴 순간(가끔 "이거 시험에 나와요"면 ⭐ 표시) 2) 오늘의 개념 카드, 🙋 질문하기(고리 공개, 보너스)
     3) 집중 놀이: 필기(핵심 낱말 고르기) 또는 고개 들기(움직이는 막대가 칸에 들어올 때 누르기) 4) 확인 문제 1개 5) 정리.
     수업 이름은 정규식, 안 맞으면 강의실 동 번호, 단과대, 해시 순으로 과목을 정한다. 과목 안에서는 1강부터 차례로, 다 들으면 복습.
     시간표가 없어도 강의동에서 "📖 청강하기"(하루 2번, 보상 적게).
   - 배운 것 노트(재미 모음 FunHub, 건물 카드): 과목별 완성도, 찾기, 과목을 다 들으면 수료 배지. ⭐는 시험에 더 잘 나온다.
     📝 쪽지시험: 일주일에 한 번, 배운 개념 섞어 3문제. 결과는 rpg-grow 주간 시험 점수에 '배운 것 문제' 칸으로 들어간다.
     중간, 기말 주간에는 rpg-grow 시험 단추가 먼저 5문제를 낸다(LectureFun.preExam). 점수 칸은 0점 근처면 조금 깎이고 많이 맞히면 오른다.
   - 보상: Balance.grant("study", ...) (집중 모드 같은 k_study 배율은 skills-ext가 알아서 곱한다), Grow.add("study"),
     공부 솜씨 Lv와 🎯 집중 모드 버프가 집중 놀이를 쉽게 한다. 고시생은 법, 경제, 한국사 과목에서 경험치 1.3배. 교수는 '강의하기' 말투.
     직업 이야기용 값: Peak._ext.cV.lessons (배운 개념 수).
   - 매 프레임 일 없음. 1.5초 간격 확인 하나(화면 숨기면 쉼). 저장: localStorage "gwanak-lecture-v1" + RPGSave.register("lecture").
   - 📚 더 알아보기(2026-11-30 사용자: "수업 관련 흥미로운 링크들도 연결해주면 좋겠다. 학생들이 도움 되도록"): lecture-links.json, 정리 카드와 노트에만.
   API: window.LectureFun = {D, S, load(), links(), open(cls), audit(b), notebook(), quiz(), preExam(nm,wt,b,cont), examPart(wk), courseFor(cls), learned(), _test} */
(function(){
"use strict";
if(window.LectureFun)return;
const KEY="gwanak-lecture-v1";
const EN=!!(window.I18N&&I18N.lang==="en");
const L=(ko,en)=>EN?en:ko;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null?d:v;}catch(_){return d;}};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const F=(o,f)=>EN&&o&&o.en&&o.en[f]!=null?o.en[f]:o[f];
let G=null,D=null,BY={},LES={},loading=null;
let S={v:1,seen:{},cls:{},aud:{},quiz:{},big:{},asked:0,done:{}};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const day=()=>T(()=>G.dayIdx(),0),wk=()=>Math.floor(day()/7);

/* ───────── 자료 ───────── */
function index(d){D=d;BY={};LES={};for(const c of d.courses){BY[c.id]=c;c.L.forEach((l,i)=>{l.c=c;l.i=i;LES[l.id]=l;});}return d;}
function load(){if(D)return Promise.resolve(D);if(loading)return loading;
  loading=fetch("lectures.json").then(r=>r.json()).then(index).catch(e=>{console.warn("[lecture] load",e);loading=null;return null;});return loading;}
/* 📚 더 알아보기: lecture-links.json(과목마다 검증한 무료 자료 3~6개 courses, 일부 카드의 더 깊은 한 쪽 cards, 출처 이름 S).
   정리 카드와 노트를 열 때만 받는다. 수업을 들은 뒤에만 보인다(정리 카드, 노트의 들은 강의와 한 번이라도 들은 과목). 다시 확인: node tools/checklinks.js */
let LK=null,lkP=null;
function loadLinks(){if(LK)return Promise.resolve(LK);if(lkP)return lkP;
  lkP=fetch("lecture-links.json").then(r=>r.json()).then(d=>LK=d).catch(e=>{console.warn("[lecture] links",e);lkP=null;return null;});return lkP;}
function lkA(o){const s=(LK&&LK.S&&LK.S[o.s])||[o.s,o.s];
  return `<a class="lf-a" href="${E(o.u)}" target="_blank" rel="noopener noreferrer"><span>${E(EN?o.en:o.t)}</span><small>${E(EN?s[1]:s[0])} <i>${o.l==="ko"?L("한","KO"):L("영","EN")}</i></small></a>`;}
function lkHtml(a,fold,more){if(!a.length)return "";const h=`📚 ${E(L("더 알아보기","Learn more"))}`,n=`<p class="note">${E(L("외부 사이트가 새 탭에서 열려요.","Links open external sites in a new tab."))}${more?" "+E(more):""}</p>`,g=`<div class="lf-al">${a.map(lkA).join("")}</div>`;
  return fold?`<details class="lf-more"${matchMedia("(max-width:600px)").matches?"":" open"}><summary><b>${h}</b> (${a.length})</summary>${g}${n}</details>`:`<div class="lf-more"><b>${h}</b>${g}${n}</div>`;}
function sumLinks(c,l){loadLinks().then(d=>{const el=$("lf-mo1");if(!d||!el)return;const a=[],k=d.cards&&d.cards[l.id];if(k)a.push(k);
  for(const o of d.courses[c.id]||[]){if(a.length>=3)break;if(!a.some(x=>x.u===o.u))a.push(o);}el.innerHTML=lkHtml(a,0,L("과목 자료는 배운 것 노트에 더 있어요.","More resources in the study notebook."));});}
function courseLinks(c){loadLinks().then(d=>{if(!d)return;for(const l of c.L){const el=$("lf-k-"+l.id),o=d.cards&&d.cards[l.id];if(el&&o)el.innerHTML=`<div class="lf-al">${lkA(o)}</div>`;}
  const el=$("lf-mo2");if(el)el.innerHTML=lkHtml(d.courses[c.id]||[],1);});}
const learned=()=>Object.keys(S.seen).filter(id=>LES[id]).length;
const cDone=c=>c.L.filter(l=>S.seen[l.id]).length;
const dongsOf=b=>b?[b.dong,...(b.al||[])].filter(Boolean).map(String):[];
function courseFor(cls){if(!D)return null;const nm=String(cls&&cls.name||"");
  for(const c of D.courses){try{if(c.m&&new RegExp(c.m).test(nm))return c;}catch(_){}}
  const ds=dongsOf(cls&&cls.b);let pool=D.courses.filter(c=>c.b.some(d=>ds.includes(d)));
  if(!pool.length){const col=cls&&cls.c&&cls.c.college;if(col)pool=D.courses.filter(c=>c.col===col);}
  if(!pool.length)pool=D.courses;
  const fresh=pool.filter(c=>cDone(c)<c.L.length);const P2=fresh.length?fresh:pool;return P2[hash(nm+"|"+(cls&&cls.code||""))%P2.length];}
function nextLesson(c){const nu=c.L.find(l=>!S.seen[l.id]);if(nu)return {l:nu,review:false};
  let best=c.L[0];for(const l of c.L)if((S.seen[l.id].r||0)<(S.seen[best.id].r||0))best=l;return {l:best,review:true};}

/* ───────── 교실 장면 ───────── */
const OPEN=[
 L("자, 시작해 볼까요. 지난 시간 내용 기억나죠? 안 나도 괜찮아요.","Alright, let's begin. Remember last class? It's fine if you don't."),
 L("오늘 건 진짜 재미있어요. 매년 이 말을 하긴 하지만요.","Today's topic is genuinely fun. I say that every year, but still."),
 L("휴대폰은 잠깐 엎어 두세요. 10분만 버티면 재미있어집니다.","Flip your phones over for a bit. Hang on ten minutes and it gets good."),
 L("오늘 배울 건 시험보다 인생에 더 자주 나와요.","What we learn today shows up in life more often than on exams."),
 L("칠판 잘 보이죠? 뒤에 분들 앞으로 오셔도 됩니다. 아무도 안 오네요.","Can you all see the board? Folks in the back can move up. Nobody's moving."),
 L("어제 이 내용을 설명하다가 제가 더 신났어요. 오늘도 그럴 예정입니다.","I got overexcited explaining this yesterday. I plan to again today.")];
const OPEN_PROF=[L("강의 자료 준비 끝. 오늘 가르칠 내용은 이거다.","Slides ready. Here's what you're teaching today."),
 L("학생들 눈이 아직 반쯤 감겨 있다. 첫 문장으로 깨워 보자.","Students' eyes are half closed. Wake them with your first line.")];
const MOMENT=[
 L("출석 부르는데 옆자리 친구가 \"네!\" 하고 깼다. 부른 건 다른 이름이었다.","During roll call, the friend next to you jolts awake: \"Here!\" It was someone else's name."),
 L("뒷줄 노트북 타자 소리가 빗소리처럼 쏟아진다. 교수님이 잠깐 멈추자 모두 같이 멈춘다.","Laptop typing pours from the back row like rain. The professor pauses, and so does everyone."),
 L("프로젝터가 갑자기 꺼졌다. 교수님이 칠판으로 돌아서며 \"옛날엔 이게 다였어요\" 한다.","The projector dies. The professor turns to the board: \"Back in my day, this was all we had.\""),
 L("누군가의 휴대폰이 울렸다. 주인은 끝까지 모르는 척한다. 우리는 다 안다.","Someone's phone rings. The owner pretends not to notice. We all know."),
 L("앞자리 학생이 질문했다. 교수님이 \"좋은 질문이에요\" 하신 뒤로 15분이 지났다.","A front-row student asked a question. The professor said \"Good question\" fifteen minutes ago."),
 L("창밖에서 고양이 한 마리가 강의실을 들여다본다. 오늘 출석률 101%.","A cat peers in through the window. Attendance today: 101%."),
 L("에어컨이 너무 세다. 강의실 반은 패딩, 반은 반팔이다.","The AC is on full blast. Half the room is in puffer jackets, half in T-shirts."),
 L("판서하다 분필이 부러졌다. 반 토막이 정확히 맨 앞줄 필통에 들어갔다.","The chalk snaps mid-sentence. Half of it lands neatly in a front-row pencil case."),
 L("교수님: \"질문 있나요?\" 강의실이 도서관보다 조용해진다.","Professor: \"Any questions?\" The room goes quieter than the library."),
 L("옆자리 친구가 필기 좀 보여 달라고 눈빛을 보낸다. 네 필기도 반은 낙서다.","Your neighbor silently begs to see your notes. Half your notes are doodles."),
 L("수업 10분 전인데 맨 뒷줄은 이미 만석이다. 앞줄만 넓게 비어 있다.","Ten minutes early and the back row is full. Only the front row is wide open."),
 L("교수님이 오늘 내용과 상관없는 옛날 이야기를 시작했다. 이상하게 이게 제일 기억에 남는다.","The professor drifts into an unrelated old story. Somehow it's the most memorable part."),
 L("졸음이 쏟아진다. 고개가 한 번 떨어졌다 올라왔다. 교수님과 눈이 마주쳤다.","Drowsiness hits. Your head drops once and snaps back up. You lock eyes with the professor."),
 L("마이크가 지지직거린다. 교수님이 톡톡 치자 맨 뒷줄이 동시에 움찔한다.","The mic crackles. The professor taps it and the whole back row flinches.")];
const STAR=L("교수님: \"이거 시험에 나와요.\" 강의실의 형광펜 뚜껑이 한꺼번에 열린다.","Professor: \"This will be on the exam.\" Every highlighter cap in the room pops off at once.");
const pk=(a,s)=>a[hash(s)%a.length];
const profOf=cls=>{const n=cls&&cls.prof&&cls.prof.name;return n||L("담당 교수님","the professor");};
const isProf=()=>T(()=>G.P.role,"")==="prof"||T(()=>window.RPG.role,"")==="prof";
const role=()=>T(()=>window.RPG.role,"")||T(()=>G.P.role,"");

function css(){if($("lf-css"))return;const s=document.createElement("style");s.id="lf-css";
  s.textContent=".lf-t{font-size:1.18em;font-weight:700;line-height:1.4;margin:2px 0 8px}.lf-c{font-size:.85em;opacity:.75;margin-bottom:4px}"+
  ".lf-b{line-height:1.6}.lf-box{margin-top:9px;padding:8px 10px;border-radius:10px;background:rgba(120,160,255,.13)}.lf-box b{display:block;font-size:.8em;opacity:.75;margin-bottom:2px}"+
  ".lf-mo{padding:7px 10px;border-radius:10px;background:rgba(255,200,80,.15);margin:6px 0;font-size:.93em}.lf-star{display:inline-block;padding:1px 7px;border-radius:9px;background:#ffd34d;color:#3a2a00;font-size:.8em;font-weight:700;margin-left:4px}"+
  ".lf-ch{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.lf-ch button,.lf-op button{font:inherit;color:inherit;background:rgba(128,128,128,.12);border:1px solid rgba(128,128,128,.3);border-radius:9px;padding:.45em .75em;cursor:pointer;min-height:2.4em}"+
  ".lf-ch button.ok,.lf-op button.ok{background:rgba(70,190,110,.3);border-color:#3c9}.lf-ch button.no,.lf-op button.no{background:rgba(230,80,80,.25);border-color:#e66}"+
  ".lf-op{display:grid;gap:6px;margin:8px 0}.lf-op button{text-align:left;width:100%}"+
  ".lf-bar{position:relative;height:1.6em;border-radius:9px;background:rgba(128,128,128,.18);overflow:hidden;margin:10px 0}.lf-zone{position:absolute;top:0;bottom:0;background:rgba(70,190,110,.45)}.lf-mk{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2px;background:#ff6b4a;border-radius:3px}"+
  ".lf-pg{height:6px;border-radius:4px;background:rgba(128,128,128,.2);overflow:hidden;margin-top:3px}.lf-pg i{display:block;height:100%;background:#5aa0ff}"+
  ".lf-list{display:grid;gap:6px}.lf-it{display:flex;gap:9px;align-items:center;text-align:left;width:100%;padding:7px 9px;border-radius:10px;border:1px solid rgba(128,128,128,.25);background:transparent;color:inherit;font:inherit;cursor:pointer}"+
  ".lf-it .ic{font-size:1.3em;width:1.5em;text-align:center}.lf-it span{flex:1;min-width:0}.lf-it small{display:block;opacity:.75}.lf-it.no{opacity:.55;cursor:default}"+
  ".lf-q{width:100%;box-sizing:border-box;font:inherit;padding:.45em .7em;border-radius:9px;border:1px solid rgba(128,128,128,.35);background:rgba(128,128,128,.08);color:inherit;margin-bottom:8px}"+
  ".lf-les{padding:8px 0;border-top:1px solid rgba(128,128,128,.2)}.lf-les p{margin:4px 0}"+
  ".lf-more{margin-top:10px}.lf-more summary{cursor:pointer}.lf-al{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin:6px 0}"+
  ".lf-a{display:block;padding:6px 9px;border-radius:9px;border:1px solid rgba(90,160,255,.4);background:rgba(90,160,255,.08);color:inherit;text-decoration:none;line-height:1.3}.lf-a:hover{background:rgba(90,160,255,.18)}"+
  ".lf-a span{display:block;font-size:.92em}.lf-a small{opacity:.72;font-size:.75em}.lf-a i{font-style:normal;padding:0 4px;margin-left:2px;border-radius:5px;background:rgba(128,128,128,.22)}"+
  "@media(max-width:600px){.lf-al{grid-template-columns:1fr;gap:4px}.lf-a{padding:4px 8px}.lf-a span{font-size:.85em}}";
  document.head.appendChild(s);}
function back(b){G=window.__g||G;if(!G)return;const P=G.P;if(P.inside&&(!b||P.inside===b))G.renderBuildingCard(P.inside);else G.closeCard();}

/* ───────── 강의 한 번 ───────── */
let cur=null;
function open(cls,opts){G=window.__g||G;if(!G||!G.cardOpen)return false;
  if(!D){load().then(d=>{if(d)open(cls,opts);});return true;}
  opts=opts||{};const c=opts.course||courseFor(cls);if(!c)return false;
  const nx=opts.lesson?{l:opts.lesson,review:!!S.seen[opts.lesson.id]}:nextLesson(c);
  const key=opts.key||null;const prof=isProf();
  cur={cls,c,l:nx.l,review:nx.review,key,audit:!!opts.audit,prof,star:false,asked:false,focus:0,quiz:null,xp:0,b:cls&&cls.b||null,step:0};
  const seed=nx.l.id+"|"+day()+"|"+(cls&&cls.name);
  const hasStar=hash(seed+"*")%10<3;const mo=hash(seed+"m")%10<6;
  cur.star=hasStar;css();
  const no=nx.l.i+1;
  const head=`${c.e} ${F(c,"n")}`;
  const sub=nx.review?L("복습 시간","Review session"):L("{n}강","Lecture {n}").replace("{n}",no)+(cls&&cls.room?" "+cls.room:"");
  const op=prof?pk(OPEN_PROF,seed):pk(OPEN,seed);
  let html=`<div class="lf-c">${E(cls&&cls.name&&cls.name!==c.n&&cls.name!==F(c,"n")?cls.name:F(c,"col"))}</div>`+
    `<p><b>${E(prof?L("나","Me"):profOf(cls))}</b>: ${E(op)}</p>`;
  if(hasStar)html+=`<div class="lf-mo">⭐ ${E(STAR)}</div>`;
  else if(mo){const m=pk(MOMENT,seed);html+=`<div class="lf-mo">${E(m)}</div>`;}
  if(cur.audit)html+=`<p class="note">${E(L("청강이라 출석은 안 되지만 배운 건 노트에 남아요.","Auditing doesn't count as attendance, but what you learn goes in the notebook."))}</p>`;
  G.cardOpen("🎓 "+head,sub,html);
  G.act(prof?L("강의 시작","Start teaching"):L("수업 듣기","Listen"),lessonStep,true);
  G.act(L("나중에","Later"),()=>{cur=null;back();});
  return true;}

function lessonStep(){const x=cur;if(!x)return;x.step=1;const l=x.l;
  const html=`<div class="lf-c">${E(x.c.e+" "+F(x.c,"n"))}${x.star?`<span class="lf-star">⭐ ${E(L("시험에 나와요","On the exam"))}</span>`:""}</div>`+
    `<div class="lf-t">${E(F(l,"t"))}</div><p class="lf-b">${E(F(l,"b"))}</p><div id="lf-ask"></div>`;
  G.cardOpen(x.prof?L("🎓 오늘 가르칠 내용","🎓 Today's teaching"):L("🎓 오늘의 수업","🎓 Today's lesson"),F(x.c,"n"),html);
  G.act(L("필기하기","Take notes"),focusStep,true);
  G.act(x.prof?L("🙋 앞줄 학생의 질문","🙋 A front-row question"):L("🙋 질문하기","🙋 Ask a question"),ask);}
function ask(){const x=cur;if(!x||x.asked)return;x.asked=true;S.asked=(S.asked||0)+1;save();
  const box=$("lf-ask");const lines=x.prof?[L("학생: \"이거 실생활에도 있어요?\"","Student: \"Does this show up in real life?\""),L("나: \"좋은 질문이에요. ","Me: \"Good question. ")]
    :[L("나: \"이거 실제로는 어디에 있어요?\"","Me: \"Where does this show up for real?\""),L("교수님: \"좋은 질문이에요. ","Professor: \"Good question. ")];
  if(box)box.innerHTML=`<div class="lf-box"><b>${E(lines[0])}</b>${E(lines[1]+F(x.l,"h"))}"</div>`;
  try{const b=$("cacts")&&[...$("cacts").children].find(o=>/🙋/.test(o.textContent));if(b)b.remove();}catch(_){}
  x.xp+=3;}

/* 집중 놀이: 필기(핵심 낱말) 또는 고개 들기(타이밍) */
function focusBon(){const lv=T(()=>window.Grow.lv("study"),0)||0;const f=T(()=>window.Skills.buffs().some(b=>/focus|top1/.test(b.src)),false);return {lv,f};}
function focusStep(){const x=cur;if(!x)return;x.step=2;const mode=hash(x.l.id+day()+"f")%2;
  if(mode===0)notes();else timing();}
function notes(){const x=cur,l=x.l;const ks=F(l,"k").slice(0,2);const bon=focusBon();
  const pool=[];for(const c of D.courses){if(c===x.c)continue;for(const o of c.L){for(const w of F(o,"k"))if(!ks.includes(w)&&!pool.includes(w))pool.push(w);}}
  const dec=[];let s=hash(l.id+day());while(dec.length<4&&pool.length){s=(Math.imul(s,1103515245)+12345)>>>0;const w=pool[s%pool.length];if(!dec.includes(w))dec.push(w);}
  const chips=[...ks,...dec].sort((a,b)=>hash(a+l.id)-hash(b+l.id));let left=ks.length,miss=bon.f?3:2,done=false;
  G.cardOpen(L("✍️ 필기","✍️ Notes"),L("핵심 낱말 두 개를 골라 적자","Pick the two key words to write down"),
    `<p class="lf-b">${E(x.prof?L("판서할 핵심 낱말을 고르자. 학생들이 그대로 받아 적는다.","Pick the key words to put on the board. The students copy them exactly."):L("교수님이 강조한 낱말만 노트에 옮기자. 엉뚱한 걸 적으면 나중에 내가 헷갈린다.","Copy only the words the professor stressed. Write the wrong ones and future you gets confused."))}</p>`+
    (bon.f?`<p class="note">${E(L("🎯 집중 모드: 실수 한 번 더 봐준다","🎯 Focus mode: one extra mistake allowed"))}</p>`:"")+
    `<div class="lf-ch" id="lf-ch">${chips.map((w,i)=>`<button type="button" data-i="${i}">${E(w)}</button>`).join("")}</div><p class="note" id="lf-msg"></p>`);
  const fin=ok=>{if(done)return;done=true;x.focus=ok?1:0;if(ok)x.xp+=4;const m=$("lf-msg");if(m)m.textContent=ok?L("깔끔한 필기!","Clean notes!"):L("필기가 좀 엉켰다. 그래도 괜찮아.","Your notes got a bit tangled. That's okay.");
    G.act(L("확인 문제","Quick check"),quizStep,true);
    if(!ok){const box=$("lf-ch");if(box)box.querySelectorAll("button").forEach(b=>{if(ks.includes(b.textContent))b.classList.add("ok");});}};
  const box=$("lf-ch");if(box)box.querySelectorAll("button").forEach(b=>{b.onclick=()=>{if(done||b.disabled)return;b.disabled=true;
    if(ks.includes(b.textContent)){b.classList.add("ok");if(--left<=0)fin(true);}else{b.classList.add("no");if(--miss<=0)fin(false);}};});}
function timing(){const x=cur;const bon=focusBon();const w=Math.min(46,18+bon.lv*2.5+(bon.f?12:0));const z0=12+hash(x.l.id+"z")%(86-w-12);
  let tries=bon.f?2:1,done=false,t0=performance.now(),raf=0;const sp=0.55+(hash(x.l.id+"s")%30)/100;
  G.cardOpen(L("👀 고개 들기","👀 Look up"),L("중요한 순간에 고개를 들자","Look up at the key moment"),
    `<p class="lf-b">${E(x.prof?L("학생들이 가장 집중할 때 핵심 문장을 던지자. 막대가 초록 칸에 들어오면 누르기.","Drop the key line when students are most focused. Tap when the marker is in the green zone."):L("교수님 목소리가 커지는 순간을 잡자. 막대가 초록 칸에 들어오면 누르기.","Catch the moment the professor's voice rises. Tap when the marker is in the green zone."))}</p>`+
    (bon.f||bon.lv>0?`<p class="note">${E(L("📖 공부 솜씨와 🎯 집중 모드가 칸을 넓혀 준다","📖 Study skill and 🎯 Focus mode widen the zone"))}</p>`:"")+
    `<div class="lf-bar"><div class="lf-zone" style="left:${z0}%;width:${w}%"></div><div class="lf-mk" id="lf-mk" style="left:0"></div></div><p class="note" id="lf-msg"></p>`);
  const pos=()=>{const ph=((performance.now()-t0)/1000*sp)%2;return (ph<1?ph:2-ph)*100;};
  const tick=()=>{const m=$("lf-mk");if(!m||done)return;m.style.left=pos()+"%";raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);
  const btn=G.act(x.prof?L("지금 강조!","Emphasize now!"):L("지금 고개 들기!","Look up now!"),()=>{if(done)return;const p=pos();const ok=p>=z0&&p<=z0+w;const msg=$("lf-msg");
    if(ok||--tries<=0){done=true;cancelAnimationFrame(raf);x.focus=ok?1:0;if(ok)x.xp+=4;if(msg)msg.textContent=ok?L("딱 그 순간! 핵심 문장이 머리에 박혔다.","Right on time! The key line sticks."):L("한 박자 늦었다. 옆 친구 필기를 슬쩍 본다.","A beat late. You sneak a look at your neighbor's notes.");
      try{btn.remove();}catch(_){}G.act(L("확인 문제","Quick check"),quizStep,true);}
    else if(msg)msg.textContent=L("앗, 아직! 한 번 더.","Oops, not yet! Once more.");},true);}

function quizStep(){const x=cur;if(!x)return;x.step=3;const l=x.l;const o=F(l,"o");let done=false;
  G.cardOpen(x.prof?L("❓ 학생의 질문","❓ A student asks"):L("❓ 확인 문제","❓ Quick check"),F(l,"t"),
    `<p class="lf-b">${E(F(l,"q"))}</p><div class="lf-op" id="lf-op">${o.map((s,i)=>`<button type="button" data-i="${i}">${E(s)}</button>`).join("")}</div><div id="lf-ex"></div>`);
  const box=$("lf-op");if(box)box.querySelectorAll("button").forEach(b=>{b.onclick=()=>{if(done)return;done=true;const i=+b.dataset.i;const ok=i===l.a;x.quiz=ok;
    box.querySelectorAll("button").forEach((bb,j)=>{if(j===l.a)bb.classList.add("ok");else if(j===i)bb.classList.add("no");});
    if(ok)x.xp+=6;const ex=$("lf-ex");if(ex)ex.innerHTML=`<p class="note">${E(ok?L("정답! 교수님이 고개를 끄덕인다.","Correct! The professor nods."):L("아쉽다. 정답은 초록색. 노트에 표시해 두자.","Close. The answer is in green. Mark it in your notes."))}</p>`;
    G.act(L("수업 마치기","Finish class"),finish,true);};});}

function finish(){const x=cur;if(!x)return;cur=null;const l=x.l,c=x.c,P=G.P;const first=!S.seen[l.id];
  const rec=S.seen[l.id]||{d:day(),ok:0,s:0,r:0};if(!first)rec.r=(rec.r||0)+1;if(x.quiz)rec.ok=1;if(x.star)rec.s=1;S.seen[l.id]=rec;
  if(x.key){S.cls[x.key]=l.id;}if(x.audit){S.aud[day()]=(S.aud[day()]||0)+1;}
  // 오래된 하루 기록 정리
  for(const k of Object.keys(S.cls))if(+k.split("|")[0]<day()-1)delete S.cls[k];for(const k of Object.keys(S.aud))if(+k<day()-1)delete S.aud[k];
  let xp=10+x.xp;if(!first)xp=Math.round(xp*0.6);if(x.audit)xp=Math.round(xp*0.6);
  const r=role();if(r==="gosi"&&/^(law|econ|khist|polsci)$/.test(c.id))xp=Math.round(xp*1.3);
  const why=L("수업","Class")+": "+F(l,"t");
  let got=xp;try{if(window.Balance&&Balance.grant){const o=Balance.grant("study","lect:"+l.id+(first?"":":"+day()),{xp,why});if(o&&o.xp!=null)got=o.xp;}}catch(_){}
  try{window.Grow&&Grow.add&&Grow.add("study",first?(x.quiz?5:3):2);}catch(_){}
  const n=cDone(c);let comp=false;if(first&&n===c.L.length&&!S.done[c.id]){S.done[c.id]=Date.now();comp=true;}
  save();
  if(comp){try{G.badge("lf_"+c.id,L("{c} 수료","{c} completed").replace("{c}",F(c,"n")));}catch(_){}}
  try{const X=window.RPGX;X&&X._more&&X._more.checkTitles&&X._more.checkTitles();}catch(_){}
  const pct=Math.round(n/c.L.length*100);
  let html=`<div class="lf-t">${E(F(l,"t"))}</div>`;
  if(!x.asked)html+=`<div class="lf-box"><b>${E(L("오늘의 한 줄","Today's takeaway"))}</b>${E(F(l,"h"))}</div>`;
  html+=`<dl class="sum"><dt>${E(L("필기","Notes"))}</dt><dd>${x.focus?"✓":"…"}</dd><dt>${E(L("확인 문제","Quick check"))}</dt><dd>${x.quiz?"✓":"✗"}</dd>`+
    (x.asked?`<dt>${E(L("질문","Question"))}</dt><dd>🙋</dd>`:"")+`<dt>${E(L("경험치","XP"))}</dt><dd>+${got}</dd></dl>`+
    `<p class="note">${E(L("배운 것 노트","Study notebook"))}: ${E(F(c,"n"))} ${n}/${c.L.length} (${pct}%)${x.star?" ⭐":""}</p>`+
    (comp?`<p class="lf-mo">🏅 ${E(L("{c} 수료! 노트에 수료 배지가 붙었다.","{c} completed! A badge goes on your notebook.").replace("{c}",F(c,"n")))}</p>`:"")+`<div id="lf-mo1"></div>`;
  G.cardOpen(L("📒 수업 정리","📒 Class wrap-up"),F(c,"n"),html);sumLinks(c,l);
  G.act(L("📒 배운 것 노트","📒 Study notebook"),()=>notebook(c.id),true);
  G.act(L("닫기","Close"),()=>back(x.b));}

/* ───────── 청강 ───────── */
function auditable(b){if(!D||!b)return [];const ds=dongsOf(b);return D.courses.filter(c=>c.b.some(d=>ds.includes(d)));}
function audit(b){G=window.__g||G;if(!D){load().then(d=>{if(d)audit(b);});return;}
  if((S.aud[day()]||0)>=2){G.toast(L("오늘 청강은 여기까지. 머리도 쉬어야 한다.","That's enough auditing for today. Your brain needs a break."));return;}
  const cs=auditable(b);if(!cs.length)return;const fresh=cs.filter(c=>cDone(c)<c.L.length);const pool=fresh.length?fresh:cs;
  const c=pool[hash(day()+"|"+b.dong+"|"+(S.aud[day()]||0))%pool.length];
  open({name:F(c,"n"),b,room:b.dong?L("{d}동","Bldg {d}").replace("{d}",b.dong):""},{course:c,audit:true});}

/* ───────── 배운 것 노트 ───────── */
function notebook(cid,q){G=window.__g||G;if(!G||!G.cardOpen)return;if(!D){load().then(d=>{if(d)notebook(cid,q);});return;}css();
  if(cid&&BY[cid])return courseView(BY[cid]);
  const tot=D.courses.reduce((a,c)=>a+c.L.length,0),n=learned(),dn=Object.keys(S.done).length;
  q=q||"";const ql=q.trim().toLowerCase();
  const match=c=>!ql||[F(c,"n"),c.n,F(c,"col")].some(s=>String(s).toLowerCase().includes(ql))||c.L.some(l=>S.seen[l.id]&&[F(l,"t"),F(l,"b")].some(s=>s.toLowerCase().includes(ql)));
  const rows=D.courses.filter(match).sort((a,b)=>cDone(b)/b.L.length-cDone(a)/a.L.length).map(c=>{const k=cDone(c),p=Math.round(k/c.L.length*100);
    return `<button type="button" class="lf-it" data-c="${c.id}"><span class="ic">${c.e}</span><span><b>${E(F(c,"n"))}${S.done[c.id]?" 🏅":""}</b><small>${E(F(c,"col"))}, ${k}/${c.L.length}</small><div class="lf-pg"><i style="width:${p}%"></i></div></span></button>`;}).join("")||`<p class="note">${E(L("찾는 과목이나 개념이 없어요.","No matching course or concept."))}</p>`;
  const qa=quizReady();
  G.cardOpen(L("📒 배운 것 노트","📒 Study notebook"),L("개념 {n}/{t}, 수료 {d}과목","{n}/{t} concepts, {d} courses completed").replace("{n}",n).replace("{t}",tot).replace("{d}",dn),
    `<input class="lf-q" id="lf-q" type="search" placeholder="${E(L("과목, 개념 찾기","Search courses or concepts"))}" value="${E(q)}">`+
    `<p class="note">${E(L("시간표 수업에 출석하면 그 시간의 개념이 적힌다. 강의동에서 청강해도 된다.","Attend your timetable classes to fill this in. You can also audit in lecture buildings."))}</p><div class="lf-list" id="lf-list">${rows}</div>`);
  const inp=$("lf-q");if(inp){inp.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter")notebook(null,inp.value);};inp.onkeyup=e=>e.stopPropagation();inp.onchange=()=>notebook(null,inp.value);}
  bindList();
  if(qa.ok)G.act(L("📝 이번 주 쪽지시험","📝 This week's pop quiz"),()=>quiz(),true);
  else if(qa.why)G.act("📝 "+qa.why,()=>G.toast(qa.why));
  G.act(L("닫기","Close"),()=>back());}
function bindList(){const b=$("cbody");if(!b)return;b.querySelectorAll("[data-c]").forEach(el=>{el.onclick=()=>notebook(el.getAttribute("data-c"));});}
function courseView(c){const k=cDone(c);
  const items=c.L.map(l=>{const s=S.seen[l.id];const no=L("{n}강","Lecture {n}").replace("{n}",l.i+1);
    if(!s)return `<div class="lf-les" style="opacity:.55">🔒 ${E(no)} ${E(L("아직 안 들음","Not taken yet"))}</div>`;
    return `<div class="lf-les"><b>${E(no)}. ${E(F(l,"t"))}</b>${s.s?`<span class="lf-star">⭐</span>`:""}<p>${E(F(l,"b"))}</p><p class="note">💡 ${E(F(l,"h"))}</p><div id="lf-k-${l.id}"></div></div>`;}).join("")+(k?`<div id="lf-mo2"></div>`:"");
  const where=c.b.slice(0,4).join(", ");
  G.cardOpen(`${c.e} ${F(c,"n")}${S.done[c.id]?" 🏅":""}`,`${k}/${c.L.length}, ${L("강의실 {d}동","Rooms in Bldg {d}").replace("{d}",where)}`,items);if(k)courseLinks(c);
  G.act(L("← 노트","← Notebook"),()=>notebook(),true);G.act(L("닫기","Close"),()=>back());}

/* ───────── 쪽지시험, 중간, 기말 ───────── */
function pool(){return Object.keys(S.seen).map(id=>LES[id]).filter(Boolean);}
function pickQs(n,salt){const p=pool();if(!p.length)return [];const w=p.map(l=>({l,k:hash(salt+l.id)%1000-(S.seen[l.id].s?350:0)-(S.seen[l.id].ok?0:150)}));
  w.sort((a,b)=>a.k-b.k);const out=[];const used=new Set();for(const o of w){if(out.length>=n)break;if(used.has(o.l.c.id)&&w.length>n*2)continue;used.add(o.l.c.id);out.push(o.l);}
  for(const o of w){if(out.length>=n)break;if(!out.includes(o.l))out.push(o.l);}return out;}
function quizReady(){if(S.quiz[wk()])return {ok:false,why:L("이번 주 쪽지시험 완료","This week's quiz done")};
  if(learned()<4)return {ok:false,why:L("개념 4개를 배우면 쪽지시험","Learn 4 concepts to unlock the quiz")};return {ok:true};}
function runQuiz(title,qs,onDone){let i=0,ok=0;
  const one=()=>{if(i>=qs.length){onDone(ok,qs.length);return;}const l=qs[i];const o=F(l,"o");let done=false;
    G.cardOpen(title,`${i+1}/${qs.length}, ${l.c.e} ${F(l.c,"n")}`,`<p class="lf-b">${E(F(l,"q"))}</p><div class="lf-op" id="lf-op">${o.map((s,j)=>`<button type="button" data-i="${j}">${E(s)}</button>`).join("")}</div><div id="lf-ex"></div>`);
    const box=$("lf-op");if(box)box.querySelectorAll("button").forEach(b=>{b.onclick=()=>{if(done)return;done=true;const j=+b.dataset.i;const good=j===l.a;if(good)ok++;
      box.querySelectorAll("button").forEach((bb,k)=>{if(k===l.a)bb.classList.add("ok");else if(k===j)bb.classList.add("no");});
      const ex=$("lf-ex");if(ex)ex.innerHTML=`<p class="note">${good?"✓":"✗"} ${E(F(l,"t"))}</p>`;i++;G.act(i>=qs.length?L("결과 보기","See results"):L("다음 문제","Next"),one,true);};});};
  css();one();}
function quiz(){G=window.__g||G;const r=quizReady();if(!r.ok){G.toast(r.why);return;}const w=wk();
  runQuiz(L("📝 쪽지시험","📝 Pop quiz"),pickQs(3,"q"+w),(ok,n)=>{S.quiz[w]={ok,n};save();
    let got=ok*8;try{const o=Balance.grant("study","lfquiz:"+w,{xp:ok*8,why:L("쪽지시험","Pop quiz")});if(o&&o.xp!=null)got=o.xp;}catch(_){}
    try{window.Grow&&Grow.add&&Grow.add("study",2+ok);}catch(_){}
    const part=examPart(w);
    G.cardOpen(L("📝 쪽지시험 결과","📝 Pop quiz results"),`${ok}/${n}`,`<p>${E(ok===n?L("만점! 노트가 빛난다.","Perfect! Your notebook glows."):ok?L("반은 넘게 기억난다. 틀린 건 노트에서 다시 보자.","You remembered a good part. Review the misses in your notebook."):L("하나도 기억이 안 난다. 괜찮다, 이게 복습의 시작이다.","Nothing came back. That's fine; this is where review begins."))}</p>`+
      `<p class="note">${E(L("경험치","XP"))} +${got}${part?" "+E(L("금요일 주간 시험에 '배운 것 문제' 점수 {p}점이 더해진다.","Your Friday weekly test gets {p} points for 'what you learned'.").replace("{p}",(part[1]>0?"+":"")+part[1])):""}</p>`);
    G.act(L("📒 노트","📒 Notebook"),()=>notebook(),true);G.act(L("닫기","Close"),()=>back());});}
/* rpg-grow 주간 시험 단추가 부른다. 퀴즈를 내면 true(끝나면 cont), 안 내면 false */
function preExam(nm,wt,b,cont){G=window.__g||G;if(!D||learned()<3)return false;const w=wk();
  if(wt>1){if(S.big[w])return false;}else if(S.quiz[w])return false;
  const n=wt>1?5:3;const title=wt>1?"📚 "+(EN?(/기말/.test(nm)?"Final exam":"Midterm"):nm):L("📝 쪽지시험","📝 Pop quiz");
  G.cardOpen(title,L("배운 것 문제 {n}개","{n} questions on what you learned").replace("{n}",n),`<p>${E(wt>1?L("시험지를 받았다. 앞부분은 수업에서 배운 개념 문제다. 기억나는 대로 풀자.","You get the paper. The first part is on concepts from class. Answer what you remember."):L("교수님이 쪽지를 나눠 준다. 이번 주 배운 것 세 문제.","The professor hands out slips: three questions on this week's material."))}</p>`);
  G.act(L("풀기 시작","Start"),()=>runQuiz(title,pickQs(n,(wt>1?"x":"q")+w),(ok,nn)=>{if(wt>1)S.big[w]={ok,n:nn};else S.quiz[w]={ok,n:nn};save();
    try{Balance.grant("study",(wt>1?"lfexam:":"lfquiz:")+w,{xp:ok*(wt>1?10:8),why:title});}catch(_){}
    try{cont&&cont();}catch(e){console.warn("[lecture] exam cont",e);}}),true);
  return true;}
/* 주간 시험 점수 칸: [이름, 점수] — 다 맞히면 +12(학기 시험 +16), 0개면 −3(−4) */
function examPart(w){w=w==null?wk():w;const big=S.big[w],q=S.quiz[w];const isBig=T(()=>{const s=window.RPGLife.semNow();return s&&(s.id==="exam"||s.id==="exam2");},false);
  const r=isBig?big:q;if(!r||!r.n)return null;const max=isBig?16:12;const pts=r.ok?Math.round(r.ok/r.n*max):-(isBig?4:3);
  return [L("📒 배운 것 문제 {a}/{b}","📒 What you learned {a}/{b}").replace("{a}",r.ok).replace("{b}",r.n),pts];}

/* ───────── 연결 ───────── */
function classHere(b){const P=G.P;if(!P||!P.classes)return null;return P.classes.find(c=>c.b===b&&(c.st==="done"||c.st==="late")&&!S.cls[keyOf(c)]);}
const keyOf=c=>day()+"|"+c.name+"|"+c.h;
function hook(){const X=window.RPGX;if(!X)return false;if(X._lf)return true;X._lf=1;
  const bb=X.bcard;X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{G=window.__g||G;if(G&&G.act&&b){const c=classHere(b);
      if(c&&G.P.inside===b)G.act(L("🎓 강의 듣기: {c}","🎓 Attend lecture: {c}").replace("{c}",c.name),()=>openClass(c),true);
      else if(D&&G.P.inside===b&&auditable(b).length&&(S.aud[day()]||0)<2)G.act(L("📖 청강하기","📖 Audit a lecture"),()=>audit(b));
      if(learned()&&(G.LECTS||[]).includes(b))G.act(L("📒 배운 것 노트","📒 Study notebook"),()=>notebook());}}catch(e){console.warn("[lecture] bcard",e);}return r;};return true;}
function openClass(c){return open(c,{key:keyOf(c)});}
function titles(){try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;if(X._lfT)return true;X._lfT=1;const dn=()=>Object.keys(S.done).length;
  X._more.TITLES.push(["lf_10",L("필기하는 새내기","Note-Taking Freshman"),()=>learned()>=10,L("수업 개념 10개","10 class concepts")],
    ["lf_50",L("노트 빌려주는 사람","The One Who Lends Notes"),()=>learned()>=50,L("수업 개념 50개","50 class concepts")],
    ["lf_150",L("걸어 다니는 개론서","Walking Intro Textbook"),()=>learned()>=150,L("수업 개념 150개","150 class concepts")],
    ["lf_c3",L("세 과목 수료","Three Courses Done"),()=>dn()>=3,L("과목 셋 수료","Complete three courses")],
    ["lf_all",L("관악 전과목 청강생","Gwanak Audits-Everything"),()=>dn()>=(D?D.courses.length:999),L("모든 과목 수료","Complete every course")]);return true;}catch(_){return false;}}
function hub(){try{if(window.FunHub&&FunHub.add){FunHub.add("lecture",{label:L("📒 배운 것 노트","📒 Study notebook"),sub:L("수업에서 배운 개념, 쪽지시험","Concepts from class, pop quizzes"),fn:()=>notebook(),badge:()=>learned()+""});return true;}}catch(_){}return false;}
function cv(){try{const PX=window.Peak&&Peak._ext;if(!PX||!PX.cV)return false;PX.cV.lessons=()=>learned();return true;}catch(_){return false;}}
let busy=false;
function watch(){if(document.hidden)return;G=window.__g||G;if(!G||!G.P||!G.P.classes||busy)return;const P=G.P;
  for(const c of P.classes){if((c.st!=="done"&&c.st!=="late")||c._lf)continue;c._lf=1;if(S.cls[keyOf(c)])continue;
    if(P.inside===c.b){busy=true;load().then(d=>{busy=false;if(d&&!cur&&G.P.inside===c.b)openClass(c);});return;}}}
function boot(){G=window.__g;if(!G||!G.P){setTimeout(boot,500);return;}
  for(const f of [hook,titles,hub,cv]){let n=0;const t=()=>{if(!f()&&n++<30)setTimeout(t,1000);};t();}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("lecture",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,seen:{},cls:{},aud:{},quiz:{},big:{},asked:0,done:{}},o);save();}}});}catch(_){}
  const idle=window.requestIdleCallback||(f=>setTimeout(f,4000));idle(()=>load());
  setInterval(watch,1500);}
window.LectureFun={get D(){return D;},get S(){return S;},load,links:loadLinks,open,openClass,audit,notebook,quiz,preExam,examPart,courseFor,learned,
  _test:{index,nextLesson,pickQs,finish:()=>finish(),cur:()=>cur}};
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
})();
