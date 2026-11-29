// 농생대 200동, 203동(b200.js) 상태 + 사진 각도 스크린샷: node tests/run.js tests/b200test.js 출력폴더
// b200_photo.png: 북동쪽 위에서 남남서쪽(사용자 사진 /tmp/b200-ref1.png 와 비슷한 각도), 13시. B200_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:750}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/B200/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.B200&&(B200.ready||B200.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.B200_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:13)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const Y=(B200.stats.b200||{}).YF1||0;g.P.x=-160;g.P.z=440;window.__cam=[-135,Y+42,340,-212,Y+12,468];const bb=g.B.find(b=>b.dong==="200"),b3=g.B.find(b=>b.dong==="203");
  return JSON.stringify({err:B200.error,stats:B200.stats,fl:bb&&bb.fl,top:bb&&bb.top,fl203:b3&&b3.fl,inBld:!!g.buildingAt(-220,480)});},night);
console.log(info);await p.waitForTimeout(6000);
console.log(await p.evaluate(()=>JSON.stringify({draws:B200.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/b200_'+(night?'night':'photo')+'.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
