// 길가 파란 방향 안내판(details.js 5)을 가까이 찍고, 판 하나가 그리기 호출 2개인지 본다
// flock /tmp/pw.lock node tests/run.js tests/dirsignshot.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:900,height:600}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+'?server=off&tut=0&gfx=low',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready,null,{timeout:400000});await p.waitForTimeout(6000);await p.keyboard.press('Escape');
const r=await p.evaluate(()=>{const g=__g,sp=(ASSETS.spots||{}).dirsign||[];if(!sp.length)return {n:0};const [x,z]=sp[0];
  const grp=g.scene.children.find(c=>c.isGroup&&Math.abs(c.position.x-x)<0.01&&Math.abs(c.position.z-z)<0.01);let calls=0;if(grp)grp.traverse(o=>{if(o.isMesh)calls+=Array.isArray(o.material)?o.geometry.groups.length:1;});
  const st=document.createElement("style");st.textContent="body>*:not(canvas){visibility:hidden!important}";document.head.appendChild(st);g.setSpeed(0);const y=g.hAt(x,z);const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{if(c===g.camera){c.position.set(x+3.5,y+2.3,z+3.5);c.lookAt(x,y+2.45,z);c.updateMatrixWorld();}o(s,c);};g.P.x=x+8;g.P.z=z+8;
  return {n:sp.length,calls};});
await p.waitForTimeout(3000);await p.screenshot({path:OUT+'/dirsign.png'});
console.log(JSON.stringify(r));const pass=r.n>0&&r.calls<=2&&!errs.length;console.log(pass?'PASS':'FAIL','방향 안내판 그리기 호출',errs.slice(0,3).join(' | '));await b.close();process.exit(pass?0:1);})();
