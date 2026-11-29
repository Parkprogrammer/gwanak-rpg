// 300동 유회진 학술정보관(b300.js) 점검: 준비, 통계, 북서쪽 길 눈높이 한 장. 사용: node tests/run.js tests/b300test.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});let errs=0;p.on('pageerror',e=>{errs++;console.log('ERR',e.message);});
await p.goto(URL+'?server=off&tut=0',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.B300&&B300.ready&&window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off),null,{timeout:240000});
await p.keyboard.press('Escape');
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(0);g.t=13*60;const x=100,z=1265;g.P.x=x;g.P.z=z;const r=g.renderer,o=r.render.bind(r);
  r.render=(s,c)=>{c.position.set(x,g.hAt(x,z)+1.7,z);c.lookAt(152,g.hAt(x,z)+14,1220);c.updateMatrixWorld();o(s,c);};});
await p.waitForTimeout(5000);await p.screenshot({path:OUT+'/b300_street.png'});
console.log('stats',JSON.stringify(await p.evaluate(()=>B300.stats)));console.log('errors',errs);await b.close();})();
