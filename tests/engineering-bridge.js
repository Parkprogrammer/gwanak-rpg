// node tests/run.js tests/engineering-bridge.js
// Fixed starting poses on the two approaches and courts. All measured motion
// uses the game's W key, collision step and camera at normal game speed.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const url=new URL(process.argv[2]);
url.search=new URLSearchParams({role:"staff",server:"off",tut:"0",gfx:"low"});
(async()=>{
  const browser=await chromium.launch({headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:780}});
    page.setDefaultTimeout(60000);
    page.on("pageerror",error=>console.error("page error",error.message));
    await page.goto(url.href,{waitUntil:"commit"});
    try{
      await page.waitForFunction(()=>window.EngineeringOverpass?.mesh&&window.Vehicles&&window.__rpg?.started,null,{timeout:240000});
    }catch(error){
      console.error("startup",await page.evaluate(()=>({loading:document.querySelector("#loading")?.innerText?.slice(-250),
        roads:window.Roads?.ready,bridge:window.EngineeringOverpass?.stats,started:window.__rpg?.started})));
      throw error;
    }
    console.log("bridge ready");
    const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    async function place(s,d,along,side,mounted=false){
      await page.evaluate(({s,d,along,side,mounted})=>{
        const g=__g,[a,b]=SportsPads.overpass.bridge,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
        const x=a[0]+s*ux-d*uz,z=a[1]+s*uz+d*ux;
        const yaw=Math.atan2(along*ux-side*uz,along*uz+side*ux);
        Object.assign(g.P,{x,z,yaw,mt:null,mtB:null,route:[]});
        g.P.obj.position.set(x,g.standingHeight(x,z),z);
        g.camYaw=yaw+Math.PI;
        if(mounted)Object.assign(Vehicles._D,{x,z,yaw,v:0,steer:0,spin:0,sideV:0});
      },{s,d,along,side,mounted});await frame();
    }
    async function move(seconds,goal){
      await page.keyboard.down("w");
      try{return await page.evaluate(({seconds,goal})=>new Promise(resolve=>{
        const [a,b]=SportsPads.overpass.bridge,L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
        const rows=[];let prev,elapsed=0;
        function sample(t){
          const g=__g,P=g.P,car=Vehicles._D,x=P.x-a[0],z=P.z-a[1];
          const row={s:x*ux+z*uz,d:z*ux-x*uz,y:car.on?car.mesh.position.y:P.obj.position.y,eye:g.camera.position.y};
          rows.push(row);if(prev!=null)elapsed+=Math.min(.1,(t-prev)/1000);prev=t;
          if(elapsed>=seconds||goal&&row[goal.axis]*goal.sign>=goal.at)resolve(rows);else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }),{seconds,goal});}finally{await page.keyboard.up("w");}
    }
    // Rent and mount from the normal shop before setting up the driving cases.
    await place(-10,0,1,0);
    await page.locator("#hx-vh").click();
    await page.locator('[data-v="rent:ray"]').click();
    await page.getByRole("button",{name:"바로 타기",exact:true}).click();
    await page.waitForFunction(()=>Vehicles.driving());
    console.log("Ray mounted");
    await page.setViewportSize({width:480,height:340});
    for(const sign of [1,-1]){
      await place(sign===1?-7:67,0,sign,0,true);
      const rows=await move(12,{axis:"s",sign,at:sign===1?65:5});
      assert.ok(sign*rows.at(-1).s>=(sign===1?65:5),"vehicle must pass both ends");
      const span=rows.filter(r=>r.s>=0&&r.s<=60);
      assert.ok(span.length>5);
      for(let i=1;i<span.length;i++){
        const ds=sign*(span[i].s-span[i-1].s);
        assert.ok(ds>=-.001&&Math.abs(span[i].y-span[i-1].y)<.13*Math.max(ds,0)+.10,"continuous deck grade");
      }
      console.log("drive",sign,span.length,"samples");
    }
    const half=await page.evaluate(()=>EngineeringOverpass.stats.half);
    const results={};
    for(const side of [-1,1]){
      await place(30,0,0,side,true);
      const rows=await move(3.2);
      results["car"+side]=Math.max(...rows.map(r=>r.d*side));
    }
    await place(30,0,1,0,true);await page.keyboard.press("e");await page.waitForFunction(()=>!Vehicles.riding());
    for(const side of [-1,1]){
      await place(30,0,0,side);
      const rows=await move(2.3);
      results["foot"+side]=Math.max(...rows.map(r=>r.d*side));
    }
    await place(34,17,0,-1);await page.keyboard.press("c");await page.waitForFunction(()=>__g.fpv);
    for(const side of [-1,1]){
      if(side===1)await page.evaluate(()=>{__g.camYaw+=Math.PI;});
      const rows=await move(12,{axis:"d",sign:side,at:16});
      const middle=rows.filter(r=>Math.abs(r.d)<4);
      assert.ok(middle.length&&rows.at(-1).d*side>=16,"must walk through to the opposite court");
      const ref=rows[0].y;
      results["under"+side]=Math.max(...middle.map(r=>Math.abs(r.y-ref)));
      assert.ok(middle.every(r=>Math.abs(r.eye-r.y-1.65)<.15),"camera must follow the walker's feet");
    }
    console.log("rails and court heights",JSON.stringify(results),"deck half-width",half);
    for(const side of [-1,1]){
      for(const who of ["car","foot"])assert.ok(results[who+side]>2&&results[who+side]<half+.25,who+" must stop at rail "+side);
      assert.ok(results["under"+side]<.35,"underpass must stay at court height");
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
