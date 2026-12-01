// Close-range pursuit. The ordinary road follower and the officer continue to work while this loads.
(function(){
"use strict";
const T=THREE,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const L=(k,e)=>window.I18N?.L(k,e)??k;
const particles=new Set();
let cloudTexture;
function burst(origin){
  const g=window.__g;
  if(!cloudTexture){
    const c=document.createElement("canvas");c.width=c.height=64;const ctx=c.getContext("2d");
    const fill=ctx.createRadialGradient(32,32,1,32,32,32);
    fill.addColorStop(0,"#fff");fill.addColorStop(.38,"rgba(255,255,255,.96)");
    fill.addColorStop(.74,"rgba(255,255,255,.43)");fill.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=fill;ctx.fillRect(0,0,64,64);cloudTexture=new T.CanvasTexture(c);
  }
  const group=new T.Group();
  group.name="vehicle-wreck-burst";group.position.copy(origin);g.scene.add(group);
  for(let i=0;i<9;i++){
    const m=new T.SpriteMaterial({map:cloudTexture,transparent:true,depthWrite:false,color:0xffdf75});
    const s=new T.Sprite(m),a=i*2.4,r=i?.35+(i%3)*.23:0;
    s.userData.dx=Math.cos(a)*r;s.userData.dz=Math.sin(a)*r;s.userData.rise=1.1+i%4*.32;
    group.add(s);
  }
  particles.add({group,t:0});
}
function effects(dt){
  for(const e of particles){
    e.t+=Math.min(.1,dt);const t=e.t;
    if(t>1.2){for(const s of e.group.children)s.material.dispose();e.group.removeFromParent();particles.delete(e);continue;}
    for(const [i,s] of e.group.children.entries()){
      const m=s.material,data=s.userData,size=(i?1.25:2.2)*Math.min(1,t*17+.25)*(1+t*.75);
      s.position.set(data.dx*(.55+2*t),t*data.rise,data.dz*(.55+2*t));s.scale.set(size,size,1);
      m.color.setHex(t<.13?0xffe3a0:t<.35?0xff8529:t<.53?0xb94d25:0x4b4542);
      m.opacity=t<.45?.93:Math.max(0,(1.2-t)*.77);
    }
  }
}
function roadClear(g,x,z,target){
  const street=Roads.isRoad(x,z)||Roads.isCrosswalk(x,z);
  return !g.buildingAt(x,z,.75)&&(street||Math.hypot(x-target.x,z-target.z)<16&&g.walkable(x,z));
}
function approachClear(g,p,q){
  const span=Math.hypot(q.x-p.x,q.z-p.z),steps=Math.ceil(span/2);
  let previous=VehPose.h(p.x,p.z);
  for(let i=1;i<=steps;i++){
    const f=i/steps,x=p.x+(q.x-p.x)*f,z=p.z+(q.z-p.z)*f;
    const height=VehPose.h(x,z);
    if(!roadClear(g,x,z,q)||Math.abs(height-previous)>1.35)return false;previous=height;
  }
  return true;
}
function intercept(u,ride,dt,level){
  const d=window.Vehicles._D,g=window.__g,p=u.body.position;
  if(!ride.body||ride.body!==d.mesh||d.role!=="driver"||d.alt>2.4||!u.record.hp)return false;
  const dist=Math.hypot(d.x-p.x,d.z-p.z);
  if(dist>33){u.reverse=0;return false;}
  const back=u.reverse>0;
  if(!back){
    u.scan=(u.scan||0)-dt;
    if(u.scan<=0){u.scan=.23;u.clear=approachClear(g,p,d);}
    if(!u.clear)return false;
  }
  const predict=back?0:Math.min(.46,dist/32)*d.v;
  const tx=d.x+Math.sin(d.yaw)*predict,tz=d.z+Math.cos(d.yaw)*predict;
  const theta=Math.atan2(tx-p.x,tz-p.z)-u.yaw,turn=Math.atan2(Math.sin(theta),Math.cos(theta));
  const desired=back?-6.5:(18+level)*Math.max(0,Math.cos(turn));
  if(!back)u.yaw+=clamp(turn,-2.45*dt,2.45*dt);
  u.speed+=clamp(desired-u.speed,-16*dt,10*dt);
  const x=p.x+Math.sin(u.yaw)*u.speed*dt,z=p.z+Math.cos(u.yaw)*u.speed*dt;
  const contact=!back&&Vehicles.patrolContact(u.record,x,z,u.yaw,u.speed);
  if(contact){u.reverse=1.85;u.speed=0;u.contact=0;}
  else if(roadClear(g,x,z,d))VehPose.pose(u.body,x,z,u.yaw,VehPose.CAR);
  else{u.speed=0;u.clear=false;u.scan=.5;u.reverse=0;return false;}
  if(back){u.reverse=Math.max(0,u.reverse-dt);if(!u.reverse)u.speed=0;}
  return true;
}
function strike(u,dt,canHit,level){
  const officer=u.officer,p=window.__g.P;
  if(canHit&&!u.swing&&!u.hit){
    u.swing=.001;u.left=!u.left;u.hit=1.38;
    officer.rotation.y=Math.atan2(p.x-officer.position.x,p.z-officer.position.z);
  }
  if(!u.swing)return;
  const prev=u.swing;u.swing+=dt;
  const contactAt=.26,duration=.58,phase=Math.min(1,u.swing/duration);
  window.CampusContact?.posePunch(officer,phase,u.left);
  if(prev<contactAt&&u.swing>=contactAt&&canHit){
    const dx=p.x-officer.position.x,dz=p.z-officer.position.z;
    if(Math.cos(Math.atan2(dx,dz)-officer.rotation.y)>.35){
      const hit=window.Vitals?.hurt(9+2*level,{src:"patrol",why:L("순찰 경찰에게 붙잡힘","Caught by campus police")});
      if(hit?.dmg&&!hit.fainted)window.CampusContact?.shovePlayer(dx,dz,1.6);
    }
  }
  if(phase===1){u.swing=0;window.CampusContact?.posePunch(officer,0,u.left);}
}
function remoteOfficer(entry,point,dt){
  let model=entry.officer;
  if(!point){
    if(model){model.removeFromParent();window.ASSETS?.disposeCharacter?.(model);entry.officer=null;}
    return;
  }
  const g=window.__g;
  if(!model){
    model=entry.officer=FleetTransit.makeOfficer();model.name="remote-patrol-officer";
    model.position.set(point.x,g.standingHeight(point.x,point.z),point.z);g.scene.add(model);
  }
  const k=1-Math.exp(-12*dt),p=model.position;
  p.x+=(point.x-p.x)*k;p.z+=(point.z-p.z)*k;p.y=g.standingHeight(p.x,p.z);
  model.rotation.y+=Math.atan2(Math.sin(point.yaw-model.rotation.y),Math.cos(point.yaw-model.rotation.y))*k;
  const passed=(performance.now()-entry.received)/1000;
  const phase=point.swing?clamp((Math.abs(point.swing)+passed)/.58,0,1):0;
  if(phase<1&&(phase||model.userData.contactPose))window.CampusContact?.posePunch(model,phase,point.swing<0);
  if(phase===1&&model.userData.contactPose)window.CampusContact?.posePunch(model,0,point.swing<0);
}
window.FleetIntercept={burst,effects,intercept,strike,remoteOfficer};
})();
