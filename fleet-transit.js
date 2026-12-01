// The timetable owns a shuttle until a driver claims its actual vehicle body.
(function(){
"use strict";
const L=(ko,en)=>window.I18N?.L(ko,en)??ko;
const records=new Map();
const bodyOf=b=>b.mesh.userData.fleetBody;
let motion=null,patrol=null;
function driverSide(b){
  const g=window.__g,body=bodyOf(b);
  if(!body?.parent||b.taken||g.P.riding||b.wait<=0)return false;
  const local=b.mesh.worldToLocal(new THREE.Vector3(g.P.x,b.mesh.position.y,g.P.z));
  return local.x>0;
}
function shuttleRecords(){
  const g=window.__g;if(!g)return [];
  return g.buses.map((b,i)=>{
    let car=records.get(b);
    if(!car){
      car={id:"s:"+i,model:"shuttle",source:"traffic",visible:()=>driverSide(b),
        take(){
          const body=bodyOf(b);if(!body||b.taken)return null;
          if(g.P.riding===b)g.SH.alight(b,L("운전자가 바뀌어 셔틀에서 내렸습니다.","The driver changed. You have left the shuttle."),b.stop);
          if(motion?.bus===b)motion=null;
          b.taken=true;b.mesh.visible=false;if(b.label)b.label.visible=false;
          FleetModels.door(body,1,0);FleetModels.door(body,10,0);b.doorFraction=0;
          FleetModels.occupant(body,1,false);
          body.removeFromParent();body.position.set(0,0,0);body.rotation.set(0,0,0);
          return {mesh:body,restore(){
            b.mesh.add(body);body.position.set(0,-1.5,0);body.rotation.set(0,0,0);body.scale.set(1,1,1);
            delete body.userData.vp;b.sPrev=null;b.delay=0;b.tripClock=null;b.holdReq=0;
            b.taken=false;b.mesh.visible=true;FleetModels.occupant(body,0,true);
          }};
        }};
      records.set(b,car);
    }
    if(!car.lease){car.x=b.x;car.z=b.z;car.ry=b.mesh.rotation.y;car.y=b.mesh.position.y-1.5;}
    return car;
  });
}
window.CampusCars.registerDynamic(shuttleRecords);
function localToWorld(body,p){return body.localToWorld(new THREE.Vector3(p.x,p.y,p.z));}
function passenger(b,leaving){
  const g=window.__g,body=bodyOf(b);if(!g||!body||b.taken)return;
  const slot=leaving?10:1,door=localToWorld(body,FleetModels.entry(body,slot));
  const P=g.P,point=new THREE.Vector3(P.x,g.standingHeight(P.x,P.z),P.z);
  // Distant boarding buttons retain their reach. Animate only the final steps at the actual door.
  const dx=point.x-door.x,dz=point.z-door.z,len=Math.hypot(dx,dz);
  if(len>3.4){point.x=door.x+3.4*dx/len;point.z=door.z+3.4*dz/len;}
  point.y=g.standingHeight(point.x,point.z);
  motion={bus:b,slot,point,leaving,age:0};
  if(leaving)FleetModels.occupant(body,1,false);
}
function walking(dt,visible){
  if(!motion)return;
  const m=motion,b=m.bus,g=window.__g,body=bodyOf(b);m.age+=dt;
  if(b.taken||m.age>=1.42||g.P.inside||window.Vehicles?.riding()){
    if(!b.taken&&!m.leaving&&g.P.riding===b)FleetModels.occupant(body,1,true);
    motion=null;return;
  }
  const door=localToWorld(body,FleetModels.entry(body,m.slot));
  const inStep=body.worldToLocal(door.clone());inStep.x+=.86;inStep.y+=.46;
  const inside=localToWorld(body,inStep);
  const t=Math.min(1,Math.max(0,(m.age-.17)/1.1)),u=m.leaving?1-t:t;
  const avatar=g.P.obj;
  if(u<.70)avatar.position.lerpVectors(m.point,door,u/.70);
  else avatar.position.lerpVectors(door,inside,(u-.70)/.30);
  avatar.position.y+=Math.abs(Math.sin(u*Math.PI*4))*.055;
  const a=u<.70?m.point:door,c=u<.70?door:inside;
  avatar.rotation.y=Math.atan2(c.x-a.x,c.z-a.z)+(m.leaving?Math.PI:0);
  avatar.visible=visible&&u<.98;
}
function doors(b,dt){
  if(b.taken)return;
  const body=bodyOf(b);if(!body)return;
  const open=b.wait>0||motion?.bus===b;
  const old=b.doorFraction??0,target=open?1:0;
  const next=old+Math.sign(target-old)*Math.min(Math.abs(target-old),dt*2.8);
  if(next!==old){FleetModels.door(body,1,next);FleetModels.door(body,10,next);b.doorFraction=next;}
}
function makePatrol(){
  const T=THREE,g=window.__g,car=FleetModels.create("avante",0xf2f4f4);
  car.name="shuttle-police";FleetModels.occupant(car,0,true);
  const bar=new T.BoxGeometry(.39,.115,.20);
  const lights=[0xe72e35,0x3986ff].map((color,i)=>{
    const lamp=new T.Mesh(bar,new T.MeshBasicMaterial({color}));
    lamp.position.set(i?.22:-.22,1.49,.10);car.add(lamp);return lamp;
  });
  // Roof strobes and quarter-panel markings identify the existing Avante body as a patrol car.
  const blue=new T.MeshBasicMaterial({color:0x1e5aab}),yellow=new T.MeshBasicMaterial({color:0xe9bc43});
  const marking=new T.BoxGeometry(.012,.135,1.30),accent=new T.BoxGeometry(.014,.055,.80);
  for(const side of [-1,1]){
    const stripe=new T.Mesh(marking,blue),chevron=new T.Mesh(accent,yellow);
    stripe.position.set(side*.916,.75,-.11);chevron.position.set(side*.922,.84,-.28);
    car.add(stripe,chevron);
  }
  const badge=g.makeLabel(L("경찰","Police"));badge.position.y=2.5;badge.scale.multiplyScalar(.32);car.add(badge);g.scene.add(car);
  return {car,lights,badge,marking,accent,blue,yellow,age:0,refresh:0,route:[],officer:null,arrived:false};
}
function approachOnBusLine(car){
  const g=window.__g,b=g.buses.find(b=>records.get(b)?.id===car.id);
  if(!b)return null;
  const line=b.line;
  let nearest=Infinity,along=0;
  for(let i=1;i<line.pts.length;i++){
    const [ax,az]=line.pts[i-1],[bx,bz]=line.pts[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz;
    if(!len2)continue;
    const t=Math.max(0,Math.min(1,((car.x-ax)*dx+(car.z-az)*dz)/len2));
    const d=Math.hypot(ax+dx*t-car.x,az+dz*t-car.z);
    if(d<nearest){nearest=d;along=line.cum[i-1]+Math.sqrt(len2)*t;}
  }
  if(nearest>20)return null;
  return Array.from({length:13},(_,i)=>g.SH.linePt(line,along-45+i*3));
}
function onTheft(car){
  if(car?.model!=="shuttle")return;
  const g=window.__g;if(!g)return;
  if(!patrol){
    patrol=makePatrol();
    // Pick an approach from the shuttle's own route, even when its current stop is on a one-way road.
    const offsets=[46,-46,34,-34];
    let road=null;
    for(const offset of offsets){
      const x=car.x+Math.sin(car.yaw??car.ry??0)*offset,z=car.z+Math.cos(car.yaw??car.ry??0)*offset;
      const path=window.Roads?.drivingRoute?.(x,z,car.x,car.z);
      if(path?.points?.length>1&&path.distance>12&&path.distance<180){road=path.points;break;}
    }
    road??=approachOnBusLine(car);
    const yaw=car.yaw??car.ry??0;
    const p=road?.[0]??[car.x-Math.sin(yaw)*10,car.z-Math.cos(yaw)*10];
    const ahead=road?.[1];patrol.car.rotation.y=ahead?Math.atan2(ahead[0]-p[0],ahead[1]-p[1]):yaw;
    patrol.car.position.set(p[0],g.standingHeight(...p),p[1]);patrol.route=road?.slice(1)??[];patrol.refresh=2;
  }
  patrol.id=car.id;patrol.age=0;
  g.toast(L("셔틀 탈취 신고가 접수되어 경찰이 출동합니다.","Police have been dispatched for the stolen shuttle."));
}
function clearPatrol(){
  const p=patrol;if(!p)return;
  p.car.removeFromParent();
  p.badge.material.map?.dispose();p.badge.material.dispose();
  for(const part of [p.marking,p.accent,p.blue,p.yellow])part.dispose();
  p.lights[0].geometry.dispose();for(const lamp of p.lights)lamp.material.dispose();
  if(p.officer){window.ASSETS?.disposeCharacter?.(p.officer);p.officer.removeFromParent();}
  patrol=null;
}
function patrolUnit(){
  if(!patrol)return null;
  const {x,z}=(patrol.officer||patrol.car).position;
  return {x,z,onFoot:!!patrol.officer};
}
function pursue(dt,target){
  if(!patrol)return;
  const p=patrol,g=window.__g,P=target,pos=p.car.position;
  p.age+=dt;p.refresh-=dt;
  p.lights.forEach((l,i)=>{l.visible=((Math.floor(p.age*6)+i)%2)===0;});
  const gap=Math.hypot(P.x-pos.x,P.z-pos.z);
  if(gap<=12&&!p.arrived){
    p.arrived=true;p.officer=ASSETS.makePerson("staff",{top:"#33496b",bot:"#19283e",extra:["cap"],hatc:"#19283e"});
    p.officer.name="shuttle-police-officer";g.scene.add(p.officer);
    p.officer.position.set(pos.x+1.5,g.standingHeight(pos.x+1.5,pos.z),pos.z);
    FleetModels.occupant(p.car,0,false);
    g.toast(L("경찰이 도착했습니다. 셔틀을 세워 주세요.","Police have arrived. Pull the shuttle over."));
  }
  if(p.officer){
    const o=p.officer.position,dx=P.x-o.x,dz=P.z-o.z,d=Math.hypot(dx,dz);
    if(d>2.6&&d<15){const step=Math.min(d-2.6,dt*2.9);o.x+=dx/d*step;o.z+=dz/d*step;o.y=g.standingHeight(o.x,o.z);p.officer.rotation.y=Math.atan2(dx,dz);}
    if(gap<18)return;
    window.ASSETS?.disposeCharacter?.(p.officer);p.officer.removeFromParent();p.officer=null;p.arrived=false;
    FleetModels.occupant(p.car,0,true);
  }
  if(p.refresh<=0){
    const path=window.Roads?.drivingRoute?.(pos.x,pos.z,P.x,P.z);
    if(path)p.route=path.points.slice(1);p.refresh=2;
  }
  let travel=dt*29;
  while(p.route.length&&travel>0){
    const [x,z]=p.route[0],dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz);
    const step=Math.min(d,travel);if(d>.001){pos.x+=dx/d*step;pos.z+=dz/d*step;p.car.rotation.y=Math.atan2(dx,dz);}
    travel-=step;if(step>=d)p.route.shift();
  }
  VehPose.pose(p.car,pos.x,pos.z,p.car.rotation.y,VehPose.CAR);
}
function frame(dt,visible){
  const g=window.__g;if(!g||!g.speed)return;
  for(const b of g.buses)doors(b,dt);
  walking(dt,visible);
}
window.FleetTransit={passenger,frame,onTheft,patrolUnit,pursue,clearPatrol};
})();
