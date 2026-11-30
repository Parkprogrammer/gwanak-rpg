// 관악 천문대(stargaze.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/stargazetest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.Stargaze&&Stargaze.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(600);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();});
    const d=await p.evaluate(()=>{
      Stargaze.openHub(null);
      Stargaze.startConstellation(0,null);
      const hasCv=!!document.getElementById("sgCv");
      Stargaze.startMeteor(null);
      const hasMet=!!document.getElementById("sgMetCv");
      Stargaze.openCodex(null);
      const codexN=document.querySelectorAll(".sg-it").length;
      __g.closeCard();
      return {scope:!!Stargaze.scope,hasCv,hasMet,codexN};
    });
    ok("46동 3D 망원경, 별자리 잇기, 유성우 캐치, 도감(8개) 정상 동작",d.scope&&d.hasCv&&d.hasMet&&d.codexN===8,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
