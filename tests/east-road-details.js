// node tests/run.js tests/east-road-details.js
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const args=process.env.CHROME_ANGLE?["--use-angle="+process.env.CHROME_ANGLE]:["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser=await chromium.launch({args});
  try{
    const page=await browser.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?server=off&gfx="+(process.env.GFX_TIER||"low")+"&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.EastRoadDetails?.ready&&window.CampusWalkways?.surfacesReady,null,{timeout:180000});
    const result=await page.evaluate(()=>{
      const d=EastRoadDetails,root=Roads.root,ray=new THREE.Raycaster(),meshes=[];
      __g.scene.updateMatrixWorld(true);root.traverse(m=>{if(m.isMesh)meshes.push(m);});
      const surfaces=[[700,-195,"asphalt"],[708.4,-162.2,"asphalt"],[590.8,-377,"paving_stones"],
        [707.8,-445,"asphalt"],[-175.9,471,"concrete:lanes"],[365.9,-291,"concrete:lanes"]];
      const hits=(x,z,name)=>{
        ray.set(new THREE.Vector3(x,400,z),new THREE.Vector3(0,-1,0));
        return ray.intersectObjects(meshes.filter(m=>m.name===name),false).map(h=>h.point.y);
      };
      const pavement=surfaces.map(([x,z,kind])=>({
        x,z,kind,cleared:Roads.blocked(x,z,0),heights:hits(x,z,"roads-walkway-"+kind).map(h=>h-Roads.groundHeight(x,z))
      }));
      const medianErrors=[[918,622.55,134.76],[903,611.9,111.8]].map(([id,x,z])=>{
        const lawn=hits(x,z,"roads-east-"+id+"-median")[0];
        return Math.abs(lawn-Roads.surfaceH(x,z));
      });
      // Both one-way centrelines, the northern driveway and the southern
      // crossing stay at pavement level on either side of the 903 garden.
      const access=[[609.15,112],[614.65,112],[605.45,98.1],[615.95,123.65]];
      const clearAccess=access.every(([x,z])=>!d.medianAt(x,z)&&!hits(x,z,"roads-east-903-median").length);
      const f=d.welfare,rv=[];
      for(const s of [9.47,10.56,11.58,12.66,13.14])for(const t of [.58,.99,1.51]){
        const x=f.a[0]+f.u[0]*s+f.n[0]*t,z=f.a[1]+f.u[1]*s+f.n[1]*t;
        const deck=hits(x,z,"roads-east-920-ramp")[0],feet=Roads.surfaceH(x,z);
        rv.push({deck,feet,error:deck===undefined?null:Math.abs(deck-feet)});
      }
      const stripes=[[368.15,-296.94],[705.84,-452.0]];
      return {pavement,rv,medianErrors,clearAccess,landscaped:[[707.3,-166.0],[707.5,-158.7],[586.6,-377.5]].map(p=>d.contains(...p)),
        boarding:[[502.97,132.14],[599.57,-340.60]].map(pt=>hits(...pt,"roads-east-boarding-text").length),
        paint:stripes.map(([x,z])=>hits(x,z,"roads-east-markings").length),
        fixtures:__g.scene.getObjectsByProperty("name","east-pedestrian-fixtures").reduce((a,m)=>a+m.count,0)};
    });
    console.log(JSON.stringify(result,null,2));
    assert.deepEqual(errors,[]);
    for(const p of result.pavement)assert(p.cleared&&p.heights.some(h=>h>=-.008&&h<.05),"Missing paved approach "+JSON.stringify(p));
    assert(result.medianErrors.every(e=>e<.012)&&result.clearAccess,"Residence island heights and access lanes");
    assert(result.landscaped.every(v=>!v),"An adjacent lawn was paved");
    assert(result.rv.every(r=>r.error!==null&&r.error<.012),"Ramp and walking heights differ");
    assert(result.boarding.every(n=>n>0)&&result.paint.every(n=>n>0)&&result.fixtures>16,"Missing street details");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
