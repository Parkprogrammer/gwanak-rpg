// 우석경제관 223동(woosuk.js) 상태 + 스크린샷: node tests/run.js tests/woosukshot.js 출력폴더
// woosuk_near.png: 서쪽 건널목 쪽에서 입구와 유리 상자 동, woosuk_mid.png: 약 250m 남서쪽 위. WS_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:750}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/\[WS\]/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Woosuk&&(Woosuk.ready||Woosuk.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.WS_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:14)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  g.P.x=360;g.P.z=-380;return JSON.stringify({err:Woosuk.error,stats:Woosuk.stats});},night);
console.log(info);const Y=(JSON.parse(info).stats||{}).YT0||0;
const shots=[['near',[352,Y+1.7,-404,405,Y+9,-385]],['mid',[220,Y+70,-560,410,Y+8,-388]]];
for(const [n,c] of shots){await p.evaluate(c=>{window.__cam=c;},c);await p.waitForTimeout(5000);
  console.log(n,await p.evaluate(()=>JSON.stringify({draws:Woosuk.stats.draws,calls:__g.renderer.info.render.calls})));
  await p.screenshot({path:OUT+'/woosuk_'+n+(night?'_night':'')+'.png'});}
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
