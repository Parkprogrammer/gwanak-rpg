// 몬스터 등장 개선(wild.js) 및 통합 도감 시스템(codex-plus.js) Node 검증: node tests/codexplusnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const wildSrc=rd("wild.js");
const cpSrc=rd("codex-plus.js");
const html=rd("index.html");

ok("index.html data-idle에 codex-plus.js 등록",/data-idle="[^"]*\bcodex-plus\.js\b/.test(html));
ok("wild.js 문법",(()=>{try{new Function(wildSrc);return true;}catch(_){return false;}})());
ok("codex-plus.js 문법",(()=>{try{new Function(cpSrc);return true;}catch(_){return false;}})());

// wild.js 등장 빈도 및 처음부터 도감 오픈 검증
ok("wild.js 등장 빈도 개선(STEP=55, 4단계 빈도, 기본 freq=2, 초기 쿨다운 12초)",
  /STEP=55/.test(wildSrc)&&/PROB=\[0,\.14,\.28,\.48\]/.test(wildSrc)&&/COOL=\[1e9,70,32,14\]/.test(wildSrc)&&/freq:2/.test(wildSrc)&&/performance\.now\(\)\+12000/.test(wildSrc));
ok("wild.js 처음부터 🌿 도감 버튼과 Y 단축키 열림 + searchHere/setLure/ptOf 공개",
  /function addBtn\(\)\{if\(\$\("wl-btn"\)\)return;/.test(wildSrc)&&/searchHere,setLure,getLure,ptOf/.test(wildSrc));

// codex-plus.js VM 실행 검증
const cards=[],toasts=[],entries=[];
const fakeNode=(tag)=>({
  tagName:(tag||"div").toUpperCase(),className:"",id:"",textContent:"",innerHTML:"",dataset:{},style:{},children:[],hidden:false,
  classList:{toggle(){},add(){},remove(){}},
  appendChild(x){this.children.push(x);return x;},
  prepend(x){this.children.unshift(x);},
  before(){},after(){},remove(){},
  querySelector(){return null;},
  querySelectorAll:()=>[]
});
const doc={
  head:fakeNode("head"),body:fakeNode("body"),
  getElementById:id=>id==="cp-css"?null:fakeNode("div"),
  createElement:tag=>fakeNode(tag)
};
let lured=null,searched=0;
const Wild={
  S:{reg:{kick:1,team:1,hill:1,monday:1,retake:1},seen:{kick:2,team:1,hill:1,monday:1,retake:1},shiny:{},freq:2},
  WILD:Array.from({length:87},(_,i)=>({id:"w"+i,n:"몬"+i,hint:"캠퍼스"})),
  BY:{kick:{id:"kick",n:"방치된 킥보드",hint:"길가"},hill:{id:"hill",n:"공대 오르막",hint:"301동"}},
  CLUE:{kick:"길가"},
  here:()=>[{id:"kick",n:"방치된 킥보드"}],
  openDex:()=>{},closeDex:()=>{},
  setLure:(id,sec)=>{lured={id,until:Date.now()+sec*1000};return true;},
  getLure:()=>lured,
  searchHere:()=>{searched++;return {w:{id:"kick"}};},
  ptOf:()=>[100,200]
};
const G={cardOpen:(t,s,h)=>cards.push({t,s,h}),act:()=>{},closeCard:()=>{},walkTo:()=>{}};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,snd:()=>{},toast:m=>toasts.push(m),
  store:(_,f)=>({S:f(),save(){}}),
  cap:()=>{},grant:()=>({xp:45,money:3000,rep:1}),gotTxt:()=>"+3,000원, +45 XP",
  entry:(id,o)=>entries.push({id,o}),
  ready:fn=>fn(G)
};
const ctx={window:null,document:doc,location:{search:""},console,PlayKit,Wild,performance:{now:()=>Date.now()},setTimeout:()=>{},Math};
ctx.window=ctx;
vm.runInNewContext(cpSrc,ctx);
const CP=ctx.window.CodexPlus;

ok("CodexPlus VM 준비 및 FunHub 입구 등록",!!(CP&&CP.ready&&entries.some(e=>e.id==="codexplus")));
const st=CP.getStats();
ok("통합 9대 도감 진행률 계산(getStats, 38직업/아레나/다실 포함)",
  st.wild[0]===5&&st.wild[1]===87&&Array.isArray(st.jobs)&&st.jobs[1]===38&&Array.isArray(st.arena)&&st.arena[1]===6&&Array.isArray(st.brew)&&st.brew[1]===8&&typeof st.pct==="number",st);
const claimed1=CP.claimMilestone("m5");
const claimedDup=CP.claimMilestone("m5");
const claimedLocked=CP.claimMilestone("m15");
ok("도감 마일스톤 보상 상자: 5종 수령 성공, 중복 차단, 미달(15종) 잠금",claimed1&&!claimedDup&&!claimedLocked,{claimed1,claimedDup,claimedLocked});
CP.openHub();
ok("통합 관악 도감 허브 카드 정상 열림",cards.length>=1&&/관악 통합 도감/.test(cards[0].t),cards.length);
ok("가운뎃점(·) 없음",!cpSrc.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(cpSrc));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
