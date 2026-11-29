// UI 전후 스크린샷: 데스크톱(1280×720), 휴대폰(390×844) 한 장씩. 역할(새내기)을 고르고 카드를 닫은 뒤 찍는다.
// 실행: node tests/run.js tests/uishots.js /tmp/ui  (출력 이름 앞에 PREFIX 환경 변수, 기본 'ui')
const {chromium}=require('playwright');const URL=process.argv[2].replace(/\?.*$/,'')+'?server=off'+(process.env.Q||'');const OUT=process.argv[3]||'.';const PRE=process.env.PREFIX||'ui';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errs=[];
for(const [name,vp,mob] of [['desk',{width:1280,height:720},false],['phone',{width:390,height:844},true],['land',{width:844,height:390},true]].filter(x=>!process.env.ONLY||process.env.ONLY.split(',').includes(x[0]))){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:mob,hasTouch:mob});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__g.P,null,{timeout:240000});await p.waitForTimeout(2500);await p.waitForFunction(()=>{const l=document.getElementById('loading');return !l||l.hidden||getComputedStyle(l).display==='none'||+getComputedStyle(l).opacity===0},null,{timeout:90000}).catch(()=>{});
  await p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{RPG._.start&&RPG._.start('student');}catch(_){}document.getElementById('card').hidden=true;if(window.__g&&__g.setSpeed)__g.setSpeed(1);});
  if(mob)await p.evaluate(()=>document.body.classList.add('touch'));
  await p.waitForTimeout(2500);await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.waitForTimeout(500);
  await p.screenshot({path:`${OUT}/${PRE}_${name}.png`});
  if(process.env.HELP){await p.keyboard.press('F1').catch(()=>{});await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${PRE}_${name}_help.png`});}
  await ctx.close();}
console.log(errs.length?'ERR '+errs.slice(0,5).join(' | '):'no page errors');await b.close();})();
