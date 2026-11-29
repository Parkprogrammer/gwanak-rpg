// 빠른 부팅 점검: 페이지 오류 없이 뜨고, 셔틀, 배속 걷기가 동작하는지
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/fonts/.test(r.url()))errs.push(r.status()+' '+r.url())});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g,null,{timeout:120000});await p.waitForTimeout(4000);
const r=await p.evaluate(()=>{const g=__g;document.getElementById('card').hidden=true;let ok=0;try{for(let i=0;i<200;i++)g.simStep(0.5,true);ok=1;}catch(e){return 'sim err '+e.message;}return 'sim ok t='+g.t.toFixed(0)+' buses '+g.buses.length;});
console.log(r);console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
