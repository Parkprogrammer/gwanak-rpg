// 법학도서관 72동(law-library.js) 상태 + 스크린샷: node tests/run.js tests/lawlibshot.js 출력폴더
// lawlib_near.png: 아트리움 앞(유리 너머 옛 정면과 기둥), lawlib_mid.png: 앞쪽 위 약 150m. LL_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:750}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/\[LAWLIB\]/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.LawLib&&(LawLib.ready||LawLib.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.LL_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:14)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  g.P.x=76;g.P.z=15;return JSON.stringify({err:LawLib.error,stats:LawLib.stats});},night);
console.log(info);const st=JSON.parse(info).stats||{};const Y=st.Y0||40,A=st.atrium||[76,15],N=st.normal||[1,0];
const near=[A[0]+N[0]*15-N[1]*3,Y+1.8,A[1]+N[1]*15+N[0]*3,A[0]-N[0]*6,Y+6.5,A[1]-N[1]*6];
const mid=[A[0]+N[0]*110+N[1]*60,Y+70,A[1]+N[1]*110-N[0]*60,A[0]-N[0]*15,Y+6,A[1]-N[1]*15];
for(const [n,c] of [['near',near],['mid',mid]]){await p.evaluate(c=>{window.__cam=c;},c);await p.waitForTimeout(5000);
  console.log(n,await p.evaluate(()=>JSON.stringify({draws:LawLib.stats.draws,calls:__g.renderer.info.render.calls})));
  await p.screenshot({path:OUT+'/lawlib_'+n+(night?'_night':'')+'.png'});}
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
