// 73동 새 문화관(munhwa.js) 상태 + 스크린샷: node tests/run.js tests/munhwatest.js 출력폴더
// 기본 공사장과 잔디광장 쪽 보행 시점. MUNHWA_PREVIEW=1 완공 조감도, MUNHWA_NIGHT=1 야간.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const args=process.platform==='darwin'?['--use-angle=metal']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await chromium.launch({args});
const p=await b.newPage({viewport:{width:1100,height:640}});const errs=[];p.on('pageerror',e=>errs.push(e.stack||String(e)));p.on('console',m=>{if(/MUNHWA/.test(m.text()))console.log(m.text());});
const preview=process.env.MUNHWA_PREVIEW==='1';
await p.goto(URL+'?server=off'+(preview?'&munhwa=preview':''),{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Munhwa&&(Munhwa.ready||Munhwa.error),null,{timeout:240000}).catch(()=>{});
const state=await p.evaluate(()=>({mode:Munhwa.mode,ready:Munhwa.ready,error:Munhwa.error,walk:Munhwa.surf(...Munhwa.world(20,20)),geometry:Munhwa.meshes?.shell.geometry.attributes.position.array.every(Number.isFinite)}));
if(!state.ready||state.error||!state.geometry||state.mode!==(preview?'preview':'construction')||(preview?!Number.isFinite(state.walk):state.walk!==null))throw Error(JSON.stringify(state));
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.MUNHWA_NIGHT;
const info=await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:14)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const M=Munhwa,F=M.F0,w=M.world;const pl=w(20,20);g.P.x=pl[0];g.P.z=pl[1];
  const c=w(-38,-22),t=w(92,24);window.__cam=[c[0],F+72,c[1],t[0],F+2,t[1]];const bb=g.B.find(b=>b.dong==="73");
  const fp=w(100,40),lw=w(20,20),pz=w(70,10),st=w(48,14);
  return JSON.stringify({err:M.error,stats:M.stats,label:bb&&bb.label,inBld:!!g.buildingAt(fp[0],fp[1]),lawnFree:!g.buildingAt(lw[0],lw[1]),plazaFree:!g.buildingAt(pz[0],pz[1]),surfLawn:M.surf(lw[0],lw[1]),surfStep:M.surf(st[0],st[1]),surfPlaza:M.surf(pz[0],pz[1])});},night);
console.log(info);await p.waitForTimeout(7000);
console.log(await p.evaluate(()=>JSON.stringify({py:__g.P.obj&&+__g.P.obj.position.y.toFixed(2),draws:Munhwa.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/munhwa_air'+(preview?'_preview':'')+(night?'_night':'')+'.png'});
await p.evaluate(()=>{const M=Munhwa,F=M.F0,w=M.world;const preview=M.mode==='preview',c=preview?w(18,4):w(80,-51),t=preview?w(96,22):w(86,27);window.__cam=[c[0],preview?F+9:__g.hAt(...c)+2.2,c[1],t[0],F+(preview?6:10),t[1]];});await p.waitForTimeout(3000);
await p.screenshot({path:OUT+'/munhwa_near'+(preview?'_preview':'')+(night?'_night':'')+'.png'});
await b.close();if(errs.length)throw Error(errs.slice(0,5).join(' | '));console.log('no errors');})();
