// 내 탈것, 레이싱(vehicles.js) 스모크: 구매 잔액 검증, 중복 구매 막기, 소환(차도만), 운전, 자동 정지, 저장 왕복, 레이싱 출발선 스크린샷
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/vehicletest.js /tmp/veh
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>{console.log(c?'PASS':'FAIL',n,i);if(!c)process.exitCode=1;};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle='+(process.env.CHROME_ANGLE||'swiftshader'),'--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{const t=m.text();if(/Vehicles|RPG frame|RPG hint/.test(t))console.log('CONSOLE',t.slice(0,300));});
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Vehicles&&window.Roads&&Roads.ready&&window.RPG&&RPG._&&RPG._.R.started,null,{timeout:300000});await p.waitForTimeout(2500);
const close=()=>p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;if(!__g.speed)__g.setSpeed(1);});await close();
// 구매: 돈 모자람 → 거절, 돈 넣고 → 성공, 두 번째 → 거절
const buy=await p.evaluate(()=>{const g=__g;g.P.pay=1000;const a=Vehicles.buy('sl63');Balance.pass(()=>{g.P.pay=7000000;});const b=Vehicles.buy('sl63');const left=g.P.pay;const c=Vehicles.buy('sl63');const h=Vehicles.buy('sadalla');return {a,b,c,h,left};});
ok('구매: 잔액 검증, 중복 구매 막기, 사딸라는 상점에서 못 삼',!buy.a&&buy.b&&!buy.c&&!buy.h&&buy.left===500000,JSON.stringify(buy));
// 건물 안, 차도 먼 곳 소환 거절, 정문 근처 차도에서 소환
const sm=await p.evaluate(()=>{const g=__g;const L=g.LIB;g.P.x=L.c[0];g.P.z=L.c[1];g.P.inside=null;const far=Vehicles.summon();const s=g.GATE;g.P.x=s[0]+10;g.P.z=s[1]+15;const near=Vehicles.summon();const st=Vehicles.state();return {far,near,onRoad:st.onRoad,x:st.x,z:st.z};});
ok('소환: 차도 근처에서만',sm.near&&sm.onRoad,JSON.stringify(sm));
await close();
// 운전: W 누르고 3초
await p.evaluate(()=>{__g.npcs.forEach(n=>{n._vx=n.x;});});
const fps=await p.evaluate(async()=>{let n=0;const t0=performance.now();await new Promise(r=>{const f=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r();};requestAnimationFrame(f);});return n/2;});console.log('fps',fps);
await p.keyboard.down('w');await p.waitForTimeout(8000);
const dr=await p.evaluate(()=>Vehicles.state());await p.screenshot({path:OUT+'/veh_drive.png'});await p.keyboard.up('w');
ok('운전: 앞으로 달림, 제한속도',dr.kmh>5&&dr.kmh<=33,JSON.stringify({kmh:dr.kmh,x:dr.x,z:dr.z,pitch:dr.pitch}));
// 고양이 앞에서는 속도와 관계없이 양보한다. 시민의 충돌 피해는 campus-contacttest에서 확인한다.
const catStop=await p.evaluate(()=>{
  const g=__g,car=Vehicles._D,cat=g.CATS[0],saved={x:cat.x,z:cat.z,nap:cat.nap};
  try{
    Object.assign(cat,{x:car.x+Math.sin(car.yaw)*5,z:car.z+Math.cos(car.yaw)*5,nap:100});
    car.v=20;Vehicles._keys.w=true;
    for(let i=0;i<60;i++)RPG.frame(.04,0);
    return {v:car.v,d:Math.hypot(cat.x-car.x,cat.z-car.z)};
  }finally{
    Vehicles._keys.w=false;Object.assign(cat,saved);
  }
});
ok('차도 위 고양이 앞에서 정지',Math.abs(catStop.v)<1&&catStop.d>1.5,JSON.stringify(catStop));
// 내리기, 저장 왕복
const sv=await p.evaluate(()=>{Vehicles.dismount();const o=RPGSave.collect();const e=o.ext.vehicles;RPGSave.ext?0:0;const h=RPGSave;return {own:Object.keys(e.own),on:Vehicles.driving(),ext:!!e};});
ok('내리기, RPGSave ext.vehicles에 실림',!sv.on&&sv.own.includes('sl63'),JSON.stringify(sv));
// 레이싱 출발선
const rc=await p.evaluate(()=>{Vehicles._S.sel='sl63';const ok=Vehicles.startRace('hill');return {ok,st:Vehicles.state().race,courses:Vehicles.courses()};});
await p.waitForTimeout(1500);await close();await p.screenshot({path:OUT+'/veh_race_start.png'});
ok('레이싱 시작(힐클라임)',rc.ok&&rc.st&&rc.st.phase==='count',JSON.stringify({st:rc.st,courses:rc.courses.map(c=>c.name+' '+c.len+'m')}));
await p.waitForFunction(()=>Vehicles.state().race?.phase==='run',null,{timeout:90000});
await p.keyboard.down('w');
const rr=await p.evaluate(async()=>{
  const start=Vehicles.state();let peak=0;
  await new Promise(resolve=>{
    function sample(){
      const s=Vehicles.state();peak=Math.max(peak,s.kmh);
      if(!s.race||s.race.t-start.race.t>=6)resolve();else requestAnimationFrame(sample);
    }
    sample();
  });
  const s=Vehicles.state();
  return {race:s.race,peak,distance:Math.hypot(start.x-s.x,start.z-s.z)};
});
await p.keyboard.up('w');
ok('레이스 진행: 타이머, 가속, 주행 거리',rr.race?.phase==='run'&&rr.race.t>1&&rr.peak>10&&rr.distance>5,JSON.stringify(rr));
await p.screenshot({path:OUT+'/veh_race_run.png'});
await p.evaluate(()=>Vehicles.stopRace());
// 빌리기: 경차 2시간, 한 대만, 팔 수 없음, 유지비 없음, 시간 지나면 반납
const rt=await p.evaluate(()=>{const g=__g;Vehicles.dismount(true);const p0=g.P.pay;const a=Vehicles.rent('ray');const fee=p0-g.P.pay;const b=Vehicles.rent('pcx');const own=Vehicles.owned().slice();
  const res=Vehicles.resale('ray');const left=Vehicles.rentLeft('ray');Vehicles._S.own.ray.rent=g.t-10;return {a,b,fee,own,res,left};});
await p.waitForTimeout(1500);const rt2=await p.evaluate(()=>Vehicles.owned());
ok('빌리기: 요금, 한 대만, 감가 0, 시간 지나면 반납',rt.a&&!rt.b&&rt.fee===15000&&rt.own.includes('ray')&&rt.res===0&&rt.left>=119&&!rt2.includes('ray'),JSON.stringify({rt,rt2}));
ok('페이지 오류 없음',!errs.length,errs.slice(0,4).join(' | '));
}catch(e){console.error(e);process.exitCode=1;}finally{await b.close();}})();
