// node tests/run.js tests/138-north-front.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] + '?server=off&gfx=low', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.B138?.ready, null, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const building = __g.BYDONG.get('138');
      const [west, east] = building.p;
      const side = new THREE.Vector2(east[0] - west[0], east[1] - west[1]).normalize();
      const outward = new THREE.Vector3(side.y, 0, -side.x);
      const middle = new THREE.Vector3((west[0] + east[0]) * .5, 0, (west[1] + east[1]) * .5);
      const ray = new THREE.Raycaster();
      const mesh = B138.mesh;
      mesh.updateMatrixWorld(true);
      function projection(offset, height) {
        const point = middle.clone().addScaledVector(outward, 6);
        point.x += offset * side.x;
        point.z += offset * side.y;
        point.y = height;
        ray.set(point, outward.clone().negate());
        const hit = ray.intersectObject(mesh, false)[0];
        return hit ? 6 - hit.distance : -Infinity;
      }
      // Look for solid projection across the middle of the north wall. The thin
      // railings and roof cap are intentionally excluded by the thickness check.
      const ranges = [];
      let start;
      for (let y = B138.stats.YF + 1; y < building.top + 1; y += .12) {
        const d = projection(0, y);
        if (d > .55 && d > projection(4, y) + .45) {
          if (start === undefined) start = y;
        } else if (start !== undefined) {
          if (y - start > .52) ranges.push([start, y]);
          start = undefined;
        }
      }
      // Sample the curtain wall below the roof, where the engineering faculty
      // photograph shows flat panes facing three distinct directions.
      const { geometry } = mesh;
      const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
      const glazing = geometry.groups.find(group => group.materialIndex === 1);
      const [a, b] = building.p.slice(2, 4);
      const streetNormal = new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize();
      const directions = new Set();
      for (let i = glazing.start; i < glazing.start + glazing.count; i++) {
        const vertex = geometry.index ? geometry.index.getX(i) : i;
        const y = position.getY(vertex);
        if (y < B138.stats.YF + 3 || y > B138.stats.YF + 12 || Math.abs(normal.getY(vertex)) > .03) continue;
        if (normal.getX(vertex) * streetNormal.x + normal.getZ(vertex) * streetNormal.y < .7) continue;
        directions.add(Math.round(THREE.MathUtils.radToDeg(Math.atan2(normal.getX(vertex), normal.getZ(vertex)))));
      }
      return { floors: building.fl, ranges, glassDirections: [...directions], drawGroups: mesh.geometry.groups.length };
    });
    console.log('138 north elevation', JSON.stringify(result));
    assert.equal(result.floors, 6);
    assert.equal(result.ranges.length, 3, 'Three separate curved balcony fronts on the north end');
    assert.equal(result.glassDirections.length, 3, 'Three flat faces on the street-side glass tower');
    assert.equal(result.drawGroups, 3);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
