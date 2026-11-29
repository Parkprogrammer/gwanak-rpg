// 스킬 확장 스모크 테스트(브라우저): 스킬트리 8갈래 화면, 월드 기술 배우기와 키 1, 직업 고유 기술, 빠른 칸 버튼, 스크린샷 1장
// 사용: node tests/run.js tests/skillstest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>console.log(c?'PASS':'FAIL',n,c?'':JSON.stringify(i));
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
(async()=>{const b=await chromium.launch({args:ARGS});try{
const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPG&&window.RPG._&&window.RPGJobs&&window.Skills&&window.Tree,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}});
await p.evaluate(()=>{RPGJobs.begin('hiker',{quiet:true});__g.closeCard();});await p.waitForTimeout(500);
const r=await p.evaluate(()=>{Tree.addSrc(()=>300);__rpg.lv=30;for(const id of ["body0","body16","body17","food0","food3"])Tree.learn(id);__g.closeCard();
  const s0=__g.P.spdMul||1;window.dispatchEvent(new KeyboardEvent("keydown",{key:String(Skills.Z.bar.indexOf("sprint")+1),bubbles:true}));Skills._tick();
  return {nodes:Object.keys(Tree.NODES).length,bar:Skills.Z.bar,s0,s1:__g.P.spdMul,slope:__g.P.slopeMul,mp:Math.round(Vitals.mp),btn:document.querySelectorAll('#sk-bar button').length,job:Skills.jobList('hiker').map(j=>j.n)};});
ok('트리 192노드, 질주 키로 속도 배율',r.nodes===192&&r.s1>r.s0*1.3,r);
ok('빠른 칸 버튼이 보인다',r.btn>=2,r);
const c=await p.evaluate(()=>{Tree.open("body");document.querySelector('[data-tn="body17"]').dispatchEvent(new MouseEvent("click",{bubbles:true}));return document.getElementById('cbody').innerText.slice(0,400);});
ok('노드 설명: 지금, 다음 단계',/지금/.test(c)&&/다음 단계/.test(c),c);
await p.screenshot({path:OUT+'/skills-tree.png'});
const j=await p.evaluate(()=>{Tree.open("job");return document.getElementById('cbody').innerText.slice(0,600);});
ok('직업 탭에 고유 기술',/능선 감각/.test(j),j);
ok('페이지 오류 없음',!errs.length,errs);
}finally{await b.close();}})();
