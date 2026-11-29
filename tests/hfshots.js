// Higgsfield 텍스처, 모델 확인 스크린샷: node tests/run.js tests/hfshots.js 출력폴더  (?tex=0 비교용 off 샷 포함)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const mode of ['on','off']){const p=await b.newPage({viewport:{width:1100,height:700}});p.on('console',m=>{if(/^gate/.test(m.text()))console.log(m.text())});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(URL+(mode==='off'?'?tex=0':''),{waitUntil:'commit'});await p.waitForFunction(()=>window.ASSETS&&ASSETS.ready&&(window.TEXTURES&&(TEXTURES.ready||location.search.includes('tex=0'))),null,{timeout:200000});
console.log(mode,JSON.stringify(await p.evaluate(()=>({t:window.TEXTURES&&TEXTURES.stats,glb:ASSETS.stats.glb}))));
await p.keyboard.press('Escape');await p.evaluate(()=>{for(const s of ['#side','#hud','.panel'])document.querySelectorAll(s).forEach(e=>e.style.display='none');});
await p.mouse.move(550,350);for(let i=0;i<4;i++){await p.mouse.wheel(0,-300);await p.waitForTimeout(60);}
const shot=async(n,fn)=>{await p.evaluate(fn);await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/hf_'+mode+'_'+n+'.png'});};
await shot('gate',()=>{const g=__g;g.setSpeed(1);g.t=13*60;const G=g.GATE;const a=ASSETS.gate.position;console.log('gate',a.x,a.z,g.P.x,g.P.z);g.P.x=a.x+25;g.P.z=a.z+12;if(g.P.obj)g.P.obj.position.set(g.P.x,g.hAt(g.P.x,g.P.z),g.P.z);});
await shot('lect',()=>{const g=__g;const f=g.LECTS[3];const d=g.NODES[f.door];const dx=d[0]-f.c[0],dz=d[1]-f.c[1],l=Math.hypot(dx,dz);g.P.x=d[0]+dx/l*14;g.P.z=d[1]+dz/l*14;});
await shot('road',()=>{const g=__g;const P=g.busPts[Math.floor(g.busPts.length*0.3)];g.P.x=P[0]+5;g.P.z=P[1];});
await shot('dorm',()=>{const g=__g;const f=g.DORMS[0];const d=g.NODES[f.door];const dx=d[0]-f.c[0],dz=d[1]-f.c[1],l=Math.hypot(dx,dz);g.P.x=d[0]+dx/l*14;g.P.z=d[1]+dz/l*14;});
if(mode==='on')await shot('night',()=>{const g=__g;g.t=21*60;});
await p.close();}
await b.close();})();
