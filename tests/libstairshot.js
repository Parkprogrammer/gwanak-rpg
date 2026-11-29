// 중도 대계단(lib-stairs.js) 스크린샷 + 걷는 높이: node tests/run.js tests/libstairshot.js 출력폴더
// libstair_up.png: 계단 아래(아크로 쪽)에서 올려다봄(사용자 사진 각도), libstair_down.png: 위 마당에서 내려다봄, libstair_air.png: 비스듬히 위에서.
// LS_Q 로 주소 덧붙이기(예 LS_Q='&libstairs=0' 이면 예전 모습)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
p.on('console',m=>{const t=m.text();if(/LIBSTAIR|ERROR|Shader|shader/.test(t))console.log(t.slice(0,900));});
await p.goto(URL+'?server=off'+(process.env.LS_Q||''),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.LibStair&&(LibStair.ready||!LibStair.on)&&window.CentralLib&&CentralLib.ready,null,{timeout:300000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(4000);
await p.waitForFunction(()=>window.LibStair&&(LibStair.ready||!LibStair.on),null,{timeout:120000}).catch(()=>{});
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;const LS=window.LibStair;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const A=LS&&LS.prof?LS.prof.A:[33,330.9],B=LS&&LS.prof?LS.prof.B:[51.8,354.5];const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L;
  const at=(t,s)=>[A[0]+ux*t-uz*(s+3),A[1]+uz*t+ux*(s+3)];window.__S={at,tB:LS&&LS.prof?LS.prof.tB:-18,tE:LS&&LS.prof?LS.prof.tEnd:18.5};
  return JSON.stringify({on:LS&&LS.on,prof:LS&&LS.prof,stats:LS&&LS.stats,err:LS&&LS.error,clib:CentralLib.stats&&{bigSteps:CentralLib.stats.bigSteps,topiary:CentralLib.stats.topiary},lift:LS&&LS.liftHooked});});
console.log(info);
// 걷기: 아래에서 위로, 플레이어 높이(P.obj.position.y)와 LibStair.walkY
const walk=await p.evaluate(async()=>{const g=__g,S=__S,P=g.P;window.__cam=null;const out=[];P.route=[];P.mt=null;
  for(let t=S.tB-3;t<=S.tE+2;t+=1.5){const q=S.at(t,0);P.x=q[0];P.z=q[1];await new Promise(r=>setTimeout(r,90));
    out.push([+t.toFixed(1),+P.obj.position.y.toFixed(2),window.LibStair&&LibStair.walkY?+(LibStair.walkY(q[0],q[1])||0).toFixed(2):null]);}
  const q=S.at((S.tB+S.tE)/2,0);const veh=window.Vehicles&&Vehicles.driving;return {out,blockedForCar:(()=>{try{const d=Vehicles.driving;Vehicles.driving=()=>true;const r=!!g.buildingAt(q[0],q[1]);Vehicles.driving=d;return r;}catch(e){return String(e);}})(),walkFree:!g.buildingAt(q[0],q[1])};});
console.log('walk',JSON.stringify(walk));
const shot=async(name,fn)=>{await p.evaluate(fn);await p.waitForTimeout(4000);await p.screenshot({path:OUT+'/'+name,timeout:180000});};
await shot('libstair_up.png',()=>{const g=__g,S=__S;const c=S.at(S.tB-9,1),t=S.at(S.tB+22,0);const yy=window.LibStair&&LibStair.walkY?(LibStair.walkY(c[0],c[1])||g.hAt(c[0],c[1])):g.hAt(c[0],c[1]);
  window.__cam=[c[0],yy+1.7,c[1],t[0],yy+3.2,t[1]];g.P.x=c[0];g.P.z=c[1];});
await shot('libstair_down.png',()=>{const g=__g,S=__S;const c=S.at(S.tB+27,-3),t=S.at(S.tB-6,1);window.__cam=[c[0],g.hAt(c[0],c[1])+6.5,c[1],t[0],g.hAt(t[0],t[1]),t[1]];g.P.x=c[0];g.P.z=c[1];});
await shot('libstair_air.png',()=>{const g=__g,S=__S;const c=S.at(S.tB-30,38),t=S.at((S.tB+S.tE)/2,0);window.__cam=[c[0],g.hAt(t[0],t[1])+38,c[1],t[0],g.hAt(t[0],t[1]),t[1]];});
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,tris:__g.renderer.info.render.triangles})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
