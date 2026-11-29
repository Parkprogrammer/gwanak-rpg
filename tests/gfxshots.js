// 렌더 품질(render.js) 비교 촬영: flock /tmp/pw.lock node tests/run.js tests/gfxshots.js 출력폴더
// 같은 장소를 아침, 한낮, 노을, 밤으로 찍는다. GFXS=0,high (기본) 처럼 ?gfx 값 목록, VIEWS=south,lawn, TIMES=morning,noon,dusk,night
// EXTRA=1 이면 high 에서 비, 눈, 근접(풀, 나무) 장면도 찍는다. 파일: <gfx>_<view>_<time>.png
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const env=(k,d)=>(process.env[k]||d).split(',').filter(Boolean);
const GFXS=env('GFXS','0,high'),VIEWN=env('VIEWS','south'),TIMES=env('TIMES','morning,noon,dusk,night');
const VIEWS={// 카메라 [x,dy,z] → 바라볼 점 [x,dy,z] (dy 는 그 자리 지면 위 높이)
  south:[[-95,26,95],[160,30,620]],   // 행정관 북쪽에서 남동쪽 관악산 방향
  lawn:[[-70,6,120],[-30,2,175]],     // 총장잔디 낮은 시점(풀, 나무 근접)
  gate:[[-250,14,-540],[-215,8,-450]]};
// 서울 실제 해 고도(index.html sunAt 과 같은 식)로 시각 찾기
function sunEl(d,h){const doy=61+d,dec=23.44*Math.sin(2*Math.PI*(284+doy)/365)*Math.PI/180,B=2*Math.PI*(doy-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const st=h+(4*(126.95-135)+eot)/60,H=(st-12)*15*Math.PI/180,lat=37.46*Math.PI/180;return Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H))*180/Math.PI;}
function hourFor(d,deg,pm){let best=12,bd=1e9;for(let h=pm?12:4;h<(pm?21:12);h+=1/60){const e=Math.abs(sunEl(d,h)-deg);if(e<bd){bd=e;best=h;}}return best;}
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const gfx of GFXS){const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[render\]|THREE\.WebGLProgram/.test(t))errs.push(t.slice(0,400));});
  const t0=Date.now();await p.goto(URL+'?server=off&gfx='+gfx,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.GFX||GFX.ready||GFX.off),null,{timeout:240000});
  await p.keyboard.press('Escape');await p.waitForTimeout(1500);
  await p.evaluate(()=>{const g=__g;document.getElementById('card').hidden=true;document.body.classList.add('ui-clean');
    for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#tour-stamp','#tour-note','#ui-miniov','.ui-ov','#net-box','#qn-tracker','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    g.setSpeed(1);const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  console.log(gfx,'loaded',Math.round((Date.now()-t0)/1000)+'s',await p.evaluate(()=>window.GFX?JSON.stringify(GFX.stats()):'no GFX'));
  const shot=async(view,tname,h,pre)=>{await p.evaluate(([v,h])=>{const g=__g;const [c,l]=v;const yc=g.hAt(c[0],c[2]),yl=g.hAt(l[0],l[2]);g.P.x=c[0]+(l[0]-c[0])*0.08;g.P.z=c[2]+(l[2]-c[2])*0.08;
      window.__cam=[c[0],yc+c[1],c[2],l[0],yl+l[1],l[2]];g.t=g.dayIdx()*1440+h*60;},[VIEWS[view],h]);if(pre)await p.evaluate(pre);
    await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/${gfx}_${view}_${tname}.png`});};
  const d=await p.evaluate(()=>__g.dayIdx());
  const HRS={morning:hourFor(d,9,false),noon:12.6,dusk:hourFor(d,1.5,true),night:21.2};
  for(const v of VIEWN)for(const tn of TIMES)await shot(v,tn,HRS[tn]);
  if(process.env.EXTRA&&gfx!=='0'){
    await shot('lawn','noon_close',13.2);
    await shot('south','rain',15,()=>dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true,heavy:false}})));
    await shot('south','snow',15,()=>{document.body.dataset.season='winter';dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true,heavy:true}}));});
  }
  if(gfx!=='0')console.log(gfx,'fps',await p.evaluate(()=>window.GFX?JSON.stringify(GFX.stats()):''));
  if(errs.length)console.log(gfx,'errors',errs.slice(0,8));await p.close();}
await b.close();})();
