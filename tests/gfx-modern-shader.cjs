// CHROME=/path/to/chromium node tests/run.js tests/gfx-modern-shader.cjs
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage();
    await page.addScriptTag({path:path.join(__dirname, "..", "three.min.js")});
    await page.evaluate(() => {
      const renderer = new THREE.WebGLRenderer();
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60,1,.1,10);
      camera.position.z = 3;
      const normalMap = new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);
      normalMap.needsUpdate = true;
      const geometry = new THREE.BoxGeometry(.4,.4,.4);
      for (const [i,options] of [{},{flatShading:true},{normalMap}].entries()) {
        const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial(options));
        mesh.position.x = (i-1)*.7;
        scene.add(mesh);
      }
      window.__g = {renderer, scene, camera};
      window.GFX = {off:false}; // The campus has its own shadow and resolution controls.
    });
    await page.addScriptTag({path:path.join(__dirname, "..", "gfx-modern.js")});
    await page.waitForFunction(() => GfxModern.stats().specAAPatched === 3);
    const variants = await page.evaluate(() => {
      const {renderer,scene,camera} = __g, gl = renderer.getContext();
      renderer.render(scene,camera);
      return renderer.info.programs.map(p => ({
        patched:p.cacheKey.includes("gmSpecAA1"),
        linked:gl.getProgramParameter(p.program,gl.LINK_STATUS),
        log:gl.getProgramInfoLog(p.program)
      }));
    });
    assert.equal(variants.length,3,"smooth, flat and normal-mapped shader variants");
    for (const variant of variants) {
      assert.ok(variant.patched,"the graphics module must actually patch each shader");
      assert.ok(variant.linked,variant.log);
    }
    console.log("PASS: three specular AA shader variants linked");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
