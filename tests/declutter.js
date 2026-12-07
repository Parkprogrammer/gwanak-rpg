// 이름표 겹침 정리(label-declutter.js): 겹친 글씨판 중 하나만 남기는지
const {chromium}=require('playwright');const URL=process.argv[2];const out=process.argv[3]||'/tmp';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1440,height:860}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.LabelDeclutter,null,{timeout:180000});await p.waitForTimeout(8000);
const r=await p.evaluate(async()=>{const g=__g,P=g.P.obj.position;const a=g.makeLabel("겹침 시험 하나"),c=g.makeLabel("겹침 시험 둘");
  for(const s of [a,c]){s.position.set(P.x+6,P.y+16,P.z+6);g.scene.add(s);}c.position.x+=.3;
  await new Promise(r=>setTimeout(r,3500));const o=[a.material.opacity,c.material.opacity];g.scene.remove(a);g.scene.remove(c);
  return {list:LabelDeclutter.list.length,hidden:LabelDeclutter.hidden,o};});
console.log(JSON.stringify(r));await p.screenshot({path:out+'/declutter.png'});
const ok=r.o.filter(x=>x>.9).length===1&&r.o.filter(x=>x<.1).length===1;
console.log(ok?'PASS':'FAIL');console.log(errs.length?'ERRORS '+errs.slice(0,4).join(' | '):'no errors');await b.close();})();
