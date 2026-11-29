// 캐릭터 꾸미기(custom.js) 스모크 테스트: 옷장 열기, 항목 바꾸기, 해금 잠금, 프리셋, 저장, 멀티용 look
// 실행: node tests/run.js tests/customtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL+'?role=skip&server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Custom&&window.ASSETS&&ASSETS.ready&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(600);
await p.evaluate(()=>{__g.closeCard&&__g.closeCard();try{GameMenu.hideTitle&&GameMenu.hideTitle();GameMenu.resume&&GameMenu.resume();}catch(e){}});
ok('처음엔 역할 기본 차림',await p.evaluate(()=>!Custom.S.on&&Custom.pub()===null));
await p.evaluate(()=>Custom.open());await p.waitForTimeout(500);
ok('옷장 열림',await p.evaluate(()=>Custom.isOpen&&!!document.querySelector('#cz-prev canvas')));
await p.click('#cz [data-tab="fit"]');await p.click('#cz [data-k="fit"][data-v="varsity"]');await p.click('#cz [data-k="top"][data-v="#e71d36"]');
ok('과잠, 빨강 적용',await p.evaluate(()=>Custom.S.on&&Custom.S.fit==='varsity'&&Custom.S.top==='#e71d36'&&!!__g.P.obj.userData.model));
await p.click('#cz [data-tab="hat"]');await p.click('#cz [data-k="hat"][data-v="gradcap"]');
ok('학사모는 잠김(레벨 10), 입어 보기만',await p.evaluate(()=>Custom.S.hat!=='gradcap'&&/레벨 10/.test(document.getElementById('cz-note').textContent)&&document.getElementById('cz-try').classList.contains('on')));
await p.click('#cz [data-k="hat"][data-v="beanie"]');await p.click('#cz [data-tab="hand"]');await p.click('#cz [data-k="hand"][data-v="tumbler"]');
ok('비니, 텀블러 적용',await p.evaluate(()=>Custom.S.hat==='beanie'&&Custom.S.hand==='tumbler'));
await p.screenshot({path:OUT+'/custom-panel.png'});
await p.click('#cz [data-tab="pre"]');await p.click('#cz [data-pre="exam"]');
ok('추천 차림(시험기간)',await p.evaluate(()=>Custom.S.fit==='hood'&&Custom.S.face==='mask'));
const look=await p.evaluate(()=>Custom.pub());
ok('멀티용 look',look&&look.kind==='c'&&/^#[0-9a-f]{6}$/i.test(look.top)&&look.fit==='hood',JSON.stringify(look));
ok('남의 모습 만들기',await p.evaluate(l=>{const m=Custom.avatar(l);return !!(m&&m.isGroup&&m.userData.rig)&&Custom.avatar({body:'#3f6fb5'})===null;},look));
await p.keyboard.press('Escape');await p.waitForTimeout(200);
ok('Esc로 닫힘, 배지',await p.evaluate(()=>!Custom.isOpen&&__g.P.badges.has('custom_first')));
await p.keyboard.press('v');await p.waitForTimeout(300);ok('V로 열림',await p.evaluate(()=>Custom.isOpen));
await p.evaluate(()=>{Custom.unlockAll=true;Custom.preset('grad');Custom.close();});
ok('전부 해금 시 학사모',await p.evaluate(()=>Custom.S.hat==='gradcap'&&Custom.pub().hat==='gradcap'));
ok('저장됨',await p.evaluate(()=>JSON.parse(localStorage.getItem('gwanak-custom-v1')).fit==='blazer'));
// 모든 항목이 오류 없이 만들어지는지, 옷장 칸
const built=await p.evaluate(()=>{let n=0;const bad=[];for(const k of Object.keys(Custom.OPTS))for(const [v] of Custom.OPTS[k]){try{const l=Object.assign({kind:'c'},{[k]:v});const m=Custom.avatar(l);if(!m)bad.push(v);else{n++;ASSETS.forget(m);m.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}}catch(e){bad.push(v+':'+e.message);}}return {n,bad};});
ok('모든 항목 만들기',built.bad.length===0&&built.n>160,built.n+'개 '+built.bad.join(','));
ok('항목 수(새 꾸미기 포함)',await p.evaluate(()=>Custom.count()>=170),String(await p.evaluate(()=>Custom.count())));
await p.evaluate(()=>{Custom.preset('winter');Custom.set('pet','petpigeon');Custom.set('fx','fxnote');Custom.set('w',1.15);Custom.keep(0);Custom.preset('eng');Custom.wear(0);});
ok('옷장 칸 저장, 꺼내 입기',await p.evaluate(()=>Custom.S.fit==='padding'&&Custom.S.pet==='petpigeon'&&Custom.S.w===1.15&&Custom.pub().fx==='fxnote'));
await p.evaluate(()=>Custom.open());await p.click('#cz [data-tab="pet"]');await p.waitForTimeout(700);await p.screenshot({path:OUT+'/custom-pal.png'});await p.evaluate(()=>Custom.close());
await p.evaluate(()=>{Custom.random();Custom.reset();});
ok('기본 차림으로 되돌리기',await p.evaluate(()=>!Custom.S.on&&Custom.pub()===null));
// 가까이서 한 장: 프리셋 입고 카메라 앞
await p.evaluate(()=>{Custom.unlockAll=true;Custom.preset('busk');});await p.waitForTimeout(1500);
await p.screenshot({path:OUT+'/custom-world.png'});
// 처음에 꾸미기: 역할 카드의 버튼, 역할을 고른 뒤 한 번 저절로 열림
const q=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();q.on('pageerror',e=>errs.push('pageerror2: '+e.message));
await q.goto(URL+'?custom=first&server=off',{waitUntil:'commit'});
await q.waitForFunction(()=>window.__g&&window.Custom&&window.ASSETS&&ASSETS.ready&&document.getElementById('loading').hidden,null,{timeout:120000});
await q.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}if(document.getElementById('card').hidden)RPG._.rolePicker&&RPG._.rolePicker();});
await q.waitForFunction(()=>!!document.getElementById('cz-first'),null,{timeout:20000}).catch(()=>{});
ok('역할 카드에 꾸미기 버튼',await q.evaluate(()=>!!document.getElementById('cz-first')));
await q.evaluate(()=>document.getElementById('cz-first').click());await q.waitForTimeout(400);
ok('역할 고르기 전에 옷장 열림',await q.evaluate(()=>Custom.isOpen&&/환영/.test(document.getElementById('cz-note').textContent)));
await q.evaluate(()=>{Custom.close();Custom.S.asked=false;__g.closeCard();RPG._.startRole('student');});
await q.waitForFunction(()=>Custom.isOpen,null,{timeout:20000}).catch(()=>{});
ok('시작 직후 옷장이 저절로 열림',await q.evaluate(()=>Custom.isOpen&&Custom.S.asked));
await q.screenshot({path:OUT+'/custom-first.png'});
await q.evaluate(()=>Custom.close());await q.waitForTimeout(1500);
ok('두 번은 안 열림',await q.evaluate(()=>!Custom.isOpen));
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
