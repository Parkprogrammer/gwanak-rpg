// node tests/run.js tests/203-spc-wing.js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function main() {
  const args = process.platform === "darwin" ? ["--use-angle=metal"] :
    ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 740 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.argv[2] + "?server=off&gfx=low", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.B200?.ready, null, { timeout: 120000 });

    for (const near of [true, false]) {
      await page.evaluate(near => {
        const g = window.__g, [x, z] = g.BYDONG.get("203").c;
        g.P.x = x + (near ? 35 : 500);
        g.P.z = z;
        g.camera.position.set(g.P.x, 75, z);
      }, near);
      await page.waitForFunction(near => B200.mesh203.geometry.groups.length === (near ? 3 : 2), near);
      const shape = await page.evaluate(() => {
        const b = __g.BYDONG.get("203"), mesh = B200.mesh203;
        const [x, z] = b.p[3], [endX, endZ] = b.p[5], base = B200.stats.b203.Y;
        const north = new THREE.Vector3(endX - x, 0, endZ - z).normalize();
        const east = new THREE.Vector3(-north.z, 0, north.x);
        const ray = new THREE.Raycaster();
        function hits(u, d, h, direction) {
          const origin = new THREE.Vector3(x, base + h, z).addScaledVector(north, u).addScaledVector(east, d);
          ray.set(origin, direction);
          return ray.intersectObject(mesh, false);
        }
        // Cast just outside each brick face. The three wrapping window heads project beyond it.
        function headLevels(u, d) {
          const heights = hits(u, d, 30, new THREE.Vector3(0,-1,0)).map(hit => hit.point.y - base);
          return heights.filter((h, i) => h > 4 && h < 19 && (!i || Math.abs(heights[i-1] - h) > .02));
        }
        function distances(u, d, heights, direction) {
          return heights.map(h => hits(u, d, h, direction)[0]?.distance);
        }
        const heights = [2, 6.7, 11.5, 16.8];
        return {
          eastHeads: headLevels(3.2, -5.23), southHeads: headLevels(1.83, -10),
          end: distances(3.2, 10, heights, east.clone().negate()),
          side: distances(-5, -15, heights, north),
          lobby: distances(10, 10, [11.5], east.clone().negate())[0],
          floors: b.fl, door: __g.NODES[b.door].slice(0,2)
        };
      });
      for (const heads of [shape.eastHeads, shape.southHeads]) {
        assert.equal(heads.length, 3, "Three continuous rows on both faces of the corner");
        assert(heads.every((h,i) => Math.abs(h - [18.37,13.52,8.67][i]) < .35));
      }
      for (const depths of [shape.end, shape.side]) {
        assert(depths.slice(1).every(depth => depths[0] - depth > .7), "Lower glazing recedes under the windows");
      }
      assert(shape.end[2] - shape.lobby > 4, "The end window is set back from the distinct lobby face");
      assert.equal(shape.floors, 5);
      assert.deepEqual(shape.door, [-245.6,432.9]);
      console.log(near ? "near" : "far", JSON.stringify(shape));
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
