// 303동 해동첨단공학관(b303.js) 상태 + 사진 각도 스크린샷: node tests/run.js tests/b303test.js 출력폴더
// b303_air.png: 북동쪽 위에서 남서쪽(사용자 비스듬 항공 사진 각도, 중간 거리), b303_plaza.png: 광장 북동쪽 눈높이에서 아트리움 쪽(가까이).
// 13시 낮. B303_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/B303/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.B303&&(B303.ready||B303.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.B303_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:13)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const Y=B303.Y0;g.P.x=76;g.P.z=1262;window.__cam=[132,Y+58,1196,58,Y+6,1290];
  return JSON.stringify({err:B303.error,stats:B303.stats,truss:B303.truss,lot:B303.lot,surfPlaza:B303.surf(76,1290),surfLand:B303.surf(108,1257),inBld:!!g.buildingAt(55,1300),plazaFree:!g.buildingAt(76,1290),cleared:B303.cleared});},night);
console.log(info);
const state=JSON.parse(info);
if(!state.inBld||!state.plazaFree||!Number.isFinite(state.surfPlaza)){
  await b.close();
  throw new Error('303동 건물과 동쪽 보행광장의 충돌 경계가 일치하지 않습니다.');
}
await p.waitForTimeout(7000);
console.log(await p.evaluate(()=>JSON.stringify({py:__g.P.obj&&+__g.P.obj.position.y.toFixed(2),draws:B303.stats.draws,cars:B303.stats.cars,cleared:B303.cleared,calls:__g.renderer.info.render.calls})));
const tag=night?'_night':'';
await p.screenshot({path:OUT+'/b303_air'+tag+'.png'});
await p.evaluate(()=>{const Y=B303.Y0;window.__cam=[86.5,Y+1.7,1257.5,64,Y+11,1292];});await p.waitForTimeout(2500);
await p.screenshot({path:OUT+'/b303_plaza'+tag+'.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
