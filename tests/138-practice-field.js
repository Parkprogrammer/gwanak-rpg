// node tests/run.js tests/138-practice-field.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] :
    ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '?server=off&gfx=low&tut=0', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.Sports?.ready && window.Roads?.ready, null, { timeout: 120000 });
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
        ray.set(new THREE.Vector3(322, __g.standingHeight(312, z)+1, z), new THREE.Vector3(-1, 0, 0));
        ray.far = 18;
        return ray.intersectObject(wire).length > 0;
      };
      const blocking = [];
      for (let x=306; x<=320; x+=.5) {
        if (__g.buildingAt(x,646.5,.28)) blocking.push(x);
      }
      const c = wire.material.color;
      return { goals: [goal(293.5,627.5), goal(286,681)], green: c.g > c.r && c.g > c.b,
        fence: [639,646.5,655].map(eastFence), blocking };
    }, siteId);
    for (const goal of result.goals) {
      assert(goal.bar && goal.leftFoot && goal.rightFoot, 'Missing raised crossbar or grounded goal posts: '+JSON.stringify(goal));
      assert(Math.abs(goal.width-6) < .4 && goal.height > 1.7 && goal.height < 2.5, 'Practice goal proportions');
    }
    assert(result.green, 'Green wire around the pitch');
    assert.deepEqual(result.fence, [true, false, true], 'East mesh fence and open parking gate');
    assert.deepEqual(result.blocking, [], 'Building collision across the gate');
    console.log('138 practice field', JSON.stringify(result));
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
