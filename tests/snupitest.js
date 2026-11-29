// 5층 이스터에그(snupi.js) 스모크 테스트: 138동 5층 카드, 509, 512호, 301동 실험실, 배달 로봇, 밤 창문, 전설 팩 합류
// 실행: node tests/run.js tests/snupitest.js <출력폴더>
const {chromium}=require('playwright');
const URL=(process.argv[2]||'http://localhost:8765/index.html')+'?rpg=1',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if((m.type()==='error'&&!/Failed to load resource/.test(m.text()))||/\[5F\]/.test(m.text()))errs.push('console: '+m.text())});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__5f&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(800);
await p.waitForFunction(()=>window.RPG&&RPG._&&RPGX._story,null,{timeout:60000});await p.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='나중에'&&x.offsetParent);n&&n.click();});await p.evaluate(()=>{RPG._.startRole('grad');__g.closeCard();__5f.reset();Legends.reset();});await p.waitForTimeout(300);await p.evaluate(()=>{__g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;});
ok('138동, 301동 찾기',await p.evaluate(()=>!!__5f.B&&!!__g.BYDONG.get('301')));
ok('전설 팩 합류',await p.evaluate(()=>Legends.packs.some(x=>x.id==='p05-5f')&&Legends.L.eggs.some(e=>e.id==='sp_mirror')));
ok('팩 장소 해석',await p.evaluate(()=>{const P=Legends.packs.find(x=>x.id==='p05-5f');return P.legends[0].steps.every(s=>Legends.place(s.at))&&P.apparitions.every(a=>Legends.place(a.at));}));
// 낮 11시, 138동 들어가기 → 계단 버튼
await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+11*60;__g.enterBuilding(__5f.B);});await p.waitForTimeout(200);
const btn=await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].map(x=>x.textContent));
ok('138동 카드에 계단 버튼',btn.some(t=>/계단을 끝까지/.test(t)),btn.join('|'));
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>/계단을 끝까지/.test(x.textContent)).click());await p.waitForTimeout(150);
ok('5층 복도',await p.evaluate(()=>/5층/.test(document.getElementById('cwho').textContent)));
await p.screenshot({path:OUT+'/5f-corridor.png'});
await p.evaluate(()=>__5f.office(__5f.B,'in'));await p.waitForTimeout(100);
ok('509호 문패',await p.evaluate(()=>/509/.test(document.querySelector('.sp-plate').textContent)));
await p.screenshot({path:OUT+'/5f-509.png'});
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>/노크/.test(x.textContent)).click());await p.waitForTimeout(100);
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>/게임/.test(x.textContent)).click());await p.waitForTimeout(100);
ok('면담, 이스터에그',await p.evaluate(()=>!!Legends.S.eggs.sp_d2e&&!!__5f.S.found.office));
await p.evaluate(()=>__5f.lab(__5f.B));await p.waitForTimeout(100);
await p.screenshot({path:OUT+'/5f-512.png'});
for(let i=0;i<3;i++)await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>/모니터/.test(x.textContent)||/한 번 더/.test(x.textContent)).click());
ok('모니터 메타 에그',await p.evaluate(()=>!!Legends.S.eggs.sp_mirror));
await p.evaluate(()=>__5f.lab(__5f.B));
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>/텔레오퍼레이션/.test(x.textContent)).click());
await p.evaluate(()=>document.querySelector('#cacts button').click());
ok('텔레오퍼레이션',await p.evaluate(()=>!!__5f.S.found.teleop));
await p.evaluate(()=>{__5f.lab(__5f.B);[...document.querySelectorAll('#cacts button')].find(x=>/간식/.test(x.textContent)).click();});
ok('쿠키 아이템',await p.evaluate(()=>RPGX._.W.bag.includes('snupi_cookie')&&!!RPGX._.ITEMS.snupi_cookie));
await p.evaluate(()=>{__5f.lab(__5f.B);[...document.querySelectorAll('#cacts button')].find(x=>/빈 자리/.test(x.textContent)).click();[...document.querySelectorAll('#cacts button')].find(x=>/내 연구실로/.test(x.textContent)).click();});
ok('대학원생: 512호를 내 연구실로',await p.evaluate(()=>__rpg.lab===__5f.B));
// 교수 NPC
ok('교수 NPC',await p.evaluate(()=>{const n=__5f.prof;return !!n&&__g.npcs.includes(n)&&n.arch==='prof'&&n.name==='유영재 교수'&&n.sched.length>1;}));
ok('강의 담당 교수 배정에서 제외',await p.evaluate(()=>{__g.setMajor&&__g.setMajor(__g.P.major||'공과대학');return ![...(__g.P.profOf||new Map()).values()].includes(__5f.prof)&&!__g.P.classes.some(c=>c.prof===__5f.prof);}));
await p.evaluate(()=>{__g.openTalk(__5f.prof);});await p.waitForTimeout(100);
ok('교수님 대화 카드',await p.evaluate(()=>/유영재 교수/.test(document.getElementById('cwho').textContent)&&[...document.querySelectorAll('#cacts button')].some(x=>/연구/.test(x.textContent))));
await p.screenshot({path:OUT+'/5f-prof.png'});
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(x=>/무슨 연구/.test(x.textContent)).click());
ok('연구 이야기',await p.evaluate(()=>/에이전트|월드|로봇/.test(document.getElementById('cbody').textContent)));
await p.evaluate(()=>{__5f.profTalk();const b=[...document.querySelectorAll('#cacts button')].find(x=>/사진/.test(x.textContent));b&&b.click();});
ok('사진 에그',await p.evaluate(()=>!!Legends.S.eggs.sp_selfie));
await p.evaluate(()=>{__5f.prof.loc=__g.BYDONG.get('301');__5f.prof.vis=false;__5f.office(__5f.B);});
ok('509호가 교수 위치를 따름',await p.evaluate(()=>/301동/.test(document.getElementById('cbody').textContent)),await p.evaluate(()=>document.getElementById('cbody').textContent.slice(0,120)));
await p.evaluate(()=>{__5f.review(__5f.B);document.querySelector('#cacts button').click();});
ok('리뷰 결과, 반박',await p.evaluate(()=>/Accept|Reject/.test(document.getElementById('cbody').textContent)));
await p.evaluate(()=>{__5f.gpu(__5f.B);document.querySelector('#cacts button').click();});
ok('GPU 학습',await p.evaluate(()=>/loss/.test(document.getElementById('cbody').textContent)));
await p.evaluate(()=>{__5f.nameBot(__5f.B);document.getElementById('sp-name').value='관악이';document.querySelector('#cacts button').click();});
ok('휴머노이드 이름',await p.evaluate(()=>__5f.S.humName==='관악이'&&!!Legends.S.eggs.sp_name));
ok('교수 NPC 하루 일정 갱신',await p.evaluate(()=>{const n=__5f.prof;n.sched=[];n._sd=-1;return new Promise(r=>setTimeout(()=>r(n.sched.length>1),300));}));
// 301동
await p.evaluate(()=>{__g.exitBuilding();__g.enterBuilding(__g.BYDONG.get('301'));});await p.waitForTimeout(100);
ok('301동 실험실 버튼',await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].some(x=>/모터 소리/.test(x.textContent))));
await p.evaluate(()=>{__g.exitBuilding();});
// 로봇
ok('로봇 생성',await p.evaluate(()=>!!__5f.bot.o&&__5f.bot.pts.length>=2),await p.evaluate(()=>JSON.stringify(__5f.bot.pts)));
const quiet=()=>p.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='나중에'&&x.offsetParent);n&&n.click();if(RPG._.R.queue)RPG._.R.queue.length=0;RPG._.R.nextEvt=1e12;__g.closeCard();});
await quiet();await p.evaluate(()=>{const o=__5f.bot;__g.P.inside=null;__g.P.x=o.x+1.8;__g.P.z=o.z;});await p.waitForTimeout(300);await quiet();await p.waitForTimeout(200);
await p.screenshot({path:OUT+'/5f-robot.png'});
ok('로봇 힌트',await p.evaluate(()=>/배달 로봇/.test(document.getElementById('hint').textContent)),await p.evaluate(()=>document.getElementById('hint').textContent));
await quiet();await p.evaluate(()=>{const o=__5f.bot;__g.P.x=o.x+1.2;__g.P.z=o.z;__g.interact();});await p.waitForTimeout(150);
ok('로봇 카드',await p.evaluate(()=>/로봇/.test(document.getElementById('cwho').textContent)));
await p.screenshot({path:OUT+'/5f-robot-card.png'});
// 밤 창문
await p.evaluate(()=>{__g.closeCard();const d=Math.floor(__g.t/1440);__g.t=d*1440+22*60;});await p.waitForTimeout(300);
ok('밤 창문',await p.evaluate(()=>__5f.win&&__5f.win.visible));
// 암호 에그 512
await p.evaluate(()=>{const c=__5f.B.c;__g.P.x=c[0]+30;__g.P.z=c[1]+10;});await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.keyboard.type('512');await p.waitForTimeout(200);
ok('암호 512',await p.evaluate(()=>!!Legends.S.eggs.sp_code),await p.evaluate(()=>JSON.stringify({at:Legends.atPlace(Legends.place({dong:'138',r:45})),ins:!!__g.P.inside,x:__g.P.x,z:__g.P.z,eggs:Object.keys(Legends.S.eggs),act:document.activeElement&&document.activeElement.tagName})));
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
