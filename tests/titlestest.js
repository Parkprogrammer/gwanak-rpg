// 칭호(titles.js), 개성 꾸미기(cosmetics.js) 브라우저 스모크: 칭호 화면, 획득 연출, 머리 위 칭호 패, 옷장 새 슬롯, 남에게 보이는 look
// 실행: node tests/run.js tests/titlestest.js <출력폴더>   (Node만으로 빠르게: node tests/cosnode.js)
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;const errs=[];try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL+'?role=skip&server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Titles&&window.Cosmetics&&window.ASSETS&&ASSETS.ready&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(800);
await p.evaluate(()=>{__g.closeCard&&__g.closeCard();try{GameMenu.hideTitle&&GameMenu.hideTitle();GameMenu.resume&&GameMenu.resume();}catch(e){}});
ok('칭호 80개 이상',await p.evaluate(()=>Titles.count()>=80));
await p.evaluate(()=>{__rpg.cnt.meals=30;Titles.check();});await p.waitForTimeout(400);
ok('학식 30끼 칭호와 연출',await p.evaluate(()=>Titles.has('meal30')&&!!document.querySelector('#tt-pop .tt-card')));
await p.screenshot({path:OUT+'/titles-pop.png'});
await p.waitForTimeout(1500);
ok('머리 위 칭호 패',await p.evaluate(()=>{Titles.retag(true);return __g.P.obj.children.some(c=>c.isSprite&&c.userData.ttTag&&c.children.some(k=>k.userData.tt));}));
await p.evaluate(()=>Titles.open());await p.waitForTimeout(300);ok('칭호 화면',await p.evaluate(()=>!document.getElementById('ttp').hidden&&document.querySelectorAll('#ttp .it').length>=80));
await p.screenshot({path:OUT+'/titles-panel.png'});await p.evaluate(()=>Titles.close());
await p.evaluate(()=>{Custom.unlockAll=true;Custom.open();});await p.click('#cz [data-tab="back"]');await p.click('#cz [data-k="back"][data-v="duckpack"]');
await p.click('#cz [data-tab="hand"]');await p.click('#cz [data-k="hand"][data-v="dejawa"]');await p.click('#cz [data-tab="trail"]');await p.click('#cz [data-k="trail"][data-v="trstar"]');
await p.waitForTimeout(600);await p.screenshot({path:OUT+'/titles-wardrobe.png'});
const look=await p.evaluate(()=>{const l=Custom.pub();l._u=Custom.unpack(l.acc);return l;});ok('남에게 가는 look(새 id, acc)',look&&look.back==='duckpack'&&look.hand==='dejawa'&&look.acc.length<=12&&look._u.trail==='trstar',JSON.stringify(look));
await p.evaluate(()=>Custom.close());
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.stack.slice(0,600)+' '+errs.slice(0,4).join(' | '));}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
