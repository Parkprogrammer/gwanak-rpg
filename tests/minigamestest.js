// 미니게임 모음 스모크 테스트: 중도 자리 사수, 공대 언덕 등교, ㄱㅅㄷ 삼행시
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/minigamestest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/MiniGames/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-minigames-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.MiniGames&&MiniGames.npcs.length===2&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
const calm=()=>p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;});
await calm();
// 1) 중도 자리 사수
const seat=await p.evaluate(()=>{const g=__g,MG=MiniGames;g.enterBuilding(g.LIB);const bt=[...document.querySelectorAll('#cacts button')].find(x=>/자리 사수/.test(x.textContent));if(!bt)return {err:'no btn'};bt.click();
  const open=!!document.getElementById('mgCv'),paused=g.speed===0;MG.cur.manual=true;const st=()=>MG.cur.g.state;let bagHit=0;
  for(let i=0;i<120*32;i++){const s=st();if(s.over)break;s.seats.forEach((x,k)=>{if(x.s==='e'){MG.cur.g.tap(16+(k%6)*55+25,84+Math.floor(k/6)*60+26);}});
    if(!bagHit){const k=s.seats.findIndex(x=>x.s==='b');if(k>=0&&s.freeze<=0){MG.cur.g.tap(16+(k%6)*55+25,84+Math.floor(k/6)*60+26);bagHit=1;}}MG.sim(1/120);}
  const s=st();return {open,paused,over:s.over,score:s.score,bad:s.bad,best:MG.D.seat.best,hard:s.hard};});
ok('중도 자리 사수: 도서관 버튼 → 작은 화면, 빈자리를 누르면 점수, 가방 자리는 벌칙, 30초 뒤 끝',seat.open&&seat.paused&&seat.over&&seat.score>=10&&seat.bad===1&&seat.best===seat.score&&seat.hard,seat);
await p.screenshot({path:OUT+'/중도-자리-사수.png'});
await p.evaluate(()=>MiniGames.close());
// 2) 공대 언덕 등교
await calm();
const hill=await p.evaluate(async()=>{const g=__g,MG=MiniGames;g.t=Math.floor(g.t/1440)*1440+9*60;const n=MG.npcs.find(n=>n.id==='hiker');g.P.x=n.c[0]+2;g.P.z=n.c[1]+2;await new Promise(r=>setTimeout(r,900));MG.frame();RPG._.R.queue.length=0;document.getElementById('card').hidden=true;
  const h=RPGX.hint('');RPGX.interact();const t=document.getElementById('cwho').innerText;[...document.querySelectorAll('#cacts button')].find(x=>/같이/.test(x.textContent)).click();
  MG.cur.manual=true;const G2=MG.cur.g;let f='L';for(let i=0;i<120*50;i++){const s=G2.state;if(s.over)break;if(i%34===0){G2.foot(f);f=f==='L'?'R':'L';}MG.sim(1/120);}
  const s=G2.state;const ok1={over:s.over,dist:s.dist,clock:s.clock,res:s.result};G2.start();G2.foot('L');G2.foot('L');const stum=G2.state.stum>0;return {h,t,...ok1,stum,ontime:MG.D.hill.ontime};});
ok('공대 언덕 등교: 등산부원 E → 번갈아 밟으면 9시 전에 도착, 같은 발은 비틀',/등산부원/.test(hill.h)&&/등산부원/.test(hill.t)&&hill.over&&hill.dist>=1&&hill.clock<=30&&hill.ontime===1&&hill.stum,hill);
await p.screenshot({path:OUT+'/공대-언덕-등교.png'});
await p.evaluate(()=>MiniGames.close());
// 3) ㄱㅅㄷ 삼행시
await calm();
const poem=await p.evaluate(()=>{const g=__g,MG=MiniGames;const n=MG.npcs.find(n=>n.id==='grandpa');g.P.x=n.c[0]+2;g.P.z=n.c[1]+2;MG.frame();RPG._.R.queue.length=0;document.getElementById('card').hidden=true;
  const h=RPGX.hint('');RPGX.interact();const start=document.getElementById('cbody').innerText;[...document.querySelectorAll('#cacts button')].find(x=>/골라서/.test(x.textContent)).click();
  for(let i=0;i<3;i++)document.querySelector('#cacts button').click();const res=document.getElementById('cbody').innerText;
  [...document.querySelectorAll('#cacts button')].find(x=>/한 편 더/.test(x.textContent)).click();[...document.querySelectorAll('#cacts button')].find(x=>/직접/.test(x.textContent)).click();
  document.getElementById('mgP0').value='국밥';document.getElementById('mgP1').value='나무';document.getElementById('mgP2').value='도서관';[...document.querySelectorAll('#cacts button')].find(x=>/보여 드리기/.test(x.textContent)).click();const err=document.getElementById('mgPErr').textContent;
  document.getElementById('mgP1').value='쌀국수';[...document.querySelectorAll('#cacts button')].find(x=>/보여 드리기/.test(x.textContent)).click();const res2=document.getElementById('cbody').innerText;
  const sp=MG.judge(['기말고사','시험','도서관']);return {h,start:/ㄱ, ㅅ, ㄷ/.test(start),res:/점수/.test(res),err,res2:/쌀국수/.test(res2)&&/점수/.test(res2),sp:sp.score,list:MG.D.poem.list.length,ini:[MG.ini('까치'),MG.ini('abc')]};});
ok('ㄱㅅㄷ 삼행시: 할아버지 E → 골라 짓기, 직접 짓기(첫소리 검사), 특별상, 명예의 전당',/할아버지/.test(poem.h)&&poem.start&&poem.res&&/ㅅ로 시작하지 않아요/.test(poem.err)&&poem.res2&&poem.sp===99&&poem.list===2&&poem.ini[0]==='ㄲ'&&poem.ini[1]===null,poem);
// 키가 본 게임으로 새지 않는다: 입력창에 e를 쳐도 interact가 안 불린다
const leak=await p.evaluate(()=>{let called=0;const o=RPGX.interact;RPGX.interact=(...a)=>{called++;return o(...a);};MiniGames.poemStart();[...document.querySelectorAll('#cacts button')].find(x=>/직접/.test(x.textContent)).click();const el=document.getElementById('mgP0');el.focus();el.dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true}));RPGX.interact=o;__g.closeCard();return called;});
ok('삼행시 입력창에서 E를 쳐도 본 게임 상호작용이 안 일어난다',leak===0,leak);
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
