// node tests/run.js tests/engineering-falls.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const quality = process.env.FALLS_GFX || "low";
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const page = await browser.newPage({viewport:{width:1100,height:830}});
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?gfx="+quality+"&server=off&role=student&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.__rpg?.started&&window.Landmarks?.ready&&window.ZoneEng?.ready&&window.Roads?.ready,
      null,{timeout:150000});
    await page.evaluate(()=>{
      const g=window.__g;
      g.closeCard();g.setSpeed(1);
      g.P.x=168;g.P.z=935;g.P.mt=null;g.P.route=[];
      g.t=(Date.UTC(2026,7,3)-Date.UTC(2026,2,2))/60000+720;
      window.Tour?.setSeason("summer");
    });

    await page.waitForFunction(()=>window.EngineeringFalls&&__g.scene.getObjectByName("lm-fall-wall"),null,{timeout:90000});

    const states=[];
    for(const rain of [false,true]){
      await page.evaluate(rain=>{
        document.body.classList.toggle("mind-rain",rain);
        dispatchEvent(new CustomEvent("gwanak:weather",{detail:{rain,heavy:rain,weather:rain?"비":"맑음"}}));
      },rain);
      // Landmark weather and LOD are updated by their ordinary game timers.
      await page.waitForTimeout(1600);
      states.push(await page.evaluate(()=>{
        const g=window.__g,ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
        const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
        const layers=name=>{
          const out=[];g.scene.getObjectByName(name)?.traverse(o=>{if(o.isMesh&&visible(o))out.push(o);});return out;
        };
        const water=layers("lm-fall-pool"),stream=layers("lm-fall-stream"),depths=[],floorErrors=[];
        // Terrain picking returns hits for the refined basin through the original ground object.
        const ground=g.scene.getObjectByName("engineering-falls-ground").parent;
        // Sample the visible water across the entire basin, including the footprints of the old dividing walls.
        for(let x=144;x<=198;x+=2)for(let z=910;z<=925;z+=2){
          ray.set(new THREE.Vector3(x,300,z),down);
          const h=ray.intersectObjects(water,false)[0];
          if(!h)continue;
          const bed=ray.intersectObject(ground,false)[0];
          // The rectangular water triangles extend behind the stonework and below the bank.
          if(!bed||bed.point.y>h.point.y+.02||EngineeringFalls.deckHeight?.(x,z)!=null)continue;
          const feet=g.standingHeight(x,z);
          depths.push(h.point.y-feet);
          floorErrors.push(Math.abs(bed.point.y-feet));
        }
        const deck=layers("lm-fall-deck"),deckErrors=[];
        for(const t of [.071,.203,.419,.683,.913]){
          const x=167.2+(186.1-167.2)*t,z=928.45+(931.0-928.45)*t;
          ray.set(new THREE.Vector3(x,300,z),down);
          const hit=ray.intersectObjects(deck,false)[0];
          deckErrors.push(hit?Math.abs(hit.point.y-g.standingHeight(x,z)):null);
        }
        const streamBounds=new THREE.Box3().setFromObject(g.scene.getObjectByName("lm-fall-stream"));
        return {pool:water.length,stream:stream.length,streamWidth:streamBounds.max.z-streamBounds.min.z,samples:depths.length,deckErrors,
          min:Math.min(...depths),max:Math.max(...depths),floorError:Math.max(...floorErrors),oldSheet:!!g.scene.getObjectByName("zeng-fall")};
      }));
    }
    for(const s of states){
      assert.ok(s.pool>0&&s.stream>0&&!s.oldSheet,"Missing pool, waterfall, or duplicate waterfall "+JSON.stringify(s));
      assert.ok(s.deckErrors.every(e=>e!=null&&e<.035),"Deck disconnected from its walking surface: "+s.deckErrors);
      assert.ok(s.samples>=30&&s.min>=-.10&&s.max<=.85&&s.floorError<.035,"Water and actual player foot height diverge "+JSON.stringify(s));
    }

    assert.ok(states[1].streamWidth>2*states[0].streamWidth,"Rain must visibly widen the stream");

    // Tap from the southern bank into the pool, cross it, then leave on the gentle bank.
    const walk=[];
    for(const [x,z] of [[168,919],[179,917],[183,934]]){
      await page.evaluate(([x,z])=>__g.walkTo(x,z,null),[x,z]);
      await page.waitForFunction(([x,z])=>Math.hypot(__g.P.x-x,__g.P.z-z)<1.35,[x,z],{timeout:15000});
      walk.push(await page.evaluate(()=>{
        const g=__g,ray=new THREE.Raycaster(new THREE.Vector3(g.P.x,300,g.P.z),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(g.scene.getObjectByName("lm-fall-pool"),true)[0];
        return {foot:g.P.obj.position.y,standing:g.standingHeight(g.P.x,g.P.z),depth:hit?hit.point.y-g.P.obj.position.y:null};
      }));
    }
    assert.ok(walk.slice(0,2).every(p=>p.depth!=null&&p.depth>=-.10&&p.depth<=.85),"Character submerged on entering pool "+JSON.stringify(walk));
    assert.equal(walk[2].depth,null,"Character could not get back onto the bank");
    const faceDirections=await page.evaluate(()=>{
      const x=198.63,z=914.2;
      return [[.1,0],[-.1,0],[0,.1]].map(([dx,dz])=>EngineeringFalls.crossesFace(x,z,x+dx,z+dz));
    });
    assert.deepEqual(faceDirections,[true,false,false],"An avatar on the toe must be able to back away or walk alongside it");

    // The movement helper adds an uphill correction after the core walk step. Drive its
    // real frame hook with a 5 cm step ending exactly 1 cm before the toe (x=198.63).
    const assist=await page.evaluate(()=>{
      const g=__g,P=g.P,z=914.2;
      P.mt=null;P.mtB=null;P.route=[];P.z=z;
      return [198.53,198.62].map(x=>{
        P.x=190;g.HK("frame",1/60,1/6); // reset the helper's previous position
        P.x=x-.05;g.HK("frame",1/60,1/6);
        P.x=x;g.HK("frame",1/60,1/6);
        return P.x-x;
      });
    });
    assert.ok(assist[0]>.010&&assist[1]<.010,"Slope assistance crossed the wall: "+JSON.stringify(assist));

    // Approach the central cliff downhill, where uphill speed limits cannot mask a missed collision.
    await page.evaluate(()=>{
      const g=__g;g.P.x=204.5;g.P.z=914.2;g.P.mt=null;g.P.route=[];
      g.walkTo(196,914.2,null);
    });
    await page.waitForFunction(()=>!__g.P.mt,null,{timeout:10000});
    const stoppedX=await page.evaluate(()=>__g.P.x);
    assert.ok(stoppedX>=201.29&&stoppedX<=202,"Walked through the waterfall cliff: "+stoppedX);

    await page.evaluate(()=>{const g=__g;g.P.x=196;g.P.z=914.2;g.P.mt=null;g.P.route=[];g.walkTo(204.5,914.2,null);});
    await page.waitForFunction(()=>!__g.P.mt,null,{timeout:10000});
    const toeX=await page.evaluate(()=>__g.P.x);
    assert.ok(toeX>=198&&toeX<=198.64,"Walked into the granite face from the pond: "+toeX);

    // Walk from the shallow west end to dry ground and back through the outlet.
    await page.evaluate(()=>{const g=__g;g.P.x=147;g.P.z=915;g.P.mt=null;g.P.route=[];});
    for(const x of [136,147]){
      await page.evaluate(x=>__g.walkTo(x,915,null),x);
      await page.waitForFunction(x=>Math.hypot(__g.P.x-x,__g.P.z-915)<1.35,x,{timeout:10000});
    }
    await page.evaluate(()=>Tour.setSeason("winter"));
    const iceError=await page.evaluate(()=>{
      const g=__g,x=168,z=917,ray=new THREE.Raycaster(new THREE.Vector3(x,300,z),new THREE.Vector3(0,-1,0));
      const ice=ray.intersectObject(g.scene.getObjectByName("lm-fall-pool"),true)[0];
      return Math.abs(ice.point.y-g.standingHeight(x,z));
    });
    assert.ok(iceError<.035,"Winter walking height missed the ice: "+iceError);
    await page.evaluate(()=>Tour.setSeason("summer"));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({quality,states,walk,assist,stoppedX,toeX,iceError}));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
