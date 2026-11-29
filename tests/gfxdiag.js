// 전역 렌더 품질 진단(전/후 비교): 정문, 중앙도서관 앞, 공대, 버들골, 산 능선 원경을 13시, 18시, 22시로 찍고
// 그리기 호출, 삼각형, 텍스처 수, GFX.stats 를 적는다.
// 사용: flock /tmp/pw.lock node tests/run.js tests/gfxdiag.js 출력폴더
// GFXS=high,low (기본) VIEWS=gate,lib,eng,budle,ridge TIMES=13,18,22 TAG=before (파일 이름 앞말) Q=추가 쿼리(예: &forest=0)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const env=(k,d)=>(process.env[k]||d).split(',').filter(Boolean);
const GFXS=env('GFXS','high,low'),VIEWN=env('VIEWS','gate,lib,eng,budle,ridge'),TIMES=env('TIMES','13,18,22').map(Number),TAG=process.env.TAG||'shot',Q=process.env.Q||'';
const VIEWS={
  gate:[[-265,6,-575],[-215,10,-470]],   // 정문
  lib:[[30,8,250],[100,14,320]],         // 아크로에서 중앙도서관
  eng:[[60,14,1290],[125,40,1420]],      // 301, 302동
  budle:[[455,5,655],[400,2,330]],       // 버들골
  ridge:[[-100,120,-200],[500,60,1900]]};// 캠퍼스 위에서 관악산 능선 원경
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const report={};
for(const gfx of GFXS){const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[render\]|THREE\.WebGLProgram/.test(t))errs.push(t.slice(0,300));});
  await p.goto(URL+'?server=off&gfx='+gfx+Q,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.GFX||GFX.ready||GFX.off),null,{timeout:900000});
  await p.keyboard.press('Escape');await p.waitForTimeout(1500);
  await p.evaluate(()=>{const g=__g;const c=document.getElementById('card');if(c)c.hidden=true;document.body.classList.add('ui-clean');document.body.dataset.season=document.body.dataset.season||'spring';
    for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#tour-stamp','#tour-note','#ui-miniov','.ui-ov','#net-box','#qn-tracker','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    g.setSpeed(0);const r=g.renderer,o=r.render.bind(r);window.__info=[];r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  report[gfx]={};
  for(const v of VIEWN)for(const h of TIMES){
    await p.evaluate(([v,h])=>{const g=__g;const [c,l]=v;const yc=g.hAt(c[0],c[2]),yl=g.hAt(l[0],l[2]);g.P.x=c[0]+(l[0]-c[0])*0.08;g.P.z=c[2]+(l[2]-c[2])*0.08;
      window.__cam=[c[0],yc+c[1],c[2],l[0],yl+l[1],l[2]];g.t=g.dayIdx()*1440+h*60;},[VIEWS[v],h]);
    await p.waitForTimeout(4000);
    const info=await p.evaluate(()=>{const r=__g.renderer;const i=r.info;return new Promise(res=>requestAnimationFrame(()=>{r.info.autoReset=false;r.info.reset();requestAnimationFrame(()=>{const o={calls:i.render.calls,tris:i.render.triangles,tex:i.memory.textures,geo:i.memory.geometries,progs:(i.programs||[]).length};r.info.autoReset=true;res(o);});}));});
    report[gfx][v+'_'+h]=info;
    await p.screenshot({path:`${OUT}/${TAG}_${gfx}_${v}_${h}.png`,timeout:180000});}
  report[gfx].stats=await p.evaluate(()=>window.GFX&&GFX.stats?GFX.stats():null);
  report[gfx].errors=errs.slice(0,8);await p.close();}
require('fs').writeFileSync(`${OUT}/${TAG}_report.json`,JSON.stringify(report,null,1));console.log(JSON.stringify(report));
await b.close();})();
