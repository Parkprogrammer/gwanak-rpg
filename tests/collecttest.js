// 빛알 수집 스모크 테스트: 배치, 줍기, 밤, 잠든 빛알, 골프공, 단계 보상, 성능, 저장
// 사용: NO_ASSETS=1 node tests/run.js tests/collecttest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/Collect|Explore/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-collect-v1');localStorage.removeItem('gwanak-explore-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Collect&&window.Explore&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
const calm=()=>p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;});
await calm();
const def=await p.evaluate(()=>{const C=Collect,g=__g;const S=C.SEEDS,B=C.BALLS;const kinds={};for(const s of S)kinds[s.kind]=(kinds[s.kind]||0)+1;let minD=1e9;for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const d=Math.hypot(S[i].x-S[j].x,S[i].z-S[j].z);if(d<minD)minD=d;}
  return {n:S.length,balls:B.length,kinds,tot:C.zoneTot(),free:S.every(s=>!g.buildingAt(s.x,s.z,0))&&B.every(s=>!g.buildingAt(s.x,s.z,0)),minD:Math.round(minD),ids:new Set(S.map(s=>s.id)).size,inst:C.mesh.count,isInst:C.mesh.isInstancedMesh};});
ok('배치: 빛알 250개(구역 8×28 + 바깥 26), 골프공 18개, 건물 밖, 서로 10m 이상, InstancedMesh',def.n===250&&def.balls===18&&def.free&&def.minD>=10&&def.ids===250&&def.isInst&&def.inst===250&&def.tot.slice(0,8).every(x=>x===28)&&def.tot[8]===26&&def.kinds.night>20&&def.kinds.sleep>15,def);
// 낮 빛알 줍기
const pk=await p.evaluate(()=>{const C=Collect,g=__g;g.t=Math.floor(g.t/1440)*1440+12*60;const s=C.SEEDS.find(s=>s.kind==='day'&&s.zi===1);g.P.x=s.x+1;g.P.z=s.z+1;C.frame();return {got:C.got.has(s.id),n:C.got.size,z:C.zoneGot(1)};});
ok('낮 빛알: 가까이 가면 저절로 줍고 구역 집계가 오른다',pk.got&&pk.n===1&&pk.z===1,pk);
// 밤빛알
const nt=await p.evaluate(()=>{const C=Collect,g=__g;const s=C.SEEDS.find(s=>s.kind==='night');g.t=Math.floor(g.t/1440)*1440+12*60;g.P.x=s.x+1;g.P.z=s.z+1;C.frame();const day=C.got.has(s.id);g.t=Math.floor(g.t/1440)*1440+21*60;C.frame();return {day,night:C.got.has(s.id)};});
ok('밤빛알: 낮에는 안 주워지고 밤에 주워진다',nt.day===false&&nt.night===true,nt);
// 잠든 빛알
const sl=await p.evaluate(()=>{const C=Collect,g=__g,X=Explore;const s=C.SEEDS.find(s=>s.kind==='sleep');g.P.x=s.x+1;g.P.z=s.z+1;C.frame();const before=C.got.has(s.id);const a=X.ZONES[s.zi][1]||[s.x,s.z];X.reveal(a[0],a[1],520);X.reveal(s.x,s.z,400);const pct=X.zonePct(s.zi);C.frame();return {before,pct:Math.round(pct),after:C.got.has(s.id)};});
ok('잠든 빛알: 구역 탐험 50%를 넘어야 깨어난다',sl.before===false&&sl.pct>=50&&sl.after===true,sl);
// 골프공
await calm();
const gb=await p.evaluate(async()=>{const C=Collect,g=__g;const b=C.BALLS[4];g.P.x=b.x+1;g.P.z=b.z+1;await new Promise(r=>setTimeout(r,500));RPG._.R.queue.length=0;document.getElementById('card').hidden=true;C.frame();return {got:C.golfGot.has(b.id),t:document.getElementById('cwho').innerText,far:g.NODES.every(n=>Math.hypot(n[0]-b.x,n[1]-b.z)>=29.9)};});
ok('녹슨 골프공: 길에서 30m 넘게 떨어진 풀숲, 주우면 스코어카드',gb.got&&/골프공/.test(gb.t)&&gb.far,gb);
// 단계 보상: 정문에서만
await calm();
const ld=await p.evaluate(()=>{const C=Collect,g=__g;for(const s of C.SEEDS.slice(0,60))C.got.add(s.id);g.P.x=g.GATE[0]+400;g.P.z=g.GATE[1]+400;C.book();const far=[...document.querySelectorAll('#coLad button')].filter(b=>!b.disabled).length;g.closeCard();
  g.P.x=g.GATE[0]+5;g.P.z=g.GATE[1]+5;const hint=RPGX.hint('');const pay0=g.P.pay;RPGX.interact();const can=[...document.querySelectorAll('#coLad button')].filter(b=>!b.disabled).length;document.querySelector('#coLad button:not([disabled])').click();
  [...document.querySelectorAll('#coLad button')].filter(b=>!b.disabled).forEach(b=>b.click());const m0=RPGX.staRefund();C.claim(25);C.claim(50);return {far,hint,can,paid:g.P.pay-pay0,claimed:C.S.claimed.slice().sort((a,b)=>a-b),sta:RPGX.staRefund()>=0.05};});
ok('단계 보상: 멀리서는 못 받고 정문에서 E로 받는다',ld.far===0&&/빛알 보여 주기/.test(ld.hint)&&ld.can===3&&ld.paid>=5000&&ld.claimed.join()==='10,25,50'&&ld.sta,ld);
// 나침반
await calm();
const cp=await p.evaluate(()=>{const C=Collect,g=__g;g.t=Math.floor(g.t/1440)*1440+12*60;const s=C.SEEDS.find(s=>s.kind==='day'&&!C.got.has(s.id));g.P.x=s.x+25;g.P.z=s.z;C.chip(false);const a=document.getElementById('coChip').textContent;C.S.claimed.push(120);C.chip(false);const b2=document.getElementById('coChip').textContent;return {a,b:b2};});
ok('빛알 나침반: 50개부터 근처 알림, 120개부터 방향과 거리',/근처에 빛알/.test(cp.a)&&/[↑↗→↘↓↙←↖] \d+m/.test(cp.b),cp);
// 성능: frame 한 번이 가볍다
const perf=await p.evaluate(()=>{const C=Collect,g=__g;const s=C.SEEDS.find(s=>s.kind==='day'&&!C.got.has(s.id));g.P.x=s.x+12;g.P.z=s.z;const t0=performance.now();for(let i=0;i<500;i++)C.frame();return (performance.now()-t0)/500;});
ok('성능: 프레임당 0.3ms 미만',perf<0.3,perf.toFixed(4)+'ms');
// 수첩, 저장
const ui=await p.evaluate(()=>{const C=Collect;document.getElementById('coBtn').click();const a={t:document.getElementById('cwho').innerText,zones:document.querySelectorAll('.exz>div').length,lad:document.querySelectorAll('#coLad button').length};__g.closeCard();window.dispatchEvent(new Event('beforeunload'));const sv=JSON.parse(localStorage.getItem('gwanak-collect-v1'));return {a,sv:{got:sv.got.length,golf:sv.golf.length,claimed:sv.claimed.length}};});
ok('빛알 수첩: 구역 9줄, 보상 8단계, 저장',/빛알 수첩/.test(ui.a.t)&&ui.a.zones===9&&ui.a.lad===8&&ui.sv.got>=60&&ui.sv.golf===1&&ui.sv.claimed>=3,ui);
await p.evaluate(()=>{const C=Collect,g=__g;g.t=Math.floor(g.t/1440)*1440+12*60;const s=C.SEEDS.find(s=>s.kind==='day'&&!C.got.has(s.id));g.P.x=s.x+5;g.P.z=s.z+4;document.getElementById('card').hidden=true;});await p.waitForTimeout(9000);await p.evaluate(()=>{RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});await p.waitForTimeout(600);await p.screenshot({path:OUT+'/빛알.png'});
await p.evaluate(()=>Collect.book());await p.waitForTimeout(400);await p.screenshot({path:OUT+'/빛알-수첩.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
