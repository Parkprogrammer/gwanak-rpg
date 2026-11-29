// 고양이 역할을 골랐는데 사람 모델이 나오던 버그 회귀 테스트 (BUG-001)
// 사용: node tests/run.js tests/cattest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i)]);
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const look=p=>p.evaluate(()=>{const o=__g.P.obj;const m=o.userData.model;let h=0;if(m){const T=THREE;const bb=new T.Box3().setFromObject(m);h=+(bb.max.y-bb.min.y).toFixed(2);}
  return {role:__rpg.role,kind:o.userData.kind,scale:o.scale.x,h,assets:window.ASSETS&&ASSETS.stats.player};});
(async()=>{const b=await chromium.launch({args:ARGS});try{
  const ctx=await b.newContext({viewport:{width:1100,height:700}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.RPG&&window.RPG._&&window.ASSETS&&window.ASSETS.ready,null,{timeout:300000});await p.waitForTimeout(800);
  await p.evaluate(()=>{const b=document.querySelector('#roleGrid button[data-role=cat]');if(b)b.click();else RPG._.startRole('cat');}); // 고양이는 히든 신분이라 첫 화면에 없을 수 있다
  await p.waitForTimeout(2500); // 1초마다 도는 역할 감지 루프가 몸을 되돌리지 않는지 두 번 이상 기다린다
  const cat=await look(p);
  ok('고양이 역할 → 고양이 모델',cat.kind==='cat'&&cat.assets==='cat',cat);
  ok('고양이 크기: 사람보다 작다',cat.h>0.3&&cat.h<1.2,cat);
  await p.evaluate(()=>{__g.closeCard();const P=__g.P;__g.camera&&0;});
  await p.screenshot({path:OUT+'/cat_player.png'});
  // 고양이 → 학생으로 바꿔도 거인이 되지 않는다
  await p.evaluate(()=>RPG._.startRole('student'));await p.waitForTimeout(1500);
  const st=await look(p);
  ok('고양이 → 학생 전환: 사람 모델, 보통 크기',st.kind==='fresh'&&st.scale===1&&st.h>1.2&&st.h<2.6,st);
  ok('페이지 오류 없음',errs.length===0,errs.slice(0,3));
}catch(e){ok('실행',false,String(e).slice(0,300));}finally{await b.close();
  for(const r of results)console.log(r.join(' | '));process.exit(results.some(r=>r[0]==='FAIL')?1:0);}})();
