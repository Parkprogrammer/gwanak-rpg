// 학생회관(student-hall.js) 스크린샷 + 상태: node tests/run.js tests/shallshot.js 출력폴더
// shall_plaza.png: 아크로폴리스 쪽에서 동쪽 면(현수막, 필로티), shall_sw.png: 남쪽 가까이(비탈 아래 드러난 아래층, 1층 데크와 기둥)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/SHALL/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.StudentHall&&(StudentHall.ready||StudentHall.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const S=StudentHall;if(!S.ready)return JSON.stringify({error:S.error});const b=g.B.find(b=>b.dong==="63");const Y=S.stats.YT0;
  window.__cam=[42,g.hAt(42,282)+2.2,282,-22,Y+8,306];
  return JSON.stringify({stats:S.stats,label:b.labelS&&+b.labelS.position.y.toFixed(1),inBody:!!g.buildingAt(b.c[0],b.c[1])});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:StudentHall.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/shall_plaza.png'});
await p.evaluate(()=>{const g=__g,Y=StudentHall.stats.YT0;const c=[[-40,236],[-30,230],[-55,232]].find(q=>!g.buildingAt(q[0],q[1]))||[-40,236];window.__cam=[c[0],g.hAt(c[0],c[1])+2,c[1],-58,Y+2,266];});await p.waitForTimeout(2500);
await p.screenshot({path:OUT+'/shall_sw.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
