// 자연대 500동 단지(b500.js) 스크린샷 + 상태: node tests/run.js tests/b500shot.js 출력폴더
// b500_photo.png: 북쪽 위에서 남쪽(관악산)을 내려다봄(사용자 사진 1 각도: 앞 날개, 풋살장, 광장, 오른쪽 회랑)
// b500_mid.png: 북서쪽 광장 눈높이에서 입구 캐노피와 사인 벽
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/B500/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.B500&&(B500.ready||B500.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  if(!B500.ready)return JSON.stringify({error:B500.error});const w=B500.wings[0];const P=(u,v)=>[w.O[0]+w.U[0]*u+w.V[0]*v,w.O[1]+w.U[1]*u+w.V[1]*v];
  const c=P(-10,-w.W/2-95),t=P(0,w.W/2+30);g.P.x=c[0];g.P.z=c[1]+20;window.__cam=[c[0],w.top+28,c[1],t[0],w.top-14,t[1]];
  const root=g.B.find(b=>b.dong==="500");return JSON.stringify({stats:B500.stats,court:B500.court,top:root.top,label:root.labelS&&root.labelS.position.y});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:B500.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/b500_photo.png'});
await p.evaluate(()=>{const w=B500.wings[0];const P=(u,v)=>[w.O[0]+w.U[0]*u+w.V[0]*v,w.O[1]+w.U[1]*u+w.V[1]*v];const c=P(-w.L/2-28,-w.W/2-30),t=P(-w.L/2+4,-w.W/2-4);
  window.__cam=[c[0],__g.hAt(c[0],c[1])+2.2,c[1],t[0],__g.hAt(t[0],t[1])+5,t[1]];});
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/b500_mid.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
