"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { startServer, launchBrowser, revision } = require("./common.cjs");
const root = path.resolve(process.env.PROFILE_ROOT || path.join(__dirname, "../.."));
const [output, ...modes] = process.argv.slice(2);
if (!output || modes.some(m => !["detail", "control"].includes(m)))
  throw new Error("Usage: node tools/profile/motion.cjs OUTPUT_DIR [detail|control ...]");
const out = path.resolve(output);
if (!modes.length) modes.push("detail", "control");
fs.mkdirSync(out, { recursive: true });
const save = (name, data) =>
  fs.writeFileSync(path.join(out, name), JSON.stringify(data));
function instrument(html, detail) {
  function insert(needle, replacement) {
    if (html.split(needle).length !== 2)
      throw Error("Game loop marker changed: " + needle);
    html = html.replace(needle, replacement);
  }
  insert(
    "function frame(now){",
    "function frame(now){\n  const f=window.__motion.begin(now);",
  );
  if (detail) {
    insert(
      '}HK("frame",rdt,dt);',
      '}HK("frame",rdt,dt);f.sim=performance.now();',
    );
    insert(
      "lastRainDt=rdt;lighting();renderer.render(scene,camera);",
      "lastRainDt=rdt;lighting();f.renderStart=performance.now();renderer.render(scene,camera);f.renderEnd=performance.now();",
    );
  }
  insert(
    "  requestAnimationFrame(frame);",
    "  f.yaw=camYaw;f.direction=Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]);f.x=P.x;f.z=P.z;f.end=performance.now();\n  requestAnimationFrame(frame);",
  );
  return html;
}
function install() {
  let seed = 0x713a0109;
  Math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const probe = (window.__motion = {
    stage: "boot",
    frames: [],
    gl: [],
    points: [],
    begin(raf) {
      const f = { raf, start: performance.now(), stage: this.stage };
      this.frames.push(f);
      return f;
    },
  });
  probe.mark = (name) => performance.mark("gw-motion-" + name).startTime;
}
function enableGL() {
  const ctx = __g.renderer.getContext(),
    probe = window.__motion;
  const names = [
    "compileShader",
    "linkProgram",
    "getProgramInfoLog",
    "getShaderInfoLog",
    "getUniformLocation",
    "getAttribLocation",
    "getProgramParameter",
    "getShaderParameter",
    "getActiveUniform",
    "getActiveAttrib",
    "texImage2D",
    "texSubImage2D",
    "texImage3D",
    "texSubImage3D",
    "compressedTexImage2D",
    "compressedTexSubImage2D",
    "texStorage2D",
    "generateMipmap",
    "bufferData",
    "bufferSubData",
    "drawElements",
    "drawArrays",
    "drawElementsInstanced",
    "drawArraysInstanced",
    "readPixels",
    "checkFramebufferStatus",
    "getError",
    "flush",
    "finish",
  ];
  for (const name of names) {
    if (!ctx[name]) continue;
    const orig = ctx[name];
    ctx[name] = function (...args) {
      const start = performance.now();
      try {
        return orig.apply(this, args);
      } finally {
        const end = performance.now();
        if (end - start >= 0.2) probe.gl.push([start, end, name]);
      }
    };
  }
}
// Optional source attribution for a separate diagnostic run. Three's program is
// linked before it synchronously asks the driver for the first info log.
function observeShaderMaterials() {
  const renderer = __g.renderer, gl = renderer.getContext();
  const links = new WeakMap(), rows = [];
  let current = null;
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function(camera, scene, geometry, material, mesh) {
    const previous = current;
    current = {mesh, material};
    try { return draw.apply(this, arguments); } finally { current = previous; }
  };
  const link = gl.linkProgram, info = gl.getProgramInfoLog;
  gl.linkProgram = function(program) {
    links.set(program, performance.now());
    return link.apply(this, arguments);
  };
  gl.getProgramInfoLog = function(program) {
    const start = performance.now(), result = info.apply(this, arguments);
    const duration = performance.now() - start;
    if (duration >= 0.2) {
      const names = [];
      for (let obj = current?.mesh; obj && names.length < 5; obj = obj.parent)
        if (obj.name) names.push(obj.name);
      const linked = links.get(program);
      rows.push({
        stage: __motion.stage, mesh: names.join("/"), material: current?.material.type ?? null,
        materialKey: current?.material.customProgramCacheKey() ?? null,
        sinceLinkMs: linked === undefined ? null : +(start - linked).toFixed(2),
        logMs: +duration.toFixed(2)
      });
    }
    return result;
  };
  __motion.shaderMaterials = rows;
}

function pose(scene) {
  const g = __g,
    [x, z, dx, dz] =
      scene === "gate"
        ? [-230.2, -423.9, 0.32300274, 0.94639803]
        : [86.3, 1329.9, 0.0169109, 0.999857];
  g.closeCard();
  g.P.mt = null;
  g.P.route = [];
  g.P.x = x;
  g.P.z = z;
  g.faceTrail(dx, dz, 30);
  g.P.st = 100;
  g.t = 720;
  g.setSpeed(1);
}
async function one(mode) {
  const detailed = mode === "detail",
    site = await startServer(root),
    b = await launchBrowser({ runtime: true });
  try {
    const c = await b.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      serviceWorkers: "block",
    });
    await c.routeWebSocket(/workers\.dev/, (q) => q.close());
    await c.route(/fonts\.(gstatic|googleapis)\.com/, (q) => q.abort());
    const html = instrument(
      fs.readFileSync(path.join(root, "index.html"), "utf8"),
      detailed,
    );
    await c.route(/\/index\.html\?/, (route) =>
      route.fulfill({ contentType: "text/html", body: html }),
    );
    const p = await c.newPage(),
      cd = await c.newCDPSession(p),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(install);
    await p.goto(
      site.origin +
        "/index.html?mode=single&role=student&server=off&tut=0&sw=0&gfx=mid"+(detailed?"&traceBuilds=1":""),
      { waitUntil: "domcontentloaded", timeout: 120000 },
    );
    const marks = {};
    let cpu;
    await p.waitForFunction(
      () => window.__g?.camera && window.__rpg?.started,
      null,
      { timeout: 120000 },
    );
    await p.evaluate(() => __g.closeCard());
    if (detailed) {
      await p.evaluate(enableGL);
      if (process.env.PROFILE_SHADER_MATERIALS === "1") await p.evaluate(observeShaderMaterials);
      await cd.send("Tracing.start", {
        categories:
          "toplevel,devtools.timeline,disabled-by-default-devtools.timeline,v8,blink.user_timing",
        transferMode: "ReturnAsStream",
      });
      await cd.send("Profiler.enable");
      await cd.send("Profiler.setSamplingInterval", { interval: 700 });
    }
    marks.A = await p.evaluate(() => __motion.mark("A"));
    if (detailed) {
      await cd.send("Profiler.start");
      marks.profileStarted = await p.evaluate(() => performance.now());
    }
    await p.waitForFunction(
      () =>
        document.getElementById("loading").hidden &&
        document.elementFromPoint(580, 360)?.id === "c",
      null,
      { timeout: 120000 },
    );
    async function stage(label) {
      await p.evaluate((label) => {
        __motion.stage = label;
        __motion.points.push([label, performance.now()]);
      }, label);
    }
    const startState = await p.evaluate(() => ({
      time: performance.now(),
      speed: __g.speed,
      angleMultiplier: window.UIOpt?.camK()[0] || 1,
      queue: BuildQueue.stats(),
      gfx: window.GFX?.stats?.(),
    }));
    const span = Math.min(
      570,
      Math.round(Math.PI / 0.006 / startState.angleMultiplier),
    );
    console.log(
      "Ready",
      mode,
      startState.time,
      startState.queue.pending,
      "drag px",
      span,
    );
    for (const scene of ["gate", "301"])
      for (const visit of ["first", "repeat"]) {
        await stage(scene + "-" + visit + "-arrival");
        await p.evaluate(pose, scene);
        await p.evaluate(() => new Promise(requestAnimationFrame));
        const prefix = scene + "-" + visit;
        const points = await p.evaluate((span) => {
          for (const y of [360, 390, 300, 450])
            for (let x = 250; x <= 600; x += 20) {
              if (x + span >= innerWidth) break;
              if (
                document.elementFromPoint(x, y)?.id === "c" &&
                document.elementFromPoint(x + span, y)?.id === "c"
              )
                return [x, y];
            }
          throw Error("No unobstructed canvas range");
        }, span);
        for (const direction of [1, -1]) {
          const x = points[0] + (direction < 0 ? span : 0),
            y = points[1];
          await stage(prefix + (direction === 1 ? "-right" : "-left"));
          for (let stroke = 0; stroke < 2; stroke++) {
            await p.mouse.move(x, y);
            await p.mouse.down();
            for (let i = 1; i <= 16; i++) {
              await p.mouse.move(
                x + direction * Math.round((span * i) / 16),
                y,
              );
              await p.waitForTimeout(17);
            }
            await p.mouse.up();
          }
          await p.evaluate(() => new Promise(requestAnimationFrame));
        }
        await stage(prefix + "-walk");
        await p.keyboard.down("w");
        try {
          await p.waitForTimeout(1900);
        } finally {
          await p.keyboard.up("w");
        }
        const partial = await p.evaluate(() => {
          const a = __motion.frames;
          return {
            frames: a.length,
            last: a.at(-1),
            distance: Math.hypot(
              a.at(-1).x - a.filter((f) => f.stage === __motion.stage)[0].x,
              a.at(-1).z - a.filter((f) => f.stage === __motion.stage)[0].z,
            ),
          };
        });
        console.log(
          "Finished",
          mode,
          prefix,
          partial.frames,
          "walk",
          partial.distance,
        );
      }
    await stage("done");
    await p.waitForTimeout(100);
    marks.B = await p.evaluate(() => __motion.mark("B"));
    if (detailed) {
      ({ profile: cpu } = await cd.send("Profiler.stop"));
      save(mode + ".cpuprofile", cpu);
    }
    const data = await p.evaluate(() => {
      const gl = __g.renderer.getContext();
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        frames: __motion.frames,
        gl: __motion.gl,
        ...(__motion.shaderMaterials && {shaderMaterials: __motion.shaderMaterials}),
        points: __motion.points,
        buildSpans: window.Prof.spans.filter(([name]) => name.startsWith("bq:")),
        gpu: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : null,
      };
    });
    save(mode + ".json", {
      ...data,
      marks,
      startState,
      revision: revision(root),
      version: b.version(),
      errors,
    });
    if (detailed) {
      const end = new Promise((resolve) =>
        cd.once("Tracing.tracingComplete", resolve),
      );
      await cd.send("Tracing.end");
      const { stream } = await end;
      const fd = fs.openSync(path.join(out, "trace.json"), "w");
      try {
        for (;;) {
          const r = await cd.send("IO.read", { handle: stream });
          fs.writeSync(
            fd,
            r.base64Encoded ? Buffer.from(r.data, "base64") : r.data,
          );
          if (r.eof) break;
        }
      } finally {
        fs.closeSync(fd);
        await cd.send("IO.close", { handle: stream });
      }
    }
    console.log(
      "Saved",
      mode,
      data.frames.length,
      "frames",
      data.gl.length,
      "GL spans",
      errors,
    );
  } finally {
    await b.close();
    await site.close();
  }
}
(async () => {
  for (const mode of modes) await one(mode);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
