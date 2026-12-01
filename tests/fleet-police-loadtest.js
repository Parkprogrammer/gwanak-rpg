// A first theft can happen before the patrol art exists, including during a failed transfer.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    let requests=0,release,secondReceived;
    const retry=new Promise(resolve=>{secondReceived=resolve;});
    const gate=new Promise(resolve=>{release=resolve;});
    await page.route("**/fleet-police-model.js*",async route=>{
      if(++requests===1)return route.abort("failed");
      secondReceived();await gate;return route.fallback();
    });
    await page.goto(process.argv[2]+"?role=student&server=off&tut=0&gfx=low",{waitUntil:"commit"});
    await page.waitForFunction(()=>document.querySelector("#loading")?.hidden&&window.__rpg?.started&&window.Roads?.ready&&window.ASSETS?.traffic?.length&&document.querySelector("#vh-btn"),null,{timeout:150000});
    assert.equal(requests,0,"The patrol exterior was fetched before a patrol existed");
    const first=await page.evaluate(()=>{
      const g=__g;GameMenu.hideTitle?.();GameMenu.close();g.closeCard();g.setSpeed(1);
      let taken=false;
      for(const [i,t] of ASSETS.traffic.entries()){
        if(!t.o.visible||t.taken||t.o.name==="cybercab")continue;
        const car=CampusCars.resolve("t:"+i);if(car.lease)continue;
        const door=t.o.localToWorld(FleetModels.entry(t.o,0).clone());
        g.P.x=door.x;g.P.z=door.z;g.P.inside=null;g.P.mt=null;
        if(Vehicles.nearby()?.id===car.id&&Vehicles.toggleNearby()&&Vehicles.driving()){taken=true;break;}
      }
      const patrol=g.scene.getObjectByName("patrol-car");
      if(!patrol||!taken)return false;
      // A concurrent network replica uses the same cold create path as the local pursuit.
      const other=FleetModels.create("ioniq5police"),park=FleetModels.parked("ioniq5police").geometry;
      const door=other.getObjectByName("door-1"),lamp=other.getObjectByName("patrol-blue");
      FleetModels.door(other,1,.64);FleetModels.occupant(other,1,true);Vehicles.paintCondition(other,25);
      lamp.visible=true;
      window.checkPatrolUpgrade=()=>{
        const detail=FleetModels.create("ioniq5police"),person=other.getObjectByName("occupant-1");
        const good=!!patrol.getObjectByName("patrol-print")&&other.getObjectByName("door-1")===door&&
          other.getObjectByName("patrol-blue")===lamp&&lamp.visible&&door.rotation.y>.6&&
          !!door.getObjectByName("patrol-print")&&person?.visible&&other.userData.conditionHP===25&&
          other.getObjectByName("body").geometry!==detail.getObjectByName("body").geometry&&
          FleetModels.parkedGeometry("ioniq5police")===park;
        Vehicles.paintCondition(other,100);
        return good&&other.getObjectByName("body").geometry===detail.getObjectByName("body").geometry;
      };
      return !window.FleetPoliceModel&&patrol.userData.seats.length===5&&!!patrol.getObjectByName("patrol-red");
    });
    assert(first,"The first theft failed to dispatch a usable patrol");
    await Promise.race([retry,new Promise((_,reject)=>setTimeout(()=>reject(Error("No asset retry")),12000).unref())]);
    assert.equal(requests,2,"Expected one shared retry for the live models and parked geometry");
    release();
    await page.waitForFunction(()=>!!__g.scene.getObjectByName("patrol-car")?.getObjectByName("patrol-print"),null,{timeout:12000});
    assert(await page.evaluate(()=>checkPatrolUpgrade()),"The high-detail upgrade lost live vehicle state");
    assert.deepEqual(errors,[]);
    console.log("PASS cold dispatch, shared fetch retry, door, beacon, riders, damage and parking geometry");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
