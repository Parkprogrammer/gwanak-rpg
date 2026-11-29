// 이동 편의(movement.js), 총장(president.js), 택시(taxi.js) 테스트: 비밀번호 창 → 인증(가짜 presidentAuth) → 순간이동, 되돌리기, 탈것 속도, 자동 달리기, 비행, 벽 통과, 패널 스크린샷
// 실행: NODE_PATH=... flock /tmp/pw.lock node tests/run.js tests/movetest.js /tmp/mv
// 실제 총장 비밀번호는 쓰지 않는다: 테스트마다 무작위 키를 만들고 window.__net.presidentAuth를 가짜로 바꾼다.
const {chromium}=require('playwright');const fs=require('fs');
const URL=(process.argv[2]||'http://game.local/index.html')+'?role=president&server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);console.log(c?'PASS':'FAIL',n,i);};
const KEY='t-'+Math.random().toString(36).slice(2,10);
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Move&&window.President&&window.__net&&document.getElementById('pr-key'),null,{timeout:240000});
const pre=await p.evaluate(()=>({role:RPG._.R.role,on:President.on,reg:!!(window.RPGRoles&&RPGRoles.get('president'))}));
ok('?role=president → 역할은 등록(hidden)되지만 비밀번호 전에는 미적용',pre.role!=='president'&&!pre.on&&pre.reg,JSON.stringify(pre));
await p.evaluate(k=>{__net.presidentAuth=async v=>({ok:v===k,msg:v===k?'테스트 키 확인':'총장 비밀번호가 맞지 않아요.'});},KEY);
await p.fill('#pr-key','wrong-key');await p.keyboard.press('Enter');await p.waitForTimeout(800);
const bad=await p.evaluate(()=>({role:RPG._.R.role,msg:(document.getElementById('pr-msg')||{}).textContent||'',on:President.on}));
ok('틀린 비밀번호 → 거절',bad.role!=='president'&&!bad.on&&/맞지/.test(bad.msg),JSON.stringify(bad));
await p.fill('#pr-key',KEY);await p.keyboard.press('Enter');await p.waitForFunction(()=>window.President.on,null,{timeout:20000}).catch(()=>{});
const good=await p.evaluate(()=>({role:RPG._.R.role,on:President.on,tag:RPG._.ROLES.president&&RPG._.ROLES.president.tag,crown:!!document.getElementById('pr-crown')}));
ok('맞는 비밀번호 → 총장 적용',good.role==='president'&&good.on,JSON.stringify(good));
const closeAll=()=>p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;document.querySelectorAll('#tour-stamp,#tour-note').forEach(e=>e.hidden=true);});
await p.waitForTimeout(800);await closeAll();
// 순간이동 + 되돌리기
const t1=await p.evaluate(()=>{const g=__g,a=[g.P.x,g.P.z];President.tp('중앙도서관');const L=g.LIB,d=g.NODES[L.door]||L.c;return {a,b:[g.P.x,g.P.z],d:Math.hypot(g.P.x-d[0],g.P.z-d[1])};});
ok('장소 이름으로 순간이동',t1.d<30,JSON.stringify(t1));
const t2=await p.evaluate(a=>{Move.back();return Math.hypot(__g.P.x-a[0],__g.P.z-a[1]);},t1.a);
ok('되돌리기',t2<3,'d='+t2.toFixed(1));
const t3=await p.evaluate(()=>{const r=President.search('301');return r.length?r[0].label:null;});
ok('검색: 동 번호',!!t3,String(t3));
const ic=await p.evaluate(()=>{let got=null;Move.interceptNextWalk((x,z)=>{got=[x,z];});__g.walkTo(10,20,null);return got;});
ok('지도 순간이동용 walkTo 가로채기',ic&&ic[0]===10,JSON.stringify(ic));
// 탈것 속도: 같은 길을 걸어서/킥보드로 일정 시간 가며 이동 거리 비교
const run=async ride=>p.evaluate(async ride=>{const g=__g;Move.ride(ride);g.setSpeed(4);const s=g.GATE;g.P.x=s[0]+14;g.P.z=s[1]-10;const L=g.LIB,d=g.NODES[L.door];g.walkTo(d[0],d[1],null);
  let sum=0,lx=g.P.x,lz=g.P.z;const t0=performance.now();while(performance.now()-t0<5000){await new Promise(r=>setTimeout(r,100));sum+=Math.hypot(g.P.x-lx,g.P.z-lz);lx=g.P.x;lz=g.P.z;}g.P.mt=null;g.P.route=[];Move.ride(false);g.setSpeed(1);return sum;},ride);
const dw=await run(false),dr=await run(true);
ok('탈것: 걷기보다 1.6배 이상 빠름',dr>dw*1.6,`걷기 ${dw.toFixed(0)}m, 킥보드 ${dr.toFixed(0)}m (×${(dr/Math.max(1,dw)).toFixed(2)})`);
// 킥보드 타고 스크린샷
await p.evaluate(()=>{const g=__g;Move.ride(true);const s=g.GATE;g.P.x=s[0]+20;g.P.z=s[1]-14;});await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/mv_ride.png'});
await p.evaluate(()=>Move.ride(false));
// 공유 킥보드 요금, 배터리, 쿨타임 (총장 권한을 잠깐 끄고 일반 손님으로)
const sc=await p.evaluate(async()=>{const g=__g,W=ms=>new Promise(r=>setTimeout(r,ms));President.PS.on=false;g.P.pay=20000;const s=g.GATE;Move.tp(s[0]+14,s[1]-10,{toast:false});
  const ok1=Move.scooter(true);const pay1=g.P.pay;document.getElementById('card').hidden=true;g.skipMinutes(3);await W(1200);const st1=Move.scooterState();const pay2=g.P.pay;
  g.skipMinutes(13);await W(1200);const st2=Move.scooterState();const ok2=Move.scooter(true);President.PS.on=true;return {ok1,unlock:20000-pay1,perMin3:pay1-pay2,bat1:st1.battery,on2:st2.on,cool:st2.cooldown,ok2};});
ok('공유 킥보드: 잠금 해제 500원 + 분당 요금',sc.ok1&&sc.unlock===500&&sc.perMin3>=200&&sc.bat1<1,JSON.stringify(sc));
ok('공유 킥보드: 배터리 바닥 → 자동 반납 + 쿨타임',!sc.on2&&sc.cool>0&&sc.ok2===false,JSON.stringify(sc));
// 자동 달리기: R 키
await p.evaluate(()=>{const g=__g;g.setSpeed(4);const s=g.GATE;g.P.x=s[0]+14;g.P.z=s[1]-10;});const a0=await p.evaluate(()=>[__g.P.x,__g.P.z]);
await p.keyboard.press('r');await p.waitForTimeout(3500);
const au=await p.evaluate(a=>({auto:Move.state().auto,d:Math.hypot(__g.P.x-a[0],__g.P.z-a[1])}),a0);
ok('R → 자동 달리기로 계속 이동',au.auto&&au.d>8,JSON.stringify(au));
await p.keyboard.down('s');await p.waitForTimeout(500);await p.keyboard.up('s');
ok('S → 자동 달리기 멈춤',!(await p.evaluate(()=>Move.state().auto)));
// 달리기 고정
await p.keyboard.press('CapsLock');await p.waitForTimeout(400);const lk=await p.evaluate(()=>({lock:Move.state().lock,shift:!!__g.keys.shift}));await p.keyboard.press('CapsLock');
ok('CapsLock → 달리기 고정',lk.lock&&lk.shift,JSON.stringify(lk));
// 비행 + 벽 통과
const fl=await p.evaluate(async()=>{const g=__g;g.setSpeed(1);Move.setFree({fly:true,alt:30});await new Promise(r=>setTimeout(r,2500));const st=Move.state();return {alt:st.alt,on:st.free.on};});
ok('F7 비행: 고도가 올라감',fl.on&&fl.alt>5,JSON.stringify(fl));
await p.screenshot({path:OUT+'/mv_fly.png'});
const nc=await p.evaluate(()=>{const g=__g;Move.setFree({fly:false,noclip:true});const L=g.LIB;Move.tp(L.c[0],L.c[1],{toast:false});const inside=!!g.buildingAt(g.P.x,g.P.z);Move.setFree({noclip:false});const out=!g.buildingAt(g.P.x,g.P.z);return {inside,out};});
ok('벽 통과: 건물 안에 섰다가 끄면 밖으로',nc.inside&&nc.out,JSON.stringify(nc));
// 시간, 날씨, 보스 미리보기
const tm=await p.evaluate(async()=>{const t0=__g.t;await President.skipTo(t0+90);return __g.t-t0;});
ok('시간 넘기기 (+90분)',tm>=89,'Δ'+tm.toFixed(1));
const wx=await p.evaluate(()=>{President.setWeather('rain');return !!(window.Mind?Mind.W.rain:document.body.classList.contains('mind-rain'));});
ok('날씨: 비',wx);
await p.evaluate(()=>{President.setWeather('clear');const g=__g;President.tp('행정관');});
const bs=await p.evaluate(async()=>{for(let i=0;i<20&&!window.GwanakBoss;i++)await new Promise(r=>setTimeout(r,300));if(!window.GwanakBoss)return 'no boss-fx';President.bossSpawn('midterm');President.bossHit(30,false);return {g:!!President.PS&&true,hp:document.querySelector('#pr-panel')?1:0};});
ok('보스 미리보기 소환, 때리기',bs&&bs!=='no boss-fx',JSON.stringify(bs));
// 택시: 부르기 → 도착 → 탑승 → 차도로 운행 → 빨리 감기 → 하차
await p.evaluate(()=>{Move.setFree({fly:false,noclip:false});const g=__g;g.setSpeed(4);const s=g.GATE;Move.tp(s[0]+14,s[1]-10,{toast:false});document.getElementById('card').hidden=true;});
const tp0=await p.evaluate(()=>{const g=__g,L=g.LIB,d=g.NODES[L.door];const pl=Taxi.plan(g.P.x,g.P.z,d[0],d[1]);Taxi.go(d[0],d[1],'중앙도서관');return {pl,st:Taxi.state().st,pres0:Taxi.fareOf(3000)};});
ok('택시 plan(), 부르기',tp0.pl.ok&&tp0.pl.dist>100&&tp0.st==='coming',JSON.stringify(tp0));
let ts=null;for(let i=0;i<40;i++){await p.waitForTimeout(1000);ts=await p.evaluate(()=>Taxi.state());if(ts.st==='waiting'||ts.st==='riding')break;}
ok('택시가 와서 섬',ts&&(ts.st==='waiting'||ts.st==='riding'),JSON.stringify(ts));
await p.evaluate(()=>{const s=Taxi.state();__g.P.x=s.x;__g.P.z=s.z;});await p.waitForTimeout(1500);
const r0=await p.evaluate(()=>({st:Taxi.state().st,riding:Taxi.riding(),x:__g.P.x,z:__g.P.z}));
ok('가까이 가면 탑승',r0.st==='riding'&&r0.riding,JSON.stringify(r0));
await p.waitForTimeout(4000);await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.screenshot({path:OUT+'/mv_taxi.png'});
const r1=await p.evaluate(a=>({d:Math.hypot(__g.P.x-a.x,__g.P.z-a.z),rd:Taxi.state().rideDist,where:document.getElementById('where').textContent}),r0);
ok('택시가 차도를 따라 달림',r1.d>20&&r1.rd>20,JSON.stringify(r1));
const r2=await p.evaluate(()=>{Taxi.fastForward();const g=__g,L=g.LIB,d=g.NODES[L.door];return {st:Taxi.state().st,taxi:Taxi.riding(),d:Math.hypot(g.P.x-d[0],g.P.z-d[1]),walking:!!g.P.mt};});
ok('빨리 감기 → 목적지 근처 길가에 내림',!r2.taxi&&r2.d<tp0.pl.walk+40,JSON.stringify(r2));
ok('총장은 요금 무료',tp0.pres0===0,'fare '+tp0.pres0);
await p.evaluate(()=>{__g.setSpeed(1);__g.P.mt=null;__g.P.route=[];});
await p.evaluate(()=>{President.open('tp');});await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/mv_panel.png'});
ok('총장 패널 열림',await p.evaluate(()=>!!document.querySelector('#pr-panel:not([hidden]) .tabs')));
const real=errs.filter(e=>!/WebGL|GPU|context/i.test(e));ok('페이지 오류 없음',real.length===0,real.slice(0,3).join(' | '));
}catch(e){ok('예외 없이 끝남',false,e.message);}finally{await b.close();
  const f=results.filter(r=>r[0]==='FAIL').length;console.log(`\n${results.length-f}/${results.length} PASS`);fs.writeFileSync(OUT+'/movetest.json',JSON.stringify(results,null,1));process.exit(f?1:0);}})();
