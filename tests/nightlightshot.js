// 밤 창 불빛(night-lights.js) 전후 비교: NODE_PATH=/opt/node22/lib/node_modules node tests/run.js tests/nightlightshot.js <출력폴더>
// 중앙도서관 일대를 남서쪽 위에서 21:30 에 1장(nl_<TAG>.png, TAG 기본 after). NLH=23.5 처럼 시각을 바꿀 수 있다. GFX=high|mid|low
// 아래 가운데 '오늘의 핑' 카드와 구간 기록 타이머 카드가 겹치는지도 DOM 사각형으로 본다(겹침 0 이어야 PASS).
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const TAG=process.env.TAG||'after';const H=+(process.env.NLH||21.5);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
p.on('console',m=>{const t=m.text();if(m.type()==='error'||/shader|Shader|NightLights/.test(t))errs.push(t.slice(0,400));});
await p.goto(URL+'?server=off&gfx='+(process.env.GFX||'high'),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.BUILDINGS&&BUILDINGS.ready&&window.CentralLib&&CentralLib.ready,null,{timeout:300000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(h=>{const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+h*60;
  for(const s of ['#card'])document.querySelectorAll(s).forEach(e=>e.hidden=true);
  const b=g.B.find(b=>b.dong==="62");const c=b.c;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,cam)=>{const k=window.__cam;if(k){cam.position.set(k[0],k[1],k[2]);cam.lookAt(k[3],k[4],k[5]);cam.updateMatrixWorld();}o(s,cam);};
  const y=g.hAt(c[0],c[1]);window.__cam=[c[0]-150,y+95,c[1]+150,c[0]+60,y,c[1]-60];g.P.x=c[0]-40;g.P.z=c[1]+40;
  return JSON.stringify({nl:window.NightLights?NightLights.stats():null});},H);
console.log(info);await p.waitForTimeout(7000);
await p.screenshot({path:OUT+'/nl_'+TAG+'.png'});
// UI 겹침: 구간 기록을 실제로 시작(출발 원 안 → 밖)하고 '오늘의 핑' 같은 사건 카드를 연 뒤 두 사각형을 잰다
if(process.env.UI!=='0'){
await p.evaluate(()=>{const g=__g,T=window.Tour;const s=T&&T.SEGS&&T.SEGS[0];const a=s&&T.POS&&T.POS[s.from];if(!a)return;g.P.x=a.c[0];g.P.z=a.c[1];window.__seg=[s,a];});
await p.waitForTimeout(1500);
await p.evaluate(()=>{const g=__g,[s,a]=window.__seg||[];if(!a)return;const r=Math.min(a.r,26)+3;g.P.x=a.c[0]+r;g.P.z=a.c[1];});
await p.waitForTimeout(1500);
await p.evaluate(()=>{__g.cardOpen("오늘의 핑","사건, 21:30","<p>동기가 묻는다. \"너 오늘 무슨 핑이야? 나는 과제 세 개라 우울핑.\"</p><p>밈 해설: 2024년 애니메이션 '티니핑' 열풍에서 나온 놀이.</p>");});
await p.waitForTimeout(1200);
const ov=await p.evaluate(()=>{const c=document.getElementById('card'),s=document.getElementById('tour-seg');if(!s||s.hidden)return {err:'구간 기록이 안 떴음'};
  const A=c.getBoundingClientRect(),B=s.getBoundingClientRect();const ix=Math.max(0,Math.min(A.right,B.right)-Math.max(A.left,B.left)),iy=Math.max(0,Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top));
  return {card:[A.left,A.top,A.right,A.bottom].map(Math.round),seg:[B.left,B.top,B.right,B.bottom].map(Math.round),overlap:Math.round(ix*iy),cls:s.className};});
console.log((ov.overlap===0?'PASS':'FAIL')+' 사건 카드와 구간 기록 겹침',JSON.stringify(ov));
await p.screenshot({path:OUT+'/nl_'+TAG+'_ui.png'});}
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
