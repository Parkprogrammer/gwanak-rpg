// 공대 301, 302동(eng-towers.js) + 300동(b300.js) 점검: 준비, 통계(그리기 그룹, LOD), 사진과 같은 각도 두 장
// 사용: node tests/run.js tests/engtowerstest.js 출력폴더
//  eng_aerial.png  = 북북서 상공에서 남남동(관악산)을 내려다봄(사용자 항공 사진 각도: 앞 303, 왼쪽 아래 300, 가운데 301 탑, 오른쪽 뒤 302)
//  eng_302street.png = 302동 서쪽 길에서 동쪽을 올려다봄(사용자 길 사진 각도: 왼쪽 301 탑, 가운데 302 띠 동과 빨간 X, 오른쪽 302 큐브)
//  ENG_NIGHT=1 이면 밤 항공 한 장 더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});let errs=0;
p.on('pageerror',e=>{errs++;console.log('ERR',e.message);});p.on('console',m=>{if(/eng-towers|b300|Shader|WebGL/.test(m.text()))console.log('console',m.text());});
await p.goto(URL+'?server=off&tut=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.EngTowers&&EngTowers.ready&&window.B300&&B300.ready&&window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off),null,{timeout:900000});
await p.waitForTimeout(1200);
await p.keyboard.press('Escape');
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(0);const r=g.renderer,orig=r.render.bind(r);r.render=(s,c)=>{const k=window.__shotCam;if(k){c.position.copy(k.p);c.lookAt(k.t);if(k.fov&&c.fov!==k.fov){c.fov=k.fov;c.updateProjectionMatrix();}c.updateMatrixWorld();}orig(s,c);};
  for(const b of g.NAMED)if(b.labelS)b.labelS.material.opacity=0;});
const shots=[['eng_aerial',14,'air'],['eng_302street',14,'street']];if(process.env.ENG_NIGHT)shots.push(['eng_night',22,'air']);
for(const [name,hour,kind] of shots){
  await p.evaluate(([h,kind])=>{const g=__g;
    if(kind==='air'){window.__shotCam={p:new THREE.Vector3(-75,430,950),t:new THREE.Vector3(125,185,1345),fov:55};g.P.x=60;g.P.z=1180;}
    else{const x=86,z=1492;window.__shotCam={p:new THREE.Vector3(x,g.hAt(x,z)+1.7,z),t:new THREE.Vector3(128,g.hAt(x,z)+24,1462),fov:82};g.P.x=x-6;g.P.z=z;}
    g.t=Math.round(h*60);},[hour,kind]);
  await p.waitForTimeout(4500);await p.screenshot({path:OUT+'/'+name+'.png',timeout:180000});}
console.log('stats',JSON.stringify(await p.evaluate(()=>({eng:EngTowers.stats,b300:B300.stats,b301:__g.BYDONG.get('301').top,b302:__g.BYDONG.get('302').top,b300top:__g.BYDONG.get('300').top,bld:BUILDINGS.stats&&BUILDINGS.stats.fail}))));
console.log('errors',errs);await b.close();})();
