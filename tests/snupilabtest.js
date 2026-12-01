// 138동 3D 실내 공간(snupi-lab.js: 5F SNUPI 512호 & 6F 민상렬 홀) 브라우저 검증
// 사용: node tests/run.js tests/snupilabtest.js [출력폴더]
"use strict";
const {chromium}=require("playwright");
const URL=process.argv[2]+"?wild=off&server=off",OUT=process.argv[3]||".";
const ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"];
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,260)));if(!c)fail++;};

(async()=>{
  const b=await chromium.launch({args:ARGS});
  try{
    const ctx=await b.newContext({viewport:{width:1280,height:720}});
    const p=await ctx.newPage();const errs=[];
    p.on("pageerror",e=>errs.push(e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.SnupiLab&&window.SnupiLab.ready,null,{timeout:60000});
    const r512=await p.evaluate(()=>{
      const ok1=SnupiLab.open("512","day");
      SnupiLab.setCam("wide");
      return {ok1,st:SnupiLab.state(),sign:!!SnupiLab.signPos};
    });
    await p.waitForTimeout(400);
    await p.screenshot({path:OUT+"/snupi_512.png"});
    const rHall=await p.evaluate(()=>{
      SnupiLab.switchRoom("hall");
      SnupiLab.setMood("mist");
      SnupiLab.setCam("wide");
      return SnupiLab.state();
    });
    await p.waitForTimeout(400);
    await p.screenshot({path:OUT+"/snupi_hall.png"});
    const closed=await p.evaluate(()=>{SnupiLab.close();return !SnupiLab.isOpen();});
    ok("5층 512호 -> 6층 민상렬 홀 3D 실내 전환 및 종료 정상",
      r512.ok1&&r512.st.room==="512"&&r512.sign&&rHall.room==="hall"&&rHall.mood==="mist"&&closed,{r512,rHall,closed});
    ok("브라우저 페이지 오류 없음",errs.length===0,errs);
  }finally{await b.close();}
  process.exit(fail?1:0);
})();
