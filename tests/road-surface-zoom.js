// Render the same patch at two camera distances with a fixed footprint and sun.
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const browser = await chromium.launch({args:["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    const script = name => new URL(name, process.argv[2]).href;
    await page.addScriptTag({url:script("three.min.js")});
    await page.evaluate(() => {
      const renderer = new THREE.WebGLRenderer();
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, .1, 120);
      // Exercise both the low- and normal-quality pavement shaders at the gate.
      for (const Material of [THREE.MeshLambertMaterial, THREE.MeshStandardMaterial]) {
        const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new Material({color:0x555555}));
        road.name = "roads-asphalt";
        road.rotation.x = -Math.PI / 2;
        road.position.set(-230.2, 0, -423.9);
        scene.add(road);
      }
      scene.add(new THREE.AmbientLight(0xffffff, 1));
      document.body.dataset.season = "winter";
      window.GFX = {ready:true, tier:"low"};
      window.__g = {renderer, scene, camera, skyDome:{}, P:{}};
    });
    await page.addScriptTag({url:script("gfx-plus.js")});
    await page.waitForFunction(() => {
      GfxPlus.prepareNextMaterial();
      return __g.scene.children.filter(o => o.isMesh).every(o => o.material.userData.gpKind === 2);
    });
    const results = await page.evaluate(() => {
      const {renderer, scene, camera} = __g;
      const size = 192, target = new THREE.WebGLRenderTarget(size, size);
      renderer.setRenderTarget(target);
      const roads = scene.children.filter(o => o.isMesh);
      const results = [];
      for (const road of roads) {
        for (const mesh of roads) mesh.visible = mesh === road;
        let uniforms;
        const effect = road.material.onBeforeCompile;
        road.material.onBeforeCompile = function (shader, r) {
          effect.call(this, shader, r);
          uniforms = shader.uniforms;
          uniforms.gpSun.value.set(0, 1, 0, 1);
          uniforms.gpSkyH.value.set(0);
        };
        const capture = (height, snow, wet, time) => {
          camera.position.copy(road.position);
          camera.position.y = height;
          camera.up.set(0, 0, -1);
          camera.lookAt(road.position);
          if (!uniforms) renderer.render(scene, camera);
          uniforms.gpA.value.set(snow, wet, 0, time);
          renderer.render(scene, camera);
          const pixels = new Uint8Array(size * size * 4);
          renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
          return pixels;
        };
        const near = capture(10, 0, 0, 0), far = capture(65, 0, 0, 0);
        const snow = capture(10, .30, 0, 0);
        const wet = capture(10, 0, 1, 0), later = capture(10, 0, 1, .48);
        let sparks = 0, snowy = 0, pooled = 0, moving = 0;
        for (let i = 0; i < near.length; i += 4) {
          if (near[i] > far[i] + 4) sparks++;
          if (snow[i] > near[i] + 8) snowy++;
          if (wet[i] < near[i] - 1) pooled++;
          if (later[i] !== wet[i]) moving++;
        }
        results.push({material:road.material.type, sparks, snowy, pooled, moving, pixels:size * size});
      }
      target.dispose();
      return results;
    });
    console.log(JSON.stringify(results));
    assert.deepEqual(errors, []);
    for (const {material, sparks, snowy, pooled, moving, pixels} of results) {
      assert.equal(sparks, 0, material + " adds bright cells only at close range");
      assert(snowy > 0 && snowy < pixels, material + " lost patchy winter snow");
      assert(pooled > 0 && pooled < pixels, material + " lost local wet patches");
      assert.equal(moving, 0, material + " draws moving drop marks on still wet pavement");
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
