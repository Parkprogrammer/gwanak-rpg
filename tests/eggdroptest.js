// 에그 드랍(eggdrop.js) 스모크 테스트: 공대 건물 버튼, 무게 한도, 맨몸은 깨지고 잘 감싸면 산다, 낙하산은 느려진다, 끝나면 좋아요 줄
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/eggdroptest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-eggdrop-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.EggDrop&&EggDrop.ready&&window.MiniGames&&window.__rpg&&__rpg.started,null,{timeout:+process.env.BOOT_TIMEOUT||300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const btn=await p.evaluate(()=>{const g=__g;const b=g.BYDONG.get('301');g.enterBuilding(b);const t=[...document.querySelectorAll('#cacts button')].find(x=>/에그 드랍/.test(x.textContent));if(!t)return 'no btn';t.click();
  const s=[...document.querySelectorAll('#cacts button')].find(x=>/달걀을 받는다/.test(x.textContent));if(!s)return 'no intro';const note=/창의설계축전/.test(document.getElementById('cbody').textContent);s.click();return MiniGames.cur&&MiniGames.cur.g.id==='eggdrop'&&note?'ok':'not open';});
ok('301동 카드에서 에그 드랍이 열린다',btn==='ok',btn);
await p.screenshot({path:OUT+'/eggdrop-build.png'});
const lim=await p.evaluate(()=>{const g=MiniGames.cur.g;for(let i=0;i<3;i++)g.tap(100,100+1*38+10);g.tap(100,100+6*38+10);const d=g.state.design;const w=EggDrop.stats(d).w,bubble=d.bubble,jumper=d.jumper||0;g.tap(340,100+1*38+10);return {w,bubble,jumper,after:g.state.design.bubble};});
ok('무게 한도 60g을 넘는 재료는 안 붙는다, −로 뺀다',lim.w<=60&&lim.bubble===3&&lim.jumper===0&&lim.after===2,lim);
const run=(d,fl)=>p.evaluate(([d,fl])=>{const MG=MiniGames,g=MG.cur.g,or=Math.random;Math.random=()=>0.99;try{g.start();MG.cur.manual=true;g.setDesign(d,fl);g.drop();const s=g.state;s.bird=false;s.wind=0;
    for(let i=0;i<120*60&&!s.over;i++){s.wind=0;s.kl=s.x>s.tx+3;s.kr=s.x<s.tx-3;MG.sim(1/120);}return {over:s.over,res:s.res,v:+s.impact.toFixed(1),vs:+s.vs.toFixed(1),score:s.score,miss:Math.round(s.miss),judge:s.judge};}finally{Math.random=or;}},[d,fl]);
const bare=await run({},0);ok('맨몸으로 3층에서 떨어뜨리면 계란후라이',bare.over&&bare.res==='fry'&&bare.score===0,bare);
const good=await run({bubble:2,tape:2},0);ok('뽁뽁이 둘과 테이프면 3층에서 산다',good.res==='ok'&&good.score>=60,good);
const top0=await run({bubble:1,tape:2},2),top1=await run({chute:2,paper:2,tape:2},2);
ok('꼭대기는 어렵다: 뽁뽁이 하나로는 깨지고, 낙하산이 있으면 느려져서 산다',top0.res==='fry'&&top1.res==='ok'&&top1.v<top0.v*0.5&&top1.score>good.score,{top0,top1});
await p.screenshot({path:OUT+'/eggdrop-land.png'});
ok('끝나면 심사평과 👍/👎, 기록 저장',await p.evaluate(()=>!!document.querySelector('#mgOv .mgRate')&&/조교/.test(document.getElementById('mgTip').textContent)&&EggDrop.D.best>0&&EggDrop.D.top>=1&&JSON.parse(localStorage.getItem('gwanak-eggdrop-v1')).saves>=2));
ok('모음에 등록',await p.evaluate(()=>{MiniGames.close();return MiniGames.REG.some(r=>r.id==='eggdrop');}));
ok('에러 없음',errs.length===0,errs.slice(0,4).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
