// 관악 몬스터(wild.js) 스모크 테스트: 2D 대결 화면 없음, ?wild=on 강제 스폰(월드 3D), 실시간 겨루기 한 판, 도감 등록, 요정 수수께끼, 고양이, 도망, 저장, 스크린샷 2장
// 실행: NO_ASSETS=1 node tests/run.js tests/wildtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student&wild=on',OUT=process.argv[3]||'.';
const BOOT=+process.env.BOOT_TIMEOUT||300000;
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(/\[wild\]/.test(m.text()))errs.push('console: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-wild-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__wild&&window.__rpg&&__rpg.started,null,{timeout:BOOT});
await p.waitForFunction(()=>{const l=document.getElementById('loading');return !l||l.hidden||getComputedStyle(l).display==='none';},null,{timeout:BOOT}).catch(()=>{});await p.waitForTimeout(800);
const quiet=()=>p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;RPG._.R.nextEvt=1e12;if(__g.P.inside)__g.exitBuilding();if(__g.speed===0)__g.setSpeed(1);});
await quiet();await p.waitForTimeout(300);
const def=await p.evaluate(()=>{const W=__wild.WILD;return {n:W.length,models:W.filter(w=>!__wild.MODEL[w.id]).map(w=>w.id),noDog:!W.some(w=>/들개/.test(w.n)),box:!!document.getElementById('wild')};});
ok('명단 75종 이상, 모두 3D 모양, 2D 대결 화면 없음',def.n>=75&&!def.models.length&&def.noDog&&!def.box,def);

const rl=await p.evaluate(()=>{const g=__g;g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;void __wild.why;__wild.cooldown=0;const x0=g.P.x;const R0=Math.random;Math.random=()=>0.01;__wild.walk=0;__wild.frame(0.016);for(let i=0;i<30&&!__wild.mons.length;i++){g.P.x+=5;__wild.frame(0.016);}Math.random=R0;
  const n=__wild.mons.length,inScene=__wild.mons.every(m=>m.g.parent===g.scene),sp=g.speed;g.P.x=x0;__wild.clear();return {n,inScene,sp,why:__wild.why};});
ok('걷다가 3D 몬스터가 월드에 나타남(시간 안 멈춤)',rl.n>=1&&rl.inScene&&rl.sp>0,rl);

const fight=await p.evaluate(async()=>{const g=__g,P=g.P,c=g.camera;g.closeCard();if(RPG._.R.queue)RPG._.R.queue.length=0;void __wild.why;let fx=P.x-c.position.x,fz=P.z-c.position.z;const L=Math.hypot(fx,fz)||1;fx/=L;fz/=L;
  const m=__wild.spawn('kick',{shiny:false,lv:1,at:[P.x+fx*7,P.z+fz*7]});for(let i=0;i<5;i++)__wild.frame(0.05);let calls=0;m.g.traverse(o=>{if(o.isMesh||o.isSprite)calls++;});
  await new Promise(r=>setTimeout(r,1500));return {st:m.st,tgt:__wild.target===m,bar:!document.getElementById('wl-bar').hidden,btns:document.querySelectorAll('#wl-bar button').length,calls,why:__wild.why};});
ok('가까이 가면 겨루기 시작, 버튼 줄, 그리기 호출 적음',fight.st==='fight'&&fight.tgt&&fight.bar&&fight.btns>=6&&fight.calls<=16,fight);
await p.screenshot({path:OUT+'/wild-fight.png'});
await quiet();await p.waitForTimeout(300);
const win=await p.evaluate(()=>{const m=__wild.target;__wild.nocd=true;const h0=m.hp;__wild.act(0);const d1=h0-m.hp;
  m.tele=null;m.nextAtk=0;__wild.frame(0.05);const tele=!!m.tele;const my0=__wild.me.php;if(m.tele)m.tele.t0-=3000;__wild.frame(0.05);const hurt=my0-__wild.me.php;
  let n=0;while(m.st==='fight'&&n<40){__wild.act(n%3);n++;}const down=m.st;m.forceReg=true;__wild.act(6);const res=m.result;__wild.nocd=false;
  const saved=JSON.parse(localStorage.getItem('gwanak-wild-v1')||'{}');return {d1,tele,hurt,n,down,res,reg:!!__wild.S.reg.kick,win:__wild.S.win,saved:!!(saved.reg&&saved.reg.kick),sp:__g.speed,why:__wild.why};});
ok('기술로 기세 감소, 몬스터 예고 공격 판정',win.d1>0&&win.tele&&win.hurt>0,win);
ok('기세 꺾임 → 📸 도감 등록, 저장',win.down==='down'&&win.res==='reg'&&win.reg&&win.win>=1&&win.saved&&win.sp>0,win);
await p.waitForTimeout(2000);await quiet();await p.waitForTimeout(300);
const fy=await p.evaluate(()=>{const P=__g.P;__g.closeCard();void __wild.why;const m=__wild.spawn('f_sha',{shiny:false,at:[P.x+5,P.z]});for(let i=0;i<3;i++)__wild.frame(0.05);const h0=m.hp;__wild.act(9);__wild.frame(0.05);
  const q=m.w.quiz,labels=[...document.querySelectorAll('#wl-bar button')].map(b=>b.textContent);const right=labels.findIndex(t=>t.includes(q[1][q[2]]));__wild.act('q'+right);const r={h0,h1:m.hp,labels};__wild.finish(m,'flee');return r;});
ok('요정 수수께끼 맞히면 기세가 크게 꺾임',fy.h1<fy.h0*0.7,fy);
await p.waitForTimeout(2000);
const cat=await p.evaluate(()=>{for(let i=0;i<40;i++)__wild.frame(0.05);const P=__g.P;const m=__wild.spawn('cat',{shiny:false,at:[P.x+4,P.z]});for(let i=0;i<3;i++)__wild.frame(0.05);
  const labels=[...document.querySelectorAll('#wl-bar button')].map(b=>b.textContent);m.nextAtk=0;for(let i=0;i<10;i++)__wild.frame(0.05);const tele=!!m.tele;
  const f0=__wild.S.flee;__wild.flee(m);for(let i=0;i<40;i++)__wild.frame(0.05);return {labels,tele,fl:__wild.S.flee-f0,left:__wild.mons.length};});
ok('고양이: 겨루기 버튼 없음, 공격 안 함',!cat.labels.some(t=>/반박|질문|밥약|휴강|벼락/.test(t))&&!cat.tele&&cat.fl===1,cat);
const away=await p.evaluate(()=>{const P=__g.P;const m=__wild.spawn('team',{shiny:false,at:[P.x+5,P.z]});for(let i=0;i<3;i++)__wild.frame(0.05);const st=m.st;const x0=P.x;P.x-=40;__wild.frame(0.05);const r=m.result;P.x=x0;for(let i=0;i<40;i++)__wild.frame(0.05);return {st,r};});
ok('멀어지면 겨루기 끝(도망)',away.st==='fight'&&away.r==='flee',away);
await p.evaluate(()=>__wild.openDex());await p.waitForTimeout(500);await p.screenshot({path:OUT+'/wild-dex.png'});
const dx=await p.evaluate(()=>document.getElementById('wl-dex').innerText);ok('도감에 등록 표시',/방치된 킥보드/.test(dx)&&/등록 완료/.test(dx),dx.slice(0,200));
// 도감 분류, 괴물 12종, 오늘의 몬스터, 크기 기록
const catz=await p.evaluate(()=>{const W=__wild,o={};o.n=W.WILD.length;o.cats=W.CATS.map(c=>W.WILD.filter(w=>W.catOf(w)===c[0]).length);o.mon=W.WILD.filter(w=>w.mon).every(w=>W.MODEL[w.id]&&W.QUIP[w.id]&&w.mv.length>=3&&w.sp);
  const f=W.featured();o.ft=!!f&&f.tier!==3&&!f.peace;const or=Math.random;let hit=0;try{const P=__g.P,x0=P.x,z0=P.z;for(let i=0;i<400;i++)if(W.pickWild().id===f.id)hit++;}finally{Math.random=or;}o.hit=hit;
  W.clear&&W.clear();const m=W.spawn('m_dust',{shiny:false,size:1.27,near:true});o.size=!!m&&Math.abs(m.g.scale.x-1.27)<1e-6;if(m){m.hp=0;m.st='down';m.downAt=performance.now();m.forceReg=true;W.target&&(W.target.m=m);}
  return o;});
ok('명단 75종, 분류 다섯(일상, 동물, 괴물 12, 요정 20, 전설), 괴물마다 모양과 혼잣말',catz.n>=75&&catz.cats.length===5&&catz.cats.every(n=>n>0)&&catz.cats[2]===12&&catz.cats[3]===20&&catz.mon,catz);
ok('크기가 개체마다 다르게 적용된다',catz.size,catz);
await p.evaluate(()=>{__wild.closeDex&&__wild.closeDex();__wild.openDex();});
const dx2=await p.evaluate(()=>({tabs:document.querySelectorAll('#wl-dex .wl-tabs button').length,cats:document.querySelectorAll('#wl-dex .wl-cat').length,today:/오늘의 몬스터/.test(document.getElementById('wl-dex').innerText)}));
await p.screenshot({path:OUT+'/wild-dex-cats.png'});
await p.evaluate(()=>{document.querySelector('#wl-dex .wl-tabs button[data-c="mon"]').click();});
const dx3=await p.evaluate(()=>({cats:document.querySelectorAll('#wl-dex .wl-cat').length,ents:document.querySelectorAll('#wl-dex .wl-ent').length}));
ok('도감: 분류 탭 여섯, 구역 다섯, 오늘의 몬스터, 괴물 탭을 누르면 12칸',dx2.tabs===6&&dx2.cats===5&&dx2.today&&dx3.cats===1&&dx3.ents===12,{dx2,dx3});
ok('오류 없음',!errs.length,errs);
}catch(e){console.log('FAIL exception',e.message);results.push(false);}finally{await b.close();}
const pass=results.filter(Boolean).length;console.log(`${pass}/${results.length} passed`);process.exit(pass===results.length?0:1);})();
