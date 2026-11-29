// BUG-004: 시작 화면의 "▶ 이어하기"가 동작하는지 (저장 → 새로 고침 → 이어하기 → 레벨이 돌아온다)
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const go=async()=>{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPGSave&&document.querySelector('#cacts button'),null,{timeout:180000});await p.waitForTimeout(2000);};
await go();
const lv=await p.evaluate(()=>{[...document.querySelectorAll('#card button')].find(x=>/바로 시작/.test(x.textContent)).click();document.getElementById('card').hidden=true;RPG._.xp(400,'테스트');document.getElementById('card').hidden=true;RPGSave.save('auto',true);return __rpg.lv;});
await go();
const has=await p.evaluate(()=>{const bt=[...document.querySelectorAll('#cacts button')].find(x=>/이어하기/.test(x.textContent));if(bt)bt.click();return !!bt;});
await p.waitForTimeout(1500);
const r=await p.evaluate(()=>({lv:__rpg.lv,started:__rpg.started}));
const ok=has&&lv>1&&r.started&&r.lv===lv&&!errs.length;
console.log(ok?'PASS':'FAIL',JSON.stringify({saved:lv,button:has,after:r,errs:errs.slice(0,3)}));await b.close();process.exit(ok?0:1);})();
