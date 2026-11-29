// 직업 이야기 스모크 테스트: 자료 불러오기, 단계 조건 연결, 걸음 진행과 선택, 날마다 할 일, 직업 숙련, 직업 행동, 수첩 화면, 저장
// 사용: NO_ASSETS=1 node tests/run.js tests/jobqueststest.js [출력폴더]   (자료만 보려면 node tests/jobquestscheck.js)
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&jobs=all',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:420,height:820}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/jobquests/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPGJobs&&window.JobQuests&&window.JobsExt,null,{timeout:300000});
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}JobQuests.load();});
await p.waitForFunction(()=>JobQuests.D,null,{timeout:60000});
const r1=await p.evaluate(()=>{RPGJobs.begin('hiker',{quiet:true});__g.closeCard();RPG._.R.queue.length=0;JobQuests.hookLadder();
  const conds=JobsExt.conds('hiker',1).map(c=>c.d);const c0=JobQuests.cur('hiker').d;
  const o=JobQuests._test.complete(1);const s=JobQuests.Z.r.hiker;return {conds,c0,i:s.i,flag:s.f.fast,jx:s.jx};});
ok('등산객: 단계 1 조건에 이야기와 숙련, 첫 걸음 선택(깃발) 뒤 다음 걸음',r1.conds.some(d=>/📒/.test(d))&&r1.conds.some(d=>/🌱/.test(d))&&r1.i===1&&r1.flag===1&&r1.jx>=60,r1);
const r2=await p.evaluate(()=>{const j=JobQuests.D.jobs.hiker;JobQuests._test.daily(j.daily[0].id);const lv0=JobQuests.jlv('hiker');JobQuests.jxAdd('hiker',400);
  JobQuests.open();const h=document.getElementById('cbody').innerHTML;const acts=[...document.querySelectorAll('#cacts button')].map(b=>b.textContent);
  return {dd:Object.keys(JobQuests.Z.r.hiker.dd).length,lv0,lv1:JobQuests.jlv('hiker'),bar:/직업 숙련/.test(h),how:/성장해요/.test(h),acts};});
ok('날마다 할 일 완료, 숙련 Lv 오름, 수첩에 숙련 막대와 성장 안내, 직업 행동 버튼',r2.dd===1&&r2.lv1>r2.lv0&&r2.bar&&r2.how&&r2.acts.some(a=>/야호/.test(a)),r2);
await p.screenshot({path:OUT+'/jobquests-notebook.png'});
const r3=await p.evaluate(()=>{__g.closeCard();JobQuests.doAct();const sv=JobQuests.collect();JobQuests.apply(sv);return {i:JobQuests.Z.r.hiker.i,jx:JobQuests.Z.r.hiker.jx};});
ok('직업 행동 오류 없음, 저장과 불러오기',r3.i===1&&r3.jx>=400,r3);
const r4=await p.evaluate(()=>{const bad=[];for(const r of Object.keys(JobQuests.D.jobs)){if(!RPG._.ROLES[r])continue;try{RPGJobs.begin(r,{quiet:true});__g.closeCard();RPG._.R.queue.length=0;JobQuests.open();__g.closeCard();
  const st=JobQuests.cur(r);if(st&&st.at&&!JobQuests.place(st.at))bad.push(r+':'+st.at);for(const d of JobQuests.D.jobs[r].daily)if(d.at&&!JobQuests.place(d.at))bad.push(r+':'+d.id);}catch(e){bad.push(r+' '+e.message);}}return bad;});
ok('모든 신분: 수첩 열기, 자리 찾기 오류 없음',r4.length===0,r4.slice(0,8));
ok('페이지 오류 없음',errs.length===0,errs.slice(0,5));
}catch(e){console.log('FAIL 예외',e.message);results.push(false);}finally{await b.close();}
console.log(`${results.filter(Boolean).length}/${results.length}`);process.exit(results.every(Boolean)?0:1);})();
