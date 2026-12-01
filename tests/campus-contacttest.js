// Real-time civilian responses, traffic sweeps and the player's existing HP/overwork path.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:900,height:620}}),errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    await page.goto(process.argv[2]+"?role=student&server=off&tut=0&gfx=low",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.CampusContact&&window.Vitals&&window.ASSETS?.traffic?.length&&window.Roads?.ready,null,{timeout:120000});
    const result=await page.evaluate(()=>{
      const g=__g,P=g.P,contact=CampusContact;GameMenu.hideTitle();GameMenu.close();g.closeCard();g.setSpeed(1);
      const t=ASSETS.traffic.find(t=>t.o.visible&&t.o.name==="avante"),m=t.o;
      const rr=m.rotation.y,x=m.position.x,z=m.position.z,forward={x:Math.sin(rr),z:Math.cos(rr)};
      function spot(dist,side=0){return {x:x+forward.x*dist+side*forward.z,z:z+forward.z*dist-side*forward.x};}
      function setPlayer(p,yaw){P.x=p.x;P.z=p.z;P.obj.position.set(p.x,g.standingHeight(p.x,p.z),p.z);P.yaw=P.obj.rotation.y=yaw;P.inside=null;P.mt=null;}
      const n=g.npcs.find(n=>n.obj.userData.model?.userData.rig);
      function citizen(p){Object.assign(n,{loc:null,vis:true,x:p.x,z:p.z,path:[]});n.obj.visible=true;n.obj.position.set(n.x,g.standingHeight(n.x,n.z),n.z);}
      setPlayer(spot(8),rr);citizen(spot(9.1));Vitals.hp=Vitals.max;
      const hp=Vitals.hp;
      window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyF",key:"f",bubbles:true}));
      for(let i=0;i<7;i++)contact.frame(.045);
      const reacted=!!n.contactActive,wanted=Vehicles.wanted().level;
      for(let i=0;i<28;i++)contact.frame(.04);
      const counter=hp-Vitals.hp;
      // Step the same traffic mesh from clear of the player into contact. Its
      // signed displacement, altitude and actual local footprint are sampled.
      setPlayer(spot(36),rr);contact.frame(.04);
      setPlayer(spot(0),rr);const a=spot(-4);m.position.set(a.x,g.standingHeight(a.x,a.z),a.z);
      const before=Vitals.hp;
      contact.frame(.05);let peak=0;
      for(let i=0;i<13;i++){const q=spot(-4+i*.58);m.position.set(q.x,g.standingHeight(q.x,q.z),q.z);contact.frame(.05);peak=Math.max(peak,P.obj.position.y-g.standingHeight(P.x,P.z));}
      const oneHit=before-Vitals.hp;
      for(let i=0;i<55;i++)contact.frame(.04);
      const travel=Math.hypot(P.x-x,P.z-z);
      const recovered=!P.contactActive,stillHP=Vitals.hp;
      // Touching a batched walker temporarily creates their individual rig, then releases it.
      const w=Crowd.walkers.find(w=>w.st);if(!w)throw Error("No campus crowd");
      const spotW=spot(22),beside=spot(23.2);setPlayer(spotW,rr);
      Object.assign(w,{x:beside.x,z:beside.z,vis:true});
      window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyF",key:"f",bubbles:true}));
      for(let i=0;i<9;i++)contact.frame(.04);
      const promoted=w.contactActive;setPlayer(spot(46),rr);
      for(let i=0;i<20;i++)contact.frame(.04);
      const released=!w.contactActive;
      // Lethal traffic uses the exact same overwork overlay as other HP loss.
      const back=spot(-5);m.position.set(back.x,g.standingHeight(back.x,back.z),back.z);
      setPlayer(spot(0),rr);Vitals.hp=1;contact.frame(.05);
      for(let i=0;i<10;i++){const q=spot(-5+i*.7);m.position.set(q.x,g.standingHeight(q.x,q.z),q.z);contact.frame(.05);}
      return {reacted,wanted,counter,peak,oneHit,travel,recovered,stillHP,before,promoted,released,overwork:Vitals.fainting()&&!document.getElementById("vt-faint").hidden};
    });
    assert(result.reacted&&result.wanted>0&&result.counter>0,JSON.stringify(result));
    assert(result.oneHit>0&&result.peak>.45&&result.travel>1&&result.recovered&&result.stillHP===result.before-result.oneHit,JSON.stringify(result));
    assert(result.promoted&&result.released&&result.overwork,JSON.stringify(result));
    assert.deepEqual(errors,[]);console.log("PASS civilian counterpunch, crime, single impact, launch and recovery",result);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
