// 관악 여행(tour.js) 자동 테스트: 스탬프, 수첩, 퀴즈, 코스 안내, 관악 게서, 사진 모드, 미션, 구간 기록, 고스트, 계절, 휴대폰 화면
// 실행: node tests/run.js tests/tourtest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if((m.type()==='error'&&!/Failed to load resource/.test(m.text()))||/Tour |tour /.test(m.text()))errs.push('console: '+m.text())});p.on('response',r=>{if(r.status()>=400&&!/fonts\./.test(r.url()))errs.push(r.status()+' '+r.url())});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Tour&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{localStorage.removeItem('gwanak-tour-v1')}catch(e){};Tour.reset();});
ok('렌더러 붙잡기',await p.evaluate(()=>!!window.__renderer));
ok('명소 위치 해석',await p.evaluate(()=>Object.keys(Tour.POS).length),await p.evaluate(()=>Object.keys(Tour.POS).length+'/'+Tour.LM.length+' 빠짐:'+Tour.LM.filter(l=>!Tour.POS[l.id]).map(l=>l.id).join(',')));
if(await p.evaluate(()=>!document.getElementById('card').hidden))await p.click('#cacts button');await p.waitForTimeout(400);
ok('상태판 여행 버튼',await p.evaluate(()=>!!document.getElementById('tour-btn')));
// 스탬프: 자하연으로 순간 이동
await p.evaluate(()=>{const q=Tour.POS.jaha;__g.P.x=q.c[0]+3;__g.P.z=q.c[1]+3;});await p.waitForTimeout(1500);
ok('다가가면 스탬프',await p.evaluate(()=>!!Tour.S.stamps.jaha));
ok('스탬프 카드 그림(도착 화면)',await p.evaluate(()=>(Tour.S.stamps.jaha&&Tour.S.stamps.jaha.img||'').length>2000),await p.evaluate(()=>(Tour.S.stamps.jaha&&Tour.S.stamps.jaha.img||'').length));
ok('스탬프 알림 표시',await p.evaluate(()=>{const e=document.getElementById('tour-stamp');return e&&!e.hidden;}));
await p.screenshot({path:OUT+'/tour-stamp.png'});
// 수첩
await p.keyboard.press('j');await p.waitForTimeout(300);
ok('J로 수첩 열기',await p.evaluate(()=>{const e=document.getElementById('tour-pp');return e&&!e.hidden&&/오늘의 관악/.test(e.textContent);}));
await p.screenshot({path:OUT+'/tour-pp-today.png'});
await p.click('#tour-pp [data-tab=stamps]');await p.waitForTimeout(200);
ok('도감 카드',await p.evaluate(()=>document.querySelectorAll('#tour-pp .pp-card').length>=20),await p.evaluate(()=>document.querySelectorAll('#tour-pp .pp-card').length));
await p.click('#tour-pp [data-lm=jaha]');await p.waitForTimeout(200);
await p.screenshot({path:OUT+'/tour-pp-detail.png'});
await p.click('#tour-pp [data-quiz=jaha][data-v="0"]');await p.waitForTimeout(200);
ok('OX 퀴즈 정답 처리',await p.evaluate(()=>Tour.S.quiz.jaha===true));
ok('첫 판엔 첫 코스 자동 안내',await p.evaluate(()=>__g.P.quests.some(q=>q.kind==='tour')));
await p.evaluate(()=>Tour.startRoute(null));
await p.click('#tour-pp [data-tab=routes]');await p.waitForTimeout(150);
await p.click('#tour-pp [data-route=first]');await p.waitForTimeout(150);
ok('코스 안내 → 할 일, 화살표',await p.evaluate(()=>__g.P.quests.some(q=>q.kind==='tour'&&!q.done)),await p.evaluate(()=>JSON.stringify(__g.P.quests.filter(q=>q.kind==='tour').map(q=>q.title))));
await p.screenshot({path:OUT+'/tour-pp-routes.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(150);
// 코스 명소 하나 찍으면 다음으로
await p.evaluate(()=>{const q=Tour.POS.station;__g.P.x=q.c[0];__g.P.z=q.c[1];});await p.waitForTimeout(500);
ok('코스 다음 명소로 넘어감',await p.evaluate(()=>{const q=__g.P.quests.find(q=>q.kind==='tour'&&!q.done);return !!Tour.S.stamps.station&&q&&q.lm!=='station';}),await p.evaluate(()=>{const q=__g.P.quests.find(q=>q.kind==='tour'&&!q.done);return q&&q.title;}));
// 비컨
ok('빛기둥 보임',await p.evaluate(()=>{let n=0;__g.scene.traverse(o=>{if(o.userData&&o.userData.tourHide&&o.isGroup&&o.visible)n++;});return n>0;}));
// 관악 게서
await p.evaluate(()=>Tour.geo(true));await p.waitForTimeout(600);
const g1=await p.evaluate(()=>{const im=document.getElementById('tg-img');return im&&im.src.length;});
ok('게서 시작, 풍경 이미지',g1>5000,g1);
const blank=await p.evaluate(async()=>{const im=document.getElementById('tg-img');await im.decode().catch(()=>{});const c=document.createElement('canvas');c.width=64;c.height=40;const g=c.getContext('2d');g.drawImage(im,0,0,64,40);const d=g.getImageData(0,0,64,40).data;let mn=255,mx=0;for(let i=0;i<d.length;i+=4){const v=(d[i]+d[i+1]+d[i+2])/3;mn=Math.min(mn,v);mx=Math.max(mx,v);}return mx-mn;});
ok('풍경이 빈 화면이 아님',blank>30,'밝기 폭 '+blank);
await p.screenshot({path:OUT+'/tour-geo.png'});
for(let i=0;i<5;i++){
  // 정답 근처를 누르는 대신 지도 가운데를 눌러 본다 (첫 문제는 정답 좌표로)
  if(i===0)await p.evaluate(()=>{const R=Tour.GEO.rounds[0];Tour.GEO.pick(R.c[0]+5,R.c[1]);});
  else{const bx=await p.locator('#tg-map').boundingBox();await p.mouse.click(bx.x+bx.width*0.5,bx.y+bx.height*0.45);}
  await p.waitForTimeout(100);await p.click('#tg-go');await p.waitForTimeout(150);
  if(i===0){ok('정답 근처면 5,000점',await p.evaluate(()=>Tour.GEO.res[0]===5000),await p.evaluate(()=>Tour.GEO.res[0]));await p.screenshot({path:OUT+'/tour-geo-reveal.png'});}
  await p.click('#tg-go');await p.waitForTimeout(500);}
ok('게서 결과, 공유 문구',await p.evaluate(()=>{const s=document.querySelector('.tg-share');return s&&/관악 게서/.test(s.textContent)&&/[🎯🟩🟨🟧🟥]/u.test(s.textContent);}),await p.evaluate(()=>{const s=document.querySelector('.tg-share');return s&&s.textContent;}));
await p.screenshot({path:OUT+'/tour-geo-end.png'});
await p.click('#tg-x2');await p.waitForTimeout(150);
ok('게서 기록 저장',await p.evaluate(()=>Object.keys(Tour.S.geo.best).length===1));
// 사진 모드 + 미션 (자하연 물가)
await p.evaluate(()=>{const q=Tour.POS.jaha;__g.P.x=q.c[0]+40;__g.P.z=q.c[1]+10;});await p.waitForTimeout(400);
await p.keyboard.press('o');await p.waitForTimeout(300);
ok('O로 사진 모드',await p.evaluate(()=>document.body.classList.contains('tour-photo')&&getComputedStyle(document.getElementById('hud')).visibility==='hidden'));
await p.screenshot({path:OUT+'/tour-photo.png'});
await p.click('#tp-shot');await p.waitForTimeout(600);
ok('찍은 사진 미리보기',await p.evaluate(()=>{const r=document.getElementById('tp-res');return r&&!r.hidden&&r.querySelector('img').src.length>10000;}));
ok('사진 미션 판정 (자하연 물가)',await p.evaluate(()=>!!Tour.S.snap.jaha),await p.evaluate(()=>JSON.stringify(Tour.S.snap)));
await p.screenshot({path:OUT+'/tour-photo-res.png'});
await p.click('#tp-ok');await p.keyboard.press('o');await p.waitForTimeout(200);
ok('사진첩에 담김',await p.evaluate(()=>Tour.S.album.length>=1));
// 구간 기록: 자하연 → 버들골, 20m씩 걸어가기
await p.evaluate(()=>{const q=Tour.POS.jaha;__g.P.x=q.c[0];__g.P.z=q.c[1];});await p.waitForTimeout(300);
await p.evaluate(async()=>{const a=Tour.POS.jaha.c,b=Tour.POS.budle.c;const d=Math.hypot(b[0]-a[0],b[1]-a[1]);const n=Math.ceil(d/12);for(let i=1;i<=n;i++){__g.P.x=a[0]+(b[0]-a[0])*i/n;__g.P.z=a[1]+(b[1]-a[1])*i/n;await new Promise(r=>setTimeout(r,60));}});
await p.waitForTimeout(400);
ok('구간 기록 완주',await p.evaluate(()=>!!Tour.S.seg.jaha2budle),await p.evaluate(()=>JSON.stringify(Tour.S.seg.jaha2budle&&{t:Tour.S.seg.jaha2budle.t,n:Tour.S.seg.jaha2budle.path.length})));
// 두 번째 달리기: 고스트 보임
await p.evaluate(()=>{const q=Tour.POS.jaha;__g.P.x=q.c[0];__g.P.z=q.c[1];});await p.waitForTimeout(300);
await p.evaluate(async()=>{const a=Tour.POS.jaha.c,b=Tour.POS.budle.c;for(let i=1;i<=6;i++){__g.P.x=a[0]+(b[0]-a[0])*i/30;__g.P.z=a[1]+(b[1]-a[1])*i/30;await new Promise(r=>setTimeout(r,60));}});
await p.waitForTimeout(300);
ok('두 번째엔 고스트와 구간 시계',await p.evaluate(()=>Tour.SEG.run&&Tour.SEG.gm&&Tour.SEG.gm.visible&&!document.getElementById('tour-seg').hidden));
await p.screenshot({path:OUT+'/tour-seg.png'});
await p.evaluate(()=>{__g.P.x+=200;});await p.waitForTimeout(300);
ok('순간 이동하면 무효',await p.evaluate(()=>!Tour.SEG.run));
// 깜짝 미션: 바로 띄우고 도착
await p.evaluate(()=>{Tour.FL.next=1;});await p.waitForTimeout(1500);
const fl=await p.evaluate(()=>Tour.FL.cur&&Tour.FL.cur.id);
ok('깜짝 미션 등장',!!fl,fl);
await p.screenshot({path:OUT+'/tour-flash.png'});
if(fl){const tp0=await p.evaluate(()=>Tour.S.tp||0);await p.evaluate(async id=>{const q=Tour.POS[id];const a=[__g.P.x,__g.P.z];for(let i=1;i<=20;i++){__g.P.x=a[0]+(q.c[0]-a[0])*i/20;__g.P.z=a[1]+(q.c[1]-a[1])*i/20;await new Promise(r=>setTimeout(r,60));}},fl);await p.waitForTimeout(500);
 ok('깜짝 미션 성공 보상',await p.evaluate(t=>!Tour.FL.cur&&(Tour.S.tp||0)>t,tp0));}
ok('여행자 등급 포인트',await p.evaluate(()=>Tour.lvBar().lv>=2),await p.evaluate(()=>JSON.stringify(Tour.lvBar())));
// 오늘의 보물: 탐지기 켜고 다가가기
await p.evaluate(()=>{Tour.treasureOn();const t=Tour.TR;__g.P.x=t.x+60;__g.P.z=t.z;});await p.waitForTimeout(1400);
for(const k of [45,30,18])await p.evaluate(k=>{const t=Tour.TR;__g.P.x=t.x+k;__g.P.z=t.z;},k),await p.waitForTimeout(1500);
ok('보물 탐지기 뜨거워요',await p.evaluate(()=>/뜨거워요/.test(document.getElementById('tour-tr').textContent)),await p.evaluate(()=>document.getElementById('tour-tr').textContent));
await p.screenshot({path:OUT+'/tour-treasure.png'});
await p.evaluate(()=>{const t=Tour.TR;__g.P.x=t.x+2;__g.P.z=t.z;});await p.waitForTimeout(400);
ok('보물 발견',await p.evaluate(()=>Tour.TR.found&&Object.keys(Tour.S.tr||{}).length===1));
// 계절
await p.evaluate(()=>Tour.setSeason('winter'));await p.waitForTimeout(500);
ok('겨울: 눈 입자',await p.evaluate(()=>{let n=0;__g.scene.traverse(o=>{if(o.isPoints&&o.visible)n++;});return n>0&&document.body.dataset.season==='winter';}));
await p.screenshot({path:OUT+'/tour-winter.png'});
await p.evaluate(()=>Tour.setSeason('spring'));await p.waitForTimeout(400);await p.screenshot({path:OUT+'/tour-spring.png'});
await p.evaluate(()=>Tour.setSeason('auto'));
// 저장 이어하기
await p.reload({waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Tour&&document.getElementById('loading').hidden,null,{timeout:120000});await p.waitForTimeout(500);
ok('새로고침 뒤에도 스탬프 유지',await p.evaluate(()=>!!Tour.S.stamps.jaha&&!!Tour.S.seg.jaha2budle));
// 하루 미션 진행값
ok('오늘의 관악 진행 기록',await p.evaluate(()=>{const d=Object.values(Tour.S.daily)[0];return d&&Object.keys(d.p).length>=3;}),await p.evaluate(()=>JSON.stringify(Tour.S.daily)));
// 휴대폰
const m=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const mp=await m.newPage();mp.on('pageerror',e=>errs.push('mobile pageerror: '+e.message));
await mp.goto(URL,{waitUntil:'commit'});await mp.waitForFunction(()=>window.__g&&window.Tour&&document.getElementById('loading').hidden,null,{timeout:120000});await mp.waitForTimeout(1200);
if(await mp.evaluate(()=>!document.getElementById('card').hidden))await mp.tap('#cacts button');await mp.waitForTimeout(500);
ok('휴대폰: 빠른 버튼에 여행',await mp.evaluate(()=>{const e=document.getElementById('tour-qbtn');return !!e&&e.offsetParent!==null;}));
await mp.evaluate(()=>Tour.open('stamps'));await mp.waitForTimeout(300);
ok('휴대폰: 수첩 가로 넘침 없음',await mp.evaluate(()=>{const e=document.querySelector('#tour-pp .pp-box');return e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1;}));
await mp.screenshot({path:OUT+'/tour-mobile-pp.png'});
await mp.evaluate(()=>{Tour.close();Tour.geo(false);});await mp.waitForTimeout(600);
ok('휴대폰: 게서 화면 맞춤',await mp.evaluate(()=>{const e=document.querySelector('.tg-box');return e&&e.getBoundingClientRect().right<=innerWidth+1&&document.getElementById('tg-map').getBoundingClientRect().height>150;}));
await mp.screenshot({path:OUT+'/tour-mobile-geo.png'});
ok('오류 없음',errs.length===0,errs.slice(0,6).join(' | '));
}catch(e){ok('테스트 실행',false,e.stack);}finally{if(b)await b.close();
for(const r of results)console.log(r.join('  '));console.log(`${results.filter(r=>r[0]==='PASS').length}/${results.length} 통과`);}})();
