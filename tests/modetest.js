// mode.js 점검: 혼자 하기 ↔ 함께하기를 오가도 두 모드의 진행이 섞이지 않는지(페이지를 떠나며 하는 저장 포함),
// 함께하기에서 배속, 시간 건너뛰기가 막히는지. 사용: node tests/run.js tests/modetest.js
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1000,height:650}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ready=async()=>{await p.waitForFunction(()=>window.__g&&window.__net&&window.RPGSave&&window.GwanakMode&&GwanakMode.mode&&document.querySelector('#cacts button'),null,{timeout:240000});await p.waitForTimeout(2500);};
const start=lvXp=>p.evaluate(x=>{[...document.querySelectorAll('#card button')].find(b=>/바로 시작/.test(b.textContent)).click();document.getElementById('card').hidden=true;if(x)RPG._.xp(x,'테스트');document.getElementById('card').hidden=true;RPGSave.save('auto',true);return __rpg.lv;},lvXp);
const sw=async m=>{await p.evaluate(m=>GwanakMode.switchTo(m),m);await p.waitForTimeout(1500);await ready();};
const info=()=>p.evaluate(()=>({mode:GwanakMode.mode,saves:RPGSave.list().filter(s=>!s.empty).map(s=>s.level),mclock:!!window.__mclock,speed:__g.speed}));
const out=[];const ok=(c,m,x)=>{out.push((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));};
await p.goto(URL,{waitUntil:'commit'});await ready();
await p.evaluate(()=>localStorage.setItem('gwanak-field-v1','{"v":1,"m":123}'));
const lv=await start(400);let i=await info();ok(i.mode==='single'&&lv>1&&!i.mclock,'혼자 하기로 시작, 진행 만들기',i);
await sw('multi');i=await info();ok(i.mode==='multi'&&i.saves.length===0&&i.mclock&&i.speed===1,'함께하기: 빈 진행으로 시작, 공동 시계 ×1',i);
const r=await p.evaluate(()=>{const g=__g,t=g.t,st=g.P.st;g.setSpeed(0);const s0=g.speed;g.setSpeed(16);g.skipMinutes(60);return {s0,s1:g.speed,dt:Math.round(g.t-t),dst:+(st-g.P.st).toFixed(1),toasts:document.querySelectorAll('#toasts .toast').length};});
ok(r.s0===1&&r.s1===1&&r.dt===0&&r.dst>0&&r.dst<=8,'함께하기: 정지, 배속, 건너뛰기 안 됨, 대신 체력이 조금 든다',r);
await start(0);
const rests=await p.evaluate(()=>{
  const g=__g, dorm=g.DORMS[0];
  const previousTime=g.t,previousStamina=g.P.st;
  function rest(minute,stamina){
    g.t=minute;g.P.st=stamina;
    g.renderBuildingCard(dorm);
    const button=[...document.querySelectorAll('#cacts button')].find(b=>b.textContent.trim()==='자기');
    if(!button)throw Error('기숙사 수면 버튼이 없습니다');
    const cap=window.Vitals?Vitals.stMax:100;
    button.click();
    return {st:g.P.st,cap,time:g.t,night:localStorage.getItem('gwanak.net.slept')};
  }
  const first=rest(300,25),again=rest(300,30),next=rest(1740,25);
  g.t=previousTime;g.P.st=previousStamina;
  return {first,again,next};
});
ok(rests.first.st===rests.first.cap&&rests.first.time===300&&rests.first.night==='0','함께하기: 첫날 새벽 수면으로 시각을 유지하며 체력 회복',rests.first);
ok(rests.again.st===45&&rests.again.time===300&&rests.next.st===rests.next.cap&&rests.next.time===1740&&rests.next.night==='1','함께하기: 같은 밤은 15 회복하고 다음 밤에는 다시 완전히 회복',rests);
await sw('single');i=await info();ok(i.mode==='single'&&i.saves.length===1&&i.saves[0]===lv&&!i.mclock,'혼자 하기로 돌아오면 아까 진행 그대로',i);
await sw('multi');i=await info();ok(i.mode==='multi'&&i.saves.length===1&&i.saves[0]<lv,'함께하기로 가면 함께하기 진행 그대로(혼자 하기 진행이 넘어오지 않음)',i);
ok(await p.evaluate(()=>localStorage.getItem('gwanak-field-v1')==='{"v":1,"m":123}'&&!Object.values(JSON.parse(localStorage.getItem('gwmode.v1')).stash).some(b=>'gwanak-field-v1' in b)),'현장(GPS) 기록은 모드를 바꿔도 그대로(모드 칸에 들어가지 않음)');
// 다른 탭에서 모드를 바꾸면 이 탭은 멈추고 저장하지 않는다
const p2=await ctx.newPage();await p2.goto(URL+'?mode=single',{waitUntil:'commit'});await p2.waitForFunction(()=>window.GwanakMode&&GwanakMode.mode,null,{timeout:240000});await p.waitForTimeout(1500);
const st=await p.evaluate(()=>{const before=localStorage.getItem('gwanak.rpg.v2.auto');try{RPGSave.save('auto',true);localStorage.setItem('gwanak.zz.test','1');}catch(e){}return {overlay:!!document.getElementById('gw-mode-stale'),same:localStorage.getItem('gwanak.rpg.v2.auto')===before,blocked:localStorage.getItem('gwanak.zz.test')==null,mode2:JSON.parse(localStorage.getItem('gwmode.v1')).data};});
ok(st.overlay&&st.same&&st.blocked&&st.mode2==='single','다른 탭이 모드를 바꾸면 이 탭은 안내를 띄우고 진행을 저장하지 않는다',st);await p2.close();
ok(!errs.length,'페이지 오류 없음',errs.slice(0,3));
console.log(out.join('\n'));await b.close();process.exit(out.some(x=>x.startsWith('FAIL'))?1:0);})();
