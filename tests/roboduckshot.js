// 로봇 쀽이 뺙이 화면 확인: node tests/run.js tests/roboduckshot.js 출력폴더
// robo_pond.png(자하연의 로봇 오리 둘, 이름표, 표지판), robo_call.png(둘 다 부른 뒤 말풍선)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/robo|ROBO|Shader|WebGLProgram|Error/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off&wild=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.RoboDuck&&RoboDuck.ready&&window.Legends&&Legends.L.legends.some(l=>l.id==='robo_duck'),null,{timeout:420000});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+13*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  Legends.S.step.robo_duck=4;const C=RoboDuck.C;g.P.x=C[0]+RoboDuck.R/0.6+4;g.P.z=C[1];});
await p.waitForTimeout(2500);
const shot=async(n,fn,wait=1800)=>{try{const r=await p.evaluate(fn);if(r)console.log(n,JSON.stringify(r));}catch(e){console.log(n,'ERR',String(e).slice(0,300));}await p.waitForTimeout(wait);await p.screenshot({path:`${OUT}/${n}.png`});};
await shot('robo_pond',()=>{const g=__g,C=RoboDuck.C,R=RoboDuck.R;const y=g.hAt(C[0],C[1]);window.__cam=[C[0]+R*1.6,y+2.6,C[1]+R*0.9,C[0],y+0.2,C[1]];const D=RoboDuck.ducks||{};return {state:RoboDuck.state,n:Object.keys(D).length,vis:Object.values(D).map(d=>d.m.visible),R};},2000);
await shot('robo_call',()=>{const g=__g,C=RoboDuck.C,R=RoboDuck.R;const ok=RoboDuck.call('both');const y=g.hAt(C[0],C[1]);const dx=g.P.x-C[0],dz=g.P.z-C[1],l=Math.hypot(dx,dz)||1;
  window.__cam=[C[0]+dx/l*(R+3.5),y+1.7,C[1]+dz/l*(R+3.5)+1.5,C[0]+dx/l*R*0.7,y+0.3,C[1]+dz/l*R*0.7];return {ok,calls:RoboDuck.S().calls,egg:!!Legends.S.eggs.rd_duet};},7000);
console.log('errors',JSON.stringify(errs.slice(0,12)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
