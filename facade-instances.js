/* Photo-based atlas bays used by the arts and south districts. The permanent mesh has
   holes in its cladding and a pane behind each hole. Near a building, instances add
   its jambs, sash and sills without copying the same small profiles for every floor. */
(function () {
  'use strict';
  const T=window.THREE,W=3.6,H=3.8;
  const glassColors=[
    ["#b4c7d0","#7c98a4","#475b66"],["#aecfcb","#739e98","#426e68"],
    ["#72858a","#48585f","#293c42"],["#d5ddd9","#a2b0b1","#6b8084"],
  ];
  function paintGlass(ctx,x,y,w,h,variant){
    const colors=glassColors[variant%4],shine=ctx.createLinearGradient(x,y,x+w*.18,y+h);
    shine.addColorStop(0,colors[0]);shine.addColorStop(.54,colors[1]);shine.addColorStop(1,colors[2]);
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.fillStyle=shine;ctx.fillRect(x,y,w,h);
    ctx.fillStyle="rgba(236,244,239,.07)";ctx.beginPath();
    ctx.moveTo(x+w*.19,y);ctx.lineTo(x+w*.33,y);ctx.lineTo(x+w*.58,y+h);ctx.lineTo(x+w*.46,y+h);ctx.fill();
    if(variant>=4){ctx.fillStyle="rgba(208,209,197,.72)";ctx.fillRect(x,y,w,h*.30);}
    ctx.restore();
  }
  function create() {
    const layouts=new Map(),templates=new Map(),buildings=[],byBuilding=new Map();
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
    const stats={objects:0,openings:0,bays:0,visibleBatches:0,buildings:{}};
    function define(tile,spec) {
      if(!(spec.right>spec.left&&spec.top>spec.bottom))return;
      if(!layouts.has(tile))layouts.set(tile,[]);
      spec.depth=Math.round(spec.depth*100)/100;
      layouts.get(tile).push(spec);
    }
    // Sweep horizontal bands between sills and lintels. The remaining strips are
    // disjoint even in the studio bay with two narrow sidelights and a clerestory.
    function template(tile) {
      if(templates.has(tile))return templates.get(tile);
      const holes=layouts.get(tile);
      if(!holes?.length)return null;
      const rows=[...new Set([0,H,...holes.flatMap(o=>[o.bottom,o.top])])].sort((a,b)=>a-b);
      const surfaces=[];
      function rect(l,r,b,t,depth,glass) {if(r-l>.002&&t-b>.002)surfaces.push([l,r,b,t,depth,glass]);}
      for(let i=1;i<rows.length;i++){
        const b=rows[i-1],t=rows[i],y=(t+b)*.5;let left=0;
        const active=holes.filter(o=>o.bottom<y&&o.top>y).sort((a,c)=>a.left-c.left);
        for(const o of active){rect(left,o.left,b,t,0);left=Math.max(left,o.right);}
        rect(left,W,b,t,0);
      }
      for(const o of holes)rect(o.left,o.right,o.bottom,o.top,-o.depth,o.glassTile);
      const result={holes,surfaces,geometry:[]};templates.set(tile,result);return result;
    }
    function profile(layout,mirror) {
      const slot=mirror?1:0;if(layout.geometry[slot])return layout.geometry[slot];
      const pos=[],normals=[],colors=[],indices=[];
      for(const opening of layout.holes){
        window.FacadeOpening.write((kind,corners,normal)=>{
          if(kind==='glass')return;
          const tint=new T.Color(kind==='guard'?opening.guardColor:kind==='reveal'?opening.revealColor:kind==='sill'?(opening.sillColor||opening.frameColor):opening.frameColor);
          const start=pos.length/3;
          for(const [x,y,z] of corners){
            pos.push(mirror?W-x:x,y,z);normals.push((mirror?-127:127)*normal[0],127*normal[1],127*normal[2]);
            colors.push(tint.r,tint.g,tint.b);
          }
          const a=mirror?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const n of a)indices.push(start+n);
        },opening);
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true));
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.setIndex(indices);geometry.computeBoundingSphere();layout.geometry[slot]=geometry;return geometry;
    }
    function begin(b) {byBuilding.set(b,new Map());}
    function write(b,tile,a,c,n,bottom,top,emit) {
      if(!b||!window.FacadeOpening)return false;
      const layout=template(tile),len=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if(!layout||len<1.1||top-bottom<1.05)return false;
      const width=len/W,height=(top-bottom)/H,ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
      for(const [l,r,lo,hi,d,glass] of layout.surfaces){
        const pa=[a[0]+ux*l*width+n[0]*d,a[1]+uz*l*width+n[1]*d];
        const pc=[a[0]+ux*r*width+n[0]*d,a[1]+uz*r*width+n[1]*d];
        if(glass!=null){
          const blind=(Math.abs(Math.floor(a[0]*7+bottom*13+a[1]*3))%9===0)?4:0;
          emit(pa,pc,bottom+lo*height,bottom+hi*height,0,1,0,1,glass+blind,-d);
        }else emit(pa,pc,bottom+lo*height,bottom+hi*height,l/W,r/W,lo/H,hi/H,tile,-d);
      }
      const mirror=ux*n[1]-uz*n[0]<0,groups=byBuilding.get(b),key=tile*2+Number(mirror);
      let group=groups.get(key);
      if(!group){group={tile,mirror,layout,cells:[]};groups.set(key,group);}
      const anchor=mirror?c:a;
      group.cells.push([anchor[0],bottom,anchor[1],n[0],n[1],width,height]);
      stats.openings+=layout.holes.length;stats.bays++;
      return true;
    }
    function finish(b,scene) {
      const groups=byBuilding.get(b);if(!groups)return;
      const group=new T.Group();group.name='facade-profiles-'+(b.dong||b.name);
      // These profiles sit inside wall openings even when they are at pavement level.
      group.userData.__pfDone=1;
      const matrix=new T.Matrix4(),record={b,group,count:0,batches:0};
      for(const {mirror,layout,cells} of groups.values()){
        if(!cells.length)continue;
        const geometry=profile(layout,mirror),mesh=new T.InstancedMesh(geometry,material,cells.length);
        for(let i=0;i<cells.length;i++){
          const [x,y,z,nx,nz,w,h]=cells[i];
          matrix.set(nz*w,0,nx,x,0,h,0,y,-nx*w,0,nz,z,0,0,0,1);
          mesh.setMatrixAt(i,matrix);
        }
        mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);
        record.count+=layout.holes.length*cells.length;record.batches++;
      }
      byBuilding.delete(b);
      if(!record.count)return;
      group.visible=false;scene.add(group);buildings.push(record);
      stats.objects++;
      const key=b.dong||b.name;
      stats.buildings[key]=(stats.buildings[key]||0)+record.count;
    }
    function update(g,mobile) {
      const limit=mobile?65:110;let batches=0;
      for(const {b,group,batches:count} of buildings){
        const bb=b.bb,x=g.camera.position.x,z=g.camera.position.z;
        const dx=Math.max(bb[0]-x,x-bb[2],0),dz=Math.max(bb[1]-z,z-bb[3],0);
        group.visible=!b.collapsed&&b.mesh.visible!==false&&dx*dx+dz*dz<limit*limit;
        if(group.visible)batches+=count;
      }
      stats.visibleBatches=batches;
    }
    return {define,begin,write,finish,update,stats};
  }
  // Transition the pane to the opening plane before the metal detail is culled.
  // Six vertices share a centimetre offset; no extra distant meshes or draw calls.
  function markPane(acc,depth){
    if(depth>0)(acc.paneOffsets||(acc.paneOffsets=[])).push([acc.p.length/3,Math.round(depth*100)]);
  }
  function attachOffsets(geometry,acc){
    const offsets=new Uint8Array(geometry.getAttribute('position').count);
    for(const [start,cm] of acc.paneOffsets||[])offsets.fill(cm,start,start+6);
    geometry.setAttribute('paneCm',new T.BufferAttribute(offsets,1));
  }
  // Neighbouring triangles in the wall builders share the same four face corners.
  // Keep each building's range contiguous for the arts district's damage animation.
  function compactMesh(geo,members=[]){
    const {position,...detail}=geo.attributes,attrs=Object.values(detail),p=position.array,n=position.count;
    const stop=new Map();
    for(const m of members)for(const v of [m.v0,m.v1])stop.set(v,0);
    // Keep original coordinates intact during matching. Pack each retained corner once.
    const Index=n>65535?Uint32Array:Uint16Array,indices=new Index(n),source=new Index(n);
    let count=0,start=0;
    for(let i=0;i<n;i++){
      if(stop.has(i)){stop.set(i,count);start=i;}
      let found=-1;
      const floor=Math.max(start,i-5);
      candidates: for(let j=i-1;j>=floor;j--){
        if(p[i*3]!==p[j*3]||p[i*3+1]!==p[j*3+1]||p[i*3+2]!==p[j*3+2])continue;
        for(const attr of attrs){
          const size=attr.itemSize,v=attr.array;
          for(let k=0;k<size;k++)if(v[i*size+k]!==v[j*size+k])continue candidates;
        }
        found=indices[j];break;
      }
      if(found<0){found=count;source[count++]=i;}
      indices[i]=found;
    }
    stop.set(n,count);
    for(const m of members){m.v0=stop.get(m.v0);m.v1=stop.get(m.v1);}
    for(const [key,a] of Object.entries(geo.attributes)){
      const size=a.itemSize,length=count*size;
      let packed;
      if(key==='normal')packed=new T.BufferAttribute(new Int8Array(length),size,true);
      else if(key==='color')packed=new T.Float16BufferAttribute(length,size);
      else if(key==='uv')packed=new T.BufferAttribute(new Uint16Array(length),size,true);
      else packed=new T.BufferAttribute(new a.array.constructor(length),size,a.normalized);
      for(let i=0;i<count;i++)for(let k=0;k<size;k++){
        let v=a.array[source[i]*size+k];
        if(key==='normal')v=Math.round(Math.max(-1,Math.min(1,v))*127);
        else if(key==='color')v=T.DataUtils.toHalfFloat(v);
        else if(key==='uv')v=Math.round(Math.max(0,Math.min(1,v))*65535);
        packed.array[i*size+k]=v;
      }
      geo.setAttribute(key,packed);
    }
    geo.setIndex(new T.BufferAttribute(n>65535&&count<=65535?Uint16Array.from(indices):indices,1));
  }
  function glazeLod(material,mobile){
    const previous=material.onBeforeCompile,key=material.customProgramCacheKey;
    const edge=mobile?65:110;
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.vertexShader='attribute float paneCm;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        if (paneCm > 0.0) {
          float d = distance((modelMatrix * vec4(position,1.0)).xz, cameraPosition.xz);
          transformed += normal * (0.01 * paneCm * smoothstep(${edge-20}.0, ${edge-8}.0, d));
        }`);
    };
    material.customProgramCacheKey=function(){return key.call(this)+'-facade-pane-'+edge;};
  }
  window.FacadeInstances={create,paintGlass,markPane,attachOffsets,glazeLod,compactMesh};
})();
