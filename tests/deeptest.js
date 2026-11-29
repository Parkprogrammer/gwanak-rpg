// 관악 RPG 4차 스모크: 스킬, 제작, 동료, 전투, 던전, 저장 v2 왕복, presence/grant
// 사용: node tests/run.js tests/deeptest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i).slice(0,300)]);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/RPG/.test(m.text()))errs.push(m.text().slice(0,160));});
try{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.RPGX&&RPGX._deep&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
const r=await p.evaluate(async()=>{const g=__g,X=RPGX,Dp=X._deep,o={};g.closeCard();
  RPG._.xp(400);await new Promise(r=>setTimeout(r,300));o.sp=Dp.D.sp;o.learn=Dp.learn('prep')&&Dp.learn('logic');o.skills={...Dp.D.skills};
  Dp.addMat('paper',3);Dp.addMat('bean',1);o.craft=Dp.craft('jokbo');o.bag=__rpgw.bag.includes('cr_jokbo');
  const n=g.npcs.find(n=>n.arch==='senior');n.rel=3;n.met=true;o.recruit=Dp.recruit(n);
  let res=null;Dp.battle([{n:'테스트 봇',hp:10,atk:[1,2],moves:['삐']}],{onEnd:w=>res=w});
  for(let i=0;i<10&&res===null;i++){const bt=[...document.querySelectorAll('#cacts button')].find(x=>x.textContent==='공격');bt&&bt.click();}o.win=res;
  Dp.startDungeon();o.dungeon=document.getElementById('cwho').innerText;g.closeCard();
  o.pres=RPGSave.presence();o.save=RPGSave.save('1',true);const lv=__rpg.lv;
  Dp.D.skills={};Dp.D.mat={};__rpg.lv=1;o.load=RPGSave.load('1');o.after={lv:__rpg.lv,lv0:lv,skills:{...Dp.D.skills},party:Dp.D.party.length,bag:__rpgw.bag.includes('cr_jokbo')};
  o.list=RPGSave.list().map(s=>s.slot+':'+(s.empty?'-':s.level));o.valid=RPGSave.validate(RPGSave.collect());
  const pay=g.P.pay;RPGSave.grant({xp:20,money:3000,note:'테스트'});o.grant=g.P.pay-pay;g.closeCard();
  Dp.hub();o.hub=document.querySelectorAll('#cacts button').length;g.closeCard();
  return o;});
ok('스킬 포인트, 습득',r.sp>=1&&r.learn,r);ok('제작',r.craft&&r.bag);ok('동료 모집',r.recruit);ok('전투 승리',r.win===true);ok('던전 입장',/지하/.test(r.dungeon),r.dungeon);
ok('presence 일정',r.pres.sched&&r.pres.sched.length>0,r.pres);ok('저장→불러오기 복원',r.save&&r.load&&r.after.lv===r.after.lv0&&r.after.skills.logic===1&&r.after.party===1&&r.after.bag,r.after);
ok('저장 검증 통과',r.valid===null,r.valid);ok('grant',r.grant===3000);ok('허브 카드',r.hub>5);
await p.waitForTimeout(1500);const fol=await p.evaluate(()=>{const P=__g.P,n=__g.npcs.find(n=>n.follow);return n?Math.hypot(n.x-P.x,n.z-P.z):-1;});ok('동료가 따라옴',fol>=0&&fol<8,fol);
await p.screenshot({path:OUT+'/deep.png'});
ok('페이지 오류 없음',!errs.length,errs);}catch(e){ok('실행',false,e.message);}
for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);await b.close();})();
