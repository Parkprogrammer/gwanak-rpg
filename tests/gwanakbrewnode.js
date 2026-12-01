// 관악산 약수 다실 & 특제 보온병(gwanak-brew.js) Node 검증: node tests/gwanakbrewnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("gwanak-brew.js");
const html=rd("index.html");

ok("index.html data-idle에 gwanak-brew.js 등록",/data-idle="[^"]*\bgwanak-brew\.js\b/.test(html));
ok("gwanak-brew.js 문법 정상",(()=>{try{new Function(src);return true;}catch(_){return false;}})());
ok("가운뎃점(·) 없음",!src.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(src));

const cards=[],toasts=[],entries=[],buffs=[],signs=[],spots=[],meshes=[],dormGiven=[];
let tickFn=null,keyFn=null;
const fakeNode=(tag)=>({
  tagName:(tag||"div").toUpperCase(),className:"",id:"",textContent:"",innerHTML:"",dataset:{},style:{},children:[],hidden:false,
  width:340,height:150,
  getContext:()=>({fillRect(){},strokeRect(){},fillText(){}}),
  appendChild(x){this.children.push(x);return x;},
  querySelector(){return null;},
  querySelectorAll:()=>[]
});
const doc={
  head:fakeNode("head"),body:fakeNode("body"),hidden:false,
  getElementById:id=>id==="gb-css"?null:fakeNode("div"),
  createElement:tag=>fakeNode(tag),
  querySelectorAll:()=>[]
};
const THREE={
  MeshLambertMaterial:function(o){Object.assign(this,o);},
  BoxGeometry:function(){},
  CylinderGeometry:function(){},
  Group:function(){this.children=[];this.position={set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.add=(...a)=>this.children.push(...a);},
  Mesh:function(){this.position={set(x,y,z){this.x=x;this.y=y;this.z=z;}};}
};
const G={
  scene:{add:o=>meshes.push(o)},
  P:{x:0,z:0,st:50},
  JAHA:{c:[80,150]},
  freeSpot:(x,z)=>[x,z],hAt:()=>10,
  cardOpen:(t,s,h)=>cards.push({t,s,h}),act(){},closeCard(){}
};
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,day:()=>1,
  snd:()=>{},toast:m=>toasts.push(m),
  card:(t,s,h)=>cards.push({t,s,h}),act(){},
  store:(_,f)=>({S:f(),save(){}}),
  cap:()=>{},grant:(_,__,o)=>({xp:o.xp||0,money:o.money||0,rep:o.rep||0}),gotTxt:r=>`+${r.money}원, +${r.xp} XP`,
  keys:fn=>{keyFn=fn;return ()=>{if(keyFn===fn)keyFn=null;};},
  sign:(x,z,l)=>signs.push({x,z,l}),
  spot:(t,fn,h)=>spots.push({t,fn,h}),
  entry:(id,o)=>entries.push({id,o}),
  ready:fn=>fn(G)
};
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,THREE,Math,
  __rpg:{role:"cook"},
  RPGX:{_story:{S:{titles:[]}}},
  Skills:{addBuff:(src,b,dur)=>buffs.push({src,b,dur})},
  Vitals:{stMax:100,hpMax:100,mpMax:100,S:{hp:60,mp:40}},
  DormRoom:{has:id=>dormGiven.some(x=>x.id===id),give:(id,why)=>dormGiven.push({id,why})},
  setInterval:fn=>{tickFn=fn;return 1;},clearInterval:()=>{tickFn=null;}
};
ctx.window=ctx;
vm.runInNewContext(src,ctx);
const GB=ctx.window.GwanakBrew;

ok("GwanakBrew 초기화, 8종 레시피, 3D 다실 테이블, 표지판, E 스팟, FunHub 입구 등록",
  !!(GB&&GB.ready&&GB.RECIPES.length===8&&GB.stand&&meshes.length===1&&signs.length===1&&spots.length===1&&entries.some(e=>e.id==="gwanakbrew")));

// 히든 황금 블렌드 초기 잠금 확인
ok("히든 황금 블렌드 4종 미달 시 잠금",!GB.startBrew("gwanak_gold"));

// 1잔 우려내기 완주 (cook 본업 보너스로 보온병 +2잔!)
GB.startBrew("yaksu_yuja");
for(let i=0;i<75&&tickFn;i++){
  if(i%3===0&&keyFn)keyFn({key:" "});
  tickFn();
}
ok("온도 조절 우려내기 완주 및 본업 보너스 보온병 적재",GB.S().total===1&&GB.S().thermos.length===2,{total:GB.S().total,thermos:GB.S().thermos});

// 보온병 마시기 -> 실전 10분 월드 버프 + 스태미나/HP/MP 회복
const drank=GB.drinkThermos(0);
ok("휴대용 보온병 마시기 -> Skills.addBuff & 보온병 차감",drank&&GB.S().thermos.length===1&&buffs.some(b=>b.src==="gwanakbrew:cup"));

// 4종 완료 후 히든 황금 블렌드 해금 + 5잔 달성 시 기숙사 원목 좌탁 증정
for(const rid of ["jaha_matcha","budle_ginger","eng_tonic","gwanak_gold"]){
  const started=GB.startBrew(rid);
  ok(`레시피 ${rid} 우려내기 진입`,started);
  for(let i=0;i<75&&tickFn;i++)tickFn();
}
ok("누적 5잔 달성 시 기숙사 원목 좌탁(wood_table) 증정",dormGiven.some(x=>x.id==="wood_table"),dormGiven);

cards.length=0;
GB.openHub(null);
ok("약수 다실 허브 정상 열림",cards.length===1&&/약수 다실/.test(cards[0].t));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
