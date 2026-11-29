// 돈 벌기(gigs.js) 스모크: 알바마다 한 번 정산해 돈이 느는지, 하루 횟수 제한, Balance "gig" 하루 상한, 배달(탈것 1.5배), 장학금, 카드와 미니게임 열림
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/gigstest.js /tmp/gigs
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>{console.log(c?'PASS':'FAIL',n,i);if(!c)process.exitCode=1;};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Gigs&&window.Balance&&Balance.ready&&window.RPG&&RPG._&&RPG._.R.started,null,{timeout:500000}).catch(async e=>{console.log('STATE',await p.evaluate(()=>JSON.stringify({g:!!window.__g,gigs:!!window.Gigs,bal:!!(window.Balance&&Balance.ready),rpg:!!(window.RPG&&RPG._),st:!!(window.RPG&&RPG._&&RPG._.R.started)})));throw e;});await p.waitForTimeout(2000);
await p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;});
// 정오, 상한 초기화(첫 60분 너그러움 끔)
const one=await p.evaluate(()=>{const g=__g;g.t=Math.floor(g.t/1440)*1440+12*60;Balance._reset({play:999999});const out={};
  for(const id of ['serve','shelf','tutor','lab','busk']){const b=g.P.pay;const r=Gigs.pay(id,3,{noTime:true,crowd:3});out[id]={d:g.P.pay-b,r:r.money};}
  return {out,cap:Balance.caps.gig};});
ok('알바 5종 한 번씩 돈이 늘어남',Object.values(one.out).every(o=>o.d>0&&o.d===o.r),JSON.stringify(one));
const lim=await p.evaluate(()=>{const g=__g;const b=g.P.pay;Gigs.pay('serve',3,{noTime:true});const r=Gigs.pay('serve',3,{noTime:true});return {r,d:g.P.pay-b,why:Gigs.why('serve')};});
ok('하루 횟수 제한(배식 2번)',lim.r.full&&lim.why.includes('오늘 몫'),JSON.stringify(lim));
// 상한: 횟수 제한을 풀고 과외(최고 27,000)를 20번 → 130,000 넘으면 크게 줄어야
const cap=await p.evaluate(()=>{const g=__g;Balance._reset({play:999999});const b=g.P.pay;const each=[];for(let i=0;i<20;i++){Gigs.S.n={};const r=Gigs.pay('tutor',3,{noTime:true});each.push(r.money);}return {sum:g.P.pay-b,each};});
ok('Balance gig 하루 상한(소프트 130,000)',cap.sum<200000&&cap.sum>=130000&&cap.each[cap.each.length-1]<cap.each[0],JSON.stringify(cap));
// 배달: 게시판에서 받기, 도착, 탈것 1.5배
const dl=await p.evaluate(()=>{const g=__g;Balance._reset({play:999999});Gigs.S.n={};const bd=Gigs.board;g.P.inside=null;g.P.x=bd.x;g.P.z=bd.z;
  const took=Gigs.takeDelivery();const o=Gigs.delivery();if(!o)return {took};const fee=o.fee;o.veh=true;const b=g.P.pay;g.P.x=o.x;g.P.z=o.z;Gigs.deliverTick();
  return {took,fee,d:g.P.pay-b,dist:o.dist,limit:o.limit,left:Gigs.delivery()};});
ok('퀵 배달: 받기, 도착 정산, 탈것 ×1.5',dl.took&&!dl.left&&dl.d>=Math.round(dl.fee*1.5/100)*100,JSON.stringify(dl));
// 장학금
const sc=await p.evaluate(()=>{const g=__g;Balance._reset({play:999999});g.P.gpa=3.8;Gigs.S.schol=-99;const b=g.P.pay;const info=Gigs.scholInfo();Gigs.applySchol();const d1=g.P.pay-b;const lg=Balance.log.slice(-3);const b2=g.P.pay;Gigs.applySchol();return {d1,d2:g.P.pay-b2,info,lg};});
ok('장학금: 학점 3.8 → 50,000원, 7일에 한 번',sc.d1===50000&&sc.d2===0,JSON.stringify(sc));
// 카드, 미니게임(서가 정리: 도서관 안에서)
const ui=await p.evaluate(()=>{const g=__g;Gigs.S.n={};Gigs.open();const rows=document.querySelectorAll('#cbody [data-g]').length;const btn=!!document.getElementById('moneyBtn');
  g.P.inside=g.LIB;const st=Gigs.start('shelf');const books=document.querySelectorAll('#gzGame button[data-n]').length;return {rows,btn,st,books};});
await p.screenshot({path:OUT+'/gigs_shelf.png'});
ok('돈 벌기 카드, HUD 버튼, 서가 미니게임 열림',ui.rows>=5&&ui.btn&&ui.st&&ui.books===5,JSON.stringify(ui));
const sv=await p.evaluate(()=>!!RPGSave.collect().ext.gigs);ok('RPGSave ext.gigs',sv);
ok('페이지 오류 없음',!errs.length,errs.slice(0,3).join(' | '));
}catch(e){console.log('FAIL exception',e.message);process.exitCode=1;}finally{await b.close();}})();
