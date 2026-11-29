// 관악 전설(legends.js) 자동 테스트: 팩 읽기, 장소 해석, 전설 발견, 진행, 밤 출몰, 이스터에그, 사건 합류, 도감 화면
// 실행: node tests/run.js tests/legendtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if((m.type()==='error'&&!/Failed to load resource/.test(m.text()))||/Legends/.test(m.text()))errs.push('console: '+m.text())});
p.on('response',r=>{if(r.status()>=400&&/legends/.test(r.url()))errs.push(r.status()+' '+r.url())});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(800);
await p.evaluate(()=>{Legends.reset();Legends.__fast&&Legends.__fast();});
const cnt=await p.evaluate(()=>({packs:Legends.packs.length,l:Legends.L.legends.length,a:Legends.L.apparitions.length,e:Legends.L.eggs.length,ev:Legends.L.events.length}));
ok('팩 읽기',cnt.packs>=1&&cnt.l>=10,JSON.stringify(cnt));
const miss=await p.evaluate(()=>{const m=[];for(const l of Legends.L.legends)l.steps.forEach((s,i)=>{if(!s.at.rpg&&!Legends.place(s.at))m.push(l.id+'#'+i);});for(const a of Legends.L.apparitions)if(!a.at.rpg&&!Legends.place(a.at))m.push(a.id);for(const g of Legends.L.eggs)if(g.at&&!g.at.rpg&&!Legends.place(g.at))m.push(g.id);return m;});
ok('모든 장소 해석',miss.length===0,miss.join(','));
ok('사건 풀에 합류',await p.evaluate(()=>RPG._.EVENTS.filter(e=>/^lg_/.test(e.id)).length),await p.evaluate(()=>RPG._.EVENTS.filter(e=>/^lg_/.test(e.id)).length+'개'));
ok('전설 버튼',await p.evaluate(()=>!!document.getElementById('lg-btn')));
// 첫 카드 닫기
await p.evaluate(()=>{__g.closeCard&&__g.closeCard();});
// 낮 12시로 맞추고 버들골에 가만히 서 있기 → '잃어버린 마지막 홀' 시작, 진행
await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+12*60+30;Legends.__fast();const q=Legends.place({area:'버들골',r:45});__g.P.inside=null;__g.P.x=q.c[0];__g.P.z=q.c[1];});
await p.waitForTimeout(6500);
ok('버들골에서 전설 발견, 첫 단계',await p.evaluate(()=>Legends.S.step.golf>=1||!!Legends.S.done.golf),await p.evaluate(()=>JSON.stringify(Legends.S.step)));
ok('퀘스트 목록에 전설',await p.evaluate(()=>__g.P.quests.some(q=>q.kind==='legend')));
// 나머지 단계 강제 진행 → 보상
await p.evaluate(()=>{Legends.fire('golf');Legends.fire('golf');});await p.waitForTimeout(300);
ok('전설 완료, 보상',await p.evaluate(()=>!!Legends.S.done.golf&&(RPGX._.W.bag.includes('golfball')||Object.values(RPGX._.W.eq).includes('golfball'))),await p.evaluate(()=>JSON.stringify(Legends.S.done)));
// 밤 2시, 관정관 앞 → 새벽의 열람자 출몰
await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=(d+1)*1440+2*60;});await p.waitForTimeout(500);
ok('밤 출몰 생성',await p.evaluate(()=>Legends.AP.has('ap_reader')),await p.evaluate(()=>[...Legends.AP.keys()].join(',')));
await p.evaluate(()=>{const o=Legends.AP.get('ap_reader');if(o){__g.P.x=o.x+8;__g.P.z=o.z;}});await p.waitForTimeout(400);
await p.screenshot({path:OUT+'/legend-ghost.png'});
await p.evaluate(()=>{const o=Legends.AP.get('ap_reader');if(o){__g.P.x=o.x+1;__g.P.z=o.z;}});await p.waitForTimeout(600);
ok('출몰 목격 기록',await p.evaluate(()=>Object.keys(Legends.S.seen).some(k=>k.startsWith('ap_reader'))));
// 이스터에그: 정문에서 sha 타자
await p.evaluate(()=>{const q=Legends.place({poi:'^(서울대정문|서울대학교 정문)$',r:30});__g.P.x=q.c[0]+2;__g.P.z=q.c[1]+2;});await p.waitForTimeout(300);
await p.keyboard.type('sha');await p.waitForTimeout(300);
ok('이스터에그 암호',await p.evaluate(()=>!!Legends.S.eggs.egg_sha));
// 조건 엔진
ok('조건: 자정 넘김 시간대',await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+23*60;const a=Legends.cond({h:[22,5]});__g.t=d*1440+12*60;const b=Legends.cond({h:[22,5]});return a&&!b;}));
ok('조건: any/not',await p.evaluate(()=>Legends.cond({any:[{h:[0,0.0001]},{}]})&&!Legends.cond({not:{}})));
// 팩 추가 API
await p.evaluate(()=>Legends.add({id:'t_extra',legends:[{id:'t1',name:'테스트',steps:[{at:{key:'SU'},title:'x',txt:'y'}]}]}));
ok('팩 추가 API',await p.evaluate(()=>Legends.L.legends.some(l=>l.id==='t1')));
// 도감
await p.evaluate(()=>{__g.closeCard&&__g.closeCard();});await p.keyboard.press('l');await p.waitForTimeout(300);
ok('L로 도감 열기',await p.evaluate(()=>{const e=document.getElementById('lg-pp');return e&&!e.hidden&&/관악 전설 도감/.test(e.textContent);}));
await p.click('#lg-pp [data-tab=legend]');await p.waitForTimeout(200);await p.screenshot({path:OUT+'/legend-book.png'});
await p.click('#lg-pp [data-tab=night]');await p.waitForTimeout(200);await p.screenshot({path:OUT+'/legend-night.png'});
await p.keyboard.press('l');
// 휴대폰 화면
const m=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const mp=await m.newPage();
await mp.goto(URL,{waitUntil:'commit'});await mp.waitForFunction(()=>window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:120000});await mp.waitForTimeout(500);
await mp.evaluate(()=>{__g.closeCard&&__g.closeCard();Legends.open();});await mp.waitForTimeout(300);
ok('휴대폰 도감 가로 넘침 없음',await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#lg-pp .box').getBoundingClientRect().right<=innerWidth));
await mp.screenshot({path:OUT+'/legend-mobile.png'});
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
