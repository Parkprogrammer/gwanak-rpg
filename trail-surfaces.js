/* Map pedestrian surfaces at their surveyed widths on the ground the player stands on. */
(function () {
  "use strict";
  const roads = window.Roads;
  if (!roads || roads.off) return;
  function build() {
    const owners=[window.Trails,window.Garden].filter(Boolean);
    if([...owners,window.B75].some(owner=>owner&&!owner.ready&&!owner.off&&!owner.error)){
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
      const [x,,z]=next[1],[ax,,az]=prev[1];
      if(Math.max(ax,x)<xmin||Math.min(ax,x)>xmax||Math.max(az,z)<zmin||Math.min(az,z)>zmax)return;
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
    // An unmeasured crossing approach spans the painted zebra. Its width across
    // the walking direction is the road-aligned stripe width projected onto it.
    const marked=new Map(roads.crossings().filter(c=>c.markings==="marked").map(c=>[c.id,c]));
    const crossingWidths=new Map();
    for(const site of window.CampusRoadSurvey?.crossings||[]){
      const c=marked.get(site.node);if(!c)continue;
      const dx=c.banks[1][0]-c.banks[0][0],dz=c.banks[1][1]-c.banks[0][1];
      const width=c.width*Math.abs(dx*c.dir[1]-dz*c.dir[0])/Math.hypot(dx,dz);
      crossingWidths.set(site.p.join(","),width);
    }
    const paved=[],plazas=[],bridges=[];
    for(const [i,road] of g.D.r.entries()){
      const tags=window.CampusRoadSurvey?.ways[i]||{};
      if(!road.tu&&tags.bridge&&tags.bridge!=="no"&&/^(footway|path|pedestrian)$/.test(road.t)){
        bridges.push({road,tags,index:i});continue;
      }
      if(!road.tu&&road.t==="pedestrian"&&tags.area==="yes"&&!tags.bridge){
        plazas.push(road.p);continue;
      }
      const surface=walks.pavedSurface(road,i);
      if(!surface&&!walks.isDirtTrail(road,i))continue;
      const frame=pathFrame(road.p);
      if(!frame)continue;
      const {pts,joins}=frame;
      if(surface){
        let width=walks.width(road,i);
        if(tags.footway==="crossing"&&!tags.width)
          for(const p of pts)width=Math.max(width,crossingWidths.get(p.join(","))||0);
        paved.push({pts,joins,surface,width});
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
      const geo=roads.fitTrailGeometry(out=>{
        for(let k=0;k<batch.verge.length;k++){
          out.v(batch.pos[k*3],batch.pos[k*3+1],batch.pos[k*3+2],0,1,0,
            batch.uv[k*2],batch.uv[k*2+1],batch.verge[k],0,0);
        }
        out.i=batch.indices;
      });
      // The surface fitter interpolates the signed edge coordinate across DEM cuts.
      // Reuse its red component for the feather and drop the temporary colour attribute.
      const colors=geo.getAttribute("color");
      const edge=Float32Array.from({length:colors.count},(_,k)=>colors.getX(k));
      geo.setAttribute("verge",new T.BufferAttribute(edge,1));geo.deleteAttribute("color");
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;group.add(mesh);
    }
    g.scene.add(group);

    const textureMaterial=(path,tint)=>{
      const map=new T.TextureLoader().load(path);map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=Math.min(8,g.renderer.capabilities.getMaxAnisotropy());
      return new T.MeshLambertMaterial({color:tint,map,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    };
    const wood=roads.plankMaterial;
    const concrete=textureMaterial("tex/gate-granite.jpg",0xdad7d0);
    const earth=new T.MeshLambertMaterial({map:texture,color:0xeee3d5,vertexColors:true});
    const sidewalks=window.CampusFootbridges.build(g,roads,walks,bridges,owned,segmentKey,{wood,concrete,earth});
    // Existing road bridges own their raised kerb and sidewalk. Continue the survey
    // at terrain level beneath them so the banks meet the sidewalk at each end.
    for(const {points,width} of sidewalks){
      const frame=pathFrame(points);if(frame)paved.push({...frame,surface:"paving_stones",width});
    }
    for(const surface of ["paving_stones","asphalt","wood","concrete:lanes"]){
      roads.addWalkwayMesh(surface,batch=>{
        const ends=new Map(),tile=2;
        function vertex(x,z,u,v,lift){
          const height=roads.groundHeight;
          const nx=height(x-.5,z)-height(x+.5,z),nz=height(x,z-.5)-height(x,z+.5);
          const n=Math.hypot(nx,1,nz);
          return batch.v(x,height(x,z)+lift,z,nx/n,1/n,nz/n,u/tile,v/tile,1,1,1);
        }
        if(surface==="paving_stones")for(const ring of plazas){
          const pts=ring.slice();
          if(pts.length>1&&pts[0][0]===pts.at(-1)[0]&&pts[0][1]===pts.at(-1)[1])pts.pop();
          if(pts.length<3)continue;
          // Rotate the common bond along the long edge of each court; the concave
          // corners follow the surveyed OSM perimeter.
          let dx=1,dz=0,length=0;
          for(let j=0;j<pts.length;j++){
            const a=pts[j],b=pts[(j+1)%pts.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
            if(d>length){length=d;dx=(b[0]-a[0])/d;dz=(b[1]-a[1])/d;}
          }
          const ids=pts.map(([x,z])=>vertex(x,z,x*dx+z*dz,-x*dz+z*dx,.010));
          for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[]))
            batch.tri(ids[a],ids[b],ids[c],[0,1,0]);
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
                const offsets=surface==="concrete:lanes"?[-half,-.24*half,.24*half,half]:[-half,half];
                const row=offsets.map(w=>surface==="wood"?vertex(x+w*nx,z+w*nz,w,2*(travel+t*len),.012):
                  vertex(x+w*nx,z+w*nz,travel+t*len,w,.012));
                if(previous)for(let l=0;l<row.length;l+=2)batch.quad(previous[l],previous[l+1],row[l+1],row[l],[0,1,0]);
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
      },surface==="wood"?wood:surface==="concrete:lanes"?concrete:undefined);
    }
    walks.surfacesReady=true;
    dispatchEvent(new Event("gwanak:pavedwalkways"));
  }
  const start=()=>roads.whenReady(build);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
