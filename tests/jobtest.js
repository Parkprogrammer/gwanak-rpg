// 새 직업 3종(배달 라이더, 캠퍼스 지킴이, 자하연 오리) 스모크 테스트
// 사용: node tests/run.js tests/jobtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&jobs=all',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i)]);
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const btn=(p,re)=>p.evaluate(s=>{const r=new RegExp(s);const b=[...document.querySelectorAll('#card button')].find(x=>r.test(x.textContent));if(b){b.click();return true;}return false;},re);
async function pick(p,role){await p.evaluate(()=>{RPG._.rolePicker();});await p.evaluate(r=>document.querySelector(`#roleGrid button[data-role=${r}]`).click(),role);await p.waitForTimeout(300);await btn(p,'들어간다|갈아 끼운다');await p.waitForTimeout(1500);await btn(p,'시작하기');}
(async()=>{const b=await chromium.launch({args:ARGS});try{
  const ctx=await b.newContext({viewport:{width:1100,height:700}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/RPG|ASSETS/.test(m.text()))errs.push(m.text().slice(0,200));});
  await p.goto(URL,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.RPG&&RPG._&&window.ASSETS&&ASSETS.ready&&RPGX._jobs,null,{timeout:300000});await p.waitForTimeout(800);
  ok('역할 고르기에 새 직업 3종',await p.evaluate(()=>['rider','guard','duck'].every(r=>document.querySelector(`#roleGrid button[data-role=${r}]`))));

  // 🛵 라이더
  await pick(p,'rider');
  const r1=await p.evaluate(()=>{const J=RPGX._jobs;const g=__g;const p0=g.P.pay;J.riderApp();const offers=J.RD.offers.length;
    document.querySelector('#cacts button').click(); // 첫 주문 수락 (정문 근처라 바로 픽업)
    const o=J.RD.order;const picked=o&&o.picked;if(o)J.deliver(o.b);
    return {kind:g.P.obj.userData.kind,spd:g.P.spdMul,offers,picked,deliv:J.J.deliv,paid:g.P.pay-p0,dongs:J.J.dongs.length,rank:RPGX.rankName()};});
  ok('라이더: 라이더 외형 + 오토바이 속도',r1.kind==='rider'&&r1.spd===2.2,r1);
  ok('라이더: 주문 3개 → 픽업 → 배달 완료, 돈, 동 번호',r1.offers===3&&r1.picked&&r1.deliv>=1&&r1.paid>0&&r1.dongs>=1,r1);
  ok('라이더: 신분 칭호',/배달 라이더, /.test(r1.rank),r1.rank);
  await p.evaluate(()=>__g.closeCard());

  // 🔦 지킴이
  await pick(p,'guard');
  const g1=await p.evaluate(()=>{const J=RPGX._jobs;const g=__g;const H=g.hourOf();const n0=J.J.patrol;J.guardCheck('gate','정문');g.closeCard();
    const k0=J.J.nothing;J.bunkerEvent();document.querySelector('#cacts button').click();g.closeCard();
    g.simStep(0.05,true);
    return {kind:g.P.obj.userData.kind,H,patrol:J.J.patrol-n0,nothing:J.J.nothing-k0,light:!!(J.GD.light&&J.GD.light[0].visible),spd:g.P.spdMul,quest:(g.P.quests[0]||{}).title};});
  ok('지킴이: 밤 9시 이후 출근, 손전등',g1.kind==='guard'&&(g1.H>=21||g1.H<6)&&g1.spd===1,g1);
  ok('지킴이: 순찰 확인 + 「아무것도 없습니다」',g1.patrol===1&&g1.nothing===1&&/순찰/.test(g1.quest||''),g1);
  await p.waitForTimeout(300);
  ok('지킴이: 손전등 켜짐',await p.evaluate(()=>!!(RPGX._jobs.GD.light&&RPGX._jobs.GD.light[0].visible)));

  // 🦆 오리
  await pick(p,'duck');
  const d1=await p.evaluate(()=>{const J=RPGX._jobs;const g=__g;const B=J.DK.babies;return {kind:g.P.obj.userData.kind,scale:g.P.obj.scale.x,babies:B.length,light:!!J.GD.light};});
  ok('오리: 오리 모델, 작은 몸, 아기 오리 5마리, 손전등 꺼짐',d1.kind==='duck'&&d1.scale===0.5&&d1.babies===5&&!d1.light,d1);
  const d2=await p.evaluate(()=>{const J=RPGX._jobs;const g=__g;const b=J.DK.babies[0];g.P.x=b.x+2;g.P.z=b.z;g.closeCard();const hit=RPG.interact();
    return {hit,state:b.state};});
  ok('오리: E로 아기 오리 데려가기',d2.hit&&d2.state==='follow',d2);
  // 따라오게 몇 발짝 걷고 → 자하연으로 순간이동해 귀가
  for(let i=0;i<20;i++){await p.evaluate(i=>{const g=__g;g.P.x+=0.5;RPGX.frame(0.05,0.005);},i);}
  const d3=await p.evaluate(()=>{const J=RPGX._jobs;const g=__g;const b=J.DK.babies[0];const dist=Math.hypot(b.x-g.P.x,b.z-g.P.z);const n0=J.J.ducklings;
    g.P.x=J.DK.home[0];g.P.z=J.DK.home[1];RPGX.frame(0.05,0.005);return {dist:+dist.toFixed(1),home:J.J.ducklings-n0,state:b.state};});
  ok('오리: 아기 오리가 줄지어 따라옴 → 자하연 도착하면 귀가',d3.dist<6&&d3.home===1&&d3.state==='home',d3);
  await p.evaluate(()=>__g.closeCard());await p.screenshot({path:OUT+'/duck.png'});

  // 오리 → 학생: 보통 사람 크기로 돌아옴
  await p.evaluate(()=>RPG._.startRole('student'));await p.waitForTimeout(1500);
  const s1=await p.evaluate(()=>({kind:__g.P.obj.userData.kind,scale:__g.P.obj.scale.x,spd:__g.P.spdMul,babies:RPGX._jobs.DK.babies.length}));
  ok('오리 → 학생 전환: 사람, 보통 크기, 속도 원래대로, 아기 오리 정리',s1.kind==='fresh'&&s1.scale===1&&s1.spd===1&&s1.babies===0,s1);
  ok('페이지 오류 없음',errs.length===0,errs.slice(0,4));
}catch(e){ok('실행',false,String(e).slice(0,300));}finally{await b.close();
  for(const r of results)console.log(r.join(' | '));process.exit(results.some(r=>r[0]==='FAIL')?1:0);}})();
