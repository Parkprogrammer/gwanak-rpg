// 성장 심화 스모크(rpg-grow.js): 솜씨, 능력치 보너스, 사건 선택지, 컨디션, 인연 약속, 주간 시험, 회고, 저장
// 사용: node tests/run.js tests/growtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&role=student&server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i).slice(0,300)]);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/grow/i.test(m.text()))errs.push(m.text().slice(0,160));});
try{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.Grow&&window.RPGX&&RPGX._grow&&window.__rpg&&__rpg.started,null,{timeout:600000});await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const g=__g,Gr=Grow,o={};g.closeCard();const A=RPG._,R=__rpg;R.queue.length=0;
  // 솜씨와 능력치
  o.int0=RPGX._.stat('INT');Gr.add('study',400);o.lvStudy=Gr.lv('study');o.int1=RPGX._.stat('INT');
  // 걷기 → 몸 솜씨
  Gr.tick();const x0=Gr.Z.sk.body.x+Gr.Z.sk.body.l*1000;for(let i=0;i<12;i++){g.P.x+=25;g.P.inside=null;Gr.tick();}o.body=(Gr.Z.sk.body.x+Gr.Z.sk.body.l*1000)-x0;
  // 사건 선택지
  const ev=A.EVENTS.find(e=>e.id==='group_proj');o.ch0=ev.ch.length;Gr.add('talk',200);o.ch1=ev.ch.length;
  // 컨디션
  const m=()=>RPGX.xpMul();Gr.sleepAt(23.5);const hi=m();o.cond3=Gr.cond();Gr.sleepAt(6);o.cond0=Gr.cond();const lo=m();o.mul=[hi,lo];o.stCap=g.P.st;g.closeCard();
  // 인연 약속
  const L=RPGLife;const n=g.npcs.find(n=>!n.fake&&n.arch==='fresh')||g.npcs[0];n.met=true;L.addFr(n,380);const h0=L.hearts(n);
  const ap=Gr.makeAppt(n,'study');o.appt=!!ap;const st0=R.cnt.study;o.ful=Gr.fulfil();o.h=[h0,L.hearts(n)];o.study=R.cnt.study-st0;g.closeCard();
  // 주간 시험
  const gpa0=g.P.gpa;const ex=Gr.exam();o.exam=ex;o.gpa=[gpa0,g.P.gpa];o.examCard=document.getElementById('cwho').innerText;g.closeCard();
  // 회고
  Gr.Z.revW=-1;Gr.review();o.rev=document.getElementById('cwho').innerText;o.revBtns=document.querySelectorAll('#cacts button').length;
  const fb=[...document.querySelectorAll('#cacts button')].find(x=>/공부/.test(x.textContent));fb&&fb.click();o.focus=Gr.Z.focus;
  // 저장 왕복
  const sv=RPGSave.collect();o.saved=!!(sv.ext&&sv.ext.grow&&sv.ext.grow.sk.study.l===Gr.lv('study'));const lvS=Gr.lv('study');Gr.apply({});o.reset=Gr.lv('study');Gr.apply(sv.ext.grow);o.back=Gr.lv('study')===lvS;
  o.side=(document.getElementById('rpgExtra')||{}).innerHTML||'';
  return o;});
ok('공부 솜씨 오름, 지능 보너스',r.lvStudy>=3&&r.int1>r.int0,r);ok('걷기로 몸 솜씨',r.body>0,r.body);ok('솜씨 선택지 열림',r.ch1===r.ch0+1,[r.ch0,r.ch1]);
ok('컨디션: 일찍 자면 상쾌, 밤새면 녹초',r.cond3===3&&r.cond0===0&&r.mul[0]>r.mul[1]&&r.stCap<=60,r);
ok('약속 지키면 우정, 공부',r.appt&&r.ful&&r.h[1]>r.h[0]&&r.study>=30,r);ok('주간 시험 학점 변화',r.exam&&r.gpa[0]!==r.gpa[1]&&/시험/.test(r.examCard),r);
ok('주간 회고, 다짐',/회고/.test(r.rev)&&r.revBtns>=5&&r.focus==='study',r);ok('저장 왕복',r.saved&&r.reset===0&&r.back,r);
await p.screenshot({path:OUT+'/grow.png'});
ok('페이지 오류 없음',!errs.length,errs);}catch(e){ok('실행',false,e.message);}
for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);await b.close();})();
