// 휴대폰 터치 자동 테스트: 조이스틱, 두 손가락 확대, 건물 탭→걸어가기→행동 버튼, 셔틀, 부수기
const {chromium,devices}=require('playwright');
const URL=process.argv[2],OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,i]);
const waitFor=async(p,fn,ms,arg)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await p.evaluate(fn,arg))return true;await p.waitForTimeout(250);}return false;};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,150))});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g,null,{timeout:+(process.env.BOOT_TIMEOUT||240000)});await p.waitForTimeout(800);
await p.screenshot({path:OUT+'/m_welcome.png'});
await p.tap('#cacts button');ok('출발하기 탭',await p.evaluate(()=>document.getElementById('card').hidden));
// 역할 고르기(RPG), 명물 발견(투어) 같은 팝업 카드가 E/행동 버튼을 먼저 가져가므로 닫고 진행
for(let i=0;i<3;i++){await p.waitForTimeout(300);await p.evaluate(()=>{document.getElementById('card').hidden=true;});}
ok('터치 모드 켜짐(조이스틱 보임)',await p.evaluate(()=>getComputedStyle(document.getElementById('joy')).display!=='none'));
// 조이스틱: 위로 밀기
const jb=await p.locator('#joy').boundingBox();const p0=await p.evaluate(()=>[__g.P.x,__g.P.z]);
await p.mouse.move(jb.x+jb.width/2,jb.y+jb.height/2);await p.mouse.down();await p.mouse.move(jb.x+jb.width/2,jb.y+5,{steps:5});await p.waitForTimeout(1800);await p.mouse.up();
ok('조이스틱으로 이동',await p.evaluate(q=>Math.hypot(__g.P.x-q[0],__g.P.z-q[1])>2,p0),await p.evaluate(q=>Math.hypot(__g.P.x-q[0],__g.P.z-q[1]).toFixed(1)+'m',p0));
// 두 손가락 확대
const d0=await p.evaluate(()=>__g.camDist);
await p.evaluate(()=>{const c=document.getElementById('c');const ev=(t,id,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch',isPrimary:id===1}));
  ev('pointerdown',1,150,400);ev('pointerdown',2,240,400);for(let i=1;i<=10;i++){ev('pointermove',1,150-i*8,400);ev('pointermove',2,240+i*8,400);}ev('pointerup',1,70,400);ev('pointerup',2,320,400);});
ok('두 손가락으로 확대',await p.evaluate(d=>__g.camDist<d*0.8,d0),await p.evaluate(d=>d.toFixed(0)+'→'+__g.camDist.toFixed(0),d0));
// 건물을 탭하면 걸어가고, 행동 버튼으로 입장
for(let i=0;i<5;i++)await p.tap('#zout');ok('－ 버튼으로 축소',await p.evaluate(()=>__g.camDist>70));
await p.evaluate(()=>{const g=__g;const lib=g.NAMED.find(b=>/^중앙도서관/.test(b.name));{const dv=new THREE.Vector3();g.camera.getWorldDirection(dv);const L=Math.hypot(dv.x,dv.z)||1;const f=g.freeSpot(lib.c[0]-dv.x/L*40,lib.c[1]-dv.z/L*40,lib.c[0],lib.c[1]);g.P.x=f[0];g.P.z=f[1];}/* 카메라가 보는 방향 앞쪽에 건물이 오도록 선다 */window.__lib=lib;});await p.waitForTimeout(2500);
const sp=await p.evaluate((()=>{for(let y=Math.max(innerHeight*0.25,document.getElementById('hud').getBoundingClientRect().bottom+40);y<innerHeight*0.85;y+=18)for(let x=20;x<innerWidth-20;x+=18){const el=document.elementFromPoint(x,y);if(!el||el.id!=='c')continue;const b=__g.pick(x,y);if(b&&b.name&&__g.pick(x+8,y+8)===b&&__g.pick(x-8,y-8)===b){window.__lib=b;return [x,y,b.label];}}return null;}));
if(sp){await p.touchscreen.tap(sp[0],sp[1]);}
const near=await waitFor(p,()=>!document.getElementById('hint').hidden&&document.getElementById('hint').innerText.includes('들어가기'),90000);/* swiftshader는 초당 2~3프레임이라 넉넉히 */
ok('건물 탭 → 걸어가서 들어가기 안내',!!sp&&near,JSON.stringify(sp)+' '+await p.evaluate(()=>document.getElementById('hint').innerText+' / '+(__g.P.mtB?__g.P.mtB.label:'')));
if(near){await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.tap('#hint');}ok('행동 버튼으로 입장',await p.evaluate(()=>!!__g.P.inside));
await p.screenshot({path:OUT+'/m_inside.png'});
const ex=await p.evaluate(()=>{const b=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent==='나가기');return !!b;});if(ex)await p.tap('#cacts button:has-text("나가기")');
ok('탭으로 나가기',await p.evaluate(()=>!__g.P.inside));
// 셔틀: 정류장에서 행동 버튼
await p.evaluate(()=>{const g=__g;const s=g.STOPS[2];g.P.x=s.c[0]+5;g.P.z=s.c[1]+3;g.setSpeed(4);});
const bus=await waitFor(p,()=>!document.getElementById('hint').hidden&&document.getElementById('hint').innerText.includes('셔틀 타기'),90000);
if(bus){await p.evaluate(()=>{document.getElementById('card').hidden=true;});await p.tap('#hint');}ok('행동 버튼으로 셔틀 탑승',await p.evaluate(()=>!!__g.P.riding));
if(bus){await p.tap('#cacts button >> nth=0');}
ok('목적지 탭',await p.evaluate(()=>document.getElementById('card').hidden&&!!__g.P.busDest));
const off=await waitFor(p,()=>!__g.P.riding,120000);ok('자동 하차',off);
await p.evaluate(()=>__g.setSpeed(1));
// 부수기: 버튼과 탭
await p.tap('#smBtn');ok('부수기 모드 켜기',await p.evaluate(()=>__g.SM.on&&getComputedStyle(document.getElementById('joy')).display==='none'));
await p.tap('#weapons button >> nth=1');
await p.evaluate(()=>{const g=__g;const lib=__lib;{const dv=new THREE.Vector3();g.camera.getWorldDirection(dv);const L=Math.hypot(dv.x,dv.z)||1;const f=g.freeSpot(lib.c[0]-dv.x/L*60,lib.c[1]-dv.z/L*60,lib.c[0],lib.c[1]);g.P.x=f[0];g.P.z=f[1];}/* 카메라가 보는 방향 앞쪽에 건물이 오도록 선다 */});await p.waitForTimeout(2500);
const tp=await p.evaluate((()=>{for(let y=Math.max(innerHeight*0.25,document.getElementById('hud').getBoundingClientRect().bottom+40);y<innerHeight*0.85;y+=18)for(let x=20;x<innerWidth-20;x+=18){const el=document.elementFromPoint(x,y);if(!el||el.id!=='c')continue;const b=__g.pick(x,y);if(b&&b.name&&__g.pick(x+8,y+8)===b&&__g.pick(x-8,y-8)===b){window.__lib=b;return [x,y,b.label];}}return null;}));
if(tp)for(let i=0;i<3;i++){await p.touchscreen.tap(tp[0],tp[1]);await p.waitForTimeout(250);}
ok('탭으로 건물 타격',await p.evaluate(()=>__g.SM.score>0),await p.evaluate(()=>'점수 '+__g.SM.score)+' '+JSON.stringify(tp));
await p.waitForTimeout(1200);await p.screenshot({path:OUT+'/m_smash.png'});
await p.tap('#weapons button:has-text("결과 보기")');ok('결과 보기 탭',await p.evaluate(()=>!document.getElementById('card').hidden));
ok('가로 스크롤 없음',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok('콘솔 오류 없음',errs.length===0,errs.slice(0,4).join(' | '));
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);
await b.close();})();
