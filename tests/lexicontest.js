// 관악어 사전, 상징 스모크 테스트: 낱말 조건, 정장 조각, 느티나무, 백학, 광클의 9시, 저장
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/lexicontest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/Lexicon/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-lexicon-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Lexicon&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
const calm=()=>p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;});
await calm();
const def=await p.evaluate(()=>{const L=Lexicon;const bad=[];for(const w of L.W){try{w[4]();}catch(e){bad.push(w[0]+': '+e.message);}}return {n:L.W.length,ids:new Set(L.W.map(w=>w[0])).size,bad,emb:L.EMB.length,tree:!!L.TREE};});
ok('낱말 43개(팩차기 포함), 조건 함수 오류 없음, 정장 조각 4개, 느티나무',def.n===43&&def.ids===43&&def.bad.length===0&&def.emb===4&&def.tree,def);
const w=await p.evaluate(async()=>{const L=Lexicon,g=__g;g.P.x=g.GATE[0]+3;g.P.z=g.GATE[1]+3;for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,1100));document.getElementById('card').hidden=true;RPG._.R.queue.length=0;L.frame();}return L.S.w.slice();});
ok('정문에 가면 샤, ㄱㅅㄷ이 사전에 실린다',w.includes('sha')&&w.includes('gsd'),w);
await calm();
const em=await p.evaluate(()=>{const L=Lexicon,g=__g;const out=[];for(const e of L.EMB){g.P.x=e.c[0]+2;g.P.z=e.c[1]+2;document.getElementById('card').hidden=true;RPG._.R.queue.length=0;const h=RPGX.hint('');RPGX.interact();out.push(/조각/.test(h)&&/정장 조각/.test(document.getElementById('cwho').innerText));}document.getElementById('card').hidden=true;return {out,n:L.S.emb.length};});
ok('정장 조각 4개를 E로 모은다',em.out.every(Boolean)&&em.n===4,em);
const tr=await p.evaluate(()=>{const L=Lexicon,g=__g;g.P.x=L.TREE.c[0]+3;g.P.z=L.TREE.c[1]+3;RPG._.R.queue.length=0;document.getElementById('card').hidden=true;const h=RPGX.hint('');RPGX.interact();const t=document.getElementById('cwho').innerText;document.getElementById('card').hidden=true;L.craneStart();return {h,t,tree:L.S.tree,crane:L.S.crane};});
ok('느티나무 아래 쉬기, 백학 날리기',/느티나무/.test(tr.h)&&/느티나무/.test(tr.t)&&tr.tree===1&&tr.crane===1,tr);
const ck=await p.evaluate(async()=>{const L=Lexicon,g=__g;g.enterBuilding(g.LIB);const b=[...document.querySelectorAll('#cacts button')].find(x=>/광클/.test(x.textContent));if(!b)return {err:'no btn'};b.click();for(let i=0;i<800;i++){await new Promise(r=>setTimeout(r,10));if(document.getElementById('ckClock').textContent==='09:00:00')break;}
  [...document.querySelectorAll('#cacts button')].find(x=>/신청/.test(x.textContent)).click();const msg=document.getElementById('ckMsg').textContent;g.exitBuilding();return {msg,click:L.S.click,best:L.S.best};});
ok('광클의 9시: 정각에 누르면 기록',ck.click===1&&ck.best>=0&&ck.best<1500&&/ms/.test(ck.msg),ck);
await calm();
const ui=await p.evaluate(()=>{document.getElementById('lxBtn').click();const a={t:document.getElementById('cwho').innerText,n:document.querySelectorAll('#lxG button').length,open:document.querySelectorAll('#lxG button:not([disabled])').length};document.querySelector('#lxG button:not([disabled])').click();const wc=document.getElementById('cwho').innerText;__g.closeCard();window.dispatchEvent(new Event('beforeunload'));const sv=JSON.parse(localStorage.getItem('gwanak-lexicon-v1'));return {a,wc,sv:{w:sv.w.length,emb:sv.emb.length}};});
ok('사전 화면 43칸, 낱말 카드, 저장',/관악어 사전/.test(ui.a.t)&&ui.a.n===43&&ui.a.open>=2&&/📖/.test(ui.wc)&&ui.sv.w>=2&&ui.sv.emb===4,ui);
await p.evaluate(()=>Lexicon.book());await p.waitForTimeout(9000);await p.screenshot({path:OUT+'/관악어-사전.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
