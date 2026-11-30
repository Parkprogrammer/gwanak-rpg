/* Map pedestrian surfaces at their surveyed widths on the ground the player stands on. */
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
    function pathFrame(points) {
      const pts=points.filter((p,j,a)=>!j||Math.hypot(p[0]-a[j-1][0],p[1]-a[j-1][1])>.05);
      if(pts.length<2)return null;
      const normals=pts.slice(1).map(([x,z],j)=>{
        const dx=x-pts[j][0],dz=z-pts[j][1],len=Math.hypot(dx,dz);
        return [-dz/len,dx/len];
      });
      const joins=pts.map((_,j)=>{
        const a=normals[Math.max(0,j-1)],b=normals[Math.min(j,normals.length-1)];
        const denom=Math.max(.6,1+a[0]*b[0]+a[1]*b[1]);
        return [(a[0]+b[0])/denom,(a[1]+b[1])/denom];
      });
      return {pts,joins};
    }
    const paved=[];
    for(const [i,road] of g.D.r.entries()){
      const surface=walks.pavedSurface(road,i);
      if(!surface&&!walks.isDirtTrail(road,i))continue;
      const frame=pathFrame(road.p);
      if(!frame)continue;
      const {pts,joins}=frame;
      if(surface){
        paved.push({pts,joins,surface,width:walks.width(road,i)});
        continue;
      }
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

    for(const surface of ["paving_stones","asphalt"]){
      roads.addWalkwayMesh(surface,batch=>{
        const ends=new Map(),tile=2;
        function vertex(x,z,u,v,lift){
          const height=roads.groundHeight;
          const nx=height(x-.5,z)-height(x+.5,z),nz=height(x,z-.5)-height(x,z+.5);
          const n=Math.hypot(nx,1,nz);
          return batch.v(x,height(x,z)+lift,z,nx/n,1/n,nz/n,u/tile,v/tile,1,1,1);
        }
        for(const way of paved){
          if(way.surface!==surface)continue;
          const {pts,joins,width}=way,half=width/2;
          let travel=0;
          for(let j=1;j<pts.length;j++){
            const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
            const outside=Math.max(a[0],b[0])+width<xmin||Math.min(a[0],b[0])-width>xmax||
              Math.max(a[1],b[1])+width<zmin||Math.min(a[1],b[1])-width>zmax;
            if(!outside&&!owned.has(segmentKey(a,b))){
              const sections=Math.ceil(len/5);
              let previous=null;
              for(let k=0;k<=sections;k++){
                const t=k/sections,x=a[0]+t*dx,z=a[1]+t*dz;
                const nx=joins[j-1][0]+t*(joins[j][0]-joins[j-1][0]);
                const nz=joins[j-1][1]+t*(joins[j][1]-joins[j-1][1]);
                const row=[-half,half].map(w=>vertex(x+w*nx,z+w*nz,travel+t*len,w,.012));
                if(previous)batch.quad(previous[0],previous[1],row[1],row[0],[0,1,0]);
                previous=row;
              }
              for(const [k,p] of [[j-1,a],[j,b]]){
                const key=p.join(",");
                const join=ends.get(key)||{x:p[0],z:p[1],half,degree:0,terminal:false};
                join.degree++;join.half=Math.min(join.half,half);
                join.terminal ||= k===0||k===pts.length-1;
                ends.set(key,join);
              }
            }
            travel+=len;
          }
        }
        // Separate OSM ways can meet at an angle. Fill the wedge between their end cuts.
        for(const {x,z,half,degree,terminal} of ends.values()){
          if(!terminal||degree<2)continue;
          const center=vertex(x,z,0,0,.009),rim=[];
          for(let j=0;j<12;j++){
            const a=-j*Math.PI/6,dx=Math.cos(a)*half,dz=Math.sin(a)*half;
            rim.push(vertex(x+dx,z+dz,dx,dz,.009));
          }
          for(let j=0;j<rim.length;j++)batch.tri(center,rim[j],rim[(j+1)%rim.length],[0,1,0]);
        }
      });
    }
  }
  const start=()=>roads.whenReady(build);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
