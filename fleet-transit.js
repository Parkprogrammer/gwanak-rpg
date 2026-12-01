// The timetable owns a shuttle until a driver claims its actual vehicle body.
(function(){
"use strict";
const L=(ko,en)=>window.I18N?.L(ko,en)??ko;
const records=new Map();
const bodyOf=b=>b.mesh.userData.fleetBody;
let motion=null;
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
const units=new Map();
let serial=0;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const patrolCars=()=>Array.from(units.values(),u=>u.record).filter(c=>!c.taken);
window.CampusCars.registerDynamic(patrolCars);
function nearestStreet(g,target){
  let best=null,distance=Infinity;
  for(const r of g.D.r){
    if(!/^(primary|secondary|tertiary|residential|unclassified|living_street|service)(?:_link)?$/.test(r.t)||r.tu)continue;
    for(let i=1;i<r.p.length;i++){
      const [x,z]=r.p[i-1],dx=r.p[i][0]-x,dz=r.p[i][1]-z;
      const t=Math.max(0,Math.min(1,((target.x-x)*dx+(target.z-z)*dz)/(dx*dx+dz*dz||1)));
      const nx=x+dx*t,nz=z+dz*t,d=(target.x-nx)**2+(target.z-nz)**2;
      if(d<distance){distance=d;best={x:nx,z:nz,yaw:Math.atan2(dx,dz)};}
    }
  }
  return best;
}
function approach(target){
  const g=window.__g,street=nearestStreet(g,target);if(!street)return null;
  const behind=street.yaw+(Math.cos(street.yaw-target.yaw)>0?Math.PI:0);
  for(let i=0;i<12;i++){
    const a=behind+Math.PI*(i%2+.17*Math.floor(i/2)+units.size*.33);
    const r=i<8?45:75,x=street.x+Math.sin(a)*r,z=street.z+Math.cos(a)*r;
    const path=window.Roads?.drivingRoute?.(x,z,street.x,street.z),p=path?.points[0];
    if(path&&path.distance>=22&&path.distance<270&&Math.hypot(p[0]-target.x,p[1]-target.z)>16&&
       ![...units.values()].some(u=>!u.record.taken&&Math.hypot(p[0]-u.record.x,p[1]-u.record.z)<12))return path.points;
  }
  return null;
}
function syncPose(u){
  const car=u.record,p=u.body.position;
  Object.assign(car,{x:p.x,y:p.y,z:p.z,ry:u.yaw,v:u.speed,npcDriver:!u.officer&&car.hp>0});
  if(u.online){
    const o=u.officer,officer=o?{x:o.position.x,z:o.position.z,yaw:o.rotation.y,swing:(u.left?-1:1)*(u.swing||0)}:null;
    window.__net?.rides?.patrolPose(car.id,{x:car.x,z:car.z,yaw:car.ry,v:car.v,npcDriver:car.npcDriver,officer});
  }
}
function driverDoor(u){
  const p=FleetModels.entry(u.body,0);
  return u.body.localToWorld(p);
}
function makeOfficer(){
  return window.ASSETS?.makePerson?.("staff",{top:"#243d59",bot:"#172739",extra:["cap"],hatc:"#172739"})||window.__g.person("#243d59");
}
function officerOut(u){
  if(u.officer)return;
  const g=window.__g,p=driverDoor(u),o=makeOfficer();
  const [x,z]=g.freeSpot(p.x,p.z,u.body.position.x,u.body.position.z);
  o.name="patrol-officer";o.position.set(x,g.standingHeight(x,z),z);g.scene.add(o);
  u.officer=o;u.swing=0;u.footPath=[];u.walkClock=0;u.speed=0;u.doorTime=.9;
  FleetModels.occupant(u.body,0,false);FleetModels.door(u.body,0,1);
}
function unseat(u){
  if(!u.officer)return;
  u.officer.removeFromParent();window.ASSETS?.disposeCharacter?.(u.officer);u.officer=null;
}
let combatRequest=0;
const pendingBursts=[],lastBurst=new WeakMap();
function wreckEffect(body){
  if(!body?.parent)return;
  const now=performance.now();if(now-(lastBurst.get(body)??-Infinity)<1400)return;
  lastBurst.set(body,now);
  const point=body.localToWorld(new THREE.Vector3(0,.65,1));
  if(window.FleetIntercept){FleetIntercept.burst(point);return;}
  if(pendingBursts.length>=8)pendingBursts.shift();
  pendingBursts.push({point,now});loadIntercept();
}
function loadIntercept(){
  if(window.FleetIntercept||performance.now()<combatRequest)return;
  combatRequest=Infinity;
  const script=document.createElement("script");script.src="fleet-intercept.js";
  script.onerror=()=>{pendingBursts.length=0;combatRequest=performance.now()+3000;script.remove();};
  script.onload=()=>{
    for(const b of pendingBursts)if(performance.now()-b.now<1200)window.FleetIntercept?.burst(b.point);
    pendingBursts.length=0;script.remove();
  };
  document.head.append(script);
}
function dispatch(target){
  const g=window.__g,path=approach(target);if(!path)return false;
  const [x,z]=path[0],next=path[1],yaw=Math.atan2(next[0]-x,next[1]-z);
  const net=window.__net?.rides,online=!!net?.enabled();
  const id=online?net.patrolSpawn({x,z,yaw,npcDriver:true}):"p:local:"+(++serial);
  if(!id)return false;
  // Replace the oldest dismounted unit only when every response car has been lost.
  if(units.size>=3){
    const retired=[...units.values()].find(u=>u.record.taken||!u.record.hp);
    if(retired)dropUnit(retired.record.id,true);
  }
  loadIntercept();
  const body=FleetModels.create("ioniq5police");body.name="patrol-car";
  FleetModels.occupant(body,0,true);g.scene.add(body);VehPose.pose(body,x,z,yaw,VehPose.CAR);
  const u={body,yaw,online,path:path.slice(1),speed:0,refresh:1,flash:0,doorTime:0,contact:0,hit:0,
    lights:[body.getObjectByName("patrol-red"),body.getObjectByName("patrol-blue")]};
  const c=u.record={id,model:"ioniq5police",source:"patrol",mesh:body,hp:100,npcDriver:true,taken:false,
    visible:()=>!c.taken&&body.visible,
    take(){
      if(c.taken)return null;
      const driven=!u.officer;
      officerOut(u);c.taken=true;u.doorTime=0;FleetModels.door(body,0,0);
      u.lights.forEach(l=>{if(l)l.visible=false;});
      if(driven)u.hit=2;
      return {mesh:body,restore(){body.removeFromParent();}};
    },
    patrolImpact(loss){
      if(c.taken||!c.hp)return;
      c.hp=Math.max(0,c.hp-loss);u.speed=0;u.contact=1.45;
      window.Vehicles?.paintCondition(body,c.hp);
      if(c.hp===0){wreckEffect(body);officerOut(u);}
    }};
  units.set(id,u);syncPose(u);return true;
}
function dropUnit(id,notify){
  const u=units.get(id);if(!u)return;
  units.delete(id);unseat(u);
  if(!u.record.taken){
    if(notify&&u.online)window.__net?.rides?.patrolRemove(id);
    window.Vehicles?.paintCondition(u.body,100);u.body.removeFromParent();
  }
}
function clearPatrol(){for(const id of units.keys())dropUnit(id,true);}
function sight(g,p,target){
  const d=gap(p,target);if(target.inside||d>64)return false;
  for(let t=2;t<d;t+=2)if(g.buildingAt(p.x+(target.x-p.x)*t/d,p.z+(target.z-p.z)*t/d,.12))return false;
  return true;
}
function moveOfficer(u,goal,dt){
  const g=window.__g,p=u.officer.position;
  u.walkClock-=dt;
  // Sample each short step for walls and steep drops; use the walking graph around buildings.
  const clear=(a,b)=>{
    const d=gap(a,b),n=Math.max(1,Math.ceil(d/1.0));let y=p.y;
    for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,h=g.standingHeight(x,z);
      if(!g.walkable(x,z)||g.buildingAt(x,z,.20)||Math.abs(h-y)>.80)return false;y=h;}
    return true;
  };
  const direct=gap(p,goal)<16&&clear(p,goal);
  if(!direct&&u.walkClock<=0){
    u.walkClock=1;const nodes=g.astar(g.nearestNode(p.x,p.z),g.nearestNode(goal.x,goal.z),false)||[];
    u.footPath=nodes.map(i=>g.NODES[i]).filter(Boolean);
  }
  while(u.footPath.length&&Math.hypot(u.footPath[0][0]-p.x,u.footPath[0][1]-p.z)<1.1)u.footPath.shift();
  const next=!direct&&u.footPath[0],dx=(next?next[0]:goal.x)-p.x,dz=(next?next[1]:goal.z)-p.z,d=Math.hypot(dx,dz);
  if(d<.75)return;
  const speed=Math.min(d,dt*7.2),b={x:p.x+dx/d*speed,z:p.z+dz/d*speed};
  if(clear(p,b)){p.set(b.x,g.standingHeight(b.x,b.z),b.z);u.officer.rotation.y=Math.atan2(dx,dz);}
  else u.walkClock=0;
}
function pursue(u,dt,target,seen,level,ride){
  const g=window.__g,P=g.P,c=u.record,body=u.body;
  u.hit=Math.max(0,u.hit-dt);
  if(!c.taken){
    u.flash+=dt;u.lights.forEach((l,i)=>{if(l)l.visible=(Math.floor(u.flash*6)+i)%2===0;});
    if(u.doorTime>0){u.doorTime=Math.max(0,u.doorTime-dt);FleetModels.door(body,0,Math.min(1,u.doorTime*3));}
  }
  if(u.officer){
    // The entry sequence animates a dressed double while the original is off screen.
    u.officer.visible=!window.VehicleEntry?.pulling(u.officer);
    if(!u.officer.visible)return;
    const pos=u.officer.position,returning=(ride.moving||ride.body)&&!c.taken&&c.hp>0&&seen;
    // Approach the nearest side of a stopped car instead of walking through its cabin.
    let goal=returning?driverDoor(u):target;
    if(!returning&&seen&&ride.body){
      const spec=FleetSpecs[ride.body.userData.fleetId];
      if(spec){
        const local=ride.body.worldToLocal(pos.clone());
        local.x=(Math.sign(local.x)||1)*(spec.width/2+.51);local.y=0;
        local.z=Math.max(-spec.length*.43,Math.min(spec.length*.43,local.z));
        goal=ride.body.localToWorld(local);
      }
    }
    if(returning&&gap(pos,goal)<1.45){
      unseat(u);FleetModels.occupant(body,0,true);u.doorTime=.9;u.refresh=0;syncPose(u);
    }else{
      const canHit=!ride.on&&seen&&gap(pos,P)<1.14&&Math.abs(pos.y-g.standingHeight(P.x,P.z))<1.4&&sight(g,pos,P);
      if(!canHit&&!u.swing)moveOfficer(u,goal,dt);
      window.FleetIntercept?.strike(u,dt,canHit,level);
      if(!c.taken)syncPose(u);
      return;
    }
  }
  if(c.taken)return;
  const p=body.position,d=gap(p,target);
  u.refresh-=dt;u.contact=Math.max(0,u.contact-dt);
  if(u.refresh<=0){
    u.refresh=1.35;
    const road=window.Roads?.drivingRoute?.(p.x,p.z,target.x,target.z);
    if(road)u.path=road.points.slice(1);
  }
  if(seen&&ride.body&&window.FleetIntercept?.intercept(u,ride,dt,level)){syncPose(u);return;}
  if(!ride.moving&&!ride.body&&(d<12||(!u.path.length&&d<150))){
    officerOut(u);syncPose(u);return;
  }
  // Keep the nose behind a stopped or slowly moving suspect. A fast target can be intercepted on its lane.
  const lead=ride.on?3.5:.75;
  const wantedSpeed=u.contact||!u.path.length||d<lead?0:Math.min(28+level,Math.max(4,(d-lead)*1.25));
  u.speed+=Math.max(-dt*14,Math.min(dt*7.8,wantedSpeed-u.speed));
  let travel=Math.min(dt*u.speed,Math.max(0,d-lead));
  while(u.path.length&&travel>0){
    const [x,z]=u.path[0],dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz),step=Math.min(dist,travel);
    if(dist>.001){p.x+=dx/dist*step;p.z+=dz/dist*step;u.yaw=Math.atan2(dx,dz);}
    travel-=step;if(step>=dist)u.path.shift();
  }
  VehPose.pose(body,p.x,p.z,u.yaw,VehPose.CAR);syncPose(u);
}
function status(){
  let cars=0;for(const u of units.values())if(!u.record.taken&&u.record.hp>0)cars++;
  return {units:units.size,cars};
}
function officerOf(id){return units.get(id)?.officer||null;}
function patrolHealth(id,hp){const u=units.get(id);if(u&&!u.record.taken&&hp<u.record.hp)u.record.patrolImpact(u.record.hp-hp);}
function seen(target){
  const g=window.__g;
  for(const u of units.values())if(sight(g,(u.officer||u.body).position,target))return true;
  return false;
}
function update(dt,target,visible,level,ride){loadIntercept();for(const u of units.values())pursue(u,dt,target,visible,level,ride);}
function frame(dt,visible){
  window.FleetIntercept?.effects(dt);
  const g=window.__g;if(!g||!g.speed)return;
  for(const b of g.buses)doors(b,dt);
  walking(dt,visible);
}
window.FleetTransit={wreckEffect,makeOfficer,loadIntercept,passenger,frame,patrolCars,dispatch,seen,update,status,clearPatrol,officerOf,patrolHealth,netPatrolEnded:id=>dropUnit(id,false)};
})();
