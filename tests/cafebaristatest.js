// 관악 카페 바리스타 & 학식 투어(cafe-barista.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/cafebaristatest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.CafeBarista&&CafeBarista.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(600);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();});
    const d=await p.evaluate(()=>{
      CafeBarista.openHub(null);
      CafeBarista.startLatteArt(0,null);
      const hasLat=!!document.getElementById("cbLatCv");
      CafeBarista.startTrayRush(null);
      const hasRush=!!document.getElementById("cbOrder");
      CafeBarista.openStampBook(null);
      const stampN=document.querySelectorAll(".cb-st").length;
      __g.closeCard();
      return {cart:!!CafeBarista.cart,hasLat,hasRush,stampN};
    });
    ok("3D 커피 카트, 라떼 아트, 학식 러시, 미식 도장판(6곳) 정상 동작",d.cart&&d.hasLat&&d.hasRush&&d.stampN===6,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
