// 신규 컨텐츠(stargaze.js, cafe-barista.js, art-atelier.js, p35, p36, art 5종) Node 검증: node tests/newcontentnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
const ex=f=>fs.existsSync(path.join(root,f))&&fs.statSync(path.join(root,f)).size>1024;
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const campus=JSON.parse(rd("campus.json"));
const idx=JSON.parse(rd("legends/index.json"));
const p35=JSON.parse(rd("legends/p35-starlight-and-archives.json"));
const p36=JSON.parse(rd("legends/p36-campus-tastes-and-cats.json"));
const html=rd("index.html");
const sgSrc=rd("stargaze.js");
const cbSrc=rd("cafe-barista.js");
const aaSrc=rd("art-atelier.js");

// 1) index.html 및 legends/index.json 등록 검증
ok("index.html data-idle에 stargaze.js, cafe-barista.js, art-atelier.js 등록",
  /data-idle="[^"]*\bstargaze\.js\b/.test(html)&&
  /data-idle="[^"]*\bcafe-barista\.js\b/.test(html)&&
  /data-idle="[^"]*\bart-atelier\.js\b/.test(html));
ok("legends/index.json에 p35, p36 등록",idx.packs.includes("p35-starlight-and-archives.json")&&idx.packs.includes("p36-campus-tastes-and-cats.json"));

// 2) 문법 검증
for(const [name,src] of [["stargaze.js",sgSrc],["cafe-barista.js",cbSrc],["art-atelier.js",aaSrc]]){
  ok(`${name} 문법`,(()=>{try{new Function(src);return true;}catch(_){return false;}})());
}

// 3) 공통 VM 환경 헬퍼
function mkCtx(){
  const noop=()=>{};
  const ctx2d={
    fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,moveTo:noop,lineTo:noop,
    arc:noop,quadraticCurveTo:noop,closePath:noop,fill:noop,stroke:noop,setLineDash:noop,drawImage:noop,
    createLinearGradient:()=>({addColorStop:noop}),
    createRadialGradient:()=>({addColorStop:noop})
  };
  const fakeEl=id=>({id,style:{},textContent:"",innerHTML:"",querySelectorAll:()=>[],width:340,height:220,getContext:()=>ctx2d,getBoundingClientRect:()=>({left:0,top:0,width:340,height:220})});
  const doc={
    hidden:false,
    head:{appendChild:noop},
    getElementById:id=>/-css$/.test(id)?null:fakeEl(id),
    createElement:tag=>tag==="canvas"?fakeEl("cv"):{id:"",textContent:""}
  };
  const THREE={
    CanvasTexture:function(c){this.c=c;},
    SRGBColorSpace:"srgb",
    MeshLambertMaterial:function(o){Object.assign(this,o);},
    MeshBasicMaterial:function(o){Object.assign(this,o);},
    BoxGeometry:function(w,h,d){this.w=w;this.h=h;this.d=d;},
    Group:function(){this.children=[];this.visible=true;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={x:0,y:0,z:0};this.add=(...a)=>this.children.push(...a);},
    Mesh:function(g,m){this.g=g;this.m=m;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={x:0,y:0,z:0};}
  };
  const bMap=new Map(campus.b.map(b=>[String(b.d),{dong:String(b.d),name:b.n,c:b.c}]));
  const cards=[],acts=[],spots=[],entries=[];
  const G={
    scene:{add:noop},
    BYDONG:bMap,
    P:{x:0,z:0,inside:null,riding:false},
    JAHA:{p:[[76,150],[80,156]]},
    hAt:()=>80,
    freeSpot:(x,z)=>[x,z],
    makeLabel:()=>({scale:{multiplyScalar:noop},position:{set:noop},visible:true}),
    cardOpen:(t,s,h)=>{cards.push({t,s,h});acts.length=0;},
    act:(l,f,p)=>{acts.push({l,f,p});},
    closeCard:noop,
    renderBuildingCard:noop,
    walkTo:noop
  };
  const PlayKit={
    L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
    E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
    G:()=>G,X:()=>({bcard:null,_story:{S:{titles:[]}}}),
    day:()=>1,hour:()=>20,snd:noop,toast:noop,near:()=>false,
    store:(_,f)=>({S:f(),save:noop}),
    cap:noop,grant:()=>({xp:20,money:0,rep:1}),gotTxt:()=>"+20 XP",score:noop,
    keys:()=>noop,
    spot:(t,fn,h)=>spots.push({t,fn,h}),
    entry:(id,o)=>entries.push({id,o}),
    ready:fn=>fn(G)
  };
  const ctx={window:null,document:doc,location:{search:""},console,THREE,PlayKit,setTimeout:noop,setInterval:()=>1,clearInterval:noop,Math};
  ctx.window=ctx;
  return {ctx,cards,spots,entries};
}

// 4) stargaze.js VM 검증
{
  const {ctx,cards,spots,entries}=mkCtx();
  vm.runInNewContext(sgSrc,ctx);
  const SG=ctx.window.Stargaze;
  ok("stargaze.js VM 준비, 46동 3D 망원경, 별자리 8개(관악 샤자리 포함)",!!(SG&&SG.ready&&SG.scope&&SG.CONSTS.length===8&&SG.CONSTS.some(c=>c.id==="sha")));
  SG.openHub(null);SG.startConstellation(0,null);SG.startMeteor(null);SG.openCodex(null);
  ok("stargaze.js 허브, 별자리 잇기, 유성우 캐치, 도감 모두 정상 열림",cards.length>=4&&spots.length>=1&&entries.some(e=>e.id==="stargaze"),cards.length);
}

// 5) cafe-barista.js VM 검증
{
  const {ctx,cards,spots,entries}=mkCtx();
  vm.runInNewContext(cbSrc,ctx);
  const CB=ctx.window.CafeBarista;
  const allSpotsValid=CB.SPOTS.every(s=>s.dong?campus.b.some(b=>String(b.d)===s.dong):(campus.a||[]).some(a=>a.n===s.area));
  ok("cafe-barista.js VM 준비, 63동 앞 3D 커피 카트, 라떼 5종, 미식 도장 6곳 좌표 실존",!!(CB&&CB.ready&&CB.cart&&CB.PATTERNS.length===5&&CB.SPOTS.length===6&&allSpotsValid));
  CB.openHub(null);CB.startLatteArt(0,null);CB.startTrayRush(null);CB.openStampBook(null);
  ok("cafe-barista.js 허브, 라떼 아트, 학식 러시, 도장판 모두 정상 열림",cards.length>=4&&spots.length>=1&&entries.some(e=>e.id==="cafebarista"),cards.length);
}

// 6) art-atelier.js VM 검증
{
  const {ctx,cards,spots,entries}=mkCtx();
  vm.runInNewContext(aaSrc,ctx);
  const AA=ctx.window.ArtAtelier;
  const tplValid=AA.TEMPLATES.length===5&&AA.TEMPLATES.every(t=>t.g.length===64&&/^[0-9a-b]+$/.test(t.g));
  ok("art-atelier.js VM 준비, 151동 3D 야외 이젤, 8x8 도안 5종, 규장각 고문서 3권",!!(AA&&AA.ready&&AA.easel&&tplValid&&AA.SCROLLS.length===3));
  AA.openHub(null);AA.startPixelStudio("challenge",0,null);AA.startPixelStudio("free",0,null);AA.openMyWorks(null);AA.startScrollPuzzle(0,null);
  ok("art-atelier.js 허브, 도트 모작, 자유 스케치, 내 전시회, 고문서 복원 퍼즐 정상 열림",cards.length>=5&&spots.length>=1&&entries.some(e=>e.id==="artatelier"),cards.length);
}

// 7) p35, p36 전설 팩 데이터, 장소, 영어, 일러스트 검증
const chkPack=(name,pk)=>{
  ok(`${name} 전설 2편(각 3단계), 사건 3종, 에그 3종, 아이템 2종, 잡담 5줄`,
    pk.legends.length===2&&pk.legends.every(l=>l.steps.length===3)&&
    pk.events.length===3&&pk.eggs.length===3&&Object.keys(pk.items).length===2&&pk.chatter[0].lines.length===5);
  const enOk=!!(
    pk.en&&
    pk.legends.every(lg=>lg.en&&lg.en.name&&lg.en.lore&&lg.reward.en&&lg.steps.every(s=>s.en&&s.en.title&&s.en.txt&&(s.choices||[]).every(c=>c.en&&c.en.label&&c.en.txt)))&&
    Object.values(pk.items).every(i=>i.en&&i.en.n&&i.en.d)&&
    pk.events.every(e=>e.en&&e.en.t&&e.en.b&&e.ch.every(c=>c.en&&c.en.label&&c.out.every(o=>o.en&&o.en.txt)))&&
    pk.eggs.every(e=>e.en&&e.en.name&&e.en.hint&&e.en.txt)&&
    pk.chatter.every(c=>c.en&&c.en.lines.length===c.lines.length)
  );
  ok(`${name} 영어(en) 필드 완비`,enOk);
  const imgs=[];
  for(const lg of pk.legends){
    for(const s of lg.steps)if(s.img)imgs.push(s.img);
    if(lg.reward&&lg.reward.memory&&lg.reward.memory.img)imgs.push(lg.reward.memory.img);
  }
  ok(`${name} 모든 일러스트 경로 실존`,imgs.length>=6&&imgs.every(ex),imgs.filter(u=>!ex(u)));
  const locs=[...pk.legends.flatMap(l=>l.steps.map(s=>s.at)),...pk.eggs.map(e=>e.at)];
  const locOk=locs.every(at=>at.dong?campus.b.some(b=>String(b.d)===String(at.dong)):at.area?(campus.a||[]).some(a=>a.n===at.area):true);
  ok(`${name} 모든 장소가 campus.json에 존재`,locOk,locs);
};
chkPack("p35",p35);
chkPack("p36",p36);

// 8) 신규 일러스트 5장 실존 + 금지 규칙 검증
const newArts=["art/gwanak-stargaze.jpg","art/gwanak-cafe-latte.jpg","art/gwanak-moa-atelier.jpg","art/gwanak-kyujanggak.jpg","art/gwanak-cat-campus.jpg"];
ok("신규 전용 일러스트 5장 모두 art/에 실존",newArts.every(ex),newArts.filter(u=>!ex(u)));
const allTxt=sgSrc+cbSrc+aaSrc+JSON.stringify(p35)+JSON.stringify(p36);
ok("가운뎃점(·) 없음",!allTxt.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(allTxt));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
