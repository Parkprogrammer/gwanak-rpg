// 거점 쟁탈전, 캠퍼스 소식 브라우저 스모크: 거점 창, 퍼즐 6종 화면, 연습 제출, 깃발(InstancedMesh), 소식 창, 페이지 오류 없음
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/siegetest.js /tmp/siege
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>{console.log(c?'PASS':'FAIL',n,i);if(!c)process.exitCode=1;};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Siege&&window.CampusNews&&window.RPG&&RPG._&&RPG._.R.started,null,{timeout:600000});
await p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;});
const r=await p.evaluate(()=>{const o={};Siege.open();o.list=document.querySelectorAll('#sgList [data-a]').length;o.map=!!document.querySelector('#cbody svg');
  o.types={};for(const s of Siege.SITES){if(o.types[s.type])continue;Siege.practice(s.id);o.types[s.type]=document.getElementById('sgP').innerHTML.length>50;}
  Siege._submit();o.res=document.getElementById('cbody').innerHTML.includes('pts')||document.getElementById('cbody').innerHTML.includes('점');
  o.fb=Siege.buildFlags();o.flags=!!__g.scene.getObjectByName('siegeFlags');o.pos=Siege.SITES.filter(s=>Siege.pos(s.id)).length;CampusNews.open(true);o.news=!document.getElementById('card').hidden;return o;});
ok('거점 16곳 목록과 지도',r.list===16&&r.map,JSON.stringify(r));
ok('퍼즐 6종 화면',Object.keys(r.types).length===6&&Object.values(r.types).every(Boolean),JSON.stringify(r.types));
ok('연습 제출 결과',r.res,JSON.stringify(r));
ok('깃발과 거점 위치',r.flags&&r.pos>=12,JSON.stringify(r));
ok('캠퍼스 소식 창',r.news);
await p.screenshot({path:OUT+'/siege.png'});
ok('페이지 오류 없음',!errs.length,errs.slice(0,3).join(' | '));
}finally{await b.close();}})();
