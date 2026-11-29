// 호평 재미 장치 스모크: 몸짓 휠, 시 한 줄 벤치, 내 기숙사 방, 축제 달력 (기능마다 스크린샷 1장)
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/provenfun.js /tmp/pf
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student&fest=leaf',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:720}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/Emote|BenchPoem|DormRoom|Festival|FunHub/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{for(const k of ['gwanak-emote-v1','gwanak-poem-v1','gwanak-dorm-v1','gwanak-fest-v1'])localStorage.removeItem(k);}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.__rpg&&__rpg.started&&window.BenchPoem&&BenchPoem.SPOTS.length&&window.Festival&&window.DormRoom&&window.Emote,null,{timeout:300000});
await p.waitForTimeout(1500);
const calm=()=>p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{RPG._.R.queue.length=0;}catch(_){}__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;document.querySelectorAll('.cl-ov,#core-ov').forEach(e=>e.remove());});
await calm();
ok('놀거리 묶음에 4개 등록',await p.evaluate(()=>Object.keys(FunHub.items).length>=4),await p.evaluate(()=>Object.keys(FunHub.items)));
// 1) 몸짓: NPC 옆에서 손 흔들기
const em=await p.evaluate(async()=>{const g=__g;const n=g.npcs.find(n=>n.vis&&!n.inside)||g.npcs[0];g.P.x=n.x+2.5;g.P.z=n.z;await new Promise(r=>setTimeout(r,300));Emote.open();const wheel=!!document.getElementById('em-wheel');Emote.close();const okp=Emote.play('wave');await new Promise(r=>setTimeout(r,700));return {wheel,okp,greeted:Emote.S.greeted};});
ok('몸짓 휠 열림, 손 흔들기, NPC 반응 기록',em.wheel&&em.okp&&em.greeted>=1,em);
await p.screenshot({path:OUT+'/pf-emote.png'});
// 2) 시 한 줄 벤치
await calm();
const bp=await p.evaluate(async()=>{const s=BenchPoem.SPOTS[0];__g.P.x=s.x+1;__g.P.z=s.z+1;await new Promise(r=>setTimeout(r,300));const h=RPGX.hint('');const used=RPGX.interact();await new Promise(r=>setTimeout(r,900));
  for(let i=0;i<3;i++){const b=document.querySelector('#bp-ov .ch button');b&&b.click();await new Promise(r=>setTimeout(r,250));}return {n:BenchPoem.SPOTS.length,h,used,poems:BenchPoem.S.poems.length,sit:Emote.sitting(),txt:document.querySelector('#bp-ov .poem').innerText};});
ok('벤치: 힌트, 앉기, 세 줄 고르면 시첩에 남음',bp.n>=6&&/시 한 줄/.test(bp.h)&&bp.used===true&&bp.poems===1&&bp.txt.split('\n').length>=4,bp);
await p.waitForTimeout(600);await p.screenshot({path:OUT+'/pf-bench.png'});
await p.evaluate(()=>{Emote.stop();});await p.waitForTimeout(800);
// 3) 내 방
await calm();
const dr=await p.evaluate(async()=>{for(const k of ['wood_shelf','plant_big','plant_cactus','snu_lamp','retro_poster','k_leaf','snu_rug'])DormRoom.give(k);const R=DormRoom.S.room;
  R.it.push(['wood_shelf',0,0,0],['plant_big',3,0,0],['snu_lamp',7,0,0],['plant_cactus',2,5,0],['snu_rug',3,3,0]);R.wl.push(['retro_poster',5],['k_leaf',9]);R.wall='green';R.floor='wood';
  DormRoom.open();await new Promise(r=>setTimeout(r,300));const sc=DormRoom.score();const c=DormRoom.code();const back=DormRoom.parse(c);return {sc,open:!!document.getElementById('dr-ov'),rt:back&&back.it.length===R.it.length};});
ok('방: 열림, 점수, 방 코드 왕복',dr.open&&dr.sc.s>0&&dr.rt,dr);
await p.screenshot({path:OUT+'/pf-dorm.png'});
await p.evaluate(()=>DormRoom.close());
// 4) 축제(?fest=leaf)
await calm();
const fd=await p.evaluate(async()=>{const a=Festival.active();const s=Festival.site;__g.P.x=s.x+2;__g.P.z=s.z+2;await new Promise(r=>setTimeout(r,500));const h=RPGX.hint('');const used=RPGX.interact();
  const btn=[...document.querySelectorAll('#cacts button')].find(b=>/미니게임/.test(b.textContent));btn&&btn.click();await new Promise(r=>setTimeout(r,2500));return {a:a&&a.id,h,used,btn:!!btn,game:!!Festival._game(),cv:!!document.querySelector('#fdGame canvas')};});
ok('축제: 오늘(강제) 단풍 줍기, 힌트, 미니게임 시작',fd.a==='leaf'&&/참여/.test(fd.h)&&fd.used&&fd.btn&&fd.game&&fd.cv,fd);
await p.screenshot({path:OUT+'/pf-fest.png'});
ok('페이지 오류 없음',errs.length===0,errs);
}catch(e){console.error(e);results.push(false);}finally{await b.close();}
console.log(`${results.filter(x=>x).length}/${results.length} passed`);process.exit(results.every(x=>x)?0:1);})();
