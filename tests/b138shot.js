// 컴퓨터연구소 138동(b138.js) 상태 + 스크린샷: node tests/run.js tests/b138shot.js 출력폴더
// b138_photo.png: 동쪽 길에서 정면과 유리탑을 올려다봄(사용자 사진 각도), b138_aerial.png: 남쪽 위에서 조감(렌더 각도). B138_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:750}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/B138/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.B138&&(B138.ready||B138.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.B138_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:14)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  g.P.x=350;g.P.z=720;const bb=g.B.find(b=>b.dong==="138");return JSON.stringify({err:B138.error,stats:B138.stats,fl:bb&&bb.fl,top:bb&&bb.top});},night);
console.log(info);const Y=(JSON.parse(info).stats||{}).YF||0;
const shots=[['photo',[352,Y+1.2,712,322,Y+14,690]],['aerial',[345,Y+34,770,322,Y+9,692]]];
for(const [n,c] of shots){await p.evaluate(c=>{window.__cam=c;},c);await p.waitForTimeout(5000);
  console.log(n,await p.evaluate(()=>JSON.stringify({draws:B138.stats.draws,calls:__g.renderer.info.render.calls})));
  await p.screenshot({path:OUT+'/b138_'+n+(night?'_night':'')+'.png'});}
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
