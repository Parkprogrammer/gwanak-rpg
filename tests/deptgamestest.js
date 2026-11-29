// 학과 미니게임 스모크 테스트
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/deptgamestest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/DeptGames/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-deptgames-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.DeptGames&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
// 건물 버튼
const btn=await p.evaluate(()=>{const g=__g,out={};for(const [id,,nm,,dongs] of DeptGames.LIST){const bd=g.B.find(b=>dongs.includes(String(b.dong)));if(!bd){out[id]='no building';continue;}g.enterBuilding(bd);out[id]=[...document.querySelectorAll('#cacts button')].some(x=>x.textContent.includes(nm));g.exitBuilding&&g.exitBuilding();}return out;});
ok('학과 건물 카드마다 🎓 버튼',Object.values(btn).every(v=>v===true||v==='no building')&&Object.values(btn).filter(v=>v===true).length>=10,btn);
// 각 게임을 끝까지 돌려 본다(아무것도 안 해도 끝나야 하고, 오류가 없어야 한다)
const runs=await p.evaluate(()=>{const MG=MiniGames,out={};const press={physics:g=>g.key(' ',true),beat:g=>g.key(' ',true),rice:g=>g.key(' ',true),stetho:g=>g.key(' ',true),titration:g=>g.key('Enter',true),spell:g=>g.key('ArrowLeft',true),math:g=>g.key('1',true),pill:g=>g.key('1',true),stock:g=>{},bug:g=>g.tap(100,90),micro:g=>{},
  circle:g=>{g.tap(180,100);for(let a=0;a<=64;a++)g.drag(180+Math.sin(a/64*6.283)*80,180-Math.cos(a/64*6.283)*80,true);g.release();}};
  for(const [id,,,,,f] of DeptGames.LIST){MG.open(f());MG.cur.manual=true;const g=MG.cur.g;let i=0;for(;i<120*60;i++){if(g.state.over)break;if(i%60===0)press[id](g);MG.sim(1/120);}
    out[id]={over:!!g.state.over,rate:!!document.querySelector('#mgOv .mgRate')};MG.close();}return out;});
ok('12가지 모두 끝나고 👍/👎가 붙는다',Object.values(runs).every(r=>r.over&&r.rate),runs);
// 원 그리기: 진짜 원이면 높은 점수
const circ=await p.evaluate(()=>{const MG=MiniGames;MG.open(DeptGames.circleGame());MG.cur.manual=true;const g=MG.cur.g;g.tap(180,100);for(let a=0;a<=90;a++)g.drag(180+Math.sin(a/90*6.283)*90,190-Math.cos(a/90*6.283)*90,true);g.release();const s=g.state.last.s;MG.close();return s;});
ok('한 획 원: 고른 원은 90점 이상',circ>=90,circ);
const hub=await p.evaluate(async()=>{await MiniGames.hub();const t=document.getElementById('mgHub').innerText;__g.closeCard();return /맞춤법/.test(t)&&/청진기/.test(t);});
ok('미니게임 모음에 학과 놀이가 보인다',hub);
await p.screenshot({path:OUT+'/학과.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
