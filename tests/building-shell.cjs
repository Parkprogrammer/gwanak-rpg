const assert = require('node:assert/strict');
const THREE = require('../three.min.js');
global.window = {THREE};
require('../building-geometry.js');
const {shell} = window.BuildingGeometry;
const buildings = require('../campus.json').b;
let previous=0,optimized=0;
function faces(g,includeFloor) {
  const {position,normal,uv}=g.attributes;
  const count=g.index?.count??position.count, keys=[];
  const quantize=n=>Math.round(n*1000);
  for(let i=0;i<count;i+=3){
    const vertices=[];
    for(let j=0;j<3;j++){
      const k=g.index?g.index.getX(i+j):i+j;
      vertices.push([position.getX(k),position.getY(k),position.getZ(k),
        normal.getX(k),normal.getY(k),normal.getZ(k),uv.getX(k),uv.getY(k)].map(quantize));
    }
    if(!includeFloor&&vertices[0][4]===-1000)continue;
    // Preserve the winding while allowing cyclic changes in the first corner.
    keys.push([0,1,2].map(n=>[vertices[n],vertices[(n+1)%3],vertices[(n+2)%3]].join('/')).sort()[0]);
  }
  return keys.sort();
}
for(const b of buildings) {
  const old=new THREE.ExtrudeGeometry(new THREE.Shape(b.p.map(([x,z])=>new THREE.Vector2(x,-z))),{depth:b.h,bevelEnabled:false});
  old.rotateX(-Math.PI/2);
  const below=!!(b.layer>0||b.shelterType==='gazebo');
  const next=shell(b.p,b.h,below);
  assert.deepEqual(faces(next,true),faces(old,below),'shell '+(b.d||b.n||b.i));
  assert.deepEqual(next.groups.map(g=>g.materialIndex),[0,1]);
  previous+=old.attributes.position.count/3;optimized+=next.index.count/3;
}
console.log(buildings.length+' shells; triangles '+previous+' -> '+optimized);
