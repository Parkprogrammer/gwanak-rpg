// 실제 디테일(real-details.js) 전후 스크린샷: node tests/run.js tests/realdetailshots.js 출력폴더
// rd_<이름>.png = 켬, off_<이름>.png = ?rd=0. ONLY=gate,jaha 처럼 일부만, NOOFF=1 이면 끈 화면 생략. 그리기 호출(renderer.info) 차이를 출력한다.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VIEWS={// [중심 x,z, 카메라 오프셋 dx,dy,dz]
  gate:[-228,-468,-26,9,-30],jaha:[99,160,-14,6,16],libsteps:[52,258,30,12,-28],bizsoc:[-30,-190,-22,10,24],dorm3:[502,145,-24,12,-22],fall:[140,914,-18,7,10]};
const ONLY=(process.env.ONLY||'gate,jaha,libsteps,bizsoc').split(',').filter(Boolean);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function run(url,prefix,wait){const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/REALDETAILS|Error/.test(t))errs.push(t.slice(0,300));});
  await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(wait,null,{timeout:240000});
  await p.keyboard.press('Escape');await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+13*60;document.body.dataset.season='autumn';
    const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);window.__calls=Math.max(window.__calls||0,r.info.render.calls);};});
  if(prefix==='rd')console.log('stats',await p.evaluate(()=>JSON.stringify(RealDetails.stats)));
  for(const n of ONLY){const v=VIEWS[n];await p.evaluate(v=>{const g=__g;const [x,z,dx,dy,dz]=v;const y=g.hAt(x,z);g.P.x=x+dx*0.3;g.P.z=z+dz*0.3;window.__cam=[x+dx,y+dy,z+dz,x,y+1.5,z];},v);
    await p.waitForTimeout(3500);await p.evaluate(()=>{window.__calls=0;});await p.waitForTimeout(1200);
    console.log(prefix,n,'calls',await p.evaluate(()=>window.__calls));await p.screenshot({path:`${OUT}/${prefix}_${n}.png`});}
  if(errs.length)console.log(prefix,'errors',errs.slice(0,8));await p.close();}
await run(URL,'rd',()=>window.__g&&window.RealDetails&&RealDetails.ready);
if(!process.env.NOOFF)await run(URL+'?rd=0','off',()=>window.__g&&window.ASSETS&&ASSETS.ready&&window.PlacementFix&&(!window.ZoneAssets||ZoneAssets.ready||ZoneAssets.off));
await b.close();})();
