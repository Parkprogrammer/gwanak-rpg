// Exercise the real local exit, avatar animation and Vitals using repeatable dashboard speeds.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:900,height:650}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?role=student&server=off&gfx=low&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Roads?.ready&&window.VehicleEntry?.bail&&window.Vitals&&document.querySelector("#loading")?.hidden);
    const rows=await page.evaluate(()=>{
      const g=__g,P=g.P,results=[];
      GameMenu.hideTitle();GameMenu.close();g.closeCard();g.setSpeed(1);
      P.x=g.GATE[0]+10;P.z=g.GATE[1]+15;
      Balance.pass(()=>{P.pay=2500000;});Vehicles.buy("ray");Vitals.grace=0;
      for(const kmh of [0,12,13,26,27,50,-80,99,100]){
        P.x=g.GATE[0]+10;P.z=g.GATE[1]+15;
        if(!Vehicles.summon("ray"))throw Error("Could not mount at "+kmh);
        VehicleEntry.step(1);
        Vitals.hp=Vitals.max;
        const hp=Vitals.hp,D=Vehicles._D,yaw=D.yaw,mesh=D.mesh,start=mesh.position.clone();
        D.v=kmh/1.2;
        Vehicles.toggleNearby();
        if(Vehicles.riding())throw Error("Door blocked at "+kmh);
        const initialHP=Vitals.hp,landingX=P.x,landingZ=P.z;
        let lastHP=initialHP,hits=0,roll=0,tilt=0,locked=false,speed=Math.abs(kmh)/1.2;
        for(let i=0;i<340;i++){
          RPG.frame(.04);
          const park=Vehicles.state().park;
          if(!park||Math.hypot(mesh.position.x-park.x,mesh.position.z-park.z)>.001)throw Error("Parking position differs from car mesh");
          if(Math.abs(park.v)>speed+.001)throw Error("Driverless car accelerated");
          speed=Math.abs(park.v);
          const actor=g.scene.getObjectByName("vehicle-bail-actor");
          if(actor){
            roll=Math.max(roll,Math.abs(actor.rotation.x));
            tilt=Math.max(tilt,Math.abs(actor.rotation.z));
            if(i===2)locked=!Vehicles.summon("ray");
          }
          if(Vitals.hp<lastHP)hits++;
          lastHP=Vitals.hp;
          if(i>=5&&!speed&&!VehicleEntry.pulling(P.obj))break;
        }
        const along=(P.x-landingX)*Math.sin(yaw)+(P.z-landingZ)*Math.cos(yaw);
        const carAlong=(mesh.position.x-start.x)*Math.sin(yaw)+(mesh.position.z-start.z)*Math.cos(yaw);
        results.push({kmh,hp,initialHP,end:Vitals.hp,hits,roll,tilt,locked,along,carAlong,speed,
          released:!VehicleEntry.pulling(P.obj),fainted:Vitals.fainting()});
      }
      return results;
    });
    for(const row of rows){
      const {kmh,hp,initialHP,end,hits,roll,tilt,locked,along,carAlong,speed,released,fainted}=row;
      const v=Math.abs(kmh);
      assert.equal(speed,0,"vehicle eventually stops");
      if(v)assert.ok(carAlong*Math.sign(kmh)>.3,"vehicle rolls in its original direction at "+kmh);
      else assert.equal(carAlong,0);
      const damage=v<=12?0:v>=100?hp:Math.max(1,Math.min(hp-1,Math.round(hp*((v-12)/88)**2)));
      assert.equal(initialHP,hp,"HP stays unchanged before touchdown at "+kmh);
      assert.equal(end,hp-damage,"HP after landing at "+kmh);
      assert.equal(hits,Number(v>12),"single impact at "+kmh);
      assert.ok(released,"exit releases the actor at "+kmh);
      assert.equal(fainted,v>=100);
      if(v>12)assert.ok(locked,"cannot remount during the fall");
      if(v>=27&&v<100){
        assert.ok(roll>4.5,"visible forward rotation at "+kmh);
        assert.ok(along*Math.sign(kmh)>.3,"travels with the vehicle at "+kmh);
      }else if(v===100)assert.ok(tilt>1,"visible collapse at zero HP");
      else assert.ok(roll<1,"no full roll at low speed");
    }
    assert.deepEqual(errors,[]);
    console.log("PASS dashboard speed, single touchdown hit, forward and reverse rolls, safe exits and fatal fall",rows.map(r=>[r.kmh,r.hp-r.end]));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
