// 계절별 숲, 잔디 색 한눈에: flock /tmp/pw.lock node tests/run.js tests/seasonshots.js 출력폴더
// SEASONS=summer,autumn,winter VIEWS=edge,budle,garden GFX=low. 파일 sea_<계절>_<시점>.png
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const env=(k,d)=>(process.env[k]||d).split(',').filter(Boolean);
const SEAS=env('SEASONS','summer,autumn,winter'),VIEWN=env('VIEWS','edge,budle,garden'),GFX=process.env.GFX||'low';
// 화소 평균은 PNG 에서 따로 잰다(캔버스는 preserveDrawingBuffer 가 꺼져 있어 읽으면 0)
const VIEWS={edge:[[-196,2.4,318],[-330,10,370]],budle:[[455,5,655],[400,2,330]],garden:[[-265,30,-10],[-265,0,60]],
  lake:[[-294,30,555],[-325,0,470]],mountain:[[-100,120,-200],[500,60,1900]]};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  await p.goto(URL+'?server=off&wild=off&tut=0&gfx='+GFX,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.GFX||GFX.ready||GFX.off),null,{timeout:400000});
  await p.keyboard.press('Escape');await p.waitForTimeout(6000);
  await p.evaluate(()=>{const g=__g;const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);g.setSpeed(0);
    try{dispatchEvent(new CustomEvent('gwanak:weather',{detail:{weather:'맑음',rain:false,heavy:false}}));}catch(_){}
    const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
    for(const x of g.NAMED||[])if(x.labelS)x.labelS.material.opacity=0;});
  for(const s of SEAS){await p.evaluate(s=>{if(window.Tour&&Tour.setSeason)Tour.setSeason(s);else document.body.dataset.season=s;},s);
    await p.waitForTimeout(+(process.env.SEA_WAIT||4000)); // details 2초, landmarks 3초 주기가 새 계절 색을 칠할 때까지(14회차: 4.5초 안 사진에 이전 계절 색)
    for(const v of VIEWN){await p.evaluate(([v])=>{const g=__g;const [c,l]=v;const gh=(x,z)=>(window.Roads&&Roads.groundHeight)?Roads.groundHeight(x,z):g.hAt(x,z);
        g.P.x=c[0]+(l[0]-c[0])*0.3;g.P.z=c[2]+(l[2]-c[2])*0.3;window.__cam=[c[0],gh(c[0],c[2])+c[1],c[2],l[0],gh(l[0],l[2])+l[1],l[2]];g.t=g.dayIdx()*1440+13*60;},[VIEWS[v]]);
      await p.waitForTimeout(4500);const f=`${OUT}/sea_${s}_${v}.png`;await p.screenshot({path:f});
      console.log(s,v,f);}}
  console.log('errors',errs.length,errs.slice(0,3).join(' | '));await b.close();})();
