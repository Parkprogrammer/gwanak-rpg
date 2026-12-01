// node tests/run.js tests/139-equipment-yard.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    await page.goto(process.argv[2] + '?server=off&gfx=low&natsci=139', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.ZoneNatsci?.ready && window.Roads?.ready, null, { timeout: 120000 });
    // Move close enough for the renderer to use the facade with modeled window recesses.
    await page.evaluate(() => {
      window.startingScienceFacade = __g.BYDONG.get('139').mesh.geometry;
      __g.P.x = 268.18;
      __g.P.z = 693.30;
      __g.camera.position.set(268.18, Roads.surfaceH(268.18, 693.30) + 2.55, 693.30);
    });
    await page.waitForFunction(() => __g.BYDONG.get('139').mesh.geometry !== window.startingScienceFacade, null, { timeout: 15000 });
    const result = await page.evaluate(() => {
      const b = __g.BYDONG.get('139'), mesh = b.mesh;
      mesh.updateMatrixWorld(true);
      const hit = (point, direction) => {
        const ray = new THREE.Raycaster(new THREE.Vector3(...point), new THREE.Vector3(...direction));
        return ray.intersectObject(mesh, false)[0];
      };
      const top = (x, z) => hit([x, 200, z], [0, -1, 0]).point.y;
      // At this bay the north wall is at Z=710.7, with the glass recessed behind it.
      const x = 272.2, wallZ = 710.7, grade = Roads.surfaceH(x, wallZ - .7);
      const windowRows = [];
      let inWindow = false;
      for (let y = grade + .15; y < top(x, wallZ + 1); y += .13) {
        const face = hit([x, y, wallZ - .55], [0, 0, 1]);
        const glass = face && face.point.z > wallZ + .1 && face.point.z < wallZ + .6;
        if (glass && !inWindow) windowRows.push(y);
        inWindow = glass;
      }
      // The street photo shows the parapet above the tank in projection.
      // Measure along the sightline from the panorama through the vessel to the same roof bay.
      const eyeX = 268.17569, eyeZ = 693.29898, eyeY = Roads.surfaceH(eyeX, eyeZ) + 2.55;
      const tx = 264.4, tz = 707, roofZ = wallZ + .3;
      const scale = (roofZ - eyeZ) / (tz - eyeZ);
      const roofY = top(eyeX + (tx - eyeX) * scale, roofZ);
      const crownY = top(tx, tz);
      const projectedGap = (roofY - eyeY) / scale + eyeY - crownY;
      const tankHeight = crownY - Roads.surfaceH(tx, tz);
      return { registeredFloors: b.fl, windowRows, relativeRoofGap: projectedGap / tankHeight };
    });
    console.log('139 service yard', JSON.stringify(result));
    assert.equal(result.registeredFloors, 4);
    assert.equal(result.windowRows.length, 3, 'Three separate rows of glazing above the service yard');
    // In the September 2025 panorama, this gap is roughly a quarter of the visible tank.
    assert(result.relativeRoofGap > .10 && result.relativeRoofGap < .40,
      'Roof clearance relative to tank height from the panorama station: ' + result.relativeRoofGap);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
