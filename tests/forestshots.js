// 숲(forest.js) 전후 비교: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/forestshots.js 출력폴더
// GFXS=low,mid,high (?gfx), FORESTS=0,1 (?forest=0 이면 forest.js 끔 = 예전 숲), VIEWS=mountain,edge,bldg(,budle,gongdae), SHOTS=0 이면 측정만
// 파일: forest<f>_<gfx>_<view>.png, 측정은 표준 출력 JSON 한 줄씩(MEASURE ...)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const env=(k,d)=>(process.env[k]||d).split(',').filter(Boolean);
const GFXS=env('GFXS','high'),FORESTS=env('FORESTS','0,1'),VIEWN=env('VIEWS','mountain,edge,bldg');
const VIEWS={// 카메라 [x,dy,z] → 바라볼 점 [x,dy,z] (dy 는 그 자리 지면 위 높이)
  mountain:[[-100,120,-200],[500,60,1900]],   // 캠퍼스 북쪽 높이에서 남쪽 관악산 원경
  edge:[[-196,2.4,318],[-330,10,370]],        // 서쪽 순환로에서 서쪽 숲 가장자리
  budle:[[455,5,655],[400,2,330]],          // 버들골 남쪽 끝에서 북쪽 언덕
  bldg:[[60,28,1415],[126,6,1489]],         // 302동(산비탈 공대) 둘레를 북서쪽 위에서
  gongdae:[[40,70,1180],[700,0,1800]],
  pano:[[-250,190,-420],[520,170,1900]]};   // 사용자 참고 사진(캠퍼스 위 높은 곳에서 캠퍼스 너머 관악산 능선 파노라마) 각도     // 공대 쪽에서 관악산 비탈 올려다보기(참고 사진 각도)
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const f of FORESTS)for(const gfx of GFXS){const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[forest\]|\[render\]|THREE\.WebGLProgram/.test(t))errs.push(t.slice(0,400));});
  const t0=Date.now();await p.goto(URL+'?server=off&wild=off&gfx='+gfx+'&forest='+f,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.GFX||GFX.ready||GFX.off)&&window.Roads&&Roads.ready,null,{timeout:300000});
  await p.keyboard.press('Escape');await p.waitForTimeout(6000);
  await p.evaluate(()=>{const g=__g;document.getElementById('card').hidden=true;document.body.classList.add('ui-clean');
    for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#tour-stamp','#tour-note','#ui-miniov','.ui-ov','#net-box','#qn-tracker','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    g.setSpeed(1);const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  console.log('forest'+f,gfx,'loaded',Math.round((Date.now()-t0)/1000)+'s');
  const measure=()=>p.evaluate(async()=>{const g=__g,r=g.renderer,T=THREE;
    // 한 프레임의 그리기 호출, 삼각형
    r.info.autoReset=false;await new Promise(res=>requestAnimationFrame(()=>{r.info.reset();requestAnimationFrame(()=>setTimeout(res,0));}));
    const calls=r.info.render.calls,tris=r.info.render.triangles;r.info.autoReset=true;
    // 버퍼 바이트(중복 없이): 장면 전체 / 숲 관련
    const seen=new Set();let all=0,forest=0;const fo={};
    const isForest=o=>o.userData.gwImp||o.userData.gwForest||(o.isInstancedMesh&&o.parent===g.scene&&o.count>=300&&o.castShadow&&(o.instanceColor||o.geometry.type==='CylinderGeometry'));
    const add=(a,fr,name)=>{if(!a||seen.has(a))return;seen.add(a);const n=a.array?a.array.byteLength:0;all+=n;if(fr){forest+=n;fo[name]=(fo[name]||0)+n;}};
    g.scene.traverse(o=>{if(!o.geometry)return;const fr=!!isForest(o);const nm=o.userData.gwForest?'forest.'+o.userData.gwForest:o.userData.gwImp?(o.geometry.attributes.gwC?'impostorFar':'nearCopy'):o.isInstancedMesh?'osmTrees':'';
      for(const k in o.geometry.attributes)add(o.geometry.attributes[k],fr,nm+'.geo');if(o.geometry.index)add(o.geometry.index,fr,nm+'.geo');
      if(o.isInstancedMesh){add(o.instanceMatrix,fr,nm+'.inst');add(o.instanceColor,fr,nm+'.inst');}});
    let texB=0;const F=window.Forest;if(F&&F.stats){const s=F.stats();texB=s.maskBytes||0;}
    const imp=window.GFX&&GFX.stats?GFX.stats():{};
    return {calls,tris,geometries:r.info.memory.geometries,textures:r.info.memory.textures,bufAllKB:Math.round(all/1024),forestBufKB:Math.round(forest/1024),forestTexKB:Math.round(texB/1024)+(imp.impostor?349:0),parts:Object.fromEntries(Object.entries(fo).map(([k,v])=>[k,Math.round(v/1024)])),nearTrees:imp.nearTrees,forest:F&&F.stats?F.stats():null};});
  for(const v of VIEWN){await p.evaluate(([v])=>{const g=__g;const [c,l]=v;const yc=g.hAt(c[0],c[2]),yl=g.hAt(l[0],l[2]);g.P.x=c[0]+(l[0]-c[0])*0.02;g.P.z=c[2]+(l[2]-c[2])*0.02;
      window.__cam=[c[0],yc+c[1],c[2],l[0],yl+l[1],l[2]];g.t=g.dayIdx()*1440+12.6*60;},[VIEWS[v]]);
    await p.waitForTimeout(5000);
    console.log('MEASURE',JSON.stringify({forest:f,gfx,view:v,...await measure()}));
    if(process.env.SHOTS!=='0')await p.screenshot({path:`${OUT}/forest${f}_${gfx}_${v}.png`});}
  if(process.env.SEASONS&&f!=='0'){for(const s of ['spring','summer','autumn','winter']){await p.evaluate(s=>{document.body.dataset.season=s;},s);await p.waitForTimeout(4500);await p.screenshot({path:`${OUT}/forest${f}_${gfx}_${VIEWN[VIEWN.length-1]}_${s}.png`});}}
  if(errs.length)console.log('forest'+f,gfx,'errors',errs.slice(0,8));await p.close();}
await b.close();})();
