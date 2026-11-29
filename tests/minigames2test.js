// 미니게임 2집 + 좋아요, 싫어요 스모크 테스트
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/minigames2test.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/MiniGames/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-minigames2-v1');localStorage.removeItem('gwanak-minigames-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.MiniGames2&&window.MiniGames&&MiniGames.REG.length>=8&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const run=(fn)=>p.evaluate(fn);
// 식판
const tray=await run(()=>{const g=__g,MG=MiniGames;const fb=g.B.find(b=>b.k==='food')||g.SU;g.enterBuilding(fb);const bt=[...document.querySelectorAll('#cacts button')].find(x=>/식판/.test(x.textContent));if(!bt)return {err:'no btn'};bt.click();MG.cur.manual=true;const G2=MG.cur.g;
  for(let i=0;i<120*42;i++){const s=G2.state;if(s.over)break;const t=s.items.filter(it=>it.k[2]!=='bad'&&!it.done).sort((a,b)=>b.y-a.y)[0];if(t)s.x=t.x;MG.sim(1/120);}
  const s=G2.state;return {over:s.over,score:s.score,sets:s.sets,rate:!!document.querySelector('#mgOv .mgRate')};});
ok('학식 식판 받기: 식당 버튼, 반찬을 받으면 점수와 한 상, 끝나면 👍/👎',tray.over&&tray.score>=15&&tray.sets>=1&&tray.rate,tray);
await p.screenshot({path:OUT+'/식판.png'});
// 좋아요
const vote=await run(async()=>{document.querySelector('#mgOv .mgRate button[data-v="1"]').click();await new Promise(r=>setTimeout(r,100));const pressed=document.querySelector('#mgOv .mgRate button[data-v="1"]').getAttribute('aria-pressed');MiniGames.close();return {pressed,fb:MiniGames.D.fb.tray};});
ok('👍를 누르면 이 기기에 표가 남는다',vote.pressed==='true'&&vote.fb&&vote.fb.v===1,vote);
// 단톡방
const chat=await run(()=>{const g=__g,MG=MiniGames;const lb=g.B.find(b=>b.k==='lecture');g.enterBuilding(lb);[...document.querySelectorAll('#cacts button')].find(x=>/단톡방/.test(x.textContent)).click();MG.cur.manual=true;const G2=MG.cur.g;let wrongTap=0;
  for(let i=0;i<120*42;i++){const s=G2.state;if(s.over)break;for(const m of s.msgs)if(m.bad&&!m.t&&m.y<300)G2.tap(100,m.y+10);if(!wrongTap){const m=s.msgs.find(m=>!m.bad&&!m.t&&m.y<300);if(m&&s.freeze<=0){G2.tap(100,m.y+10);wrongTap=1;}}MG.sim(1/120);}
  const s=G2.state;MG.close();return {over:s.over,hit:s.hit,wrong:s.wrong,grade:s.grade};});
ok('조별과제 단톡방: 핑계를 누르면 지목, 성실한 말은 감점, 끝나면 학점',chat.over&&chat.hit>=8&&chat.wrong===1&&!!chat.grade,chat);
// 칼퇴
const esc=await run(()=>{const g=__g,MG=MiniGames;const lab=g.B.find(b=>b.k==='lab');g.enterBuilding(lab);[...document.querySelectorAll('#cacts button')].find(x=>/몰래 퇴근/.test(x.textContent)).click();MG.cur.manual=true;const G2=MG.cur.g;
  for(let i=0;i<120*46;i++){const s=G2.state;if(s.over)break;s.hold=s.ph==='away';MG.sim(1/120);}const good=G2.state;const r1={over:good.over,win:good.win,lives:good.lives};
  G2.start();for(let i=0;i<120*46;i++){const s=G2.state;if(s.over)break;s.hold=true;MG.sim(1/120);}const bad=G2.state;MG.close();return {...r1,bad:{over:bad.over,win:bad.win,lives:bad.lives}};});
ok('로봇 몰래 퇴근: 안 볼 때만 움직이면 성공, 계속 움직이면 붙잡힌다',esc.over&&esc.win&&esc.lives===3&&esc.bad.lives<3,esc);
// 상스 지키기
const cat=await run(async()=>{const g=__g,MG=MiniGames,M2=MiniGames2;const n=M2.catNpc;g.t=Math.floor(g.t/1440)*1440+12*60;g.P.x=n.c[0]+2;g.P.z=n.c[1]+2;await new Promise(r=>setTimeout(r,900));MG.frame();RPG._.R.queue.length=0;document.getElementById('card').hidden=true;
  const h=RPGX.hint('');RPGX.interact();[...document.querySelectorAll('#cacts button')].find(x=>/지켜요/.test(x.textContent)).click();MG.cur.manual=true;const G2=MG.cur.g;
  for(let i=0;i<120*37;i++){const s=G2.state;if(s.over)break;for(const hd of s.hands)if(!hd.ok&&hd.st===0&&hd.d<150)G2.tap(180+Math.cos(hd.a)*hd.d,238+Math.sin(hd.a)*hd.d);MG.sim(1/120);}
  const s=G2.state;return {h,over:s.over,score:s.score,mood:s.mood,leak:s.leak};});
ok('상스 지키기: 돌봄이 E, 사람 음식 막고 사료는 두면 점수와 기분',/상스 지키기/.test(cat.h)&&cat.over&&cat.score>=10&&cat.mood>=80&&cat.leak===0,cat);
await p.screenshot({path:OUT+'/상스.png'});await p.evaluate(()=>MiniGames.close());
// 모음 카드
const hub=await run(async()=>{await MiniGames.hub();const n=document.querySelectorAll('#mgHub .it').length;const mine=/내 표 👍/.test(document.getElementById('mgHub').innerText);__g.closeCard();return {n,mine};});
ok('미니게임 모음: 8가지 이상과 내 표',hub.n>=8&&hub.mine,hub);
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
