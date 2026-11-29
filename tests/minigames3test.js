// 미니게임 3집(minigames3.js) 스모크 테스트: 운동장 게시판, 버저비터, 승부차기, 400m 달리기, 청구기호 책 정리
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/minigames3test.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-minigames3-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.MiniGames3&&MiniGames3.ready&&window.MiniGames&&window.__rpg&&__rpg.started,null,{timeout:+process.env.BOOT_TIMEOUT||300000});await p.waitForTimeout(1500);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const site=await p.evaluate(async()=>{const M=MiniGames3,g=__g;for(let i=0;i<40&&!M.sites.length;i++){M.nearSite();await new Promise(r=>setTimeout(r,250));}if(!M.sites.length)return {err:'no sites'};const s=M.sites.find(x=>x.kind==='basketball')||M.sites[0];g.P.inside=null;g.P.x=s.x+12;g.P.z=s.z+9;
  const near=!!M.nearSite();M.board(M.nearSite());const card=/운동장 게시판/.test(document.getElementById('cwho').textContent);const bs=[...document.querySelectorAll('#cacts button')].map(x=>x.textContent);const bt=[...document.querySelectorAll('#cacts button')].find(x=>/버저비터/.test(x.textContent));bt&&bt.click();
  return {n:M.sites.length,kind:s.kind,near,card,bs,open:!!(MiniGames.cur&&MiniGames.cur.g.id==='hoop')};});
ok('운동장에서 게시판이 열리고 세 종목이 보인다',site.near&&site.card&&site.bs.length>=4&&site.open,site);
const hoop=await p.evaluate(()=>{const MG=MiniGames,g=MG.cur.g;MG.cur.manual=true;const s=g.state;let made0=0;
  for(let k=0;k<6;k++){g.shootAt(k===0?0.05:0.5);for(let i=0;i<120*4&&s.ball;i++)MG.sim(1/120);if(k===0)made0=s.made;}
  const mid={score:s.score,made:s.made,shots:s.shots};for(let i=0;i<120*40&&!s.over;i++)MG.sim(1/120);MG.close();return Object.assign(mid,{made0,over:s.over,best:MiniGames3.D.hoop.best});});
ok('버저비터: 힘이 맞으면 들어가고 모자라면 안 들어간다',hoop.made0===0&&hoop.made===5&&hoop.score>=5&&hoop.over&&hoop.best===hoop.score,hoop);
const pkr=await p.evaluate(()=>{const MG=MiniGames;MG.open(MiniGames3.pkGame());MG.cur.manual=true;const g=MG.cur.g,s=g.state;const kicks=[[0.8,0.95,0],[0,0.3,0],[0.99,0.5,0],[0.2,1.1,0],[-0.8,0.5,0.66]],out=[];
  for(const k of kicks){g.kick(k[0],k[1],k[2]);for(let i=0;i<120*3&&s.phase!=='x'&&!s.over;i++)MG.sim(1/120);out.push(s.last);}
  for(let i=0;i<120*3&&!s.over;i++)MG.sim(1/120);const r={out,goals:s.goals,over:s.over,rate:!!document.querySelector('#mgOv .mgRate')};MG.close();return r;});
ok('승부차기: 구석은 골, 정면은 막힘, 골대와 홈런 판정',pkr.out.join()==='goal,save,post,over,goal'&&pkr.goals===2&&pkr.over&&pkr.rate,pkr);
await p.evaluate(()=>{MiniGames.open(MiniGames3.runGame());});await p.screenshot({path:OUT+'/mg3-run.png'});
const run=await p.evaluate(()=>{const MG=MiniGames;MG.cur.manual=true;const g=MG.cur.g;g.start();const s=g.state;MG.sim(0.25);MG.sim(0.25);g.press(0);const early=s.v;for(let i=0;i<8;i++)MG.sim(0.25);
  g.press(0);g.press(0);const trip=s.trip>0;let side=1,n=0;for(let i=0;i<120*90&&!s.over;i++){if(i%20===0){g.press(side);side=1-side;n++;}MG.sim(1/120);}const r={early,trip,over:s.over,time:s.time,rank:s.rank,best:MiniGames3.D.run.best};MG.close();return r;});
ok('400m 달리기: 출발 전에는 못 뛰고, 같은 발 두 번이면 꼬이고, 번갈아 누르면 완주',run.early===0&&run.trip&&run.over&&run.time>25&&run.time<80&&run.rank>=1&&run.best>0,run);
const book=await p.evaluate(()=>{const g=__g,MG=MiniGames;g.enterBuilding(g.LIB);const bt=[...document.querySelectorAll('#cacts button')].find(x=>/청구기호/.test(x.textContent));if(!bt)return {err:'no btn'};bt.click();MG.cur.manual=true;const G2=MG.cur.g,s=G2.state;let rounds=0;
  for(let r=0;r<3&&!s.over;r++){const start=s.round;for(let i=0;i<s.books.length&&s.round===start&&!s.over;i++){let m=i;for(let j=i+1;j<s.books.length;j++)if(s.books[j].v<s.books[m].v)m=j;if(m!==i)G2.swap(i,m);}rounds=s.round;}
  const r={over:s.over,rounds,score:s.score,best:MiniGames3.D.book.best};MG.close();return r;});
ok('청구기호 책 정리: 도서관 버튼, 순서대로 꽂으면 세 칸 완성',book.over&&book.rounds===3&&book.score>=60&&book.best===book.score,book);
ok('모음에 네 종목 등록',await p.evaluate(()=>['hoop','pk','run400','books'].every(id=>MiniGames.REG.some(r=>r.id===id))));
ok('에러 없음',errs.length===0,errs.slice(0,4).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
