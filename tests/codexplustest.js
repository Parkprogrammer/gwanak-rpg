// 몬스터 등장 개선 & 통합 도감(codex-plus.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/codexplustest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student&wild=on";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.Wild&&window.CodexPlus&&CodexPlus.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(700);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();if(__g.P.inside)__g.exitBuilding();});
    const d=await p.evaluate(()=>{
      const hasBtn=!!document.getElementById("wl-btn");
      Wild.openDex();
      const freqBtns=document.querySelectorAll("#wl-dex .wl-freq button").length;
      const hasSearch=!!document.getElementById("cpSearch");
      const hasQ=!!document.getElementById("cpQ");
      const hasNav=document.querySelectorAll("#wl-dex .cp-nav button").length;
      const tabs=document.querySelectorAll("#wl-dex .wl-tabs button").length;
      Wild.closeDex();
      const spawned=!!Wild.searchHere();
      CodexPlus.openHub();
      const hubCards=document.querySelectorAll(".cp-hcard").length;
      __g.closeCard();Wild.clear();
      return {hasBtn,freqBtns,hasSearch,hasQ,hasNav,tabs,spawned,hubCards};
    });
    ok("시작 직후 🌿 버튼 노출, 빈도 4단계(자주/보통/드물게/끔), 도감 강화 UI 정상",d.hasBtn&&d.freqBtns===4&&d.hasSearch&&d.hasQ&&d.hasNav>=4&&d.tabs===6,d);
    ok("지금 자리 몬스터 즉시 수색(searchHere) 및 통합 도감 허브(6종) 동작",d.spawned&&d.hubCards===6,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
