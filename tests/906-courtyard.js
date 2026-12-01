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
    const far = await page.evaluate(() => {
      const g = __g, b = g.BYDONG.get('906');
      const flat = b.mesh.geometry.groups[0].count;
      const allocated = !!g.scene.getObjectByName('facade-profiles-906');
      g.P.x = 630; g.P.z = -62; g.camDist = 13;
      return { flat, allocated };
    });
    assert.equal(far.allocated, false, 'Detailed 906 windows remain unallocated at the gate');
    await page.waitForFunction(() => !!__g.scene.getObjectByName('facade-profiles-906'));
    const flatCount = await page.evaluate(() => __g.BYDONG.get('906').mesh.geometry.groups[0].count);
    assert.ok(flatCount < far.flat, 'Flat bays are removed from the draw when recessed windows appear');
    const { floors, frames, stacks, entranceOffsets, branch, recessedFoot } = await page.evaluate(async () => {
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
      // Cross-sections through the five photographed stacks, between the room windows.
      // The probe returns negative depth for a surface in front of the brick.
      const stacks = [7.1, 15.5].flatMap(h => [
        ...[.32, 7.09, 15.73].map(s => left(s, courtGround + h)),
        ...[7.26, 13.82].map(s => right(s, courtGround + h))
      ]);
      // Follow the middle left pipe around the entrance beam and the diagonal
      // connection from the stair window sill into the trunk on its left.
      const entranceOffsets = [
        [7.09, 3.47], [7.37, 3.23], [7.76, 2.99], [7.97, 1.4],
        [.36, 3.47], [.13, 1.4]
      ].map(([s, h]) => left(s, courtGround + h));
      const branch = [[14.73, 13.91], [14.48, 13.73], [14.22, 13.64], [13.82, 13.46]]
        .map(([s, h]) => right(s, courtGround + h));
      const recessedFoot = right(13.82, courtGround + 1.4);
      return { floors, frames, stacks, entranceOffsets, branch, recessedFoot };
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
    const proudOfBrick = depth => depth < -.22 && depth > -.45;
    assert(stacks.every(proudOfBrick), 'Five round downspouts across both wings: ' + stacks);
    assert(entranceOffsets.every(proudOfBrick), 'Both offsets land on the entrance piers: ' + entranceOffsets);
    assert(branch.every(proudOfBrick), 'Stair window branch meets the vertical pipe: ' + branch);
    assert(recessedFoot > .85 && recessedFoot < 1.1, 'Pipe follows the recessed ground floor: ' + recessedFoot);
    // Non-recursive game picks must still hit the recessed wall and belong to the original building.
    const picked = await page.evaluate(() => {
      const g = __g, b = g.BYDONG.get('906'), glazing = g.scene.getObjectByName('facade-glazing-906');
      const ray = new THREE.Raycaster();
      const corner = new THREE.Vector2(635.1, -55.9);
      const along = new THREE.Vector2(615.7, -52.7).sub(corner).normalize();
      const normal = new THREE.Vector2(along.y, -along.x);
      const from = corner.clone().addScaledVector(along, 10).addScaledVector(normal, 3);
      ray.set(new THREE.Vector3(from.x, Roads.groundHeight(634, -53) + 9.9, from.y),
        new THREE.Vector3(-normal.x, 0, -normal.y));
      const body = ray.intersectObject(b.mesh, false)[0], pane = ray.intersectObject(glazing, false)[0];
      return !!pane && body?.object === b.mesh && Math.abs(body.distance - pane.distance) < 1e-4
        && glazing.geometry.getAttribute('uv1').count === glazing.geometry.getAttribute('position').count;
    });
    assert.ok(picked, 'Recessed pane remains clickable with night lighting coordinates');
    const goToGate = await page.evaluate(() => {
      const g = __g;
      g.P.x = g.GATE[0]; g.P.z = g.GATE[1];
      return ZoneSouth.windows.builtDetails;
    });
    await page.waitForFunction(() => ZoneSouth.windows.residentDetails === 0);
    assert.equal(await page.evaluate(() => __g.BYDONG.get('906').mesh.geometry.groups[0].count), far.flat);
    await page.evaluate(() => { __g.P.x = 630; __g.P.z = -62; });
    await page.waitForFunction(previous => ZoneSouth.windows.builtDetails > previous
      && !!__g.scene.getObjectByName('facade-profiles-906'), goToGate);
    console.log('906 courtyard windows, gallery, five downspouts and both pipe offsets verified');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
