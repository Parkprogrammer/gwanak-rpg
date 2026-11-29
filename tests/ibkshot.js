// IBK커뮤니케이션센터(ibk-center.js) 스크린샷 + 상태: node tests/run.js tests/ibkshot.js 출력폴더
// ibk_front.png: 앞 광장 왼쪽 아래에서 앞면(루버, 지그재그 계단 띠, 기운 흰 측벽)을 올려다봄(사용자 사진 1과 비슷한 각도)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/IBK/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.IBKCenter&&(IBKCenter.ready||IBKCenter.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const I=IBKCenter,F=I.frame;if(!F)return JSON.stringify({error:I.error});const b=g.B.find(b=>b.dong==="64");
  const c=I.P(-9,F.Y0+1.7,-27),t=I.P(F.L*0.6,F.Y0+8.5,F.D*0.15);window.__cam=[c[0],Math.max(c[1],g.hAt(c[0],c[2])+1.7),c[2],t[0],t[1],t[2]];
  return JSON.stringify({stats:I.stats,bldSkipped:!b.bldGeo,top:b.top,label:b.labelS&&+b.labelS.position.y.toFixed(1),bp:b.p.length,inBody:!!g.buildingAt(b.c[0],b.c[1])});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:IBKCenter.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/ibk_front.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
