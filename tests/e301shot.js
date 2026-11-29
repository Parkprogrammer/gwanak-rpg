// 301동 정면 다시 그림 점검(eng-towers.js): 사진 각도 두 장 + 통계
// 사용: node tests/run.js tests/e301shot.js 출력폴더
//  e301_front.png = 300동 원형 건물 옆 광장에서 남쪽 정면(사용자 정면 사진 각도: 포디움, 아치 볼트, 뒤 남청 탑)
//  e301_air.png   = 북쪽 위에서 남쪽으로 내려다봄(사용자 게임 스크린샷 각도: 오른쪽 아래 303, 오른쪽 길, 계단길)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:700}});let errs=0;
p.on('pageerror',e=>{errs++;console.log('ERR',e.message);});p.on('console',m=>{if(/eng-towers|Shader|WebGL/.test(m.text()))console.log('console',m.text());});
await p.goto(URL+'?server=off&tut=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.EngTowers&&EngTowers.ready&&window.B300&&B300.ready,null,{timeout:600000}).catch(async e=>{console.log("WAIT",await p.evaluate(()=>JSON.stringify({g:!!window.__g,eng:window.EngTowers&&[EngTowers.ready,EngTowers.error],b300:window.B300&&B300.ready})));throw e;});
await p.waitForTimeout(6000);await p.keyboard.press('Escape');
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(0);const r=g.renderer,orig=r.render.bind(r);r.render=(s,c)=>{const k=window.__shotCam;if(k){c.position.copy(k.p);c.lookAt(k.t);if(k.fov&&c.fov!==k.fov){c.fov=k.fov;c.updateProjectionMatrix();}c.updateMatrixWorld();}orig(s,c);};
  for(const b of g.NAMED)if(b.labelS)b.labelS.material.opacity=0;});
const shots=[['e301_front','front'],['e301_air','air']];if(process.env.E301_DBG)shots.push(['e301_dbg','dbg']);if(process.env.E301_NIGHT)shots.push(['e301_night','front']);
for(const [name,kind] of shots){
  await p.evaluate(([kind,name])=>{const g=__g;
    if(kind==='front'){const x=124,z=1252,y=((window.Roads&&Roads.groundHeight)?Roads.groundHeight(x,z):g.hAt(x,z))+1.7;window.__shotCam={p:new THREE.Vector3(x,y,z),t:new THREE.Vector3(126.5,y+15,1300),fov:72};g.P.x=x;g.P.z=z-3;}
    else if(kind==='dbg'){window.__shotCam={p:new THREE.Vector3(160,215,1300),t:new THREE.Vector3(127,225,1384),fov:60};g.P.x=150;g.P.z=1290;}
    else{window.__shotCam={p:new THREE.Vector3(128,240,1185),t:new THREE.Vector3(112,168,1318),fov:60};g.P.x=110;g.P.z=1230;}
    g.t=Math.round((name==='e301_night'?22:kind==='front'?9:14)*60);},[kind,name]);
  await p.waitForTimeout(4500);await p.screenshot({path:OUT+'/'+name+'.png'});}
console.log('stats',JSON.stringify(await p.evaluate(()=>({eng:EngTowers.stats,site:EngTowers.site,flat:EngTowers.flat,cleared:EngTowers.cleared,b301:__g.BYDONG.get('301').top,
  plaza:[__g.hAt(126,1271),EngTowers.surf301&&EngTowers.surf301(126,1271)],lift:window.Roads&&Roads.lift(126,1271)}))));
console.log('errors',errs);await b.close();})();
