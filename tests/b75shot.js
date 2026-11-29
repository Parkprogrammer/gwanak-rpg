// 75동 융합관, 75-1동 제3학생식당(b75.js) 스크린샷 + 상태: node tests/run.js tests/b75shot.js 출력폴더
// b751_entrance.png: 75-1 입구 데크 남동쪽에서 녹색 커튼월, 캐노피, 난간을 봄(사용자 사진 1 각도)
// b75_front.png: 75동 북쪽 아래 광장에서 정면(유리 박스, 핀 격자, 벽돌 기단, 계단)을 봄(사용자 사진 2 각도)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/B75/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.B75&&(B75.ready||B75.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const B=B75;if(!B.ready)return JSON.stringify({error:B.error});const F=B.f751;
  const c=B.P751(F.sEnt+22,0,10),t=B.P751(F.sEnt-2,F.Y1+8,0);g.P.x=c[0];g.P.z=c[2]+2;window.__cam=[c[0],g.hAt(c[0],c[2])+1.7,c[2],t[0],t[1],t[2]];
  return JSON.stringify(B.stats);});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:B75.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/b751_entrance.png'});
await p.evaluate(()=>{const B=B75,F=B.f75;const c=B.P75(F.L*0.5,0,-32),t=B.P75(F.L*0.45,F.Y0+10,10);__g.P.x=c[0];__g.P.z=c[2]-2;window.__cam=[c[0],__g.hAt(c[0],c[2])+1.7,c[2],t[0],t[1],t[2]];});
await p.waitForTimeout(3000);await p.screenshot({path:OUT+'/b75_front.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
