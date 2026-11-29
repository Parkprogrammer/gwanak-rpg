// 건물 그래픽, 성능 점검 촬영: flock /tmp/pw.lock node tests/run.js tests/bldgshots.js 출력폴더
// GFX=low|mid|high (기본 low), Q=추가 쿼리(예: bld=0 으로 buildings.js 끄기), VIEWS=gate,lib,... , MOBILE=1 이면 390x844
// 출력: <tag>_<view>.png, 장면마다 renderer.info.render.calls / triangles 를 찍는다.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const GFX=process.env.GFX||'low',Q=process.env.Q||'',TAG=process.env.TAG||GFX;
const VIEWS={// [카메라 x,dy,z] → [바라볼 x,dy,z] (dy 는 지면 위 높이)
  gate:[[-265,6,-575],[-215,10,-470]],          // 정문
  lib:[[30,8,250],[100,14,320]],                 // 아크로에서 중앙도서관, 관정관
  admin:[[-35,5,170],[21,10,220]],               // 행정관
  su:[[-5,5,260],[-40,9,302]],                   // 학생회관
  eng:[[175,30,1225],[120,40,1400]],             // 301, 302동(동남쪽 위에서. 예전 (60,14,1290)은 퍼골라 안이었다)
  jaha:[[-160,6,160],[-110,8,210]],              // 자하연 일대
  lawn:[[-70,8,110],[-10,10,200]],               // 총장잔디
  hum:[[150,6,230],[200,9,160]],                 // 인문대 벽돌 건물
  air:[[-300,180,-200],[60,0,250]]};             // 높은 곳에서 캠퍼스(그리기 호출 최대치)
const VN=(process.env.VIEWS||Object.keys(VIEWS).join(',')).split(',');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const vp=process.env.MOBILE?{width:390,height:844}:{width:1100,height:700};
  const p=await b.newPage({viewport:vp});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300));});
  p.on('response',r=>{if(r.status()>=400&&!/fonts/.test(r.url()))errs.push(r.status()+' '+r.url());});
  const t0=Date.now();await p.goto(URL+'?server=off&gfx='+GFX+(Q?'&'+Q:''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.GFX||GFX.ready||GFX.off),null,{timeout:240000});
  await p.keyboard.press('Escape');await p.waitForTimeout(2500);
  await p.evaluate(()=>{const g=__g;document.getElementById('card').hidden=true;document.body.classList.add('ui-clean');
    for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#tour-stamp','#tour-note','#ui-miniov','.ui-ov','#net-box','#qn-tracker','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    g.setSpeed(1);const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);
      if(c===g.camera&&!r.getRenderTarget())window.__info={calls:r.info.render.calls,tris:r.info.render.triangles,geo:r.info.memory.geometries,tex:r.info.memory.textures,prog:(r.info.programs||[]).length};};
    g.renderer.info.autoReset=true;});
  console.log(TAG,'loaded',Math.round((Date.now()-t0)/1000)+'s',await p.evaluate(()=>JSON.stringify({bld:window.BUILDINGS?BUILDINGS.stats:null})));
  const rows=[];
  for(const v of VN){const V=VIEWS[v];if(!V)continue;
    await p.evaluate(([c,l,H])=>{const g=__g;const yc=g.hAt(c[0],c[2]),yl=g.hAt(l[0],l[2]);g.P.x=c[0]+(l[0]-c[0])*0.15;g.P.z=c[2]+(l[2]-c[2])*0.15;
      window.__cam=[c[0],yc+c[1],c[2],l[0],yl+l[1],l[2]];g.t=g.dayIdx()*1440+H*60;},[V[0],V[1],+(process.env.HOUR||14)]);
    await p.waitForTimeout(3000);await p.screenshot({path:`${OUT}/${TAG}_${v}.png`});
    const info=await p.evaluate(()=>window.__info);rows.push(v+' '+JSON.stringify(info));}
  console.log(rows.join('\n'));
  // 여러 프레임 평균 그리기 시간(참고용, swiftshader)
  const ms=await p.evaluate(async()=>{const g=__g;const t=[];for(let i=0;i<6;i++){const a=performance.now();g.renderer.render(g.scene,g.camera);t.push(performance.now()-a);await new Promise(r=>setTimeout(r,50));}t.sort((a,b)=>a-b);return t[3].toFixed(0);});
  console.log(TAG,'render ms(median, swiftshader)',ms);
  console.log(errs.length?'ERRORS '+errs.slice(0,8).join(' | '):'no errors');await b.close();})();
