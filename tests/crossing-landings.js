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
    await page.waitForFunction(()=>window.Roads?.root?.getObjectByName("roads-walkway-paving_stones") && window.RealDetails?.stats?.counts?.["점자블록"]>0);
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
      const bounds=g.D.bounds,holes=[],unreachable=[];let ways=0,samples=0,missing=0;
      for(const [i,road] of g.D.r.entries()){
        const tag=CampusRoadSurvey.ways[i];
        if(tag?.footway!=="crossing"||road.tu||(tag.bridge&&tag.bridge!=="no"))continue;
        ways++;
        const a=g.nearestNode(...road.p[0]),b=g.nearestNode(...road.p.at(-1));
        if(a<0||b<0||a===b||!g.astar(a,b,false))unreachable.push(tag.id);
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
      // Read the physical 30 cm tiles back from the existing sign-atlas chunks.
      const tiles=[],chunks=[...RealDetails.chunks.values()].filter(c=>c.f);
      // Mobile releases the backing canvas after the atlas reaches the GPU.
      const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2);
      camera.position.z=1;
      const probe=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:chunks[0].f.material.map,toneMapped:false}));
      scene.add(probe);
      const size=256,target=new THREE.WebGLRenderTarget(size,size),pixels=new Uint8Array(size*size*4);
      const previous=g.renderer.getRenderTarget();
      g.renderer.setRenderTarget(target);
      g.renderer.render(scene,camera);
      g.renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
      g.renderer.setRenderTarget(previous);
      target.dispose();probe.geometry.dispose();probe.material.dispose();
      for(const chunk of chunks){
        const {position:p,uv}=chunk.f.geometry.attributes;
        for(let i=0;i<p.count;i+=3){
          const ax=p.getX(i),az=p.getZ(i),bx=p.getX(i+1),bz=p.getZ(i+1),cx=p.getX(i+2),cz=p.getZ(i+2);
          const area=Math.abs((bx-ax)*(cz-az)-(cx-ax)*(bz-az));
          if(Math.abs(area-.09)>.0001)continue;
          const u=(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/3,v=(uv.getY(i)+uv.getY(i+1)+uv.getY(i+2))/3;
          const k=4*(Math.floor(v*size)*size+Math.floor(u*size));
          if(pixels[k]>pixels[k+2]+40&&pixels[k+1]>pixels[k+2]+35)tiles.push([(ax+bx+cx)/3,(az+bz+cz)/3]);
        }
      }
      const missingPads=[];
      for(const cw of Roads.crossings().filter(c=>c.tactile)){
        for(const [bx,bz] of cw.banks){
          const dx=bx-cw.x,dz=bz-cw.z,dist=Math.hypot(dx,dz);
          if(!tiles.some(([x,z])=>{
            const along=((x-bx)*dx+(z-bz)*dz)/dist,side=Math.abs((x-bx)*dz-(z-bz)*dx)/dist;
            return along>.1&&along<4.1&&side<cw.width/2;
          }))missingPads.push([cw.id||cw.site,bx,bz]);
        }
      }
      // The wide zebra by building 32 reaches the brick pedestrian court.
      const courtSides=[-1.45,1.45].map(d=>hits(-146.9+d*.18,598.79+d*.984,surfaces)
        .some(h=>h.object.name.startsWith("roads-walkway-")||h.object.name==="roads-sidewalk"));
      const engineering=Roads.crossings().find(c=>c.site==="301");
      const [tx,tz]=engineering.dir;
      const at301=(x,z)=>{
        const h=hits(x,z,surfaces)[0];
        if(h?.object.name!=="roads-plain")return "asphalt";
        const c=h.object.geometry.attributes.color,a=h.face.a;
        if(c.getX(a)>.85&&c.getY(a)>.8&&c.getZ(a)>.8)return "white";
        return c.getX(a)>.85&&c.getZ(a)<.3?"yellow":"other";
      };
      // The banks describe the photographed skew. Compare both ranks of paint
      // at the same lateral distance from the centre of the raised crossing.
      const [left,right]=engineering.banks,dx=right[0]-left[0],dz=right[1]-left[1],width=-tz*dx+tx*dz;
      const pairs=[];
      for(let offset=-2.5;offset<=2.5;offset+=.5){
        const x=engineering.x+offset*dx/width,z=engineering.z+offset*dz/width;
        pairs.push([at301(x+tx,z+tz),at301(x-tx,z-tz)]);
      }
      const alternate=pairs.filter(([a,b])=>a!==b&&(a==="white"||b==="white")).length;
      const strip=[1342.8,1346].map(z=>Roads.vehH(86.6,z)-Roads.groundHeight(86.6,z));
      return {ways,samples,missing,holes,unreachable,layers,missingPads,courtSides,alternate,strip};
    });
    console.log(JSON.stringify(result));
    assert.ok(result.ways>100 && result.samples>3000);
    assert.deepEqual(result.holes,[]);
    assert.deepEqual(result.unreachable,[]);
    assert.deepEqual(result.missingPads,[]);
    assert.deepEqual(result.courtSides,[true,true]);
    assert.equal(result.alternate,11,"301 has two offset ranks of white bars");
    assert.ok(result.strip[0]<.06&&result.strip[1]>.11,"301 zebra and south hump have an asphalt gap");
    assert.deepEqual(result.layers,[1,1],"zebra stripes must not overprint the neighbouring crossing");
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
