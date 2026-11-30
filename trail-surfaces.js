/* The 10 m land-cover grid cannot resolve the width of a footpath at walking distance.
   Drape each unpaved OSM centreline over the same ground surface the player stands on. */
(function () {
  "use strict";
  const roads = window.Roads;
  if (!roads || roads.off) return;
  function build() {
    const owners=[window.Trails,window.Garden].filter(Boolean);
    if(owners.some(owner=>!owner.ready&&!owner.off&&!owner.error)){
      setTimeout(build,250);return;
    }
    // Both campus landscapers cut their paths at existing OSM vertices. Skip
    // their exact segments, keeping the continuation at either end of a course.
    function segmentKey(a,b) {
      const from=a.join(","),to=b.join(",");
      return from<to?from+";"+to:to+";"+from;
    }
    const owned=new Set();
    for(const owner of owners)for(const line of owner.paths||[])
      for(let i=1;i<line.length;i++)owned.add(segmentKey(line[i-1],line[i]));
    const g = window.__g, T = window.THREE, walks = window.CampusWalkways;
    if (!g || !walks) return;
    const [xmin, zmin, xmax, zmax] = g.D.bounds;
    const chunks = new Map();
    const material = new T.MeshLambertMaterial({
      color: 0xa58c6c, transparent: true, depthWrite: false, polygonOffset: true,
      polygonOffsetFactor: -2, polygonOffsetUnits: -2, alphaTest: 0.015
    });
    // A ragged transition within the outer few cm avoids two perfectly straight kerbs of soil.
    material.onBeforeCompile = shader => {
      shader.vertexShader = "attribute float verge; varying float vVerge;\n" + shader.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvVerge=verge;");
      shader.fragmentShader = "varying float vVerge;\n" + shader.fragmentShader
        .replace("#include <alphatest_fragment>", `
#ifdef USE_MAP
        float grain = dot(sampledDiffuseColor.rgb,vec3(.299,.587,.114));
        diffuseColor.a *= 1.0-smoothstep(.76,.99,abs(vVerge)+.04-clamp(grain,.04,.45)*.18);
#endif
        #include <alphatest_fragment>`);
    };
    const texture = new T.TextureLoader().load("terrain/trail-ground.jpg", () => {
      material.map=texture;material.color.set(0xffffff);material.needsUpdate=true;
    });
    texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=Math.min(8,g.renderer.capabilities.getMaxAnisotropy());

    function section(x,z,nx,nz,half,travel) {
      return [-1,0,1].map(sign => {
        const ripple=1+.035*Math.sin(x*2.7+z*1.4+sign);
        const px=x+sign*half*nx*ripple,pz=z+sign*half*nz*ripple;
        return [px,roads.groundHeight(px,pz)+.035,pz,sign*half/3.2,travel/3.2,sign];
      });
    }
    function strip(prev,next) {
      const [x,,z]=next[1];
      if(x<xmin||x>xmax||z<zmin||z>zmax)return;
      const key=Math.floor(x/175)+","+Math.floor(z/175);
      if(!chunks.has(key))chunks.set(key,{pos:[],uv:[],verge:[],indices:[]});
      const batch=chunks.get(key),offset=batch.verge.length;
      for(const row of [prev,next])for(const [px,py,pz,u,v,edge] of row){
        batch.pos.push(px,py,pz);batch.uv.push(u,v);batch.verge.push(edge);
      }
      batch.indices.push(offset,offset+1,offset+3,offset+1,offset+4,offset+3,
                         offset+1,offset+2,offset+4,offset+2,offset+5,offset+4);
    }
    for(const [i,road] of g.D.r.entries()){
      if(!walks.isDirtTrail(road,i))continue;
      const pts=road.p.filter((p,j,a)=>!j||Math.hypot(p[0]-a[j-1][0],p[1]-a[j-1][1])>.05);
      if(pts.length<2)continue;
      const normals=pts.slice(1).map(([x,z],j)=>{
        const dx=x-pts[j][0],dz=z-pts[j][1],len=Math.hypot(dx,dz);
        return [-dz/len,dx/len];
      });
      const joins=pts.map((_,j)=>{
        const a=normals[Math.max(0,j-1)],b=normals[Math.min(j,normals.length-1)];
        const denom=Math.max(.6,1+a[0]*b[0]+a[1]*b[1]);
        return [(a[0]+b[0])/denom,(a[1]+b[1])/denom];
      });
      const half=walks.width(road,i)*.5;
      let travel=(i%11)*.73,previous=section(...pts[0],...joins[0],half,travel);
      for(let j=1;j<pts.length;j++){
        const [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z,len=Math.hypot(dx,dz);
        if(owned.has(segmentKey(pts[j-1],pts[j]))){
          travel+=len;previous=section(...pts[j],...joins[j],half,travel);continue;
        }
        const n=Math.ceil(len/1.6),from=joins[j-1],to=joins[j];
        for(let k=1;k<=n;k++){
          const t=k/n,px=x+t*dx,pz=z+t*dz;
          const next=section(px,pz,from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]),half,travel+len*t);
          strip(previous,next);previous=next;
        }
        travel+=len;
      }
    }
    const group=new T.Group();group.name="campus-unpaved-trails";
    for(const batch of chunks.values()){
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(batch.pos,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(batch.uv,2));
      geo.setAttribute("verge",new T.Float32BufferAttribute(batch.verge,1));
      geo.setIndex(batch.indices);geo.computeVertexNormals();geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;group.add(mesh);
    }
    g.scene.add(group);
  }
  const start=()=>roads.whenReady(build);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
