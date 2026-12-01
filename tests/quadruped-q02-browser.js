const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});try{
 const p=await browser.newPage({viewport:{width:960,height:720}});
 await p.goto(process.argv[2]+"?rpg=1&server=off&mode=single&role=student&gfx=low&tut=0",{waitUntil:"commit",timeout:120000});
 await p.waitForFunction(()=>window.Vehicles?.CAT?.quadruped&&window.RPGSave?.ext?.vehicles&&window.Roads?.ready&&document.getElementById("loading").hidden,null,{timeout:300000});
 const result=await p.evaluate(()=>{
   if(!RPG._.R.started)RPG._.startRole("grad");
   window.GameMenu?.hideTitle?.();window.GameMenu?.close?.();__g.closeCard();
   const save=RPGSave.collect();save.ext.vehicles={v:2,sel:"quadruped",roverReward:true,own:{quadruped:{at:1,km:3,paid:420000,hp:84},rover:{at:1,km:1,paid:0,hp:100}}};
   localStorage.setItem("gwanak.rpg.v2.1",JSON.stringify(save));
   if(!RPGSave.load("1"))throw Error("garage restore");
   const a=Vehicles.sharedModel({model:"quadruped"}),b=Vehicles.sharedModel({model:"quadruped"}),q=a.userData.quad;
   Vehicles.sharedPlace(a,{model:"quadruped",x:__g.P.x,z:__g.P.z,yaw:0,v:2});
   Vehicles.sharedPlace(a,{model:"quadruped",x:__g.P.x+.3,z:__g.P.z,yaw:0,v:2});
   const moving=q.legs.some(l=>l.hip.rotation.x!==0),independent=b.userData.quad.legs.every(l=>l.hip.rotation.x===0);
   Vehicles.sharedPillion(a,{model:"quadruped",driver:"someone",passengers:[],v:2});const occupied=q.seat.visible;
   Vehicles.sharedPillion(a,{model:"quadruped",driver:null,passengers:[],v:0});const idle=!q.seat.visible&&q.legs.every(l=>l.hip.rotation.x===0);
   const restored=RPGSave.collect().ext.vehicles;
   __g.closeCard();__g.P.inside=null;__g.P.x=__g.GATE[0]+10;__g.P.z=__g.GATE[1]+15;
   return {legs:q.legs.length,moving,independent,occupied,idle,km:restored.own.quadruped.km,hp:restored.own.quadruped.hp,reward:restored.roverReward};
 });
 assert.deepEqual(result,{legs:4,moving:true,independent:true,occupied:true,idle:true,km:3,hp:84,reward:true});
 await p.keyboard.press("v");await p.waitForFunction(()=>Vehicles.driving()&&Vehicles.state().id==="quadruped",null,{timeout:15000});
 assert.equal(await p.evaluate(()=>Vehicles.netCode()),8);
 await p.keyboard.press("v");await p.waitForFunction(()=>!Vehicles.riding(),null,{timeout:15000});
 console.log("PASS: real Q-02 mesh, gait, independent instances, garage and mount/dismount");
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
