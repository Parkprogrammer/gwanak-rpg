// node tests/run.js tests/bplus-cells.js
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({args:['--use-angle='+ (process.env.CHROME_ANGLE||'swiftshader'),'--enable-unsafe-swiftshader']});
  try{
    for(const merge of [1,0]){
      const page=await browser.newPage({viewport:{width:900,height:600}});
      await page.goto(process.argv[2]+'?server=off&tut=0&gfx=low&bpmerge='+merge,{waitUntil:'commit'});
      await page.waitForFunction(()=>window.BldPlus?.ready,null,{timeout:180000});
      const result=await page.evaluate(merge=>{
        const g=__g, bp=BldPlus, cells=bp.cells, ray=new THREE.Raycaster();
        const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
        function picks(mesh){
          const geo=mesh.geometry,pos=geo.attributes.position,idx=geo.index;
          for(let i=0;i<idx.count;i+=3){
            a.fromBufferAttribute(pos,idx.getX(i));b.fromBufferAttribute(pos,idx.getX(i+1));c.fromBufferAttribute(pos,idx.getX(i+2));
            const normal=new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize();
            if(normal.lengthSq()<.5)continue;
            const center=a.clone().add(b).add(c).divideScalar(3);
            ray.set(center.clone().addScaledVector(normal,.025),normal.negate());ray.far=.05;
            return ray.intersectObject(mesh,false)[0]?.object===mesh;
          }
          return false;
        }
        const models=g.B.filter(b=>b.mesh?.userData.bplus);
        const shared=cells.flatMap(cell=>cell.mem.map(r=>{
          const p=r.b.mesh.geometry.attributes;
          return Object.keys(p).length===1&&p.position.array.buffer===cell.orig.buffer
            &&p.position.count===r.a1-r.a0&&r.b.mesh.geometry.boundingBox!=null;
        }));
        const proxyBytes=models.reduce((n,b)=>n+b.mesh.geometry.index.array.byteLength,0);
        const cell=cells.find(cell=>cell.mem.some(r=>r.d1>r.d0||r.ops?.length));
        const member=cell&&(cell.mem.find(m=>m.ops?.length||m.d1>m.d0));
        if(cell){g.P.x=member.b.c[0];g.P.z=member.b.c[1];g.camDist=16;}
        return {owned:bp.stats.n,models:models.length,picks:models.filter(b=>picks(b.mesh)).length,
          shared:shared.filter(Boolean).length,cells:cells.length,proxyBytes,stats:bp.stats,
          id:member?.b.i};
      },merge);
      assert.equal(result.owned,result.models);assert.equal(result.picks,result.owned);
      assert.deepEqual(result.stats.err,[]);
      if(merge){
        assert.equal(result.shared,result.owned);
        assert.ok(result.cells>0&&result.id!=null);
        await page.waitForFunction(id=>BldPlus.cells.some(cell=>cell.detailOrig&&cell.mem.some(r=>r.b.i===id)),result.id);
        await page.evaluate(id=>{__g.B.find(b=>b.i===id).collapsed=true;},result.id);
        await page.waitForFunction(id=>BldPlus.cells.some(cell=>cell.mem.some(r=>r.b.i===id&&cell.hidden.has(r))),result.id);
        const folded=await page.evaluate(id=>{
          const cell=BldPlus.cells.find(c=>c.mem.some(r=>r.b.i===id)),r=cell.mem.find(q=>q.b.i===id);
          const pos=cell.m.geometry.attributes.position;
          const hidden=pos.getY(r.a0)===-500&&pos.getY(r.d0)===-500&&cell.orig[r.a0*3+1]!==-500;
          r.b.collapsed=false;return hidden;
        },result.id);
        assert.ok(folded);
        await page.waitForFunction(id=>BldPlus.cells.some(cell=>cell.mem.some(r=>r.b.i===id&&!cell.hidden.has(r)
          &&cell.m.geometry.attributes.position.getY(r.a0)===cell.orig[r.a0*3+1]
          &&cell.m.geometry.attributes.position.getY(r.d0)===cell.detailOrig[(r.d0-cell.bodyVertices)*3+1])),result.id);
      }else assert.equal(result.cells,0);
      console.log('BPLUS',merge,result);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
