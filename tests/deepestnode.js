// Deepest 컴퓨터공학부 동아리, 301동 NeurIPS 공고, 이벤트 Node 검증: node tests/deepestnode.js
// clubs-data, legends/p32-deepest.json, deepest.js(VM 실행), 3D 공고 배치 좌표와 법선, 스피드런 27개 조합 경로 검증, 영어 짝, 가운뎃점, 밤샘 소재, 실명 배제.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const campus=JSON.parse(rd("campus.json"));
const pk=JSON.parse(rd("legends/p32-deepest.json"));
const idx=JSON.parse(rd("legends/index.json"));
const dpSrc=rd("deepest.js");
const cdSrc=rd("clubs-data.js");
const html=rd("index.html");

// 1) clubs-data.js 검증
const cctx={window:{}};vm.runInNewContext(cdSrc,cctx);
const CD=cctx.window.CLUB_DATA;
const dpClub=CD.CLUBS.find(c=>c.id==="deepest");
ok("clubs-data.js에 Deepest 동아리 등록 (at:eng, 가명, 스킬, 퀴즈)",!!(dpClub&&dpClub.n==="Deepest"&&dpClub.a&&dpClub.a!==dpClub.n&&dpClub.at==="eng"&&dpClub.pas&&dpClub.act&&dpClub.q.length===4),dpClub);
const c9=CD.CROSS.find(c=>c.id==="c9");
ok("clubs-data.js에 C9 Deepest AI Day 크로스오버와 아이템 등록",!!(c9&&c9.clubs.includes("deepest")&&CD.ITEMS[c9.reward.item]),c9&&c9.id);

// 2) legends/p32-deepest.json 검증
const lg=pk.legends.find(l=>l.id==="deepest_paper");
ok("전설 deepest_paper 4단계",!!(lg&&lg.steps.length===4),lg&&lg.steps.length);
ok("301동과 138동이 지도에 존재",campus.b.some(b=>String(b.d)==="301")&&campus.b.some(b=>String(b.d)==="138"));
ok("랜덤 이벤트 3개와 이스터에그 3개, 잡담 5줄",pk.events.length===3&&pk.eggs.length===3&&pk.chatter[0].lines.length===5,{ev:pk.events.length,eg:pk.eggs.length});
ok("영어(en) 필드 완비",!!(
  pk.en&&lg.en&&lg.en.lore&&
  lg.steps.every(s=>s.en&&s.en.title&&s.en.txt&&(s.choices||[]).every(c=>c.en&&c.en.label&&c.en.txt))&&
  lg.reward.en&&Object.values(pk.items).every(i=>i.en&&i.en.n&&i.en.d)&&
  pk.events.every(e=>e.en&&e.en.t&&e.en.b&&e.ch.every(c=>c.en&&c.en.label&&c.out.every(o=>o.en&&o.en.txt)))&&
  pk.eggs.every(e=>e.en&&e.en.name&&e.en.hint&&e.en.txt)&&
  pk.chatter.every(c=>c.en&&c.en.lines.length===c.lines.length)
));
ok("legends/index.json에 p32-deepest.json 등록",idx.packs.includes("p32-deepest.json"));
ok("index.html 쉬는 틈 모듈(data-idle)에 deepest.js 등록",/data-idle="[^"]*\bdeepest\.js\b/.test(html));

// 3) deepest.js 문법 + VM 실행 테스트
ok("deepest.js 문법",(()=>{try{new Function(dpSrc);return true;}catch(_){return false;}})());
const addedMeshes=[],cards=[],acts=[],eggsCalled=[],spots=[],entries=[];
const mkCtx=()=>{
  const doc={
    head:{appendChild(){}},
    getElementById:()=>null,
    createElement:(tag)=>{
      if(tag==="canvas"){
        const noop=()=>{};
        const ctx2d={fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,moveTo:noop,lineTo:noop,bezierCurveTo:noop,stroke:noop,setLineDash:noop,save:noop,restore:noop,translate:noop,rotate:noop};
        return {width:0,height:0,getContext:()=>ctx2d};
      }
      return {id:"",textContent:""};
    }
  };
  function Vec3(x,y,z){this.x=x||0;this.y=y||0;this.z=z||0;}
  const THREE={
    CanvasTexture:function(c){this.c=c;},
    MeshBasicMaterial:function(o){Object.assign(this,o);},
    MeshLambertMaterial:function(o){Object.assign(this,o);},
    PlaneGeometry:function(w,h){this.w=w;this.h=h;},
    BoxGeometry:function(w,h,d){this.w=w;this.h=h;this.d=d;},
    Group:function(){this.children=[];this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};this.rotation={y:0};this.add=(...a)=>this.children.push(...a);},
    Mesh:function(g,m){this.g=g;this.m=m;this.position={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};},
    SRGBColorSpace:"srgb"
  };
  const b301={dong:"301",name:"제1공학관",c:[119.3,1355.7],door:0};
  const G={
    scene:{add:o=>addedMeshes.push(o)},
    BYDONG:new Map([["301",b301]]),
    B:[b301],NODES:[[103.8,1356.4]],
    P:{x:133.7,z:1271.5,inside:null,riding:false},
    hAt:(x,z)=>151,
    freeSpot:(x,z)=>[x,z],
    makeLabel:()=>({scale:{multiplyScalar(){}},position:{set(){}},visible:true}),
    cardOpen:(t,s,h)=>{cards.push({t,s,h});acts.length=0;},
    act:(l,f,p)=>{acts.push({l,f,p});},
    closeCard:()=>{},
    renderBuildingCard:()=>{},
    walkTo:()=>{}
  };
  const PlayKit={
    L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
    E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
    G:()=>G,X:()=>({bcard:null,_story:{S:{titles:[]}}}),
    day:()=>1,snd:()=>{},toast:()=>{},
    store:(_,f)=>{const o={S:f(),save(){}};return o;},
    cap:()=>{},grant:()=>({xp:20,money:0,rep:1}),gotTxt:()=>"+20 XP",score:()=>{},
    keys:()=>()=>{},
    spot:(t,fn,h)=>spots.push({t,fn,h}),
    entry:(id,o)=>entries.push({id,o}),
    ready:fn=>fn(G)
  };
  const ctx={
    window:null,document:doc,location:{search:""},console,THREE,PlayKit,
    EngTowers:{ready:true,off:false},
    Roads:{groundHeight:()=>159.5},
    Clubs:{C:{joined:[],pts:{}},MAXJOIN:3,nm:()=>"Deepest",join:id=>{ctx.Clubs.C.joined.push(id);return true;},clubCard:()=>{},addRoman:()=>{}},
    Legends:{egg:id=>eggsCalled.push(id)},
    setTimeout:()=>{},setInterval:()=>{},clearInterval:()=>{},Math
  };
  ctx.window=ctx;
  return ctx;
};
const ctx=mkCtx();
vm.runInNewContext(dpSrc,ctx);
const DP=ctx.window.Deepest;
ok("VM 실행: Deepest 준비 완료 및 301동 3D 공고 2개 부착",DP&&DP.ready&&DP.posters.length===2,DP&&DP.posters.length);
// 공고 위치와 법선 방향 확인
const pFront=DP.posters.find(p=>p.id==="front"),pWest=DP.posters.find(p=>p.id==="west");
ok("301동 정면 공고: 유리벽 북쪽(-z)을 정면으로 향함",pFront&&Math.cos(pFront.grp.rotation.y)<-0.99&&pFront.x>132&&pFront.x<135,pFront&&{x:pFront.x,z:pFront.z,ry:pFront.grp.rotation.y});
ok("301동 서쪽 공고: 서쪽(-x)을 정면으로 향함",pWest&&Math.sin(pWest.grp.rotation.y)<-0.99&&pWest.x<106.9&&pWest.z>1370&&pWest.z<1378,pWest&&{x:pWest.x,z:pWest.z,ry:pWest.grp.rotation.y});

// No poster drawing at the gate. Both wall and freestanding variants register their
// interaction point before a single canvas command or geometry upload.
for(const towers of [true,false]){
  const test=mkCtx(),g=test.PlayKit.G();
  let task,canvases=0;
  const create=test.document.createElement;
  test.document.createElement=tag=>{if(tag==="canvas")canvases++;return create(tag);};
  test.EngTowers.off=!towers;
  test.performance={now:()=>1};
  test.BuildQueue={slices(name,step,distance){task={step,distance};}};
  g.P.x=-230.2;g.P.z=-423.9;
  vm.runInNewContext(dpSrc,test);
  const posters=test.Deepest.posters;
  const shape=towers?"외벽":"게시판";
  ok(shape+" 위치 즉시 등록, 정문에서는 페인트 대기",posters.length===(towers?2:1)&&canvases===0&&task.distance()===Infinity);
  const poster=posters[0];
  g.P.x=poster.px;g.P.z=poster.pz;
  ok(shape+" 접근 시 그림 생성 전부터 E 상호작용",spots[spots.length-1].t()&&task.distance()<6.5);
  g.P.inside=true;
  ok(shape+" 실내에서는 텍스처 생성 대기",task.distance()===Infinity);
  g.P.inside=false;
  let calls=1;
  while(!task.step(0)&&calls<100)calls++;
  const tex=poster.grp.children[1]?.m.map;
  ok(shape+" 그림을 분할하고 표지마다 동일한 텍스처 사용",calls>2&&calls<100&&canvases===1&&!!tex&&
    posters.every(p=>p.grp.children[1].m.map===tex&&p.lab)&&poster.grp.children.length===(towers?2:4));
}

// 스피드런 27개 조합 전체 경로 검증(바위 충돌 0, 맨해튼 거리 1, 단 워프 (4,1)->(4,4) 허용)
let badPaths=[];
for(const eps of ["low","mid","high"])for(const rew of ["grass","step","none"])for(const gpu of ["cpu","a100","a100x4"]){
  const r=DP._sim(eps,rew,gpu);
  for(let i=0;i<r.path.length;i++){
    const [x,y]=r.path[i];
    if(y<0||y>=6||x<0||x>=6||DP._spdMap[y][x]==="#")badPaths.push(`${eps}/${rew}/${gpu} rock at (${x},${y})`);
    if(i>0){
      const [px,py]=r.path[i-1];
      const md=Math.abs(x-px)+Math.abs(y-py);
      const isWarp=(px===4&&py===1&&x===4&&y===4);
      if(md!==1&&!isWarp)badPaths.push(`${eps}/${rew}/${gpu} jump (${px},${py})->(${x},${y})`);
    }
  }
  if(r.win){const last=r.path[r.path.length-1];if(DP._spdMap[last[1]][last[0]]!=="B")badPaths.push(`${eps}/${rew}/${gpu} win did not reach B`);}
}
ok("스피드런 AI 27개 조합: 바위 충돌 0, 모든 이동 유효, 승리 시 배지(B) 도달",badPaths.length===0,badPaths.slice(0,5));
const bestSim=DP._sim("mid","step","a100x4");
ok("최적 조합(균형+스텝패널티+A100 4대): 지름길 워프 16스텝 이내 클리어",bestSim.win&&bestSim.warp&&bestSim.steps<=16,bestSim);

// 카드 실행 스모크
DP.openPaper(null);
const hasNeurips=cards.length>0&&/Deepest Is All You Need/.test(cards[cards.length-1].h)&&/Table 1/.test(cards[cards.length-1].h)&&/art\/deepest-poster-wall\.jpg/.test(cards[cards.length-1].h);
ok("NeurIPS 공고 카드 렌더링(제목, 일러스트, Abstract, Figure 1, Table 1, Reviewer #2)",hasNeurips&&/Reviewer #2/.test(cards[cards.length-1].h));
DP.openAppendix(null);
ok("부록 A 열기 -> dp_appendix 이스터에그 발동",eggsCalled.includes("dp_appendix"),eggsCalled);
DP.openHub(null);
const hubHasArt=/art\/deepest-seminar\.jpg/.test(cards[cards.length-1].h);
DP.startSeminar(null);DP.startSpeedrun(null);DP.startAIDay(null);DP.startLossLab(null);
const hasLossLab=/dpLossCv/.test(cards[cards.length-1].h)&&/dpLossBtns/.test(cards[cards.length-1].h);
ok("허브(일러스트 포함), 세미나, 스피드런, AI Day, A100 학습 관제 카드 모두 오류 없이 열림",hubHasArt&&hasLossLab&&cards.length>=7,{hubHasArt,hasLossLab,n:cards.length});
ok("Deepest 전용 일러스트 2장 실존",["art/deepest-poster-wall.jpg","art/deepest-seminar.jpg"].every(f=>fs.existsSync(path.join(root,f))&&fs.statSync(path.join(root,f)).size>1024));
ok("E 상호작용 스팟과 FunHub 입구 등록",spots.length>=1&&entries.some(e=>e.id==="deepest"));

// 4) 콘텐츠 규칙 검증 (가운뎃점 금지, 밤샘 금지, 실존 회원 실명 배제)
const allNew=dpSrc+JSON.stringify(pk)+cdSrc.slice(cdSrc.indexOf('id:"deepest"'));
ok("가운뎃점(·) 없음",!allNew.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(allNew));
ok("실존 회원 실명 배제",!/김영근|최윤영|김민찬|김민영|배준익|최수환|김성경|송기웅|심동석|김강욱|이재영|손동희|김혁기|정현영|정재윤|홍성훈|유용환/.test(allNew));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
