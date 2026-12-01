// Regenerate distant parking indices after editing the fleet silhouettes.
// npm install --prefix /tmp/fleet-tools meshoptimizer@1.0.1
// NODE_PATH=/tmp/fleet-tools/node_modules node tools/build-fleet-distance.mjs
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {writeFileSync} from "node:fs";
const require=createRequire(import.meta.url);
const {MeshoptSimplifier}=await import(pathToFileURL(require.resolve("meshoptimizer")));
await MeshoptSimplifier.ready;
globalThis.window=globalThis;
globalThis.THREE=require("../three.min.js");
require("../fleet-specs.js");
require("../fleet-details.js");
require("../fleet-models.js");
const result={};
for(const id of ["avante","tucson","grandeur","ray","sorento","modely","cybertruck"]){
  const geo=FleetModels.parkedGeometry(id);
  const positions=geo.attributes.position.array,colors=geo.attributes.color.array;
  // Weld matching painted vertices to expose seams to the simplifier. The output
  // still addresses the original mesh, so the game transfers only a short index.
  const painted=new Map(),indices=[];
  for(let i=0;i<positions.length;i+=3){
    const key=[...positions.subarray(i,i+3),...colors.subarray(i,i+3)].join(",");
    if(!painted.has(key))painted.set(key,i/3);
    indices.push(painted.get(key));
  }
  const [reduced]=MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(indices),positions,3,
    colors,3,[.13,.13,.13],null,540*3,.08,["Permissive","Prune"]);
  const bytes=Buffer.alloc(reduced.length*2);
  reduced.forEach((n,i)=>bytes.writeUInt16LE(n,i*2));
  result[id]={vertices:positions.length/3,indices:bytes.toString("base64")};
  console.log(id,indices.length/3,"→",reduced.length/3);
}
writeFileSync(new URL("../models/fleet-distance.json",import.meta.url),JSON.stringify(result)+"\n");
