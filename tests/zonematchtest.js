// zone-match.js 확인: node tests/run.js tests/zonematchtest.js 출력폴더 → 준비, 구역별 개수, 그리기 호출 수, 오류
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:900,height:600}});
let err=0;p.on('pageerror',e=>{err++;console.log('ERR',e.message);});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.ZoneMatch&&ZoneMatch.ready,null,{timeout:300000});
const r=await p.evaluate(()=>({stats:ZoneMatch.stats,zones:ZoneMatch.zones.map(z=>[z.id,z.info,z.err]),error:ZoneMatch.error||ZoneMatch._err}));
console.log(JSON.stringify(r,null,1));const bad=r.error||r.zones.some(z=>z[2])||r.stats.drawCalls>16;console.log(bad?'FAIL':'OK');await b.close();process.exit(bad||err?1:0);})();
