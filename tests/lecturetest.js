// 수업 듣는 재미 스모크 테스트 (lecture-fun.js)
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/lecturetest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:390,height:760},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(/\[lecture\]/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-lecture-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.LectureFun&&window.__rpg&&__rpg.started,null,{timeout:300000});
await p.evaluate(()=>LectureFun.load());await p.waitForTimeout(500);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
ok('자료 45과목',await p.evaluate(()=>LectureFun.D&&LectureFun.D.courses.length===45));
// 수업 하나를 끝까지
const flow=await p.evaluate(async()=>{const g=__g,bd=g.B.find(b=>b.dong==="25")||g.LECTS[0];g.enterBuilding(bd);
  const cls={name:"미적분학 1",b:bd,h:10,end:11.25,st:"done",room:"25동 101호",prof:g.npcs.find(n=>n.arch==="prof")};g.P.classes.push(cls);
  const step=()=>{const a=document.querySelector('#cacts button.pri');if(a)a.click();return a&&a.textContent;};
  const log=[];LectureFun.openClass(cls);log.push(document.getElementById('cwho').textContent);
  step();log.push(document.getElementById('cwho').textContent);
  const ask=[...document.querySelectorAll('#cacts button')].find(x=>/🙋/.test(x.textContent));if(ask)ask.click();log.push(!!document.querySelector('#lf-ask .lf-box'));
  step();log.push(document.getElementById('cwho').textContent);
  const chips=document.querySelectorAll('#lf-ch button');if(chips.length){const c=LectureFun._test.cur();for(const b of chips)if(c.l.k.includes(b.textContent))b.click();}else step();
  await new Promise(r=>setTimeout(r,50));
  step();const opts=document.querySelectorAll('#lf-op button');const c=LectureFun._test.cur();if(opts.length)opts[c.l.a].click();
  step();log.push(document.getElementById('cwho').textContent);
  return {log,seen:LectureFun.learned(),html:document.getElementById('cbody').innerText.slice(0,200)};});
ok('수업 흐름: 시작, 개념, 질문, 집중, 문제, 정리',flow.seen===1&&/수업 정리/.test(flow.log[flow.log.length-1])&&flow.log[2]===true,flow);
await p.waitForSelector('#lf-mo1 a.lf-a',{timeout:8000}).catch(()=>{});
const lk=await p.evaluate(()=>{const a=[...document.querySelectorAll('#lf-mo1 a.lf-a')];return {n:a.length,ok:a.every(x=>x.target==='_blank'&&x.rel==='noopener noreferrer'&&/^https:/.test(x.href)),t:a.map(x=>x.innerText.replace(/\s+/g,' ')).join(' / ')};});
ok('정리 카드 📚 더 알아보기 링크(새 탭, noopener)',lk.n>=1&&lk.ok,lk);
await p.screenshot({path:OUT+'/수업정리_폰.png'});
// 노트, 찾기
const nb=await p.evaluate(()=>{LectureFun.notebook();const n=document.querySelectorAll('#lf-list .lf-it').length;LectureFun.notebook(null,"극한");const m=document.querySelectorAll('#lf-list .lf-it').length;LectureFun.notebook("calc");return {n,m,t:document.getElementById('cbody').innerText.slice(0,120)};});
ok('배운 것 노트: 45과목, 찾기, 과목 보기',nb.n===45&&nb.m>=1&&/1강/.test(nb.t),nb);
await p.waitForSelector('#lf-mo2 a.lf-a',{timeout:8000}).catch(()=>{});
ok('노트 과목 보기 📚 더 알아보기',await p.evaluate(()=>document.querySelectorAll('#lf-mo2 a.lf-a').length>=3));
await p.screenshot({path:OUT+'/노트_폰.png'});
// 개념 4개 채우고 쪽지시험 → 시험 점수 칸
const qz=await p.evaluate(async()=>{const D=LectureFun.D;for(const id of ["linalg1","econ1","psych1","bio1"])LectureFun.S.seen[id]={d:0,ok:0,s:1,r:0};
  LectureFun.quiz();for(let i=0;i<3;i++){const o=document.querySelectorAll('#lf-op button');if(o.length)o[0].click();const a=document.querySelector('#cacts button.pri');if(a)a.click();}
  const part=LectureFun.examPart();return {part,q:JSON.stringify(LectureFun.S.quiz),t:document.getElementById('cwho').textContent};});
ok('쪽지시험 결과와 주간 시험 점수 칸',/쪽지시험 결과/.test(qz.t)&&Array.isArray(qz.part),qz);
// 청강 단추
const au=await p.evaluate(()=>{const g=__g;const bd=g.B.find(b=>b.dong==="16");g.enterBuilding(bd);return [...document.querySelectorAll('#cacts button')].map(b=>b.textContent).join('|');});
ok('강의동 카드에 청강하기',/청강하기/.test(au),au);
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
