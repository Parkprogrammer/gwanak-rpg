// 월식(moon-eclipse.js) 브라우저 스모크 테스트: ?eclipse=on 이면 MoonEcl.e가 1이 되고 오류가 없다. 실제 표는 2026-03-03 20:34 KST에 개기식.
// 사용: NO_ASSETS=1 node tests/run.js tests/mooneclipsetest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student&eclipse=on";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.MoonEcl&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(3000);
    const d=await p.evaluate(()=>({e:MoonEcl.e,t:MoonEcl.at(0,0)}));
    ok("개기식 모습",d.e===1&&d.t===1,d);
    ok("오류 없음",errs.length===0,errs);
  }finally{await b.close();}
  process.exit(results.every(Boolean)?0:1);
})();
