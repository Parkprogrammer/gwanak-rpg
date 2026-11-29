// 차 빼기 퍼즐(parking.js) 스모크 테스트: 문제 24개가 모두 풀리고 최소 이동 수가 맞는지, 주차장 팻말과 E, 밀기 규칙, 힌트대로 풀면 탈출, 별과 저장
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/parkingtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-parking-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ParkingPuzzle&&ParkingPuzzle.ready&&window.MiniGames&&window.__rpg&&__rpg.started,null,{timeout:+process.env.BOOT_TIMEOUT||300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const lv=await p.evaluate(()=>{const P=ParkingPuzzle,bad=[];let n=0;for(const t of ['easy','mid','hard'])P.LEVELS[t].forEach(([s,opt],i)=>{n++;const cars=P.parse(s);const a=cars[0];const r=P.solve(cars,cars.map(c=>c.pos));if(!(a.id==='A'&&a.h&&a.len===2&&a.fix===2&&r&&r[0]===opt))bad.push(t+i+':'+(r&&r[0])+'/'+opt);});return {n,bad};});
ok('문제 24개가 모두 풀리고 최소 이동 수가 맞다',lv.n===24&&lv.bad.length===0,lv);
const lot=await p.evaluate(async()=>{const P=ParkingPuzzle,g=__g;if(!P.lots.length)return {err:'no lots'};const l=P.lots[0];g.P.inside=null;g.P.x=l.c[0]+2;g.P.z=l.c[1];RPGX.frame(1);await new Promise(r=>setTimeout(r,60));
  const near=!!P.nearLot(),tag=!!l.tag&&l.tag.visible;g.interact();const card=/차 빼기/.test(document.getElementById('cwho').textContent);const bt=[...document.querySelectorAll('#cacts button')].find(x=>/쉬움 1번/.test(x.textContent));if(bt)bt.click();
  return {lots:P.lots.length,near,tag,card,open:!!(MiniGames.cur&&MiniGames.cur.g.id==='parking')};});
ok('주차장에 가면 팻말이 보이고 E로 열린다',lot.lots>=5&&lot.near&&lot.tag&&lot.card&&lot.open,lot);
await p.screenshot({path:OUT+'/parking-start.png'});
const play=await p.evaluate(()=>{const MG=MiniGames,g=MG.cur.g;MG.cur.manual=true;const s=g.state;const o={};
  // 가로 차는 세로로 안 움직이고, 막힌 칸으로는 못 간다
  const A=s.cars[0];s.sel=0;const p0=s.p.slice();g.key('ArrowUp',true);o.axis=s.p.join()===p0.join();o.blocked=g.move(0,4)===false||s.p[0]<4;
  if(s.p[0]!==p0[0]){s.p=p0.slice();s.moves=0;s.undo=[];}
  // 힌트대로 끝까지
  let guard=0;while(!s.over&&guard++<60){const r=g.solve();if(!r||!r[1])break;g.move(r[1][0],r[1][1]);}
  MG.sim(1);return Object.assign(o,{over:s.over,moves:s.moves,opt:s.opt,stars:s.stars,saved:JSON.parse(localStorage.getItem('gwanak-parking-v1')).done.easy0,rate:!!document.querySelector('#mgOv .mgRate')});});
ok('차는 놓인 방향으로만 움직이고 막히면 못 간다',play.axis&&play.blocked,play);
ok('최소 수로 풀면 탈출, 별 셋, 저장, 👍/👎',play.over&&play.moves<=play.opt+1&&play.stars===3&&play.saved===3&&play.rate,play);
await p.screenshot({path:OUT+'/parking-clear.png'});
const more=await p.evaluate(()=>{const MG=MiniGames;[...document.querySelectorAll('#mgRow button')].find(x=>/^다음$/.test(x.textContent.trim())).click();const g=MG.cur.g,s=g.state;const idx=g.idx;
  // 끌어서 밀기와 되돌리기, 힌트를 쓰면 별 둘까지
  const r=g.solve();const [ci,cq]=r[1];const c=s.cars[ci];const cell=q=>{const x=c.h?q:c.fix,y=c.h?c.fix:q;return [30+x*50+25,92+y*50+25];};const a=cell(s.p[ci]),b2=cell(cq);g.tap(a[0],a[1]);g.drag(b2[0],b2[1]);g.release();const dragged=s.p[ci]===cq&&s.moves===1;
  [...document.querySelectorAll('#mgRow button')].find(x=>/되돌리기/.test(x.textContent)).click();const undone=s.moves===0&&s.p[ci]!==cq;
  [...document.querySelectorAll('#mgRow button')].find(x=>/힌트/.test(x.textContent)).click();const hinted=s.hint&&!!s.hintMv;let guard=0;while(!s.over&&guard++<60){const q=g.solve();g.move(q[1][0],q[1][1]);}
  MG.close();return {idx,dragged,undone,hinted,stars:s.stars,reg:MG.REG.some(x=>x.id==='parking')};});
ok('다음 문제, 끌어서 밀기, 되돌리기, 힌트(별 둘까지), 모음 등록',more.idx===1&&more.dragged&&more.undone&&more.hinted&&more.stars===2&&more.reg,more);
ok('에러 없음',errs.length===0,errs.slice(0,4).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
