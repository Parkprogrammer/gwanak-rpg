// 관악 추노전, 대길 선배 3D NPC, 미니게임, 화첩, p34 팩, 일러스트 연결 Node 검증: node tests/chunonode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
const ex=f=>fs.existsSync(path.join(root,f))&&fs.statSync(path.join(root,f)).size>1024;
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const campus=JSON.parse(rd("campus.json"));
const p32=JSON.parse(rd("legends/p32-deepest.json"));
const p33=JSON.parse(rd("legends/p33-chuno-grad.json"));
const p34=JSON.parse(rd("legends/p34-nokdu-memories.json"));
const idx=JSON.parse(rd("legends/index.json"));
const parodySrc=rd("parody.js");
const chunoSrc=rd("chuno.js");
const legendsSrc=rd("legends.js");
const html=rd("index.html");

// 1) p33-chuno-grad.json 검증
ok("legends/index.json에 p33, p34 등록",idx.packs.includes("p33-chuno-grad.json")&&idx.packs.includes("p34-nokdu-memories.json"));
const lg1=p33.legends.find(l=>l.id==="chuno_grad");
const lg2=p33.legends.find(l=>l.id==="chuno_usb");
ok("p33 전설 2개: 관악 추노전(4단계)과 도망친 USB 추노단(3단계)",!!(lg1&&lg1.steps.length===4&&lg2&&lg2.steps.length===3));
ok("p33 캠퍼스 랜덤 사건 3개, 이스터에그 3개, 잡담 6줄, 아이템 2개",p33.events.length===3&&p33.eggs.length===3&&p33.chatter[0].lines.length===6&&Object.keys(p33.items).length===2);

// 2) p34-nokdu-memories.json 검증
const lg3=p34.legends.find(l=>l.id==="grad_defense_day");
const lg4=p34.legends.find(l=>l.id==="nokdu_gukbap");
ok("p34 전설 2개: 졸업 디펜스 날(3단계)과 미리 계산된 국밥 열 그릇(3단계)",!!(lg3&&lg3.steps.length===3&&lg4&&lg4.steps.length===3));
ok("p34 캠퍼스 랜덤 사건 3개, 이스터에그 3개, 잡담 5줄, 아이템 2개",p34.events.length===3&&p34.eggs.length===3&&p34.chatter[0].lines.length===5&&Object.keys(p34.items).length===2);

// 지도 장소 검증
ok("p33, p34 모든 단계와 이스터에그 장소가 campus.json에 존재",
  ["301","302","62","63"].every(d=>campus.b.some(b=>String(b.d)===d))&&
  ["자하연","버들골"].every(n=>(campus.a||[]).some(a=>a.n===n))&&
  (campus.poi||[]).some(p=>/^(서울대정문|서울대학교 정문)$/.test(p.n||""))
);

// 영어 필드 검증 (p33 + p34)
const chkEn=pk=>!!(
  pk.en&&
  pk.legends.every(lg=>lg.en&&lg.en.name&&lg.en.lore&&lg.reward.en&&lg.steps.every(s=>s.en&&s.en.title&&s.en.txt&&(s.choices||[]).every(c=>c.en&&c.en.label&&c.en.txt)))&&
  Object.values(pk.items).every(i=>i.en&&i.en.n&&i.en.d)&&
  pk.events.every(e=>e.en&&e.en.t&&e.en.b&&e.ch.every(c=>c.en&&c.en.label&&c.out.every(o=>o.en&&o.en.txt)))&&
  pk.eggs.every(e=>e.en&&e.en.name&&e.en.hint&&e.en.txt)&&
  pk.chatter.every(c=>c.en&&c.en.lines.length===c.lines.length)
);
ok("p33 영어(en) 필드 완비",chkEn(p33));
ok("p34 영어(en) 필드 완비",chkEn(p34));

// 3) 일러스트 파일 및 legends.js 이미지 지원 검증
const collectImgs=pk=>{
  const out=[];
  for(const lg of pk.legends){
    if(lg.img)out.push(lg.img);
    for(const s of lg.steps)if(s.img)out.push(s.img);
    if(lg.reward&&lg.reward.memory&&lg.reward.memory.img)out.push(lg.reward.memory.img);
    if(lg.reward&&lg.reward.en&&lg.reward.en.memory&&lg.reward.en.memory.img)out.push(lg.reward.en.memory.img);
  }
  return out;
};
const allPackImgs=[...collectImgs(p32),...collectImgs(p33),...collectImgs(p34)];
ok("p32, p33, p34 모든 일러스트 경로가 art/에 실존",allPackImgs.length>=12&&allPackImgs.every(ex),allPackImgs.filter(u=>!ex(u)));
ok("legends.js가 단계 이미지(sp.img)와 회상 카드 이미지(rec.img) 렌더링 지원",/artHTML/.test(legendsSrc)&&/sp\.img/.test(legendsSrc)&&/rec\.img/.test(legendsSrc));

// 4) index.html 등록 + chuno.js 문법 및 VM 실행 검증
ok("index.html 쉬는 틈 모듈(data-idle)에 chuno.js 등록",/data-idle="[^"]*\bchuno\.js\b/.test(html));
ok("chuno.js 문법",(()=>{try{new Function(chunoSrc);return true;}catch(_){return false;}})());

const addedMeshes=[],cards=[],acts=[],spots=[],entries=[];
const mkCtx=()=>{
  const noop=()=>{};
  const ctx2d={
    fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,moveTo:noop,lineTo:noop,
    quadraticCurveTo:noop,stroke:noop,setLineDash:noop,
    createLinearGradient:()=>({addColorStop:noop})
  };
  const fakeEl=id=>({id,style:{},textContent:"",innerHTML:"",querySelectorAll:()=>[],width:340,height:176,getContext:()=>ctx2d});
  const doc={
    head:{appendChild:noop},
    getElementById:id=>id==="ch-css"?null:fakeEl(id),
    createElement:tag=>tag==="canvas"?fakeEl("cv"):{id:"",textContent:""}
  };
  const THREE={
    MeshLambertMaterial:function(o){Object.assign(this,o);},
    BoxGeometry:function(w,h,d){this.w=w;this.h=h;this.d=d;},
    Group:function(){this.children=[];this.visible=true;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={x:0,y:0};this.add=(...a)=>this.children.push(...a);},
    Mesh:function(g,m){this.g=g;this.m=m;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={x:0,y:0};}
  };
  const G={
    scene:{add:o=>addedMeshes.push(o)},
    P:{x:122,z:1270,inside:null,riding:false},
    JAHA:{p:[[76,150],[80,156]]},
    hAt:()=>151,
    freeSpot:(x,z)=>[x,z],
    makeLabel:()=>({scale:{multiplyScalar:noop},position:{set:noop},visible:true}),
    cardOpen:(t,s,h)=>{cards.push({t,s,h});acts.length=0;},
    act:(l,f,p)=>{acts.push({l,f,p});},
    closeCard:noop,
    renderBuildingCard:noop
  };
  const PlayKit={
    L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
    E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
    G:()=>G,X:()=>({bcard:null,_story:{S:{titles:[]}}}),
    day:()=>1,hour:()=>14,snd:noop,toast:noop,
    store:(_,f)=>({S:f(),save:noop}),
    cap:noop,grant:()=>({xp:20,money:0,rep:1}),gotTxt:()=>"+20 XP",score:noop,
    keys:()=>noop,
    spot:(t,fn,h)=>spots.push({t,fn,h}),
    entry:(id,o)=>entries.push({id,o}),
    ready:fn=>fn(G)
  };
  const ctx={
    window:null,document:doc,location:{search:""},console,THREE,PlayKit,
    EngTowers:{ready:true,off:false,surf301:()=>159.5},
    setTimeout:noop,setInterval:()=>1,clearInterval:noop,Math
  };
  ctx.window=ctx;
  return ctx;
};
const cctx=mkCtx();
vm.runInNewContext(chunoSrc,cctx);
const CH=cctx.window.Chuno;
ok("VM 실행: Chuno 준비 완료, 3D 대길 선배 NPC 생성, 301동 광장 높이 반영",!!(CH&&CH.ready&&CH.npc&&CH.npc.y===159.5),CH&&CH.npc&&CH.npc.y);
ok("명장면 화첩(Chuno.ART) 15장 모두 실존 JPEG 파일",Array.isArray(CH.ART)&&CH.ART.length===15&&CH.ART.every(a=>ex(a.src)),CH.ART.map(a=>a.src));
CH.openHub(null);CH.sayQuote(null);CH.startRun(null);CH.startGukbap(null);CH.openGallery(null,null);CH.openGallery(0,null);
ok("허브, 오늘의 한마디, 관악 추노 런, 눈물의 국밥 끓이기, 화첩 전체/상세 모두 오류 없이 열림",cards.length>=6,cards.length);
ok("E 상호작용 스팟과 FunHub 입구 등록",spots.length>=1&&entries.some(e=>e.id==="chuno"));

// 5) parody.js 연결 + 규칙 검증
ok("parody.js에 대길이/을마나 좋아 로딩 문구 및 NPC 반응 포함",/을마나 좋아/.test(parodySrc)&&/chuno_grad/.test(parodySrc)&&/chuno_usb/.test(parodySrc));
const all=JSON.stringify(p33)+JSON.stringify(p34)+parodySrc+chunoSrc;
ok("가운뎃점(·) 없음",!all.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(all));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
