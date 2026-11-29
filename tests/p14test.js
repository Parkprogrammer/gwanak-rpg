// 전설 14~16집 스모크 테스트: 팩 읽기, 장소 해석, 전설 몇 개 끝까지 진행, 회상 카드, 신분 이야기 조건, 걸어가서 저절로 시작
// 실행: node tests/run.js tests/p14test.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(/Legends/.test(m.text()))errs.push('console: '+m.text())});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:180000});await p.waitForTimeout(800);
await p.evaluate(()=>{Legends.reset();__g.closeCard&&__g.closeCard();});
const cnt=await p.evaluate(()=>({p14:Legends.L.legends.filter(l=>l._pack==='p14').length,p15:Legends.L.legends.filter(l=>l._pack==='p15').length,p16:Legends.L.legends.filter(l=>l._pack==='p16').length}));
ok('새 팩 읽기 (p14+p15 30개 이상, p16 14개)',cnt.p14+cnt.p15>=30&&cnt.p16===14,JSON.stringify(cnt));
const miss=await p.evaluate(()=>{const m=[];for(const l of Legends.L.legends.filter(l=>/^p1[456]$/.test(l._pack)))l.steps.forEach((s,i)=>{if(s.at.rpg)return;if(!Legends.place(s.at))m.push(l.id+'#'+i);});return m;});
ok('장소 모두 해석',miss.length===0,miss.join(','));
// 끝까지 진행: 우산(연쇄 4단계), 마지막 강의(회상 카드), 새내기 한 학기(칭호와 회상 카드)
const done=await p.evaluate(async()=>{const out={};for(const id of ['umbrella_trip','last_lecture','sem_student']){const l=Legends.L.legends.find(x=>x.id===id);const steps=[];
  for(let i=0;i<l.steps.length+1&&!Legends.S.done[id];i++){Legends.fire(id);steps.push(Legends.S.step[id]);__g.closeCard&&__g.closeCard();await new Promise(r=>setTimeout(r,30));}out[id]={done:!!Legends.S.done[id],steps};}return out;});
ok('전설 3개 단계 진행 후 완료',Object.values(done).every(x=>x.done),JSON.stringify(done));
const mem=await p.evaluate(()=>Object.keys(Legends.S.mem||{}));
ok('회상 카드 남음',mem.includes('last_lecture')&&mem.includes('sem_student'),mem.join(','));
ok('선택지 결말이 회상 카드에 붙음',await p.evaluate(()=>!!(Legends.S.mem.sem_student&&Legends.S.mem.sem_student.end)));
ok('칭호 지급',await p.evaluate(()=>{const s=RPGX._story&&RPGX._story.S;return !s||s.titles.includes('지도 없이 걷는 사람');}));
// 신분 조건: 교수 편을 안 푼 대학원생 편은 시작 불가
ok('신분, 선행 조건',await p.evaluate(()=>{const l=Legends.L.legends.find(x=>x.id==='half_board_b');return !Legends.cond(l.when,l.id);}));
// 걸어가서 저절로 시작: 학생증의 하루 첫 장소(43-1동) 앞
await p.evaluate(()=>{Legends.__fast();const q=Legends.place({dong:'43-1'});__g.P.inside=null;__g.P.riding=false;__g.P.x=q.door?q.door[0]:q.c[0];__g.P.z=q.door?q.door[1]:q.c[1];});
await p.waitForFunction(()=>Legends.S.step.id_card_day>=1||Legends.S.done.id_card_day,null,{timeout:15000}).catch(()=>{});
ok('걸어가면 저절로 시작 (id_card_day)',await p.evaluate(()=>Legends.S.step.id_card_day>=1),String(await p.evaluate(()=>Legends.S.step.id_card_day)));
ok('길 안내 퀘스트 등록',await p.evaluate(()=>{Legends.syncQuest();return __g.P.quests.some(q=>q.kind==='legend'&&/학생증의 하루/.test(q.title));}));
await p.evaluate(()=>{Legends.open();Legends.filter({tab:'mem'});});await p.waitForTimeout(300);
ok('도감 회상 탭',await p.evaluate(()=>document.querySelectorAll('#lg-pp .lg-mem').length>=2));
await p.screenshot({path:OUT+'/p14.png'});
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
