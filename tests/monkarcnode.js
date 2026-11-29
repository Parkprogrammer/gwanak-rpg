// 스님 직업 이야기(찻물이 식기 전에)와 단계 시험을 실제 자료로 처음부터 끝까지 걸어 보는 검사 (Node만): node tests/monkarcnode.js
// 실제 campus.json(자운암 마당 고르기 포함), jobquests.json, rpg-peak.js, jobs-ext.js, jobquests.js, jaunam.js 를 가짜 게임(__g) 위에서 돌린다.
// 본다: 스님 시작 자리(막히지 않음, 자운암 퀘스트 반경 안), 시간대(새벽)가 실제로 닿는지(새벽까지 머물기), 자리마다 실제 지형 안, 막힘 없음, 산길 가까이,
//       길 안내(QuestNav)에 좌표가 오는지, 걸음마다 이야기가 넘어가는지, 단계 시험 1~4 과제가 끝나는지, 마지막에 이야기 완료.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.resolve(__dirname,"..");
let bad=0;const fail=m=>{bad++;console.log("FAIL",m);};const ok=m=>console.log("  ok",m);
const D=JSON.parse(fs.readFileSync(path.join(ROOT,"campus.json"),"utf8"));
const JQ=JSON.parse(fs.readFileSync(path.join(ROOT,"jobquests.json"),"utf8"));
/* 가짜 브라우저 */
const timers=[];const ctx={console:{log(){},warn:(...a)=>console.warn(...a),error:(...a)=>console.error(...a)},Math,JSON,Date,Map,Set,Promise,URLSearchParams,
  setTimeout:(f,ms)=>{timers.push(f);return timers.length;},clearTimeout(){},setInterval:()=>0,clearInterval(){},
  navigator:{webdriver:true,userAgent:"node"},location:{search:""},performance:{now:()=>Date.now()},
  localStorage:{getItem:()=>null,setItem(){}},
  document:{addEventListener(){},getElementById:()=>null,querySelector:()=>null,createElement:()=>({getContext:()=>null,style:{}}),body:{dataset:{}}},
  fetch:u=>Promise.resolve({json:()=>Promise.resolve(JSON.parse(JSON.stringify(JQ)))})};
ctx.window=ctx;vm.createContext(ctx);
const run=f=>vm.runInContext(fs.readFileSync(path.join(ROOT,f),"utf8"),ctx,{filename:f});
const flush=async(n=40)=>{for(let k=0;k<n;k++){const a=timers.splice(0);for(const f of a){try{f();}catch(e){console.warn("timer",e&&e.message);}}await new Promise(r=>setImmediate(r));}};
run("jaunam.js");const JA=ctx.Jaunam;const fl=JA.flat(D);const PL=JA.plan(D);
/* 지형, 시계 */
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const hAt=(x,z)=>{const u=cl((x-X0)/(X1-X0),0,1)*(GN-1),v=cl((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  return HV[r*GN+c]*(1-fu)*(1-fv)+HV[r*GN+c+1]*fu*(1-fv)+HV[(r+1)*GN+c]*(1-fu)*fv+HV[(r+1)*GN+c+1]*fu*fv-40;};
let tmin=8*60+20;const hourOf=()=>(tmin%1440)/60,dayIdx=()=>Math.floor(tmin/1440);
const solid=(x,z)=>JA._solidAt(PL,x,z);
let cardOpen=false;const toasts=[];
const P={x:0,z:0,inside:null,riding:null,quests:[],st:100,pay:0,rep:0,yaw:0,obj:{add(){},remove(){}},classes:[],dexC:new Set(),dexF:new Set()};
const G={D,BASE:40,P,hAt,dayIdx,hourOf,get t(){return tmin;},set t(v){tmin=v;},GATE:[0,0],B:[],LABS:[],DORMS:[],LECTS:[],FOODS:[],npcs:[],BYDONG:new Map(),NODES:[],
  poiBy:re=>(D.poi||[]).find(p=>p.n&&re.test(p.n))||null,skipMinutes:m=>{tmin+=m;},
  sleep:(w,msg)=>{const W=typeof w==="number"?w:null;let n;if(W==null)n=(dayIdx()+(hourOf()>=21?1:0))*1440+480;else{n=dayIdx()*1440+Math.round(W*60);while(n<=tmin+10)n+=1440;}tmin=n;P.st=100;cardOpen=false;},
  toast:t=>toasts.push(t),cardOpen:()=>{cardOpen=true;},act:()=>({}),closeCard:()=>{cardOpen=false;},markSide(){},post(){},badge(){},say(){},
  freeSpot:(x,z)=>{if(!solid(x,z))return [x,z];for(let r=1;r<40;r+=1)for(let k=0;k<16;k++){const a=k/16*6.283,nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;if(!solid(nx,nz))return [nx,nz];}return [x,z];},
  buildingAt:(x,z)=>solid(x,z)?JA:null,exitBuilding(){P.inside=null;},makeLabel:()=>null};
G.LIB={c:[0,300],label:"중앙도서관"};G.SU={c:[50,400],label:"학생회관"};G.ADMIN={c:[0,200]};G.JAHA={p:[[70,140],[80,140],[80,150]]};G.BUDLE={p:[[-100,500],[-90,500],[-90,510]]};
ctx.__g=G;
const R={started:true,role:"monk",lv:1,cnt:{},s:{},stamps:new Set(),climb:0};ctx.__rpg=R;
const ROLES={};
const A={ROLES,EVENTS:[],xp(){},st(n){P.st=cl(P.st+n,0,100);},roleOf:()=>({name:"스님",icon:"📿"}),goalVal:()=>0,
  HIKE:[["jaun","자운암",[278.1,1451.8]]].map(([id,name,c])=>({id,name,c})).concat([{id:"yaksu",name:"약수정 쉼터",c:(G.poiBy(/^약수정$/)||{c:[-342,1446]}).c}])};
ctx.RPG={_:A};
const QN=[];ctx.QuestNav={register:f=>QN.push(f),track(){}};
const X={_ids:{CAT:[],JOB:{},J:{unlocked:new Set(),wallet:{},s:{},meta:{}},gate(){}},_deep:{SIG:{}},_grow:{},_:{ITEMS:{},give(){},stat:()=>0},sideHTML:null,statusHTML:null};ctx.RPGX=X;
ctx.RPGSave={register(){},apply:()=>true};ctx.RPGRoles={register(id,d){ROLES[id]=d;}};
ctx.Vitals={restoreMP(){},mpMax:()=>60,spendMP:()=>true,heal(){},collect:()=>({}),apply(){}};ctx.Grow={cond:()=>2,setCond(){}};ctx.Balance={grant:(k,t,o)=>({xp:o.xp||0,money:o.money||0,rep:o.rep||0})};
run("rpg-peak.js");run("jobs-ext.js");run("jobquests.js");
(async()=>{
await flush(120);
const JX=ctx.JobsExt,JQS=ctx.JobQuests,PX=ctx.Peak&&ctx.Peak._ext;
if(!JX||!JQS||!PX){fail("모듈이 안 붙음");process.exit(1);}
if(!JQS.D){fail("jobquests.json 안 불림");process.exit(1);}
const tick=()=>{for(let i=0;i<3;i++){try{X.frame&&X.frame();}catch(e){fail("frame "+e.message);}}};
// jobquests 의 1초 tick 은 setInterval 이라 직접 부른다: 모듈 안 tick 을 _test 로 못 부르므로 complete 조건을 같은 식으로 검사
const place=at=>JQS.place(at);const atT=tg=>PX.atTg(tg);
const jqTick=()=>{const r=R.role,j=JQS.D.jobs[r],s=JQS.Z.r[r]||{i:0};const st=j.steps[s.i];if(!st)return false;if(st.k==="cnt")return false;if((st.st||0)>JX.stageOf(r))return false;
  const w=JQS.WIN[st.w];const h=hourOf();const inW=!w||(w[1]>24?(h>=w[0]||h<w[1]-24):(h>=w[0]&&h<w[1]));if(inW&&atT(place(st.at))){JQS._test.complete(0);return true;}return false;};
const go=(c,lab)=>{if(!c){fail("자리 없음 "+lab);return;}const f=G.freeSpot(c[0],c[1]);P.x=f[0];P.z=f[1];};
const checkSpot=(tg,lab)=>{if(!tg||!tg.c){fail("자리 없음 "+lab);return;}const [x,z]=tg.c;
  if(!(x>X0+5&&x<X1-5&&z>Z0+5&&z<Z1-5))fail(lab+" 지도 밖 "+x+","+z);
  if(solid(x,z))fail(lab+" 가운데가 자운암 에셋에 막힘");
  // 반경 안에 걸어서 설 수 있는 곳
  const r=tg.r||22;let free=0;for(let k=0;k<16;k++){const a=k/16*6.283;if(!solid(x+Math.cos(a)*r*0.5,z+Math.sin(a)*r*0.5))free++;}if(free<8)fail(lab+" 둘레가 막힘");
  // 산이면 길(path, footway, steps)에서 너무 멀지 않게
  const e=hAt(x,z);if(e>150){let m=1e9;for(const w of D.r){if(!/path|footway|steps|track/.test(w.t))continue;for(const q of w.p)m=Math.min(m,Math.hypot(q[0]-x,q[1]-z));}if(m>60)fail(lab+" 산길에서 "+Math.round(m)+"m 떨어짐");else ok(lab+" 산길에서 "+Math.round(m)+"m, 높이 "+Math.round(e)+"m");}};
// QuestNav 에 이 걸음 좌표가 오는가
const navHas=(lab)=>{const L=[].concat(...QN.map(f=>{try{return f()||[];}catch(e){return [];}}));const o=L.find(q=>/^jq:monk/.test(q.id));if(!o||o.x==null)fail("길 안내 없음 "+lab);return o;};

/* 1) 시작 */
X._ids.JOB.monk.start();
const jc=PX.tgP.jaun();checkSpot(jc,"자운암(jaun)");
if(solid(P.x,P.z))fail("스님 시작 자리가 막힘");if(!atT(jc))fail("스님 시작 자리가 자운암 반경 밖 "+P.x.toFixed(1)+","+P.z.toFixed(1));
{const e=hAt(P.x,P.z);if(Math.abs(e-fl.level)>0.6)fail("시작 자리 높이가 마당과 다름 "+e);}
ok("시작 자리 "+P.x.toFixed(1)+","+P.z.toFixed(1)+" (POI까지 "+Math.hypot(P.x-jc.c[0],P.z-jc.c[1]).toFixed(1)+"m)");
/* 2) 이야기 1: 자운암 마당, 새벽. 아침 8시 20분에는 안 넘어가야 하고, 새벽까지 머물면 넘어가야 한다 */
const jqI=()=>(JQS.Z.r.monk||{i:0}).i;
const n0=navHas("1걸음");if(n0&&!/⏰/.test(n0.sub))fail("길 안내에 시간대 표시 없음");
if(jqTick())fail("아침에 새벽 걸음이 넘어감");
const act=()=>X._ids.JOB.monk.act();
// 낮에는 법당 앞 자운암 카드의 '새벽까지 머물기'
if(!JX.stayOk())fail("스님인데 머물기가 안 열림");
const ea=JA.extraActs||[];if(!ea.length)fail("자운암 카드에 머물기 버튼 고리 없음");
JX.dawnStay();if(!(hourOf()>=4&&hourOf()<4.2))fail("머물기 뒤 시각 "+hourOf());
if(!atT(jc))fail("머물기 뒤 자운암 밖");
if(!jqTick())fail("새벽 마당에서 1걸음이 안 넘어감");else ok("1걸음 새벽 예불 준비 "+hourOf().toFixed(2)+"시");
// 새벽 예불(E): 일과 값 dawn
let a=act();if(!a||!/예불/.test(a[0]))fail("새벽 E 가 예불이 아님: "+(a&&a[0]));else a[1]();
if(JX.val&&+((JX.Z.r.monk||{}).dawn||0)!==1)fail("예불 수 "+(JX.Z.r.monk||{}).dawn);
/* 3) 이야기 2: 차 공양 두 번(자운암 아래 쉼터, 약수정) */
if(jqI()!==1)fail("2걸음 아님 "+jqI());
const s=JQS.Z.r.monk;s.b=JQS.val("tea");
a=act();if(!a||!/차/.test(a[0]))fail("자운암 차 공양 E 없음: "+(a&&a[0]));else a[1]();
go(PX.tgP.yaksu().c,"약수정");a=act();if(!a||!/차/.test(a[0]))fail("약수정 차 공양 E 없음: "+(a&&a[0]));else a[1]();
if(JQS.val("tea")-s.b<2)fail("차 공양 수 "+(JQS.val("tea")-s.b));else{JQS._test.complete(0);ok("2걸음 차 공양 둘");}
/* 4) 단계 시험 1~4 (조건은 건너뛰고 시험 과제 자리와 시간만 본다) */
const trial=(st)=>{JX.Z.trial.monk={st,i:0,b:null};const q=JX.steps("monk",st);let guard=0;
  while(JX.Z.trial.monk&&guard++<12){const t=JX.Z.trial.monk,k=q[t.i];
    if(k.k==="cnt"){const key=k.c;const m=JX.Z.r.monk;const base=t.b!=null?t.b:(JX.tick(),JX.Z.trial.monk&&JX.Z.trial.monk.b);m[key]=(+m[key]||0)+k.goal+1;JX.tick();continue;}
    const tg=PX.tgP[k.at]&&PX.tgP[k.at]();checkSpot(tg,`시험 ${st}단계 ${k.d}`);go(tg.c,k.d);
    if(k.w&&!k.w[0]()){if(k.at==="jaun"){go(PX.tgP.jaun().c);JX.dawnStay();}else{tmin=(dayIdx()+1)*1440+4*60+30;}if(!k.w[0]())fail("시험 시간대에 못 닿음 "+k.d);}
    go(tg.c,k.d);const before=t.i;JX.tick();if(JX.Z.trial.monk&&JX.Z.trial.monk.i===before){fail(`시험 ${st}단계 '${k.d}' 안 넘어감`);break;}}
  if(JX.Z.trial.monk)fail("시험 "+st+"단계가 안 끝남");else ok("단계 시험 "+st+" 끝 ("+q.map(x=>x.d).join(" → ")+")");};
/* 5) 이야기 3~5: 단계가 오를 때마다 */
const story=(stage,lab)=>{const j=JQS.D.jobs.monk,st=j.steps[jqI()];if(!st){fail("걸음 없음 "+lab);return;}
  if((st.st||0)>stage)fail(lab+" 단계 "+st.st+" > "+stage);
  P.x=G.GATE[0];P.z=G.GATE[1];
  if(jqTick()&&st.k!=="cnt"){fail(lab+" 자리에 가기 전에 넘어감");return;}
  const tg=place(st.at);checkSpot(tg,"이야기 "+lab+" "+st.d);navHas(lab);
  if(st.w==="dawn"){go(PX.tgP.jaun().c);JX.dawnStay();}
  go(tg.c,st.d);if(!jqTick())fail(lab+" 자리에서 안 넘어감 ("+st.d+") 시각 "+hourOf().toFixed(2));else ok("이야기 "+lab+" "+st.d+(st.w?" ("+st.w+")":""));};
// 단계 0 에서 3걸음은 잠겨 있어야
{const j=JQS.D.jobs.monk,st=j.steps[jqI()];go(place(st.at).c);if(JX.stageOf("monk")===0&&jqTick())fail("단계 0 인데 1단계 걸음이 넘어감");}
for(let st=1;st<=4;st++){trial(st);JX._test.setStage("monk",st);if(JX.stageOf("monk")!==st)fail("단계 "+st);
  if(st<=3)story(st,(st+2)+"걸음");}
const mz=JQS.Z.r.monk;if(!mz.done)fail("이야기 완료가 아님 (걸음 "+mz.i+")");else ok("이야기 완료: "+JQS.D.jobs.monk.title);
// 깔딱고개는 예전처럼 길 없는 숲 가운데가 아니라 산길 위
{const k=place("kkal");let m=1e9;for(const w of D.r)if(w.n==="자운암능선")for(const q of w.p)m=Math.min(m,Math.hypot(q[0]-k.c[0],q[1]-k.c[1]));if(m>1)fail("깔딱고개가 자운암능선 길 위가 아님 "+m.toFixed(1));}
console.log(bad?`실패 ${bad}`:"OK: 스님 이야기와 단계 시험을 처음부터 끝까지 걸었다");process.exit(bad?1:0);
})().catch(e=>{console.log("FAIL 예외",e&&e.stack);process.exit(1);});
