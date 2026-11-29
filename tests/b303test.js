// 303동 해동첨단공학관(b303.js) 상태 + 밤 항공 스크린샷: node tests/run.js tests/b303test.js 출력폴더
// b303_night.png: 북동쪽 위에서 남서쪽(사용자 사진과 비슷한 각도), 21시. B303_DAY=1 이면 13시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/B303/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.B303&&(B303.ready||B303.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const day=!!process.env.B303_DAY;
const info=await p.evaluate((day)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(day?13:21)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const Y=B303.Y0;g.P.x=64;g.P.z=1260;window.__cam=[112,Y+48,1212,57,Y+6,1284];const bb=g.B.find(b=>b.dong==="303");
  return JSON.stringify({err:B303.error,stats:B303.stats,bridge:B303.bridge,surf:B303.surf(64,1258),inBld:!!g.buildingAt(60,1290),plazaFree:!g.buildingAt(64,1258),label:bb&&bb.label});},day);
console.log(info);await p.waitForTimeout(6000);
console.log(await p.evaluate(()=>JSON.stringify({py:__g.P.obj&&+__g.P.obj.position.y.toFixed(2),draws:B303.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/b303_'+(day?'day':'night')+'.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
