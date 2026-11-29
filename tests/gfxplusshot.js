// 그래픽 덧효과(gfx-plus.js) 전후 촬영: flock /tmp/pw.lock node tests/run.js tests/gfxplusshot.js 출력폴더
// 한 번 부팅해서 같은 장면을 GfxPlus 끔(off_) / 켬(on_)으로 찍는다. GFX=high(기본), SCENES=목록
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const GFX=process.env.GFX||'high';const ONLY=(process.env.SCENES||'').split(',').filter(Boolean);
const VIEWS={south:[[-95,26,95],[160,30,620]],lawn:[[-70,6,120],[-30,2,175]],gate:[[-250,14,-540],[-215,8,-450]],sun:[[-95,20,95],[-300,40,-200]]};
function sunEl(d,h){const doy=61+d,dec=23.44*Math.sin(2*Math.PI*(284+doy)/365)*Math.PI/180,B=2*Math.PI*(doy-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const st=h+(4*(126.95-135)+eot)/60,H=(st-12)*15*Math.PI/180,lat=37.46*Math.PI/180;return Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H))*180/Math.PI;}
function hourFor(d,deg,pm){let best=12,bd=1e9;for(let h=pm?12:4;h<(pm?21:12);h+=1/60){const e=Math.abs(sunEl(d,h)-deg);if(e<bd){bd=e;best=h;}}return best;}
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[gfx\+\]|\[render\]|THREE\.WebGLProgram/.test(t))errs.push(t.slice(0,400));});
  const t0=Date.now();await p.goto(URL+'?server=off&gfx='+GFX,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&window.GFX&&GFX.ready&&window.GfxPlus&&GfxPlus.ready,null,{timeout:300000});
  await p.keyboard.press('Escape');await p.waitForTimeout(1500);
  await p.evaluate(()=>{const g=__g;document.getElementById('card').hidden=true;document.body.classList.add('ui-clean');
    for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#tour-stamp','#tour-note','#ui-miniov','.ui-ov','#net-box','#qn-tracker','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    g.setSpeed(1);const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  console.log('loaded',Math.round((Date.now()-t0)/1000)+'s');
  const d=await p.evaluate(()=>__g.dayIdx());
  const SC=[// [이름, 시점, 시각, 준비]
    ['morning','south',hourFor(d,12,false),'GfxPlus.birds()'],
    ['dusk','sun',hourFor(d,3,true),''],
    ['night','gate',21.5,''],
    ['noon_gate','gate',12.8,''],
    ['rain_gate','gate',15,"dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true,heavy:false}}));Roads.setWet&&Roads.setWet(1)"],
    ['snow_south','south',13,"dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));Roads.setWet&&Roads.setWet(0);document.body.dataset.season='winter';GfxPlus.snow(1)"],
    ['snow_gate','gate',13,"document.body.dataset.season='winter';GfxPlus.snow(1)"]];
  for(const [name,view,h,pre] of SC){if(ONLY.length&&!ONLY.includes(name))continue;
    await p.evaluate(([v,h,pre])=>{const g=__g;const [c,l]=v;const yc=g.hAt(c[0],c[2]),yl=g.hAt(l[0],l[2]);g.P.x=c[0]+(l[0]-c[0])*0.08;g.P.z=c[2]+(l[2]-c[2])*0.08;
      window.__cam=[c[0],yc+c[1],c[2],l[0],yl+l[1],l[2]];g.t=g.dayIdx()*1440+h*60;if(pre)(0,eval)(pre);},[VIEWS[view],h,pre]);
    if(/snow/.test(name))await p.waitForTimeout(9000);// 겨울 재질 덧붙임(나눠서) 기다림
    for(const on of [false,true]){await p.evaluate(on=>GfxPlus.set(on),on);await p.waitForTimeout(3000);await p.screenshot({path:`${OUT}/${on?'on':'off'}_${name}.png`});}
    console.log(name,JSON.stringify(await p.evaluate(()=>GfxPlus.stats())));}
  console.log('render',await p.evaluate(()=>JSON.stringify(GFX.stats())));
  if(errs.length)console.log('errors',errs.slice(0,10));await b.close();})();
