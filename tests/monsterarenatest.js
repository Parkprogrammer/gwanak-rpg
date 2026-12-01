// 관악 몬스터 아레나 & 파트너 응원대(monster-arena.js) 브라우저 검증: node tests/monsterarenatest.js [port]
"use strict";
const fs=require("fs"),path=require("path"),{run,serve,page}=require("./lib");
const PORT=Number(process.argv[2])||8925;
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,260)));if(!c)fail++;};

run(async()=>{
  const s=await serve(PORT);
  const {br,p,errs}=await page(PORT,"/?wild=off");
  try{
    await p.waitForFunction(()=>window.MonsterArena&&window.MonsterArena.ready,{timeout:20000});
    const info=await p.evaluate(()=>({
      bosses:MonsterArena.BOSSES.length,
      sign:!!MonsterArena.signPos,
      daily:MonsterArena.dailyBoss().id
    }));
    ok("MonsterArena 부팅, 6대 시련 보스 및 3D 표지판 준비",info.bosses===6&&info.sign&&!!info.daily,info);

    const ui=await p.evaluate(()=>{
      MonsterArena.openHub(null);
      const t1=document.getElementById("ctitle")?.textContent||"";
      MonsterArena.startBattle("monday_lord");
      const t2=document.getElementById("ctitle")?.textContent||"";
      return {t1,t2};
    });
    ok("아레나 로비 및 보스 턴제 배틀 카드 열림",/아레나/.test(ui.t1)&&/월요일/.test(ui.t2),ui);
    ok("브라우저 콘솔 에러 없음",errs.length===0,errs);
  }finally{await br.close();s.close();}
  process.exit(fail?1:0);
});
