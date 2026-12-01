// 동아리 특수 스킬 & 겸업 시너지(club-skills.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/clubskillstest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student&skillfast=1";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.Clubs&&window.ClubSkills&&ClubSkills.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(700);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();});
    const d=await p.evaluate(()=>{
      Clubs.join("deepest");
      Clubs.join("scsc");
      const barShown=!!document.getElementById("cs-bar");
      const syns=ClubSkills.activeSynergies().map(s=>s.id);
      const cast1=ClubSkills.cast("deepest");
      const castSyn=ClubSkills.castSynergy("syn_ai_startup");
      Clubs.clubCard("deepest",null);
      const hasBox=!!document.querySelector(".cs-box");
      ClubSkills.openGuide("synergy",null);
      const synCards=document.querySelectorAll(".cs-syn").length;
      __g.closeCard();
      return {barShown,syns,cast1,castSyn,hasBox,synCards,uses:ClubSkills.S().uses,synUses:ClubSkills.S().synUses};
    });
    ok("동아리 가입 즉시 #cs-bar 노출 및 AI 스타트업 시너지 해금",d.barShown&&d.syns.includes("syn_ai_startup"),d);
    ok("동아리 특수 스킬 & 시너지 필살기 발동, clubCard 박스, 시너지 도감(8종) 정상 동작",d.cast1&&d.castSyn&&d.hasBox&&d.synCards===8&&d.uses>=1&&d.synUses>=1,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
