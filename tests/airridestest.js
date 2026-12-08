// 하늘 놀이(air-rides.js): 열기구 이륙, 고도별 바람, 마커, 착륙 후 내리기, 패러글라이더 활공과 착지
const assert=require("node:assert/strict");const {chromium}=require("playwright");const URL=process.argv[2],OUT=process.argv[3]||".";
(async()=>{const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});try{
 const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on("pageerror",e=>errs.push(e.message));
 await p.goto(URL+"?server=off&mode=single&role=student&gfx=low&tut=0",{waitUntil:"commit",timeout:120000});
 await p.waitForFunction(()=>window.__g&&window.Vehicles&&window.RPGX,null,{timeout:300000});
 // 쉬는 틈 모듈(idle-mods)이 느린 시험 렌더러에서 늦으면 직접 붙인다
 await p.waitForTimeout(8000);if(!await p.evaluate(()=>!!window.AirRides))await p.addScriptTag({url:"air-rides.js"});
 await p.waitForFunction(()=>window.AirRides&&window.AirRides.sites().balloon,null,{timeout:120000});
 await p.evaluate(()=>{window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();});
 const bal=await p.evaluate(()=>{const A=AirRides,S=A.sites();const P=__g.P;P.inside=null;P.x=S.balloon[0]+3;P.z=S.balloon[1];
   if(!A.begin("balloon"))return {err:"begin"};
   const y0=A.state().y;A.input.burn=true;for(let i=0;i<300;i++)A.step(1/30);A.input.burn=false;
   const s1=A.state();for(let i=0;i<120;i++)A.step(1/30);const s2=A.state();
   const w0=A.windAt(s2.x,s2.z,10),w2=A.windAt(s2.x,s2.z,200);
   A.dropMarker();const markers=A.state().markers;
   const early=A.tryLeave();
   A._land();for(let i=0;i<10;i++)A.step(1/30);const left=A.tryLeave();
   return {rise:s1.y-y0,drift:Math.hypot(s2.x-s1.x,s2.z-s1.z),wdiff:Math.hypot(w0[0]-w2[0],w0[1]-w2[1]),markers,early,left,riding:A.riding(),target:!!A.target()};});
 console.log("balloon",JSON.stringify(bal));
 assert.ok(bal.rise>5,"burner lifts");assert.ok(bal.drift>1,"wind drifts");assert.ok(bal.wdiff>1,"layers differ");
 assert.equal(bal.markers,2);assert.equal(bal.early,false);assert.equal(bal.left,true);assert.equal(bal.riding,false);
 // 날고 있는 모습 한 장
 await p.evaluate(()=>{AirRides.begin("balloon");AirRides.input.burn=true;for(let i=0;i<500;i++)AirRides.step(1/30);AirRides.input.burn=false;});
 await p.waitForTimeout(2500);await p.screenshot({path:OUT+"/air-balloon.jpg",quality:80});
 await p.evaluate(()=>{AirRides._land();AirRides.tryLeave();});
 const gl=await p.evaluate(()=>{const A=AirRides;if(!A.begin("glide"))return {err:"begin"};const s0=A.state();
   for(let i=0;i<150;i++)A.step(1/30);const s1=A.state();return {moved:Math.hypot(s1.x-s0.x,s1.z-s0.z),drop:s0.y-s1.y,riding:A.riding()};});
 console.log("glide",JSON.stringify(gl));
 assert.ok(gl.moved>30,"glides forward");
 await p.waitForTimeout(2500);await p.screenshot({path:OUT+"/air-glide.jpg",quality:80});
 const fin=await p.evaluate(()=>{let n=0;while(AirRides.riding()&&n++<30*600)AirRides.step(1/30);return {riding:AirRides.riding(),rec:AirRides.records()};});
 console.log("glide end",JSON.stringify(fin));assert.equal(fin.riding,false,"glide ends on touchdown");
 assert.deepEqual(errs.filter(e=>/AirRides|air-rides/.test(e)),[]);
 console.log("PASS: air rides");
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
