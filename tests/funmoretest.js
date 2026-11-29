// fun-more.js, fun-together.js 화면 확인: node tests/run.js tests/funmoretest.js <out>
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off&fm=1';const OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.FunMore&&window.FunTogether&&window.RPG&&window.RPG._,null,{timeout:200000});
await p.evaluate(()=>{const b=document.querySelector('#roleGrid button[data-role=student]');if(b)b.click();else RPG._.startRole('student');});await p.waitForTimeout(1500);
await p.evaluate(()=>{try{__g.closeCard();}catch(_){}try{Custom.close();}catch(_){}});await p.waitForTimeout(4000);
const r=await p.evaluate(()=>{const o={};o.pill=(document.getElementById('fm-pill')||{}).innerText||'';o.hint=FunMore.hint()&&FunMore.hint().text;o.combo=FunCombo.state();
  FunMore._level(15);o.duo=FunTogether.duo().length;o.png=!!FunTogether.retroPNG();__g.P.pay=500000;o.buy=FunMore.buyGear('anc');return o;});
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/funmore-cine.png'});
await p.evaluate(()=>{document.querySelectorAll('.fm-cine').forEach(e=>e.remove());FunMore.openGear();});await p.waitForTimeout(400);await p.screenshot({path:OUT+'/funmore-gear.png'});
const ok=r.duo===3&&r.png&&r.buy&&!errs.length;console.log(ok?'PASS':'FAIL','FUNMORE',JSON.stringify(r),errs.join('|'));await b.close();process.exit(ok?0:1);})();
