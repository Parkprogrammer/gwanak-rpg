// 고레벨 성장 스모크(rpg-peak.js, 브라우저). 빠른 검증은 node tests/peaknode.js: 곡선과 상한, 전문화, 명성 적립과 배분, 주간 도전 하나 완료, 연쇄 보스 적 구성, 탐험 코스, 새 학기, 저장 왕복
// 사용: node tests/run.js tests/peaktest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&role=grad&server=off&gfx=low',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i).slice(0,400)]);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/peak/i.test(m.text()))errs.push(m.text().slice(0,160));});
try{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.Peak&&window.RPGX&&RPGX._peak&&window.__rpg&&__rpg.started,null,{timeout:600000});await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{const g=__g,K=Peak,A=RPG._,R=__rpg,o={};g.closeCard();R.queue.length=0;
  // 곡선: Lv 10까지 그대로, 그 뒤 완만, 상한 40
  R.lv=10;o.n10=A.need();R.lv=11;o.n11=A.need();R.lv=30;o.n30=A.need();o.cap=A.LVCAP;
  // 고레벨 상태 강제
  R.lv=16;R.xp=0;K.tick();
  o.pickLow=K.pickSpec('lab')&&!!K.Z.jq.grad;K.Z.jq.grad=null;K.ceremony(1,'lab');g.closeCard();R.queue.length=0;o.spec=K.Z.spec.grad;o.specN=(K.specOf()||{}).n;
  const p0=R.s.paper||0;K.tick();R.s.paper=p0+5;K.tick();o.paperGain=Math.round((R.s.paper-p0)*100)/100;
  // 전문 기술(Lv 18, 연구실)
  R.lv=18;g.P.inside=R.lab;const out=K.useAct(R.lab);o.act=!!out;o.act2=K.useAct(R.lab);g.closeCard();g.P.inside=null;
  // 명성: Lv 20 이상에서 경험치의 30%
  R.lv=21;K.tick();const pts0=K.Z.rn.pts+K.Z.rn.rank*800;Balance.pass(()=>A.xp(1000,'시험용'));K.tick();o.rnGain=Math.round(K.Z.rn.pts+K.Z.rn.rank*800-pts0);
  K.gain(4000);o.rank=K.Z.rn.rank;o.free=K.Z.rn.free;o.alloc=K.alloc('luck');o.luckA=K.Z.rn.a.luck;o.bonLuck=K.bon('luck');
  // 상한: Lv 40에서 남는 경험치는 0으로, 명성 100%
  R.lv=40;R.xp=0;K.tick();const q0=K.Z.rn.pts+K.Z.rn.rank*800;Balance.pass(()=>A.xp(500,'시험용'));o.lvAfter=R.lv;K.tick();o.xpAfter=R.xp;o.capGain=Math.round(K.Z.rn.pts+K.Z.rn.rank*800-q0);
  R.lv=22;K.tick();
  // 주간 도전 하나 완료: 이번 주 도전 중 첫 번째를 목표치만큼 진행시킨다
  const wk=K.week();o.wk=wk.ids.slice();const id=wk.ids.includes('study')?'study':wk.ids.includes('walk')?'walk':wk.ids.includes('climb')?'climb':wk.ids.includes('met')?'met':wk.ids[0];
  const goal=K.CH[id].goal;const before=K.Z.wkTotal,med=K.Z.medals;
  if(id==='study')R.cnt.study+=goal;else if(id==='walk')K.Z.walk+=goal;else if(id==='climb')R.climb+=goal;else if(id==='events'){for(let i=0;i<goal;i++)R.log.push('x');}
  else if(id==='raid')K.Z.raid.clears+=1;else if(id==='exp')K.Z.exp.clears.loop=(K.Z.exp.clears.loop||0)+1;else if(id==='met'){let n=0;for(const x of g.npcs){if(!x.met&&n<goal){x.met=true;n++;}}}
  else {wk.base[id]=(wk.base[id]||0)-goal;}
  o.chId=id;o.claim=K.claimCheck();o.wkDone=K.Z.wkTotal-before;o.medal=K.Z.medals-med;
  // 연쇄 보스 적 구성
  const f=K.raidFoes(1);o.raid=f.map(x=>x.n+':'+x.hp);
  // 탐험 코스
  o.exp=Object.keys(K.EXPS).map(k=>k+':'+((K.expPts(k)||[]).length));
  // 새 학기
  g.t=28*1440+10*60;o.semReady=K.semReady();o.sem=K.nextSem('notes');o.semN=K.Z.sem.n;o.legacy=K.Z.sem.legacy.slice();o.semEv=A.EVENTS.filter(e=>/^pk_/.test(e.id)&&e.when()).length;
  // 카드
  K.card();o.card=document.getElementById('cwho').innerText;o.btns=[...document.querySelectorAll('#cacts button')].map(b=>b.textContent).slice(0,6);g.closeCard();
  // 저장 왕복
  const sv=RPGSave.collect();o.saved=!!(sv.ext&&sv.ext.peak&&sv.ext.peak.spec.grad==='lab');const rk=K.Z.rn.rank;K.apply({});o.reset=K.Z.rn.rank;K.apply(sv.ext.peak);o.back=K.Z.rn.rank===rk&&K.Z.sem.n===2;
  o.side=(document.getElementById('rpgExtra')||{}).innerHTML.slice(-200);
  return o;});
ok('곡선: Lv 10 그대로, 그 뒤 완만, 상한 40',r.n10===460&&r.n11===480&&r.n30===860&&r.cap===40,r);
ok('전문화 선택(Lv 15+)',r.pickLow&&r.spec==='lab'&&r.specN==='연구 트랙',r);
ok('전문화 상시 효과: 논문 +20%',r.paperGain>5.5,r.paperGain);
ok('전문 기술 하루 한 번',r.act&&!r.act2,r);
ok('명성 적립(30%)과 등급, 배분',r.rnGain>=200&&r.rnGain<=400&&r.rank>=1&&r.alloc&&r.luckA===1&&r.bonLuck>0,r);
ok('상한 Lv 40: 레벨 그대로, 경험치는 명성 100%',r.lvAfter===40&&r.xpAfter===0&&r.capGain>=450,r);
ok('주간 도전 하나 완료',r.wk.length===3&&r.claim>=1&&r.wkDone>=1&&r.medal>=1,r);
ok('연쇄 보스 셋',r.raid.length===3,r.raid);
ok('새 학기: 유산, 2학기 사건',r.semReady&&r.sem&&r.semN===2&&r.legacy[0]==='notes'&&r.semEv===8,r);
ok('고학년 수첩 카드',/고학년 수첩/.test(r.card)&&r.btns.length>0,r);
ok('저장 왕복',r.saved&&r.reset===0&&r.back,r);
console.log('탐험 코스 지점 수',r.exp.join(', '));
await p.screenshot({path:OUT+'/peak.png'});
ok('페이지 오류 없음',!errs.length,errs);}catch(e){ok('실행',false,e.message);}
for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);await b.close();})();
