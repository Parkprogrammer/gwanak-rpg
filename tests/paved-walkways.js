// node tests/run.js tests/paved-walkways.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const quality=process.env.WALKWAY_GFX || "low";
    const viewport=quality==="low" ? {width:390,height:844} : {width:1280,height:850};
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const url = new URL(process.argv[2]);
    url.search = "server=off&tut=0&gfx="+quality;
    await page.goto(url.href, {waitUntil:"commit"});
    await page.waitForFunction(() => window.Roads?.root?.getObjectByName("roads-walkway-paving_stones"), null, {timeout:180000});
    const result = await page.evaluate(() => {
      const g = window.__g, bounds = g.D.bounds;
      const meshes = [], streets = [];
      Roads.root.traverse(o => {
        if (o.isMesh && o.name.startsWith("roads-walkway-")) meshes.push(o);
        if (o.isMesh && /^roads-(sidewalk|asphalt|plain)$/.test(o.name)) streets.push(o);
      });
      let min = Infinity, max = -Infinity, lowPoint, highPoint, samples = 0;
      for (const mesh of meshes) {
        const pos = mesh.geometry.getAttribute("position"), ix = mesh.geometry.index.array;
        for (let i=0; i<ix.length; i+=3) {
          const a=ix[i], b=ix[i+1], c=ix[i+2];
          const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3, z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
          if (x<bounds[0] || x>bounds[2] || z<bounds[1] || z>bounds[3]) continue;
          const clearance=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3-Roads.groundHeight(x,z);
          if(clearance<min){min=clearance; lowPoint=[x,z];}
          if(clearance>max){max=clearance; highPoint=[x,z];}
          samples++;
        }
      }
      // Probe the whole surveyed width, including raised terrain near 56 and the asphalt walk by 43.
      const probes=[];
      const ray=new THREE.Raycaster(), down=new THREE.Vector3(0,-1,0);
      for (const [id,segment,material] of [[248013966,2,"paving_stones"],[435329627,0,"asphalt"]]) {
        const entry=Object.entries(CampusRoadSurvey.ways).find(([,way]) => way.id===id);
        const road=g.D.r[entry[0]], a=road.p[segment], b=road.p[segment+1];
        const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz), width=CampusWalkways.width(road,entry[0]);
        const target=meshes.filter(m => m.name==="roads-walkway-"+material);
        for (const t of [.12,.5,.88]) for (const side of [-.44,0,.44]) {
          const x=a[0]+t*dx-side*width*dz/len, z=a[1]+t*dz+side*width*dx/len;
          const standing=g.standingHeight(x,z);
          ray.set(new THREE.Vector3(x,standing+10,z),down);
          const pathHit=ray.intersectObjects(target,false)[0];
          // At the end by 43 the path runs under the higher street pavement.
          const streetHit=ray.intersectObjects(streets,false)[0];
          probes.push(pathHit ? Math.max(pathHit.point.y,streetHit?.point.y ?? -Infinity)-standing : null);
        }
      }
      return {samples,min,max,lowPoint,highPoint,probes};
    });
    assert(result.samples>0 && result.min>=0 && result.max<.035, "Pavement crossed or bridged terrain "+JSON.stringify(result));
    assert(result.probes.every(h => h!==null && Math.abs(h)<.08), "Broken paving across a surveyed route "+JSON.stringify(result.probes));

    // Walk up the block-paved path by building 56 using the game's usual destination control.
    await page.evaluate(() => {
      const g=window.__g;
      g.P.x=19.8; g.P.z=475.7; g.setSpeed(4);
      g.walkTo(24.2,464.5,null);
    });
    await page.waitForFunction(() => Math.hypot(__g.P.x-24.2,__g.P.z-464.5)<1.4, null, {timeout:15000});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
