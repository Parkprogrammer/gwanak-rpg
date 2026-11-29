// gfx-plus.js 최소 점검: 부팅 뒤 GfxPlus 준비, 오류 없음, 끔/켬 전환, 눈 강제
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:800,height:500}});
  const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/\[gfx\+\]/.test(m.text()))errs.push(m.text());});
  await p.goto(URL+'?server=off&gfx=mid',{waitUntil:'commit'});await p.waitForFunction(()=>window.GfxPlus&&GfxPlus.ready,null,{timeout:300000});
  await p.waitForTimeout(4000);const s=await p.evaluate(()=>{GfxPlus.set(false);GfxPlus.set(true);document.body.dataset.season='winter';GfxPlus.snow(0.8);return GfxPlus.stats();});
  await p.waitForTimeout(6000);const s2=await p.evaluate(()=>GfxPlus.stats());console.log(JSON.stringify(s2));
  const ok=s2.on&&s2.patched>0&&s2.errors===0&&!errs.length;console.log(ok?'PASS':'FAIL',errs.slice(0,5));await b.close();process.exit(ok?0:1);})();
