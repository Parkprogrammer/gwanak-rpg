// 직업 즉발 고유기 & 관악 연쇄 공명(skills-fun.js) Node 검증: node tests/skillsfuntest.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("skills-fun.js");
ok("문법",(()=>{try{new Function(src);return true;}catch(e){return false;}})());
ok("가운뎃점 없음",!src.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야/.test(src));
ok("index.html 쉬는 틈 모듈 목록에 skills-fun.js",/data-idle="[^"]*\bskills-fun\.js\b/.test(rd("index.html")));
ok("skills-ext.js trimCd 내보냄",/trimCd/.test(rd("skills-ext.js")));

/* 가짜 환경에서 38개 신분 모두 등록 + 즉발 효과 + 연쇄 공명 검증 */
const registered={};
const bound=[];
const toasts=[];
const says=[];
const grants=[];
let trimmed=0;
const mkEl=()=>({style:{},appendChild(){},addEventListener(){},setAttribute(){}});
const doc={readyState:"complete",body:mkEl(),head:mkEl(),createElement:mkEl,getElementById:()=>null};
const npc={id:1,name:"김교수",role:"prof",x:10,z:0,inside:false,vis:true};
const G={
  P:{x:0,z:0,st:50,money:1000,rep:2},
  npcs:[npc],
  toast:t=>toasts.push(t),
  say:(n,t)=>says.push(t),
  hAt:()=>0,
  scene:{add(){}},
  cardOpen:(w,t,b)=>{ctx._card={w,t,b};},
  act:(l,fn)=>{ctx._acts.push({l,fn});},
  closeCard(){}
};
const ctx={
  console,Math,Date,JSON,String,Number,Object,Array,Set,Map,isNaN,
  performance:{now:()=>Date.now()},
  setTimeout:f=>{try{f();}catch(_){}return 0;},
  clearTimeout(){},
  setInterval:()=>0,
  requestAnimationFrame:()=>1,
  localStorage:{getItem:()=>null,setItem(){}},
  location:{search:""},
  document:doc,
  addEventListener(){},
  _acts:[],
  __g:G,
  __rpg:{started:true,role:"grad",lv:10,xp:0},
  RPG:{_:{mental:v=>{ctx._mental=(ctx._mental||0)+v;}}},
  Vitals:{stMax:100,mpMax:100,max:100,heal:(v)=>{ctx._hp=(ctx._hp||0)+v;},restoreMP:(v)=>{ctx._mp=(ctx._mp||0)+v;}},
  Balance:{grant:(k,id,o)=>grants.push([k,id,o])},
  JobsExt:{Z:{st:{guard:{guide:0},driver:{passengers:0},gosi:{studyMin:0},alum:{latte:30},visitor:{giun:0}}}},
  JobActs:{_sp:{myeongdang:()=>"이 자리 기운 92점, 북쪽이 든든하다."},play:()=>true},
  Skills:{
    register:(r,def)=>{(registered[r]=registered[r]||[]).push(def);return true;},
    jobList:r=>registered[r]||[],
    autoBind:k=>bound.push(k),
    use:k=>true,
    trimCd:s=>{trimmed+=s;},
    _sp:{cat:()=>"치즈가 이쪽으로 온다",path:()=>"자하연까지 약 35m",forage:()=>"네잎클로버까지 약 20m"}
  }
};
ctx.window=ctx;
vm.createContext(ctx);
vm.runInContext(src,ctx,{filename:"skills-fun.js"});
const SF=ctx.SkillsFun;
ok("API 노출",!!(SF&&SF.SIG0&&SF.COMBOS&&SF.cast&&SF.triggerCombo&&SF.openCard));

const roles=Object.keys(JSON.parse(rd("jobquests.json")).jobs);
const missing=roles.filter(r=>!SF.SIG0[r]||!registered[r]||!registered[r].length);
ok(`신분 ${roles.length}개 모두 0단계 즉발 고유기 등록`,!missing.length,missing);
ok("초기 신분 자동 빠른 칸 바인딩",bound.includes("j:grad:0"),bound);

/* 영어 짝 검증 */
const pairs=new Set([...src.matchAll(/L\("((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)"\)/g)].map(m=>m[1].replace(/\\"/g,'"')));
const allDefs=Object.values(SF.SIG0);
const noEn=allDefs.filter(d=>!pairs.has(d.n)||!pairs.has(d.say)||!pairs.has(d.desc)).map(d=>d.id);
ok("모든 고유기 이름/대사/설명에 영어 짝",!noEn.length,noEn);

/* 모든 신분의 고유기 실제 실행 검증 */
const runResults={};
for(const r of roles){
  ctx.__rpg.role=r;
  runResults[r]=SF.cast(r,2);
}
const emptyRuns=roles.filter(r=>!runResults[r]||typeof runResults[r]!=="string"||runResults[r].length<6);
ok("38개 신분 모두 cast(role,lv) 실행 시 현장 결과 대사 반환",!emptyRuns.length,emptyRuns);
ok("대학원생 발소리 감지기: 근처 교수님 거리 포착",/10m/.test(runResults.grad),runResults.grad);
ok("지킴이 호루라기: guide 실적 +1",ctx.JobsExt.Z.st.guard.guide===1,ctx.JobsExt.Z.st.guard);
ok("셔틀 기사 테트리스 탑승: 승객 실적 증가",ctx.JobsExt.Z.st.driver.passengers>=4,ctx.JobsExt.Z.st.driver);
ok("고시생 무소음 결계: 공부 시간 실적 증가",ctx.JobsExt.Z.st.gosi.studyMin>=15,ctx.JobsExt.Z.st.gosi);
ok("동문 법카 결제: 라떼 지수 감소 & 인맥 증가",ctx.JobsExt.Z.st.alum.latte===15&&G.P.rep>2,ctx.JobsExt.Z.st.alum);
ok("견학생 정문 셀카: 합격 기운(giun) 증가",ctx.JobsExt.Z.st.visitor.giun>=15,ctx.JobsExt.Z.st.visitor);

/* 연쇄 공명 검증 */
SF.S.lastKey="";SF.S.lastAt=0;
ctx.Skills.use("j:grad:0");
const c0=SF.S.combos;
ctx.Skills.use("focus");
ok("25초 내 두 기술 연쇄 시 관악 연쇄 공명 발동 & 대기 시간 단축",SF.S.combos===c0+1&&trimmed>=6,{combos:SF.S.combos,trimmed});

/* 도감 카드 열기 */
ctx._acts=[];
SF.openCard();
ok("고유기 & 연쇄 공명 도감 카드 열림",!!(ctx._card&&/공명/.test(ctx._card.w)&&ctx._acts.length>=2),ctx._card);

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
