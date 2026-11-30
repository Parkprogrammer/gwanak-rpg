// node tests/run.js tests/138-practice-field.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] :
    ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage();
    const url = new URL(process.argv[2]);
    url.search = 'server=off&gfx=low&tut=0';
    for (const [key,value] of new URLSearchParams(process.env.FIELD_QUERY)) url.searchParams.set(key,value);
    await page.goto(url.href, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.Sports?.ready && (window.Roads?.ready || window.Roads?.off), null, { timeout: 120000 });
    const siteId = await page.evaluate(() => {
      const player = __g.P;
      player.x = 320;
      player.z = 646;
      return Sports.sites.find(site => Math.hypot(site.c[0]-290, site.c[1]-653) < 20 &&
        site.play.some(area => area.kind === 'soccer'))?.id;
    });
    assert.notEqual(siteId, undefined, 'No soccer field behind building 138');
    await page.waitForFunction(id => {
      const site = Sports.sites.find(s => s.id === id);
      return site.g.visible && site.det.visible && site.wire?.visible && site.wire.material.alphaMap?.image;
    }, siteId, { timeout: 15000 });
    const result = await page.evaluate(id => {
      const site = Sports.sites.find(s => s.id === id);
      site.g.updateWorldMatrix(true, true);
      const mesh = site.static, pos = mesh.geometry.getAttribute('position'), colors = mesh.geometry.getAttribute('color');
      const p = new THREE.Vector3(), lateral = new THREE.Vector2(53.5, 7.5).normalize();

      // Look for the actual crossbar triangles and both feet in the photographed
      // position. A play-area entry with missing or buried goal geometry must fail.
      function goal(x, z) {
        let min = Infinity, max = -Infinity, height = 0, bar = false;
        let leftFoot = false, rightFoot = false;
        const ground = __g.standingHeight(x, z);
        for (let i = 0; i < pos.count; i += 3) {
          if (Math.min(colors.getX(i), colors.getY(i), colors.getZ(i)) < .85) continue;
          const widths = [], heights = [];
          for (let j=i; j<i+3; j++) {
            p.fromBufferAttribute(pos, j).applyMatrix4(mesh.matrixWorld);
            if (Math.hypot(p.x-x, p.z-z) > 3.9) break;
            const w = (p.x-x)*lateral.x + (p.z-z)*lateral.y;
            widths.push(w);
            heights.push(p.y-ground);
            if (Math.abs(p.y-__g.standingHeight(p.x,p.z)) <= .22) {
              if (w < -2.7) leftFoot = true;
              if (w > 2.7) rightFoot = true;
            }
          }
          if (widths.length !== 3) continue;
          min = Math.min(min, ...widths);
          max = Math.max(max, ...widths);
          height = Math.max(height, ...heights);
          if (Math.min(...heights) > 1.65 && Math.max(...widths)-Math.min(...widths) > 5.5) bar = true;
        }
        return { width: max-min, height, bar, leftFoot, rightFoot };
      }

      // Raycast the loaded, near-distance fence from the east parking apron. The
      // eye-level ray intersects mesh on either side and passes through the gate.
      const wire = site.wire, ray = new THREE.Raycaster();
      const eastFence = z => {
        ray.set(new THREE.Vector3(322, __g.standingHeight(298, z)+1, z), new THREE.Vector3(-1, 0, 0));
        ray.far = 26;
        return ray.intersectObject(wire).length > 0;
      };
      const blocking = [];
      for (let x=298; x<=320; x+=.5) {
        if (__g.buildingAt(x,646.5,.28)) blocking.push(x);
      }
      const corners=site.pads[0].P;
      const rightAngles=corners.map(([x,z],i)=>{
        const [a,b]=corners[(i+3)%4], [c,d]=corners[(i+1)%4];
        return ((a-x)*(c-x)+(b-z)*(d-z))/(Math.hypot(a-x,b-z)*Math.hypot(c-x,d-z));
      });
      const [nw,ne,,sw]=corners,heights=[];
      const terrain=__g.scene.children.find(o=>o.geometry?.parameters?.width>800 && o.geometry.type==='PlaneGeometry');
      for(let i=0;i<=8;i++)for(let j=0;j<=12;j++){
        const x=nw[0]+(ne[0]-nw[0])*i/8+(sw[0]-nw[0])*j/12;
        const z=nw[1]+(ne[1]-nw[1])*i/8+(sw[1]-nw[1])*j/12;
        ray.set(p.set(x,200,z),new THREE.Vector3(0,-1,0));ray.far=150;
        heights.push(ray.intersectObject(terrain,false)[0]?.point.y, __g.standingHeight(x,z));
      }
      ray.set(p.set(286.34,200,658.79),new THREE.Vector3(0,-1,0));
      const direct=ray.intersectObject(terrain,false),recursive=ray.intersectObject(terrain,true);
      const singlePick=direct.length===1 && recursive.length===1 && recursive[0].object===terrain;
      const relief=Math.max(...heights)-Math.min(...heights);
      const c = wire.material.color;
      return { goals: [goal(289.5,632), goal(282,685.5)], corners, rightAngles, relief, singlePick, green: c.g > c.r && c.g > c.b,
        fence: [639,646.5,655].map(eastFence), blocking };
    }, siteId);
    for (const goal of result.goals) {
      assert(goal.bar && goal.leftFoot && goal.rightFoot, 'Missing raised crossbar or grounded goal posts: '+JSON.stringify(goal));
      assert(Math.abs(goal.width-6) < .4 && goal.height > 1.7 && goal.height < 2.5, 'Practice goal proportions');
    }
    assert.equal(result.corners.length,4,'Four field corners');
    assert(result.rightAngles.every(c=>Math.abs(c)<1e-5),'Perpendicular edges');
    assert(result.relief < .005,'Rendered and walkable surface must be level up to all four fences: '+result.relief);
    assert(result.singlePick,'Terrain picking must return the field exactly once');
    assert(result.green, 'Green wire around the pitch');
    assert.deepEqual(result.fence, [true, false, true], 'East mesh fence and open parking gate');
    assert.deepEqual(result.blocking, [], 'Building collision across the gate');
    console.log('138 practice field', JSON.stringify(result));
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
