// node tests/run.js tests/301-302-engineering.js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function main() {
  const args = process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport: { width: 980, height: 700 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(process.argv[2] + "?server=off&gfx=low&tut=0", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.EngTowers?.ready && window.Roads?.ready, null, { timeout: 120000 });
    const result = await page.evaluate(() => {
      const g = window.__g, a = g.BYDONG.get("301"), b = g.BYDONG.get("302");
      const surface = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      const ray = new THREE.Raycaster();
      function hit(mesh, origin, direction) {
        ray.set(new THREE.Vector3(...origin), new THREE.Vector3(...direction));
        return ray.intersectObject(mesh)[0]?.point;
      }
      const levels = ["near", "far"].map(lod => {
        const tower = new THREE.Mesh(a.engTowers[lod], surface);
        const block = new THREE.Mesh(b.engTowers[lod], surface);
        function roof(x, z) { return hit(tower, [x, 350, z], [0, -1, 0])?.y; }
        const podium = [1288, 1302, 1322, 1340, 1359.5].map(z => [123.1, 126, 128.9].map(x => roof(x, z)));
        const towerRoof = [115.5, 122, 129, 138].map(x => [1381, 1384, 1387].map(z => roof(x, z)));
        const y = EngTowers.xbox.y - 7;
        function westWall(z) { return hit(block, [95, y, z], [1, 0, 0])?.x; }
        const glassDepth = westWall(1457.2) - westWall(1462);
        const terrace = hit(block, [115.1, 350, 1437.6], [0, -1, 0])?.y;
        const roofBehind = hit(block, [115.1, 350, 1450.7], [0, -1, 0])?.y;
        // Test the travel envelope on the actual mapped lines, including the arrival node.
        const clearances = {};
        for (const road of [232, 245]) {
          const points = g.D.r[road].p;
          let minClearance = Infinity, blocked = 0;
          for (let i = 1; i < points.length; i++) {
            const [x0, z0] = points[i-1], [x1, z1] = points[i];
            const steps = Math.ceil(Math.hypot(x1-x0, z1-z0) / .24);
            for (let j = 0; j <= steps; j++) {
              const x = x0 + (x1-x0)*j/steps, z = z0 + (z1-z0)*j/steps;
              const floor = g.standingHeight(x, z);
              if (g.buildingAt(x, z, .28)) blocked++;
              const ceiling = hit(block, [x, floor + .16, z], [0, 1, 0]);
              if (ceiling) minClearance = Math.min(minClearance, ceiling.y - floor);
            }
          }
          clearances[road] = {minClearance, blocked};
        }
        return {lod, podium, towerRoof, glassDepth, terraceDrop: roofBehind - terrace, clearances};
      });
      const [start, end] = g.D.r[231].p.slice(1, 3);
      let previous, maxRise = 0, count = 0;
      const steps = Math.ceil(Math.hypot(end[0]-start[0], end[1]-start[1]) / .24);
      for (let i = 0; i <= steps; i++) {
        const x = start[0] + (end[0]-start[0])*i/steps, z = start[1] + (end[1]-start[1])*i/steps;
        const height = EngTowers.surf301(x, z);
        if (height != null && previous != null) {
          maxRise = Math.max(maxRise, Math.abs(height-previous));
          count++;
        }
        previous = height;
      }
      surface.dispose();
      return {levels, maxRise, count, buildings: [a, b].map(v => [v.fl, v.h, v.door])};
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(result.buildings, [[15, 73.47, 2528], [10, 39.7, 2549]]);
    for (const level of result.levels) {
      for (const [left, crown, right] of [...level.podium, ...level.towerRoof]) {
        assert(crown > left + .65 && crown > right + .65, level.lod + " barrel vault lost its curved cross section");
      }
      assert(level.glassDepth > 3 && level.glassDepth < 4.1, level.lod + " west atrium depth " + level.glassDepth);
      assert(level.terraceDrop > 7 && level.terraceDrop < 8, level.lod + " north terrace step " + level.terraceDrop);
      for (const [road, clearance] of Object.entries(level.clearances)) {
        assert.equal(clearance.blocked, 0, level.lod + " obstructed road " + road);
        assert(Number.isFinite(clearance.minClearance) && clearance.minClearance > (road === "232" ? 3.4 : 2.1),
          level.lod + " road " + road + " clearance " + clearance.minClearance);
      }
    }
    assert(result.count >= 10 && result.maxRise > .1 && result.maxRise < .161, "Road 231 step rise " + result.maxRise);
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
