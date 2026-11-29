// 팩차기 스모크 테스트: 05학번 선배, 작은 화면, 혼자 차기, 주고받기, 기록 저장
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/packtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/Pack/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-pack-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.PackGame&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const t=await p.evaluate(async()=>{const g=__g,K=PackGame;g.t=Math.floor(g.t/1440)*1440+13*60;const c=K.senior.c;g.P.x=c[0]+2;g.P.z=c[1]+2;await new Promise(r=>setTimeout(r,900));K.frame();RPG._.R.queue.length=0;document.getElementById('card').hidden=true;const vis=K.senior.obj.visible;const h=RPGX.hint('');RPGX.interact();
  return {vis,h,t:document.getElementById('cwho').innerText,body:document.getElementById('cbody').innerText.slice(0,40),btns:[...document.querySelectorAll('#cacts button')].map(x=>x.textContent)};});
ok('05학번 선배가 낮에 학생회관 앞에 있고 E로 말을 건다',t.vis&&/팩차기 하지 않을래/.test(t.h)&&/05학번 선배/.test(t.t)&&/팩차기 하지 않을래/.test(t.body)&&t.btns.length===4,t);
const solo=await p.evaluate(async()=>{const g=__g,K=PackGame;const sp0=g.speed;[...document.querySelectorAll('#cacts button')].find(x=>/혼자/.test(x.textContent)).click();const open=!!document.getElementById('pkCv');const paused=g.speed===0;
  K.state.manual=true;for(let i=0;i<60*12;i++){const s=K.state;if(s.over)break;s.px=s.pack.x;if(s.pack.vy>0&&s.pack.y>318&&s.pack.y<342)K.kick();K.sim(1/60);}
  const n=K.state.n;K.state.px=5;K.state.tx=null;for(let i=0;i<60*8&&!K.state.over;i++)K.sim(1/60);await new Promise(r=>setTimeout(r,700));
  return {open,paused,n,over:K.state.over,best:K.S.best,tip:document.getElementById('pkTip').textContent,sp0};});
ok('혼자 차기: 작은 화면이 뜨고 시간이 멈춘다, 맞춰 차면 개수가 오르고 떨어지면 끝',solo.open&&solo.paused&&solo.n>=4&&solo.over&&solo.best===solo.n&&/개/.test(solo.tip),solo);
await p.screenshot({path:OUT+'/팩차기.png'});
const rally=await p.evaluate(async()=>{const g=__g,K=PackGame;K.start('rally');K.state.manual=true;for(let i=0;i<60*14;i++){const s=K.state;if(s.over)break;if(s.turn==='me'){s.px=Math.max(130,s.pack.x);if(s.pack.vy>0&&s.pack.y>318&&s.pack.y<342&&Math.abs(s.pack.x-s.px)<40)K.kick();}K.sim(1/60);}
  const n=K.state.n;K.close();return {n,rally:K.S.rally,closed:!document.getElementById('pkOv'),speed:g.speed,plays:K.S.plays};});
ok('주고받기: 선배가 되받아 차서 랠리가 이어진다, 닫으면 시간이 다시 흐른다',rally.n>=2&&rally.closed&&rally.speed>0,rally);
const sv=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gwanak-pack-v1'));return {s,word:window.Lexicon?Lexicon.W.some(w=>w[0]==='pack'):null};});
ok('기록 저장, 관악어 사전에 "팩차기" 추가',sv.s&&sv.s.best>=4&&sv.s.plays>=1&&sv.word===true,sv);
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
