// STADIUM_GFX=high node tests/run.js tests/stadium-ground.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const quality = process.env.STADIUM_GFX || "low";
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const viewport=quality==="low"?{width:390,height:844}:{width:1280,height:820};
    const page=await browser.newPage({viewport});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?gfx="+quality+"&server=off&role=student&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Roads?.ready&&window.Sports?.ready&&window.RealDetails?.ready,null,{timeout:150000});
    const report=await page.evaluate(()=>{
      const g=__g,site=Sports.sites.find(s=>s.id==="stadium");
      g.closeCard();g.setSpeed(1);g.P.x=-166;g.P.z=-354;g.P.mt=null;g.P.route=[];
      const field=site.static,land=[];
      g.scene.traverse(o=>{
        if(!o.isMesh)return;
        const geo=o.geometry;
        if(geo.type==="PlaneGeometry"&&geo.parameters.width>800&&geo.parameters.height>800)land.push(o);
        if(o.name==="roads-terrain"){
          const b=new THREE.Box3().setFromObject(o);
          if(b.max.x>=-170&&b.min.x<=25&&b.max.z>=-420&&b.min.z<=-215)land.push(o);
        }
      });
      const finish=SportsPads.stadiumSurface;
      const surfaces=new Map();
      for(const [type,colors] of Object.entries({
        court:[finish.court,finish.apron],track:[finish.track],grass:[finish.end,finish.turf,finish.stripe]
      }))for(const c of colors)surfaces.set(new THREE.Color(c).getHexString(),type);
      const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
      const colors=field.geometry.attributes.color,color=new THREE.Color();
      const hex=i=>color.setRGB(colors.getX(i),colors.getY(i),colors.getZ(i)).getHexString();
      const groundAt=(x,z)=>{
        ray.set(new THREE.Vector3(x,280,z),down);
        const hit=ray.intersectObjects(land,false)[0];
        if(!hit)throw new Error("No visible terrain at "+[x,z]);
        return hit.point.y;
      };
      function layers(x,z){
        const terrain=groundAt(x,z);
        const hit=ray.intersectObject(field,false).find(h=>h.face.normal.y>.7&&surfaces.has(hex(h.face.a)));
        return {terrain,top:hit?.point.y,type:hit&&surfaces.get(hex(hit.face.a))};
      }
      window.stadiumTestLayers=layers;
      const skin={court:{n:0,gap:0,foot:0},track:{n:0,gap:0,foot:0},grass:{n:0,gap:0,foot:0}};
      for(let x=-166;x<15;x+=4.7)for(let z=-419;z<-215;z+=4.7){
        const {top,terrain,type}=layers(x,z);
        if(!type)continue;
        const s=skin[type];s.n++;s.gap=Math.max(s.gap,Math.abs(top-terrain));
        s.foot=Math.max(s.foot,Math.abs(top-g.standingHeight(x,z)));
      }

      // Find the support base near each rim and the bottom face of each fence post along
      // each court perimeter. Both contacts should still agree after roads regrade the DEM.
      const fixture=field.geometry.attributes.position,hoops=[];
      for(const h of site.hoops){
        const wheels=new Map();
        for(let i=0;i<fixture.count;i++){
          const x=fixture.getX(i),z=fixture.getZ(i);
          if(Math.hypot(x-h.x,z-h.z)>4||hex(i)!=="394143")continue;
          const dx=x-h.x,dz=z-h.z,along=dx*h.fx+dz*h.fz;
          if(along>-.9)continue;
          const side=-dx*h.fz+dz*h.fx,key=(along< -2.675?"back":"front")+(side<0?"left":"right");
          const y=fixture.getY(i),prev=wheels.get(key);
          if(!prev||y<prev.y)wheels.set(key,{x,y,z});
        }
        if(wheels.size!==4)throw new Error("Missing basketball support wheels at "+[h.x,h.z]);
        for(const {x,y,z} of wheels.values()){
          const contact=layers(x,z);
          hoops.push(Math.abs(y-(contact.top??contact.terrain)));
        }
      }
      const normals=field.geometry.attributes.normal,panels=new Map(),soccerGoals=new Map();
      for(let i=0;i<fixture.count;i+=3){
        const c=hex(i);
        if((c!=="8b958b"&&c!=="f6f6f6")||normals.getY(i)>-.99)continue;
        const x=fixture.getX(i+2),z=fixture.getZ(i+2),y=fixture.getY(i+2);
        if([i,i+1].some(j=>Math.hypot(x-fixture.getX(j),z-fixture.getZ(j))>.14))continue;
        if(c==="f6f6f6"&&y>site.play.find(p=>p.kind==="soccer").F.y0+.1)continue;
        // The six/eight triangles in a circular end cap share a central vertex.
        const group=c==="8b958b"?panels:soccerGoals,key=x.toFixed(3)+","+z.toFixed(3);
        const prior=group.get(key);
        group.set(key,Math.max(prior||0,Math.abs(y-groundAt(x,z))));
      }
      return {skin,hoops,fencePoints:panels.size,fenceGap:Math.max(...panels.values()),
        goalPoints:soccerGoals.size,goalGap:Math.max(...soccerGoals.values())};
    });
    for(const [name,s] of Object.entries(report.skin)){
      assert.ok(s.n>40&&s.gap<.05&&s.foot<.05,name+" disconnected "+JSON.stringify(s));
    }
    assert.ok(report.hoops.length===16&&report.hoops.every(g=>g<.025),"Floating hoop bases "+report.hoops);
    assert.ok(report.fencePoints>=18&&report.fenceGap<.025,"Detached court fencing "+JSON.stringify(report));

    assert.ok(report.goalPoints>=4&&report.goalGap<.06,"Detached soccer goals "+JSON.stringify(report));

    // Walk normally from the western service road through the courts and track onto the pitch.
    async function walk(target){
      await page.evaluate(([x,z])=>__g.walkTo(x,z,null),target);
      await page.waitForFunction(([x,z])=>!__g.P.mt&&Math.hypot(__g.P.x-x,__g.P.z-z)<1.35,target,{timeout:20000});
      return await page.evaluate(()=>{
        const g=__g,{x,z}=g.P,h=stadiumTestLayers(x,z);
        return {x,z,type:h.type||"approach",footError:Math.abs(g.P.obj.position.y-(h.top??g.standingHeight(x,z)))};
      });
    }
    // Exit the court through the open southwest end, follow the outside of the
    // stadium to stairs 710/708 and pass through the middle of OSM gate w1469808347.
    const steps=[];
    for(const target of [[-155,-344],[-145,-330],[-156,-314],[-168,-307],[-177,-289],
      [-181.5,-268.9],[-177.1,-269.8],[-171.9,-270.7],[-160.6,-272.7],[-149,-273],
      [-135,-280],[-115,-291],[-96,-302],[-83,-306]]){
      steps.push(await walk(target));
    }
    assert.ok(steps[1].type==="court"&&steps[9].type==="track"&&steps.at(-1).type==="grass","Missed a playing surface "+JSON.stringify(steps));
    assert.ok(steps.every(s=>s.footError<.05),"Player walked below stadium "+JSON.stringify(steps));
    const landingSpread=await page.evaluate(()=>{
      const heights=Array.from({length:24},(_,i)=>__g.standingHeight(-171.9+11.3*i/23,-270.7-2*i/23));
      return Math.max(...heights)-Math.min(...heights);
    });
    assert.ok(landingSpread<.18,"West landing dips between the staircase and stadium: "+landingSpread);
    // Cast through an avatar-width strip in each actual gate. A decorative gate drawn
    // over the opening still permits movement, so arrival coordinates alone miss it.
    const gates=await page.evaluate(()=>{
      const details=__g.scene.getObjectByName("real-details"),obstructed=[];
      for(const [way,x,z,dx,dz] of [[707,-160.6,-272.7,11.3,-2],[817,-90.9,-388.6,12,9.5]]){
        const direction=new THREE.Vector3(dx,0,dz).normalize();
        for(const offset of [-.55,-.27,0,.27,.55])for(const height of [.7,1.15,1.5]){
          const start=new THREE.Vector3(x-direction.z*offset,__g.standingHeight(x,z)+height,z+direction.x*offset);
          start.addScaledVector(direction,-2);
          const ray=new THREE.Raycaster(start,direction,0,4);
          const hit=ray.intersectObject(details,true)[0];
          if(hit)obstructed.push([way,offset,height,hit.distance]);
        }
      }
      return obstructed;
    });
    assert.deepEqual(gates,[],"OSM fixtures obstruct the stadium gate "+JSON.stringify(gates));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({quality,...report,steps,landingSpread,gateRays:30}));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
