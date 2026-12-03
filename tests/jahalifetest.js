// 자하연 물결과 잠자리(jaha-life.js) 브라우저 스모크: 쉬는 틈에 붙고, 자하연 곁에 서면 물결이 생기고, ?jahalife=on이면 잠자리가 보인다
// 사용: node tests/run.js tests/jahalifetest.js [출력폴더]
const {chromium}=require("playwright");
const URL=process.argv[2]+"?server=off&jahalife=on",OUT=process.argv[3]||".";
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});let fail=0;
  try{
    const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
    p.on("pageerror",e=>errs.push(e.message));
    await p.goto(URL,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.JahaLife&&JahaLife.ready,null,{timeout:480000});
    await p.evaluate(()=>{const G=window.__g,r=G.D.a.find(a=>a.t==="water"&&a.n==="자하연").p;let x=0,z=0;for(const q of r){x+=q[0];z+=q[1];}G.P.x=x/r.length+2;G.P.z=z/r.length;});
    await p.waitForFunction(()=>JahaLife.near&&JahaLife.rings>0,null,{timeout:90000});
    const r=await p.evaluate(()=>({...JahaLife,season:document.body.dataset.season,rings:__g.scene.getObjectByName("jaha-rings").visible}));
    console.log(JSON.stringify(r));
    await p.screenshot({path:OUT+"/jaha.png"});
    if(errs.length){fail=1;console.log("FAIL errors",errs.slice(0,3).join(" | "));}else console.log("PASS jaha-life");
  }catch(e){fail=1;console.log("FAIL",e.message);}
  await b.close();process.exit(fail);
})();
