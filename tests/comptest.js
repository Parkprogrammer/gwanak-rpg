// 경쟁 모듈 브라우저 스모크: 🏆 경쟁 입구, 대항전 창, 월드 이벤트 미니게임, 학기 패스 창, 동아리 리그 창, 도전장 코드, 우승 깃발, 페이지 오류 없음
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/comptest.js /tmp/comp
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>{console.log(c?'PASS':'FAIL',n,i);if(!c)process.exitCode=1;};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Cup&&window.CompHub&&window.SemPass&&window.WorldEv&&window.Duel&&window.ClubLeague&&window.RPG&&RPG._&&RPG._.R.started,null,{timeout:600000});
await p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;});
const r=await p.evaluate(()=>{const o={};o.btn=!!document.getElementById('compBtn');CompHub.open();o.hub=document.querySelectorAll('#cmp-ov .it').length;CompHub.close();
  o.col=Cup.college();o.add=Cup.add(30,'gig');Cup.open();o.cupCard=document.getElementById('cbody').innerHTML.length>200;
  SemPass.open();o.pass=document.getElementById('cbody').innerHTML.includes('%');WorldEv.open();o.wev=!document.getElementById('card').hidden;
  ClubLeague.open();o.cl=!document.getElementById('card').hidden;Duel.open();o.duel=!!document.getElementById('duIn');
  const code=Duel.encode({k:'quiz',s:5,v:3,t:20000,n:'x'});o.dec=!!Duel.decode(code);Cup.buildFlag();o.flag=!!Cup.flag;return o;});
ok('경쟁 입구 버튼과 항목 5개',r.btn&&r.hub>=5,JSON.stringify(r));
ok('대항전 단과대, 점수, 창',!!r.col&&r.add===30&&r.cupCard,JSON.stringify(r));
ok('패스, 월드 이벤트, 동아리 리그, 도전장 창',r.pass&&r.wev&&r.cl&&r.duel&&r.dec,JSON.stringify(r));
ok('우승(선두) 깃발',r.flag,JSON.stringify(r));
await p.screenshot({path:OUT+'/comp.png'});
ok('페이지 오류 없음',!errs.length,errs.slice(0,3).join(' | '));
}finally{await b.close();}})();
