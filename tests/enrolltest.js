// 입학(멀티플레이 로비)에서 신분 고르기 테스트. 로컬 월드 서버가 필요하다:
//   cd server && npm i && STATIC=$(cd .. && pwd) PORT=8787 node node.js   →   node tests/enrolltest.js http://localhost:8787 [출력폴더]
const {chromium}=require('playwright');
const BASE=process.argv[2]||'http://localhost:8787',OUT=process.argv[3]||'.';
const URL=BASE+'/index.html?rpg=1&server='+BASE.replace(/^http/,'ws');
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.RPGJobs&&window.__net,null,{timeout:300000});
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}});
await p.waitForFunction(()=>/guest|online/.test(__net.status()),null,{timeout:60000});
await p.evaluate(()=>__net.openLobby());await p.waitForSelector('#net-lobby .jobs button',{timeout:20000});
const chips=await p.evaluate(()=>({n:document.querySelectorAll('#net-lobby .jobs button').length,open:document.querySelectorAll('#net-lobby .jobs button:not([disabled])').length,started:RPGJobs.started()}));
ok('입학 화면에 신분 칩 17개, 열린 신분 6개',chips.n===17&&chips.open===6&&chips.started===false,chips);
await p.evaluate(()=>{document.querySelector('#net-lobby .jobs button[data-r=hiker]').click();const n=document.getElementById('net-name');n.value='등산'+Math.floor(Math.random()*9000+1000);document.getElementById('net-pin').value='4826';document.getElementById('net-make').click();});
try{await p.waitForFunction(()=>__net.me&&__net.me(),null,{timeout:20000});}catch(e){console.log('DEBUG',JSON.stringify(await p.evaluate(()=>({hint:(document.getElementById('net-namehint')||{}).textContent,lob:(document.getElementById('net-lobby')||{}).innerText.slice(0,300),st:__net.status(),role:__rpg.role,started:__rpg.started,toasts:document.getElementById('toasts').innerText}))));throw e;}
const me=await p.evaluate(()=>({role:__rpg.role,started:__rpg.started,srv:__net.me().role,sid:__net.me().sid,label:__net.me().sidLabel}));
ok('등산객으로 입학: 게임 역할과 서버 신분이 모두 등산객, 방문증 번호(8로 시작)',me.role==='hiker'&&me.started&&me.srv==='hiker'&&/^\d{4}-8/.test(me.sid)&&me.label==='방문증',me);
await p.screenshot({path:OUT+'/enroll.png'});
ok('오류 없음',errs.length===0,errs.slice(0,3).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,500));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
