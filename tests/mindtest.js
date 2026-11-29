// NPC 마음(npc-mind.js) 자동 테스트: 대화 카드, 기억, 소문 전파, 변형, 이벤트 일정 반응, 비, 부수기 목격, 저장, 규칙 대사
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(name,cond,info='')=>{results.push([cond?'PASS':'FAIL',name,info]);};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|rpg\.js|Failed to load resource/.test(m.text()))errs.push('console: '+m.text().slice(0,160))});
// 서버 없이 돌릴 때: URL 자리에 폴더 경로를 주면 Playwright가 파일을 직접 내준다
if(!/^https?:/.test(URL)){const fs=require('fs'),path=require('path');const root=path.resolve(URL);const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png'};
  await p.route('http://game.local/**',r=>{const f=path.join(root,decodeURIComponent(new globalThis.URL(r.request().url()).pathname));if(!f.startsWith(root)||!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,contentType:(T[path.extname(f)]||'application/octet-stream')+'; charset=utf-8',body:fs.readFileSync(f)});});
  await p.route(u=>!u.href.startsWith('http://game.local/'),r=>r.abort());await p.goto('http://game.local/index.html',{waitUntil:'domcontentloaded'});}else await p.goto(URL);await p.waitForFunction(()=>window.__g&&window.Mind&&Mind.G,null,{timeout:+(process.env.BOOT_TIMEOUT||240000)});await p.waitForTimeout(600);
await p.evaluate(()=>{document.getElementById('card').hidden=true;});
ok('모든 NPC에 마음이 생김',await p.evaluate(()=>__g.npcs.every(n=>Mind.minds.has(n.id))));
ok('사이드에 캠퍼스 상황 패널',await p.evaluate(()=>!!document.getElementById('mindPanel')&&document.getElementById('mindPanel').innerText.includes('캠퍼스 상황')));
// 대화: 밖에 있는 NPC 옆으로 가서 E
const info=await p.evaluate(()=>{const g=__g;let n=g.npcs.find(n=>n.vis&&!n.fixed&&n.tt&&n.tt.length)||g.npcs.find(n=>n.vis&&!n.fixed);if(!n){n=g.npcs.find(n=>!n.fixed&&n.tt&&n.tt.length);g.npcLeave(n);}g.P.x=n.x+1.5;g.P.z=n.z+1;window.__n=n;return n.name;});
await p.waitForTimeout(300);await p.keyboard.press('e');
const card=await p.evaluate(()=>({open:!document.getElementById('card').hidden,who:document.getElementById('cwho').innerText,body:document.getElementById('cbody').innerText,btns:[...document.querySelectorAll('#cacts button')].map(b=>b.textContent)}));
ok('E로 대화 카드(마음 버전)',card.open&&/처음 보는 사이|아는 사이/.test(card.who),card.who);
ok('대화 선택지',['요즘 어때요?','오늘 뭐 해요?','들은 소문 있어요?','직접 말하기'].every(x=>card.btns.includes(x)),card.btns.join('|'));
ok('첫 만남 인사',/처음/.test(card.body),card.body.slice(0,80));
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='오늘 뭐 해요?').click());
const today=await p.evaluate(()=>({body:document.getElementById('cbody').innerText,g:Mind.goals(__n).map(x=>x.txt)}));
ok('오늘 일정이 실제 시간표에서 나옴',today.g.length>0&&today.g.some(t=>today.body.includes(t.split(' (')[0].slice(6))),today.body.slice(0,120));
// 관악당 베스트 글을 NPC가 말해 줌
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='관악당 베스트 봤어요?').click());
const best=await p.evaluate(()=>document.querySelector('.mind-line').innerText);
ok('NPC가 관악당 베스트 글과 댓글을 말함',/베스트/.test(best)&&best.length>30,best.slice(0,90));
// 직접 말하기(키 없음 → 규칙 대사)
await p.evaluate(()=>[...document.querySelectorAll('#cacts button')].find(b=>b.textContent==='직접 말하기').click());
await p.waitForTimeout(100);await p.fill('#mindInput','점심 어디서 먹어요?');
const posBefore=await p.evaluate(()=>[__g.P.x,__g.P.z]);
await p.press('#mindInput','Enter');await p.waitForTimeout(300);
const reply=await p.evaluate(()=>document.querySelector('.mind-line').innerText);
ok('직접 말하기: 규칙 대사로 대답',/12시 10분|학관|학생회관|식당|파/.test(reply),reply);
ok('입력 중 키가 게임 조작으로 새지 않음',await p.evaluate(b=>!document.getElementById('card').hidden&&Math.hypot(__g.P.x-b[0],__g.P.z-b[1])<0.01,posBefore));
ok('대화가 기억에 남음',await p.evaluate(()=>Mind.mindOf(__n).mem.length>=2));
await p.keyboard.press('Escape');await p.evaluate(()=>{document.getElementById('card').hidden=true;});
// 다음 날 다시 말 걸면 기억을 언급
await p.evaluate(()=>{const g=__g;for(let i=0;i<1440;i++)g.simStep(1,true);const n=__n;if(!n.vis)g.npcLeave(n);g.P.x=n.x+1.5;g.P.z=n.z+1;g.openTalk(n);});
const day2=await p.evaluate(()=>document.querySelector('.mind-line').innerText);
ok('다음 날 기억을 언급',/어제|기억/.test(day2),day2);
await p.evaluate(()=>{document.getElementById('card').hidden=true;});
// 소문 전파
// 오늘 살아 있는 소문 전체의 합으로 본다(소문 하나만 보면 첫 소문을 든 NPC 위치에 따라 무작위로 실패)
const spread=await p.evaluate(()=>{const g=__g;const L=Mind.liveRumors();const sum=()=>L.reduce((s,r)=>s+Mind.rumorPct(r),0);const before=sum();for(let i=0;i<240;i++)g.simStep(1,true);return {n:L.length,before,after:sum(),kinds:L.map(x=>x.kind),mut:Mind.RUM.filter(x=>x.ver>0).length};});
ok('매일 소문이 생김',spread.n>=2,JSON.stringify(spread));
ok('소문이 사람 사이로 퍼짐',spread.after>spread.before,`${spread.before}% → ${spread.after}%`);
// 이벤트: 시험 기간이면 저녁에 도서관으로
const exam=await p.evaluate(()=>{const g=__g;Mind.trigger('exam');const stu=g.npcs.filter(n=>/fresh|senior/.test(n.arch));const lib=stu.filter(n=>n.sched.some(s=>s.b===g.LIB&&s.h0>=18)).length;return {lib,stu:stu.length,ev:Mind.eventToday()&&Mind.eventToday().name};});
ok('시험 기간: 학생 대부분이 저녁에 중도 일정',exam.lib>exam.stu*0.5,JSON.stringify(exam));
const fest=await p.evaluate(()=>{const g=__g;Mind.trigger('fest');g.t=Math.floor(g.t/1440)*1440+19*60+30;for(let i=0;i<90;i++)g.simStep(1,true);const at=g.npcs.filter(n=>n.loc&&n.loc.mind);return {at:at.length,vis:at.filter(n=>n.vis).length};});
ok('축제: 저녁에 무대에 사람이 모이고 보임',fest.at>=8&&fest.vis===fest.at,JSON.stringify(fest));
await p.evaluate(()=>{__g.P.x=Mind.G.npcs.find(n=>n.loc&&n.loc.mind).x+30;__g.P.z=Mind.G.npcs.find(n=>n.loc&&n.loc.mind).z;});await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/mind_fest.png'});
// 비
const rain=await p.evaluate(()=>{const g=__g;Mind.trigger('none');const t0=(Math.floor(g.t/1440)+1)*1440+13*60;g.simStep(t0-g.t,true);Mind.trigger('rain');g.simStep(2,true);return {w:Mind.W.weather,cls:document.body.classList.contains('mind-rain'),wander:g.npcs.filter(n=>n.arch!=='tour'&&n.sched.some(s=>s.b==='WANDER'&&s.h0<=g.t%1440/60&&s.h1>g.t%1440/60)).length};});
ok('비: 날씨가 바뀌고 화면에 비',rain.w!=='맑음'&&rain.cls,JSON.stringify(rain));
ok('비: 산책 일정이 실내로 바뀜',rain.wander===0,JSON.stringify(rain));
await p.waitForTimeout(400);await p.screenshot({path:OUT+'/mind_rain.png'});
// 부수기 목격 → 두려움, 다음 대화 반응
const sm=await p.evaluate(()=>{const g=__g;const n=g.npcs.find(n=>n.vis)||g.npcs[0];if(!n.vis)g.npcLeave(n);g.setSmash(true);for(let i=0;i<5;i++)g.hitAt({x:n.x+1,y:g.hAt(n.x,n.z)+1,z:n.z+1},3);g.setSmash(false);const m=Mind.mindOf(n);g.P.x=n.x+1;g.P.z=n.z+1;g.openTalk(n);return {fear:m.fear,mem:m.mem.filter(x=>x.kind==='smash').length,line:document.querySelector('.mind-line')?document.querySelector('.mind-line').innerText:''};});
ok('부수기 목격을 기억하고 반응',sm.mem>0&&sm.fear>0,JSON.stringify(sm));
await p.evaluate(()=>{document.getElementById('card').hidden=true;__g.restoreAll();});
// 부탁 해결 → 호감과 좋은 소문
const q=await p.evaluate(()=>{const g=__g;const n=g.npcs.find(n=>n.arch==='fresh');const q=g.makeQuest(n);n.quest=q;g.P.quests.push(q);q.done=true;const a0=Mind.mindOf(n).aff;for(let i=0;i<12;i++)g.simStep(1,true);return {d:Mind.mindOf(n).aff-a0,helped:Mind.mindOf(n).tags.includes('helped'),mem:Mind.mindOf(n).mem.some(x=>x.kind==='help'),good:Mind.RUM.some(r=>r.kind==='good'&&r.about==='P')};});
ok('부탁 해결: 호감 상승과 좋은 소문',q.helped&&q.mem&&q.good,JSON.stringify(q));
await p.evaluate(()=>Mind.boardPost());await p.waitForTimeout(400);
ok('피드에 관악당 베스트 글이 올라옴',await p.evaluate(()=>document.getElementById('feed').innerText.includes('관악당 베스트')),await p.evaluate(()=>document.getElementById('feed').innerText.slice(0,120)));
// 저장
ok('기억 저장(localStorage)',await p.evaluate(()=>{Mind.save();const o=JSON.parse(localStorage.getItem('gwanak.mind.v1'));return o&&o.minds.length>0;}));
// AI 설정 카드와 LLM 프롬프트 맥락
await p.evaluate(()=>document.getElementById('mindSet').click());
ok('AI 대화 설정 카드',await p.evaluate(()=>!!document.getElementById('mindKey')&&!!document.getElementById('mindModel')));
await p.evaluate(()=>{document.getElementById('card').hidden=true;});
const ctx=await p.evaluate(()=>Mind.context(__n,Mind.mindOf(__n)));
ok('Claude용 맥락에 기억, 일정, 소문 포함',/\[기억\]/.test(ctx)&&/\[오늘 일정\]/.test(ctx)&&/\[아는 소문\]/.test(ctx),ctx.slice(0,160));
const sdk=await p.evaluate(async()=>{await new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/anthropic-sdk.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});return typeof window.Anthropic;});
ok('Anthropic SDK 번들 로드',sdk==='function',sdk);
ok('페이지 오류 없음',errs.length===0,errs.slice(0,3).join(' | '));
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} PASS`);
await b.close();})();
