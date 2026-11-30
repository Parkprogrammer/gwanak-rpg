// node tests/run.js tests/223-lecture-hall.js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function main() {
  const args = process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] :
    ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ args });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 680 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(process.argv[2] + "?server=off&gfx=low", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.Woosuk?.ready && window.Roads?.ready, null, { timeout: 120000 });
    for (const near of [true, false]) {
      await page.evaluate(near => {
        const g = window.__g;
        g.P.x = near ? 385 : -650;
        g.P.z = near ? -400 : -900;
        g.camera.position.set(g.P.x, 90, g.P.z);
      }, near);
      await page.waitForFunction(near => Woosuk.detail.visible === near, near);
      const shape = await page.evaluate(() => {
        const g = window.__g, b = g.BYDONG.get("223"), mesh = Woosuk.mesh;
        const origin = b.p[4], end = b.p[5], base = b.woosuk.YT0;
        const width = Math.hypot(end[0]-origin[0], end[1]-origin[1]);
        const along = [(end[0]-origin[0])/width, (end[1]-origin[1])/width], out = [-along[1],along[0]];
        const ray = new THREE.Raycaster();
        function cast(s,d,y,dx,dy,dz) {
          const x = origin[0]+along[0]*s+out[0]*d, z = origin[1]+along[1]*s+out[1]*d;
          ray.set(new THREE.Vector3(x,base+y,z), new THREE.Vector3(dx,dy,dz));
          return ray.intersectObject(mesh,false)[0];
        }
        function front(s,y) {
          const hit = cast(s,9,y,-out[0],0,-out[1]);
          return hit && { depth: hit.distance-9, material: hit.face.materialIndex };
        }
        const roof = (s,d) => cast(s,d,40,0,-1,0)?.point.y-base;
        const soffit = cast(width*.47,-.5,6,0,1,0)?.point.y-base;
        const top = roof(width*.47,-.5);
        return { width, top, soffit, roofWorld:base+top, registered:b.h, height: top-soffit, floors: b.fl, door: g.NODES[b.door].slice(0,2),
          jambs:[front(.20,16),front(width-.20,16)], panes:Array.from({length:14},(_,i)=>front(.43+(width-.86)*(i+.5)/14,16)),
          lobby:front(width*.55,7), terrace:roof(8,-15), plant:roof(8,-31.6), link:roof(-2,-6) };
      });
      console.log(near ? "near" : "far", JSON.stringify(shape));
      assert.equal(shape.floors,5);
      assert.deepEqual(shape.door,[372.7,-377.6]);
      assert.equal(shape.registered,26.7);
      assert(shape.roofWorld>80 && shape.roofWorld<83);
      assert(Math.abs(shape.height-10.85)<.03);
      assert(shape.width/shape.height>1.49 && shape.width/shape.height<1.54);
      assert(shape.jambs.every(hit=>hit?.material===1 && Math.abs(hit.depth)<.025));
      assert(shape.panes.every(hit=>hit?.material===2 && Math.abs(hit.depth-2.45)<.035));
      assert(shape.lobby?.material===2 && shape.lobby.depth>3.9);
      assert(shape.terrace<shape.plant && shape.plant<shape.top-2.1 && shape.link<shape.top-5.5);
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
