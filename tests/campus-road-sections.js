// node tests/run.js tests/campus-road-sections.js
// GFX=low exercises the phone terrain. Set ROAD_AUDIT_JSON to save per-way results.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

// Read both sides of the campus boundary using the game's real material. The
// same four boundaries must also work for an offset instance in the HDR target.
function checkRoadBounds() {
  const g=__g, T=THREE, renderer=g.renderer, scene=new T.Scene();
  const target=new T.WebGLRenderTarget(8,8);
  const geometry=new T.PlaneGeometry(10,10).rotateX(-Math.PI/2);
  geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(1),3));
  const material=Roads.surfaceMaterials.asphalt;
  const mesh=new T.InstancedMesh(geometry,material,1);
  mesh.frustumCulled=false;
  const camera=new T.OrthographicCamera(-4,4,4,-4,.1,10);
  camera.up.set(0,0,-1);
  scene.add(mesh,new T.AmbientLight(0xffffff,1));
  const prior=renderer.getRenderTarget(), clear=renderer.getClearColor(new T.Color()), alpha=renderer.getClearAlpha();
  try {
    renderer.setRenderTarget(target);renderer.setClearColor(0,0);
    const [x0,z0,x1,z1]=g.D.bounds,xc=(x0+x1)/2,zc=(z0+z1)/2;
    const pixels=new Uint8Array(8*8*4), failures=[];
    for(const [x,z] of [[x0,zc],[x1,zc],[xc,z0],[xc,z1]]){
      mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(x,0,z));
      mesh.instanceMatrix.needsUpdate=true;
      camera.position.set(x,4,z);camera.lookAt(x,0,z);
      renderer.clear();renderer.render(scene,camera);
      renderer.readRenderTargetPixels(target,0,0,8,8,pixels);
      for(let row=0;row<8;row++)for(let col=0;col<8;col++){
        const px=x+col-3.5,pz=z+3.5-row,inside=px>x0&&px<x1&&pz>z0&&pz<z1;
        if(inside!==(pixels[(row*8+col)*4+3]>0))failures.push([px,pz]);
      }
    }
    return failures;
  } finally {
    renderer.setRenderTarget(prior);renderer.setClearColor(clear,alpha);
    mesh.dispose();geometry.dispose();target.dispose();
  }
}

(async () => {
  const browser = await chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  try {
    const gfx = process.env.GFX || 'high', phone = gfx === 'low';
    const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 850 } });
    await page.goto(process.argv[2] + '?server=off&gfx=' + gfx, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.Roads?.ready && window.__g, null, { timeout: 180000 });
    assert.deepEqual(await page.evaluate(checkRoadBounds), [], 'map-edge clipping disagrees with the campus bounds');
    const result = await page.evaluate(() => {
      const R = Roads, g = __g, [x0,z0,x1,z1] = g.D.bounds;
      const bins = new Map(), ways = new Map(), binSize = 12;
      const key = (i,j) => i+4096*j;
      // Index the triangles actually rendered (including footprint cutouts), independently of the driving mask.
      R.root.traverse(mesh => {
        if (!mesh.isMesh || !/^roads-(asphalt|sidewalk)$/.test(mesh.name)) return;
        const pos = mesh.geometry.attributes.position.array, indices = mesh.geometry.index.array;
        for (let k=0;k<indices.length;k+=3) {
          const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
          const ax=pos[a],az=pos[a+2],bx=pos[b],bz=pos[b+2],cx=pos[c],cz=pos[c+2];
          const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
          if(Math.abs(det)<1e-6)continue;
          const triangle={pos,a,b,c,ax,az,bx,bz,cx,cz,det,walk:mesh.name==='roads-sidewalk'};
          for(let j=Math.floor(Math.min(az,bz,cz)/binSize);j<=Math.floor(Math.max(az,bz,cz)/binSize);j++)
            for(let i=Math.floor(Math.min(ax,bx,cx)/binSize);i<=Math.floor(Math.max(ax,bx,cx)/binSize);i++) {
              const bin=key(i,j);if(!bins.has(bin))bins.set(bin,[]);
              bins.get(bin).push(triangle);
            }
        }
      });
      function surface(x,z,walk,countLayers=false) {
        let y=-Infinity,layers=0;
        for(const f of bins.get(key(Math.floor(x/binSize),Math.floor(z/binSize)))||[]) {
          if(f.walk!==walk)continue;
          const b=((x-f.ax)*(f.cz-f.az)-(z-f.az)*(f.cx-f.ax))/f.det;
          const c=((f.bx-f.ax)*(z-f.az)-(f.bz-f.az)*(x-f.ax))/f.det,a=1-b-c;
          if(Math.min(a,b,c)>=-1e-6){
            layers++;
            y=Math.max(y,a*f.pos[f.a+1]+b*f.pos[f.b+1]+c*f.pos[f.c+1]);
          }
        }
        return countLayers?layers:y===-Infinity?null:y;
      }
      // These three-, four- and five-arm junctions around the main gate have
      // plain carriageway at the centre. Test inside the faces, away from paint
      // and buildings: a single top hit would hide stacked pavement sheets.
      const junctionLayers=[];
      for(const [cx,cz] of [[-220.2,-394.6],[-257.2,-527.3],[-261.8,-556.8]]){
        for(let x=-2.8;x<3;x+=.83)for(let z=-2.8;z<3;z+=.69)
          junctionLayers.push(surface(cx+x,cz+z,false,true));
      }
      const stats=()=>({sections:0,samples:0,footprintCuts:0,uncovered:0,over15:0,over30:0,worst:0,at:null});
      function section(attr,walk,x,z,nx,nz,start,end) {
        const width=end-start;
        if(width<=0)return;
        // GPU float rounding at a shared triangle edge is below a centimetre.
        const count=Math.max(2,Math.ceil(width/.85)),ys=[];
        let cuts=0,uncovered=0;
        for(let k=0;k<=count;k++) {
          const d=start+width*k/count,px=x+nx*d,pz=z+nz*d;
          if(px<x0||px>x1||pz<z0||pz>z1)return;
          const y=surface(px,pz,walk)??surface(px+.015,pz,walk)??surface(px-.015,pz,walk)??
            surface(px,pz+.015,walk)??surface(px,pz-.015,walk);
          ys.push(y);
          if(y==null) { if(g.buildingAt(px,pz,.05))cuts++; else uncovered++; }
        }
        let slope=0;
        for(let i=0;i<ys.length;i++)for(let j=i+1;j<ys.length;j++) {
          const distance=(j-i)*width/count;
          if(ys[i]!=null&&ys[j]!=null&&distance>=Math.min(width,2)-1e-6)
            slope=Math.max(slope,Math.abs(ys[j]-ys[i])/distance);
        }
        if(!ways.has(attr.i))ways.set(attr.i,{index:attr.i,name:g.D.r[attr.i].n,type:attr.t,campus:attr.camp,road:stats(),sidewalk:stats()});
        const record=ways.get(attr.i)[walk?'sidewalk':'road'];
        record.sections++;record.samples+=ys.length;record.footprintCuts+=cuts;record.uncovered+=uncovered;
        if(slope>.15)record.over15++;if(slope>.30)record.over30++;
        if(slope>record.worst){record.worst=slope;record.at=[x+nx*(start+end)/2,z+nz*(start+end)/2];}
      }
      for(const c of R.chains())for(const q of c.S){
        const n=Math.hypot(q.nx,q.nz);
        section(q.a,false,q.x,q.z,q.nx/n,q.nz/n,-q.a.h+.4,q.a.h-.4);
      }
      for(const run of R.runs()){
        let k=0;
        for(const q of run.pts){
          while(k+1<run.c.S.length&&run.c.S[k+1].s<=q.s)k++;
          section(run.c.S[k].a,true,q.x,q.z,q.ux,q.uz,q.h*q.mit+.35,(q.h+q.ws)*q.mit-.2);
        }
      }
      const rows=[...ways.values()].sort((a,b)=>a.index-b.index);
      const totals={road:stats(),sidewalk:stats()};
      for(const row of rows)for(const type of ['road','sidewalk']){
        for(const field of ['sections','samples','footprintCuts','uncovered','over15','over30'])
          totals[type][field]+=row[type][field];
        if(row[type].worst>totals[type].worst){totals[type].worst=row[type].worst;totals[type].at=row[type].at;}
      }
      // The curved return west of the five-arm gate junction was rendered as
      // asphalt while the planting raster treated it as an enclosed flowerbed.
      const fillet=[[-248.6,-548.1],[-249.5,-547.4],[-251.7,-548.8]];
      return {ways:rows,totals,junctionLayers,plantedRoadCleared:fillet.every(([x,z])=>R.isRoad(x,z))};
    });
    console.log(gfx,JSON.stringify(result.totals));
    if(process.env.ROAD_AUDIT_JSON)fs.writeFileSync(process.env.ROAD_AUDIT_JSON,JSON.stringify(result,null,2)+'\n');
    assert.ok(result.plantedRoadCleared,'flowerbed placement mask must cover the paved corner');
    assert.ok(result.junctionLayers.every(n=>n===1),'gate junction centres must have exactly one carriageway surface');
    for(const s of Object.values(result.totals)){
      assert.ok(s.sections>0);
      assert.equal(s.uncovered,0,'missing pavement outside a building footprint');
      assert.equal(s.over30,0,'a paved cross-section exceeds 30% crossfall');
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
