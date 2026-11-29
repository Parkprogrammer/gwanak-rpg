// 깨알 재미 상호작용 빠른 확인: node tests/run.js tests/funtest.js
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.FUN&&FUN.ready,null,{timeout:150000});await p.keyboard.press('Escape');await p.evaluate(()=>{__g.closeCard();__g.setSpeed(1);});
const tp=async(fn)=>{await p.evaluate(fn);await p.waitForTimeout(500);return p.evaluate(()=>document.getElementById('hint').innerText);};
const r={};
r.vendHint=await tp(()=>{const s=ASSETS.spots.vend[0];__g.P.x=s[0]+1;__g.P.z=s[1]+1;});const pay0=await p.evaluate(()=>__g.P.pay);await p.keyboard.press('e');await p.waitForTimeout(300);r.vendPaid=await p.evaluate(p0=>__g.P.pay<p0,pay0);await p.evaluate(()=>__g.closeCard());
r.cupHint=await tp(()=>{const s=ASSETS.spots.cup.list[0];__g.P.x=s[0]+0.5;__g.P.z=s[1]+0.5;});await p.keyboard.press('e');r.cups=await p.evaluate(()=>FUN.cups);
r.gateHint=await tp(()=>{const g=ASSETS.gate.position;__g.P.x=g.x+5;__g.P.z=g.z+5;});
r.boardHint=await tp(()=>{const s=ASSETS.spots.board[0];__g.P.x=s[0]+1;__g.P.z=s[1]+1;});await p.keyboard.press('e');r.boardCard=await p.evaluate(()=>!document.getElementById('card').hidden&&document.getElementById('cwho').innerText);
const ok=r.vendPaid&&r.cups===1&&/인증샷/.test(r.gateHint)&&/게시판/.test(r.boardCard||'');
console.log(ok?'PASS':'FAIL','FUN',JSON.stringify(r),errs.join('|'));await b.close();})();
