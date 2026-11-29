// 깨알 디테일 근접 스크린샷: node tests/run.js tests/detailshots.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1100,height:700}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.ASSETS&&ASSETS.details,null,{timeout:150000});await p.keyboard.press('Escape');
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel'])document.querySelectorAll(s).forEach(e=>e.style.display='none');});
await p.mouse.move(550,350);for(let i=0;i<12;i++){await p.mouse.wheel(0,-400);await p.waitForTimeout(60);}
const shot=async(n,fn)=>{await p.evaluate(fn);await p.waitForTimeout(1800);await p.screenshot({path:OUT+'/d_'+n+'.png'});};
await shot('food',()=>{const g=__g;g.setSpeed(1);g.t=12*60;const f=g.FOODS[0];const d=g.NODES[f.door];const dx=d[0]-f.c[0],dz=d[1]-f.c[1],l=Math.hypot(dx,dz);g.P.x=d[0]+dx/l*9;g.P.z=d[1]+dz/l*9;});
await shot('lect',()=>{const g=__g;const f=g.LECTS[3];const d=g.NODES[f.door];const dx=d[0]-f.c[0],dz=d[1]-f.c[1],l=Math.hypot(dx,dz);g.P.x=d[0]+dx/l*6;g.P.z=d[1]+dz/l*6;});
await shot('road',()=>{const g=__g;const P=g.busPts[Math.floor(g.busPts.length*0.3)];g.P.x=P[0]+5;g.P.z=P[1];});
await shot('queue',()=>{const g=__g;g.t=8*60+40;const s=g.STOPS[0];g.P.x=s.c[0]+3;g.P.z=s.c[1]+3;});
await b.close();})();
