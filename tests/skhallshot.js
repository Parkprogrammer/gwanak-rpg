// SK경영관(sk-hall.js) 스크린샷 + 상태: node tests/run.js tests/skhallshot.js 출력폴더
// skh_near.png: 두 동 사이 마당에서 반원 매스와 입구, 삼각 돌출창. skh_mid.png: 약 200m 위에서 전체
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/SKH/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.SKHall&&(SKHall.ready||SKHall.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const S=SKHall;if(!S.ready)return JSON.stringify({error:S.error});const b=g.B.find(b=>b.dong==="58");const Y=S.stats.YT0,[dx,dz,ox,oz]=S.stats.drum;
  const cx=dx+ox*32+12,cz=dz+oz*32;window.__cam=[cx,g.hAt(cx,cz)+3,cz,dx,Y+7,dz];
  return JSON.stringify({stats:S.stats,label:b.labelS&&+b.labelS.position.y.toFixed(1),inBody:!!g.buildingAt(b.c[0],b.c[1])});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:SKHall.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/skh_near.png'});
await p.evaluate(()=>{const g=__g,b=g.B.find(b=>b.dong==="58"),Y=SKHall.stats.YT0;window.__cam=[b.c[0]+150,Y+70,b.c[1]+120,b.c[0],Y+8,b.c[1]];});await p.waitForTimeout(2500);
await p.screenshot({path:OUT+'/skh_mid.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
