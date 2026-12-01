// 관악 추노(chuno.js): 3D 대길 선배 NPC, 미니게임 2종, 관악 명장면 화첩 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/chunotest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student",OUT=process.argv[3]||".";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    p.on("console",m=>{if(m.type()==="warning"&&/chuno/i.test(m.text()))errs.push("warn: "+m.text().slice(0,200));});
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.Chuno&&Chuno.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(800);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();RPG._.R.queue.length=0;});
    const d=await p.evaluate(()=>{
      const hasNpc=!!(Chuno.npc&&Chuno.npc.grp);
      const artCount=Chuno.ART.length;
      const b301=__g.BYDONG.get("301");
      __g.enterBuilding(b301);__g.renderBuildingCard(b301);
      const btns=[...document.querySelectorAll("#cacts button")].map(x=>x.textContent);
      __g.exitBuilding();
      Chuno.openHub(null);
      Chuno.sayQuote(null);
      Chuno.startRun(null);
      const hasRunCv=!!document.getElementById("chRunCv");
      Chuno.startGukbap(null);
      const hasSoup=!!document.getElementById("chSoupN");
      Chuno.openGallery(null,null);
      const galTiles=document.querySelectorAll(".ch-tile").length;
      Chuno.openGallery(0,null);
      __g.closeCard();
      return {hasNpc,artCount,btns,hasRunCv,hasSoup,galTiles,quotes:Chuno.S().quotes};
    });
    ok("3D 대길 선배 NPC 생성 및 일러스트 11종 등록",d.hasNpc&&d.artCount===11,d);
    ok("301동 건물 카드에 대길 선배 & 화첩 단추 노출",d.btns.some(t=>/대길 선배/.test(t)),d.btns);
    ok("추노 런, 눈물의 국밥 끓이기, 명장면 화첩(11타일) 정상 열림",d.hasRunCv&&d.hasSoup&&d.galTiles===11&&d.quotes>=1,d);
    ok("오류 없음",errs.length===0,errs.slice(0,5).join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,600));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
