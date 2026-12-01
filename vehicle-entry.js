// Play a takeover with the clothes and limbs of the two people at the door.
// Both the ordinary campus cars and the network replicas use merged bodywork.
(function(){
"use strict";
const scenes=new Set(),hidden=new Set(),entering=new Set();
const unit=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{n=unit(n);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
function local(car,side,forward){
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  return {x:car.x+c*side+s*forward,z:car.z-s*side+c*forward};
}
function actor(body){
  const original=body?.userData.model||body;
  if(!original||original.userData.basicPeer){
    const colour=original?.children[0]?.material?.color?.getHexString();
    const model=ASSETS.makePerson(original?"fresh":"staff",{top:colour?"#"+colour:"#43647c",lite:true,h:1});
    ASSETS.forget(model);
    return {model,rig:model.userData.rig,dispose:()=>ASSETS.disposeCharacter(model)};
  }
  // Copy the transforms, retaining the character's shared geometry and materials.
  // Three's Object3D.clone serializes userData, which here contains live rig nodes.
  const parts=new Map();
  function copy(node){
    const o=node.isMesh?new THREE.Mesh(node.geometry,node.material):new THREE.Group();
    parts.set(node,o);o.position.copy(node.position);o.quaternion.copy(node.quaternion);
    o.scale.copy(node.scale);o.castShadow=node.castShadow;o.visible=node.visible;
    for(const child of node.children)if(!child.isSprite&&!child.isLine) o.add(copy(child));
    return o;
  }
  const model=copy(original);model.visible=true;original.getWorldScale(model.scale);
  const rig={},source=original.userData.rig;
  for(const key of ["aL","aR","lL","lR"]){
    const limb=parts.get(source?.[key]);if(limb){limb.visible=true;rig[key]=limb;}
  }
  return {model,rig};
}
// Use exactly the hinge (or sliding track) attached to the vehicle being entered.
const transitions=new Set(),movingSeats=new WeakMap(),movingDoors=new WeakMap();
// A centre passenger can board through the same opening as a window passenger.
// Releasing one animation must not shut the door on the other one.
function doorMotion(scene,index,fraction){
  const mesh=scene.mesh,key=FleetModels.doorKey(mesh,index);
  if(key===null)return;
  let doors=movingDoors.get(mesh),users=doors?.get(key);
  if(fraction>0){
    if(!doors)movingDoors.set(mesh,doors=new Map());
    if(!users)doors.set(key,users=new Map());
    users.set(scene,fraction);
  }else{
    if(!users||!users.delete(scene))return;
    if(!users.size)doors.delete(key);
  }
  let open=0;
  for(const f of users.values())open=Math.max(open,f);
  FleetModels.door(mesh,index,open);
}
function setBoardingSeat(mesh,index,busy){
  if(!mesh)return;
  let seats=movingSeats.get(mesh);if(!seats){seats=new Set();movingSeats.set(mesh,seats);}
  if(busy){seats.add(index);FleetModels.occupant(mesh,index,false);}
  else seats.delete(index);
}
// Anchor the convertible's real character to the same seat used by the fallback silhouette.
const seatedModels=new WeakMap();
let emptyGeometry;
function seatAvatar(mesh,index,body){
  if(!mesh||mesh.userData.fleetId!=="sl63")return;
  const point=mesh.getObjectByName("occupant-"+index);if(!point)return;
  const original=body?.userData.model||body,old=seatedModels.get(point);
  if(old?.source===original)return;
  if(old){
    old.model.removeFromParent();old.dispose?.();point.geometry=old.geometry;seatedModels.delete(point);
  }
  if(!original?.userData.rig&&!original?.userData.basicPeer)return;
  const person=actor(body);
  const m=person.model;
  m.position.set(0,-.68,-.04);m.scale.setScalar(.83);m.rotation.set(0,0,0);
  pose(person,-.04,index===0?.91:.46,1.07);
  seatedModels.set(point,{source:original,model:m,dispose:person.dispose,geometry:point.geometry});
  point.geometry=emptyGeometry||=new THREE.BufferGeometry();point.add(m);
}
function transition(g,car,mesh,body,index,leaving=false,dest=null){
  if(!mesh||!body||!window.ASSETS?.makePerson)return;
  for(const a of [...transitions])if(a.body===body)endTransition(a);
  const person=actor(body),entry=FleetModels.entry(mesh,index),seat=FleetModels.seat(mesh,index);
  if(!entry||!seat){person.dispose?.();return;}
  const outside=dest||mesh.localToWorld(entry.clone());
  const seq={g,car,mesh,body,index,person,seat,entry,outside,leaving,time:0};
  setBoardingSeat(mesh,index,true);g.scene.add(person.model);transitions.add(seq);hidden.add(body);if(!leaving)entering.add(body);
  stepTransition(seq,0);
}
// Follow the moving door until the character clears its sill, then land independently.
function bail(g,car,mesh,index,body,dest,kmh,land){
  if(!g||!mesh||!body||!dest||!Number.isFinite(kmh)||!window.ASSETS?.makePerson)return false;
  cancelBoarding(body);
  for(const other of scenes)if(other.body===body)finish(other);
  const person=actor(body);
  const nearSide=Math.sign((dest.x-car.x)*Math.cos(car.yaw)-(dest.z-car.z)*Math.sin(car.yaw))||1;
  const sill=FleetModels.entry(mesh,index)||new THREE.Vector3(nearSide,0,0);
  const side=Math.sign(sill.x)||nearSide;
  const seat=FleetModels.seat(mesh,index)||new THREE.Vector3(0,.87,0);
  mesh.localToWorld(seat);mesh.localToWorld(sill);seat.y-=.6;
  const impact=unit((Math.abs(kmh)-12)/88),yaw=car.yaw+(kmh<0?Math.PI:0);
  const seq={g,car,mesh,index,body,person,seat,sill,outside:{x:dest.x,z:dest.z},leaving:true,time:0,
    jump:{land,landed:false,fatal:false,kmh,yaw,impact,flight:.34+.16*impact,local:body===g.P.obj,
      x:dest.x,z:dest.z,travel:0,side,lastX:mesh.position.x,lastZ:mesh.position.z,
      floor:g.standingHeight(dest.x,dest.z)}};
  person.model.name="vehicle-bail-actor";person.model.rotation.order="YXZ";
  g.scene.add(person.model);transitions.add(seq);hidden.add(body);FleetModels.occupant(mesh,index,false);
  stepBail(seq,0);return true;
}
function touchdown(s){
  const b=s.jump;
  if(b.landed)return;
  b.landed=true;
  if(b.local){s.g.P.x=b.x;s.g.P.z=b.z;s.g.P.yaw=b.yaw;}
  b.fatal=typeof b.land==="function"?!!b.land():!!b.land;
}
function slide(s,distance){
  const b=s.jump,g=s.g;
  const steps=Math.ceil(distance/.23);
  for(let i=0;i<steps;i++){
    const x=b.x+Math.sin(b.yaw)*distance/steps,z=b.z+Math.cos(b.yaw)*distance/steps;
    if(!g.walkable(x,z)||g.buildingAt(x,z,.24)||window.EngineeringFalls?.crossesFace?.(b.x,b.z,x,z)||
      Math.abs(g.standingHeight(x,z)-g.standingHeight(b.x,b.z))>.55){b.blocked=true;break;}
    b.x=x;b.z=z;
  }
}
function stepBail(s,dt){
  s.time+=dt;
  const b=s.jump,p=s.g.P,m=s.person.model;
  if(b.local&&(p.inside||p.riding||Math.hypot(p.x-b.x,p.z-b.z)>8)){endTransition(s,true);return;}
  const t=unit((s.time-.18)/b.flight);
  doorMotion(s,s.index,smooth(s.time/.18)*(1-smooth((t-.40)/.60)));
  if(!b.landed){
    const dx=s.mesh.position.x-b.lastX,dz=s.mesh.position.z-b.lastZ;
    const along=dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw);
    b.lastX=s.mesh.position.x;b.lastZ=s.mesh.position.z;
    // Network corrections and teleports do not carry a jumping character across the map.
    if(!b.blocked&&along>0&&Math.hypot(dx,dz)<(Math.abs(b.kmh)/1.2+8)*dt+1){
      slide(s,along*(1-smooth((t-.15)/.85)));
      if(b.local){p.x=b.x;p.z=b.z;}
    }
  }
  if(t<1){
    const across=smooth(t/.55),out=smooth((t-.25)/.75),floor=s.g.standingHeight(b.x,b.z);
    m.position.copy(s.seat).lerp(s.sill,across);
    m.position.x=mix(m.position.x+b.x-s.outside.x,b.x,out);
    m.position.z=mix(m.position.z+b.z-s.outside.z,b.z,out);
    const lift=.42*unit(Math.abs(b.kmh)/12)+.30*b.impact;
    m.position.y=mix(m.position.y+floor-b.floor,floor,out)+4*t*(1-t)*lift;
    m.visible=s.time>=.12;m.rotation.y=s.car.yaw+(b.yaw-s.car.yaw)*smooth(t);m.rotation.z=-b.side*.32*Math.sin(Math.PI*t);
    pose(s.person,.26*(1-out),.55*(1-t)+.6*Math.sin(Math.PI*t),.92*(1-out)+.55*Math.sin(Math.PI*t));
    return;
  }
  touchdown(s);
  if(!transitions.has(s))return;
  const age=s.time-.18-b.flight;
  if(!b.fatal&&Math.abs(b.kmh)<27){endTransition(s);return;}
  const duration=b.fatal ? .32 : .80+.72*b.impact;
  const u=unit(age/duration),progress=smooth(u),tuck=Math.sin(Math.PI*u);
  const travel=(b.fatal ? .55 : .80+1.75*b.impact)*u*(2-u);
  if(!b.blocked)slide(s,travel-b.travel);
  b.travel=travel;
  if(b.local&&!b.fatal){p.x=b.x;p.z=b.z;}
  const turn=2*Math.PI*progress,sin=Math.sin(turn),scale=m.scale.y;
  // Keep the turning body's centre above its ground track and its lowest point on the terrain.
  const pivot=b.fatal?0:(.90+.18*tuck)*scale*sin;
  m.position.set(b.x-Math.sin(b.yaw)*pivot,0,b.z-Math.cos(b.yaw)*pivot);
  m.rotation.set(0,b.yaw,b.fatal?-b.side*1.52*progress:b.side*.21*tuck,"YXZ");
  if(b.fatal)pose(s.person,.12*progress,.26,.12);
  else pose(s.person,turn,1.65*tuck,1.37*tuck,.1*tuck);
  (b.bounds||=new THREE.Box3()).setFromObject(m);
  m.position.y=s.g.standingHeight(b.x,b.z)-b.bounds.min.y;m.visible=true;
  if(u===1&&(!b.fatal||age>=2.7||b.local&&!window.Vitals?.fainting()))endTransition(s);
}
function endTransition(s,discardBail=false){
  if(s.jump&&!discardBail)touchdown(s);
  doorMotion(s,s.index,0);if(!s.jump)setBoardingSeat(s.mesh,s.index,false);
  if(!s.leaving)FleetModels.occupant(s.mesh,s.index,true);
  s.person.model.removeFromParent();s.person.dispose?.();
  hidden.delete(s.body);entering.delete(s.body);transitions.delete(s);
}
function stepTransition(s,dt){
  if(s.jump){stepBail(s,dt);return;}
  s.time+=dt;const t=s.time/.86;
  if(t>=1){endTransition(s);return;}
  const f=smooth((t-.18)/.56),blend=s.leaving?1-f:f;
  const inner=s.mesh.localToWorld(s.seat.clone()),sill=s.mesh.localToWorld(s.entry.clone()),m=s.person.model;
  const floor=s.g.standingHeight(s.outside.x,s.outside.z);
  // Step through the actual doorway before crossing the cabin to the seat.
  m.position.set(s.outside.x,floor,s.outside.z).lerp(sill,smooth(blend/.4));
  inner.y-=.6;
  m.position.lerp(inner,smooth((blend-.4)/.6));
  m.rotation.y=s.car.yaw;
  pose(s.person,.25*blend,.83*blend,.95*blend,Math.sin(t*Math.PI)*.22);
  m.visible=blend<.94;
  doorMotion(s,s.index,smooth(t/.24)*(1-smooth((t-.7)/.30)));
}
function pose(actor,lean,reach,knee,stride=0){
  if(!actor)return;
  const r=actor.rig;
  actor.model.rotation.x=lean;
  if(r.aL)r.aL.rotation.x=-reach+stride;
  if(r.aR)r.aR.rotation.x=-reach-stride;
  if(r.lL)r.lL.rotation.x=-knee-stride;
  if(r.lR)r.lR.rotation.x=-knee+stride;
}
function start(g,car,body,side,drop,newBody,mesh){
  if(!g||!window.ASSETS?.makePerson||!drop)return;
  if(Math.hypot(g.P.x-car.x,g.P.z-car.z)>110)return;
  for(const seq of [...scenes])if((body&&seq.body===body)||(newBody&&seq.newBody===newBody))finish(seq);
  for(const a of [...transitions])if(a.body===body||a.body===newBody)endTransition(a);
  const half=(FleetSpecs[car.model]?.width||1.8)/2;
  const victim=actor(body),entrant=newBody&&actor(newBody);
  victim.model.name="vehicle-ejected-driver";g.scene.add(victim.model);
  if(entrant){entrant.model.name="vehicle-entry-actor";g.scene.add(entrant.model);entering.add(newBody);hidden.add(newBody);}
  if(body)hidden.add(body);
  const inside=mesh&&FleetModels.seat(mesh,0),opening=mesh&&FleetModels.entry(mesh,0);
  side=opening?Math.sign(opening.x)||side:side;
  const seat=inside?mesh.localToWorld(inside):local(car,side*half*.48,.23);
  seat.y=(seat.y??g.standingHeight(car.x,car.z))-.6;
  const forward=opening?.z??.37;
  const beside=local(car,side*(half+.75),forward+.2);
  const contact=opening?mesh.localToWorld(opening):local(car,side*(half+.12),forward);
  contact.y??=g.standingHeight(contact.x,contact.z);
  const back=local(car,side*(half+1.12),forward+.55);
  const seq={g,car:{...car},body,newBody,victim,entrant,mesh,side,seat,beside,contact,back,
    drop:{x:drop.x,z:drop.z},walk:{x:drop.x,z:drop.z},elapsed:0};
  if(!body){
    const out=local(car,side*(half+4),-1.7);
    for(let i=1;i<=8;i++){
      const x=mix(drop.x,out.x,i/8),z=mix(drop.z,out.z,i/8);
      if(!g.walkable(x,z)||g.buildingAt(x,z,.2)||Math.abs(g.standingHeight(x,z)-g.standingHeight(seq.walk.x,seq.walk.z))>.55)break;
      seq.walk={x,z};
    }
  }
  setBoardingSeat(mesh,0,true);scenes.add(seq);animate(seq);
}
function animate(s){
  const {g,car,side,victim,entrant,mesh,seat,beside,contact,back,drop,walk,elapsed:t}=s;
  const reach=smooth((t-.15)/.36),pull=smooth((t-.5)/.52),board=smooth((t-1.02)/.43),close=smooth((t-1.39)/.29);
  const ground=(x,z)=>g.standingHeight(x,z);
  if(mesh&&t<=1.72)doorMotion(s,0,smooth(t/.32)*(1-close));
  const rise=smooth((t-1.08)/.55),stumble=Math.sin(pull*Math.PI*.5)*(1-rise);
  const walking=s.body?0:smooth((t-1.72)/1.85);
  const across=smooth(pull/.52),out=smooth((pull-.52)/.48);
  const vx=mix(mix(mix(seat.x,contact.x,across),drop.x,out),walk.x,walking);
  const vz=mix(mix(mix(seat.z,contact.z,across),drop.z,out),walk.z,walking);
  const vm=victim.model;vm.visible=t>.23;
  vm.position.set(vx,mix(mix(seat.y,contact.y,across),ground(vx,vz),out)+stumble*.25,vz);
  vm.rotation.order="YXZ";vm.rotation.y=car.yaw+(walk.x!==drop.x||walk.z!==drop.z?
    Math.atan2(Math.sin(Math.atan2(walk.x-drop.x,walk.z-drop.z)-car.yaw),Math.cos(Math.atan2(walk.x-drop.x,walk.z-drop.z)-car.yaw))*rise:0);
  vm.rotation.z=-side*1.12*stumble;
  pose(victim,-.13*stumble,.55*(1-rise),.93*(1-pull),walking>0&&walking<1?Math.sin(t*10)*.48:0);
  if(entrant){
    const step=smooth(board/.42),sit=smooth((board-.42)/.58);
    const ex=mix(mix(mix(mix(beside.x,contact.x,reach),back.x,pull),contact.x,step),seat.x,sit);
    const ez=mix(mix(mix(mix(beside.z,contact.z,reach),back.z,pull),contact.z,step),seat.z,sit);
    const m=entrant.model;m.visible=board<.95;m.rotation.order="YXZ";
    m.position.set(ex,mix(mix(ground(ex,ez),contact.y,step),seat.y,sit),ez);const inside=car.yaw-side*Math.PI/2;
    const faceVictim=Math.atan2(vx-ex,vz-ez),turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
    const heading=inside+turn(inside,faceVictim)*smooth((t-.42)/.3);
    m.rotation.y=heading+turn(heading,car.yaw)*board;
    pose(entrant,.35*reach*(1-pull)-.19*pull+.28*board,1.55*reach*(1-.55*pull),.15*reach+.75*board);
  }
  if(!s.seated&&t>=1.45){s.seated=true;setBoardingSeat(mesh,0,false);if(mesh)FleetModels.occupant(mesh,0,true);}
  if(s.newBody&&t>=1.67){entering.delete(s.newBody);hidden.delete(s.newBody);s.newBody=null;}
  if(s.body&&t>=1.68||!s.body&&t>=3.7)finish(s);
}
function camera(cam,g,body){
  if(!body||!hidden.has(body))return false;
  for(const s of scenes)if(s.body===body||s.newBody===body){
    const eye=local(s.car,s.side*5.9,-4.5),center=local(s.car,s.side*.91,.25);
    const floor=g.standingHeight(center.x,center.z);
    cam.position.set(eye.x,Math.max(floor+3.1,g.hAt(eye.x,eye.z)+1.4),eye.z);
    cam.lookAt(center.x,floor+.91,center.z);return true;
  }
  return false;
}
function finish(s){
  for(const a of [s.entrant,s.victim])if(a){a.model.removeFromParent();a.dispose?.();}
  if(s.mesh)doorMotion(s,0,0);
  if(!s.seated)setBoardingSeat(s.mesh,0,false);
  hidden.delete(s.body);hidden.delete(s.newBody);entering.delete(s.newBody);scenes.delete(s);
}
function cancelBoarding(body,discardBail=false){
  for(const a of [...transitions])if(a.body===body)endTransition(a,discardBail);
  for(const s of scenes)if(s.newBody===body)finish(s);
}
window.VehicleEntry={start,transition,bail,seatAvatar,camera,seatBusy(mesh,index){const seats=movingSeats.get(mesh);return index==null?!!seats?.size:!!seats?.has(index);},step(dt){if(!window.__g?.speed)return;for(const a of transitions)stepTransition(a,dt);for(const s of scenes){s.elapsed+=dt;animate(s);}},
  cancelBoarding,
  pulling:body=>hidden.has(body),boarding:body=>entering.has(body)};
})();
