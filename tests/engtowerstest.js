// 공대 301, 302동(eng-towers.js) 점검: 준비, 통계(그리기 그룹, LOD), 사진과 비슷한 항공 각도 한 장
// 사용: node tests/run.js tests/engtowerstest.js 출력폴더   (ENG_NIGHT=1 이면 밤 한 장 더)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});let errs=0;
p.on('pageerror',e=>{errs++;console.log('ERR',e.message);});p.on('console',m=>{if(/eng-towers|Shader|WebGL/.test(m.text()))console.log('console',m.text());});
await p.goto(URL+'?server=off&tut=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.EngTowers&&EngTowers.ready&&window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off),null,{timeout:240000});
await p.waitForTimeout(1200);
await p.keyboard.press('Escape');
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(0);const r=g.renderer,orig=r.render.bind(r);r.render=(s,c)=>{if(window.__shotCam){c.position.copy(window.__shotCam.p);c.lookAt(window.__shotCam.t);c.updateMatrixWorld();}orig(s,c);};
  for(const b of g.NAMED)if(b.labelS)b.labelS.material.opacity=0;});
const shots=[['eng_aerial',14]];if(process.env.ENG_NIGHT)shots.push(['eng_night',22]);
for(const [name,hour] of shots){
  await p.evaluate(h=>{const g=__g;// 서북서 상공에서 동쪽(관악산)을 내려다봄: 사용자 사진과 비슷한 각도
    window.__shotCam={p:new THREE.Vector3(-210,385,1225),t:new THREE.Vector3(135,225,1450)};g.P.x=-60;g.P.z=1330;g.t=Math.round(h*60);},hour);
  await p.waitForTimeout(3500);await p.screenshot({path:OUT+'/'+name+'.png'});}
console.log('stats',JSON.stringify(await p.evaluate(()=>Object.assign({},EngTowers.stats,{b301:__g.BYDONG.get('301').top,b302:__g.BYDONG.get('302').top,bld:BUILDINGS.stats&&BUILDINGS.stats.fail}))));
console.log('errors',errs);await b.close();})();
