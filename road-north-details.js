/* The pink/grey sidewalk and hatched parking exclusion at the north entrance to
   building 58, visible in the 2022 Mapillary image and the August 2026 road view. */
(() => {
  "use strict";
  const roads=window.Roads;
  if(!roads||roads.off)return;
  roads.whenReady(()=>{
    const T=THREE,way=__g.D.r[791].p;
    // Use the same curved kerb as the road. Local u follows the street east and
    // v measures metres from the south kerb toward the school.
    function position(u,v){
      const x=138+u;
      for(let i=1;i<way.length;i++){
        const a=way[i-1],b=way[i];
        if((x-a[0])*(x-b[0])>0||a[0]===b[0])continue;
        const slope=(b[1]-a[1])/(b[0]-a[0]),z=a[1]+(x-a[0])*slope;
        return [x,z+(7+v)*Math.hypot(1,slope)];
      }
    }
    const stone=new T.TextureLoader().load("tex/gate-granite.jpg");
    stone.colorSpace=T.SRGBColorSpace;stone.wrapS=stone.wrapT=T.RepeatWrapping;
    stone.anisotropy=Math.min(8,__g.renderer.capabilities.getMaxAnisotropy());
    function material(map){
      return new T.MeshLambertMaterial({map,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3});
    }
    function quad(batch,points,tint,raise){
      const ids=points.map(([u,v])=>{
        const [x,z]=position(u,v);
        return batch.v(x,roads.surfaceH(x,z)+raise,z,0,1,0,x/2,z/2,...tint);
      });
      batch.quad(...ids,[0,1,0]);
    }
    roads.addWalkwayMesh("business-granite",batch=>{
      // Small contrasting pavers are set in stripes across the sidewalk. Larger
      // speckled slabs turn towards the entry stairs around the planting bed.
      const paving=(x,z,w,d,tint)=>quad(batch,[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],tint,.026);
      for(let row=0;row<9;row++)for(let col=0;col<54;col++){
        const pink=Math.floor(col/3)%2===0,k=.92+.08*Math.cos(93*row+27*col);
        paving(-11+col*.41,.12+row*.32,.402,.312,(pink?[.69,.43,.40]:[.92,.91,.85]).map(v=>v*k));
      }
      for(let row=0;row<37;row++)for(let col=0;col<7;col++){
        const u=.15+col*.61+row*.16,v=3+row*.61;
        const dark=(col*13+row*29)%19===0;
        paving(u,v,.599,.598,dark?[.28,.27,.26]:[.85,.79,.75]);
      }
    },material(stone),false);
    roads.addWalkwayMesh("business-kerb-hatching",batch=>{
      const tint=[.93,.61,.09],line=(a,b,c,d)=>quad(batch,[a,b,c,d],tint,.019);
      for(const v of [-.62,-2.65])line([-10,v],[9,v],[9,v+.12],[-10,v+.12]);
      for(let u=-10;u<=7;u+=2.85)line([u,-.55],[u+.15,-.55],[u+1.4,-2.55],[u+1.25,-2.55]);
    },material(null),false);
  });
})();
