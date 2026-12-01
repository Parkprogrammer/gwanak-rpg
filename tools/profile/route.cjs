// Exercise two out-and-back routes in one running game after startup. Run with Playwright on NODE_PATH.
const fs = require('node:fs');
const path = require('node:path');
const { startServer, launchBrowser, outputDirectory, writeJSON, revision } = require('./common.cjs');

const root = path.resolve(process.env.PROFILE_ROOT || path.join(__dirname, '../..'));
const out = outputDirectory();
const watchShaders = process.env.PROFILE_SHADER_MATERIALS === '1';
const legs = { gate: [-230.2, -423.9, 0.32300274, 0.94639803], '301': [86.3, 1329.9, 0.0169109, 0.999857] };
const walkMs = 11000;

function install() {
  let seed = 0x713a0109;
  Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
  const probe = window.__routeProbe = { stage: null, frames: [], keys: [], longFrames: [] };
  probe.frame = (raf) => {
    if (!probe.stage) return;
    const now = performance.now(), g = window.__g;
    probe.frames.push([now, raf, probe.stage, g.P.x, g.P.z, g.camYaw]);
  };
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, e => {
      if (probe.stage && ['w', 's'].includes(e.key)) probe.keys.push([probe.stage, type, e.key, performance.now()]);
    }, true);
  }
  if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        if (probe.stage) probe.longFrames.push({ start: e.startTime, ms: e.duration, scripts: e.scripts.map(s => ({
          url: s.sourceURL.split('/').at(-1)?.split('?')[0], fn: s.sourceFunctionName, invoker: s.invoker, ms: s.duration,
        })) });
      }
    }).observe({ type: 'long-animation-frame' });
  }
}

function stats(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const percentile = p => Math.round(sorted[Math.ceil(sorted.length * p) - 1] * 10) / 10;
  const over = limit => sorted.filter(v => v > limit + 1e-6).length;
  return { n: sorted.length, seconds: Math.round(sorted.reduce((a, b) => a + b, 0) / 100) / 10,
    p95: percentile(.95), p99: percentile(.99), max: percentile(1), over33: over(33), over50: over(50), over100: over(100) };
}

function summarize({ frames, longFrames, shaderMaterials, effectDraws, ...meta }) {
  const buckets = new Map(), hitches = [];
  for (let i = 1; i < frames.length; i++) {
    const [now, raf, label, x, z] = frames[i - 1], next = frames[i];
    const visit = label.split('/')[0], active = !label.endsWith('/arrival');
    // Attribute each gap to the action in force when the earlier frame began; isolate each scene change.
    if (next[2].split('/')[0] !== visit) continue;
    const duration = next[0] - now, displayInterval = next[1] - raf;
    for (const bucket of [label, ...(active ? [visit, visit.split('-')[1], 'play'] : ['arrivals'])]) {
      if (!buckets.has(bucket)) buckets.set(bucket, { starts: [], raf: [] });
      const b = buckets.get(bucket);
      b.starts.push(duration); b.raf.push(displayInterval);
    }
    if (duration > 50.000001) {
      const overlapping = longFrames.filter(e => Math.min(next[0], e.start + e.ms) > Math.max(now, e.start));
      hitches.push({ label, start: now, ms: duration, rafMs: displayInterval, x, z, overlapping });
    }
  }
  return { ...meta, groups: Object.fromEntries([...buckets].map(([k, v]) => [k, { starts: stats(v.starts), raf: stats(v.raf) }])), hitches };
}

async function main() {
  const server = await startServer(root);
  let browser;
  try {
    browser = await launchBrowser({ runtime: true });
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
    await c.routeWebSocket(/workers\.dev/, r => r.close());
    await c.route(/fonts\.(gstatic|googleapis)\.com/, r => r.abort());
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const hook = 'function frame(now){';
    if (html.split(hook).length !== 2) throw Error('Cannot identify the game frame callback');
    await c.route(/\/index\.html\?/, r => r.fulfill({ contentType: 'text/html', body: html.replace(hook, hook + '__routeProbe.frame(now);') }));
    const p = await c.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(install);
    await p.goto(server.origin + '/index.html?mode=single&role=student&server=off&tut=0&sw=0&gfx=mid', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction(() => window.__g?.camera && window.__rpg?.started, null, { timeout: 120000 });
    if (watchShaders) await p.evaluate(require('./shader-materials.cjs').observeShaderMaterials, true);
    await p.evaluate(() => __g.closeCard());
    await p.waitForFunction(() => document.getElementById('loading').hidden && document.elementFromPoint(580, 360)?.id === 'c');
    await p.keyboard.press('Shift'); // Activate the game's normal audio before sampling steady play.
    await p.waitForFunction(() => __audio.ctx?.state === 'running' && window.GFX?.ready && window.Roads?.ready &&
      window.EngTowers?.ready && window.ZoneEng?.ready && window.ZoneHumSoc?.ready && window.ZoneArts?.ready && window.ZoneSouth?.ready &&
      window.Forest?.ready && window.CampusWalkways?.surfacesReady && window.BuildQueue?.pending === 0, null, { timeout: 120000, polling: 250 });
    await p.waitForTimeout(1500);
    const ready = await p.evaluate(() => ({ now: performance.now(), audio: __audio.ctx.state, jobs: BuildQueue.pending, gfx: window.GFX?.stats?.() }));
    const span = await p.evaluate(() => Math.min(570, Math.round(Math.PI / (.006 * (window.UIOpt?.camK()[0] || 1)))));
    const mark = label => p.evaluate(label => { __routeProbe.stage = label; }, label);
    const visits = [];
    for (const pass of ['first', 'repeat']) for (const [scene, pose] of [['gate', legs.gate], ['301', legs['301']]]) {
      const visit = scene + '-' + pass;
      await p.evaluate(({ pose: [x, z, dx, dz], visit }) => {
        __routeProbe.stage = visit + '/arrival';
        const g = __g;
        g.closeCard(); g.P.mt = null; g.P.mtB = null; g.P.route = []; g.P.x = x; g.P.z = z;
        g.faceTrail(dx, dz, 30); g.P.st = 100; g.t = 720; g.setSpeed(1);
      }, { pose, visit });
      await p.waitForTimeout(1000);
      const position = () => p.evaluate(() => ({ t: performance.now(), x: __g.P.x, z: __g.P.z, yaw: __g.camYaw }));
      const walk = async (name, key) => {
        await mark(visit + '/' + name); await p.keyboard.down(key);
        try { await p.waitForTimeout(walkMs); } finally { await p.keyboard.up(key); }
      };
      const start = await position();
      await walk('walk-out', 'w');
      const turnaround = await position();
      const point = await p.evaluate(span => {
        for (const y of [360, 390, 300, 450]) for (let x = 250; x <= 600 && x + span < innerWidth; x += 20) {
          if ([x, x + span].every(px => document.elementFromPoint(px, y)?.id === 'c')) return [x, y];
        }
        throw Error('No unobstructed canvas for the orbit');
      }, span);
      const turns = [];
      for (const direction of [1, -1]) {
        await mark(visit + (direction === 1 ? '/turn-right' : '/turn-left'));
        const x = point[0] + (direction < 0 ? span : 0);
        for (let stroke = 0; stroke < 2; stroke++) {
          await p.mouse.move(x, point[1]); await p.mouse.down();
          for (let i = 1; i <= 16; i++) {
            await p.mouse.move(x + direction * Math.round(span * i / 16), point[1]);
            await p.waitForTimeout(17);
          }
          await p.waitForTimeout(130); // Same endpoint and zero release inertia on each lap.
          await p.mouse.up();
        }
        turns.push((await position()).yaw);
      }
      await walk('walk-back', 's');
      const end = await position();
      visits.push({ visit, start, turnaround, turns, end });
      console.log(visit, 'out', Math.hypot(turnaround.x - start.x, turnaround.z - start.z).toFixed(1),
        'm; back to within', Math.hypot(end.x - start.x, end.z - start.z).toFixed(1), 'm');
    }
    const raw = await p.evaluate(() => {
      __routeProbe.stage = null;
      const { frames, keys, longFrames, shaderMaterials, effectDraws } = __routeProbe;
      return { frames, keys, longFrames, shaderMaterials, effectDraws, visibility: document.visibilityState };
    });
    writeJSON(out, 'route-frames.json', { revision: revision(root), browser: browser.version(), ready, visits, walkMs, dragSpan: span, errors, ...raw });
  } finally { await browser?.close(); await server.close(); }
}
(async () => {
  if (!process.argv.includes('--summarize')) await main();
  const summary = summarize(JSON.parse(fs.readFileSync(path.join(out, 'route-frames.json'), 'utf8')));
  writeJSON(out, 'route-summary.json', summary);
  console.log(summary.groups.play);
})().catch(e => { console.error(e); process.exitCode = 1; });
