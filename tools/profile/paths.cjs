// node tools/profile/paths.cjs OUTPUT.json [checkout] [desktop|mobile] [before.json]
// Use PATHS_SUMMIT_ONLY=1 for a cold gate-to-summit arrival without intervening stops.
// Capture mesh storage and the actual colour draws without running a second game loop.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {startServer, launchBrowser, revision} = require('./common.cjs');

async function signatures() {
  const g = window.__g, hiking = g.D.hiking;
  async function hash(value) {
    const data = new TextEncoder().encode(JSON.stringify(value));
    const bytes = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  }
  const rounded = v => Math.round(v * 1000) / 1000;
  const heights = [];
  function sample(line) {
    for (let i = 0; i < line.length; i += Math.max(1, Math.ceil(line.length / 8))) {
      const [x,z] = line[i];
      heights.push([x,z,g.hAt(x,z),Roads.groundHeight(x,z),Roads.surfaceH(x,z)].map(rounded));
    }
  }
  Trails.paths.forEach(sample);
  hiking.routes.forEach(r => sample(r.p.map(i => hiking.nodes[i])));
  g.D.r.forEach(r => sample(r.p));
  if (heights.some(row => row.some(n => !Number.isFinite(n)))) throw Error('Non-finite walk or terrain sample');
  const crossings = Roads.crossings();
  const trips = {};
  for (const id of ['301', '138', '906']) {
    const to = g.BYDONG.get(id).door;
    const start = g.nearestNode(...g.GATE), route = g.astar(start, to);
    if (!route || route[0] !== start || route.at(-1) !== to) throw Error('Disconnected route to ' + id);
    trips[id] = {start, to, stops:route.length, hash:await hash(route)};
  }
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0,-1,0), origin = new THREE.Vector3();
  const soil = Trails.root.getObjectByName('trails-soil'), paving = [];
  if (!soil) throw Error('Missing trail soil');
  Roads.root.traverse(m => { if (m.isMesh && /^roads-(asphalt|sidewalk|plain)$/.test(m.name)) paving.push(m); });
  function hit(targets, x, z) {
    ray.set(origin.set(x,1200,z),down);
    const r = ray.intersectObjects(targets,true)[0];
    return r ? [r.object.name, rounded(r.point.y)] : null;
  }
  const soilHits = Trails.paths.filter(p => p.length > 1).map(line => {
    const i = Math.floor((line.length-1)/2), a = line[i], b = line[i+1];
    const x = (a[0]+b[0])/2, z = (a[1]+b[1])/2;
    return {xz:[x,z].map(rounded), soil:hit([soil],x,z), ground:hit([Roads.terrain],x,z)};
  });
  const landing = [[77.13,1337.21],[77.70,1336.88],[78.22,1336.58]].map(([x,z]) => hit(paving,x,z));
  if (landing.map(a=>a?.[0]).join() !== 'roads-sidewalk,roads-sidewalk,roads-asphalt') throw Error('301 landing seam changed');
  return {
    roadLines:g.D.r.length, roadHash:await hash(g.D.r.map(r=>r.p)),
    nodes:g.NODES.length, nodesHash:await hash(g.NODES),
    directedEdges:g.ADJ.reduce((n,e)=>n+e.length,0), edgesHash:await hash(g.ADJ),
    crossings:crossings.length, crossingsHash:await hash(crossings), trips,
    trails:Trails.courses, trailsHash:await hash(Trails.paths),
    streams:Trails.streams, mountainWays:hiking.ways.length, mountainNodes:hiking.nodes.length,
    mountainWaysHash:await hash(hiking.ways.map(w=>[w.id,w.p])),
    mountainNodesHash:await hash(hiking.nodes), mountainRoutes:hiking.routes.map(r=>[r.id,r.p.length,r.length]),
    mountainRoutesHash:await hash(hiking.routes.map(r=>[r.id,r.p])),
    heightSamples:heights.length, millimetreHeightHash:await hash(heights), soilHits, landing
  };
}

async function sceneInventory(label) {
  const g = window.__g, r = g.renderer, mountain = g.scene.getObjectByName('gwanak-mountain-trails');
  const hiking = g.D.hiking;
  const peak = hiking.nodes[hiking.places.find(p=>p.id===442878166).node];
  const course = Trails.paths[0], centre = course[Math.floor(course.length/2)];
  const [x,z] = ({gate:g.GATE, road301:[77.7,1336.88], trailA:centre, summit:peak})[label];
  const y = g.hAt(x,z);
  const pose = {eye:[x+22,y+17,z+25],lookAt:[x,y+1,z],fov:55,aspect:innerWidth/innerHeight};
  // Observe the actual HUD call made by the game. The diagnostic catches the
  // synchronous update on the old revision and the split work on new revisions.
  const sceneStart=performance.now(), hudTimes=[], frameTimes=[sceneStart];
  let watch=0, finishArrival;
  if(label==='summit'){
    const api=MountainTrailArt, method=api.follow?'follow':'update', raw=api[method];
    api[method]=function(atX,atZ){
      const start=performance.now();
      try { return raw.apply(this,arguments); } finally {
        if(Math.hypot(atX-x,atZ-z)<1)hudTimes.push([start,performance.now()-start]);
      }
    };
    const draw=r.renderBufferDirect;
    let firstSurfaceAt=null;
    r.renderBufferDirect=function(camera,scene,geometry,material,mesh){
      if(!hudTimes.length || camera!==g.camera || !/^hiking-(soil|gravel|granite|stone|asphalt|paving|plank|steel)$/.test(mesh.name))
        return draw.apply(this,arguments);
      const before=this.info.render.triangles;
      const result=draw.apply(this,arguments);
      if(this.info.render.triangles>before){
        firstSurfaceAt=performance.now();r.renderBufferDirect=draw;
      }
      return result;
    };
    function sampleFrame(){frameTimes.push(performance.now());watch=requestAnimationFrame(sampleFrame);}
    watch=requestAnimationFrame(sampleFrame);
    finishArrival=()=>{
      cancelAnimationFrame(watch);api[method]=raw;r.renderBufferDirect=draw;
      const jobs=Prof.spans.filter(([name,t])=>name==='bq:mountain-trail-tiles'&&t>=sceneStart);
      if(!hudTimes.length)throw Error('No game-loop trail update at summit');
      const ms=n=>+n.toFixed(2);
      const doneAt=Math.max(hudTimes[0][0]+hudTimes[0][1],...jobs.map(([,t,d])=>t+d));
      // Include the two rAF boundaries on either side of the first trail job.
      // A frame gap covers all game/browser work; it is not terrain CPU time.
      const nearbyGaps=[];
      for(let i=1;i<frameTimes.length;i++){
        if(frameTimes[i]>=hudTimes[0][0]&&frameTimes[i-1]<=doneAt)nearbyGaps.push(frameTimes[i]-frameTimes[i-1]);
      }
      return {method,hudCalls:hudTimes.length,firstHudMs:ms(hudTimes[0][1]),maxHudMs:ms(Math.max(...hudTimes.map(a=>a[1]))),
        tileCallbacks:jobs.length,tileCpuMs:ms(jobs.reduce((sum,e)=>sum+e[2],0)),maxTileCallbackMs:ms(Math.max(0,...jobs.map(e=>e[2]))),
        firstHudToTilesReadyMs:ms(doneAt-hudTimes[0][0]),
        firstHudToFirstVisibleSurfaceDrawMs:firstSurfaceAt==null?null:ms(firstSurfaceAt-hudTimes[0][0]),
        rafIntervalsDuringBuild:nearbyGaps.map(ms),
        longestRafDuringBuildMs:ms(Math.max(0,...nearbyGaps))};
    };
  }
  Object.defineProperty(FieldLink,'view',{configurable:true,get:()=>pose});
  g.setSpeed(0); g.closeCard(); g.P.x=x; g.P.z=z;
  const frame = () => new Promise(requestAnimationFrame);
  await new Promise(res=>setTimeout(res,950));
  const timeout = performance.now()+30000;
  while (BuildQueue.pending && performance.now()<timeout) await frame();
  if (BuildQueue.pending) throw Error('Unfinished paths at '+label);
  await frame();
  if (g.camera.position.distanceTo(new THREE.Vector3(...pose.eye))>.1) throw Error('Camera did not settle at '+label);
  const arrival=finishArrival?.();
  const roots = {roads:Roads.root, grading:Roads.terrain, campusTrails:Trails.root, mountainWays:mountain};
  const owner = new Map(), stats = {};
  for(const [name,root] of Object.entries(roots)){
    if(!root) throw Error('Missing '+name);
    const buffers = new Set();
    const result = stats[name] = {meshes:0,triangles:0,bufferBytes:0,drawCalls:0,drawnTriangles:0,byMeshType:{}};
    root.traverse(m=>{
      if(!m.isMesh) return;
      owner.set(m,name);
      const geo=m.geometry, available=geo.index?.count??geo.attributes.position.count;
      const lo=geo.drawRange.start, hi=Math.min(available,lo+geo.drawRange.count);
      const groups=Array.isArray(m.material)?geo.groups:[{start:0,count:available}];
      const count=groups.reduce((n,group)=>n+Math.max(0,Math.min(hi,group.start+group.count)-Math.max(lo,group.start)),0);
      const instances=m.isInstancedMesh?m.count:1;
      const tris=count/3*instances;
      // Per-mesh categories retain the actionable surface names when the entire root is culled.
      const key=m.name||'(unnamed)';
      const typ=result.byMeshType[key]??={meshes:0,triangles:0,drawCalls:0,drawnTriangles:0};
      result.meshes++; typ.meshes++;
      result.triangles+=tris; typ.triangles+=tris;
      for(const a of [...Object.values(geo.attributes),geo.index,m.instanceMatrix,m.instanceColor]){
        const buffer=a?.array?.buffer??a?.data?.array?.buffer;
        if(buffer && !buffers.has(buffer)) {buffers.add(buffer);result.bufferBytes+=buffer.byteLength;}
      }
    });
  }
  const original=r.renderBufferDirect;
  // One synchronous main-camera pass. Count the renderer's submitted primitive
  // deltas, including material groups and instances after distance/frustum culling.
  r.renderBufferDirect=function(camera,scene,geo,material,obj,group) {
    const s=this.info.render, beforeT=s.triangles, beforeC=s.calls;
    const value=original.apply(this,arguments);
    if(camera===g.camera && owner.has(obj)){
      const item=stats[owner.get(obj)], typ=item.byMeshType[obj.name||'(unnamed)'];
      const triangles=s.triangles-beforeT, calls=s.calls-beforeC;
      item.drawnTriangles+=triangles; item.drawCalls+=calls;
      typ.drawnTriangles+=triangles; typ.drawCalls+=calls;
    }
    return value;
  };
  try{r.render(g.scene,g.camera);}finally{r.renderBufferDirect=original;}
  if(!Object.values(stats).some(v=>v.drawCalls)) throw Error('Empty scene census '+label);
  return {pose, roots:stats, mountain:{...MountainTrailArt.stats}, arrival};
}

async function main(){
  const [output, checkout='.', device='desktop', reference]=process.argv.slice(2);
  if(!output || !['desktop','mobile'].includes(device)) throw Error('Usage: paths.cjs OUTPUT.json [checkout] [desktop|mobile] [before.json]');
  const root=path.resolve(checkout), mobile=device==='mobile', viewport=mobile?{width:390,height:844}:{width:1280,height:720};
  const site=await startServer(root);
  let browser;
  try{
    browser=await launchBrowser({runtime:true});
    const options={viewport,deviceScaleFactor:1,serviceWorkers:'block'};
    if(mobile)Object.assign(options,{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'});
    const context=await browser.newContext(options);
    await context.routeWebSocket(/workers\.dev/,s=>s.close());
    await context.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
    const p=await context.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='warning' && /^\[(ROADS|TRAILS|BuildQueue)\]/.test(m.text()))errors.push(m.text());});
    await p.goto(site.origin+'/?mode=single&role=student&server=off&tut=0&sw=0&traceBuilds=1&gfx='+(mobile?'low':'mid'),{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.Roads?.ready && window.Trails?.ready && window.MountainTrailArt?.stats && window.CampusWalkways?.surfacesReady && window.EngTowers?.ready && window.BuildQueue.pending===0,null,{timeout:180000});
    const outputData={
      commit:revision(root), device, viewport, chrome:browser.version(),
      sourceHashes:Object.fromEntries(['index.html','roads.js','trails.js','trail-surfaces.js','nature-kit.js','mountain-terrain.js','mountain-trail-art.js'].map(file=>
        [file,createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')])),
      scope:{
        roads:'Roads.root includes road pavement, markings, attached campus walkways and street fixtures. The graded terrain is measured separately.',
        campusTrails:'The three Trails.courses, including their soil, fixtures, streams, trees and rocks.',
        mountainWays:'MountainTrailArt meshes currently loaded from the elevation-map hiking data, including nearby trail tiles, fittings and vegetation.',
        triangles:'All model draw ranges multiplied by the current instance count, before camera/visibility culling; grading tiles share one index buffer.',
        drawnTriangles:'Submitted primitives in one colour pass with the game camera, after culling; excludes shadows and offscreen passes.',
        bufferBytes:'Unique attribute/index and instance arrays per root, including reserved capacity; excludes materials, textures, driver allocations and temporary JS data.',
        samples:'Ground and walking heights rounded to millimetres. Soil ray misses are recorded, including locations covered by pavement instead.',
      }, scenes:{}
    };
    const diagnostics=await p.evaluate(()=>{
      if(Roads.error || Trails.error)throw Error(Roads.error || Trails.error);
      const gl=__g.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {roads:Roads.stats,trails:Trails.stats,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
    });
    Object.assign(outputData,diagnostics);
    const labels=process.env.PATHS_SUMMIT_ONLY==='1'?['gate','summit']:['gate','road301','trailA','summit'];
    for(const label of labels) outputData.scenes[label]=await p.evaluate(sceneInventory,label);
    if(labels.length>2)outputData.signatures=await p.evaluate(signatures);
    outputData.buildSpans=await p.evaluate(()=>Prof.spans.filter(([label])=>/^bq:(?:trail|roads|mountain.?trail)/i.test(label)));
    outputData.errors=errors;
    if(reference&&outputData.signatures){
      const before=JSON.parse(fs.readFileSync(reference,'utf8'));
      if(before.device!==device)throw Error('The reference and candidate require the same device profile');
      const a=before.signatures, b=outputData.signatures;
      const matches={};
      for(const key of ['nodesHash','edgesHash','roadHash','crossingsHash','trailsHash','mountainWaysHash','mountainNodesHash','mountainRoutesHash','millimetreHeightHash','trips','trails','streams']){
        matches[key]=JSON.stringify(a[key])===JSON.stringify(b[key]);
      }
      let maxSoilChangeM=0, maxTerrainChangeM=0, changedContactSamples=0;
      for(const [i,old] of a.soilHits.entries()){
        const next=b.soilHits[i];
        if(!next || JSON.stringify(old.xz)!==JSON.stringify(next.xz))throw Error('Incomparable trail ray samples');
        for(const key of ['soil','ground']){
          if(!!old[key]!==!!next[key])changedContactSamples++;
          if(!old[key] || !next[key])continue;
          const delta=Math.abs(old[key][1]-next[key][1]);
          if(key==='soil')maxSoilChangeM=Math.max(maxSoilChangeM,delta);
          else maxTerrainChangeM=Math.max(maxTerrainChangeM,delta);
        }
      }
      outputData.comparison={before:before.commit,matches,changedContactSamples,
        maxSoilChangeM:+maxSoilChangeM.toFixed(3), maxTerrainChangeM:+maxTerrainChangeM.toFixed(3),
        landingSurfacesMatch:a.landing.every((r,i)=>r?.[0]===b.landing[i]?.[0]),
        maxLandingChangeM:+Math.max(...a.landing.map((r,i)=>Math.abs(r[1]-b.landing[i][1]))).toFixed(3)};
    }
    fs.writeFileSync(output,JSON.stringify(outputData,null,2)+'\n');
    console.log(JSON.stringify({file:output,device,roadsMs:diagnostics.roads.ms,summit:outputData.scenes.summit.arrival,errors}));
    if(errors.length)process.exitCode=1;
  }finally{if(browser)await browser.close();await site.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
