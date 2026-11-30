// 축제 부스 타이쿤(booth.js) 스모크 테스트: 학생회관 카드에서 열기, 굽기와 뒤집기, 보온판 자동 서빙, 탄 것 버리기, 판 끝 보상
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/boothtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-booth-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Booth&&Booth.ready&&window.MiniGames&&window.__rpg&&__rpg.started,null,{timeout:+process.env.BOOT_TIMEOUT||300000});await p.waitForTimeout(1500);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const open=await p.evaluate(()=>{const g=__g;g.enterBuilding(g.SU);let bt=__acts().find(x=>/축제 부스/.test(x.textContent));
  if(!bt){const hub=__acts().find(x=>/여기서 하는 놀이/.test(x.textContent));if(hub){hub.click();bt=__acts().find(x=>/축제 부스/.test(x.textContent));}}
  if(!bt)return {err:'no btn',bs:__acts().map(x=>x.textContent)};bt.click();return {open:!!(MiniGames.cur&&MiniGames.cur.g.id==='booth')};});
ok('학생회관 카드에서 축제 부스가 열린다',open.open,open);
await p.screenshot({path:OUT+'/booth.png'});
const cook=await p.evaluate(()=>{const MG=MiniGames;MG.cur.manual=true;const g=MG.cur.g;g.start();const s=g.state;s.next=999;s.ev=[];
  const c=g.spawn('fresh');c.order=['jeon','sik'];c.got=[false,false];c.pat=c.pat0=99;
  g.put(0);g.put(3);const warm0=s.warm.slice();for(let i=0;i<120*2.6;i++)MG.sim(1/120);const needFlip=s.grill[0]&&!s.grill[0].flipped&&s.grill[0].p>=0.5;
  g.tapSlot(0);const flipped=s.grill[0].flipped;for(let i=0;i<120*2.7;i++)MG.sim(1/120);const ready=s.grill[0].p>=1;g.tapSlot(0);MG.sim(0.05);
  const r={warm0,needFlip,flipped,ready,served:s.served,rev:s.rev};
  // 안 뒤집으면 탄다, 탄 것은 눌러서 버림
  g.put(0);for(let i=0;i<120*6;i++)MG.sim(1/120);r.burnt=!!(s.grill[0]&&s.grill[0].burnt);g.tapSlot(0);r.tossed=s.grill[0]===null&&s.burnt===1;return r;});
ok('파전: 반쯤에 뒤집기, 다 익으면 보온판, 주문한 손님이 받고 값을 낸다',cook.warm0.join()==='sik'&&cook.needFlip&&cook.flipped&&cook.ready&&cook.served===1&&cook.rev>=8000,cook);
ok('안 뒤집은 파전은 타고, 눌러서 버린다',cook.burnt&&cook.tossed,cook);
const end=await p.evaluate(()=>{const MG=MiniGames,s=MG.cur.g.state;s.next=0;for(let i=0;i<120*95&&!s.over;i++)MG.sim(1/120);
  const r={over:s.over,missed:s.missed,best:Booth.D.best,plays:Booth.D.plays,rate:!!document.querySelector('#mgOv .mgRate')};MG.close();return r;});
ok('90초 뒤 끝나고 기록, 놀아 본 평가 줄이 나온다',end.over&&end.plays===1&&end.best>0&&end.rate&&end.missed>0,end);
const fest=await p.evaluate(()=>{const MG=MiniGames;Booth.open({fest:true});MG.cur.manual=true;const g=MG.cur.g,s=g.state;s.next=999;s.ev=[];const c=g.spawn('kid');c.order=['eomuk'];c.got=[false];c.pat=c.pat0=50;
  g.put(2);for(let i=0;i<120*2.6;i++)MG.sim(1/120);g.tapSlot(0);MG.sim(0.05);const r={rev:s.rev};MG.close();return r;});
ok('축제 주간에는 매출이 1.5배',fest.rev>=3000&&fest.rev%100===0,fest);
ok('미니게임 모음에 등록',await p.evaluate(()=>MiniGames.REG.some(r=>r.id==='booth')));
ok('에러 없음',errs.length===0,errs.slice(0,4).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
