// A gate-side inventory of every gameplay building, including invisible picking proxies.
// Run with NODE_PATH pointing to Playwright: node tools/profile/buildings.cjs output.json [checkout] [all|906,301,...].
const fs=require('node:fs');
const path=require('node:path');
const {startServer,launchBrowser}=require('./common.cjs');
async function survey() {
  const root=path.resolve(process.argv[3]||'.');
  const server=await startServer(root);
  let browser;
  try {
    browser=await launchBrowser({runtime:true});
    const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,serviceWorkers:'block'});
    await context.routeWebSocket(/workers\.dev/,s=>s.close());
    await context.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='warning'&&/^\[(BuildQueue|buildings|BPLUS|Zone)/i.test(m.text()))errors.push(m.text());});
    await page.goto(server.origin+'/?server=off&tut=0&gfx=mid&mode=single&role=student&sw=0',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__g&&window.ZoneEng?.ready&&window.ZoneSouth?.ready&&window.ZoneArts?.ready&&window.BldPlus?.ready&&window.EngTowers?.ready&&window.ZoneNatsci?.ready&&window.ZoneHumSoc?.ready&&window.BuildQueue.pending===0,null,{timeout:180000});
    const result=await page.evaluate(()=>{
      const g=__g;
      function triangles(geo){
        return Math.min(geo.drawRange.count,(geo.index?.count??geo.attributes.position.count)-geo.drawRange.start)/3;
      }
      const buildings=g.B.map(b=>{
        const mesh=b.mesh,geo=mesh.geometry,mats=[].concat(mesh.material);
        const hit=g.NODES[b.door];
        if(!geo.attributes.position?.count||!hit||geo.attributes.position.array.some(v=>!Number.isFinite(v)))throw Error('Invalid exterior or arrival '+b.i);
        return {i:b.i,dong:b.dong||null,name:b.name||null,
          body:triangles(geo),vertices:geo.attributes.position.count,positionOnly:Object.keys(geo.attributes).length===1,
          pickingOnly:mats.every(m=>!m.visible),door:b.door,arrival:[hit[0],hit[1]]};
      });
      // A district can submit a subset of its index using multiple material groups.
      const groups=(meshes)=>meshes.map(({name,geometry:g,material})=>{
        const first=g.drawRange.start, end=first+triangles(g)*3;
        const active=Array.isArray(material)?g.groups.reduce((n,group)=>
          n+Math.max(0,Math.min(group.start+group.count,end)-Math.max(group.start,first)),0)/3:triangles(g);
        return [name,triangles(g),g.attributes.position.count,active];
      });
      const windows=zone=>({openings:zone.windows.openings,visibleBatches:zone.windows.visibleBatches});
      return {buildings,engineering:groups(ZoneEng.meshes),arts:groups(Object.values(ZoneArts.meshes).map(v=>v.m)),
        neighbourhood:groups(BldPlus.cells.map(v=>v.m)),southTriangles:ZoneSouth.stats.tris,
        southWindows:windows(ZoneSouth),artsWindows:windows(ZoneArts),generic:BUILDINGS.stats,
        modules:Object.fromEntries(['BUILDINGS','BldPlus','ZoneSouth','ZoneEng','ZoneArts','ZoneNatsci','ZoneHumSoc','EngTowers','B138','B200','B300','B303','B500','B75','AdminHall','MoA','Woosuk','Dure','StudentHall','LawLib','Museum70','SKHall','Sangsan','IBKCenter','KYUJANGGAK'].map(k=>[k,window[k]?.error||(window[k]?.off?'off':window[k]?.ready??null)]))};
    });
    // Walk the camera to every footprint. Let the game's distance checks run
    // before waiting for work that is actually eligible at this location.
    if(process.argv[4]){
      result.visits=await page.evaluate(async selector=>{
        const g=__g, records=[];
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        let pose;
        Object.defineProperty(FieldLink,'view',{configurable:true,get:()=>pose});
        g.setSpeed(0);
        // Visit neighbours together to avoid repeatedly evicting the same district.
        const targets=g.B.filter(b=>selector==='all'||selector.split(',').includes(b.dong));
        targets.sort((a,b)=>Math.floor(a.c[0]/100)-Math.floor(b.c[0]/100)||a.c[1]-b.c[1]);
        for(const b of targets){
          const [x,z]=b.c;
          const roof=Math.max(b.top,g.hAt(x,z)+3);
          const offset=Math.min(28,Math.max(8,(b.bb[2]-b.bb[0])*.6));
          pose={eye:[x+offset,roof+10,z+offset],lookAt:[x,roof-2,z],fov:52,aspect:1.6};
          g.P.x=x;g.P.z=z;
          await new Promise(resolve=>setTimeout(resolve,370));
          const limit=performance.now()+10000;
          while(BuildQueue.pending&&performance.now()<limit)await frame();
          await frame();
          if(BuildQueue.pending)throw Error('Unfinished nearby model '+b.i);
          const m=b.mesh,geo=m.geometry;
          const body=Math.min(geo.index?.count??geo.attributes.position.count,geo.drawRange.count)/3;
          // The registered canopy of the 149 stand shares the stadium's visual mesh.
          const stand=g.BYDONG.get('149');
          const mergedStand=!m.visible&&window.Sports?.owns(b)&&stand?.mesh.userData.stadiumStand;
          if(!Number.isInteger(body)||(!body&&!mergedStand)||!g.renderer.info.render.triangles){
            throw Error('Empty building or frame '+b.i+' (body '+body+')');
          }
          records.push({i:b.i,dong:b.dong||null,body,vertices:geo.attributes.position.count});
        }
        return records;
      },process.argv[4]);
    }
    result.errors=errors;
    fs.writeFileSync(process.argv[2],JSON.stringify(result)+'\n');
    console.log(JSON.stringify({records:result.buildings.length,south:result.southTriangles,errors,modules:result.modules,generic:result.generic.buildings}));
    if(errors.length||Object.values(result.modules).some(v=>v!==true&&v!=='off'))process.exitCode=1;
  }finally{if(browser)await browser.close();await server.close();}
}
survey().catch(e=>{console.error(e);process.exitCode=1;});
