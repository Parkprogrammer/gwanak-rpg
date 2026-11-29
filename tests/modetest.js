// mode.js 점검: 혼자 하기 ↔ 함께하기를 오가도 두 모드의 진행이 섞이지 않는지(페이지를 떠나며 하는 저장 포함),
// 함께하기에서 배속, 시간 건너뛰기가 막히는지. 사용: node tests/run.js tests/modetest.js
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ready=async()=>{await p.waitForFunction(()=>window.__g&&window.__net&&window.RPGSave&&window.GwanakMode&&GwanakMode.mode&&document.querySelector('#cacts button'),null,{timeout:240000});await p.waitForTimeout(2500);};
const start=lvXp=>p.evaluate(x=>{[...document.querySelectorAll('#card button')].find(b=>/바로 시작/.test(b.textContent)).click();document.getElementById('card').hidden=true;if(x)RPG._.xp(x,'테스트');document.getElementById('card').hidden=true;RPGSave.save('auto',true);return __rpg.lv;},lvXp);
const sw=async m=>{await p.evaluate(m=>GwanakMode.switchTo(m),m);await p.waitForTimeout(1500);await ready();};
const info=()=>p.evaluate(()=>({mode:GwanakMode.mode,saves:RPGSave.list().filter(s=>!s.empty).map(s=>s.level),mclock:!!window.__mclock,speed:__g.speed}));
const out=[];const ok=(c,m,x)=>{out.push((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));};
await p.goto(URL,{waitUntil:'commit'});await ready();
const lv=await start(400);let i=await info();ok(i.mode==='single'&&lv>1&&!i.mclock,'혼자 하기로 시작, 진행 만들기',i);
await sw('multi');i=await info();ok(i.mode==='multi'&&i.saves.length===0&&i.mclock&&i.speed===4,'함께하기: 빈 진행으로 시작, 공동 시계 ×4',i);
const r=await p.evaluate(()=>{const g=__g,t=g.t,st=g.P.st;g.setSpeed(0);const s0=g.speed;g.setSpeed(16);g.skipMinutes(60);return {s0,s1:g.speed,dt:Math.round(g.t-t),dst:+(st-g.P.st).toFixed(1),toasts:document.querySelectorAll('#toasts .toast').length};});
ok(r.s0===4&&r.s1===4&&r.dt===0&&r.dst>0&&r.dst<=8,'함께하기: 정지, 배속, 건너뛰기 안 됨, 대신 체력이 조금 든다',r);
await start(0);await sw('single');i=await info();ok(i.mode==='single'&&i.saves.length===1&&i.saves[0]===lv&&!i.mclock,'혼자 하기로 돌아오면 아까 진행 그대로',i);
await sw('multi');i=await info();ok(i.mode==='multi'&&i.saves.length===1&&i.saves[0]<lv,'함께하기로 가면 함께하기 진행 그대로(혼자 하기 진행이 넘어오지 않음)',i);
ok(!errs.length,'페이지 오류 없음',errs.slice(0,3));
console.log(out.join('\n'));await b.close();process.exit(out.some(x=>x.startsWith('FAIL'))?1:0);})();
