// 공동 보스 스킬: 보스를 강제로 띄우고 보스 자리(건물, 랜드마크 피함)와 예고 원, 판정, 패널티를 확인, 스크린샷 1장
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off';const OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__net,null,{timeout:120000});await p.waitForTimeout(3000);
const info=await p.evaluate(async()=>{document.getElementById('card').hidden=true;
  __net._handle({t:'boss',boss:{id:'bT',k:'midterm',name:'중간고사 괴물',spot:'중앙도서관',hp:300,max:300,until:Date.now()+6e5,ch:1}});
  for(let i=0;i<40&&!window.BossSkills;i++)await new Promise(r=>setTimeout(r,250));
  const bp=__net.bossXZ(),a=__net.place('중앙도서관'),g=__g;g.P.x=bp.x+6;g.P.z=bp.z+6;g.P.inside=null;g.P.st=100;
  return {bs:!!window.BossSkills,bp,anchor:a,inBld:!!g.buildingAt(bp.x,bp.z,8)};});
console.log('boss spot',JSON.stringify(info));
// 예고가 뜰 때까지 기다렸다가 찍기
let act=null;for(let i=0;i<40&&!act;i++){await p.waitForTimeout(250);act=await p.evaluate(()=>BossSkills.active());}
console.log('active',act&&act.n,act&&act.shape);
await p.waitForTimeout(500);await p.screenshot({path:OUT+'/bossskill.png'});
await p.waitForTimeout(2200);
const after=await p.evaluate(()=>({hit:BossSkills.lastHit(),st:BossSkills.state(),hp:__g.P.st}));
console.log('after',JSON.stringify(after));
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
