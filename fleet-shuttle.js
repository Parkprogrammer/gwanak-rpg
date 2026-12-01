// Upgrade the shared exterior buffers in place, including buses already claimed by players.
// Positions use the same side-atlas coordinates as tools/build_shuttle.py and shuttle_livery.py.
(function(){
"use strict";
const T=window.THREE;
// An existing installation may still cache the former single-primitive file at the unversioned URL.
const modelURL=new URL("models/shuttle.json",document.baseURI);
const scriptURL=document.currentScript?.src;
modelURL.searchParams.set("v",scriptURL&&new URL(scriptURL).searchParams.get("v")||"doors-1");
const z=u=>10*((u-1)/1022-.5);
const gates=[[z(910),z(989)],[z(442),z(551)]];
const sill=2.98-(251-1)/254*(2.98-.35);
const lintel=2.98-(39-1)/254*(2.98-.35);
const material=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.7});
const geometries=new Map(),data=new Map();
function upgrade(name,source){
  data.set(name,source);
  const g=geometries.get(name);
  if(g){g.dispose();g.copy(source);}
}
function share(mesh){
  const key=mesh.name;
  if(!geometries.has(key)){
    geometries.set(key,mesh.geometry);
    if(data.has(key))upgrade(key,data.get(key));
  }else{mesh.geometry.dispose();mesh.geometry=geometries.get(key);}
  mesh.material=material;
}
async function load(){
  const loader=T.GLTFLoader?Promise.resolve():new Promise((resolve,reject)=>{
    const script=document.createElement("script");script.src="gltf-loader.js";script.onload=resolve;script.onerror=reject;
    document.head.append(script);
  });
  const [buffer]=await Promise.all([fetch(modelURL).then(r=>{
    if(!r.ok)throw Error("Shuttle model "+r.status);return r.text();
  }),loader]);
  const gltf=await new T.GLTFLoader().parseAsync(buffer,"models/");
  for(const mesh of gltf.scene.children){
    if(!mesh.isMesh)continue;
    upgrade(mesh.name,mesh.geometry);
  }
  const body=gltf.scene.getObjectByName("body");
  if(!body?.material.map||data.size!==5)throw Error("Incomplete shuttle livery");
  material.copy(body.material);material.metalness=0;material.map.anisotropy=2;material.needsUpdate=true;
  return true;
}
const ready=load().catch(e=>{console.warn("Shuttle livery",e);return false;});
window.FleetShuttle={share,gates,sill,lintel,ready,get textured(){return !!material.map;}};
})();
