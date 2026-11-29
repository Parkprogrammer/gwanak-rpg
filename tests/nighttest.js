// 관악의 밤(night-gimmicks.js) 확인: NODE_PATH=/opt/node22/lib/node_modules node tests/run.js tests/nighttest.js <출력폴더>
// 미대 앞 밤 스크린샷 2장(night_art1.png, night_art2.png), 작품이 안 볼 때 움직이는지, E 캡션, 그리기 호출(낮/밤), 301동 창문, 별 보기 힌트.
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off',OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/Night|Error/.test(t)&&m.type()!=='log')errs.push(t.slice(0,300));});
const ok=(name,cond,info)=>console.log((cond?'PASS ':'FAIL ')+name+(info!==undefined?', '+(typeof info==='string'?info:JSON.stringify(info)):''));
await p.goto(URL,{waitUntil:'commit'});
try{await p.waitForFunction(()=>window.__g&&window.NightGimmicks&&NightGimmicks.ready&&window.RPG&&window.__rpg,null,{timeout:480000});}
catch(e){console.log('FAIL 준비 안 됨',await p.evaluate(()=>JSON.stringify({g:!!window.__g,ng:!!window.NightGimmicks,rpg:!!(window.RPG&&RPG._),r:!!window.__rpg,X:!!window.RPGX,roads:window.Roads&&[Roads.ready,Roads.off]})),errs);await b.close();return;}
await p.keyboard.press('Escape');await p.waitForTimeout(1500);
await p.evaluate(()=>{const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+23*60;g.P.x=158;g.P.z=-126;
  for(const s of ['#side','.panel','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  // 시야 판정도 같은 카메라로: 본체 카메라 갱신 순서와 무관하게 훅 직전에 __cam을 적용
  const X=window.RPGX,f0=X.frame;X.frame=(...a)=>{const k=window.__cam,c=g.camera;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}return f0(...a);};
  if(document.getElementById('card'))document.getElementById('card').hidden=true;});
const st0=await p.evaluate(()=>NightGimmicks.stats());ok('작품 5점 배치(자리 검사 통과)',st0.art.length===5&&st0.art.every(a=>a.ok),st0.art);
// 1) 미대 앞 밤 전경
await p.evaluate(()=>{const g=__g,y=g.hAt(158,-136);window.__cam=[170,y+6.5,-114,155,y+1.2,-140];});
await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/night_art1.png`});
const st1=await p.evaluate(()=>NightGimmicks.stats());ok('밤 연출 생성(조명, 입자)',st1.built&&st1.meshes.pools&&st1.meshes.motes,st1.meshes);
const callsNight=await p.evaluate(()=>__g.renderer.info.render.calls);
// 2) 등을 돌렸다가 다시 보기 → 자세가 바뀌고 "아까랑 다른데" 문구
const before=st1.art.map(a=>a.pose+':'+a.x);
await p.evaluate(()=>{const g=__g,y=g.hAt(158,-136);window.__cam=[158,y+2,-126,158,y+2,-60];});
await p.waitForTimeout(6000);
const moved=await p.evaluate(()=>NightGimmicks.art.map(o=>o.pose+'/'+o.ox.toFixed(2)));
ok('안 볼 때 작품이 움직임',moved.some((m,i)=>!m.startsWith('0/0.00')),moved);
await p.evaluate(()=>{window.__toasts=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)window.__toasts.push(n.textContent);}).observe(document.getElementById('toasts'),{childList:true});
  const g=__g,y=g.hAt(158,-136);window.__cam=[166,y+3.2,-122,156,y+1.2,-144];});
await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/night_art2.png`});
const toasts=await p.evaluate(()=>window.__toasts);ok('다시 보면 "아까랑 다른데…?" 류 문구',toasts.some(t=>/아까|다른데|자세|옮겼|보고 있다|기분 탓/.test(t)),toasts);
// 3) E 캡션
const cap=await p.evaluate(async()=>{window.__cam=null;const o=NightGimmicks.art[0];const g=__g;g.P.x=o.x+o.ox+2.2;g.P.z=o.z+o.oz;await new Promise(r=>setTimeout(r,600));
  document.getElementById('card').hidden=true;window.dispatchEvent(new KeyboardEvent('keydown',{key:'e',code:'KeyE',bubbles:true}));
  await new Promise(r=>setTimeout(r,800));const c=document.getElementById('card');return {hidden:c.hidden,t:(document.getElementById('cwho')||{}).textContent,b:(document.getElementById('cbody')||{}).textContent};});
ok('E로 캡션 카드',!cap.hidden&&/캡션/.test(cap.t||'')&&/자화상|뫼비우스|셔틀|학점|손님/.test(cap.b||''),{t:cap.t,b:(cap.b||'').slice(0,80)});
// 보상 연타 막기: 같은 작품 캡션 다시 → 경험치 그대로
const xp=await p.evaluate(()=>{const a=__rpg.xp;NightGimmicks.caption(0);__g.closeCard();NightGimmicks.caption(0);__g.closeCard();return [a,__rpg.xp];});ok('같은 캡션 반복은 보상 없음',xp[0]===xp[1],xp);
// 4) 다섯 점 모두 → 야간 도슨트, 졸업전 시즌(11~12월이면) 대사
const all=await p.evaluate(()=>{for(let i=0;i<5;i++){NightGimmicks.caption(i);__g.closeCard();}NightGimmicks.caption(4);const b=document.getElementById('cbody').textContent;__g.closeCard();
  const ts=(window.RPGX&&RPGX._story&&RPGX._story.S.titles)||[];return {docent:ts.includes('야간 도슨트'),season:NightGimmicks.gradSeason(),line:/졸업전 시즌 한정/.test(b)};});
ok('다섯 점 → 칭호 야간 도슨트',all.docent,all);ok('졸업전 시즌 대사(11~12월에만)',all.season?all.line:!all.line,all);
// 5) 낮 그리기 호출 비교
await p.evaluate(()=>{const g=__g,y=g.hAt(158,-136);g.P.x=158;g.P.z=-126;window.__cam=[170,y+6.5,-114,155,y+1.2,-140];});await p.waitForTimeout(1500);
const nCalls=await p.evaluate(()=>__g.renderer.info.render.calls);
await p.evaluate(()=>{const g=__g;g.t=g.dayIdx()*1440+12*60;});await p.waitForTimeout(2500);
const dCalls=await p.evaluate(()=>__g.renderer.info.render.calls);const stD=await p.evaluate(()=>NightGimmicks.stats());
ok('낮엔 밤 연출 숨김',!stD.meshes.pools&&!stD.meshes.motes&&!stD.meshes.win,stD.meshes);console.log('INFO 그리기 호출 밤',nCalls,'낮',dCalls,'(첫 밤 장면',callsNight,')');
// 6) 301동 새벽 창문, 버들골 별
const w=await p.evaluate(async()=>{const g=__g;g.t=g.dayIdx()*1440+150;const B=NightGimmicks._dbg.winB;g.P.x=B.p[0][0]-14;g.P.z=(B.p[0][1]+B.p[3][1])/2;await new Promise(r=>setTimeout(r,1500));
  const h=document.getElementById('hint');const s=NightGimmicks.stats();return {lit:s.lit,n:s.windows,win:s.meshes.win,hint:h&&!h.hidden?h.textContent:''};});
ok('301동 창문(새벽 2:30엔 몇 개만)',w.n>100&&w.lit>=1&&w.lit<w.n*0.2&&w.win,w);ok('301동 앞 손전등 힌트',/손전등/.test(w.hint),w.hint);
const s=await p.evaluate(async()=>{const g=__g;g.t=g.dayIdx()*1440+23*60;g.P.x=445;g.P.z=425;await new Promise(r=>setTimeout(r,1200));const h=document.getElementById('hint');const a=__rpg.xp;NightGimmicks.stars();const t=document.getElementById('cwho').textContent;__g.closeCard();const b1=__rpg.xp;NightGimmicks.stars();__g.closeCard();return {hint:h&&!h.hidden?h.textContent:'',t,xp:[a,b1,__rpg.xp],flies:NightGimmicks.stats().meshes.flies};});
ok('버들골 별 보기(하루 한 번만 보상)',/별/.test(s.t)&&s.xp[1]>=s.xp[0]&&s.xp[2]===s.xp[1]&&s.flies,s);
ok('페이지 오류 없음',!errs.length,errs.slice(0,6));
await b.close();})();
