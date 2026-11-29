// 전공 산책(deptshow.js): 학과 소개 카드, 수첩, 연구 이스터에그 스모크
// 사용: flock /tmp/pw.lock node tests/run.js tests/deptshowtest.js /tmp/ds
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:720}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/deptshow/i.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-deptshow-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.__rpg&&__rpg.started&&window.DeptShow&&window.Legends&&window.FunHub&&document.getElementById('loading').hidden,null,{timeout:900000});
await p.waitForTimeout(1500);
const calm=()=>p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{RPG._.R.queue.length=0;}catch(_){}__g.P.inside&&__g.exitBuilding&&__g.exitBuilding();document.getElementById('card').hidden=true;document.querySelectorAll('.cl-ov,#core-ov,#fh-ov').forEach(e=>e.remove());});
await calm();
const d=await p.evaluate(()=>{const D=DeptShow,g=__g;const o={n:D.LIST.length,eggs:D.EGGS.length};
  o.noBuilding=D.LIST.filter(r=>!r[3].some(x=>g.BYDONG.has(x))).map(r=>r[0]);
  o.dot=D.LIST.some(r=>JSON.stringify(r).includes('·'))||JSON.stringify(D.EGGS).includes('·');
  o.pack=Legends.packs.some(x=>x.id==='research');o.inL=D.EGGS.every(e=>Legends.L.eggs.some(x=>x.id===e.id));
  o.codes=D.EGGS.filter(e=>e.code&&/[lm]/.test(e.code)).map(e=>e.id);return o;});
ok('학과 37곳, 연구 이스터에그 22개',d.n===37&&d.eggs===22,d);
ok('모든 학과에 실제 건물이 하나 이상 있다',d.noBuilding.length===0,d.noBuilding);
ok('가운뎃점 없음, 암호에 l과 m 없음',!d.dot&&d.codes.length===0,d);
ok('연구 이스터에그가 전설 팩으로 들어갔다',d.pack&&d.inL,d);
const v=await p.evaluate(()=>{const D=DeptShow;const c0=D.count();const r=D.view('math');const t=document.getElementById('card');const txt=t.textContent;const c1=D.count();D.view('math');const c2=D.count();
  return {r,c0,c1,c2,shown:!t.hidden,hasTag:/영원히 참/.test(txt),hasSpoon:/연구 한 스푼/.test(txt),saved:!!JSON.parse(localStorage.getItem('gwanak-deptshow-v1')).seen.math};});
ok('학과 한 장: 처음 보면 수첩에 적히고 두 번째는 그대로',v.r&&v.c0===0&&v.c1===1&&v.c2===1&&v.shown&&v.hasTag&&v.hasSpoon&&v.saved,v);
await p.screenshot({path:OUT+'/ds-card.png'});
await calm();
const bc=await p.evaluate(()=>{const g=__g;const b=g.BYDONG.get('301');g.enterBuilding(b);const btn=[...document.querySelectorAll('#cacts button')].find(x=>/뭘 연구해요/.test(x.textContent));if(!btn)return {btn:false,acts:[...document.querySelectorAll('#cacts button')].map(x=>x.textContent)};btn.click();
  const items=[...document.querySelectorAll('#cbody [data-ds]')].map(x=>x.getAttribute('data-ds'));const first=document.querySelector('#cbody [data-ds]');first&&first.click();return {btn:true,items,after:document.getElementById('card').textContent.slice(0,60),n:DeptShow.count()};});
ok('건물 카드 단추: 301동은 여러 전공 가운데 고른다',bc.btn&&bc.items.length>=3&&bc.items.includes('cse')&&bc.n===2,bc);
await calm();
const nb=await p.evaluate(()=>{DeptShow.open();const t=document.getElementById('card').textContent;return {today:/오늘의 전공/.test(t),cnt:/2\/37/.test(t),rows:document.querySelectorAll('#cbody .ds-it').length,hub:!!(FunHub.items?FunHub.items.deptshow||FunHub.items.find&&FunHub.items.find(x=>x.id==='deptshow'):true)};});
ok('수첩: 오늘의 전공과 37칸',nb.today&&nb.cnt&&nb.rows===37,nb);
await p.screenshot({path:OUT+'/ds-book.png'});
await calm();
const eg=await p.evaluate(async()=>{const g=__g;const b=g.BYDONG.get('129');g.P.x=b.c?b.c[0]:b.x;g.P.z=(b.c?b.c[1]:b.z)+25;const n0=DeptShow.eggN();for(const k of 'qed')window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));await new Promise(r=>setTimeout(r,800));return {n0,n1:DeptShow.eggN(),has:!!Legends.S.eggs.rs_qed};});
ok('연구 이스터에그: 수리과학연구동 앞에서 qed',eg.n0===0&&eg.n1===1&&eg.has,eg);
ok('오류 없음',errs.length===0,errs);
}catch(e){ok('실행',false,String(e&&e.stack||e));}finally{await b.close();}
console.log(results.every(Boolean)?'ALL PASS':'SOME FAIL');process.exit(results.every(Boolean)?0:1);})();
