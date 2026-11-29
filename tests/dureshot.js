// 두레문예관(dure.js) 스크린샷 + 상태: node tests/run.js tests/dureshot.js 출력폴더
// dure_front.png: 입구 앞 광장에서(사용자 사진 1 각도), dure_mid.png: 서북서 중간 거리에서 계단 광장과 계단식 매스(사진 2 각도)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/DURE|shader|Shader/.test(m.text()))console.log(m.text().slice(0,400));});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Dure&&(Dure.ready||Dure.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const D=Dure,F=D.frame;if(!F)return JSON.stringify({error:D.error});const b=g.B.find(b=>b.dong==="67");
  const c=D.P(-22,F.Y0+1.7,20),t=D.P(0,F.Y0+5,31);g.P.x=c[0];g.P.z=c[2];window.__cam=[c[0],c[1],c[2],t[0],t[1],t[2]];
  return JSON.stringify({stats:D.stats,bldSkipped:!b.bldGeo,inBody:!!g.buildingAt(b.c[0],b.c[1]),surf:D.surf(c[0],c[2])});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:Dure.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/dure_front.png'});
await p.evaluate(()=>{const D=Dure,F=D.frame;const c=D.P(-55,F.Y0+5,42),t=D.P(8,F.Y0+6,16);window.__cam=[c[0],c[1],c[2],t[0],t[1],t[2]];});
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/dure_mid.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
