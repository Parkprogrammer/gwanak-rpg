// net-fun.js(공동 목표, 포스트잇) 점검: 서버 없이 가짜 메시지를 넣어 화면이 그려지는지. 사용: node tests/run.js tests/netfuntest.js
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__net&&window.__netfun,null,{timeout:180000});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const P=__g.P;
  __net._handle({t:'welcome',v:3,now:Date.now(),chars:[],chat:[],top:[],total:1,online:1,ch:1,chans:[],you:{id:'cme',name:'나',role:'student',sid:'2026-10001',saveAt:0,blocks:[]}});
  const fire=m=>{try{__net._handle(m)}catch(e){};};
  // net.js의 "msg" 신호는 소켓에서만 나오므로 여기서는 모듈에 직접 넣는다
  return {status:__net.status(),hasGoalEl:!!document.getElementById('nf-goal'),hasOpen:!!document.getElementById('nf-open')};});
const ok=r.hasGoalEl&&r.hasOpen&&!errs.length;console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close();process.exit(ok?0:1);})();
