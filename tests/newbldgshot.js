// 신축 건물(303동 해동첨단공학관) 앞 스크린샷: node tests/run.js tests/newbldgshot.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.BUILDINGS&&BUILDINGS.ready&&(BUILDINGS.stats.facLoaded||0)+(BUILDINGS.stats.facFail||0)>=BUILDINGS.stats.facades,null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+13*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const b=g.B.find(b=>b.dong==="303");if(!b)return "no 303";const [x,z]=b.c;const y=g.hAt(x,z);g.P.x=x+70;g.P.z=z-20;
  const cx=x-48,cz=z+42;window.__cam=[cx,g.hAt(cx,cz)+5,cz,x,y+12,z];const m=b.mesh.material[1];return JSON.stringify({label:b.label,fl:b.fl,h:b.h,style:b.style,st:BUILDINGS.stats,map:!!(m&&m.map),fac:m&&m.userData.fac});});
console.log(info);await p.waitForTimeout(5000);await p.screenshot({path:OUT+'/b303.png'});
await p.evaluate(()=>{const g=__g,b=g.B.find(b=>b.dong==="303");const [x,z]=b.c;const y=g.hAt(x,z);const cx=x+26,cz=z-58;window.__cam=[cx,g.hAt(cx,cz)+4,cz,x,y+10,z];});await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/b303b.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
