// node tests/run.js tests/crossing-landings.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const args = process.env.CHROME_ANGLE ? ["--use-angle="+process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader","--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({args});
  try {
    const page = await browser.newPage({viewport:{width:1000,height:700}});
    await page.goto(process.argv[2]+"?server=off&gfx=low",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.Roads?.root?.getObjectByName("roads-walkway-paving_stones"));
    const result = await page.evaluate(()=>{
      const g=__g,ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
      const surfaces=[],markings=[];
      Roads.root.traverse(o=>{
        if(!o.isMesh)return;
        if(/^roads-(asphalt|sidewalk|plain|walkway-.*)$/.test(o.name))surfaces.push(o);
        if(o.name==="roads-plain")markings.push(o);
      });
      const hits=(x,z,meshes)=>{
        const floor=Roads.groundHeight(x,z);
        ray.set(new THREE.Vector3(x,floor+1,z),down);ray.far=1.008;
        return ray.intersectObjects(meshes,false);
      };
      // Follow the mapped route across every road, including both banks and any
      // intervening refuge. A 60 cm corridor must be supported inside the campus.
      const bounds=g.D.bounds,holes=[];let ways=0,samples=0,missing=0;
      for(const [i,road] of g.D.r.entries()){
        const tag=CampusRoadSurvey.ways[i];
        if(tag?.footway!=="crossing"||road.tu||(tag.bridge&&tag.bridge!=="no"))continue;
        ways++;
        for(let j=1;j<road.p.length;j++){
          const [ax,az]=road.p[j-1],[bx,bz]=road.p[j],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
          if(!len)continue;
          const n=Math.ceil(len/.65);
          for(let k=0;k<n;k++)for(const offset of [-.30,.30]){
            const t=(k+.5)/n,x=ax+t*dx-offset*dz/len,z=az+t*dz+offset*dx/len;
            if(x<=bounds[0]||x>=bounds[2]||z<=bounds[1]||z>=bounds[3])continue;
            samples++;
            if(!hits(x,z,surfaces).length){
              missing++;if(holes.length<6)holes.push({way:tag.id,x,z});
            }
          }
        }
      }
      // Two marked legs meet at right angles at this junction. Count painted
      // surfaces, so an underlying asphalt slab cannot hide an overlapping stripe.
      const layers=[[-999.7331,-936.0887],[-1000.5458,-936.0395]].map(([x,z])=>
        hits(x,z,markings).filter(h=>{
          const c=h.object.geometry.attributes.color;
          return c.getX(h.face.a)>.85&&c.getY(h.face.a)>.85&&c.getZ(h.face.a)>.8;
        }).length);
      return {ways,samples,missing,holes,layers};
    });
    console.log(JSON.stringify(result));
    assert.ok(result.ways>100 && result.samples>3000);
    assert.deepEqual(result.holes,[]);
    assert.deepEqual(result.layers,[1,1],"zebra stripes must not overprint the neighbouring crossing");
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
