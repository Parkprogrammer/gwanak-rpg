// 연구실 놀이 스모크 테스트
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/researchtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/ResearchGames/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-research-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ResearchGames&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
// 연구동 카드 버튼과 고르는 카드
const card=await p.evaluate(()=>{const g=__g;const lab=g.B.find(b=>b.k==='lab');g.enterBuilding(lab);const grp=[...document.querySelectorAll('#cacts button')].some(x=>/여기서 하는 놀이/.test(x.textContent));
  const n=__acts().filter(x=>/정직한|8쪽|GPU|추세선|간식|리뷰어/.test(x.textContent)).length;g.closeCard();ResearchGames.chooser();const m=[...document.querySelectorAll('#cacts button')].filter(x=>/정직한|8쪽|GPU|추세선|간식|리뷰어/.test(x.textContent)).length;g.closeCard();return {grp,n,m,npc:!!ResearchGames.npc};});
ok('연구동 카드의 놀이 묶음 단추에 6가지, 선배 고르기 카드, 선배 NPC',card.grp&&card.n===6&&card.m===6&&card.npc,card);
// 잘 하는 사람처럼 돌린다
const runs=await p.evaluate(()=>{const MG=MiniGames,RG=ResearchGames,out={};const sim=(g,fn,max)=>{for(let i=0;i<120*(max||70);i++){if(g.state.over)break;fn&&fn(g.state,i);MG.sim(1/120);}return g.state;};
  let g;MG.open(RG.honestGame());MG.cur.manual=true;g=MG.cur.g;let s=sim(g,st=>{for(const it of st.items)if(it.bad&&!it.t&&it.y>150)g.tap(it.x,it.y);});out.honest={over:s.over,score:s.score,life:s.life};MG.close();
  MG.open(RG.page8Game());MG.cur.manual=true;g=MG.cur.g;s=sim(g,(st,i)=>{if(st.msgT>0||i%30)return;if(st.sel.size===0){const L=st.opts.map((o,k)=>[o,k]).filter(x=>!x[0].cheat);let best=null;for(let m=1;m<32;m++){let p=0,c=0,ks=[];L.forEach((x,j)=>{if(m>>j&1){p+=x[0].p;c+=x[0].cost;ks.push(x[1]);}});if(st.start-p<=8&&(!best||c<best.c))best={c,ks};}best.ks.forEach(k=>st.sel.add(k));g.buttons[0][1]();}});out.page8={over:s.over,score:s.score};MG.close();
  MG.open(RG.gpuGame());MG.cur.manual=true;g=MG.cur.g;s=sim(g,(st,i)=>{if(i%40||!st.job)return;const L=st.cols.map(q=>q.reduce((a,j)=>a+j.rem,0));let k=L.indexOf(Math.min(...L));g.key(String(k+1),true);});out.gpu={over:s.over,score:s.score,lost:s.lost};MG.close();
  MG.open(RG.fitGame());MG.cur.manual=true;g=MG.cur.g;s=sim(g,(st,i)=>{if(st.resT>0||st.drawing||i%20)return;const [m,b]=st.best;g.tap(60,m*60+b);g.drag(320,m*320+b,true);g.release();});out.fit={over:s.over,score:s.score};MG.close();
  MG.open(RG.snackGame());MG.cur.manual=true;g=MG.cur.g;s=sim(g,(st,i)=>{if(st.msgT>0||i%30)return;const N=12;let best=null;for(let mask=1;mask<1<<N;mask++){let c=0;const set=[];for(let k=0;k<N;k++)if(mask>>k&1){c+=[1500,3000,2500,1300,4000,2000,1200,1500,3000,1000,1300,1800][k];set.push(k);}if(c>10000)continue;
    const ok=st.ms.every(m=>set.some(k=>{const T=[["단것","초코"],["짭짤","견과"],["단것","밀가루"],["든든"],["과일"],["짭짤","밀가루"],["음료"],["음료","과일"],["든든"],["단것","민트"],["음료","콩"],["짭짤"]][k];return T.includes(m.like)&&!(m.cant&&T.includes(m.cant));}));if(ok&&(!best||c<best.c))best={c,set};}
    st.sel=new Set(best.set);g.key('Enter',true);});out.snack={over:s.over,score:s.score,happy:s.happy};MG.close();
  MG.open(RG.reviewerGame());MG.cur.manual=true;g=MG.cur.g;s=sim(g,(st,i)=>{if(st.msgT>0||i%30)return;const k=st.opts.findIndex(o=>o[1]===2);g.key(String(k+1),true);});out.reviewer={over:s.over,pts:s.pts,result:s.result,rate:!!document.querySelector('#mgOv .mgRate')};MG.close();
  return {out,stamps:Object.keys(RG.D.stamp).length};});
const o=runs.out;
ok('정직한 연구자: 유혹만 거절하면 목숨 3개',o.honest.over&&o.honest.life===3&&o.honest.score>=100,o.honest);
ok('8쪽 맞추기: 꼼수 없이 맞추면 점수',o.page8.over&&o.page8.score>=200,o.page8);
ok('GPU 줄서기: 고르게 넣으면 점수',o.gpu.over&&o.gpu.score>=30,o.gpu);
ok('추세선 긋기: 최소제곱 직선이면 거의 만점',o.fit.over&&o.fit.score>=390,o.fit);
ok('간식 당번: 모두 만족하면 높은 점수',o.snack.over&&o.snack.happy===12&&o.snack.score>=300,o.snack);
ok('리뷰어 2: 성실한 답만 고르면 Accept, 좋아요 줄',o.reviewer.over&&o.reviewer.pts===12&&/Accept/.test(o.reviewer.result)&&o.reviewer.rate,o.reviewer);
ok('연구 성과 도장이 쌓인다',runs.stamps>=4,runs.stamps);
await p.screenshot({path:OUT+'/연구실.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
