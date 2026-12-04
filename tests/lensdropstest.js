// 비 오는 날 화면 빗방울(lens-drops.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/lensdropstest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student&lensdrops=on";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.LensDrops&&LensDrops.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(5000);
    const d=await p.evaluate(()=>({n:LensDrops.n,made:LensDrops.made}));
    ok("방울이 맺힘",d.made>=8&&d.n>=1&&d.n<=14,d);
    ok("오류 없음",errs.length===0,errs);
  }finally{await b.close();}
  process.exit(results.every(Boolean)?0:1);
})();
