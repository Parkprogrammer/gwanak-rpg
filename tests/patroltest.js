// Run with node tests/run.js tests/patroltest.js
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:820,height:520}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",e=>{if(e.text().startsWith("Vehicles frame"))errors.push(e.text());});
    await page.goto(process.argv[2]+"?role=student&server=off&tut=0&gfx=low",{waitUntil:"commit"});
    await page.waitForFunction(()=>document.querySelector("#loading")?.hidden&&window.__rpg?.started&&window.Vitals&&window.Roads?.ready&&window.ASSETS?.traffic?.length&&document.querySelector("#vh-btn"),null,{timeout:150000});
    const pursuit=await page.evaluate(()=>{
      const g=__g;GameMenu.hideTitle?.();GameMenu.close();g.closeCard();g.setSpeed(1);
      // Stand by a real traffic driver and take their seat through the normal E interaction.
      function takeCivilian(){
        for(const [i,t] of ASSETS.traffic.entries()){
          if(!t.o.visible||t.taken||t.o.name==="cybercab")continue;
          const c=CampusCars.resolve("t:"+i);if(c.lease)continue;
          const door=t.o.localToWorld(FleetModels.entry(t.o,0).clone());
          g.P.x=door.x;g.P.z=door.z;g.P.inside=null;g.P.mt=null;g.closeCard();
          if(Vehicles.nearby()?.id===c.id&&Vehicles.toggleNearby()&&Vehicles.driving())return c;
        }
        throw Error("Could not enter a campus traffic car");
      }
      window.takeCivilian=takeCivilian;takeCivilian();
      const patrol=[...CampusCars.candidates(g.P.x,g.P.z,200)].find(c=>c.source==="patrol");
      if(!patrol)throw Error("Traffic theft did not dispatch a police car");
      const start={x:patrol.x,z:patrol.z},target={x:g.P.x,z:g.P.z};
      // Step the real pursuit, independently of this headless browser's render rate.
      for(let i=0;i<24;i++)FleetTransit.update(.05,target,true,1,{on:true,moving:true});
      const driven=Math.hypot(patrol.x-start.x,patrol.z-start.z),road=Roads.isRoad(patrol.x,patrol.z);
      for(let i=0;i<220&&patrol.npcDriver;i++)FleetTransit.update(.05,target,true,1,{on:true,moving:false});
      const disembarked=!!FleetTransit.officerOf(patrol.id)&&!patrol.npcDriver;
      for(let i=0;i<150&&!patrol.npcDriver;i++)FleetTransit.update(.05,target,true,1,{on:true,moving:true});
      const reentered=patrol.npcDriver;
      // Stop at the driver's door and take the actual patrol body while its officer is still inside.
      Vehicles.dismount(true);
      for(let i=0;i<40;i++)VehicleEntry.step(.05);
      const door=patrol.mesh.localToWorld(FleetModels.entry(patrol.mesh,0).clone());
      g.P.x=door.x;g.P.z=door.z;g.closeCard();
      const id=Vehicles.nearby()?.id,took=Vehicles.toggleNearby(),v=Vehicles._D;
      const exact=took&&v.id==="ioniq5police"&&v.mesh===patrol.mesh;
      const backup=FleetTransit.status(),stars=Vehicles.wanted().level;
      Vehicles.dismount(true);for(let i=0;i<40;i++)VehicleEntry.step(.05);
      const parked=CampusCars.resolve(patrol.id),point=parked.lease?.mesh.position.clone();
      if(!point)throw Error("Stolen cruiser did not park");
      g.enterBuilding(g.LIB);
      for(let i=0;i<85;i++)RPG.frame(.1,0);
      const searching=Vehicles.wanted().searching;
      for(let i=0;i<185;i++)RPG.frame(.1,0);
      const safe=Vehicles.wanted().level===0,kept=parked.lease.mesh.parent===g.scene&&parked.lease.mesh.position.distanceTo(point)<.01;
      g.exitBuilding();g.closeCard();
      return {driven,road,disembarked,reentered,id,patrol:patrol.id,exact,backup,stars,searching,safe,kept};
    });
    assert(pursuit.driven>2&&pursuit.road&&pursuit.disembarked&&pursuit.reentered,JSON.stringify(pursuit));
    assert.equal(pursuit.id,pursuit.patrol,JSON.stringify(pursuit));
    assert(pursuit.exact&&pursuit.backup.cars>=1&&pursuit.stars>=2,JSON.stringify(pursuit));
    assert(pursuit.searching&&pursuit.safe&&pursuit.kept,JSON.stringify(pursuit));
    await page.waitForFunction(()=>!!window.FleetIntercept);
    const exhausted=await page.evaluate(()=>{
      const g=__g;takeCivilian();Vehicles.dismount(true);for(let i=0;i<40;i++)VehicleEntry.step(.05);
      const patrol=[...CampusCars.candidates(g.P.x,g.P.z,200)].find(c=>c.source==="patrol");
      if(!patrol)throw Error("No second response");
      const target={x:g.P.x,z:g.P.z};
      for(let i=0;i<320&&!FleetTransit.officerOf(patrol.id);i++)FleetTransit.update(.05,target,true,1,{on:false,moving:false});
      const cop=FleetTransit.officerOf(patrol.id);if(!cop)throw Error("Officer never reached last known location");
      g.P.x=cop.position.x+.28;g.P.z=cop.position.z;Vitals.hp=1;
      for(let i=0;i<16&&!Vitals.fainting();i++)RPG.frame(.1,0);
      RPG.frame(.1,0);
      return {fainted:Vitals.fainting(),overlay:document.querySelector("#vt-faint")?.hidden===false,level:Vehicles.wanted().level};
    });
    assert(exhausted.fainted&&exhausted.overlay&&exhausted.level===0,JSON.stringify(exhausted));
    assert.deepEqual(errors,[]);
    console.log("PASS road pursuit, officer exit and return, first police-car theft, backup, search, escape, retained body and overwork",pursuit,exhausted);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
