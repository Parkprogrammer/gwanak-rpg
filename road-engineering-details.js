// On-site cross-sections on the south engineering campus. Distances are in campus metres.
(() => {
"use strict";
const scienceApproach=37929015,engineeringGate=457001563;
function sections(r,a){
  if(a.id!==scienceApproach&&a.id!==engineeringGate)return null;
  // The OSM way continues beyond what these camera positions show. Split only
  // at existing nodes so the road graph and junction identities stay intact.
  const science=a.id===scienceApproach;
  const observed={...a,h:science?4.60:4.05,right:true,left:!science,sw:true,ws:science?2.8:2.3};
  const parts=[];let first=0,current;
  for(let k=0;k<r.p.length-1;k++){
    const x=(r.p[k][0]+r.p[k+1][0])/2,z=(r.p[k][1]+r.p[k+1][1])/2;
    // Westbound on the science approach, the raised brick walk is on the north.
    const use=science?x<96.1:z>=887.8&&z<=932.5;
    const attr=use?observed:a;
    if(k&&attr!==current){parts.push({r:{...r,p:r.p.slice(first,k+1)},a:current});first=k;}
    current=attr;
  }
  parts.push({r:{...r,p:r.p.slice(first)},a:current});
  return parts;
}
// 135/45 gate. The islands and the two yellow/white speed cushions are
// staggered in panoramas 1198671252, 1198671254, 1198671256 and 1198671258.
const speedCushions=[
  {site:"engineering-northbound",p:[94.9,914.2],roads:[221],type:"hump",sideX:1},
  {site:"engineering-southbound",p:[93.9,903.6],roads:[221],type:"hump",sideX:-1},
  {site:"science-approach",p:[-23.2,897.9],roads:[284],type:"hump",striped:true}
];
const parkingLines=[];
function stallRow(a,b,depth,spacing){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=Math.round(len/spacing);
  parkingLines.push([a,b]);
  for(let k=0;k<=n;k++){
    const x=a[0]+dx*k/n,z=a[1]+dz*k/n;
    parkingLines.push([[x,z],[x+depth,z]]);
  }
}
// Outside rows face the 310 canopy and 311 tree strip. Parallel bays sit
// between the two north/south aisles (July 2026 panoramas 1212902573/2563).
stallRow([14.0,1440.2],[14.5,1473.0],-4.1,2.55);
stallRow([30.0,1440.4],[30.5,1473.2],4.5,2.55);
stallRow([19.9,1440.2],[20.4,1471.7],2.25,6.3);
parkingLines.push([[22.15,1440.2],[22.65,1471.7]]);
const crossing={site:"science-approach",p:[-36,897.9],roads:[284],dir:[0,1],markings:"marked",src:"photo",width:5.6};
function gateFixtures(add){
  // G6 vehicle entrance. Two readers face arriving traffic at opposite ends of
  // the yellow island; the raised arm leaves both playable lanes clear.
  const gold=[.94,.68,.038],cream=[.81,.80,.73],dark=[.105,.115,.12],red=[.77,.10,.045];
  add(0,0,.085,.62,.17,6.2,gold);
  for(const sign of [-1,1]){
    add(sign*3.18,0,.085,.46,.17,.17,gold);
    add(sign*2.50,0,.72,.27,1.10,.27,cream);
    add(sign*2.5,sign*.105,1.09,.24,.27,.13,dark);
    add(sign*1.58,0,.62,.36,.9,.36,cream);
    add(sign*1.58,sign*.08,1.08,.32,.17,.3,dark);
    add(sign*2.82,0,1.76,.065,3.12,.065,cream);
    for(const y of [.74,1.50,2.26,3.02])add(sign*2.82,0,y,.071,.25,.071,red);
  }
}
const stalls310=[];
for(const [x,first,count,spacing,ry] of [[12.15,1440.2,13,2.52,-Math.PI/2],[32.25,1440.4,13,2.52,Math.PI/2],
  [21.03,1440.2,5,6.30,0]]){
  for(let i=0;i<count;i++){
    if((i+(x>30?2:0))%4>1)continue;
    stalls310.push({x:x+.5*(i+.5)/count,z:first+(i+.5)*spacing,ry});
  }
}
window.EngineeringRoads={sections,speedCushions,crossing,parkingLines,stalls310,gateFixtures};
})();
