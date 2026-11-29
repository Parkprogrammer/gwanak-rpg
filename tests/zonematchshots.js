// 구역 사진 대조 스크린샷: node tests/run.js tests/zonematchshots.js 출력폴더
// 사진 목록과 각도는 project/docs/zone-photos.md. ZM=0 이면 ?zm=0(zone-match.js 끔)으로 찍어 전후 비교. ONLY=이름,이름
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const ONLY=process.env.ONLY?process.env.ONLY.split(','):null;
// [이름, 카메라 x,z,지면 위 높이, 목표 x,z,지면 위 높이]
const SHOTS=[
 ['jaha_n',   84,128,1.7,  108,168,4],
 ['jaha_s',  112,172,1.7,   82,136,4],
 ['jaha_air', 40,100,38,   100,160,0],
 ['soc16',    70,-110,1.7,  10,-185,8],
 ['biz58',   125,-300,1.7,  92,-386,8],
 ['ws223',   345,-372,1.7, 413,-388,8],
 ['sci28',   -66,438,1.7,  -66,481,6],
 ['sci_air',  20,300,70,  -120,430,0],
 ['agr200', -170,430,1.7, -221,481,8],
 ['edu',     300,250,1.7,  370,215,8],
 ['law72',    20,-60,1.7,   77,15,8],
 ['art74',   250,-50,45,  172,10,8],
 ['dorm3',   470,110,1.7,  560,90,10],
 ['dorm_air',470,-20,55,  590,100,10],
 ['glob915', 640,-250,65,  565,-375,10],
 ['budle',   415,320,1.7,  470,420,2],
 ['ds942',   790,-390,1.7, 850,-450,10],
];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/ZONE-MATCH|zone-match|Error/.test(m.text()))console.log('console',m.text().slice(0,300))});
await p.goto(URL+'?server=off'+(process.env.ZM==='0'?'&zm=0':''),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off)&&window.ZoneAssets&&ZoneAssets.ready,null,{timeout:300000});
await p.waitForFunction(()=>!window.ZoneMatch||ZoneMatch.ready,null,{timeout:120000}).catch(()=>console.log('ZoneMatch not ready'));
await p.waitForTimeout(4000);
console.log('ZM',JSON.stringify(await p.evaluate(()=>window.ZoneMatch&&ZoneMatch.stats)));
await p.keyboard.press('Escape');await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(0);const r=g.renderer,orig=r.render.bind(r);r.render=(s,c)=>{if(window.__shotCam){c.position.copy(window.__shotCam.p);c.lookAt(window.__shotCam.t);c.updateMatrixWorld();}orig(s,c);};
  for(const b of g.NAMED||[])if(b.labelS)b.labelS.material.opacity=0;});
for(const [name,px,pz,ph,tx,tz,th] of SHOTS){if(ONLY&&!ONLY.includes(name))continue;
  await p.evaluate(([px,pz,ph,tx,tz,th])=>{const g=__g;window.__shotCam={p:new THREE.Vector3(px,g.hAt(px,pz)+ph,pz),t:new THREE.Vector3(tx,g.hAt(tx,tz)+th,tz)};g.P.x=px;g.P.z=pz;g.t=13*60;},[px,pz,ph,tx,tz,th]);
  await p.waitForTimeout(3000);await p.screenshot({path:OUT+'/zm_'+(process.env.ZM==='0'?'off_':'')+name+'.png'});console.log('shot',name);}
await b.close();})();
