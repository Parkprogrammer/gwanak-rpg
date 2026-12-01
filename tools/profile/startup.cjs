// node tools/profile/startup.cjs <output-directory> [network|network-mobile|cpu]
const path = require('node:path');
const { startServer, launchBrowser, outputDirectory, writeJSON, revision } = require('./common.cjs');

const root = path.resolve(process.env.PROFILE_ROOT || path.join(__dirname, '../..'));
const mobile = process.argv[3] === 'network-mobile';
const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const milestone = mobile ? 'woodland' : 'title';
const gamePath = '/?server=off&sw=0&title=1' + (mobile ? '&gfx=low' : '');
// CDP expresses latency in milliseconds and throughput in bytes/second.
const simulatedNetwork = { offline: false, latency: 40, downloadThroughput: 20e6 / 8, uploadThroughput: 10e6 / 8 };

// Runs in the document before any game JS. Milestones are observed at rAF
// boundaries. firstRender records submitted draw calls, not GPU completion.
function observeStartup(target) {
  performance.setResourceTimingBufferSize(5000);
  const milestones = {};
  window.addEventListener("gwanak:woodland-ready", () => { milestones.woodland = performance.now(); }, { once: true });
  const longTasks = [];
  window.startupProbe = { milestones, longTasks };
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      longTasks.push({ start: entry.startTime, duration: entry.duration });
    }
  }).observe({ type: 'longtask', buffered: true });

  function poll() {
    const game = window.__g;
    // Newer tree models exist before their two photographs have decoded.
    // Older clients dispatch the ready event when they attach the textured models.
    const trees = game?.campusTrees;
    if (target === 'woodland' && !milestones.woodland && trees?.broad.userData.woodlandReady &&
        trees.pine.material.map?.image?.width && trees.broad.material.map?.image?.width) {
      milestones.woodland = performance.now();
    }
    if (!milestones.world && game) milestones.world = performance.now();
    if (!milestones.firstRender && game?.renderer?.info?.render?.calls > 0) {
      milestones.firstRender = performance.now();
    }
    if (!milestones.loadingHidden && document.getElementById('loading')?.hidden) {
      milestones.loadingHidden = performance.now();
    }
    if (milestones.loadingHidden && !milestones.title) {
      const button = document.querySelector('#gm-title [data-a=new]');
      if (button) {
        const bounds = button.getBoundingClientRect();
        const hit = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        if (button.contains(hit)) milestones.title = performance.now();
      }
    }
    if (!milestones[target] || !milestones.firstRender) requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);
}

function readStartup() {
  const navigation = performance.getEntriesByType('navigation')[0];
  const resources = performance.getEntriesByType('resource')
    .filter(entry => new URL(entry.name).origin === location.origin);
  const gl = window.__g.renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    ...window.startupProbe,
    domContentLoaded: navigation.domContentLoadedEventEnd,
    load: navigation.loadEventEnd,
    firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    renderErrorCount: window.GFX?.stats().errors,
    userAgent: navigator.userAgent,
    marks: window.Prof.marks,
    spans: window.Prof.spans,
    buildQueue: window.BuildQueue.stats(),
    requests: [navigation, ...resources].map(entry => ({
      path: new URL(entry.name).pathname,
      type: entry.initiatorType,
      status: entry.responseStatus,
      start: entry.startTime,
      end: entry.responseEnd,
      encodedBodyBytes: entry.encodedBodySize,
      decodedBodyBytes: entry.decodedBodySize,
    })),
  };
}

function summarize(run) {
  const cutoff = run.milestones[milestone];
  const requests = run.requests.filter(entry => entry.status === 200 && entry.end <= cutoff);
  const groups = {};
  for (const request of requests) {
    const key = path.extname(request.path) || '.html';
    const group = groups[key] ||= { count: 0, encodedBodyBytes: 0, decodedBodyBytes: 0 };
    group.count++;
    group.encodedBodyBytes += request.encodedBodyBytes;
    group.decodedBodyBytes += request.decodedBodyBytes;
  }
  const durations = run.longTasks.filter(task => task.start < cutoff)
    .map(task => Math.min(task.duration, cutoff - task.start));
  return {
    firstContentfulPaint: run.firstContentfulPaint,
    domContentLoaded: run.domContentLoaded,
    ...run.milestones,
    requests: requests.length,
    encodedBodyBytes: requests.reduce((sum, r) => sum + r.encodedBodyBytes, 0),
    decodedBodyBytes: requests.reduce((sum, r) => sum + r.decodedBodyBytes, 0),
    requestGroups: groups,
    longTaskCount: durations.length,
    longTaskMs: durations.reduce((sum, duration) => sum + duration, 0),
    longestTaskMs: Math.max(0, ...durations),
    buildQueue: run.buildQueue,
  };
}

async function runCold(origin, out, number, sampleCPU, network) {
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({
      viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
    });
    const page = await context.newPage();
    const errors = [];
    const renderWarnings = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'warning' && message.text().startsWith('[render]')) {
        renderWarnings.add(message.text());
      }
    });
    const session = await context.newCDPSession(page);
    await session.send('Network.enable');
    if (network) await session.send('Network.emulateNetworkConditions', network);
    await session.send('Network.setBlockedURLs', { urls: ['*://fonts.googleapis.com/*', '*://fonts.gstatic.com/*'] });
    await session.send('Performance.enable');
    if (sampleCPU) {
      await session.send('Profiler.enable');
      await session.send('Profiler.setSamplingInterval', { interval: 1000 });
      await session.send('Profiler.start');
    }
    await page.addInitScript(observeStartup, milestone);
    await page.goto(origin + gamePath, { waitUntil: 'commit', timeout: 90000 });
    await page.waitForFunction(key => window.startupProbe.milestones[key], milestone, { timeout: 90000 });
    if (sampleCPU) {
      const { profile } = await session.send('Profiler.stop');
      const { metrics } = await session.send('Performance.getMetrics');
      writeJSON(out, 'startup.cpuprofile', profile);
      // Translate profile timestamps (µs, monotonic) to the page-relative times
      // (ms) of the game spans using the NavigationStart metric (seconds).
      writeJSON(out, 'startup-cdp-metrics.json', metrics);
    }
    const data = await page.evaluate(readStartup);
    data.errors = errors;
    data.renderWarnings = [...renderWarnings];
    writeJSON(out, 'startup-run-' + number + '.json', data);
    console.log('Cold run %d%s: %s ready at %d ms, %s', number, sampleCPU ? ' (CPU sampling)' : '', milestone,
      Math.round(data.milestones[milestone]), data.renderer);
    return summarize(data);
  } finally {
    await browser.close();
  }
}

async function main() {
  const out = outputDirectory();
  const mode = process.argv[3];
  if (mode && !['network', 'network-mobile', 'cpu'].includes(mode)) throw Error('Expected network, network-mobile or cpu.');
  const network = mode?.startsWith('network') ? simulatedNetwork : null;
  const server = await startServer(root, { compress: true });
  try {
    const runs = [];
    if (mode !== 'cpu') {
      for (let number = 1; number <= 3; number++) runs.push(await runCold(server.origin, out, number, false, network));
    }
    const sampledRun = network ? null : await runCold(server.origin, out, runs.length + 1, true, null);
    writeJSON(out, 'startup-summary.json', { revision: revision(root), viewport, gamePath, milestone, network, runs, sampledRun });
  } finally {
    await server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
