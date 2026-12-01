/* Plant the central lawn in the 906 residence courtyard once its paving and tree atlas are ready. */
(function () {
  "use strict";
  const roads=window.Roads;
  if(!roads||roads.off)return;
  function plant(){
    if(!window.CampusWalkways?.surfacesReady){
      window.addEventListener("gwanak:pavedwalkways",plant,{once:true});
      return;
    }
    if(!roads.root?.getObjectByName("roads-walkway-residence-lawn"))return;
    const g=window.__g,T=window.THREE,kit=window.NatureKit,trees=g.campusTrees;
    if(!trees?.broad?.userData.woodlandReady){
      window.addEventListener("gwanak:woodland-ready",plant,{once:true});
      return;
    }
    if(!window.Forest?.makeParkCrown||!kit)return;
    const garden=new T.Group();garden.name="906-courtyard-planting";
    const treeX=619.38,treeZ=-42.74;
    garden.position.set(treeX,roads.groundHeight(treeX,treeZ),treeZ);
    const stems=kit.Buf();
    for(const [dx,dz] of [[-.57,-.22],[.54,-.31],[.26,.51],[-.26,.42]])
      kit.rod(stems,[dx*.20,-.04,dz*.20],[dx,1.56,dz],.085,"#574534");
    const trunk=new T.Mesh(kit.geo(stems),new T.MeshLambertMaterial({vertexColors:true}));
    trunk.castShadow=true;garden.add(trunk);
    const crowns=[[treeX,treeZ,2.05,3.5,2.6,3.1],[treeX-.4,treeZ+.15,1.75,2.8,1.9,2.9]];
    for(const [x,z] of [[621.55,-45.62],[620.77,-45.25],[619.97,-44.93],[622.7,-40.4],[621.83,-40.02],[620.97,-39.78]])
      crowns.push([x,z,.44,1.48,.92,1.05]);
    const foliage=new T.InstancedMesh(Forest.makeParkCrown(),trees.broad.material,crowns.length);
    const place=new T.Object3D(),tint=new T.Color();
    crowns.forEach(([x,z,y,w,h,d],i)=>{
      place.position.set(x-treeX,roads.groundHeight(x,z)-garden.position.y+y,z-treeZ);
      place.rotation.y=i*1.38;place.scale.set(w,h,d);place.updateMatrix();
      foliage.setMatrixAt(i,place.matrix);
      foliage.setColorAt(i,i<2?tint.setRGB(.44,.60,.39):tint.setRGB(.92,.72+.05*(i%3),.46));
    });
    foliage.castShadow=true;garden.add(foliage);g.scene.add(garden);
  }
  plant();
})();
