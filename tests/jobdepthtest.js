// 관악 직업 심화 시스템(job-depth.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/jobdepthtest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.JobDepth&&JobDepth.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(600);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();});
    const d=await p.evaluate(()=>{
      const roleCount=Object.keys(JobDepth.DEPTH).length;
      const synCount=JobDepth.SYNERGIES.length;
      const picked=JobDepth.pickPerk("student","st_note");
      const focused=JobDepth.activateFocus("student");
      JobDepth.openHub("student","overview");
      const perks=document.querySelectorAll("#cbody .jd-perk").length;
      JobDepth.openHub("student","synergy");
      const syns=document.querySelectorAll("#cbody .jd-syn").length;
      JobDepth.openHub("student","dossier");
      const cards=document.querySelectorAll("#cbody .jd-dc").length;
      JobDepth.startShift("student");
      const opts=document.querySelectorAll("#cbody .jd-opt").length;
      __g.closeCard();
      return {roleCount,synCount,picked,focused,perks,syns,cards,opts};
    });
    ok("38개 전 신분 심화 데이터 및 10대 교차 시너지 로드",d.roleCount===38&&d.synCount===10,d);
    ok("전문화 특성 해금/집중 오라, 허브 3탭, 현장 시프트 진입 정상",d.picked&&d.focused&&d.perks===2&&d.syns===10&&d.cards===38&&d.opts===3,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
