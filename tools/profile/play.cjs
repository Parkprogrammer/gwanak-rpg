const path = require("node:path");
const {
  startServer,
  launchBrowser,
  outputDirectory,
  writeJSON,
  revision,
} = require("./common.cjs");

const root = path.resolve(process.env.PROFILE_ROOT || path.join(__dirname, "../.."));
const out = outputDirectory();
const device = process.argv[3] || "desktop";
if (!["desktop", "mobile"].includes(device))
  throw new Error("Expected desktop or mobile");
const mode = process.argv[4] || "walk";
if (!["walk", "first-walk", "trees", "scenes"].includes(mode))
  throw new Error("Expected walk, first-walk, trees or scenes");
const mobile = device === "mobile";
const save = (name, data) => writeJSON(out, name, data);

// This function is evaluated in the game page.
function install(includeDistricts) {
  const g = window.__g,
    R = g.renderer,
    gl = R.getContext(),
    gpu = gl.getExtension("EXT_disjoint_timer_query_webgl2"),
    dbg = gl.getExtension("WEBGL_debug_renderer_info");
  g.closeCard();
  g.setSpeed(1);
  const original = R.render,
    direct = R.renderBufferDirect,
    info = R.info;
  const perf = (window.__walkPerf = {
    mode: "normal",
    on: false,
    log: [],
    queries: [],
    seq: 0,
    gpuResults: [],
    gpuDisjoint: 0,
    census: null,
  });
  const objectTag = (obj) => {
    let n = obj;
    const names = [];
    while (n && names.length < 3) {
      if (typeof n.userData?.bld === "string")
        names.push("building-prop-" + n.userData.bld);
      if (n.userData?.dong) names.push("building-" + n.userData.dong);
      if (n.name) names.push(n.name);
      n = n.parent;
    }
    return (
      (names.join("/") || "(unnamed)") +
      " " +
      (obj.isInstancedMesh ? "instanced " : "") +
      obj.geometry.type +
      " " +
      (obj.material.name || obj.material.type || "multi")
    );
  };
  function censusDraw() {
    const obj = arguments[4],
      s = info.render,
      t = s.triangles,
      c = s.calls,
      ret = direct.apply(this, arguments);
    const tag = objectTag(obj),
      entry = perf.census[tag] || [0, 0];
    entry[0] += s.calls - c;
    entry[1] += s.triangles - t;
    perf.census[tag] = entry;
    const passMaterial = arguments[3];
    if (perf.shadowDraws && arguments[0] !== g.camera &&
        (passMaterial.isMeshDepthMaterial || passMaterial.isMeshDistanceMaterial)) {
      perf.shadowDraws[0] += s.calls - c;
      perf.shadowDraws[1] += s.triangles - t;
    }
    return ret;
  }
  perf.capturePasses = async (limit) => {
    const passes = {};
    for (let i = 0; i < limit && !(passes.plain && passes.shadow); i++) {
      perf.census = {};
      perf.shadowDraws = [0, 0];
      while (perf.census) await new Promise(requestAnimationFrame);
      const phase = perf.shadowDraws[0] ? "shadow" : "plain";
      passes[phase] ??= { objects: perf.lastCensus, shadow: perf.shadowDraws };
      perf.shadowDraws = null;
    }
    return passes;
  };
  function collect() {
    if (!gpu) return;
    if (gl.getParameter(gpu.GPU_DISJOINT_EXT)) {
      for (const [, q] of perf.queries) gl.deleteQuery(q);
      perf.gpuDisjoint += perf.queries.length;
      perf.queries = [];
      return;
    }
    while (perf.queries.length) {
      const [label, q] = perf.queries[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      perf.queries.shift();
      const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
      gl.deleteQuery(q);
      perf.gpuResults.push([label, ns / 1e6]);
    }
  }
  R.render = function (scene, cam) {
    if (scene !== g.scene || cam !== g.camera || R.getRenderTarget() !== null)
      return original.apply(this, arguments);
    if (perf.fixedForest) {
      // Same viewshed as the western forest edge in tests/forestshots.js.
      cam.position.set(-196, g.hAt(-196, 318) + 2.4, 318);
      cam.lookAt(-330, g.hAt(-330, 370) + 10, 370);
    }
    const measuring = perf.on;
    if (!measuring && perf.mode === "normal" && !perf.census)
      return original.apply(this, arguments);
    const reset = info.autoReset;
    info.autoReset = false;
    info.reset();
    if (measuring && ++perf.seq % 6 === 0) collect();
    let q = null;
    if (measuring && gpu && perf.mode !== "no-render" && perf.seq % 12 === 0) {
      q = gl.createQuery();
      gl.beginQuery(gpu.TIME_ELAPSED_EXT, q);
    }
    const t = performance.now();
    if (perf.census) R.renderBufferDirect = censusDraw;
    if (perf.mode !== "no-render") original.apply(this, arguments);
    const elapsed = performance.now() - t;
    if (q) {
      gl.endQuery(gpu.TIME_ELAPSED_EXT);
      perf.queries.push([perf.label, q]);
    }
    if (perf.census) {
      R.renderBufferDirect = direct;
      perf.lastCensus = perf.census;
      perf.census = null;
    }
    if (measuring)
      perf.log.push({
        startMs: t,
        submit: elapsed,
        calls: info.render.calls,
        tris: info.render.triangles,
      });
    info.autoReset = reset;
  };
  const getRoute = (target) => {
    const list = [];
    for (let i = 0; i < g.NODES.length; i++) {
      const a = g.NODES[i];
      if (Math.hypot(a[0] - target[0], a[1] - target[1]) > 260) continue;
      for (const [j, , car] of g.ADJ[i]) {
        if (!car) continue;
        const b = g.NODES[j],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          len = Math.hypot(dx, dz);
        if (len < 14) continue;
        // Frame the landmark at the beginning of a straight drivable stretch.
        const ux = dx / len,
          uz = dz / len,
          dist = Math.hypot(a[0] - target[0], a[1] - target[1]);
        if (dist < 8) continue;
        const align =
          (ux * (target[0] - a[0]) + uz * (target[1] - a[1])) / dist;
        let clear = true;
        for (let m = 0; m <= 36; m += 2) {
          if (g.buildingAt(a[0] + ux * m, a[1] + uz * m)) clear = false;
        }
        if (clear)
          list.push({
            start: a.slice(0, 2),
            heading: [ux, uz],
            length: len,
            target,
            dist,
            score: dist + Math.max(0, 42 - len) * 2 + (1 - align) * 44,
          });
      }
    }
    list.sort((a, b) => a.score - b.score);
    return list[0];
  };
  perf.routes = {
    gate: getRoute(g.GATE),
    engineering: getRoute(g.BYDONG.get("301").c),
  };
  if (includeDistricts) {
    perf.routes.lower = getRoute(g.BYDONG.get("43").c);
    const length = Math.hypot(134, 52);
    perf.routes.forest = { start: [-196, 318], heading: [-134/length, 52/length], target: [-330, 370] };
  }
  perf.pose = (region) => {
    const route = perf.routes[region];
    g.P.mt = null;
    g.P.route = [];
    g.P.x = route.start[0];
    g.P.z = route.start[1];
    g.faceTrail(...route.heading, 30);
    g.P.st = 100;
    g.t = 12 * 60;
  };
  perf.getState = () => ({
    gfx: window.GFX.stats(),
    drawBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    gpuRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null,
    timer: !!gpu,
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    routes: perf.routes,
  });
  perf.measure = (label, ms) =>
    new Promise((resolve) => {
      const p0 = [g.P.x, g.P.z],
        gpu0 = perf.gpuDisjoint;
      perf.log = [];
      perf.label = label;
      perf.seq = 0;
      perf.on = true;
      const intervals = [];
      let prev, start;
      function next(now) {
        if (prev !== undefined) intervals.push(now - prev);
        if (start === undefined) start = now;
        prev = now;
        if (now - start < ms) {
          requestAnimationFrame(next);
          return;
        }
        perf.on = false;
        collect();
        const p1 = [g.P.x, g.P.z];
        resolve({
          label,
          start: p0,
          end: p1,
          distance: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
          frames: perf.log,
          intervals,
          gpuDisjoint: perf.gpuDisjoint - gpu0,
          gfx: window.GFX.stats(),
          heap: performance.memory?.usedJSHeapSize,
        });
      }
      requestAnimationFrame(next);
    });
  perf.collect = collect;
  return perf.getState();
}
function dist(values) {
  if (!values.length) return null;
  const v = values.slice().sort((a, b) => a - b);
  const p = (n) => +v[Math.ceil(n * v.length) - 1].toFixed(2);
  return {
    n: v.length,
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2),
  };
}
// Time potentially synchronous WebGL calls and record their association with a slow frame.
// Install only for the instrumented first visit, after the game has booted.
function observeColdWebGL() {
  const gl = __g.renderer.getContext();
  const totals = {};
  const slow = [];
  for (const name of [
    "compileShader",
    "linkProgram",
    "getProgramParameter",
    "getShaderParameter",
    "getUniformLocation",
    "getActiveUniform",
    "getAttribLocation",
    "getActiveAttrib",
    "getProgramInfoLog",
    "getShaderInfoLog",
    "useProgram",
    "texImage2D",
    "texSubImage2D",
    "compressedTexImage2D",
    "generateMipmap",
    "bufferData",
    "bufferSubData",
    "drawElements",
    "drawElementsInstanced",
    "drawArrays",
    "drawArraysInstanced",
  ]) {
    const original = gl[name];
    if (!original) continue;
    const stats = (totals[name] = { calls: 0, ms: 0 });
    gl[name] = function (...args) {
      const start = performance.now();
      const result = original.apply(this, args);
      const elapsed = performance.now() - start;
      stats.calls++;
      stats.ms += elapsed;
      if (elapsed >= 2) slow.push({ name, startMs: start, elapsed });
      return result;
    };
  }
  window.__coldWebGL = { totals, slow };
}

async function heapAfterGC(cdp) {
  const before = await cdp.send("Runtime.getHeapUsage");
  await cdp.send("HeapProfiler.collectGarbage");
  const after = await cdp.send("Runtime.getHeapUsage");
  return { before, after };
}

async function firstWalk(page, cdp, prep, data) {
  await page.evaluate(observeColdWebGL);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
  await cdp.send("Profiler.start");
  await prep("gate", "normal");
  await page.keyboard.down("w");
  const w = await page.evaluate(() => __walkPerf.measure("gate-first", 4000));
  await page.keyboard.up("w");
  const { profile } = await cdp.send("Profiler.stop");
  save("first-walk.cpuprofile", profile);
  data.windows.push(w);
  data.webgl = await page.evaluate(() => window.__coldWebGL);
  data.heap = await heapAfterGC(cdp);
  data.gpu = await page.evaluate(() => {
    __walkPerf.collect();
    return __walkPerf.gpuResults;
  });
  save("first-walk.json", data);
  console.log(
    "FIRST WALK",
    JSON.stringify({
      interval: dist(w.intervals),
      heap: data.heap,
      slowestGL: data.webgl.slow
        .sort((a, b) => b.elapsed - a.elapsed)
        .slice(0, 6),
      renderWarnings: data.renderWarnings,
    }),
  );
}

// Fixed views preserve camera and viewport between revisions. The walk and
// no-render windows distinguish gameplay motion from the GPU submission cost.
async function profileScenes(page, cdp, prep, data) {
  const regions = ["gate", "engineering", "lower", "forest"];
  const sample = (label, duration) => page.evaluate(
    ([name, ms]) => __walkPerf.measure(name, ms), [label, duration],
  );
  for (const region of regions) await prep(region, "normal", 950);
  data.regions = {};
  for (const region of regions) {
    const samples = [];
    for (let i = 0; i < 2; i++) {
      await prep(region, "normal", 750);
      samples.push(await sample(region + "-fixed-" + i, 2400));
    }
    if (region === "gate" || region === "engineering") {
      await prep(region, "normal", 650);
      await page.keyboard.down("w");
      try { samples.push(await sample(region + "-walking", 3800)); }
      finally { await page.keyboard.up("w"); }
    }
    if (region === "gate" || region === "lower") {
      await prep(region, "no-render", 500);
      samples.push(await sample(region + "-no-render", 1700));
    }
    await prep(region, "normal", 650);
    const view = await page.evaluate(async () => {
      const passes = await __walkPerf.capturePasses(14);
      const g = __g;
      return { passes, camera: g.camera.position.toArray(),
        direction: g.camera.getWorldDirection(new THREE.Vector3()).toArray(),
        player: [g.P.x, g.P.z], time: g.t, gfx: GFX.stats() };
    });
    data.regions[region] = { ...view, samples };
  }
  data.gpu = await page.evaluate(async () => {
    for (let i = 0; i < 60 && __walkPerf.queries.length; i++) {
      await new Promise(requestAnimationFrame);
      __walkPerf.collect();
    }
    return { samples: __walkPerf.gpuResults, invalid: __walkPerf.gpuDisjoint,
      pending: __walkPerf.queries.length };
  });
  save("scenes.json", data);
  if (!mobile) {
    await prep("gate", "normal", 650);
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
    await cdp.send("Profiler.start");
    await page.waitForTimeout(3500);
    save("gate.cpuprofile", (await cdp.send("Profiler.stop")).profile);
  }
}

async function main() {
  const server = await startServer(root);
  let browser;
  try {
    browser = await launchBrowser({ runtime: true });
    const sceneProfile = mode === "scenes";
    const deviceOptions = mobile
      ? {
          viewport: { width: 390, height: 844 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          userAgent:
            "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
        }
      : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 };
    if (sceneProfile) deviceOptions.serviceWorkers = "block";
    const context = await browser.newContext(deviceOptions);
    if (sceneProfile) {
      await context.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
    }
    await context.routeWebSocket(/workers\.dev/, (route) => route.close());
    const p = await context.newPage(),
      cdp = await context.newCDPSession(p),
      errors = [],
      renderWarnings = [];
    p.on("console", (msg) => {
      if (/\[render\]|Shader Error|GL_INVALID|VALIDATE_STATUS/.test(msg.text()) && renderWarnings.length < 15)
        renderWarnings.push(msg.text());
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      let seed = 0x713a0109;
      Math.random = () => {
        seed = (Math.imul(1664525, seed) + 1013904223) | 0;
        return (seed >>> 0) / 4294967296;
      };
    });
    await p.goto(
      server.origin + "/?server=off&tut=0&gfx=" + (mobile ? "low" : "mid") +
        (sceneProfile ? "&mode=single&role=student&sw=0" : ""),
      { waitUntil: "domcontentloaded", timeout: 150000 },
    );
    await p.waitForFunction(
      () =>
        window.__g &&
        window.ZoneEng?.ready &&
        window.Roads?.ready &&
        window.EngTowers?.ready &&
        window.ZoneHumSoc?.ready &&
        window.ZoneArts?.ready &&
        window.ZoneSouth?.ready &&
        window.Forest?.ready &&
        window.GFX?.ready &&
        window.BuildQueue?.stats().pending === 0,
      null,
      { timeout: 120000 },
    );
    for (let i = 0; !sceneProfile && i < 5; i++) {
      const b = p.locator('#gm-title [data-a="new"]');
      if (await b.isVisible()) await b.press("Enter");
      const s = p.getByRole("button", { name: /합격통지서를 내민다/ });
      if (await s.isVisible()) await s.press("Enter");
      await p.waitForTimeout(170);
    }
    await p.waitForFunction(() => window.__rpg?.started, null, {
      timeout: 20000,
    });
    if (mode === "scenes") {
      await p.waitForFunction(() => window.ASSETS?.ready);
    }
    const state = await p.evaluate(install, sceneProfile);
    const data = {
      commit: revision(root),
      device,
      date: new Date().toISOString(),
      browser: browser.version(),
      state,
      windows: [],
      census: {},
      errors,
      renderWarnings,
    };
    console.log("READY", JSON.stringify(state));
    save("runtime-raw.json", data);
    const prep = async (region, mode, waitMs = 1200) => {
      await p.evaluate(
        ({ region, mode, sceneProfile }) => {
          if (sceneProfile) __g.closeCard();
          __walkPerf.mode = mode;
          __walkPerf.fixedForest = region === "forest";
          __walkPerf.pose(region);
        },
        { region, mode, sceneProfile },
      );
      await p.waitForTimeout(waitMs);
    };
    if (sceneProfile) return await profileScenes(p, cdp, prep, data);
    if (mode === "trees") {
      await p.waitForFunction(() => __g.campusTrees?.broad.userData.woodlandReady && Roads.streetTrees && __g.scene.getObjectByName("forest-ridge"));
      const samples = {}, samplesByPass = {};
      for (const region of ["gate", "engineering"]) {
        await prep(region, "normal");
        const sample = await p.evaluate(async () => {
          const passes = {};
          let first;
          for (const [phase, draw] of Object.entries(await __walkPerf.capturePasses(8))) {
            const groups = { road: [0, 0], ridge: [0, 0], grade: [0, 0], trailProps: [0, 0], all: [0, 0] };
            const tags = { road: "roads-tree", ridge: "forest-ridge", grade: "roads-terrain", trailProps: "trails-props" };
            for (const [name, [calls, triangles]] of Object.entries(draw.objects)) {
              for (const [key, tag] of Object.entries(tags)) {
                if (name.includes(tag)) { groups[key][0] += calls; groups[key][1] += triangles; }
              }
              groups.all[0] += calls; groups.all[1] += triangles;
            }
            if (!first) first = groups;
            const key = phase === "shadow" ? "withShadowUpdate" : "withoutShadowUpdate";
            passes[key] = { ...groups, shadow: draw.shadow };
          }
          return { first, passes };
        });
        samples[region] = sample.first;
        samplesByPass[region] = sample.passes;
        await p.screenshot({ path: path.join(out, region + ".png") });
      }
      const assets = await p.evaluate(() => {
        const trees = __g.campusTrees;
        const shapes = [trees.pine, trees.broad, Roads.streetTrees].map(mesh => {
          const geo = mesh.geometry;
          return (geo.index?.count || geo.attributes.position.count) / 3;
        });
        const files = performance.getEntriesByType("resource")
          .filter(r => /\/tex\/(woodland-|gate-zelkova)/.test(r.name))
          .map(r => [new URL(r.name).pathname, r.encodedBodySize]);
        return { shapes, files, forest: Forest.stats(), tier: GFX.tier };
      });
      save("trees.json", { commit: data.commit, browser: data.browser, device, samples, samplesByPass, assets, errors });
      console.log("TREES", JSON.stringify({ samples, samplesByPass, shapes: assets.shapes, files: assets.files, errors }));
      return;
    }
    if (mode === "first-walk") {
      await firstWalk(p, cdp, prep, data);
      return;
    }
    for (const region of ["gate", "engineering"]) {
      for (const [i, mode] of [
        "normal",
        "no-render",
        "normal",
        "no-render",
        "normal",
      ].entries()) {
        await prep(region, mode);
        await p.keyboard.down("w");
        const w = await p.evaluate(
          ({ label, ms }) => __walkPerf.measure(label, ms),
          { label: region + "-" + mode + "-" + i, ms: 4000 },
        );
        await p.keyboard.up("w");
        data.windows.push(w);
        save("runtime-raw.json", data);
        console.log(
          w.label,
          JSON.stringify({
            interval: dist(w.intervals),
            calls: dist(w.frames.map((f) => f.calls)),
            tris: dist(w.frames.map((f) => f.tris)),
            distance: w.distance,
            submit: dist(w.frames.map((f) => f.submit)),
          }),
        );
      }
      await prep(region, "normal");
      await p.evaluate(() => {
        __walkPerf.census = {};
      });
      await p.waitForFunction(() => __walkPerf.census === null);
      data.census[region] = await p.evaluate(() => __walkPerf.lastCensus);
      await p.screenshot({ path: path.join(out, region + ".png") });
    }
    await prep("engineering", "normal");
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
    await p.keyboard.down("w");
    await cdp.send("Profiler.start");
    await p.waitForTimeout(5000);
    const { profile } = await cdp.send("Profiler.stop");
    await p.keyboard.up("w");
    save("engineering.cpuprofile", profile);
    const nodes = new Map(profile.nodes.map((n) => [n.id, n])),
      totals = new Map();
    profile.samples.forEach((id, i) =>
      totals.set(id, (totals.get(id) || 0) + profile.timeDeltas[i] / 1000),
    );
    data.cpu = {
      duration: (profile.endTime - profile.startTime) / 1000,
      hot: [...totals]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 35)
        .map(([id, ms]) => ({
          ms,
          fn: nodes.get(id).callFrame.functionName,
          url: nodes.get(id).callFrame.url.split("/").pop(),
          line: nodes.get(id).callFrame.lineNumber + 1,
        })),
    };
    data.gpu = await p.evaluate(() => {
      __walkPerf.collect();
      return __walkPerf.gpuResults;
    });
    data.heap = await heapAfterGC(cdp);
    save("runtime-raw.json", data);
    const summaries = data.windows.map((w) => ({
      label: w.label,
      distance: +w.distance.toFixed(1),
      frame: dist(w.intervals),
      percentOver33: +(
        (100 * w.intervals.filter((t) => t > 33.5).length) /
        w.intervals.length
      ).toFixed(1),
      fps: +(1000 / dist(w.intervals).mean).toFixed(1),
      submit: dist(w.frames.map((f) => f.submit)),
      calls: dist(w.frames.map((f) => f.calls)),
      triangles: dist(w.frames.map((f) => f.tris)),
      gpu: dist(
        data.gpu.filter(([label]) => label === w.label).map(([, v]) => v),
      ),
      heapMB: +(w.heap / 1048576).toFixed(1),
    }));
    save("summary.json", {
      ...Object.fromEntries(
        [
          "commit",
          "date",
          "browser",
          "state",
          "cpu",
          "heap",
          "device",
          "errors",
          "renderWarnings",
        ].map((k) => [k, data[k]]),
      ),
      windows: summaries,
      census: Object.fromEntries(
        Object.entries(data.census).map(([k, v]) => [
          k,
          [...Object.entries(v)].sort((a, b) => b[1][1] - a[1][1]).slice(0, 20),
        ]),
      ),
    });
    console.log("DONE", path.join(out, "summary.json"));
  } finally {
    try {
      await browser?.close();
    } finally {
      await server.close();
    }
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
