// 현장 모드 스모크 테스트: 지도·명소 로드, 캠퍼스 밖/신호 약함/이동 중에는 인증 안 됨, 현장 도장·칭호·저장, 산자락 밤 쉼, 발자국, 안내, 연습 모드, 본체 연결
// 사용: node tests/run.js tests/fieldtest.js [출력폴더]   (3D 본체를 띄우지 않아 금방 끝난다)
const {chromium}=require('playwright');
const BASE=process.argv[2].replace(/index\.html.*/,''),OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch();try{
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'field.html',{waitUntil:'commit'});await p.waitForFunction(()=>window.Field&&Field.M,null,{timeout:30000});await p.evaluate(()=>Field.ready);
const d0=await p.evaluate(()=>({n:Field.M.spots.length,ids:new Set(Field.M.spots.map(s=>s.id)).size,minR:Math.min(...Field.M.spots.map(s=>s.r)),st:Field.state(),bytes:JSON.stringify(Field.M).length,
  rt:(()=>{const ll=Field.toLL(120,-340),xz=Field.toXZ(ll[0],ll[1]);return Math.hypot(xz[0]-120,xz[1]+340);})(),gate:Field.toLL(Field.M.gate[0],Field.M.gate[1])}));
ok('로드: 명소 41곳, 반경 35m 이상, 지도 300KB 이하, 좌표 왕복 오차 없음, 정문 위경도가 관악',d0.n===41&&d0.ids===41&&d0.minR>=35&&d0.bytes<300000&&d0.rt<0.01&&Math.abs(d0.gate[0]-37.4656)<0.002&&Math.abs(d0.gate[1]-126.9483)<0.004&&d0.st.cellTotal>200,d0);
ok('첫 화면: 안내 창과 「위치 켜고 시작」, 위치는 아직 꺼짐',/현장 모드/.test(d0.st.card||'')&&/위치 켜고 시작/.test(d0.st.card)&&!d0.st.tracking,d0.st);
await p.screenshot({path:OUT+'/field-intro.png'});
// 가짜 위치 넣기: 명소 좌표(m)를 위경도로 바꿔 Field.feed로
const feed=(id,o)=>p.evaluate(([id,o])=>{const F=Field;document.getElementById('veil').hidden=true;let x,z;if(Array.isArray(id)){x=id[0];z=id[1];}else{const s=F.M.spots.find(s=>s.id===id);x=s.c[0]+(o.dx||0);z=s.c[1]+(o.dz||0);}
  const ll=F.toLL(x,z);F.feed({lat:ll[0],lon:ll[1],acc:o.acc==null?8:o.acc,speed:o.speed==null?1:o.speed,t:o.t||Date.now()});return Object.assign(F.state(),{got:!Array.isArray(id)&&!!F.S.stamps[id],titles:F.S.titles.slice(),saved:JSON.parse(localStorage.getItem('gwanak-field-v1')||'null')});},[id,o||{}]);
const far=await p.evaluate(()=>{Field.feed({lat:37.5663,lon:126.9779,acc:10,speed:0,t:Date.now()});return Field.state();});
ok('캠퍼스 밖(시청): 남은 거리 안내, 도장 없음',/관악캠퍼스까지 \d+(\.\d)?km/.test(far.status)&&far.n===0,far);
const weak=await feed('lib',{acc:80});ok('신호 약함(±80m): 명소 안이어도 인증하지 않는다',!weak.got&&/신호 약함/.test(weak.status),weak);
const fast=await feed('lib',{acc:8,speed:9});ok('이동 중(시속 32km): 인증하지 않는다',!fast.got&&/이동 중/.test(fast.status),fast);
const hit=await feed('lib',{acc:8,speed:1,dx:20});
ok('현장 도장: 반경 안·정확도 좋음·걷는 속도면 저절로 찍힌다, 카드·칭호·저장',hit.got&&hit.n===1&&/중앙도서관/.test(hit.card||'')&&hit.titles.includes('현장 답사 첫걸음')&&hit.saved&&hit.saved.stamps.lib&&/캠퍼스 안/.test(hit.status),hit);
await p.screenshot({path:OUT+'/field-stamp.png'});
const wild=await p.evaluate(()=>Field.M.spots.find(s=>s.wild).id);
await p.evaluate(()=>{Field._hour=22;});const nt=await feed(wild,{});await p.evaluate(()=>{Field._hour=13;});const dy=await feed(wild,{t:Date.now()+60000});
ok('산자락 명소: 밤(22시)에는 쉬고 낮에는 찍힌다',!nt.got&&dy.got,{nt:nt.got,dy:dy.got});
const c0=(await feed('gate',{})).cells;const c1=(await feed('gate',{dz:400,dx:200})).cells;
ok('발자국: 캠퍼스 안에서 밟은 60m 칸이 늘어난다',c1>c0&&c0>=1,{c0,c1});
const nav=await p.evaluate(()=>{const F=Field;F.pick('b301');const t=document.getElementById('card').textContent;document.querySelector('#card [data-x="go"]').click();return {t,target:F.target,st:F.state()};});
ok('안내: 안 가 본 곳은 이야기를 가리고, 「여기로 안내」로 목적지·방향·거리가 뜬다',/도착하면 열립니다/.test(nav.t)&&nav.target==='b301'&&/301동/.test(nav.st.next)&&/안내 중 · .+쪽 \d/.test(nav.st.sub),nav);
await p.evaluate(()=>{document.getElementById('grip').click();});await p.waitForTimeout(150);
const rows=await p.evaluate(()=>({got:Field.state().n,n:document.querySelectorAll('#rows .row').length,first:document.querySelector('#rows .row .ds').textContent,open:document.body.classList.contains('open')}));
ok('목록: 안 가 본 곳이 가까운 순으로, 방향 화살표와 거리',rows.open&&rows.got>=3&&rows.n===41-rows.got&&/[↑↗→↘↓↙←↖] \d/.test(rows.first),rows);
await p.screenshot({path:OUT+'/field-list.png'});await p.evaluate(()=>{document.getElementById('grip').click();});
await p.waitForTimeout(200);await p.screenshot({path:OUT+'/field-map.png'});
// 연습 모드: 기록에 남지 않는다
const before=await p.evaluate(()=>localStorage.getItem('gwanak-field-v1'));
const sm=await p.evaluate(()=>{Field.startSim();const s=Field.M.spots.find(s=>s.id==='su');const ll=Field.toLL(s.c[0],s.c[1]);Field.feed({lat:ll[0],lon:ll[1],acc:6,speed:1,t:Date.now()+5000});return {sim:Field.sim,n:Field.state().n,card:Field.state().card,st:Field.state().status};});
await p.waitForTimeout(100);const after=await p.evaluate(()=>localStorage.getItem('gwanak-field-v1'));
ok('연습 모드: 도장은 찍히지만 저장은 그대로',sm.sim&&sm.n===1&&/연습/.test(sm.card||'')&&/연습 모드/.test(sm.st)&&before===after,sm);
// 다시 열면 기록이 이어진다
await p.reload({waitUntil:'commit'});await p.waitForFunction(()=>window.Field&&Field.M);await p.evaluate(()=>Field.ready);
const re=await p.evaluate(()=>Field.state());ok('다시 열기: 현장 도장·발자국이 이어진다',re.n===rows.got&&re.cells>=2,re);
// 본체 연결(field-link.js): 3D를 띄우지 않고 시작 화면 메뉴와 칭호 반영만 확인
const q=await ctx.newPage();await q.goto(BASE+'tests/_f404.js',{waitUntil:'commit'}).catch(()=>{});
await q.setContent('<body><div id="gm-title"><nav><button data-a="new" class="gm-big">새로 시작</button><button data-a="settings" class="gm-big">설정</button></nav></div></body>');
const lk=await q.evaluate(async src=>{const given=[];window.RPGX={_story:{S:{title:'원래 칭호'},giveTitle(t){given.push(t);this.S.title=t;},setTag(){}}};window.__g={toast(){}};
  (0,eval)(src);const a=document.querySelector('#gm-title nav [data-field]');const n1=FieldLink.sync(),n2=FieldLink.sync();
  return {href:a&&a.getAttribute('href'),txt:a&&a.textContent,beforeSettings:a&&a.nextElementSibling&&a.nextElementSibling.dataset.a,given,n1,n2,keep:RPGX._story.S.title};},require('fs').readFileSync(require('path').join(__dirname,'..','field-link.js'),'utf8'));
ok('본체 연결: 시작 화면에 「현장 모드」(설정 위), 현장 칭호를 한 번만 반영하고 달고 있던 칭호는 그대로',lk.href==='field.html'&&/현장 도장 \d+개/.test(lk.txt)&&lk.beforeSettings==='settings'&&lk.given.includes('현장 답사 첫걸음')&&lk.n1===lk.given.length&&lk.n2===0&&lk.keep==='원래 칭호',lk);
const idx=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
ok('index.html: ?mode=field 넘김 한 줄과 field-link.js가 붙어 있다',/mode=field/.test(idx)&&/<script src="field-link\.js">/.test(idx));
ok('오류 없음',errs.length===0,errs);
}finally{await b.close();}
const f=results.filter(x=>!x).length;console.log(f?`\n${f}개 실패`:`\n${results.length}개 모두 통과`);process.exit(f?1:0);})();
