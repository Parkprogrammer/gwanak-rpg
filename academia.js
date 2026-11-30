/* 학사 상호작용 (academia.js) — window.Academia
   사용자 "대학원생이 교수와 디펜스 게임을 하는 것도 넣고, 학부생의 클레임이나 여러 대학교에서 일어날 수 있는 interaction을 기반으로 다 넣자".
   공통 '대화 대결' 엔진 하나(카드 + 게이지, 폰 터치)로 여러 장면을 돌린다. 장면 내용은 academia.json(모든 인물은 가상).
   톤: 가볍고 유쾌하게. 교수와 학생 모두 사람답게. 갑질, 무례한 답은 고를 수는 있지만 늘 손해(건강한 상호작용이 이긴다).

   엔진 네 가지(모두 DOM 없이 도는 순수 상태 기계, tests/academianode.js가 Node로 돌린다)
   1) talk: 상대 말(프롬프트)마다 답 3개. v 2(좋음) 1(무난) 0(약함) -1(무례). 상대 '납득' 게이지가 오르고 내 '침착' 게이지가 깎인다.
      빨리 고르면(남은 시간 55% 이상) 즉답 ×1.2. 준비(prep)를 해야 열리는 답(🔒)이 있다. 결과는 얻은 점수 비율로 3단계(ends).
   2) defense: 학위논문 디펜스. 심사위원 3명(석사) 또는 5명(박사, 석사 통과 뒤)이 방법론, 선행연구, 기여, 한계, 뜻밖의 질문을
      리듬 있게 던진다(가끔 연속 질문). 손에 든 답변 카드 4장 중 질문 종류에 맞는 카드를 고르면 그 심사위원 '납득'이 크게 오른다.
      카드 힘 = 기본 + 공부 솜씨 + 논문 진척/20 (+ 선행연구 다시 읽기 4). 빠른 답 ×1.25, 연속 맞춤(콤보) 보너스, 틀리면 '확신'이 깎임.
      준비: 예상 질문 정리(다음 질문 종류 미리 보기, 백업 슬라이드 카드), 리허설(확신 +15, 시간 +1초), 동료 모의 심사(동료 메모 카드),
      선행연구 다시 읽기. 데자와(가방)는 판 중에 한 모금 = 확신 +25.
      결과: 모든 심사위원 납득 60 이상이면 통과, 평균 40 이상이면 조건부 통과(다음 날부터 재심, 심사위원 셋이 한 번씩), 아니면 재심사.
      진짜 심사는 학기말(기말고사, 방학 주간)과 재심, 그 밖에는 모의 디펜스(작은 보상). 박사 통과 = 진로 전직(대학원생→교수)의
      Lv 20 조건 대신(rpg-peak careerOk). 대학원 입시 면접 합격 = 새내기→대학원생 진로 전직의 Lv 20 조건 대신.
   3) judge: 교수일 때 심사위원으로 참여. 주제마다 질문 셋(키우는 질문, 확인 질문, 날 선 질문) 중 고르고 학생 답을 듣는다.
      마지막에 결과를 정한다. 학생 실력(숨김)에 맞게 공정하게 정하면 보너스. 학생 성장 + 분위기 + 공정 = 좋은 심사 점수.
   4) race: 수강신청 정정. 12개 강좌 칸 중 빈자리가 잠깐씩 열린다. 원하는 과목 3개를 먼저 잡으면 성공. 서버 대기열 멈춤도 있다.
   장면은 실제 건물(행정관 60동, 강의동, 연구동, 중앙도서관, 학생회관, 공대 301동 쪽)과 학사 일정(rpg-life semNow, 성적 발표 주),
   요일, 시각 조건을 가진다. 건물 카드의 '🎓 학사 일' 버튼, 게임 메뉴의 '🎓 학사 수첩', 추적기(학기말 디펜스, 성적 발표 주 이의 신청 등).
   보상: 경험치(Balance.grant), 학점, 칭호, 학과 재료(Items.give), 관악페이, 논문 진척, 강의평가, 멘탈. 하루 첫 판만 전부, 그 뒤는 경험치 1/4.
   기록: Scores.report(kind,value,{better}) (없으면 'gwanak:score' 이벤트). defense_best, judge_best, claim_best, enroll_best, acad_<id>.
   전설 연결: 결과에 따라 Legends.S.flags에 acad_defense, acad_claim, acad_contact, acad_admit (legends/p25-academia.json).
   저장: localStorage "gwanak-academia-v1" + RPGSave.register("academia").
   API: window.Academia = {D, data, scenes(), scenesFor(role), avail(sc), open(id), hub(), chooser(b), mkTalk, mkDefense, mkJudge, mkRace,
        choose(st,i), step(st,dt), useDejawa(st), whenOk(w,env), gradeOk(env), careerPass(to), _setData(j), _rng(fn), _ov()} */
(function(){
"use strict";
const W=typeof window!=="undefined"?window:globalThis;
if(W.Academia)return;
const L=(k,e)=>W.I18N&&W.I18N.L?W.I18N.L(k,e):k;
const fill=(s,...n)=>{for(const v of n)s=s.replace("{#}",v);return s;};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY="gwanak-academia-v1";
const AUTO=!!(W.navigator&&W.navigator.webdriver);
let G=null,A=null,R=null,X=null,DATA=null;
let rnd=Math.random;
const pk=a=>a[Math.floor(rnd()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;};
const STU=["student","exchange"];

/* ───────── 저장 ───────── */
const D0=()=>({v:1,day:{},best:{},plays:{},wins:{},admit:0,def:{ms:0,phd:0,cond:null,tries:0,real:{}},judge:0});
let D=D0();
function load(){try{const o=JSON.parse(W.localStorage.getItem(KEY)||"null");if(o&&typeof o==="object")applyS(o);}catch(_){}}
function applyS(o){const f=D0();D=Object.assign(f,o||{});D.def=Object.assign(D0().def,(o&&o.def)||{});for(const k of ["day","best","plays","wins"])if(!D[k]||typeof D[k]!=="object")D[k]={};}
function save(){try{W.localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}}

/* ───────── 학사 일정, 장소 ───────── */
const CALN={open:()=>L("개강 주간","the first week of term"),fair:()=>L("동아리 박람회 주간","club fair week"),exam:()=>L("중간고사 주간","midterm week"),fest:()=>L("축제 주간","festival week"),exam2:()=>L("기말고사 주간","finals week"),vac:()=>L("방학 주간","break week")};
function gradeOk(env){return ((env.sem==="exam"||env.sem==="exam2")&&env.wd>=4)||((env.sem==="fest"||env.sem==="vac")&&env.wd<=2)||(!!env.quiz&&env.wd>=4);}
function whenOk(w,env){if(!w)return true;if(w.cal&&!w.cal.includes(env.sem))return false;if(w.grade&&!gradeOk(env))return false;
  if(w.wd&&(env.wd<w.wd[0]||env.wd>w.wd[1]))return false;if(w.h&&(env.h<w.h[0]||env.h>=w.h[1]))return false;return true;}
function whenText(w){if(!w)return L("언제든","any time");const t=[];
  if(w.cal)t.push(w.cal.map(c=>CALN[c]?CALN[c]():c).join(", "));
  if(w.grade)t.push(L("성적 발표 주 (시험 주 금~일, 다음 주 월~수, 쪽지시험 본 주 금~일)","grade release days (Fri to Sun of exam weeks, Mon to Wed after, or Fri to Sun after a weekly quiz)"));
  if(w.wd)t.push(w.wd[1]===4?L("평일","weekdays"):L("월~토","Mon to Sat"));
  if(w.h)t.push(fill(L("{#}~{#}시","{#}:00 to {#}:00"),w.h[0],w.h[1]));
  return t.join(", ");}
function envNow(){return {sem:T(()=>W.RPGLife.semNow().id,"open"),wd:T(()=>G.wday(),0),h:T(()=>G.hourOf(),12),quiz:T(()=>!!W.Grow.Z.exam[Math.floor(G.dayIdx()/7)]&&!W.Grow.Z.exam[Math.floor(G.dayIdx()/7)].miss,false)};}
const today=()=>T(()=>G.dayIdx(),0);
const AT={
 lect:{n:()=>L("강의동 (학과 건물)","lecture buildings (department halls)"),ok:b=>(G.LECTS||[]).includes(b)||(R&&b===R.office)},
 work:{n:()=>L("내 연구실이나 강의동, 연구동","your office, lecture or research buildings"),ok:b=>(G.LECTS||[]).includes(b)||(G.LABS||[]).includes(b)||(R&&(b===R.office||b===R.lab))},
 lab:{n:()=>L("연구동","research buildings"),ok:b=>(G.LABS||[]).includes(b)||b.k==="lab"||(R&&b===R.lab)},
 admin:{n:()=>L("행정관 (60동)","Administration Bldg (Bldg 60)"),ok:b=>b===G.ADMIN||String(b.dong)==="60"},
 study:{n:()=>L("중앙도서관, 학생회관","Central Library, Student Center"),ok:b=>b===G.LIB||(G.LIBS||[]).includes(b)||b===G.SU},
 eng:{n:()=>L("공대 연구동 (301동 쪽), 연구동","engineering buildings (around Bldg 301), research buildings"),ok:b=>/^3\d\d/.test(String(b.dong||""))||(G.LABS||[]).includes(b)},
 phone:{n:()=>L("어디서나 (휴대폰)","anywhere (phone)"),ok:()=>true}};

/* ───────── 장면 목록 ───────── */
let CACHE=null;
function special(){return [
 {id:"defense",kind:"defense",e:"🎓",roles:["grad"],at:"lab",n:L("학위논문 디펜스","Thesis defense"),
  d:L("심사위원 교수님들의 질문 공세를 답변 카드로 받아 낸다. 학기말(기말고사, 방학 주간)에는 진짜 심사, 그 밖에는 모의 디펜스.","Field the committee's rapid-fire questions with answer cards. A real defense at the end of term (finals and break weeks), a mock one otherwise.")},
 {id:"judge",kind:"judge",e:"🧑‍⚖️",roles:["prof"],at:"lab",when:{cal:["exam2","vac"]},n:L("학위논문 심사위원","Thesis committee member"),
  d:L("심사위원으로 앉았다. 학생을 키우는 질문을 고르고, 들은 답에 맞게 공정하게 결과를 정한다.","You sit on the committee. Pick questions that help the student grow, then decide fairly based on what you heard.")},
 {id:"enroll",kind:"race",e:"⏱️",roles:STU,at:"phone",when:{cal:["open","fair"]},n:L("수강신청 정정 레이스","Add/drop race"),
  d:L("정정 기간, 누가 버린 빈자리가 잠깐씩 열린다. 듣고 싶던 과목 셋을 먼저 잡자.","During add/drop, dropped seats open for a moment. Grab your three wanted courses first.")}];}
function scenes(){if(CACHE)return CACHE;const s=special();if(DATA&&Array.isArray(DATA.scenes))for(const x of DATA.scenes)s.push(Object.assign({kind:"talk"},x));if(DATA)CACHE=s;return s;}
const byId=id=>scenes().find(s=>s.id===id);
function scenesFor(role){return scenes().filter(s=>s.roles.includes(role));}
function defenseReal(env){return env.sem==="exam2"||env.sem==="vac";}
function avail(sc,b){if(!R||!R.started)return {ok:false,why:L("역할을 고른 뒤에","after you pick a role")};
  if(!sc.roles.includes(R.role))return {ok:false,why:L("이 신분은 할 수 없다","not for this role")};
  const env=envNow();if(!whenOk(sc.when,env))return {ok:false,why:whenText(sc.when)};
  if(b!==undefined&&sc.at!=="phone"&&!(b&&T(()=>AT[sc.at].ok(b),false)))return {ok:false,why:AT[sc.at].n()};
  return {ok:true};}

/* ───────── 엔진 1: talk ───────── */
const GAIN={"2":26,"1":13,"0":4,"-1":-8},COST={"2":0,"1":-2,"0":-8,"-1":-16};
function mkTalk(sc,ctx){ctx=ctx||{};const prep=new Set(ctx.prep||[]);const talk=ctx.talk||0;const n=Math.min(sc.pick||5,sc.prompts.length);
  const first=sc.prompts.filter(p=>p.pos==="first"),last=sc.prompts.filter(p=>p.pos==="last"),mid=shuf(sc.prompts.filter(p=>!p.pos));
  const q=[...first,...mid.slice(0,Math.max(0,n-first.length-last.length)),...last];
  const st={kind:"talk",sc,id:sc.id,q,i:-1,foes:sc.foes.map(f=>({n:f.n,e:f.e,got:0,max:0})),selfMax:100+talk*3,self:0,T:(sc.side==="host"?14:11)+talk*0.3,t:0,
    prep,sk:ctx.sk||{},combo:0,maxCombo:0,quickN:0,earned:0,maxEarn:0,fb:null,fbT:0,over:false,log:[],rev:0,result:null};
  st.self=st.selfMax;for(const p of q){const f=st.foes[p.w||0]||st.foes[0];f.max+=GAIN[2]*1.2;st.maxEarn+=GAIN[2]*1.2;}
  talkNext(st);return st;}
function locked(st,o){const nd=o.need;if(!nd)return false;if(nd.prep&&!st.prep.has(nd.prep))return true;if(nd.sk)for(const k in nd.sk)if((st.sk[k]||0)<nd.sk[k])return true;return false;}
function talkNext(st){st.i++;if(st.i>=st.q.length||st.self<=0){talkEnd(st);return;}const p=st.q[st.i];st.cur=p;st.opts=shuf(p.o).map(o=>Object.assign({},o,{locked:locked(st,o)}));st.t=st.T;st.fb=null;st.rev++;}
function talkChoose(st,i){if(st.over||st.fbT>0)return false;const o=st.opts[i];if(!o||o.locked)return false;const quick=st.t>st.T*0.55;const v=String(o.v);
  const g=GAIN[v]*(quick&&o.v>0?1.2:1);const f=st.foes[st.cur.w||0]||st.foes[0];f.got=Math.max(0,f.got+g);st.earned=Math.max(0,st.earned+g);st.self=cl(st.self+COST[v],0,st.selfMax);
  if(o.v===2){st.combo++;st.maxCombo=Math.max(st.maxCombo,st.combo);if(st.combo>=2)st.self=Math.min(st.selfMax,st.self+3);}else st.combo=0;if(quick&&o.v>0)st.quickN++;
  st.log.push(o.v);st.fb={v:o.v,quick:quick&&o.v>0,txt:o.n};st.fbT=AUTO?0.01:1.15;st.rev++;return true;}
function talkTimeout(st){st.self=Math.max(0,st.self-12);st.combo=0;st.log.push("t");st.fb={v:"t"};st.fbT=AUTO?0.01:1.0;st.rev++;}
function talkEnd(st){st.over=true;const pct=Math.round(100*st.earned/Math.max(1,st.maxEarn));const ends=st.sc.ends;let k=ends.findIndex(e=>pct>=e.min);if(k<0)k=ends.length-1;
  if(st.self<=0)k=Math.min(ends.length-1,k+1);st.result={pct,k,end:ends[k],score:pct+Math.round(20*st.self/st.selfMax)+st.maxCombo*2,best:k===0};st.rev++;}
function talkStep(st,dt){if(st.over)return;if(st.fbT>0){st.fbT-=dt;if(st.fbT<=0)talkNext(st);return;}st.t-=dt;if(st.t<=0)talkTimeout(st);}

/* ───────── 엔진 2: defense ───────── */
const QT=["method","prior","contrib","limit","curve"];
function mkDefense(ctx){ctx=ctx||{};const J=DATA.judges;const phd=!!ctx.phd,retake=!!ctx.retake;const prep=new Set(ctx.prep||[]);
  const chair=J.find(j=>j.id==="c")||J[0];const js=phd&&!retake?J.slice():[chair,...shuf(J.filter(j=>j!==chair)).slice(0,2)];
  const per=retake?1:2;let q=[];
  for(let ji=0;ji<js.length;ji++)for(let k=0;k<per;k++){const r=rnd();const t=r<0.68?js[ji].fav:r<0.83?"curve":pk(QT);q.push({j:ji,t});}
  q=shuf(q);const used={};const pickQ=t=>{const pool=DATA.questions[t].filter(x=>!used[x.n]);const x=pool.length?pk(pool):pk(DATA.questions[t]);used[x.n]=1;return x;};
  for(const x of q)x.txt=pickQ(x.t);
  const fin=DATA.questions.contrib[0];used[fin.n]=1;q.push({j:js.indexOf(chair),t:"contrib",txt:fin,final:true});
  for(let k=2;k<q.length-1;k+=3)q[k].volley=true;
  const talk=ctx.talk||0;const confMax=100+(prep.has("rehearse")?15:0)+(prep.has("peer")?5:0)+talk*3;
  const st={kind:"defense",phd,retake,practice:!!ctx.practice,js:js.map(j=>Object.assign({},j,{g:0})),q,i:-1,prep,study:ctx.study||0,paper:ctx.paper||0,talk,
    conf:confMax,confMax,T0:7.5+(prep.has("rehearse")?1:0)+talk*0.15+(ctx.practice?1:0),T:0,t:0,hand:[],spec:{c_backup:prep.has("expect")?2:0,c_peer:prep.has("peer")?2:0},
    dejawa:ctx.dejawa||0,usedDejawa:0,combo:0,maxCombo:0,quickN:0,fb:null,fbT:0,over:false,log:[],rev:0,result:null};
  defNext(st);return st;}
const cardById=id=>DATA.cards.find(c=>c.id===id);
function drawHand(st){const q=st.q[st.i];const reg=DATA.cards.filter(c=>QT.includes(c.t));const hand=[];const add=c=>{if(c&&!hand.includes(c))hand.push(c);};
  if(rnd()<(st.prep.has("expect")?0.95:0.72))add(pk(reg.filter(c=>c.t===q.t)));
  if(st.spec.c_backup>0&&rnd()<0.55)add(cardById("c_backup"));if(st.spec.c_peer>0&&rnd()<0.5)add(cardById("c_peer"));
  if(rnd()<0.35)add(pk(DATA.cards.filter(c=>c.t==="bad")));if(rnd()<0.4)add(cardById("c_thanks"));
  const rest=shuf(reg.filter(c=>c.t!==q.t));while(hand.length<4&&rest.length)add(rest.pop());st.hand=shuf(hand.slice(0,4));}
function defNext(st){st.i++;if(st.i>=st.q.length||st.conf<=0){defEnd(st);return;}st.T=Math.max(4.5,st.T0-0.15*st.i);st.t=st.T;st.fb=null;drawHand(st);st.rev++;}
function cardPow(st,c){return c.pw+st.study+Math.floor(st.paper/20)+(st.prep.has("reread")&&(c.t==="prior"||c.t==="contrib")?4:0);}
function defAnswer(st,i){if(st.over||st.fbT>0)return false;const c=st.hand[i];if(!c)return false;const q=st.q[st.i];const jd=st.js[q.j];const quick=(st.T-st.t)<st.T*0.4;let g=0,k;
  if(c.t==="bad"){g=2;st.conf-=14;st.combo=0;k="bad";}
  else if(c.t===q.t||c.t==="any"){const pw=cardPow(st,c);g=c.id==="c_thanks"?8+st.study:14+pw;if(quick)g*=1.25;if(st.combo>=2)g+=st.combo*2;
    st.conf=Math.min(st.confMax,st.conf+2+(st.combo>=2?3:0));st.combo++;st.maxCombo=Math.max(st.maxCombo,st.combo);if(quick)st.quickN++;if(st.spec[c.id]>0)st.spec[c.id]--;k=c.id==="c_thanks"?"weak":"hit";}
  else{g=5+cardPow(st,c)*0.3;st.conf-=Math.max(4,10-st.talk*0.6);st.combo=0;k="miss";}
  g=Math.round(g);jd.g=cl(jd.g+g,0,100);if(k==="hit")for(const o of st.js)if(o!==jd)o.g=cl(o.g+Math.round(g*0.15),0,100);
  st.conf=Math.max(0,st.conf);st.log.push(k);st.fb={k,g,quick:quick&&k==="hit",card:c,j:q.j};st.fbT=AUTO?0.01:(q.volley||st.q[st.i+1]&&st.q[st.i+1].volley?0.45:0.9);st.rev++;return true;}
function defTimeout(st){const q=st.q[st.i];const jd=st.js[q.j];st.conf=Math.max(0,st.conf-15);jd.g=Math.max(0,jd.g-4);st.combo=0;st.log.push("t");st.fb={k:"t",j:q.j};st.fbT=AUTO?0.01:0.9;st.rev++;}
function useDejawa(st){if(st.over||st.kind!=="defense"||st.dejawa<=0)return false;st.dejawa--;st.usedDejawa++;st.conf=Math.min(st.confMax,st.conf+25);st.rev++;return true;}
function defEnd(st){st.over=true;const gs=st.js.map(j=>j.g);const avg=gs.reduce((a,b)=>a+b,0)/gs.length,mn=Math.min(...gs);let v;
  if(st.conf>0)v=mn>=60?"pass":avg>=40?"cond":"redo";else v=avg>=60?"cond":"redo";
  const score=Math.round(avg*3+st.conf+st.maxCombo*5+st.quickN*3+(st.phd?60:0));st.result={v,avg:Math.round(avg),min:Math.round(mn),score,best:v==="pass"};st.rev++;}
function defStep(st,dt){if(st.over)return;if(st.fbT>0){st.fbT-=dt;if(st.fbT<=0)defNext(st);return;}st.t-=dt;if(st.t<=0)defTimeout(st);}

/* ───────── 엔진 3: judge (교수 심사위원) ───────── */
const JG={grow:20,clar:11,harsh:-6},JM={grow:6,clar:1,harsh:-22},QORD=["strong","ok","shaky"];
function mkJudge(ctx){ctx=ctx||{};const st={kind:"judge",quality:ctx.quality||pk(QORD),topics:DATA.judgeTopics,i:-1,grow:0,mood:70,stage:"ask",opts:[],fb:null,fbT:0,T:20,t:0,fair:0,over:false,log:[],rev:0,result:null};judgeNext(st);return st;}
function judgeNext(st){st.i++;st.fb=null;st.t=st.T;if(st.i<st.topics.length){st.stage="ask";st.cur=st.topics[st.i];st.opts=shuf(st.cur.o);}
  else if(st.stage!=="verdict"&&!st.over){st.stage="verdict";st.cur=DATA.judgeVerdict;st.opts=DATA.judgeVerdict.o.slice();}else judgeEnd(st);st.rev++;}
function judgeChoose(st,i){if(st.over||st.fbT>0)return false;const o=st.opts[i];if(!o)return false;
  if(st.stage==="ask"){st.grow=cl(st.grow+JG[o.k],0,100);st.mood=cl(st.mood+JM[o.k],0,100);st.log.push(o.k);st.fb={k:o.k,ans:DATA.judgeAns[st.quality][o.k]};st.fbT=AUTO?0.01:2.2;}
  else{const d=Math.abs(QORD.indexOf(o.k)-QORD.indexOf(st.quality));st.fair=d===0?30:d===1?8:-15;st.verdict=o.k;st.log.push("v:"+o.k);judgeEnd(st);}st.rev++;return true;}
function judgeEnd(st){if(st.over)return;st.over=true;const score=Math.round(st.grow+st.mood/2+st.fair);const k=score>=120?0:score>=75?1:2;st.result={score,k,best:k===0,fair:st.fair};st.rev++;}
function judgeStep(st,dt){if(st.over)return;if(st.fbT>0){st.fbT-=dt;if(st.fbT<=0)judgeNext(st);return;}st.t-=dt;if(st.t<=0){if(st.stage==="ask"){st.grow+=4;st.log.push("t");st.fb={k:"t"};st.fbT=AUTO?0.01:1;}else{st.t=st.T;}st.rev++;}}

/* ───────── 엔진 4: race (수강신청 정정) ───────── */
const FALLBACK_C=["미적분학 1","대학 글쓰기 1","컴퓨터의 개념 및 실습","물리학 1","일반화학","경제원론","심리학개론","철학개론","통계학","한국사의 새로운 이해","선형대수학","생물학","창의공학설계","세계의 역사","정치학개론"];/*i18n-skip*/
function mkRace(ctx){ctx=ctx||{};let names=(ctx.names||[]).filter(Boolean);const seen=new Set();names=names.filter(n=>!seen.has(n)&&seen.add(n));
  for(const n of shuf(FALLBACK_C))if(names.length<12&&!seen.has(n)){seen.add(n);names.push(n);}
  const tiles=shuf(names.slice(0,12).map((n,k)=>({n,wish:k<3,open:0,got:false,seats:20+Math.floor(rnd()*60)})));
  const st={kind:"race",tiles,T:30,t:30,spawn:0.5,lag:0,lagNext:6+rnd()*3,got:0,miss:0,wrong:0,over:false,fb:null,fbT:0,rev:0,result:null};return st;}
function raceStep(st,dt){if(st.over)return;st.t-=dt;if(st.fbT>0)st.fbT-=dt;
  if(st.lag>0){st.lag-=dt;if(st.lag<=0)st.rev++;}else{st.lagNext-=dt;if(st.lagNext<=0){st.lag=1.3;st.lagNext=7+rnd()*4;for(const x of st.tiles)x.open=0;st.rev++;}}
  for(const x of st.tiles)if(x.open>0){x.open-=dt;if(x.open<=0){x.open=0;st.rev++;}}
  if(st.lag<=0){st.spawn-=dt;if(st.spawn<=0){const el=30-st.t;st.spawn=Math.max(0.35,0.8-el*0.012);const free=st.tiles.filter(x=>!x.got&&x.open<=0);const wish=free.filter(x=>x.wish);
    const x=wish.length&&rnd()<0.4?pk(wish):free.length?pk(free):null;if(x){x.open=Math.max(0.75,1.3-el*0.015);st.rev++;}}}
  if(st.t<=0||st.got>=3)raceEnd(st);}
function raceTap(st,i){if(st.over)return false;const x=st.tiles[i];if(!x)return false;
  if(st.lag>0){st.fb={k:"lag"};st.fbT=0.8;}
  else if(x.got){st.fb={k:"have"};st.fbT=0.6;}
  else if(x.open>0&&x.wish){x.got=true;x.open=0;st.got++;st.fb={k:"got",n:x.n};st.fbT=0.9;if(st.got>=3)raceEnd(st);}
  else if(x.open>0){x.open=0;st.wrong++;st.t-=1;st.fb={k:"wrong",n:x.n};st.fbT=0.8;}
  else{st.miss++;st.fb={k:"full"};st.fbT=0.6;}st.rev++;return true;}
function raceEnd(st){if(st.over)return;st.over=true;const score=st.got*100+(st.got>=3?Math.max(0,Math.floor(st.t))*5:0);st.result={score,k:st.got>=3?0:st.got>=1?1:2,best:st.got>=3};st.rev++;}

/* ───────── 공통 ───────── */
function choose(st,i){return st.kind==="talk"?talkChoose(st,i):st.kind==="defense"?defAnswer(st,i):st.kind==="judge"?judgeChoose(st,i):raceTap(st,i);}
function step(st,dt){return st.kind==="talk"?talkStep(st,dt):st.kind==="defense"?defStep(st,dt):st.kind==="judge"?judgeStep(st,dt):raceStep(st,dt);}
function careerPass(to){return to==="prof"?!!D.def.phd:to==="grad"?!!D.admit:false;}

/* ───────── 보상 ───────── */
function report(kind,value,better){better=better||"high";try{if(W.Scores&&W.Scores.report){W.Scores.report(kind,value,{better});return;}}catch(_){}
  try{W.dispatchEvent(new CustomEvent("gwanak:score",{detail:{kind,value,better}}));}catch(_){}}
function giveTitle(t){try{X._story.giveTitle(t);}catch(_){try{G.toast(t);}catch(__){}}}
function setFlag(f){try{const S=W.Legends&&W.Legends.S;if(!S)return;S.flags=S.flags||{};S.flags[f]=true;W.localStorage.setItem("gwanak-legends-v1",JSON.stringify(S));}catch(_){}}
function bagHas(id){return T(()=>X._.W.bag.filter(x=>x===id).length,0);}
function bagTake(id){try{const b=X._.W.bag;const i=b.indexOf(id);if(i>=0){b.splice(i,1);return true;}}catch(_){}return false;}
function applyFx(fx,sc,first){const out=[];if(!fx)return out;const P=G.P;const kind=R.role==="staff"?"work":"study";const row=(lab,val)=>out.push(`<li>${lab} <b>${val}</b></li>`);
  let xp=fx.xp||0;if(!first)xp=Math.round(xp/4);
  if(xp){const r=T(()=>W.Balance.grant(kind,"acad:"+sc.id,{xp,why:sc.n}),null);if(!r)T(()=>A.xp(xp,sc.n));row(L("경험치","XP"),"+"+xp);}
  if(!first){out.push(`<li>${L("오늘 이미 보상을 받은 장면이라 경험치만 조금","Already rewarded today, so just a little XP")}</li>`);return out;}
  if(fx.gpa&&STU.includes(R.role)){const g0=P.gpa||0;P.gpa=cl(g0+fx.gpa,0,4.3);row(L("학점","GPA"),g0.toFixed(2)+" → "+P.gpa.toFixed(2));}
  if(fx.pay){const r=T(()=>W.Balance.grant(kind,"acad:"+sc.id+":pay",{money:fx.pay}),null);if(!r)P.pay+=fx.pay;row(L("관악페이","Gwanak Pay"),"+"+fx.pay.toLocaleString());}
  if(fx.rep){P.rep=(P.rep||0)+fx.rep;row(L("인맥","Network"),"+"+fx.rep);}
  if(fx.st){T(()=>A.st(fx.st));row(L("체력","Stamina"),(fx.st>0?"+":"")+fx.st);}
  if(fx.mental&&R.role==="grad"){T(()=>A.mental(fx.mental));row(L("멘탈","Mental"),(fx.mental>0?"+":"")+fx.mental);}
  if(fx.paper&&R.role==="grad"){T(()=>A.stat("paper",fx.paper,0,100));row(L("논문 진척","Thesis progress"),"+"+fx.paper+"%");}
  if(fx.eval&&R.role==="prof"){const e0=R.s.eval||3.6;R.s.eval=Math.min(5,e0+fx.eval);if(!R.s.evalN)R.s.evalN=1;row(L("강의평가","Course rating"),e0.toFixed(2)+" → "+R.s.eval.toFixed(2));}
  if(fx.desk&&R.role==="staff"){R.cnt.desk=(R.cnt.desk||0)+fx.desk;row(L("민원 처리","Requests handled"),"+"+fx.desk);}
  if(fx.skill)for(const k in fx.skill){T(()=>W.Grow.add(k,fx.skill[k]));row(T(()=>W.Grow.SK[k].e+" "+W.Grow.SK[k].n,k),"+"+fx.skill[k]);}
  if(fx.item){const n=fx.n||1;if(T(()=>W.Items.give(fx.item,n),0))row(T(()=>W.Items.name(fx.item),fx.item),"×"+n);}
  if(fx.title){giveTitle(fx.title);out.push(`<li>${L("칭호","Title")} 「<b>${E(fx.title)}</b>」</li>`);}
  if(fx.flag)setFlag(fx.flag);if(fx.admit)D.admit=1;
  return out;}

/* ───────── 화면 ───────── */
const CSS=`#acOv{position:fixed;inset:0;z-index:9100;display:grid;place-items:center;background:rgba(8,14,22,.62);font:14px/1.45 system-ui,sans-serif;color:#1d2733}
#acOv .acBox{width:min(620px,calc(100% - 16px));max-height:calc(100% - 16px);overflow:auto;background:#fbfaf6;border-radius:14px;box-shadow:0 12px 40px #0006;padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px))}
#acOv .acHead{display:flex;align-items:center;gap:8px;margin-bottom:6px}#acOv .acHead b{font-size:16px}#acOv .acHead small{color:#667;flex:1}
#acOv .acX{border:0;background:#e9ecef;border-radius:8px;min-width:40px;min-height:36px;font-size:16px;cursor:pointer}
#acOv .acFoes{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}#acOv .acFoe{flex:1 1 100px;background:#fff;border:1px solid #dde;border-radius:10px;padding:5px 7px;min-width:96px}
#acOv .acFoe.on{border-color:#e8590c;box-shadow:0 0 0 2px #ffd8a8}#acOv .acFoe .nm{font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#acOv .acFoe .tg{font-size:11px;color:#778}
#acOv .bar{height:8px;background:#e9ecef;border-radius:5px;overflow:hidden;margin-top:3px}#acOv .bar i{display:block;height:100%;background:#37b24d;transition:width .25s}
#acOv .bar.self i{background:#4263eb}#acOv .bar.tm i{background:#f59f00;transition:none}#acOv .bar.lo i{background:#e03131}
#acOv .acBub{background:#fff;border:2px solid #343a40;border-radius:14px;padding:10px 12px;margin:8px 0 6px;position:relative;min-height:48px}
#acOv .acBub .who{font-size:12px;color:#556;font-weight:700}#acOv .acBub .q{font-size:16px;margin-top:2px}
#acOv .chip{display:inline-block;font-size:11px;border-radius:999px;padding:1px 8px;margin-right:4px;background:#f1f3f5;color:#343a40;font-weight:700}
#acOv .chip.method{background:#d0ebff}#acOv .chip.prior{background:#e5dbff}#acOv .chip.contrib{background:#fff3bf}#acOv .chip.limit{background:#ffe3e3}#acOv .chip.curve{background:#d3f9d8}#acOv .chip.any{background:#e6fcf5}#acOv .chip.bad{background:#f1f3f5;color:#868e96}
#acOv .acSelf{display:flex;gap:8px;align-items:center;font-size:12px;margin:4px 0}#acOv .acSelf .bar{flex:1;margin:0}
#acOv .acCards{display:grid;grid-template-columns:1fr;gap:6px;margin-top:6px}#acOv .acCards.hand{grid-template-columns:1fr 1fr}
#acOv .acCard{text-align:left;border:2px solid #ced4da;background:#fff;border-radius:12px;padding:9px 10px;min-height:48px;font-size:14px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;color:#1d2733}
#acOv .acCard:active{transform:scale(.98)}#acOv .acCard:disabled{opacity:.5;cursor:default}#acOv .acCard .k{font-size:11px;color:#868e96;margin-right:4px}#acOv .acCard .pw{float:right;font-size:12px;color:#495057;font-weight:700}
#acOv .acCard.lock{border-style:dashed;background:#f8f9fa;color:#868e96}#acOv .acCard.good{border-color:#37b24d;background:#ebfbee}#acOv .acCard.badp{border-color:#e03131;background:#fff5f5}
#acOv .acTools{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}#acOv .acTools button,#acOv .acBtn{border:0;border-radius:10px;padding:8px 12px;min-height:42px;background:#343a40;color:#fff;font-weight:700;cursor:pointer;touch-action:manipulation}
#acOv .acBtn.alt{background:#e9ecef;color:#343a40}#acOv .acBtn.go{background:#e8590c}
#acOv .acFb{min-height:22px;font-size:13px;margin-top:6px;color:#495057}#acOv .acFb .ok{color:#2b8a3e;font-weight:700}#acOv .acFb .no{color:#c92a2a;font-weight:700}
#acOv .acPrep{display:grid;gap:6px;margin:8px 0}#acOv .acPrep .acCard.done{border-color:#37b24d;background:#ebfbee}
#acOv .acGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}#acOv .acTile{border:2px solid #ced4da;background:#f1f3f5;border-radius:10px;min-height:62px;padding:5px;font-size:12px;cursor:pointer;touch-action:manipulation;color:#1d2733}
#acOv .acTile.wish{border-color:#4263eb}#acOv .acTile.open{background:#d3f9d8;border-color:#2f9e44;animation:acPulse .5s infinite alternate}#acOv .acTile.got{background:#4263eb;color:#fff}#acOv .acTile.lag{opacity:.45}
@keyframes acPulse{to{transform:scale(1.04)}}#acOv ul.rw{margin:6px 0;padding-left:18px}#acOv .note{font-size:12px;color:#667}
#acOv .acRes h3{margin:4px 0;font-size:20px}#acOv .acRow{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
@media (max-width:480px){#acOv .acCards.hand{grid-template-columns:1fr}#acOv .acBub .q{font-size:15px}}`;
let OV=null;
function ovOpen(){ovClose(true);if(!document.getElementById("acCss")){const s=document.createElement("style");s.id="acCss";s.textContent=CSS;document.head.appendChild(s);}
  const el=document.createElement("div");el.id="acOv";el.innerHTML=`<div class="acBox" role="dialog"></div>`;document.body.appendChild(el);
  let sp=1;try{sp=G.speed||1;G.setSpeed(0);}catch(_){}OV={el,box:el.firstChild,st:null,raf:0,t:performance.now(),sp,sc:null,mode:"intro",rev:-1,prep:new Set(),opt:{}};
  W.addEventListener("keydown",ovKey,true);return OV;}
function ovClose(silent){if(!OV)return;cancelAnimationFrame(OV.raf);W.removeEventListener("keydown",ovKey,true);OV.el.remove();try{G.setSpeed(OV.sp||1);}catch(_){}OV=null;}
function ovKey(e){if(!OV)return;e.stopPropagation();if(e.key==="Escape"){ovClose();return;}
  if(OV.mode==="play"&&OV.st&&/^[1-9]$/.test(e.key)){choose(OV.st,+e.key-1);paint(true);e.preventDefault();}
  else if(OV.mode==="play"&&OV.st&&OV.st.kind==="defense"&&(e.key==="d"||e.key==="D")){dejawaUse();e.preventDefault();}}
const bar=(v,max,cls)=>`<div class="bar ${cls||""}${v/max<0.3&&cls==="self"?" lo":""}"><i style="width:${Math.round(100*cl(v/max,0,1))}%"></i></div>`;
function head(t,sub){return `<div class="acHead"><b>${E(t)}</b><small>${E(sub||"")}</small><button type="button" class="acX" aria-label="${L("닫기","Close")}" data-ac="x">✕</button></div>`;}
function wire(){for(const b of OV.box.querySelectorAll("[data-ac]"))b.onclick=ev=>{ev.stopPropagation();const a=b.dataset.ac;if(a==="x")ovClose();else if(a==="c"){if(OV.st){choose(OV.st,+b.dataset.i);paint(true);}}else if(OV.act&&OV.act[a])OV.act[a](b);};}

function qtName(t){const q=DATA.qtypes[t];return q?q.e+" "+q.n:t==="any"?L("✨ 어디에나","✨ Any"):L("⚠️ 함정","⚠️ Trap");}
function paint(force){if(!OV)return;const st=OV.st;if(OV.mode!=="play"||!st)return;if(!force&&st.rev===OV.rev){tickBars();return;}OV.rev=st.rev;
  const sc=OV.sc;let h=head(sc.e+" "+sc.n,st.practice?L("모의 디펜스","Mock defense"):st.retake?L("재심","Re-review"):"");
  if(st.kind==="talk"){const p=st.cur;const g=sc.g;
    h+=`<div class="acFoes">${st.foes.map((f,k)=>`<div class="acFoe${p&&(p.w||0)===k?" on":""}"><div class="nm">${f.e} ${E(f.n)}</div><div class="tg">${E(g.foe)}</div>${bar(f.got,f.max)}</div>`).join("")}</div>`;
    if(p)h+=`<div class="acBub"><div class="who">${st.foes[p.w||0].e} ${E(st.foes[p.w||0].n)}</div><div class="q">${E(p.n)}</div></div>`;
    h+=`<div class="bar tm" id="acTm"><i></i></div><div class="acSelf"><span>${E(g.self)}</span>${bar(st.self,st.selfMax,"self")}</div>`;
    h+=`<div class="acCards">${(st.opts||[]).map((o,i)=>`<button type="button" class="acCard${o.locked?" lock":""}${st.fb&&st.fb.txt===o.n?(o.v>=1?" good":" badp"):""}" data-ac="c" data-i="${i}"${o.locked||st.fbT>0?" disabled":""}><span class="k">${i+1}</span>${o.locked?"🔒 ":""}${E(o.n)}</button>`).join("")}</div>`;
    h+=`<div class="acFb">${fbTalk(st)}</div>`;}
  else if(st.kind==="defense"){const q=st.q[st.i];
    h+=`<div class="acFoes">${st.js.map((j,k)=>`<div class="acFoe${q&&q.j===k?" on":""}"><div class="nm">${j.e} ${E(j.n)}</div><div class="tg">${E(j.tag)}</div>${bar(j.g,100)}</div>`).join("")}</div>`;
    if(q){const jd=st.js[q.j];h+=`<div class="acBub"><div class="who">${jd.e} ${E(jd.n)} <span class="chip ${q.t}">${E(qtName(q.t))}</span>${q.volley?`<span class="chip bad">${L("연속 질문!","Follow-up!")}</span>`:""}</div><div class="q">${E(q.txt.n)}</div></div>`;}
    h+=`<div class="bar tm" id="acTm"><i></i></div><div class="acSelf"><span>${L("확신","Confidence")}</span>${bar(st.conf,st.confMax,"self")}<span>${st.combo>=2?"🔥"+st.combo:""}</span></div>`;
    h+=`<div class="acCards hand">${st.hand.map((c,i)=>`<button type="button" class="acCard" data-ac="c" data-i="${i}"${st.fbT>0?" disabled":""}><span class="chip ${c.t}">${E(qtName(c.t))}</span>${c.t!=="bad"?`<span class="pw">${c.id==="c_thanks"?"+":cardPow(st,c)}</span>`:""}<br>${E(c.n)}</button>`).join("")}</div>`;
    const nx=st.q[st.i+1];h+=`<div class="acTools">${st.dejawa>0?`<button type="button" data-ac="dj">🥤 ${L("데자와 한 모금","Sip of Dejawa")} (${st.dejawa})</button>`:""}${st.prep.has("expect")&&nx?`<span class="note"><span>${L("다음 질문:","Next question:")}</span> <span class="chip ${nx.t}">${E(qtName(nx.t))}</span></span>`:""}</div>`;
    h+=`<div class="acFb">${fbDef(st)}</div>`;}
  else if(st.kind==="judge"){const stu=DATA.judgeStudent;
    h+=`<div class="acFoes"><div class="acFoe on"><div class="nm">${stu.e} ${E(stu.n)}</div><div class="tg">${L("성장","Growth")}</div>${bar(st.grow,100)}</div><div class="acFoe"><div class="nm">🪑 ${L("심사장 분위기","Room atmosphere")}</div><div class="tg">${L("분위기","Atmosphere")}</div>${bar(st.mood,100,"self")}</div></div>`;
    if(st.stage==="ask")h+=`<div class="acBub"><div class="who">${stu.e} <span>${L("발표 주제:","Presenting:")}</span> <span class="chip">${E(st.cur.n)}</span></div><div class="q">${L("어떤 질문을 할까?","Which question will you ask?")}</div></div>`;
    else h+=`<div class="acBub"><div class="who">🧑‍⚖️ ${L("심사 결과","Verdict")}</div><div class="q">${E(st.cur.n)}</div></div>`;
    h+=`<div class="bar tm" id="acTm"><i></i></div>`;
    h+=`<div class="acCards">${st.opts.map((o,i)=>`<button type="button" class="acCard" data-ac="c" data-i="${i}"${st.fbT>0?" disabled":""}><span class="k">${i+1}</span>${E(o.n)}</button>`).join("")}</div>`;
    h+=`<div class="acFb">${st.fb?(st.fb.k==="t"?L("고민하는 사이 학생이 다음 슬라이드로 넘어갔다.","While you pondered, the student moved to the next slide."):`${stu.e} ${E(st.fb.ans.n)}`):""}</div>`;}
  else if(st.kind==="race"){
    h+=`<div class="acSelf"><span>⏱️</span><div class="bar tm" id="acTm" style="flex:1"><i></i></div><span>${L("담은 과목","Courses added")} <b>${st.got}</b>/3</span></div>`;
    h+=`<p class="note">${L("파란 테두리가 듣고 싶던 과목. 초록으로 빛날 때 누르자.","Blue borders are your wanted courses. Tap when they glow green.")}${st.lag>0?` <b>${L("서버 대기 중 (내 앞에 1,204명)","Server queue (1,204 ahead of you)")}</b>`:""}</p>`;
    h+=`<div class="acGrid">${st.tiles.map((x,i)=>`<button type="button" class="acTile${x.wish?" wish":""}${x.got?" got":x.open>0?" open":""}${st.lag>0?" lag":""}" data-ac="c" data-i="${i}">${x.wish?"⭐ ":""}${E(x.n)}<br><small>${x.got?"✅":x.open>0?"1/"+x.seats:x.seats+"/"+x.seats}</small></button>`).join("")}</div>`;
    h+=`<div class="acFb">${fbRace(st)}</div>`;}
  OV.box.innerHTML=h;OV.act={dj:()=>dejawaUse()};wire();tickBars();}
function tickBars(){const st=OV&&OV.st;if(!st)return;const tm=OV.box.querySelector("#acTm i");if(tm){const f=st.kind==="race"?st.t/st.T:st.fbT>0?st.t/st.T:st.t/st.T;tm.style.width=Math.round(100*cl(f,0,1))+"%";}}
function fbTalk(st){const f=st.fb;if(!f)return "";if(f.v==="t")return `<span class="no">${L("머뭇거리는 사이 분위기가 식었다","You hesitated and the mood cooled")}</span>`;
  return f.v===2?`<span class="ok">${f.quick?L("즉답! 아주 좋은 답","Quick and great!"):L("좋은 답","Good answer")}</span>`:f.v===1?`<span class="ok">${L("무난한 답","Fair enough")}</span>`:f.v===0?`<span class="no">${L("조금 아쉬운 답","A bit weak")}</span>`:`<span class="no">${L("분위기가 싸해졌다","That landed badly")}</span>`;}
function fbDef(st){const f=st.fb;if(!f)return st.i===0?L("질문 종류에 맞는 답변 카드를 고르자. 빨리 답하면 더 좋다. (1~4 키, D 데자와)","Pick the answer card matching the question type. Faster is better. (Keys 1 to 4, D for Dejawa)"):"";const jd=st.js[f.j];
  if(f.k==="t")return `<span class="no">${L("답이 늦었다. 확신이 흔들린다","Too slow. Your confidence wavers")}</span>`;
  if(f.k==="bad")return `<span class="no">${L("심사위원들이 서로 눈빛을 주고받는다…","The committee exchanges glances...")}</span>`;
  if(f.k==="miss")return `<span class="no">${L("질문과 조금 엇나간 답","Slightly off the question")}</span> ${jd.e} +${f.g}`;
  if(f.k==="weak")return `<span class="ok">${L("일단 시간을 벌었다","Bought a little time")}</span> ${jd.e} +${f.g}`;
  return `<span class="ok">${f.quick?L("즉답! 정확히 짚었다","Instant and spot on!"):L("정확히 짚었다","Spot on")}</span> ${jd.e} +${f.g}${st.combo>=3?" 🔥":""}`;}
function fbRace(st){const f=st.fb;if(!f||st.fbT<=0)return "";return f.k==="got"?`<span class="ok">${L("담았다!","Added!")}</span> ${E(f.n)}`:f.k==="wrong"?`<span class="no">${L("앗, 원하던 과목이 아니다 (1초 손해)","Oops, not the one you wanted (lost 1 second)")}</span>`:f.k==="lag"?`<span class="no">${L("서버가 멈췄다…","The server froze...")}</span>`:f.k==="have"?L("이미 담은 과목","Already added"):`<span class="no">${L("마감","Full")}</span>`;}
function dejawaUse(){const st=OV&&OV.st;if(!st||st.kind!=="defense")return;if(useDejawa(st)){bagTake(OV.djId||"dejawa");try{G.toast(L("🥤 데자와 한 모금. 확신 +25","🥤 A sip of Dejawa. Confidence +25"));}catch(_){}paint(true);}}
function loop(){if(!OV)return;const now=performance.now();const dt=Math.min(0.1,(now-OV.t)/1000);OV.t=now;const st=OV.st;
  if(OV.mode==="play"&&st){step(st,dt);if(st.over){finish();return;}paint(false);}OV.raf=requestAnimationFrame(loop);}

/* ───────── 시작 화면, 준비 ───────── */
function ctxBase(){return {talk:T(()=>W.Grow.lv("talk"),0)||0,study:T(()=>W.Grow.lv("study"),0)||0,paper:+(R.s.paper||0),sk:{talk:T(()=>W.Grow.lv("talk"),0)||0,study:T(()=>W.Grow.lv("study"),0)||0}};}
function open(id,b){const sc=typeof id==="string"?byId(id):id;if(!sc||!DATA){if(!DATA)loadData();try{G.toast(L("학사 자료를 불러오는 중","Loading campus affairs data"));}catch(_){}return false;}
  const av=avail(sc,b);if(!av.ok){try{G.toast(sc.n+"\n"+av.why);}catch(_){}return false;}
  try{G.closeCard();}catch(_){}ovOpen();OV.sc=sc;OV.b=b;intro();OV.raf=requestAnimationFrame(loop);return true;}
function intro(){const sc=OV.sc;OV.mode="intro";OV.prep=new Set();OV.opt={};const first=D.day[sc.id]!==today();
  let h=head(sc.e+" "+sc.n,sc.at==="phone"?AT.phone.n():AT[sc.at].n());h+=`<p>${E(sc.d)}</p>`;
  if(sc.kind==="talk"){const g=sc.g;h+=`<p class="note">${sc.foes.map(f=>f.e+" "+E(f.n)).join(", ")}</p><p class="note">${L("상대의 게이지를 채우면 좋은 결과. 무례한 답은 내 게이지를 깎는다. 빨리 고르면 즉답 보너스.","Fill their gauge for a good result. Rude answers drain yours. Answer fast for a bonus.")} <span>(${E(g.foe)}, ${E(g.self)})</span></p>`;
    if(sc.prep&&sc.prep.length)h+=`<h4 style="margin:8px 0 2px">${L("준비하기 (게임 시간이 흐른다)","Prepare (game time passes)")}</h4><div class="acPrep">${sc.prep.map(p=>`<button type="button" class="acCard" data-ac="prep" data-id="${E(p.id)}"><b>${E(p.n)}</b> <span class="note">${p.min}${L("분","min")}</span><br><span class="note">${E(p.d)}</span></button>`).join("")}</div>`;}
  else if(sc.kind==="defense"){const env=envNow();const real=defenseReal(env);const cond=D.def.cond;const retake=!!(cond&&cond.day<today());
    const practice=retake?false:(!real||!!D.def.real[today()]||!!D.def.phd);OV.opt={practice,retake,phd:retake?!!cond.phd:!!D.def.ms};
    h+=`<p class="note">${L("석사 심사위원 3명, 석사를 통과하면 박사 심사위원 5명. 모든 심사위원 납득 60 이상이면 통과.","3 examiners for a master's, 5 for a PhD after passing the master's. Pass when every examiner reaches 60.")}</p>`;
    h+=`<p><b>${retake?L("재심 (수정 후 다시 보기)","Re-review (after revisions)"):real?L("진짜 심사 기간 (학기말)","Real defense period (end of term)"):L("지금은 모의 디펜스 (진짜 심사는 기말고사, 방학 주간)","Mock defense for now (the real one is in finals and break weeks)")}</b></p>`;
    if(D.def.ms&&practice)h+=`<div class="acRow"><button type="button" class="acBtn${OV.opt.phd?"":" alt"}" data-ac="lv" data-v="1">🎓 ${L("박사 디펜스 (5명)","PhD defense (5)")}</button><button type="button" class="acBtn${OV.opt.phd?" alt":""}" data-ac="lv" data-v="0">📘 ${L("석사 디펜스 (3명)","Master's defense (3)")}</button></div>`;
    const dj=bagHas("dejawa")+bagHas("dejawa_big");h+=`<p class="note">${L("논문 진척","Thesis progress")} <b>${Math.round(R.s.paper||0)}%</b>, ${L("공부 솜씨","Study skill")} <b>${T(()=>W.Grow.lv("study"),0)}</b>, ${L("가방 속 데자와","Dejawa in bag")} <b>${dj}</b></p>`;
    h+=`<h4 style="margin:8px 0 2px">${L("준비하기 (게임 시간이 흐른다)","Prepare (game time passes)")}</h4><div class="acPrep">${DATA.defPrep.map(p=>`<button type="button" class="acCard" data-ac="prep" data-id="${E(p.id)}"><b>${E(p.n)}</b> <span class="note">${p.min}${L("분","min")}</span><br><span class="note">${E(p.d)}</span></button>`).join("")}</div>`;}
  else if(sc.kind==="judge")h+=`<p class="note">${L("주제마다 질문 하나를 고르고 학생의 답을 듣는다. 마지막에 들은 답에 맞게 결과를 정한다.","Pick one question per topic and listen. At the end, decide based on what you heard.")}</p>`;
  else h+=`<p class="note">${L("30초. 빈자리는 잠깐만 열린다. 엉뚱한 과목을 누르면 1초 손해.","30 seconds. Seats open only briefly. Tapping the wrong course costs a second.")}</p>`;
  const best=D.best[sc.id];if(best)h+=`<p class="note">${L("내 최고 기록","My best")} <b>${best}</b></p>`;
  if(!first)h+=`<p class="note">${L("오늘은 이미 보상을 받았다. 다시 하면 경험치만 조금.","Already rewarded today. Replays give a little XP only.")}</p>`;
  h+=`<div class="acRow"><button type="button" class="acBtn go" data-ac="go">▶ ${L("시작","Start")}</button><button type="button" class="acBtn alt" data-ac="x">${L("나중에","Later")}</button></div>`;
  OV.box.innerHTML=h;OV.act={go:start,prep:b=>doPrep(b),lv:b=>{OV.opt.phd=b.dataset.v==="1";intro2();}};wire();markPrep();}
function intro2(){const p=OV.prep,o=OV.opt;intro();OV.prep=p;OV.opt=Object.assign(OV.opt,{phd:o.phd});
  for(const b of OV.box.querySelectorAll('[data-ac="lv"]'))b.classList.toggle("alt",(b.dataset.v==="1")!==!!o.phd);markPrep();}
function markPrep(){for(const b of OV.box.querySelectorAll('[data-ac="prep"]'))if(OV.prep.has(b.dataset.id)){b.classList.add("done");b.disabled=true;}}
function doPrep(b){const id=b.dataset.id;if(OV.prep.has(id))return;const list=OV.sc.kind==="defense"?DATA.defPrep:OV.sc.prep||[];const p=list.find(x=>x.id===id);if(!p)return;
  OV.prep.add(id);try{G.skipMinutes(p.min);}catch(_){}if(p.st)T(()=>A.st(p.st));markPrep();}
function start(){cancelAnimationFrame(OV.raf);OV.raf=requestAnimationFrame(loop);const sc=OV.sc;const c=ctxBase();c.prep=[...OV.prep];let st;
  if(sc.kind==="talk")st=mkTalk(sc,c);
  else if(sc.kind==="defense"){OV.djId=bagHas("dejawa")?"dejawa":"dejawa_big";st=mkDefense(Object.assign(c,{phd:OV.opt.phd,practice:OV.opt.practice,retake:OV.opt.retake,dejawa:Math.min(2,bagHas("dejawa")+bagHas("dejawa_big"))}));}
  else if(sc.kind==="judge")st=mkJudge({});
  else st=mkRace({names:T(()=>G.P.tt.map(x=>x.name),[]).slice(0,3)});
  OV.st=st;OV.mode="play";OV.rev=-1;OV.t=performance.now();paint(true);}

/* ───────── 결과 ───────── */
const JUDGE_END=()=>[{n:L("학생을 키우는 심사위원","A committee member who helps students grow"),d:L("심사가 끝나고 학생이 찾아왔다. \"질문 덕분에 다음 연구가 보였어요.\"","Afterward the student finds you: \"Your questions showed me my next project.\""),fx:{xp:55,rep:2,title:L("학생을 키우는 심사위원","Mentor on the Committee")}},
  {n:L("무난한 심사","A routine review"),d:L("큰 탈 없이 심사가 끝났다.","The review ended without trouble."),fx:{xp:30}},
  {n:L("아쉬운 심사","A regrettable review"),d:L("학생 얼굴이 굳은 채 끝났다. 다음엔 키우는 질문부터 해 보자.","The student left looking tense. Next time, start with growth questions."),fx:{xp:10}}];
const RACE_END=()=>[{n:L("정정 성공, 시간표 완성","Add/drop success, timetable complete"),d:L("세 과목 모두 담았다. 친구 단톡방에 캡처를 올렸다.","All three courses added. You post a screenshot to the group chat."),fx:{xp:40,gpa:0.02,title:L("정정의 달인","Add/Drop Master")}},
  {n:L("절반의 성공","Half a success"),d:L("몇 과목은 담았다. 나머지는 다음 학기에.","You got some. The rest can wait for next term."),fx:{xp:22}},
  {n:L("다음 정정 기간에","Next add/drop period"),d:L("새로고침만 백 번 했다.","You refreshed a hundred times."),fx:{xp:6}}];
function finish(){const sc=OV.sc,st=OV.st;OV.mode="result";const first=D.day[sc.id]!==today();let title="",desc="",fx=null,extra="",kind="acad_"+sc.id,score=0,good=false;
  if(st.kind==="talk"){const e=st.result.end;title=e.n;desc=e.d;fx=e.fx;score=st.result.score;good=st.result.best;
    extra=`<p class="note">${E(sc.g.foe)} <b>${st.result.pct}%</b></p>`;if(sc.id==="claim")kind="claim_best";}
  else if(st.kind==="judge"){const e=JUDGE_END()[st.result.k];title=e.n;desc=e.d;fx=e.fx;score=st.result.score;good=st.result.best;kind="judge_best";D.judge++;
    const qn={strong:L("탄탄했다","solid"),ok:L("괜찮지만 빈틈이 있었다","decent with gaps"),shaky:L("아직 덜 여물었다","not ready yet")}[st.quality];
    extra=`<p class="note"><span>${L("학생의 실제 준비 상태:","The student's real readiness:")}</span> <b>${qn}</b></p><p class="note">${st.fair>=30?L("결과를 공정하게 정했다.","You decided fairly."):st.fair>0?L("결과가 조금 엇나갔다.","Your verdict was a little off."):L("결과가 많이 엇나갔다.","Your verdict was way off.")}</p>`;}
  else if(st.kind==="race"){const e=RACE_END()[st.result.k];title=e.n;desc=e.d;fx=e.fx;score=st.result.score;good=st.result.best;kind="enroll_best";
    extra=`<p class="note">${L("담은 과목","Courses added")} <b>${st.got}</b>/3</p>`;}
  else{const r=st.result;const e=DATA.defEnds.find(x=>x.k===r.v);title=e.n;desc=e.d;score=r.score;good=r.v==="pass";
    extra=`<p class="note">${L("평균 납득","Average persuasion")} <b>${r.avg}</b>, ${L("가장 낮은 심사위원","Lowest examiner")} <b>${r.min}</b>, ${L("남은 확신","Confidence left")} <b>${Math.round(st.conf)}</b></p>`;
    if(st.practice){extra+=`<p class="note">${L("모의 디펜스라 학위와는 상관없다.","This was a mock defense, so it doesn't count toward a degree.")}</p>`;fx={xp:r.v==="pass"?35:r.v==="cond"?22:10,skill:{talk:4}};kind="defense_practice";}
    else{kind="defense_best";D.def.tries++;D.def.real[today()]=1;
      if(r.v==="pass"){D.def.cond=null;const wasMs=D.def.ms;if(st.phd){D.def.phd=1;fx={xp:250,paper:0,mental:20,item:"oldpage",n:2,skill:{talk:15,study:10},title:L("박사 학위 취득","Doctorate Earned"),flag:"acad_defense"};}
        else{D.def.ms=1;fx={xp:160,mental:15,item:"oldpage",skill:{talk:10,study:6},title:L("석사 학위 취득","Master's Degree Earned"),flag:"acad_defense"};}
        if(!wasMs&&!st.phd)extra+=`<p class="note">${L("다음 학기말에는 박사 디펜스(심사위원 5명)에 도전할 수 있다.","Next end of term, you can try the PhD defense (5 examiners).")}</p>`;
        if(st.phd)extra+=`<p class="note">${L("박사 심사 통과: 1차 전직을 했다면 Lv 20 전에도 진로 전직(교수 임용)을 할 수 있다.","PhD passed: after your first job advancement, you can take the professor career path before Lv 20.")}</p>`;}
      else if(r.v==="cond"){D.def.cond={phd:st.phd,day:today()};fx={xp:70,mental:-5,skill:{talk:6}};}
      else{D.def.cond=null;fx={xp:30,mental:-10,item:null};}}}
  const rows=fx?applyFx(fx,sc,first||(st.kind==="defense"&&!st.practice)):[];
  D.day[sc.id]=today();D.plays[sc.id]=(D.plays[sc.id]||0)+1;if(good)D.wins[sc.id]=(D.wins[sc.id]||0)+1;const nb=score>(D.best[sc.id]||0);if(nb)D.best[sc.id]=score;save();
  report(kind,score,"high");if(kind!=="acad_"+sc.id)report("acad_"+sc.id,score,"high");
  try{if(good&&W.__audio)W.__audio.play("badge");}catch(_){}
  let h=head(sc.e+" "+sc.n,"");h+=`<div class="acRes"><h3>${E(title)}</h3><p>${E(desc)}</p>${extra}<p class="note">${L("점수","Score")} <b>${score}</b>${nb?" 🎉 "+L("새 기록!","New record!"):""}</p>${rows.length?`<ul class="rw">${rows.join("")}</ul>`:""}</div>`;
  const pc=T(()=>W.Peak.CAREER.find(c=>c.from===R.role&&W.Peak.careerOk(c)),null);
  h+=`<div class="acRow"><button type="button" class="acBtn go" data-ac="x">${L("닫기","Close")}</button><button type="button" class="acBtn alt" data-ac="again">↻ ${L("다시 하기","Play again")}</button>${good&&pc&&careerPass(pc.to)?`<button type="button" class="acBtn" data-ac="career">🛤️ ${E(pc.n)}</button>`:""}</div>`;
  OV.box.innerHTML=h;OV.act={again:()=>{OV.st=null;intro();},career:()=>{const c=pc;ovClose();T(()=>W.Peak.career(c));}};wire();}

/* ───────── 고르는 카드, 수첩 ───────── */
function row(sc,b){const av=avail(sc,b);const best=D.best[sc.id];return `${av.ok?"✅":"⏳"} ${sc.e} <b>${E(sc.n)}</b>${best?` <span class="note">(${L("최고","best")} ${best})</span>`:""}<br><span class="note"><span>📍 ${E(AT[sc.at].n())}</span> <span>🕒 ${E(sc.id==="defense"?L("언제든 (학기말엔 진짜 심사)","any time (real defense at end of term)"):whenText(sc.when))}</span>${av.ok?"":` <span>⏳ ${E(av.why)}</span>`}</span>`;}
function chooser(b){const list=scenesFor(R.role).filter(s=>s.at!=="phone"&&T(()=>AT[s.at].ok(b),false));if(!list.length)return;
  G.cardOpen("🎓 "+L("학사 일","Campus affairs"),b.name||"",`<p class="note">${L("이 건물에서 할 수 있는 학사 일","Campus affairs you can do in this building")}</p><p>${list.map(s=>row(s,b)).join("<br>")}</p>`);
  for(const s of list){const av=avail(s,b);if(av.ok)G.act(s.e+" "+s.n,()=>open(s,b),true);}G.act(L("학사 수첩","Campus affairs notebook"),hub);G.act(L("닫기","Close"),G.closeCard);}
function hub(){if(!R||!R.started)return;const list=scenesFor(R.role);
  const d=D.def;const deg=R.role==="grad"?`<p class="note">🎓 ${d.phd?L("박사 학위 (게임 속)","PhD (in game)"):d.ms?L("석사 학위 (게임 속)","Master's (in game)"):L("학위 과정 중","Degree in progress")}</p>${d.cond?`<p class="note">⚠️ ${L("조건부 통과, 재심 대기","conditional pass, awaiting re-review")}</p>`:""}`:"";
  G.cardOpen("🎓 "+L("학사 수첩","Campus affairs notebook"),L("대학에서 일어나는 여러 만남, 장면마다 시간과 장소가 있다","Encounters around the university, each with its own time and place"),
    `${deg}<p>${list.length?list.map(s=>row(s)).join("<br>"):L("이 신분은 학사 일이 없다. 새내기, 대학원생, 교수, 교직원으로 해 보자.","No campus affairs for this role. Try freshman, grad student, professor or staff.")}</p><p class="note">${L("휴대폰 장면은 여기서 바로, 나머지는 그 건물 카드의 🎓 버튼에서.","Phone scenes start here, others from the 🎓 button on that building's card.")}</p>`);
  for(const s of list)if(s.at==="phone"&&avail(s).ok)G.act(s.e+" "+s.n,()=>open(s),true);G.act(L("닫기","Close"),G.closeCard);}

/* ───────── 붙이기 ───────── */
function navItems(){if(!R||!R.started||!DATA)return [];const out=[];const env=envNow();const t=today();const b0=(G.LECTS||[])[0];const lab=R.lab||(G.LABS||[])[0];
  if(R.role==="grad"&&lab&&(defenseReal(env)||(D.def.cond&&D.def.cond.day<t))&&!D.def.real[t]&&!(D.def.phd))out.push({id:"acad:defense:"+Math.floor(t/7),title:"🎓 "+L("학위논문 디펜스","Thesis defense"),sub:AT.lab.n(),kind:"main",b:lab,inside:true,reward:90});
  if(STU.includes(R.role)&&gradeOk(env)&&D.day.claim!==t&&b0)out.push({id:"acad:claim:"+t,title:"📄 "+L("성적 이의 신청","Grade appeal"),sub:AT.lect.n(),kind:"side",b:b0,inside:true,reward:40});
  if(R.role==="prof"&&whenOk({cal:["exam2","vac"]},env)&&D.day.judge!==t&&lab)out.push({id:"acad:judge:"+t,title:"🧑‍⚖️ "+L("학위논문 심사위원","Thesis committee member"),sub:AT.lab.n(),kind:"side",b:lab,inside:true,reward:45});
  return out;}
function boot(){X=W.RPGX;G=W.__g;if(!X||!G||!W.RPG||!W.RPG._||!G.cardOpen){setTimeout(boot,300);return;}A=W.RPG._;R=W.__rpg;load();
  const bb=X.bcard;X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started&&DATA){const list=scenesFor(R.role).filter(s=>s.at!=="phone"&&T(()=>AT[s.at].ok(b),false));
    if(list.length)G.act(fill(L("🎓 학사 일 ({#}/{#})","🎓 Campus affairs ({#}/{#})"),list.filter(s=>avail(s,b).ok).length,list.length),()=>chooser(b));}}catch(e){console.warn("Academia bcard",e);}return r;};
  try{W.RPGSave&&W.RPGSave.register("academia",{collect:()=>JSON.parse(JSON.stringify(D)),apply:o=>{applyS(o);save();}});}catch(_){}
  try{W.QuestNav&&W.QuestNav.register(()=>navItems(),L("학사 상호작용","Campus affairs"));}catch(_){}
  try{const MG=W.MiniGames;if(MG&&MG.register){MG.register({id:"acad_defense",icon:"🎓",name:L("학위논문 디펜스 (대학원생)","Thesis defense (grad student)"),where:L("연구동 건물 카드의 🎓 학사 일","🎓 Campus affairs on a research building card"),best:()=>D.best.defense?String(D.best.defense):""});
    MG.register({id:"acad_enroll",icon:"⏱️",name:L("수강신청 정정 레이스 (학생)","Add/drop race (students)"),where:L("게임 메뉴의 🎓 학사 수첩, 개강과 박람회 주간","🎓 Campus affairs notebook in the game menu, first two weeks of term"),best:()=>D.best.enroll?String(D.best.enroll):""});}}catch(_){}
  addMenu();console.log("[Academia] ready");}
function addMenu(){const GM=W.GameMenu;if(!GM||!GM.render||!GM.render.char){setTimeout(addMenu,800);return;}if(GM._acad)return;GM._acad=true;const c0=GM.render.char;
  GM.render.char=body=>{c0(body);try{if(!R||!R.started)return;const d=document.createElement("div");d.className="gm-sec";d.innerHTML=`<h3>${L("학사 수첩","Campus affairs notebook")}</h3>`;
    const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-acad";b.innerHTML=`🎓 ${L("학사 수첩","Campus affairs notebook")} <small>${L("디펜스, 이의 신청, 면담, 면접, 창구 응대","Defenses, appeals, meetings, interviews, counter duty")}</small>`;
    b.onclick=()=>{try{GM.close();}catch(_){}hub();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("Academia menu",e);}};}
let dataReq=null;
function loadData(){if(typeof fetch!=="function"||dataReq||DATA)return;dataReq=fetch("academia.json").then(r=>r.json()).then(j=>{setData(j);}).catch(e=>{dataReq=null;console.warn("Academia data",e);});}
function setData(j){DATA=W.I18N&&W.I18N.data?W.I18N.data(j):j;CACHE=null;}

W.Academia={get D(){return D;},get data(){return DATA;},scenes,scenesFor,avail,open,hub,chooser,mkTalk,mkDefense,mkJudge,mkRace,choose,step,useDejawa,whenOk,whenText,gradeOk,careerPass,applyFx,
  _setData:setData,_rng:f=>{rnd=f||Math.random;},_ov:()=>OV,_close:()=>ovClose(),_reset:()=>{D=D0();save();}};
/* 학사 자료(110KB)는 첫 화면 뒤 쉬는 틈에 받는다. 받기 전에 열면 "불러오는 중" 안내 */
if(typeof document!=="undefined"&&document.createElement){const idle=W.requestIdleCallback?f=>W.requestIdleCallback(f,{timeout:9000}):f=>setTimeout(f,3500);setTimeout(()=>idle(loadData),2000);boot();}
})();
