// 관악 오늘의 챌린지 보드 & 셔틀 대시(campus-daily.js) Node 검증: node tests/campusdailynode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("campus-daily.js");
const html=rd("index.html");

ok("index.html data-idle에 campus-daily.js 등록",/data-idle="[^"]*\bcampus-daily\.js\b/.test(html));
ok("campus-daily.js 문법 정상",(()=>{try{new Function(src);return true;}catch(_){return false;}})());
ok("가운뎃점(·) 없음",!src.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(src));

const cards=[],toasts=[],entries=[],buffs=[],signs=[],spots=[];
const fakeNode=(tag)=>({
  tagName:(tag||"div").toUpperCase(),className:"",id:"",textContent:"",innerHTML:"",dataset:{},style:{},children:[],hidden:false,
  width:340,height:186,
  getContext:()=>({fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},setLineDash(){}}),
  appendChild(x){this.children.push(x);return x;},
  querySelector(){return null;},
  querySelectorAll:()=>[]
});
const doc={
  head:fakeNode("head"),body:fakeNode("body"),hidden:false,
  getElementById:id=>id==="cd-css"?null:fakeNode("div"),
  createElement:tag=>fakeNode(tag)
};
const G={P:{x:0,z:0,st:60,pay:0,rep:0},SU:{c:[100,200]},freeSpot:(x,z)=>[x,z],cardOpen:(t,s,h)=>cards.push({t,s,h}),act(){},closeCard(){}};
const jdState={shifts:0,pts:1,day:1,dayShifts:0};
const csState={uses:0,synUses:0,dailyDay:1,dailyCasts:0};
const wildState={win:0};
const cpState={searches:0};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,day:()=>1,season:()=>"autumn",
  snd:()=>{},toast:m=>toasts.push(m),
  store:(_,f)=>({S:f(),save(){}}),
  cap:()=>{},grant:(_,__,o)=>({xp:o.xp||0,money:o.money||0,rep:o.rep||0}),gotTxt:r=>`+${r.money}원, +${r.xp} XP`,
  score:()=>{},keys:()=>()=>{},
  sign:(x,z,l)=>signs.push({x,z,l}),
  spot:(t,fn,h)=>spots.push({t,fn,h}),
  entry:(id,o)=>entries.push({id,o}),
  ready:fn=>fn(G)
};
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,
  JobDepth:{S:()=>jdState},ClubSkills:{S:()=>csState},Wild:{S:wildState},CodexPlus:{S:()=>cpState},
  Skills:{addBuff:(src,b,dur)=>buffs.push({src,b,dur})},
  Vitals:{stMax:100},
  setInterval:()=>1,clearInterval:()=>{},Math
};
ctx.window=ctx;
vm.runInNewContext(src,ctx);
const CD=ctx.window.CampusDaily;

ok("CampusDaily VM 초기화, 3D 표지판, E 스팟, FunHub 입구 등록",!!(CD&&CD.ready&&signs.length===1&&spots.length===1&&entries.some(e=>e.id==="campusdaily")));

// 초기 상태 0/4 -> 계절 축복 발동 및 중복 차단
const p0=CD.getProgress();
const sea1=CD.claimSeason();
const sea2=CD.claimSeason();
ok("초기 스탬프 0/4, 계절 훈풍 축복 발동 및 중복 방지",p0.doneN===0&&sea1&&!sea2&&buffs.some(b=>b.src==="campusdaily:season"),{p0,sea1,sea2});

// 3개 미션 완료 -> 개별 스탬프 수령 + 황금 보물상자 개봉(특성 포인트 +1, 올스탯 버프)
jdState.shifts=1;jdState.dayShifts=1;
csState.uses=1;csState.dailyCasts=1;
cpState.searches=1;
const p3=CD.getProgress();
const s1=CD.claimStamp("shift"),s1Dup=CD.claimStamp("shift");
const g1=CD.claimGrand(),gDup=CD.claimGrand();
ok("3/4 스탬프 달성, 개별 스탬프/황금 보물상자 수령 및 JobDepth 포인트 +1 연동",
  p3.doneN===3&&p3.grandReady&&s1&&!s1Dup&&g1&&!gDup&&jdState.pts===2&&buffs.some(b=>b.src==="campusdaily:grand"),
  {doneN:p3.doneN,s1,g1,pts:jdState.pts});

// 허브 & 셔틀 대시 아케이드 열림 확인
cards.length=0;
CD.openHub(null);
CD.startShuttleDash(null);
ok("오늘의 관악 허브 & 1교시 셔틀 테트리스 대시 정상 열림",cards.length===2&&/오늘의 관악/.test(cards[0].t)&&/셔틀/.test(cards[1].t),cards.map(c=>c.t));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
