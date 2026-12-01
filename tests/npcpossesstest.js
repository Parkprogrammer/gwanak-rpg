// 유저형 로밍 NPC & 영혼 빙의(npc-possess.js) 브라우저 검증
// 사용: node tests/run.js tests/npcpossesstest.js [출력폴더]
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
    await p.waitForFunction(()=>window.NpcPossess&&window.NpcPossess.ready&&window.ASSETS&&window.ASSETS.ready,null,{timeout:180000});
    const res=await p.evaluate(()=>{
      const n=__g.npcs.find(x=>x.vis)||__g.npcs[0];
      n.vis=true;n.obj.visible=true;n.x=__g.P.x+3;n.z=__g.P.z+3;
      const p1=NpcPossess.possess(n);
      const st1=NpcPossess.state();
      const sp=NpcPossess.doSpecial();
      const r1=NpcPossess.release();
      const st2=NpcPossess.state();
      return {p1,st1,sp,r1,st2,scale:__g.P.obj.scale.x};
    });
    await p.waitForTimeout(300);
    await p.screenshot({path:OUT+"/npc_possess.png"});
    ok("브라우저 빙의 -> 고유 행동 -> 원래 몸 복귀 정상",res.p1&&res.st1.possessing&&res.sp&&res.r1&&!res.st2.possessing&&res.scale===1,res);
    ok("페이지 오류 없음",errs.length===0,errs);
  }finally{await b.close();}
  process.exit(fail?1:0);
})();
