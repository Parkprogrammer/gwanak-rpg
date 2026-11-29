// 로딩 화면 스모크 테스트: 진행바, 단계 표시, 수강신청 뒷걸음, 99% 멈춤, 닫힌 뒤 타이틀/게임 진행
// 실행: node tests/run.js tests/loadingtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [w,h,tag] of [[1280,800,'desk'],[390,780,'mob']]){
  const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL,{waitUntil:'commit'});
  await p.waitForSelector('#loadfill',{state:'attached',timeout:60000});
  ok(`[${tag}] 진행바, 샤, 꿀팁 생김`,await p.evaluate(()=>!!(document.querySelector('.ll-key')&&document.getElementById('loadtip').textContent.includes('꿀팁')&&document.getElementById('loadgag').textContent.length>3)));
  await p.waitForTimeout(1500);await p.screenshot({path:`${OUT}/loading-${tag}.png`,timeout:120000});
  // 99% 멈춤을 잡는다: 문구가 전통 문구로 바뀌는 순간
  const seen=await p.waitForFunction(()=>{const g=document.getElementById('loadgag');return g&&g.textContent.includes('99%')&&document.getElementById('loadpct').textContent==='99%';},null,{timeout:120000,polling:50}).then(()=>true,()=>false);
  ok(`[${tag}] 99%에서 멈춤`,seen);
  if(seen&&tag==='desk')await p.screenshot({path:`${OUT}/loading-99.png`,timeout:20000}).catch(()=>{});
  await p.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:30000});
  ok(`[${tag}] 끝나면 닫힘`,true);
  ok(`[${tag}] 게임 시작`,await p.evaluate(()=>!!window.__g));
  ok(`[${tag}] 에러 없음`,errs.length===0,errs.slice(0,3).join(' | '));
  await p.context().close();
}
// 진행 로직 단독: 수강신청 문구가 떠 있으면 진행바가 뒤로 가는지
{const p=await b.newPage();await p.setContent('<div id="loading"><div><h1>t</h1><p id="loadmsg">x</p></div></div>');
 await p.addScriptTag({url:'http://game.local/loading.js'});
 const back=await p.evaluate(async()=>{LoadingLines.progress(60,'t');await new Promise(r=>setTimeout(r,2500));
   const g=document.getElementById('loadgag');g.textContent='';let drop=false,prev=parseInt(document.getElementById('loadpct').textContent);
   // 내부 cur는 문구 교체 때 정해지므로 GAGS 순서를 수강신청으로 몰아 둔다
   LoadingLines.GAGS.splice(0,LoadingLines.GAGS.length,...LoadingLines.GAGS.filter(s=>s.startsWith('수강신청')));
   await new Promise(r=>setTimeout(r,2800));
   for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,220));const v=parseInt(document.getElementById('loadpct').textContent);if(v<prev)drop=true;prev=v;}
   return drop;});
 ok('수강신청 문구 때 진행바 뒷걸음',back);
 const skip=await p.evaluate(async()=>{let done=false;LoadingLines.finish(()=>{done=true;});await new Promise(r=>setTimeout(r,100));
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'a',bubbles:true}));await new Promise(r=>setTimeout(r,1200));return done;});
 ok('키를 누르면 99% 멈춤 건너뜀',skip);}
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
