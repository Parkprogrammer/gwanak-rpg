// 랜드마크 스크린샷 (켜기/끄기 비교): node tests/run.js tests/landmarkshots.js 출력폴더
// lm_<이름>.png = landmarks.js 켬, off_<이름>.png = ?lm=0. ONLY=chongjang,jaha 처럼 일부만, NOOFF=1 이면 끈 화면 생략.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VIEWS={// [중심 x,z, 카메라 오프셋 dx,dy,dz]
  chongjang:[-45,160,-55,38,62],chongjang_low:[-30,150,-20,7,30],acro:[42,262,52,30,-40],jaha:[95,150,-30,16,-22],fall:[172,918,-40,18,14],
  gateplaza:[-226,-470,-34,22,-40],artpark:[-170,-470,30,16,-28],m419:[-123,-9,-14,8,22],budle:[440,520,-60,30,-40],museumstone:['ms',0,12,6,12],
  mtgate:[-455,-702,-22,10,24],circle:[51,355,-22,16,-18],steps_ny:[52,258,40,14,-34],jaha_near:[98,152,-8,4,-12]};
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function run(url,prefix,names,extra){const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/LANDMARKS|Error/.test(t))errs.push(t.slice(0,300));});
  await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&window.Landmarks&&(Landmarks.ready||Landmarks.off),null,{timeout:200000});
  await p.keyboard.press('Escape');await p.waitForTimeout(800);
  await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+12*60;
    const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  console.log(prefix,'stats',await p.evaluate(()=>JSON.stringify(Landmarks.stats)));
  for(const n of names){const v=VIEWS[n];await p.evaluate(v=>{const g=__g;let [x,z,dx,dy,dz]=v;if(x==='ms'){const st=Landmarks._dbg.LMS.find(s=>s.id==='museumstone');x=st.c[0];z=st.c[1];const r=st.ry||0;dx=Math.sin(r)*9;dz=Math.cos(r)*9;dy=3;}const y=g.hAt(x,z);g.P.x=x+dx*0.3;g.P.z=z+dz*0.3;window.__cam=[x+dx,y+dy,z+dz,x,y+1.5,z];},v);
    await p.evaluate(()=>{for(const s of ['#tour-stamp','#tour-note'])document.querySelectorAll(s).forEach(e=>e.style.display='none');});await p.waitForTimeout(2200);await p.screenshot({path:`${OUT}/${prefix}_${n}.png`});}
  if(extra)await extra(p);
  if(errs.length)console.log(prefix,'errors',errs.slice(0,8));await p.close();}
const pick=a=>ONLY.length?a.filter(n=>ONLY.includes(n)):a;
await run(URL,'lm',pick(Object.keys(VIEWS)),async p=>{if(ONLY.length&&!ONLY.includes('season'))return;
  for(const [sea,n] of [['winter','chongjang'],['winter','jaha'],['autumn','chongjang'],['spring','budle']]){await p.evaluate(([s,v])=>{document.body.dataset.season=s;const g=__g;const [x,z,dx,dy,dz]=v;const y=g.hAt(x,z);g.P.x=x;g.P.z=z;window.__cam=[x+dx,y+dy,z+dz,x,y+1.5,z];},[sea,VIEWS[n]]);
    await p.waitForTimeout(3200);await p.screenshot({path:`${OUT}/lm_${sea}_${n}.png`});}
  await p.evaluate(()=>{delete document.body.dataset.season;const g=__g;g.t=g.dayIdx()*1440+21*60;const v=[95,150,-30,16,-22];const y=g.hAt(95,150);window.__cam=[v[0]+v[2],y+v[3],v[1]+v[4],95,y+1.5,150];});await p.waitForTimeout(2500);await p.screenshot({path:`${OUT}/lm_night_jaha.png`});
  console.log('focus',await p.evaluate(()=>JSON.stringify(Landmarks.focus('chongjang'))),'list',await p.evaluate(()=>Landmarks.list().length));});
if(!process.env.NOOFF)await run(URL+'?lm=0','off',pick(['chongjang','acro','jaha','fall','m419']));
await b.close();})();
