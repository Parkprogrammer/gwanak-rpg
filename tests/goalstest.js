// 목표 수첩 스모크 테스트: 도전 과제 ★, 숙련도, 오늘의 의뢰, 겸직 콤보, 주간 목표 다음 단계, 저장
// 사용: NO_ASSETS=1 node tests/run.js tests/goalstest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&jobs=all',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/RPG/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPGJobs&&window.RPGGoals&&window.RPGX&&RPGX._goals,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}});
const def=await p.evaluate(()=>{const Z=RPGX._goals;const roles=Object.keys(Z.GOALS);return {n:roles.length,each:roles.every(r=>Z.GOALS[r].length===8&&Z.GOALS[r].every(g=>g.th.length===3&&g.th[0]<=g.th[1]&&g.th[1]<=g.th[2])),ids:roles.every(r=>new Set(Z.GOALS[r].map(g=>g.id)).size===8),known:roles.every(r=>!!RPG._.ROLES[r]),daily:roles.every(r=>Z.GOALS[r].filter(g=>g.day>0).length>=3),combos:Z.COMBOS.every(c=>Z.GOALS[c[0]]&&Z.GOALS[c[1]])};});
ok('과제 정의: 신분 17종 × 8개, 문턱 3단계, 의뢰용 3개 이상, 콤보 대상 유효',def.n===17&&def.each&&def.ids&&def.known&&def.daily&&def.combos,def);
// 모든 신분의 값 함수가 오류 없이 돈다
const run=await p.evaluate(()=>{const Z=RPGX._goals;const bad=[];for(const r of Object.keys(Z.GOALS)){RPGJobs.begin(r,{quiet:true});__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;RPG._.R.queue.length=0;for(const g of Z.GOALS[r]){try{const v=g.f();if(typeof v!=='number'||isNaN(v))bad.push(r+':'+g.id+'='+v);}catch(e){bad.push(r+':'+g.id+' '+e.message);}}Z.checkStars();Z.rollDaily();if(!Z.Z.daily||Z.Z.daily.role!==r||Z.Z.daily.items.length!==3)bad.push(r+': daily');}return bad;});
ok('17개 신분 모두: 값 함수, 별 판정, 오늘의 의뢰가 오류 없이 동작',run.length===0,run.slice(0,6));
// 등산객: 스탬프, 오르막으로 별
const st=await p.evaluate(()=>{const Z=RPGX._goals,g=__g;RPGJobs.begin('hiker',{quiet:true});g.closeCard();RPG._.R.queue.length=0;Z.Z.stars.hiker={};const pay0=g.P.pay;for(const c of RPG._.HIKE.slice(0,5))__rpg.stamps.add(c.id);__rpg.climb=1300;Z.checkStars();
  return {stamps:Z.Z.stars.hiker.stamps,climb:Z.Z.stars.hiker.climb,total:Z.starsOf('hiker'),paid:g.P.pay-pay0,rank:RPGGoals.rank('hiker')};});
ok('등산객: 스탬프 5개 → ★★, 오르막 1300m → ★★, 보상 지급',st.stamps===2&&st.climb===2&&st.total>=4&&st.paid>=12000,st);
// 숙련도와 특전
const rk=await p.evaluate(()=>{const Z=RPGX._goals;const m0=RPGX.xpMul();Z.Z.stars.hiker={stamps:3,climb:3,guide:0,summit:0,walk:0,talks:0,meals:0,days:0};const m1=RPGX.xpMul();const r1=RPGGoals.rank('hiker');Z.Z.stars.hiker.guide=3;Z.Z.stars.hiker.summit=3;const s0=RPGX.staRefund();const r2=RPGGoals.rank('hiker');
  Z.Z.stars.rider={deliv:3,ontime:3};Z.checkStars();return {m0,m1,r1,r2,s0,combo:Z.Z.combos.includes('rider+hiker'),m2:RPGX.xpMul()};});
ok('숙련(★6): 경험치 +5%, 달인(★12): 체력 환급, 라이더+등산객 숙련 → 겸직 콤보',rk.r1==='숙련'&&rk.m1>rk.m0&&rk.r2==='달인'&&rk.s0>=0.1&&rk.combo&&rk.m2>rk.m1,rk);
// 오늘의 의뢰 완료 → 개근
const dl=await p.evaluate(()=>{const Z=RPGX._goals,g=__g;Z.rollDaily();const D=Z.Z.daily;for(const it of D.items)it.base=-1e9;const pay0=g.P.pay;Z.checkDaily();return {done:D.items.every(i=>i.done),all:D.all,streak:Z.Z.streak,paid:g.P.pay-pay0};});
ok('오늘의 의뢰 3개 완료 → 개근 1일, 보상',dl.done&&dl.all&&dl.streak===1&&dl.paid>=10000,dl);
// 주간 목표 다음 단계
const tr=await p.evaluate(()=>{const Z=RPGX._goals;const g0=RPG._.ROLES.hiker.goals.map(x=>x[2]);__rpg.weekDone=true;__rpg.stamps=new Set(RPG._.HIKE.map(c=>c.id));__rpg.climb=5000;__rpg.cnt.guide=9;__rpg.cnt.summit=2;Z.checkTier();const g1=RPG._.ROLES.hiker.goals.map(x=>x[2]);return {g0,g1,tier:Z.Z.tier.hiker};});
ok('주간 목표 완수 뒤 2단계: 목표치 1.6배, 한 번짜리 목표는 그대로',tr.tier===1&&tr.g1[1]>tr.g0[1]&&tr.g1[3]===tr.g0[3],tr);
// 수첩 화면
const ui=await p.evaluate(()=>{document.getElementById('goalBtn').click();const a={t:document.getElementById('cwho').innerText,rows:document.querySelectorAll('.zg .it').length,daily:document.querySelectorAll('.zd li').length,body:document.getElementById('cbody').innerText.slice(0,60)};
  [...document.querySelectorAll('#cacts button')].find(x=>/다른 신분/.test(x.textContent)).click();const ov=document.querySelectorAll('#zov button').length;__g.closeCard();return {a,ov,side:!!document.getElementById('goalSec')};});
ok('목표 수첩 카드: 과제 8줄, 오늘의 의뢰, 전체 보기 17칸, 옆 패널',/목표 수첩/.test(ui.a.t)&&ui.a.rows===8&&ui.a.daily>=3&&ui.ov===17&&ui.side,ui);
// 저장, 불러오기
const sv=await p.evaluate(()=>{const Z=RPGX._goals,g=__g;const s0=Z.starsOf('hiker'),c0=Z.Z.combos.length;RPGSave.save('2',true);Z.Z.stars={};Z.Z.combos=[];Z.Z.tier={};const okk=RPGSave.load('2');g.closeCard();return {okk,s0,s1:Z.starsOf('hiker'),c0,c1:Z.Z.combos.length,tier:Z.Z.tier.hiker,goal:RPG._.ROLES.hiker.goals[1][2]};});
ok('저장: 별, 콤보, 단계가 세이브에 들어가고 복원',sv.okk&&sv.s1===sv.s0&&sv.s0>0&&sv.c1===sv.c0&&sv.tier===1&&sv.goal>800,sv);
// 실제 프레임에서 걸음, 대화 집계
await p.evaluate(()=>{const g=__g;RPG._.R.queue.length=0;document.getElementById('card').hidden=true;const t=RPGX._goals.tr();window.__w0=t.walk;window.__t0=t.talks;g.P.x+=5;});await p.waitForTimeout(1500);
const live=await p.evaluate(()=>{const g=__g;const n=g.npcs.find(n=>n.arch==='fresh');n.vis=true;n.x=g.P.x+2;n.z=g.P.z+2;g.openTalk(n);const t=RPGX._goals.tr();g.closeCard();return {walk:t.walk-window.__w0,talks:t.talks-window.__t0};});
ok('걸음, 대화가 실제로 세어진다',live.walk>=4&&live.walk<30&&live.talks===1,live);
await p.screenshot({path:OUT+'/goals.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
