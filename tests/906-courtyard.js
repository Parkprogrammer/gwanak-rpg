// node tests/run.js tests/906-courtyard.js
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const args = process.env.CHROME_ANGLE ? ['--use-angle=' + process.env.CHROME_ANGLE] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    await page.goto(process.argv[2] + '?server=off&gfx=low&zs=906', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.ZoneSouth?.ready && window.Roads?.ready && window.PlacementFix?.sweep, null, { timeout: 120000 });
    const { floors, frames } = await page.evaluate(async () => {
      await PlacementFix.sweep();
      const mesh = __g.BYDONG.get('906').mesh;
      // Surveyed inside corner and the two ends of its wings (campus.json, X/Z).
      // In the campus-map photo, the short wing is on the left and the long wing on the right.
      const corner = new THREE.Vector2(635.1, -55.9);
      function facadeProbe(end, side) {
        const along = end.clone().sub(corner).normalize();
        const outward = new THREE.Vector2(along.y, -along.x).multiplyScalar(side);
        const direction = new THREE.Vector3(-outward.x, 0, -outward.y);
        const ray = new THREE.Raycaster();
        ray.far = 8;
        return (alongWall, y, object = mesh) => {
          const point = corner.clone().addScaledVector(along, alongWall).addScaledVector(outward, 3);
          ray.set(new THREE.Vector3(point.x, y, point.y), direction);
          const [hit] = ray.intersectObject(object, true);
          return hit ? hit.distance - 3 : NaN; // Positive values are behind the footprint.
        };
      }
      mesh.updateMatrixWorld(true);
      const leftEnd = new THREE.Vector2(615.7, -52.7);
      const left = facadeProbe(leftEnd, 1);
      const right = facadeProbe(new THREE.Vector2(643.2, -7.0), -1);
      const courtGround = Roads.groundHeight(634, -53);
      // Mid-window heights on floors 3–6, measured from the courtyard beside the entrance.
      const floors = [7.1, 9.9, 12.7, 15.5].map(height => {
        const y = courtGround + height;
        return {
          windows: [2, 6, 10, 14, 18].map(s => left(s, y)),
          piers: [4, 8, 12, 16].map(s => left(s, y)),
          gallery: [1.5, 3.5, 5.5].map(s => right(s, y)),
          nextWindow: right(9, y)
        };
      });
      // Four ground-floor room windows beside the entrance have a central mullion in front of the glass.
      const profiles = __g.scene.getObjectByName('facade-profiles-906');
      profiles.updateMatrixWorld(true);
      const bayWidth = leftEnd.distanceTo(corner) / 5;
      const frames = [1, 2, 3, 4].map(bay => {
        const s = (bay + 0.5) * bayWidth, y = courtGround + 1.4;
        return left(s, y) - left(s, y, profiles);
      });
      return { floors, frames };
    });
    // Room glass sits a few decimetres behind brick. A walkable gallery has over a metre of depth.
    const shallowPane = d => d > 0.1 && d < 0.6;
    for (const [i, floor] of floors.entries()) {
      const name = '906 courtyard, floor ' + (i + 3);
      assert(floor.windows.every(shallowPane), name + ' left room windows: ' + floor.windows);
      assert(floor.piers.every(d => Math.abs(d) < 0.15), name + ' brick between windows: ' + floor.piers);
      assert(floor.gallery.every(d => d > 1.2), name + ' right recessed gallery: ' + floor.gallery);
      assert(shallowPane(floor.nextWindow), name + ' room window beyond gallery: ' + floor.nextWindow);
    }
    assert(frames.every(gap => gap > 0 && gap < 0.2), 'ground-floor frame-to-pane gaps after prop placement: ' + frames);
    console.log('906 courtyard: five left room windows, recessed right gallery and adjacent room windows verified on floors 3–6');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
