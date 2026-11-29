// UI, 사운드 자동 테스트: 지도(M), 검색, 걷기 안내, 설정 볼륨, 오디오 켜짐, 발소리, 음악 분위기, 휴대폰 접힌 상태판
// 실행: node tests/uitest.js <URL> <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,i]);
const route=process.env.GAME_ROOT?require(process.env.SERVE_JS):null;
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:1200,height:760}});if(route)await route(ctx,process.env.GAME_ROOT);const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('requestfailed',r=>{if(!/fonts\./.test(r.url()))errs.push('failed: '+r.url())});p.on('response',r=>{if(r.status()>=400&&!/\/models\//.test(r.url()))errs.push(r.status()+' '+r.url())});
await p.goto(URL,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g&&window.__ui,null,{timeout:240000});await p.waitForTimeout(800);
await p.click('#cacts button');await p.waitForTimeout(300);
ok('첫 클릭 뒤 오디오 켜짐',await p.evaluate(()=>!!(__audio.ctx&&__audio.ctx.state==='running')),await p.evaluate(()=>__audio.ctx&&__audio.ctx.state));
ok('버튼 클릭음, 카드 닫힘음',await p.evaluate(()=>(__audio.cnt.click||0)>0&&(__audio.cnt.close||0)>0),JSON.stringify(await p.evaluate(()=>__audio.cnt)));
// 걷기 → 발소리
await p.evaluate(()=>{__g.P.x=-60;__g.P.z=-300;});await p.keyboard.down('w');await p.waitForTimeout(8000);await p.keyboard.up('w');
ok('걸으면 발소리',await p.evaluate(()=>(__audio.cnt.step||0)>=2),'걸음 '+await p.evaluate(()=>__audio.cnt.step));
// 다음 수업 줄
ok('다음 수업 안내 줄',await p.evaluate(()=>!document.getElementById('ui-next').hidden&&/다음 수업/.test(document.getElementById('ui-next').innerText)));
// 지도
await p.keyboard.press('m');await p.waitForTimeout(400);
ok('M으로 지도 열기',await p.evaluate(()=>__ui.mapOpen&&!document.getElementById('ui-map').hidden));
await p.fill('#ui-search','301');await p.waitForTimeout(200);
const r1=await p.evaluate(()=>[...document.querySelectorAll('#ui-results button')].map(b=>b.innerText.replace(/\n/g,' ')).slice(0,3));
ok('동 번호로 건물 찾기',r1.length>0&&/301/.test(r1[0]),JSON.stringify(r1));
await p.keyboard.press('Enter');await p.waitForTimeout(300);
ok('검색 결과 고르면 건물 카드',await p.evaluate(()=>!document.getElementById('ui-pick').hidden&&document.getElementById('ui-pick').innerText.includes('301')));
ok('검색창에 e 입력해도 게임이 반응 안 함',await (async()=>{await p.fill('#ui-search','');await p.type('#ui-search','e ');return p.evaluate(()=>document.getElementById('card').hidden&&__ui.mapOpen);})());
await p.fill('#ui-search','중앙도서관');await p.waitForTimeout(200);await p.keyboard.press('Enter');await p.waitForTimeout(200);
await p.click('#ui-go');await p.waitForTimeout(400);
ok('여기로 걷기 → 길 찾기 시작',await p.evaluate(()=>!__ui.mapOpen&&!!__g.P.mtB&&/도서관/.test(__g.P.mtB.label)),await p.evaluate(()=>__g.P.mtB&&__g.P.mtB.label));
await p.keyboard.press('m');await p.waitForTimeout(500);await p.screenshot({path:OUT+'/ui_map_route.png'});
// 지도 클릭으로 건물 고르기
const picked=await p.evaluate(()=>{const c=document.getElementById('ui-mapc').getBoundingClientRect();return [c.left+c.width/2,c.top+c.height/2];});
await p.mouse.wheel(0,-300);await p.waitForTimeout(200);
await p.keyboard.press('Escape');await p.waitForTimeout(200);ok('Esc로 지도 닫기',await p.evaluate(()=>!__ui.mapOpen));
// 미니맵 클릭 → 지도
await p.click('#mini');await p.waitForTimeout(300);ok('미니맵 누르면 지도',await p.evaluate(()=>__ui.mapOpen));await p.keyboard.press('Escape');
// 설정
await p.click('#ui-setBtn');await p.waitForTimeout(300);ok('설정 열기',await p.evaluate(()=>!document.getElementById('ui-set').hidden));
await p.evaluate(()=>{const i=document.querySelector('#ui-set input[data-k=music]');i.value=10;i.dispatchEvent(new Event('input'));});
ok('음악 볼륨 슬라이더',await p.evaluate(()=>Math.abs(__audio.S.music-0.1)<1e-6));
await p.click('#ui-muteAll');ok('모두 끄기',await p.evaluate(()=>__audio.S.mute===true));await p.click('#ui-muteAll');
ok('출처가 설정으로 옮겨짐',await p.evaluate(()=>document.getElementById('ui-cred').innerText.includes('OpenStreetMap')));
await p.screenshot({path:OUT+'/ui_settings.png'});await p.keyboard.press('Escape');
// 시간표 색
await p.keyboard.press('t');await p.waitForTimeout(300);ok('T로 시간표, 과목별 색',await p.evaluate(()=>document.querySelectorAll('.tt td.ui-c').length>0),String(await p.evaluate(()=>document.querySelectorAll('.tt td.ui-c').length)));
await p.keyboard.press('Escape');
// 음악 분위기: 시간대
const moods=await p.evaluate(async()=>{const r=[];for(const h of [7,13,18,23]){__g.t=Math.floor(__g.t/1440)*1440+h*60;await new Promise(f=>setTimeout(f,150));r.push(__audio.mood);}return r;});
ok('시간대별 음악 분위기',moods.join()==='morning,day,dusk,night',moods.join());
await p.evaluate(()=>{document.getElementById('card').hidden=true;});
// 셔틀 소리: 정류장에서 버스가 서면 문 소리
await p.evaluate(()=>{const s=__g.STOPS[0];__g.P.x=s.c[0]+6;__g.P.z=s.c[1]+4;__g.setSpeed(4);});
const t0=Date.now();let door=false;while(Date.now()-t0<90000){door=await p.evaluate(()=>(__audio.cnt.busDoor||0)>0);if(door)break;await p.waitForTimeout(500);}
ok('셔틀 문 소리',door);await p.evaluate(()=>__g.setSpeed(1));
// 부수기 음악
await p.evaluate(()=>__g.setSmash(true));await p.waitForTimeout(300);ok('부수기 모드 음악',await p.evaluate(()=>__audio.mood==='smash'));await p.evaluate(()=>__g.setSmash(false));
// 휴대폰
await p.evaluate(()=>{document.querySelectorAll('.ui-ov').forEach(o=>o.hidden=true);document.getElementById('card').hidden=true;});await p.mouse.click(683,400);await p.keyboard.press('h');await p.waitForTimeout(300);ok('H로 화면 UI 숨김',await p.evaluate(()=>['hud','side','mini'].every(id=>getComputedStyle(document.getElementById(id)).display==='none')));await p.screenshot({path:OUT+'/ui_clean.png'});
await p.keyboard.press('h');await p.waitForTimeout(300);ok('H로 다시 보이기',await p.evaluate(()=>getComputedStyle(document.getElementById('hud')).display!=='none'));
await p.evaluate(()=>{const h=[...document.querySelectorAll('#side>section>h2')].find(h=>h.textContent.includes('도감'));h&&h.click();});await p.waitForTimeout(200);ok('수첩 칸 펼치기',await p.evaluate(()=>{const h=[...document.querySelectorAll('#side>section>h2')].find(h=>h.textContent.includes('도감'));return !!h&&!h.parentNode.classList.contains('ui-sfold');}));
const m=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});if(route)await route(m,process.env.GAME_ROOT);const mp=await m.newPage();mp.on('pageerror',e=>errs.push('mobile pageerror: '+e.message));
await mp.goto(URL,{waitUntil:'domcontentloaded'});await mp.waitForFunction(()=>window.__g&&window.__ui,null,{timeout:240000});await mp.waitForTimeout(800);await mp.evaluate(()=>document.querySelector('#cacts button').click());await mp.waitForTimeout(400);
const hh=await mp.evaluate(()=>document.getElementById('hud').getBoundingClientRect().height);ok('휴대폰 상태판이 접혀 화면 40% 이하',hh<844*0.4,hh.toFixed(0)+'px');
await mp.screenshot({path:OUT+'/ui_m_play.png'});
await mp.tap('.ui-quick button');await mp.waitForTimeout(200);ok('메뉴 펼치기',await mp.evaluate(()=>getComputedStyle(document.getElementById('smBtn')).display!=='none'));await mp.screenshot({path:OUT+'/ui_m_menu.png'});await mp.tap('.ui-quick button');
ok('휴대폰 속도 버튼 보임',await mp.evaluate(()=>['sp0','spDn','spv','spUp'].every(id=>{const e=document.getElementById(id);return e&&e.getBoundingClientRect().width>0;})));
await mp.tap('#ui-qMap');await mp.waitForTimeout(500);ok('휴대폰 지도',await mp.evaluate(()=>__ui.mapOpen));
await mp.screenshot({path:OUT+'/ui_m_map.png'});
ok('휴대폰 상태판 접힘(화면 25% 미만)',await mp.evaluate(()=>{const ov=document.querySelector('.ui-ov:not([hidden])');if(ov&&window.__ui)__ui.closeMap();return document.getElementById('hud').getBoundingClientRect().height<innerHeight*0.25;}));
await mp.tap('#hud .ui-fold button:last-child');await mp.waitForTimeout(300);ok('눈 버튼으로 UI 숨김',await mp.evaluate(()=>getComputedStyle(document.getElementById('hud')).display==='none'&&!document.getElementById('ui-eye').hidden));
await mp.tap('#ui-eye');await mp.waitForTimeout(300);ok('UI 다시 보이기',await mp.evaluate(()=>getComputedStyle(document.getElementById('hud')).display!=='none'));
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){results.push(['FAIL','테스트 중단',String(e.message).split('\n').slice(0,6).join(' / ')]);}
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);await b.close();})();
