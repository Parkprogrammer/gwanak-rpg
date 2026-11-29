// 버들골 풍산마당(pungsan.js) 스크린샷 2장 + 상태: node tests/run.js tests/pungsanshot.js 출력폴더
// ps_seats.png: 객석 동쪽 끝 위에서 무대 쪽(사용자 사진과 비슷한 각도), ps_stage.png: 객석 가운데 위에서 무대 정면. PS_NIGHT=1 이면 21시(무대 조명)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/PUNGSAN/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Pungsan&&Pungsan.ready&&Pungsan.footprint,null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.PS_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:13)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const PS=Pungsan,O=PS.O,Y=PS.Y0;const at=(d,r)=>[O[0]+Math.sin(d*Math.PI/180)*r,O[1]+Math.cos(d*Math.PI/180)*r];
  // 객석 5번째 단에 서 보기: 걷는 높이 확인
  const s=at(30,12.6+5*0.95+0.4);g.P.x=s[0];g.P.z=s[1];const b=g.B.find(b=>b.name==="버들골 풍산마당");
  const c=at(100,31),t=at(180,4);window.__cam=[c[0],Y+11,c[1],t[0],Y+2.5,t[1]];
  return JSON.stringify({stats:PS.stats,Y0:Y,surfRow5:PS.surf(s[0],s[1]),hAt:g.hAt(s[0],s[1]),lift:window.Roads&&Roads.lift(s[0],s[1]),bp:b&&b.p.length,inSeat:!!g.buildingAt(s[0],s[1]),inBack:!!g.buildingAt(...at(180,13)),lit:PS.lit()});},night);
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({py:__g.P.obj&&__g.P.obj.position.y,draws:Pungsan.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/ps_seats.png'});
await p.evaluate(()=>{const PS=Pungsan,O=PS.O,Y=PS.Y0;const at=(d,r)=>[O[0]+Math.sin(d*Math.PI/180)*r,O[1]+Math.cos(d*Math.PI/180)*r];const c=at(0,29),t=at(180,6);window.__cam=[c[0],Y+8.5,c[1],t[0],Y+4.5,t[1]];});
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/ps_stage.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
