// 패러디 극장 브라우저 스모크: 팩 세 개 읽기, 장소 해석, 퀘스트 하나 끝까지, 칭호와 꾸미기 등록, 오류 없음
// 실행: node tests/run.js tests/parodytest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.goto(URL+'?server=off&parody=1',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:240000});await p.waitForTimeout(800);
const cnt=await p.evaluate(()=>({a:Legends.L.legends.filter(l=>l._pack==='p27_tropes').length,b:Legends.L.legends.filter(l=>l._pack==='p28_campus_parody').length,c:Legends.L.legends.filter(l=>l._pack==='p29_genre_parody').length}));
ok('팩 세 개 읽기 (6, 11, 4)',cnt.a===6&&cnt.b===11&&cnt.c===4,JSON.stringify(cnt));
const miss=await p.evaluate(()=>{const m=[];for(const l of Legends.L.legends.filter(l=>/parody|tropes/.test(l._pack)))l.steps.forEach((s,i)=>{if(!Legends.place(s.at))m.push(l.id+'#'+i);});for(const k of ['eggs','apparitions'])for(const g of Legends.L[k].filter(x=>/parody|tropes/.test(x._pack)))if(g.at&&!Legends.place(g.at))m.push(g.id);return m;});
ok('장소 모두 해석',miss.length===0,miss.join(','));
const done=await p.evaluate(async()=>{Legends.reset();const id='pd_sommelier';const l=Legends.L.legends.find(x=>x.id===id);for(let i=0;i<l.steps.length+1&&!Legends.S.done[id];i++){Legends.fire(id);__g.closeCard&&__g.closeCard();await new Promise(r=>setTimeout(r,30));}return !!Legends.S.done[id];});
ok('소믈리에 퀘스트 완료',done);
ok('패러디 칭호 등록',await p.evaluate(()=>!!(window.Titles&&Titles.BYID.pd5&&Titles.BYID.pdall)));
ok('패러디 꾸미기 등록',await p.evaluate(()=>!!(window.Cosmetics&&Cosmetics.ITEMS.fxquest&&Cosmetics.ITEMS.pdumbrella)));
ok('Parody 통계',await p.evaluate(()=>window.Parody&&Parody.stats().quests===21));
await p.evaluate(()=>{Legends.open();Legends.filter({q:'패러디'});});await p.waitForTimeout(400);await p.screenshot({path:OUT+'/parody-codex.png'});
ok('페이지 오류 없음',errs.length===0,errs.slice(0,3).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{if(b)await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?f+' FAIL':'ALL PASS');process.exit(f?1:0);})();
