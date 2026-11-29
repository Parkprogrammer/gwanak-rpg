/* 관악 RPG 통합 스킬트리 (rpg-tree.js) — window.Tree
   사용자 "스킬트리도 업데이트 하고 게임의 깊이를 높여". 특성(rpg.js PERKS), 솜씨(rpg-grow), 전직(rpg-peak)을 한 화면에 묶는다.
   - 공통 트리 5갈래(📖 공부, 💪 몸, 🔧 손재주, 💬 말솜씨, 🧭 길눈) 갈래마다 16노드: 뿌리 하나에서 둘로 갈라졌다 셋이 되고 다시 모여 마지막 노드로.
     선행 노드(여럿 중 하나면 되는 곳도 있다)와 레벨 조건(줄마다 Lv 1, 4, 8, 12, 18, 24, 30, 40).
   - 직업 트리: 지금 신분증의 전직 갈래에 1차, 2차, 3차 전직마다 4노드(기본기, 비기, 요령, 숙련). 전직해야 열린다.
   - 노드 종류: 상시(공부 인정, 체력 아끼기, 알바 수입, 사건 운, 경험치, 논문, 오르막: rpg-peak의 bon에 더함), 능력치(RPGX._.stat에 더함),
     전투 기술(보스전, 던전, 고난도 지역의 rpg-deep 전투와 몬스터 겨루기(wild.js)에서 MP(vitals.js)를 쓴다. 한 전투에 한 번 제한은 vitals.js가 없을 때만),
     생활 기술(사건 카드에 새 선택지).
   - 포인트: (가진 신분증 최고 Lv − 1) + 솜씨 단계 합 + 명성 등급. 초기화는 50,000원 + 쓴 점수당 3,000원.
   - 화면: 기존 카드 안에 SVG 노드 그래프. 노드를 누르면(터치 포함) 아래에 설명과 '배우기'. 탭: 다섯 갈래, 직업, 특성과 기존 전투 기술.
   - 버튼: HUD.register("tree"), 역할 카드의 '🌳 스킬트리'. 저장 RPGSave.register("tree"). 돈은 Cheat.need/cost.
   몬스터 겨루기(wild.js)에는 배운 전투 기술 중 비싼 셋이 버튼(키 6~8)으로 나온다.
   API: window.Tree = {T, NODES, open(tab), learn(id), can(id), points(), reset(), rank(id), jobNodes(), acts() → 배운 전투 기술 노드(비싼 순)} */
(function(){
"use strict";
if(window.Tree)return;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
let G=null,A=null,R=null,X=null,PK=null;
const STN={INT:"지능",STA:"체력",CHA:"매력",LUK:"운"};
const PKN={study:"공부 인정",sta:"체력 아끼기",gig:"알바 수입",luck:"사건 운",xp:"경험치",paper:"논문 진척",climb:"오르막 기록"};
const ROWLV=[1,4,8,12,18,24,30,40];
/* 갈래 틀: [줄, 칸, 선행(any)] */
const TPL=[[0,1,[]],[1,0,[0]],[1,2,[0]],[2,0,[1]],[2,1,[1,2]],[2,2,[2]],[3,0,[3]],[3,1,[4]],[3,2,[5]],[4,0,[6]],[4,1,[7]],[4,2,[8]],[5,0,[9,10]],[5,2,[10,11]],[6,1,[12,13]],[7,1,[14]]];
const st=(k,v)=>({t:"st",k,v}),p=(k,v)=>({t:"p",k,v}),ev=id=>({t:"ev",id}),act=(cost,o)=>({t:"act",cost,...o});
const sv=k=>T_(()=>X._.stat(k),0);
/* 갈래마다 16개: [이름, 효과, 최대 단계] */
const BR={
 study:{n:"공부",e:"📖",nodes:[["예습 습관",p("study",0.03),3],["노트 정리",st("INT",1),3],["질문하는 버릇",ev("prof_hall"),1],["논리 폭격 II",act(15,{dmg:()=>sv("INT")*5,d:"지능×5 피해"}),1],
  ["도서관 지박령",p("study",0.04),3],["벼락치기 요령",p("xp",0.01),3],["반박의 기술",act(14,{dmg:()=>sv("INT")*3,fx:{vuln:2},d:"지능×3 피해, 2턴 흔들림"}),1],["집중의 방",st("INT",1),2],
  ["시험 운",p("luck",0.01),3],["증명 끝",act(28,{dmg:()=>sv("INT")*8,d:"지능×8 피해"}),1],["논문 감각",p("paper",0.05),3],["장학생의 여유",p("gig",0.02),2],
  ["학점의 신",st("INT",2),1],["통찰의 순간",p("xp",0.02),2],["연구의 길",p("study",0.06),2],["관악의 두뇌",act(40,{dmg:()=>sv("INT")*12,d:"지능×12 피해"}),1]]},
 body:{n:"몸",e:"💪",nodes:[["계단 체질",p("sta",0.02),3],["아침 조깅",st("STA",1),3],["공대 언덕 정복",p("climb",0.05),3],["어깨치기",act(14,{dmg:()=>sv("STA")*5,d:"체력 능력치×5 피해"}),1],
  ["지치지 않는 다리",p("sta",0.03),3],["언덕 요령",p("climb",0.05),2],["버티기",act(16,{heal:30,d:"체력 30 회복"}),1],["근지구력",st("STA",1),2],
  ["등산 호흡",p("sta",0.02),2],["돌진",act(26,{dmg:()=>sv("STA")*8,d:"체력 능력치×8 피해"}),1],["강철 허벅지",st("STA",2),1],["땀의 보상",p("gig",0.03),2],
  ["회복의 달인",act(25,{heal:50,d:"체력 50 회복"}),1],["마라톤 심장",p("sta",0.04),2],["관악 철인",p("climb",0.1),2],["불굴",act(30,{heal:20,fx:{power:3},d:"체력 20 회복, 다음 3번 공격 1.5배"}),1]]},
 hand:{n:"손재주",e:"🔧",nodes:[["손끝 감각",p("gig",0.03),3],["공구 다루기",st("INT",1),2],["응급 처치",act(12,{heal:25,d:"체력 25 회복"}),1],["랜선 마법",ev("wifi"),1],
  ["알바 요령",p("gig",0.04),3],["재료 눈썰미",st("LUK",1),2],["즉석 장치",act(16,{dmg:()=>sv("INT")*3,fx:{stun:1},d:"지능×3 피해, 1턴 기절"}),1],["실험 손놀림",p("paper",0.04),2],
  ["정리 정돈",p("study",0.02),2],["만능 수리",act(12,{fx:{weak:3},d:"상대 공격 30% 약화 3턴"}),1],["장인의 손",p("gig",0.05),2],["행운의 공구함",p("luck",0.015),2],
  ["기계 해부",act(26,{dmg:()=>sv("INT")*7+sv("LUK")*3,d:"지능×7+운×3 피해"}),1],["손재주 정점",st("INT",2),1],["작업 효율",p("xp",0.015),2],["관악의 장인",p("gig",0.1),1]]},
 talk:{n:"말솜씨",e:"💬",nodes:[["인사성 II",st("CHA",1),3],["맞장구",p("luck",0.01),2],["다정한 목소리",ev("cheese"),1],["설득 II",act(12,{fx:{vuln:2},d:"상대가 받는 피해 +40% 2턴"}),1],
  ["학식 수다",p("luck",0.01),3],["수소문",ev("idcard"),1],["분위기 메이커",act(16,{heal:20,fx:{weak:2},d:"체력 20 회복, 상대 약화 2턴"}),1],["말빨",st("CHA",1),2],
  ["단톡방 관리",p("xp",0.01),3],["폭풍 질문 II",act(26,{dmg:()=>sv("CHA")*6,fx:{stun:1},d:"매력×6 피해, 1턴 기절"}),1],["사람 복",p("luck",0.015),2],["협상가",p("gig",0.03),2],
  ["연설",act(30,{dmg:()=>sv("CHA")*9,d:"매력×9 피해"}),1],["카리스마",st("CHA",2),1],["관악 인싸",p("xp",0.02),2],["관악의 목소리",act(35,{fx:{stun:2,vuln:2},d:"2턴 기절, 2턴 흔들림"}),1]]},
 nav:{n:"길눈",e:"🧭",nodes:[["길눈 트기",p("sta",0.02),3],["지도 암기",st("LUK",1),3],["지하 통로",ev("shower"),1],["숨은 지름길",p("climb",0.04),3],
  ["동 번호 박사",p("luck",0.01),3],["기습",act(14,{dmg:()=>sv("LUK")*5,hits:2,d:"운×5 피해 두 번"}),1],["탐험가의 감",p("xp",0.01),3],["행운의 발걸음",st("LUK",1),2],
  ["배달 동선",p("gig",0.03),2],["길 잃게 하기",act(20,{fx:{stun:2},d:"상대 2턴 기절"}),1],["야간 산행",p("sta",0.03),2],["별 보는 법",p("luck",0.015),2],
  ["급소 찌르기",act(26,{dmg:()=>sv("LUK")*9,d:"운×9 피해"}),1],["관악 지도 장인",st("LUK",2),1],["순례자",p("climb",0.08),2],["관악의 바람",act(36,{dmg:()=>sv("LUK")*6,hits:3,d:"운×6 피해 세 번"}),1]]}};
const BKEYS=Object.keys(BR);
/* 생활 기술: 사건 카드 새 선택지 */
const EVX={
 prof_hall:["📖 논문 한 편 읽고 와서 질문한다",()=>{G.P.gpa=Math.min(4.3,G.P.gpa+0.05);A.xp(15);return "교수님이 그 논문 저자를 안다며 웃으셨다. 학점 +0.05";}],
 wifi:["🔧 벽의 유선 랜 포트를 찾아 꽂는다",()=>{A.xp(15);return "선 하나로 해결. 5분 전에 냈다.";}],
 cheese:["💬 급식소 봉사자에게 고양이 근황을 묻는다",()=>{A.st(10);G.P.rep+=2;A.xp(10);return "이름이 치즈가 아니라 '노랑이'였다. 인맥 +2, 체력 +10";}],
 idcard:["💬 같은 과 단톡방에 수소문해 직접 전해 준다",()=>{G.P.rep+=4;A.xp(20,"선행");return "주인이 음료를 사 들고 찾아왔다. 인맥 +4";}],
 shower:["🧭 지하 연결 통로로 건물 사이를 건넌다",()=>{A.xp(15,"길눈");return "아는 사람만 아는 통로. 우산 없이 도착했다.";}]};

/* ───────── 노드 목록 만들기 ───────── */
const NODES={};
for(const b of BKEYS)BR[b].nodes.forEach((nd,i)=>{const [row,col,req]=TPL[i];const id=b+i;NODES[id]={id,br:b,i,n:nd[0],fx:nd[1],max:nd[2],row,col,req:req.map(j=>b+j),lv:ROWLV[row],cost:row<3?1:row<6?2:3};});
/* 직업 트리: 갈래(전직 1차 id)마다 1~3차 4노드씩 */
function jobNodes(){const P=window.Peak;if(!P||!R||!R.started)return [];const s=P.specOf&&P.specOf();if(!s)return [];const x=P.JOBX[s.id]||{};
  const main=Object.keys(s.cap||{INT:1})[0]||"INT";const keys=[Object.keys(s.p||{})[0]||"luck",Object.keys(x.p2||{})[0]||"luck",Object.keys(x.p3||{})[0]||"luck"];
  const names=[s.n,x.n2||s.n,x.n3||x.n2||s.n];const out=[];
  for(let g=1;g<=3;g++){const nm=names[g-1],k=keys[g-1]==="met"||keys[g-1]==="lect"||keys[g-1]==="desk"||keys[g-1]==="fix"||keys[g-1]==="guide"||keys[g-1]==="prop"?"luck":keys[g-1];
    const base=`j_${s.id}_${g}_`;const ok=()=>g===1?true:g===2?!!P.Z.adv[R.role]:!!P.Z.adv3[R.role];
    const mk=(i,n,fx,max,req,row)=>({id:base+i,br:"job",n,fx,max,req:req.map(r=>base+r),row,col:g-1,lv:[10,25,40][g-1],cost:g,stage:g,need:ok});
    out.push(mk("a",`${nm} 기본기`,p(k,k==="luck"?0.01:0.03),3,[],0),
      mk("b",`${nm} 비기`,act(12+6*g,{dmg:()=>sv(main)*(4+2*g),d:`${STN[main]}×${4+2*g} 피해`}),1,["a"],1),
      mk("c",`${nm} 요령`,g===2?act(10+4*g,{heal:20+10*g,d:`체력 ${20+10*g} 회복`}):p(g===1?"gig":"xp",g===1?0.03:0.02),g===2?1:2,["a"],2),
      mk("d",`${nm} 숙련`,st(main,1),g===3?3:2,["b","c"],3));}
  return out;}
const nodeOf=id=>NODES[id]||jobNodes().find(n=>n.id===id)||null;

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,c:{},j:{},spent:0,resets:0});
let S=fresh();
const jr=()=>R&&R.started?(S.j[R.role]=S.j[R.role]||{}):{};
const rank=id=>{if(NODES[id])return S.c[id]||0;return (R&&R.started&&S.j[R.role]&&S.j[R.role][id])||0;};
const SRC=[];
function points(){const P=window.Peak;const hl=T_(()=>P.hiLv(),R?R.lv:1)||1;const gr=T_(()=>Object.values(window.Grow.Z.sk).reduce((a,s)=>a+(s.l||0),0),0)||0;const rn=T_(()=>P.Z.rn.rank,0)||0;
  let ex=0;for(const f of SRC){try{ex+=Math.max(0,+f()||0);}catch(_){}}
  const earned=Math.max(0,hl-1)+gr+rn+ex;return {earned,spent:S.spent,left:Math.max(0,earned-S.spent),from:{lv:Math.max(0,hl-1),grow:gr,rn,ex}};}
function lvNow(){return Math.max(R?R.lv:1,T_(()=>window.Peak.hiLv(),1)||1);}
function why(id){const n=nodeOf(id);if(!n)return "없는 노드";const r=rank(id);if(r>=n.max)return "다 배웠어요";if(n.need&&!n.need())return `${n.stage}차 전직을 하면 열려요`;
  if(lvNow()<n.lv)return `Lv ${n.lv}부터`;if(n.req.length&&!n.req.some(q=>rank(q)>0))return "앞 노드를 먼저 (이어진 것 중 하나)";if(points().left<n.cost)return `점수 ${n.cost} 필요`;return "";}
const can=id=>!why(id);
function learn(id){if(!can(id))return false;const n=nodeOf(id);S.spent+=n.cost;if(NODES[id])S.c[id]=(S.c[id]||0)+1;else jr()[id]=(jr()[id]||0)+1;
  if(n.fx.t==="act")installActs();bonC=null;try{A.renderUI();}catch(_){}G.toast(`🌳 ${n.n}${n.max>1?` ${rank(id)}단계`:""}`);return true;}
const RESET_BASE=50000,RESET_PER=3000;
const resetCost=()=>RESET_BASE+RESET_PER*S.spent;
function reset(){const c=resetCost();const P=G.P;if(!S.spent)return false;if(P.pay<T_(()=>Cheat.need(c),c)){G.toast("초기화 비용 "+c.toLocaleString()+"원이 필요해요");return false;}
  P.pay-=T_(()=>Cheat.cost(c),c);S.c={};S.j={};S.spent=0;S.resets++;installActs();bonC=null;G.toast("🌳 스킬트리를 초기화했어요");return true;}

/* ───────── 효과 ───────── */
let bonC=null;
function learnedAll(){const out=[];for(const id in S.c)if(S.c[id]>0&&NODES[id])out.push([NODES[id],S.c[id]]);if(R&&R.started){const jn=jobNodes();const m=S.j[R.role]||{};for(const n of jn)if(m[n.id]>0&&(!n.need||n.need()))out.push([n,m[n.id]]);}return out;}
function bon(k){if(!bonC||performance.now()-bonC.t>1000){const v={},s={};for(const [n,r] of learnedAll()){if(n.fx.t==="p")v[n.fx.k]=(v[n.fx.k]||0)+n.fx.v*r;if(n.fx.t==="st")s[n.fx.k]=(s[n.fx.k]||0)+n.fx.v*r;}bonC={t:performance.now(),v,s};}return bonC.v[k]||0;}
function statB(k){bon("_");return bonC.s[k]||0;}
/* 전투 기술: rpg-deep SKILLS에 t_ 기술로 넣고, 배운 것만 D.skills에 getter(한 전투에 한 번) */
const used={};const ACTS={};
function actSkill(n){const id="t_"+n.id;if(ACTS[id])return ACTS[id];const f=n.fx;const mark=()=>{used[id]=T_(()=>X._deep.D.battles,0);};
  const sk={id,n:"🌳 "+n.n,d:f.d,branch:"tree",tier:9,req:[],max:1,kind:"active",cost:f.cost,hits:f.hits||1};
  if(f.dmg)Object.defineProperty(sk,"dmg",{enumerable:true,get(){mark();return f.dmg;}});
  if(f.heal)Object.defineProperty(sk,"heal",{enumerable:true,get(){mark();return f.heal;}});
  if(f.fx)Object.defineProperty(sk,"fx",{enumerable:true,get(){mark();return f.fx;}});
  ACTS[id]=sk;return sk;}
function installActs(){const D=T_(()=>X._deep.D,null),L=T_(()=>X._deep.SKILLS,null);if(!D||!L)return;const want=new Set();
  for(const [n] of learnedAll())if(n.fx.t==="act"){const sk=actSkill(n);want.add(sk.id);if(!L.includes(sk))L.push(sk);}
  for(const id of Object.keys(ACTS)){const d=Object.getOwnPropertyDescriptor(D.skills,id);
    if(want.has(id)){if(!d||!d.get||!d.get.__tree){const g=()=>window.Vitals?1:used[id]===T_(()=>X._deep.D.battles,-1)?0:1;g.__tree=1;Object.defineProperty(D.skills,id,{configurable:true,enumerable:true,get:g,set(){}});}}
    else if(d)delete D.skills[id];}
  installActs.obj=D.skills;}
/* 생활 기술: 사건 카드 선택지 */
function hookEvents(){const EV=A.EVENTS||[];for(const e of EV){const x=EVX[e.id];if(!x||e.__tree)continue;e.__tree=1;
  const node=Object.values(NODES).find(n=>n.fx.t==="ev"&&n.fx.id===e.id);if(!node)continue;const d=Object.getOwnPropertyDescriptor(e,"ch")||{value:e.ch};
  const base=()=>d.get?d.get.call(e):d.value;const opt=[x[0],x[1]];
  Object.defineProperty(e,"ch",{configurable:true,get(){const b=base()||[];return rank(node.id)>0?b.concat([opt]):b;},set(v){Object.defineProperty(e,"ch",{value:v,writable:true,configurable:true});}});}}

/* ───────── 화면 ───────── */
let tab="study",sel=null;
const W=300,RH=50;
function svgFor(list,cols){const rows=Math.max(...list.map(n=>n.row))+1;const cw=W/cols;const pos=n=>[cw/2+n.col*cw,26+n.row*RH];
  let h=`<svg class="tree-svg" viewBox="0 0 ${W} ${rows*RH+12}" width="100%" style="max-width:420px;display:block;margin:4px auto;touch-action:manipulation">`;
  for(const n of list){const [x,y]=pos(n);for(const q of n.req){const m=list.find(o=>o.id===q);if(!m)continue;const [x2,y2]=pos(m);h+=`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${rank(q)>0?"#f0b33a":"#5a6270"}" stroke-width="2"/>`;}}
  for(const n of list){const [x,y]=pos(n);const r=rank(n.id),ok=can(n.id),on=r>0;const ic=n.fx.t==="act"?"⚔":n.fx.t==="st"?"✚":n.fx.t==="ev"?"💬":"●";
    h+=`<g data-tn="${n.id}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="17" fill="${on?"#f0b33a":"#1d2430"}" stroke="${sel===n.id?"#fff":ok?"#2ec4b6":on?"#f0b33a":"#555"}" stroke-width="${sel===n.id?3:2}"/>
      <text x="${x}" y="${y+4}" text-anchor="middle" font-size="12" fill="${on?"#1d2430":ok?"#bfeee8":"#8a929e"}">${ic}</text>${n.max>1?`<text x="${x+15}" y="${y-11}" font-size="9" fill="#e8edf2">${r}/${n.max}</text>`:""}</g>`;}
  return h+"</svg>";}
function fxTxt(n){const f=n.fx;if(f.t==="p")return `${PKN[f.k]||f.k} +${f.k==="luck"||f.k==="xp"?(f.v*100).toFixed(1):Math.round(f.v*100)}% (단계마다)`;if(f.t==="st")return `${STN[f.k]} +${f.v} (단계마다)`;
  if(f.t==="act")return window.Vitals?`전투 기술: ${f.d}, MP ${f.cost}. 몬스터 겨루기에서도 쓴다(쿨다운 6초)`:`전투 기술: ${f.d}, 집중력 ${f.cost}, 한 전투에 한 번`;if(f.t==="ev")return `생활 기술: 사건 '${(A.EVENTS.find(e=>e.id===f.id)||{}).t||f.id}'에 새 선택지`;return "";}
function open(t){if(!G||!R||!R.started)return;if(t)tab=t;const pt=points();
  const tabs=[...BKEYS.map(b=>[b,BR[b].e+" "+BR[b].n]),["job","🎖️ 직업"],["etc","특성"]];
  let h=`<div class="tree-tabs" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px">${tabs.map(([k,l])=>`<button type="button" data-tab="${k}" style="padding:3px 7px;${tab===k?"outline:2px solid var(--amber)":""}">${E(l)}</button>`).join("")}</div>
   <p class="note">점수 ${pt.left} (얻은 ${pt.earned}: 레벨 ${pt.from.lv}, 솜씨 ${pt.from.grow}, 명성 ${pt.from.rn}${pt.from.ex?`, 백과 ${pt.from.ex}`:""}, 쓴 ${pt.spent})</p>`;
  let list=null,cols=3;
  if(BKEYS.includes(tab)){list=Object.values(NODES).filter(n=>n.br===tab);h+=`<p class="note">${BR[tab].e} ${BR[tab].n} 갈래: ⚔ 전투 기술, ✚ 능력치, 💬 생활 기술, ● 상시 효과. 테두리가 청록이면 지금 배울 수 있어요.</p>`;}
  else if(tab==="job"){list=jobNodes();if(!list.length)h+=`<p class="note">1차 전직(Lv 10)을 하면 직업 트리가 열려요. 🏔️ 고학년 수첩에서 전직 시험을 보세요.</p>`;else h+=`<p class="note">왼쪽부터 1차, 2차, 3차 전직. 직업 트리는 신분증마다 따로예요.</p>`;}
  else{const perks=[...(R.perks||[])].map(k=>A.PERKS[k]).filter(Boolean);const sk=T_(()=>X._grow?Object.entries(window.Grow.Z.sk).map(([k,s])=>`${window.Grow.SK[k].e} ${window.Grow.SK[k].n} ${s.l}`).join(", "):"","");
    h+=`<h4 style="margin:6px 0 2px">레벨업 특성</h4>${perks.length?`<ul class="note">${perks.map(q=>`<li>${E(q.n)}: ${E(q.d)}</li>`).join("")}</ul>`:`<p class="note">아직 없어요.</p>`}<h4 style="margin:6px 0 2px">솜씨</h4><p class="note">${E(sk)} (솜씨 단계마다 트리 점수 1)</p><p class="note">기존 역할 전투 기술(스킬 포인트)은 아래 버튼에서.</p>`;}
  if(list&&list.length){h+=svgFor(list,cols);const n=sel&&list.find(x=>x.id===sel);
    if(n)h+=`<div class="doc" style="margin-top:4px"><h4>${E(n.n)} ${n.max>1?`${rank(n.id)}/${n.max}`:rank(n.id)?"✅":""}</h4><div><span>${E(fxTxt(n))}</span></div><div class="note"><span>Lv ${n.lv}, 점수 ${n.cost}${why(n.id)?", "+E(why(n.id)):""}</span></div></div>`;
    else h+=`<p class="note">노드를 눌러 보세요.</p>`;}
  G.cardOpen("🌳 스킬트리",`${T_(()=>A.roleOf().icon,"")} Lv ${R.lv}, 점수 ${pt.left}`,h);
  if(list&&sel&&list.some(x=>x.id===sel)&&can(sel))G.act(`배우기: ${nodeOf(sel).n} (점수 ${nodeOf(sel).cost})`,()=>{learn(sel);open();},true);
  if(tab==="etc")G.act("기존 전투 기술 트리",()=>T_(()=>X._deep.skillCard(()=>open("etc"))));
  if(S.spent)G.act(`초기화 (${resetCost().toLocaleString()}원)`,()=>{if(reset())open();});
  G.act("닫기",G.closeCard,!sel);}
document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest("[data-tn],[data-tab],.tree-open");if(!t)return;
  if(t.classList.contains("tree-open")){e.preventDefault();open();return;}if(!t.closest("#cbody"))return;e.preventDefault();
  if(t.dataset.tab){tab=t.dataset.tab;sel=null;open();}else{sel=t.dataset.tn;open();}});

/* ───────── 저장, 붙이기 ───────── */
function collect(){return JSON.parse(JSON.stringify(S));}
function applyS(o){S=fresh();if(o&&o.v===1){for(const id in o.c||{})if(NODES[id])S.c[id]=Math.max(0,Math.min(NODES[id].max,o.c[id]|0));S.j=o.j&&typeof o.j==="object"?o.j:{};S.resets=o.resets|0;
    let sp=0;for(const id in S.c)sp+=NODES[id].cost*S.c[id];for(const r in S.j)for(const id in S.j[r]){const m=/^j_\w+_(\d)_/.exec(id);sp+=(m?+m[1]:1)*(S.j[r][id]|0);}S.spent=sp;}
  bonC=null;setTimeout(installActs,0);}
function boot(){X=window.RPGX;PK=window.Peak;if(!X||!X._deep||!X._peak||!PK||!window.RPG||!window.RPG._||!window.__g||!window.__rpg||!window.RPGSave){setTimeout(boot,120);return;}
  G=window.__g;A=window.RPG._;R=window.__rpg;
  if(X._&&X._.stat&&!X._.stat.__tree){const f=X._.stat;X._.stat=k=>f(k)+(R.started?statB(k):0);X._.stat.__tree=1;}
  PK.addBon(k=>R.started?bon(k):0);
  const base={...X};const chain=(k,fn)=>{X[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+`<p><button type="button" class="tree-open">🌳 스킬트리 (점수 ${points().left})</button></p>`;
  chain("frame",()=>{const now=performance.now();if(now-(boot.t||0)<700)return;boot.t=now;try{const D=X._deep.D;if(installActs.obj!==D.skills||learnedAll().some(([n])=>n.fx.t==="act"&&!(Object.getOwnPropertyDescriptor(D.skills,"t_"+n.id)||{}).get))installActs();}catch(e){}});
  hookEvents();
  try{RPGSave.register("tree",{collect,apply:applyS});}catch(_){}
  const reg=(n)=>{if(window.HUD&&HUD.register){HUD.register("tree",{icon:"🌳",name:"스킬트리",fn:()=>open(),title:"공통, 직업 스킬트리"});return;}if(n<40)setTimeout(()=>reg(n+1),500);};reg(0);
  X._tree=window.Tree;console.log("[Tree] ready");}
window.Tree={addSrc:f=>{if(typeof f==="function")SRC.push(f);},get T(){return S;},acts:()=>learnedAll().filter(([n])=>n.fx.t==="act").map(([n])=>n).sort((a,b)=>b.fx.cost-a.fx.cost),hookEvents:()=>hookEvents(),NODES,BR,open,learn,can,why,points,reset,rank,jobNodes,bon,statB,collect,apply:applyS,installActs};
boot();
})();
