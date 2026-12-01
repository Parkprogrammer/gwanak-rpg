// node tests/run.js tests/310-engineer-house.js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function main() {
  const args = process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 680 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(process.argv[2] + "?server=off&gfx=low&tut=0", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.ZoneEng?.ready && window.Roads?.ready, null, { timeout: 120000 });
    const atGate = await page.evaluate(() => ({
      ready: ZoneEng.stats.per["310"].nearDetail,
      allocated: ZoneEng.meshes.flatMap(m => m.children).filter(c => c.name.startsWith("zone-eng-detail-")).length
    }));
    assert.deepEqual(atGate, {ready:false,allocated:0}, "distant detail is not allocated on entry");
    for (const near of [true, false, true]) {
      await page.evaluate(near => {
        // Keep the normal scene camera in this district (or at the gate) through a LOD tick.
        const g = window.__g;
        g.P.x = near ? 23 : 0;
        g.P.z = near ? 1484 : 0;
        g.camera.position.set(g.P.x, 180, g.P.z);
      }, near);
      await page.waitForFunction(near => ZoneEng.stats.per["310"].nearDetail === near, near, { timeout: 10000 });
      const model = await page.evaluate(() => {
        const g = window.__g, b = g.BYDONG.get("310"), mesh = ZoneEng.meshes[2];
        const door = g.NODES[b.door].slice(0, 2), grade = Roads.groundHeight(...door);
        const ray = new THREE.Raycaster();
        function hit(x, y, z, dx, dy, dz) {
          ray.set(new THREE.Vector3(x, grade+y, z), new THREE.Vector3(dx, dy, dz));
          return ray.intersectObject(mesh, true)[0];
        }
        const roof = (x,z) => hit(x, 30, z, 0, -1, 0)?.point.y - grade;
        const walk = (x,z) => {
          const h = g.standingHeight(x,z);
          return { h:h-grade, error:Math.abs(hit(x, 1.4, z, 0,-1,0)?.point.y-h), blocked:!!g.buildingAt(x,z) };
        };
        const wall = y => hit(-40, y, 1484.48, 1,0,0)?.point.x;
        // East roof, two forecourt canopies, west basement glazing and dissimilar end walls.
        function gableTile(z, sign) {
          const r = hit(-2.15, 8.52, z, 0,0,sign);
          return r?.face.materialIndex===0 ? Math.floor(r.uv.x*8) + 8*(3-Math.floor(r.uv.y*4)) : null;
        }
        return {
          submitted: [mesh, ...mesh.children.filter(c => c.visible && c.name.startsWith("zone-eng-detail-"))]
            .reduce((sum,m) => sum + m.geometry.groups.reduce((n,group)=>n+group.count/3,0), 0),
          allocated: mesh.children.some(c => c.name==="zone-eng-detail-310"),
          visibleDetail: mesh.children.some(c => c.name==="zone-eng-detail-310" && c.visible),
          districtTris:ZoneEng.stats.tris_2, allFar:ZoneEng.stats.farTris_2,
          doors:door, floors:b.fl, height:b.h, ridge:roof(-3.60,1484), wing:roof(10.07,1464.1),
          canopy:roof(11.36,1484.90), west:[-4.8,-1.43,2.88].map(wall),
          cliff:grade-Roads.groundHeight(-20,1484.48), north:gableTile(1448,1), south:gableTile(1523,-1),
          stairs:[12.98,12.58,12.24,12.00,10.03,8.1].map(x=>walk(x,1483.91)),
          ramp:[1470.65,1473.1,1475.6,1478.0,1480.2].map(z=>walk(12.80,z)),
          turn:[12.79,12.36,11.82,10.76].map(x=>walk(x,1480.36)),
          behindDoor:g.buildingAt(7.1,1483.9)?.dong
        };
      });
      console.log(near ? "near" : "far", JSON.stringify(model));
      assert.equal(model.submitted,model.districtTris);
      assert.equal(model.visibleDetail,near);
      assert.equal(model.allocated,near,"distant detail is released and can be recreated");
      if(near)assert(model.submitted>model.allFar);
      else assert.equal(model.submitted,model.allFar);
      assert.deepEqual(model.doors,[12,1483.9]);
      assert.equal(model.floors,2);
      assert.equal(model.height,12.26);
      assert(Math.abs(model.ridge-12.26)<.035 && Math.abs(model.wing-4.35)<.04 && Math.abs(model.canopy-5.58)<.04);
      assert(model.cliff>5.8, "the two west basement floors must remain exposed");
      assert(model.west[1]<model.west[0]-.7 && model.west[2]<model.west[1]-1.4, "inclined western glass lobby");
      assert.equal(model.north,9, "glazed north gable");
      assert.equal(model.south,13, "solid south gable");
      for (const route of [model.stairs,model.ramp]) {
        assert(route.every(p=>!p.blocked && p.error<.02), "the walk surface follows its rendered steps or ramp");
        assert(route.slice(1).every((p,i)=>p.h>=route[i].h && p.h-route[i].h<.25));
      }
      assert(model.turn.every(p=>!p.blocked && p.error<.02 && Math.abs(p.h-.54)<.02), "level turn from the ramp onto the porch");
      assert(Math.abs(model.stairs.at(-1).h-.54)<.02);
      assert.equal(model.behindDoor,"310");
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
