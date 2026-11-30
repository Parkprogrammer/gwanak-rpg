// Deepest 컴퓨터공학부 동아리, 301동 NeurIPS 공고, 이벤트 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/deepesttest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student",OUT=process.argv[3]||".";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    p.on("console",m=>{if(m.type()==="warning"&&/deepest|clubs/i.test(m.text()))errs.push("warn: "+m.text().slice(0,200));});
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.Clubs&&window.Deepest&&Deepest.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(800);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}window.__clubAuto=true;__g.closeCard();RPG._.R.queue.length=0;});
    const d=await p.evaluate(()=>{
      const c=Clubs.BY.deepest;
      const joined=Clubs.join("deepest");
      const b301=__g.BYDONG.get("301");
      __g.enterBuilding(b301);__g.renderBuildingCard(b301);
      const btns=[...document.querySelectorAll("#cacts button")].map(x=>x.textContent);
      __g.exitBuilding();
      Deepest.openPaper(null);
      const paperTxt=document.getElementById("cbody").innerText;
      Deepest.openAppendix(null);
      Deepest.openHub(null);
      Deepest.startSeminar(null);
      Deepest.startSpeedrun(null);
      Deepest.startAIDay(null);
      __g.closeCard();
      return {club:!!c,joined,posters:Deepest.posters.length,btns,hasPaper:/Deepest Is All You Need/.test(paperTxt)&&/Table 1/.test(paperTxt),read:Deepest.S().read,app:Deepest.S().appendix};
    });
    ok("Deepest 동아리 등록 및 가입 성공",d.club&&d.joined,d);
    ok("301동 외벽 3D NeurIPS 공고 배치",d.posters>=1,d.posters);
    ok("301동 건물 카드: Deepest 공고, 이벤트, 동방 버튼 노출",d.btns.some(t=>/NeurIPS/.test(t))&&d.btns.some(t=>/Deepest.*이벤트/.test(t))&&d.btns.some(t=>/Deepest.*동방/.test(t)),d.btns);
    ok("NeurIPS 공고 카드, 부록, 이벤트 3종 정상 열림",d.hasPaper&&d.read>=1&&d.app===1,d);
    ok("오류 없음",errs.length===0,errs.slice(0,5).join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,600));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
