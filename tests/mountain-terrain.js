// node tests/run.js tests/mountain-terrain.js
const {chromium}=require("playwright");
const assert=require("node:assert/strict");

(async()=>{
  const args=process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser=await chromium.launch({args});
  try{
    const page=await browser.newPage({viewport:{width:960,height:700}});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(process.argv[2]+"?server=off&gfx=low",{waitUntil:"domcontentloaded",timeout:120000});
    await page.waitForFunction(()=>window.MountainTrailArt?.stats&&window.Roads?.ready&&window.Garden?.ready&&window.Trails?.ready&&window.Jaunam?.ready&&window.RPG?._?.HIKE?.length&&window.RPGX?._peak&&window.__g?.scene.getObjectByName("campus-unpaved-trails"),null,{timeout:180000});
    const result=await page.evaluate(()=>{
      const g=window.__g, terrain=window.MountainTerrain;
      const [west,north,east,south]=g.D.bounds;
      const outside=(x,z)=>x<west||x>east||z<north||z>south;
      const ray=new THREE.Raycaster(),ground=terrain.mesh;
      ground.updateMatrixWorld(true);
      let samples=0,surfaceError=0,seamError=0;
      const points=g.D.hiking.nodes.filter(([x,z])=>outside(x,z));
      for(let i=0;i<points.length;i+=Math.max(1,Math.floor(points.length/32))){
        const [x,z]=points[i];
        ray.set(new THREE.Vector3(x,1000,z),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(ground,false)[0];
        if(!hit)throw Error("Missing mountain surface at "+points[i]);
        surfaceError=Math.max(surfaceError,Math.abs(hit.point.y-g.hAt(x,z)));
        samples++;
      }
      function checkSeam(x,z,dx,dz){
        seamError=Math.max(seamError,Math.abs(Roads.groundHeight(x+dx,z+dz)-terrain.heightAt(x-dx,z-dz)));
      }
      for(let z=north+.5;z<south;z+=3){checkSeam(west,z,.02,0);checkSeam(east,z,-.02,0);}
      for(let x=west+.5;x<east;x+=3){checkSeam(x,north,0,.02);checkSeam(x,south,0,-.02);}
      // Shoot through both the trail and the terrain where the old strips disappeared.
      const trailRoot=g.scene.getObjectByName("gwanak-mountain-trails"),clearances={};
      for(const [name,x,z] of [["hiking-soil",245.088,2143.098],["hiking-soil",1194.596,1824.396],["hiking-stone",1189.529,1974.818],["hiking-granite",1169.790,1849.309]]){
        MountainTrailArt.update(x,z);
        const surfaces=trailRoot.children.filter(tile=>tile.visible).flatMap(tile=>tile.getObjectsByProperty("name",name));
        ray.set(new THREE.Vector3(x,1000,z),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObjects(surfaces,false)[0];
        if(!hit)throw Error("Missing trail at "+[name,x,z]);
        clearances[[name,x,z].join(" ")]=hit.point.y-terrain.heightAt(x,z);
      }
      const count=name=>g.scene.getObjectsByProperty("name",name).length;
      const landmarks=["jaunam","gwanaksan-summit-landmarks","yeonjudae-eungjinjeon","gwanak-weather-radar","yeonjudae-summit-marker","gwanak-mountain-streams"];
      const peak=Peak._ext.topPt().c,stamp=RPG._.HIKE.find(s=>s.id==="top").c;
      return {samples,surfaceError,seamError,clearances,peak,stamp,errors:[Garden.error,Trails.error,Jaunam.error].filter(Boolean),
        landmarks:Object.fromEntries(landmarks.map(name=>[name,count(name)])),courses:Trails.courses.map(c=>c.id)};
    });
    assert(result.samples>=32&&result.surfaceError<.02,"Mountain surface "+JSON.stringify(result));
    assert(result.seamError<.2,"Campus edge "+result.seamError);
    for(const [name,clearance] of Object.entries(result.clearances))assert(clearance>=-.02&&clearance<1,name+" clearance "+clearance);
    assert.deepEqual(result.courses,["A","B","C"]);
    for(const [name,count] of Object.entries(result.landmarks))assert.equal(count,1,name);
    assert.deepEqual(result.stamp,[931.3,1739.3]);
    assert.deepEqual(result.peak,[931.3,1754.3]);
    assert.deepEqual(result.errors,[]);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(result,null,2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
