// BUG-003 회귀 테스트: 건물에 못 들어가는 역할(고양이, 오리)과 야간 직업의 「오늘 할 일」 문구
// 사용: node tests/run.js tests/todotest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i)]);
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const todoAt=(p,role,hour)=>p.evaluate(([r,h])=>{RPG._.startRole(r);__g.closeCard();const g=__g;g.t=Math.floor(g.t/1440)*1440+h*60;g.simStep(0.01,true);g.markSide();return r;},[role,hour])
  .then(()=>p.waitForFunction(()=>!/아기 오리 찾기|사라진 치즈/.test(document.getElementById('todo').innerText)||__rpg.role==='student'||__rpg.role==='duck',null,{polling:300,timeout:20000}).catch(()=>{}))
  .then(()=>p.waitForTimeout(1500)).then(()=>p.evaluate(()=>document.getElementById('todo').innerText));
(async()=>{const b=await chromium.launch({args:ARGS});try{
  const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.RPG&&RPG._&&window.RPGX&&RPGX._jobs,null,{timeout:+(process.env.BOOT_TIMEOUT||240000)});await p.waitForTimeout(500);
  for(const [role,want] of [['cat','볕 남은 곳'],['duck','갈대숲'],['guard','야간 순찰']]){
    const t=await todoAt(p,role,21.5);
    ok(`${role}: 밤 할 일이 역할에 맞음`,t.includes(want)&&!t.includes('관악사(9xx동)')&&!t.includes('근무지에서 퇴근'),t.slice(0,200));
    if(role!=='guard')ok(`${role}: '식당 건물에서 E' 없음`,!t.includes('식당 건물에서 E'),t.slice(0,200));}
  const s=await todoAt(p,'student',21.5);
  ok('학생: 기본 문구 그대로',s.includes('관악사(9xx동)')&&s.includes('식당 건물에서 E'),s.slice(0,200));
  ok('페이지 오류 없음',errs.length===0,errs.slice(0,3));
}catch(e){ok('실행',false,String(e).slice(0,300));}finally{await b.close();
  for(const r of results)console.log(r.join(' | '));process.exit(results.some(r=>r[0]==='FAIL')?1:0);}})();
