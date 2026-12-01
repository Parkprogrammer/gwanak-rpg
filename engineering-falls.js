/* One level basin below the granite face. The OSM shoreline and the outlet
   in the campus DEM locate it; the local bed depth is a gameplay estimate. */
(() => {
  "use strict";
  if(new URLSearchParams(location.search).get("lm")==="0")return;
  const wall=[[193.2,905.6],[197.5,906.9],[199.1,909.2],[201.3,912.4],
    [201.3,916.0],[198.3,918.7],[196.5,921.3],[196.0,922.8],[195.1,924.3]];
  const falls=window.EngineeringFalls={wall,mount};
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a+(b-a)*t;

  function shoreDistance(x,z,ring){
    let inside=false,min=Infinity;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[j],[c,d]=ring[i],dx=c-a,dz=d-b;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
      min=Math.min(min,(x-a-t*dx)**2+(z-b-t*dz)**2);
      if((b>z)!==(d>z)&&x<a+(z-b)*dx/dz)inside=!inside;
    }
    return (inside?1:-1)*Math.sqrt(min);
  }
  function wallX(z){
    for(let i=1;i<wall.length;i++){
      const a=wall[i-1],b=wall[i];
      if(a[1]<=z&&z<=b[1])return mix(a[0],b[0],(z-a[1])/(b[1]-a[1]));
    }
    return null;
  }
  function mount(data,ground,rawHeight){
    const pool=data.a.find(a=>a.n==="공대폭포"&&a.t==="water")?.p;
    if(!pool)return;
    const waterY=rawHeight(141,914)+.03;
    Object.assign(falls,{pool,waterY,lip:[201.3,waterY+6.9,914.2],toe:[198.75,waterY,914.2]});
    // Broad, slightly irregular crown between the two sloping granite banks.
    function crestY(z){
      const north=ease((z-905.6)/5.6),south=ease((924.3-z)/6.1);
      return waterY+1.1+north*south*(5.8+.10*Math.sin((z-914.2)*1.65));
    }
    falls.crestY=crestY;
    // The western shore is the natural outlet. Keep its entry wadeable, and
    // reconnect the higher upstream bank over the narrow band behind the wall.
    function profile(x,z,base){
      const d=shoreDistance(x,z,pool);
      if(d< -8)return base;
      const bed=waterY-.78*ease(Math.max(0,d)/2.8);
      let y=d>=0?bed:mix(waterY+.18*clamp(-d),base,ease(-d/7.5));
      const wallAt=wallX(z);
      if(wallAt!==null){
        const behind=x-wallAt;
        const end=ease(Math.min(z-wall[0][1],wall.at(-1)[1]-z)/2.1);
        const batter=falls.lip[0]-falls.toe[0];
        if(behind> -batter-.2&&behind<7.3){
          // Match the inclined stone face. Keep the soil just inside the
          // masonry so the relief remains visible right down to the toe.
          const face=mix(waterY-.36,crestY(z)-.10,clamp(1+behind/batter));
          const blend=ease((behind+batter+.2)/.5)*(1-ease((behind-.3)/7))*end;
          y=mix(y,Math.max(y,face),blend);
        }
      }
      return y;
    }
    const [x0,z0,x1,z1]=data.bounds,n=data.hm.n,cw=(x1-x0)/(n-1),ch=(z1-z0)/(n-1);
    const xs=pool.map(p=>p[0]),zs=pool.map(p=>p[1]),margin=8.5;
    const i0=Math.floor((Math.min(...xs)-margin-x0)/cw),i1=Math.ceil((Math.max(...xs)+margin-x0)/cw);
    const j0=Math.floor((Math.min(...zs)-margin-z0)/ch),j1=Math.ceil((Math.max(...zs)+margin-z0)/ch);
    const low=window.__isMobile||Math.min(innerWidth,innerHeight)<760||new URLSearchParams(location.search).get("gfx")==="low";
    const sub=low?18:24,left=x0+i0*cw,top=z0+j0*ch,cols=(i1-i0)*sub,rows=(j1-j0)*sub,sx=cw/sub,sz=ch/sub;
    const geo=new THREE.PlaneGeometry(cols*sx,rows*sz,cols,rows);
    geo.rotateX(-Math.PI/2);geo.translate(left+cols*sx/2,0,top+rows*sz/2);
    const pos=geo.attributes.position,uv=geo.attributes.uv,index=ground.geometry.index;
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)index.array.fill(0,(j*(n-1)+i)*6,(j*(n-1)+i+1)*6);
    index.needsUpdate=true;
    for(let k=0;k<pos.count;k++)uv.setXY(k,(pos.getX(k)-x0)/(x1-x0),1-(pos.getZ(k)-z0)/(z1-z0));
    falls.ownsCell=(i,j)=>i>=i0&&i<i1&&j>=j0&&j<j1;
    falls.resample=raw=>{
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k),z=pos.getZ(k);
        pos.setY(k,profile(x,z,raw(x,z)));
      }
      pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    };
    falls.resample(rawHeight);
    falls.heightAt=(x,z)=>{
      if(x<left||z<top||x>=left+cols*sx||z>=top+rows*sz)return;
      const u=(x-left)/sx,v=(z-top)/sz,i=Math.floor(u),j=Math.floor(v),a=i+j*(cols+1),b=a+cols+1;
      const f=u-i,g=v-j;
      return f+g<=1?pos.getY(a)*(1-f-g)+pos.getY(a+1)*f+pos.getY(b)*g:
        pos.getY(b+1)*(f+g-1)+pos.getY(b)*(1-f)+pos.getY(a+1)*(1-g);
    };
    falls.bankHeight=(x,z)=>falls.heightAt(x,z)??window.Roads?.groundHeight?.(x,z)??rawHeight(x,z);
    falls.walkHeight=(x,z)=>{
      if(x<139||x>204||z<905||z>934)return;
      const deck=falls.deckHeight?.(x,z);
      if(deck!=null)return deck;
      if((document.body.dataset.season||window.Landmarks?.stats?.season)==="winter"&&shoreDistance(x,z,pool)>0)
        return Math.max(waterY,falls.heightAt(x,z));
    };
    // Surveyed trails remain open around both ends. Stop at the steep face
    // between the plunge pool and the lip, including large simulation steps.
    falls.crossesFace=(x,z,nx,nz)=>{
      if(Math.max(x,nx)<191||Math.min(x,nx)>202||Math.max(z,nz)<906.5||Math.min(z,nz)>923)return false;
      for(let i=1;i<wall.length;i++){
        const a=wall[i-1],b=wall[i],wx=b[0]-a[0],wz=b[1]-a[1],dx=nx-x,dz=nz-z,det=dx*wz-dz*wx;
        if(Math.abs(det)<1e-8)continue;
        // From the basin block at the foot of the masonry. A player coming
        // downhill can still stand on its crown and look over the edge.
        const edgeX=det>0?a[0]-falls.lip[0]+falls.toe[0]-.12:a[0];
        const t=((edgeX-x)*wz-(a[1]-z)*wx)/det,v=((edgeX-x)*dz-(a[1]-z)*dx)/det;
        if(t>=-1e-8&&t<=1+1e-8&&v>=-1e-8&&v<=1+1e-8&&z+t*dz>906.5&&z+t*dz<923)return true;
      }
      return false;
    };
    const mesh=new THREE.Mesh(geo,ground.material);mesh.receiveShadow=true;mesh.name="engineering-falls-ground";ground.add(mesh);
    const saved=ground.raycast,cast=mesh.raycast.bind(mesh);
    mesh.raycast=()=>{};
    ground.raycast=function(ray,hits){
      saved.call(this,ray,hits);
      const start=hits.length;cast(ray,hits);
      for(let i=start;i<hits.length;i++)hits[i].object=this;
    };
  }
})();
