// 뜬 건물 기단 치마(plinth-fix.js) 확인: node tests/run.js tests/plinthtest.js 출력폴더
// 찍는 것 없음. PlinthFix.stats(치마 붙은 건물, 최대 뜬 높이, 걸린 시간)와 확인 목록 건물의 결과를 출력
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/plinth|Error/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.PlinthFix&&PlinthFix.ready,null,{timeout:400000});
const st=await p.evaluate(()=>{const W=["314","316","44-1","31","40","43-2","32","20","29","142","139","139-1","15","16-1","54","71-2","137","946","223","300","935","916","917"];
  const s=PlinthFix.stats,m=new Map(s.list.map(e=>{const i=e.lastIndexOf(":");return [e.slice(0,i),e.slice(i+1)];}));
  return {buildings:s.buildings,segments:s.segments,worstM:s.worstM,ms:s.ms,meshes:s.meshes,verts:s.verts,lowered:window.BUILDINGS&&BUILDINGS.stats.lowered,check:W.map(d=>d+":"+(m.get(d)||"-")).join(" "),list:s.list};});
console.log('plinth',JSON.stringify(st));if(errs.length)console.log('errors',errs.slice(0,8));await b.close();})();
