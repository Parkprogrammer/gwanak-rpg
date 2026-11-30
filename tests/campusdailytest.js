// 관악 오늘의 챌린지 보드 & 셔틀 대시(campus-daily.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/campusdailytest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.CampusDaily&&CampusDaily.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(600);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();});
    const d=await p.evaluate(()=>{
      const seaOk=CampusDaily.claimSeason();
      CampusDaily.openHub(null);
      const rows=document.querySelectorAll("#cbody .cd-row").length;
      CampusDaily.startShuttleDash(null);
      const hasCv=!!document.getElementById("cdShutCv");
      const hasBrake=!!document.getElementById("cdBrake");
      __g.closeCard();
      return {seaOk,rows,hasCv,hasBrake};
    });
    ok("오늘의 관악 계절 축복, 4종 스탬프 보드, 1교시 셔틀 대시 정상 동작",d.seaOk&&d.rows===4&&d.hasCv&&d.hasBrake,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
