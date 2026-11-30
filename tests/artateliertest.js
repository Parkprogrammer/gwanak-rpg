// 관악 미대 스케치북 & 규장각 복원실(art-atelier.js) 브라우저 스모크 테스트
// 사용: NO_ASSETS=1 node tests/run.js tests/artateliertest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?rpg=1&server=off&role=student";
const results=[];const ok=(n,c,i="")=>{results.push(c);console.log(c?"PASS":"FAIL",n,c?"":(typeof i==="string"?i:JSON.stringify(i)));};
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push("pageerror: "+e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&window.ArtAtelier&&ArtAtelier.ready&&window.__rpg&&__rpg.started,null,{timeout:300000});
    await p.waitForTimeout(600);
    await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();});
    const d=await p.evaluate(()=>{
      ArtAtelier.openHub(null);
      ArtAtelier.startPixelStudio("challenge",0,null);
      const pxCells=document.querySelectorAll(".aa-cell").length;
      ArtAtelier.startScrollPuzzle(0,null);
      const puzTiles=document.querySelectorAll(".aa-tile").length;
      ArtAtelier.openMyWorks(null);
      __g.closeCard();
      return {easel:!!ArtAtelier.easel,pxCells,puzTiles};
    });
    ok("3D 야외 이젤, 8x8 도트(64칸), 규장각 고문서 복원(9조각) 정상 동작",d.easel&&d.pxCells===64&&d.puzTiles===9,d);
    ok("오류 없음",errs.length===0,errs.join(" | "));
  }catch(e){ok("예외",false,String(e&&e.stack||e).slice(0,500));}
  finally{await b.close();console.log(results.filter(Boolean).length+"/"+results.length+" 통과");}
})();
