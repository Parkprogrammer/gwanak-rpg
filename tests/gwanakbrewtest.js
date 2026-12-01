// 관악산 약수 다실 & 보온병(gwanak-brew.js) 브라우저 검증: node tests/gwanakbrewtest.js [port]
"use strict";
const {run,serve,page}=require("./lib");
const PORT=Number(process.argv[2])||8926;
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,260)));if(!c)fail++;};

run(async()=>{
  const s=await serve(PORT);
  const {br,p,errs}=await page(PORT,"/?wild=off");
  try{
    await p.waitForFunction(()=>window.GwanakBrew&&window.GwanakBrew.ready,{timeout:20000});
    const info=await p.evaluate(()=>({
      recipes:GwanakBrew.RECIPES.length,
      stand:!!GwanakBrew.stand
    }));
    ok("GwanakBrew 부팅, 8종 레시피 및 자하연 3D 다실 테이블 준비",info.recipes===8&&info.stand,info);

    const ui=await p.evaluate(()=>{
      GwanakBrew.openHub(null);
      const t1=document.getElementById("ctitle")?.textContent||"";
      GwanakBrew.startBrew("yaksu_yuja");
      const t2=document.getElementById("ctitle")?.textContent||"";
      return {t1,t2};
    });
    ok("약수 다실 허브 및 온도 우려내기 미니게임 카드 열림",/약수 다실/.test(ui.t1)&&/우려내기/.test(ui.t2),ui);
    ok("브라우저 콘솔 에러 없음",errs.length===0,errs);
  }finally{await br.close();s.close();}
  process.exit(fail?1:0);
});
