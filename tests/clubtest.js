// 동아리 시스템 스모크 테스트: 데이터, 가입, 겸업 제한, 동방 활동, 직급, 스킬, 학관 버튼, 연감 1장, 크로스오버 C5, 가명 모드, 동방 상주, 저장 왕복
// 사용: NO_ASSETS=1 node tests/run.js tests/clubtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
const click=(p,re)=>p.evaluate(s=>{const r=new RegExp(s);const b=[...document.querySelectorAll('#cacts button')].find(x=>r.test(x.textContent));if(b){b.click();return true;}return false;},re);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/RPG|clubs/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Clubs&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}window.__clubAuto=true;__g.closeCard();RPG._.R.queue.length=0;});
const df=await p.evaluate(()=>Clubs.DATA.CLUBS.find(c=>c.id==='danfung'));
ok('Danfung club',!!df&&df.cat==='stage'&&df.at==='SU'&&df.q.length===4,df);
const d=await p.evaluate(()=>{const D=Clubs.DATA;return {n:D.CLUBS.length,uniq:new Set(D.CLUBS.map(c=>c.id)).size,alias:D.CLUBS.every(c=>c.a&&c.a!==c.n),skills:D.CLUBS.every(c=>c.pas&&c.act&&c.q.length===4),btn:!!document.getElementById('clubBtn')};});
ok('데이터: 동아리 30곳 이상, id 중복 없음, 가명, 스킬, 퀴즈, HUD 버튼',d.n>=30&&d.uniq===d.n&&d.alias&&d.skills&&d.btn,d);
// 연감 1장: 간사 → 부스 2 → 가입 → 활동
const y=await p.evaluate(()=>{const g=__g;const s0=Clubs.ybStep().id;g.enterBuilding(g.SU);Clubs.office(g.SU);const s1=Clubs.ybStep().id;Clubs.booth('rugby',g.SU);Clubs.booth('calli',g.SU);const s2=Clubs.ybStep().id;
  const j1=Clubs.join('rugby');const j2=Clubs.join('calli');const j3=Clubs.join('aaa');const j4=Clubs.join('scsc');const C=Clubs.C;
  const pts0=C.pts.rugby;const a1=Clubs.activity('rugby',g.SU);const a2=Clubs.activity('rugby',g.SU);RPG._.R.queue.length=0;g.closeCard();
  return {s0,s1,s2,j:[j1,j2,j3,j4],joined:C.joined.slice(),club:__rpg.club,stamps:C.stamps.length,pts0,pts1:C.pts.rugby,a1,a2,ch:C.yb.ch,pages:C.yb.pages.length,roman:C.roman};});
ok('겸업 최대 3개: 3개 가입, 4번째 거절, R.club 설정',y.j.join()==='true,true,true,false'&&y.joined.length===3&&!!y.club,y);
ok('동방 활동: 하루 1번, 점수, 낭만 상승',y.a1===true&&y.a2===false&&y.pts1>y.pts0&&y.roman>0,y);
ok('연감 1장: 간사→부스→가입→활동 순서로 완료, 1쪽 복원',y.s0==='y1a'&&y.s1==='y1b'&&y.s2==='y1c'&&y.ch===2&&y.pages===1&&y.stamps===2,y);
// 학관 건물 카드 버튼
const bc=await p.evaluate(()=>{const g=__g;g.t=Math.floor(g.t/1440)*1440+13*60;g.renderBuildingCard(g.SU);const t=[...document.querySelectorAll('#cacts button')].map(b=>b.textContent);g.closeCard();return t;});
ok('학관 카드: 부스, 동연 사무실, 동방 버튼, 옛 버튼 없음',bc.some(t=>/부스/.test(t))&&bc.some(t=>/동연 사무실/.test(t))&&bc.filter(t=>/동방/.test(t)).length>=3&&!bc.some(t=>/^동아리 둘러보기$/.test(t)),bc);
// 직급, 스킬, 패시브
const sk=await p.evaluate(()=>{const C=Clubs.C;const m0=RPGX.xpMul();C.pts.calli=35;const r=Clubs.rankName('calli');const u1=Clubs.useSkill('calli');const m1=RPGX.xpMul();const u2=Clubs.useSkill('calli');const sta=RPGX.staRefund();__g.closeCard();return {r,u1,u2,m0,m1,sta};});
ok('부원 승급 → 액티브(버프) 하루 1번, 패시브 체력 환급',sk.r==='부원'&&sk.u1&&!sk.u2&&sk.m1>sk.m0&&sk.sta>=0.08,sk);
// 크로스오버 C5
const cx=await p.evaluate(()=>{const g=__g;g.closeCard();const st=Clubs.startCross('c5');Clubs.crossRun('c5');const b1=[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='다음');b1&&b1.click();
  g.t=Math.floor(g.t/1440)*1440+22*60;Clubs.crossRun('c5');const b2=[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='다음');b2&&b2.click();
  const mid=Clubs.crossStep('c5');Clubs.crossRun('c5');const b3=[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='다음');b3&&b3.click();
  const C=Clubs.C;const r={st,mid:mid&&mid.kind,done:C.crossDone.includes('c5'),win:C.crossWin.includes('c5'),title:document.getElementById('cwho').innerText};g.closeCard();return r;});
ok('크로스오버 C5 별 보러 가자: 망원경→밤 버들골 별자리→일지, 성공',cx.st&&cx.mid==='visit'&&cx.done&&cx.win,cx);
// 가명 모드
const al=await p.evaluate(()=>{Clubs.setAlias(true);const a=Clubs.nm('hanaro');Clubs.setAlias(false);return {a,b:Clubs.nm('hanaro')};});
ok('가명 모드: 하나로 ↔ 발사대',al.a==='발사대'&&al.b==='하나로',al);
// 동방 상주 디버프
const db=await p.evaluate(()=>{const C=Clubs.C,g=__g;const d=g.dayIdx();C.day={d:d-1,act:{},hrs:4,booth:0};const g0=g.P.gpa;Clubs.newDay();return {g0,g1:g.P.gpa,deb:C.debuff};});
ok('동방 상주: 하루 3시간 넘으면 다음 날 학점 감소(서예회 패시브로 절반)',db.deb&&db.g1<db.g0&&db.g0-db.g1<0.03,db);
// 저장 왕복
const sv=await p.evaluate(()=>{const C=Clubs.C;const j=C.joined.join(),pg=C.yb.pages.length,r=Math.round(C.roman);RPGSave.save('2',true);Clubs.apply(null);const empty=Clubs.C.joined.length;const okk=RPGSave.load('2');__g.closeCard();const C2=Clubs.C;
  return {okk,empty,j,j2:C2.joined.join(),pg,pg2:C2.yb.pages.length,r,r2:Math.round(C2.roman),cx:C2.crossDone.includes('c5')};});
ok('저장: 가입, 연감, 낭만, 크로스오버가 세이브에 들어가고 복원',sv.okk&&sv.empty===0&&sv.j2===sv.j&&sv.pg2===sv.pg&&sv.r2===sv.r&&sv.cx,sv);
await p.evaluate(()=>Clubs.hub());await p.screenshot({path:OUT+'/clubs.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
