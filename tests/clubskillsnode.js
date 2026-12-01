// 동아리 특수 스킬 & 겸업 시너지 필살기(club-skills.js) Node 검증: node tests/clubskillsnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const csSrc=rd("club-skills.js");
const cdSrc=rd("clubs-data.js");
const skSrc=rd("skills-ext.js");
const html=rd("index.html");

ok("index.html data-idle에 club-skills.js 등록",/data-idle="[^"]*\bclub-skills\.js\b/.test(html));
ok("skills-ext.js에 Skills.addBuff 공개",/window\.Skills=\{[^}]*\baddBuff\b/.test(skSrc));
ok("club-skills.js 문법",(()=>{try{new Function(csSrc);return true;}catch(_){return false;}})());

// clubs-data.js 로드
const dctx={window:{}};vm.runInNewContext(cdSrc,dctx);
const CD=dctx.window.CLUB_DATA;
const BY=Object.fromEntries(CD.CLUBS.map(c=>[c.id,c]));

// VM 모의 환경
const cards=[],toasts=[],buffs=[],combos=[],npcSays=[];
const C={joined:[],pts:{},roman:0};
const fakeEl=id=>{
  const el={id,style:{},className:"",textContent:"",innerHTML:"",dataset:{},children:[],
    classList:{add(){},remove(){},contains:()=>false,toggle(){}},
    appendChild(x){this.children.push(x);return x;},
    append(...a){this.children.push(...a);},
    addEventListener(){},
    querySelectorAll:()=>[]
  };
  return el;
};
const bodyEl=fakeEl("body");
const doc={
  hidden:false,body:bodyEl,head:fakeEl("head"),
  getElementById:id=>id==="cs-css"||id==="card"?null:fakeEl(id),
  createElement:tag=>fakeEl(tag),
  querySelector:()=>null
};
const THREE={
  RingGeometry:function(){},BoxGeometry:function(){},DoubleSide:2,
  MeshBasicMaterial:function(o){this.color={set(){}};Object.assign(this,o);},
  Group:function(){this.children=[];this.visible=false;this.position={set(){}};this.add=(...a)=>this.children.push(...a);},
  Mesh:function(g,m){this.material=m;this.position={set(){}};this.rotation={x:0,y:0};this.scale={set(){}};}
};
const G={
  scene:{add(){}},
  P:{x:0,z:0,st:50,rep:0,inside:null,riding:false},
  npcs:[{x:4,z:4,inside:null,vis:true,name:"선배"}],
  hAt:()=>50,
  cardOpen:(t,s,h)=>cards.push({t,s,h}),
  act:()=>{},
  closeCard:()=>{},
  badge:()=>{},
  say:(n,txt)=>npcSays.push(txt),
  walkTo:()=>{}
};
const Clubs={
  C,DATA:CD,BY,
  nm:id=>BY[id]?BY[id].n:id,
  rankIdx:id=>{const p=C.pts[id]||0;return p>=200?3:p>=90?2:p>=30?1:0;},
  rankName:id=>["신입","부원","임원","회장"][Clubs.rankIdx(id)],
  addRoman:(n)=>{C.roman+=n;},
  place:()=>({c:[0,0]}),
  join(id){if(C.joined.includes(id)||C.joined.length>=3)return false;C.joined.push(id);return true;},
  leave(id){const i=C.joined.indexOf(id);if(i<0)return false;C.joined.splice(i,1);return true;},
  clubCard:(id)=>cards.push({t:id,s:"card",h:""}),
  hub:()=>cards.push({t:"hub",s:"hub",h:""}),
  listCard:()=>cards.push({t:"list",s:"list",h:""})
};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,R:()=>({started:true,role:"student"}),X:()=>({_more:{TITLES:[]},_story:{S:{titles:[]}},_:{give(){}}}),
  day:()=>1,snd:()=>{},toast:m=>toasts.push(m),
  store:(_,f)=>({S:f(),save(){}}),
  cap:()=>{},grant:()=>({xp:20,money:0,rep:1}),gotTxt:()=>"+20 XP",
  entry:()=>{},ready:fn=>fn(G)
};
const ctx={
  window:null,document:doc,location:{search:"?skillfast=1"},navigator:{webdriver:true},
  console,THREE,PlayKit,Clubs,
  Skills:{addBuff:(k,b,d)=>buffs.push({k,b,d}),trimCd:()=>{},_sp:{path:()=>"명소",forage:()=>"채집",radar:()=>"식당",cat:()=>"고양이",cheer:()=>"응원"}},
  SkillsFun:{triggerCombo:k=>combos.push(k)},
  Vitals:{stMax:100,heal(){},restoreMP(){}},
  performance:{now:()=>Date.now()},
  setTimeout:fn=>fn(),clearTimeout:()=>{},setInterval:()=>1,Math
};
ctx.window=ctx;
vm.runInNewContext(csSrc,ctx);
const CS=ctx.window.ClubSkills;

// 1) 35개 전 동아리 스킬 1:1 커버리지 검증
const missingClubs=CD.CLUBS.map(c=>c.id).filter(id=>!CS.CLUB_SK[id]);
ok("clubs-data.js 35개 전 동아리에 고유 현장 특수 스킬 1:1 존재",missingClubs.length===0&&Object.keys(CS.CLUB_SK).length===CD.CLUBS.length,{missing:missingClubs,n:Object.keys(CS.CLUB_SK).length});

// 2) 가입 즉시 스킬 발동 + 동아리 점수/낭만/버프/공명/NPC 반응 검증
Clubs.join("deepest");
const castOk=CS.cast("deepest");
const castCdBlocked=CS.cast("deepest"); // 쿨타임 검증용(skillfast라 320ms 이내 재호출이면 막히거나, 아래 별도 테스트)
ok("가입 즉시 Deepest 특수 스킬 시전 성공 (버프, 낭만, 동아리 점수, NPC 반응, 연쇄 공명)",
  castOk&&C.roman>0&&(C.pts.deepest||0)>=3&&buffs.some(b=>b.k==="club:deepest")&&combos.includes("club:deepest")&&npcSays.length>=1,
  {castOk,roman:C.roman,pts:C.pts.deepest,buffs:buffs.length,combos,npcSays});

// 3) 8종 겸업 시너지 필살기 조건 전부 검증
const testSyn=(ids,expectId)=>{
  C.joined.length=0;ids.forEach(x=>C.joined.push(x));
  return CS.activeSynergies().some(s=>s.id===expectId);
};
ok("겸업 시너지 8종 조건 모두 정상 매칭",
  testSyn(["deepest","scsc"],"syn_ai_startup")&&
  testSyn(["hanaro","rocketdan"],"syn_rocket_mixup")&&
  testSyn(["sandpebbles","hwahyeon"],"syn_guerrilla_live")&&
  testSyn(["rugby","baseball"],"syn_iron_athlete")&&
  testSyn(["calli","midong"],"syn_art_exhibit")&&
  testSyn(["caffe","dadam"],"syn_healing_picnic")&&
  testSyn(["aaa","photo"],"syn_star_poetry")&&
  testSyn(["deepest","scsc","caffe"],"syn_triple_crown")
);

// 4) 시너지 필살기 실제 시전 + 일일 동아리 챌린지 보상 + 도감 3탭 + clubCard/hub 훅 스모크
const synOk=CS.castSynergy("syn_ai_startup");
const dailyOk=CS.claimDaily();
const dailyDup=CS.claimDaily();
CS.openGuide("mine",null);CS.openGuide("synergy",null);CS.openGuide("all",null);
Clubs.clubCard("deepest",null);Clubs.hub();
ok("겸업 시너지 필살기 발동, 일일 동아리 챌린지 보상 수령 및 중복 방지, 도감 3탭, clubCard, hub 훅 정상 실행",
  synOk&&dailyOk&&!dailyDup&&CS.S().synUses>=1&&cards.length>=5,
  {synOk,dailyOk,dailyDup,synUses:CS.S().synUses,cards:cards.length});

// 5) 규칙 검증
ok("가운뎃점(·) 없음",!csSrc.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(csSrc));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
