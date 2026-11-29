// 전설 7집(p07) 이스터에그 테스트: 장소 해석, 모든 암호 에그를 실제 키 입력으로 찾기, 머무르기 에그 1개, 배지 문턱
// 실행: node tests/run.js tests/p07test.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(/Legends/.test(m.text()))errs.push('console: '+m.text())});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(800);
await p.evaluate(()=>{Legends.reset();__g.closeCard&&__g.closeCard();});
const eggs=await p.evaluate(()=>Legends.L.eggs.filter(g=>g._pack==='p07').map(g=>({id:g.id,code:g.code||null,at:g.at||null,when:g.when||null})));
ok('p07 이스터에그 46개 읽기',eggs.length===46,eggs.length+'개');
const miss=await p.evaluate(()=>Legends.L.eggs.filter(g=>g._pack==='p07'&&g.at&&!Legends.place(g.at)).map(g=>g.id).concat(Legends.L.apparitions.filter(a=>a._pack==='p07'&&!Legends.place(a.at)).map(a=>a.id)));
ok('p07 장소 모두 해석',miss.length===0,miss.join(','));
const fail=[];
for(const g of eggs.filter(e=>e.code)){
  await p.evaluate(g=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+(g.when&&g.when.night?22:13)*60;__g.closeCard&&__g.closeCard();__g.P.inside=null;__g.P.riding=null;
    if(g.at){const q=Legends.place(g.at);__g.P.x=q.c[0]+1;__g.P.z=q.c[1]+1;}document.activeElement&&document.activeElement.blur&&document.activeElement.blur();},g);
  await p.waitForTimeout(150);await p.keyboard.press('Escape');
  await p.keyboard.type(g.code,{delay:15});await p.waitForTimeout(200);
  if(!(await p.evaluate(id=>!!Legends.S.eggs[id],g.id)))fail.push(g.id);
  await p.keyboard.press('Escape');await p.evaluate(()=>{__g.closeCard&&__g.closeCard();});
}
ok('암호 에그 전부 키 입력으로 발견',fail.length===0,fail.join(','));
// 머무르기 에그: 정오 기숙사 후생관
await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+12*60+5;__g.closeCard&&__g.closeCard();const q=Legends.place({name:'^관악사후생관$',r:40});__g.P.inside=null;__g.P.x=q.c[0];__g.P.z=q.c[1];});
// 같은 자리의 다른 머무르기 에그(p02 식판 반납)가 먼저 나올 수 있어 기다린다
for(let i=0;i<30&&!(await p.evaluate(()=>!!Legends.S.eggs.egg_noonline));i++){await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+12*60+5;__g.closeCard&&__g.closeCard();});await p.waitForTimeout(700);}
ok('머무르기 에그(12시 정각의 줄)',await p.evaluate(()=>!!Legends.S.eggs.egg_noonline));
ok('배지, 칭호 문턱(25개 이상)',await p.evaluate(()=>Object.keys(Legends.S.eggs).length>=25),await p.evaluate(()=>Object.keys(Legends.S.eggs).length+'개'));
await p.screenshot({path:OUT+'/p07.png'});
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
