// node tests/run.js tests/74-atrium.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] :
    ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '?server=off&gfx=low', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.ZoneArts?.ready, null, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const g = window.__g, hall = g.BYDONG.get('74'), wing = ZoneArts.meshes.art.m;
      const y0 = ZoneArts.stats.bld['74'].Y0;
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      function cover(x, z, below = false) {
        const direction = below ? down.clone().negate() : down;
        ray.set(new THREE.Vector3(x, y0 + (below ? 8 : 36), z), direction);
        const hit = ray.intersectObject(wing, false)[0];
        return hit && +(hit.point.y - y0).toFixed(2);
      }
      const glass = hall.mesh.getObjectByName('74-atrium-glass');
      if (!glass) throw Error('Missing folded glass envelope on building 74');
      const count = glass.geometry.getAttribute('position').count;
      const near = [158, 25], center = [175.3, 8.5], east = [196, 15];
      glass.updateWorldMatrix(true, false);
      const origin = new THREE.Vector3(157.4, y0 + 4, 38);
      ray.set(origin, new THREE.Vector3(0, 0, -1));
      const westDoorGlass = ray.intersectObject(glass, false)[0];
      return {floors: hall.fl, westSetback: cover(150.7, 29.9), west: cover(...near),
        center: cover(...center), east: cover(...east), underside: cover(...near, true),
        facets: count / 3, translucent: glass.material.transparent && glass.material.opacity < 1,
        westDoorGlass: westDoorGlass?.point.z};
    });
    console.log('74 atrium', JSON.stringify(result));
    assert.equal(result.floors, 4);
    assert.ok(result.westSetback == null || result.westSetback < 5, 'The west roof stops short of the brick end wall');
    assert.ok(result.center > 20 && result.center < 22.5, 'Rear skylight nearly meets the main roof');
    assert.ok(result.west < result.center - 4 && result.east < result.center - 2,
      'West and east roof planes descend from the central ridge');
    assert.ok(Math.abs(result.west - result.underside) < .25, 'Kalwall has an underside visible from the plaza');
    assert.ok(result.translucent && result.facets >= 10 && result.westDoorGlass > 26,
      'Translucent, folded glass reaches the west entrance');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
