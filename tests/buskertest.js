// 버스킹 스모크 테스트(브라우저): 버스커로 자하연에서 곡 연주(줄 톡), 관객 메시, 잼 패드, 기술 등록, 스크린샷 1장
// 사용: node tests/run.js tests/buskertest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>console.log(c?'PASS':'FAIL',n,c?'':JSON.stringify(i));
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'];
(async()=>{const b=await chromium.launch({args:ARGS});try{
const p=await (await b.newContext({viewport:{width:900,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPGJobs&&window.Busker&&window.Skills&&window.JobsExt,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}});
await p.evaluate(()=>{RPGJobs.begin('busker',{quiet:true});__g.closeCard();const c=__g.JAHA.p;const x=c.reduce((s,q)=>s+q[0],0)/c.length,z=c.reduce((s,q)=>s+q[1],0)/c.length;
  __g.P.inside=null;__g.P.x=x+30;__g.P.z=z;});await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const ok=Busker.start(3);return {ok,btn:!document.getElementById('bk-btn').hidden,cls:document.body.classList.contains('busk-on'),reg:Skills.jobList('busker').map(j=>j.n)};});
ok('자하연에서 곡 시작, 🎸 버튼, 키 막기 클래스',r.ok&&r.btn&&r.cls,r);
ok('Skills에 버스커 기술 등록',r.reg.length>=4,r);
for(let i=0;i<40;i++){await p.evaluate(()=>{const P=Busker._._P();if(!P)return;const t=P.now();const n=P.notes.find(n=>n.hit<0&&Math.abs(n.t-t)<0.05);if(n){const cv=document.getElementById('bkC');const rc=cv.getBoundingClientRect();
  cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:rc.left+rc.width*(n.lane+0.5)/4,clientY:rc.top+50,bubbles:true}));}});await p.waitForTimeout(120);}
const c=await p.evaluate(()=>{const P=Busker._._P();return {st:P&&P.st,crowd:Busker._.CR.list.length,draw:Busker._.CR.mesh&&Busker._.CR.mesh.body.count};});
ok('맞춘 음이 있고 관객이 모인다',c.st&&c.st.p+c.st.g>0&&c.crowd>0,c);
await p.screenshot({path:OUT+'/busker.png'});
const j=await p.evaluate(()=>{Busker.stop();__g.closeCard();const ok=Busker.jam('hype');for(let i=0;i<6;i++)Busker._.note(i%8);return {ok,pads:document.querySelectorAll('#cbody [data-n]').length,n:Busker._._J()&&Busker._._J().n};});
ok('잼: 패드 8개, 음이 들어감',j.ok&&j.pads===8&&j.n===6,j);
const e=await p.evaluate(()=>{Busker._.jamEnd();return {txt:document.getElementById('cbody').innerText.slice(0,200),pl:Busker.S.plays,cls:document.body.classList.contains('busk-on')};});
ok('잼 정산, 키 막기 풀림',e.pl>=1&&!e.cls,e);
ok('페이지 오류 없음',!errs.length,errs);
}finally{await b.close();}})();
