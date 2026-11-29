// CC0 에셋 라이브러리(asset-lib.js) 확인: node tests/run.js tests/assetlibtest.js 출력폴더
// library.json 전부 get() 되는지, 꾸미기 자리, 그리기 호출/메모리 변화, 스크린샷 alib_bikes.png, alib_fest.png
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/AssetLib|Error/.test(m.text()))errs.push(m.text().slice(0,300));});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&window.AssetLib&&AssetLib.scene&&AssetLib.scene.sites.length,null,{timeout:240000});
await p.keyboard.press('Escape');await p.waitForTimeout(1500);
const info=()=>p.evaluate(()=>{const r=__g.renderer;r.info.autoReset=true;r.render(__g.scene,__g.camera);return {calls:r.info.render.calls,tris:r.info.render.triangles,geos:r.info.memory.geometries,tex:r.info.memory.textures,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};});
console.log('sites',await p.evaluate(()=>JSON.stringify(AssetLib.scene.sites)));
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g,r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
const go=async(kind,dist,h)=>p.evaluate(([kind,dist,h])=>{const s=AssetLib.scene.sites.find(x=>x.kind===kind);if(!s)return null;const g=__g;g.P.x=s.x+dist;g.P.z=s.z+dist;const y=g.hAt(s.x,s.z);window.__cam=[s.x+dist,y+h,s.z+dist,s.x,y+0.8,s.z];return s;},[kind,dist,h]);
await go('bikes',300,40);await p.waitForTimeout(2500);const before=await info();
await go('bikes',7,3.5);await p.waitForTimeout(6000);const afterB=await info();await p.screenshot({path:OUT+'/alib_bikes.png'});
await go('festival',11,5);await p.waitForTimeout(6000);const afterF=await info();await p.screenshot({path:OUT+'/alib_fest.png'});
const all=await p.evaluate(async()=>{const L=await AssetLib.list();const bad=[];for(const e of L){try{await AssetLib.get(e.id);}catch(x){bad.push(e.id+':'+x);}}return {n:L.length,bad,stats:AssetLib.stats};});
const afterAll=await info();
console.log(JSON.stringify({before,afterB,afterF,afterAll,all},null,0));console.log('errors',JSON.stringify(errs.slice(0,8)));
await b.close();})().catch(e=>{console.error(e);process.exit(1);});
