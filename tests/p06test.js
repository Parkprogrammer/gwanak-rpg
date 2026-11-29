// 전설 6집(p06) 스모크 테스트: 팩 읽기, 장소 해석, 전설 끝까지 진행, 보상, 이스터에그, 사건 합류
// 실행: node tests/run.js tests/p06test.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(/Legends/.test(m.text()))errs.push('console: '+m.text())});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(800);
await p.evaluate(()=>{Legends.reset();__g.closeCard&&__g.closeCard();});
const ids=await p.evaluate(()=>Legends.L.legends.filter(l=>l._pack==='p06').map(l=>l.id));
ok('p06 전설 9개 읽기',ids.length===9,ids.join(','));
const miss=await p.evaluate(()=>{const m=[];const L=Legends.L;
  for(const l of L.legends.filter(l=>l._pack==='p06'))l.steps.forEach((s,i)=>{if(!Legends.place(s.at))m.push(l.id+'#'+i);});
  for(const a of L.apparitions.filter(a=>a._pack==='p06'))if(!Legends.place(a.at))m.push(a.id);
  for(const g of L.eggs.filter(g=>g._pack==='p06'))if(g.at&&!Legends.place(g.at))m.push(g.id);return m;});
ok('p06 장소 모두 해석',miss.length===0,miss.join(','));
const items=await p.evaluate(()=>['scorecard92','gisupick','minusg','stairmap','carpbolt','modelrocket','handdrip','hoguset','yearbook'].filter(k=>!Legends.L.items[k]));
ok('p06 아이템 등록',items.length===0,items.join(','));
// 각 전설을 단계 수만큼 진행시켜 완료, 보상 확인
const done=await p.evaluate(async()=>{const out={};for(const l of Legends.L.legends.filter(l=>l._pack==='p06')){for(let i=0;i<l.steps.length+1;i++){Legends.fire(l.id);__g.closeCard&&__g.closeCard();await new Promise(r=>setTimeout(r,30));}out[l.id]=!!Legends.S.done[l.id];}return out;});
ok('p06 전설 모두 완료',Object.values(done).every(Boolean),JSON.stringify(done));
ok('보상 아이템 지급(동아리 연감)',await p.evaluate(()=>RPGX._.W.bag.includes('yearbook')||Object.values(RPGX._.W.eq).includes('yearbook')));
ok('사건 합류(lg_clubfair)',await p.evaluate(()=>RPG._.EVENTS.some(e=>e.id==='lg_clubfair')));
// 이스터에그: 낮에 302동 앞에서 xbox
await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+13*60;__g.closeCard&&__g.closeCard();const q=Legends.place({dong:'302',r:50});__g.P.inside=null;__g.P.x=q.c[0]+2;__g.P.z=q.c[1]+2;});
await p.waitForTimeout(400);await p.evaluate(()=>{__g.closeCard&&__g.closeCard();document.activeElement&&document.activeElement.blur&&document.activeElement.blur();});
await p.keyboard.type('xbox');await p.waitForTimeout(400);
ok('이스터에그 xbox',await p.evaluate(()=>!!Legends.S.eggs.egg_xbox));
ok('로딩 문구 모듈',await p.evaluate(()=>!!(window.LoadingLines&&LoadingLines.GAGS.length>60&&document.getElementById('loadgag')&&LoadingLines.gag().indexOf('{')<0)));
await p.screenshot({path:OUT+'/p06.png'});
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
