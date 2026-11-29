// 에셋 시각 확인: 정문, 역할별 사람, 버스 스크린샷 + 오류 수집
const {chromium}=require('playwright');const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'||m.text().includes('ASSETS'))errs.push(m.type()+': '+m.text().slice(0,200))});
await p.goto(URL,{waitUntil:'domcontentloaded',timeout:+(process.env.BOOT_TIMEOUT||240000)});await p.waitForFunction(()=>window.ASSETS&&ASSETS.ready,null,{timeout:120000});
await p.keyboard.press('e');
console.log(JSON.stringify(await p.evaluate(()=>ASSETS.stats)));
const shot=async(name,fn,arg)=>{await p.evaluate(fn,arg);await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/'+name+'.png'});};
await shot('gate',()=>{const g=__g;g.P.x=g.GATE[0]+30;g.P.z=g.GATE[1]+25;});
await shot('people',()=>{const g=__g;g.setSpeed(0);const kinds=["fresh","senior","grad","prof","club","staff","admin","tour","hiker"];const x=g.GATE[0]+40,z=g.GATE[1]+40;g.P.x=x;g.P.z=z;
 kinds.forEach((k,i)=>{const m=ASSETS.makePerson(k);m.position.set(x+(i-4)*1.3,g.hAt(x,z-4),z-4);g.scene.add(m);});});
await shot('bus',()=>{const g=__g;g.setSpeed(1);const b=g.buses[0];g.P.x=b.x+8;g.P.z=b.z+8;});
const fps=await p.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();(function f(){n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r(n/3);})();}));
console.log('fps(swiftshader)',fps.toFixed(1));
const mv=await p.evaluate(async()=>{const g=__g;g.setSpeed(1);g.t=10*60;const a=ASSETS.traffic.map(t=>t.o.position.clone()),h=ASSETS.hikers.map(k=>k.o.position.clone());await new Promise(r=>setTimeout(r,2500));
 return {car:ASSETS.traffic.filter((t,i)=>t.o.position.distanceTo(a[i])>1).length,hik:ASSETS.hikers.filter((k,i)=>k.o.position.distanceTo(h[i])>0.3).length,hv:ASSETS.hikers[0].o.visible};});
console.log((mv.car>=5&&mv.hik>=5&&mv.hv)?'PASS':'FAIL','차량, 등산객 이동',JSON.stringify(mv));
await shot('hikers',()=>{const k=ASSETS.hikers[2];__g.P.x=k.o.position.x+6;__g.P.z=k.o.position.z+6;});
await shot('car',()=>{const t=ASSETS.traffic[1];__g.setSpeed(0);__g.P.x=t.o.position.x+5;__g.P.z=t.o.position.z+5;});
console.log(JSON.stringify(await p.evaluate(()=>({k:ASSETS.stats.kenney,c:ASSETS.construction,cr:/Kenney/.test(document.getElementById('credits')?.textContent||'')}))));
await shot('trail',()=>{const g=__g;const P=g.busPts[g.busPts.length-3];g.P.x=P[0]+10;g.P.z=P[1];});
await shot('construction',()=>{const g=__g;const c=ASSETS.construction[0];if(c){g.P.x=c[0]+6;g.P.z=c[1]+6;}});
await shot('gatelights',()=>{const g=__g;g.P.x=g.GATE[0];g.P.z=g.GATE[1];});
// 깨알 디테일
await p.waitForFunction(()=>ASSETS.details,null,{timeout:20000}).catch(()=>{});
const det=await p.evaluate(()=>ASSETS.details||null);console.log((det&&det.pigeon>0&&det.kick>0&&det.parasol>0)?'PASS':'FAIL','DETAILS',JSON.stringify(det));
await shot('queue',()=>{const g=__g;g.setSpeed(1);g.t=8*60+40;const s=g.STOPS[0];g.P.x=s.c[0]+8;g.P.z=s.c[1]+10;});
await shot('plaza',()=>{const g=__g;const f=g.SU||g.FOODS[0];const d=g.NODES[f.door];g.P.x=d[0]+3;g.P.z=d[1]+3;});
await shot('cat',()=>{const c=__g.CATS[0];__g.P.x=c.x+3;__g.P.z=c.z+3;});
console.log(errs.join('\n'));await b.close();})();
// 2차: 차량, 등산객이 움직이는지
